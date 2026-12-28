from memory_view import forbidden

"""Discover rule files from local directory metadata, never from conversation messages."""

import os, json, sqlite3, tomllib, re, stat
from pathlib import Path
from collections import Counter
from contextlib import closing

GLOBAL = "全局规则"
PROJECT = "项目规则"
WORK = "工作目录规则"
DEFAULTS = ["AGENTS.override.md", "AGENTS.md"]
SKIP = {
    ".git",
    ".svn",
    ".hg",
    ".idea",
    ".vs",
    ".venv",
    "venv",
    "node_modules",
    "__pycache__",
    ".cache",
    "site-packages",
    "书架数据",
    ".codex-attachments",
    ".codex",
    ".agents",
    "vendor",
    "target",
    "$recycle.bin",
    "system volume information",
}


def folder(raw):
    if not isinstance(raw, str):
        return None
    raw = raw.strip().strip('"').removeprefix("\\\\?\\")
    if not raw or raw.startswith(("\\\\", "//")):
        return None
    p = Path(raw).expanduser()
    if not p.is_absolute() or p == p.parent:
        return None
    try:
        if p.is_dir() and p.resolve() == p:
            return p
    except OSError:
        pass
    return None


def config(p):
    try:
        return tomllib.loads(p.read_text("utf-8-sig"))
    except (ValueError, OSError):
        return {}


def names(cfg):
    choices = cfg.get("project_doc_fallback_filenames", [])
    safe = (
        [
            x
            for x in choices
            if isinstance(x, str)
            and x
            and Path(x).name == x
            and x not in (".", "..")
            and not x.startswith(".")
            and not any(c in x for c in ":*?[]")
            and x.lower() != "skill.md"
        ]
        if isinstance(choices, list)
        else []
    )
    return list(dict.fromkeys(DEFAULTS + safe))


def scan(home, data, manual):
    base = home / ".codex"
    cfg = config(base / "config.toml")
    projects = {}
    counts = Counter()
    warnings = []
    custom = set()

    def remember(path, label=""):
        p = folder(path)
        if p is not None and p != base and not p.is_relative_to(data):
            projects.setdefault(p, label or p.name)

    try:
        snap = json.loads((base / ".codex-global-state.json").read_text("utf-8-sig"))
        local = snap.get("local-projects", {})
        for rec in local.values() if isinstance(local, dict) else local:
            if not isinstance(rec, dict):
                continue
            for path in rec.get("rootPaths", []):
                remember(path, rec.get("name"))
        for k, v in snap.items():
            if ":thread-projectless-output-directories:" in k and isinstance(v, dict):
                for path in v.values():
                    if isinstance(path, str):
                        d = folder(str(Path(path).parent))
                        if d:
                            counts[d] += 0
    except (ValueError, OSError, TypeError):
        pass
    dbs = sorted(
        base.glob("state_*.sqlite"), key=lambda p: p.stat().st_mtime, reverse=True
    )
    if dbs:
        try:
            with closing(
                sqlite3.connect(dbs[0].as_uri() + "?mode=ro", uri=True, timeout=1)
            ) as con:
                con.execute("pragma query_only=on")
                for path, n in con.execute(
                    "select cwd,count(*) from threads group by cwd"
                ):
                    d = folder(path)
                    if d:
                        counts[d] += n
                tables = {
                    r[0]
                    for r in con.execute(
                        "select name from sqlite_master where type='table'"
                    )
                }
                if {"projects", "project_roots"} <= tables:
                    for name, path in con.execute(
                        "select p.name,r.path from projects p join project_roots r on r.project_id=p.id"
                    ):
                        remember(path, name)
        except sqlite3.Error:
            warnings.append("无法读取 Codex 工作目录索引，已使用配置中的目录。")
    for path in cfg.get("projects", {}):
        if not re.search(r"[/\\]\d{4}-\d\d-\d\d[/\\]", path):
            remember(path)
        else:
            p = folder(path)
            if p:
                counts[p] += 0
    for d in (base / ".chatgpt-projects").glob("g-*"):
        remember(str(d))
    for raw in manual:
        d = folder(raw)
        if d:
            remember(raw)
            custom.add(d)
        else:
            warnings.append("未找到手动添加的目录 " + str(raw))
    markers = cfg.get("project_root_markers", [".git"])
    for d in list(counts):
        if d == base:
            continue
        for parent in [d, *d.parents]:
            if parent == parent.parent or parent == home:
                break
            if any(
                (parent / m).exists()
                for m in markers
                if isinstance(m, str) and Path(m).name == m
            ):
                remember(str(parent))
                break
    files = {}
    visited = set()
    budgets = 25000
    partial = False

    def check(d, root, scope, label, choices):
        nonlocal partial
        selected = None
        for fn in choices:
            p = d / fn
            if forbidden(p) or forbidden(p, base):
                continue
            try:
                if not p.is_file() or p in files or p.is_symlink() or p.resolve() != p:
                    continue
                if p.stat().st_size > 2500000:
                    continue
                text = p.read_text("utf-8-sig")
                mirror = text.startswith(
                    "# ChatGPT project context"
                ) or p.is_relative_to(base / ".chatgpt-projects")
                ro = mirror or bool(
                    p.stat().st_file_attributes & stat.FILE_ATTRIBUTE_READONLY
                )
                if mirror:
                    title = re.search('project [“"](.+?)[”"]', text)
                    if title:
                        label = title[1]
                hint = (
                    "空文件"
                    if not text.strip()
                    else "同目录优先读取 " + selected
                    if selected
                    else ""
                )
                if not selected and text.strip():
                    selected = fn
                files[p] = dict(
                    scope=scope,
                    project=label,
                    root=str(root),
                    shared=counts.get(d, 0),
                    mirror=mirror,
                    readonly=ro,
                    hint=hint,
                    filename=fn,
                    subdir=str(d.relative_to(root)) if d != root else "",
                )
            except (OSError, UnicodeError):
                partial = True

    check(base, base, GLOBAL, "全局", DEFAULTS)
    roots = sorted(projects, key=lambda p: -len(p.parts))
    for root in roots + list(counts):
        if (
            root in visited
            or root == base
            or root.is_relative_to(data)
            or forbidden(root)
            or forbidden(root, base)
        ):
            continue
        project = next((p for p in roots if root.is_relative_to(p)), None)
        scope = PROJECT if project else WORK
        top = project or root
        label = projects.get(top, root.name)
        choices = names({**cfg, **config(top / ".codex/config.toml")})
        check(root, top, scope, label, choices)
        visited.add(root)
        if root in (
            home,
            home / "Documents",
            home / "Desktop",
            home / "Downloads",
            base.parent,
        ) or root.is_relative_to(base / ".chatgpt-projects"):
            continue
        if len(root.parts) < 3 and root not in custom and root not in projects:
            continue
        todo = [root]
        keys = {c.casefold() for c in choices}
        while todo:
            d = todo.pop()
            if budgets <= 0:
                partial = True
                break
            budgets -= 1
            try:
                with os.scandir(d) as entries:
                    found = False
                    for e in entries:
                        if d != root and not found and e.name.casefold() in keys:
                            check(d, top, scope, label, choices)
                            found = True
                        if e.name.lower() in SKIP or not e.is_dir(
                            follow_symlinks=False
                        ):
                            continue
                        sub = Path(e.path)
                        if (
                            sub in visited
                            or sub in counts
                            or sub in projects
                            or sub.is_relative_to(data)
                            or sub.is_relative_to(base)
                        ):
                            continue
                        if (
                            e.stat(follow_symlinks=False).st_file_attributes
                            & stat.FILE_ATTRIBUTE_REPARSE_POINT
                        ):
                            continue
                        visited.add(sub)
                        if (
                            e.name.lower() == "history"
                            and (sub / ".git").is_dir()
                            and ((sub / "AGENTS").is_dir() or (sub / "skills").is_dir())
                        ):
                            continue
                        todo.append(sub)
            except OSError:
                partial = True
    if partial:
        warnings.append("部分目录未能完整扫描。可将目标子目录手动加入。")
    mirrors = {}
    for fp, x in list(files.items()):
        x["aliases"] = []
        if x["mirror"]:
            token = (x["project"], x["filename"], fp.read_bytes())
            if token in mirrors:
                main = mirrors[token]
                files[main]["aliases"].append(str(fp))
                files[main]["shared"] += x["shared"]
                del files[fp]
            else:
                mirrors[token] = fp
    return files, warnings
