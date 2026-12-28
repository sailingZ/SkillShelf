"""Read Codex-generated memories on demand. No access to chat logs or version storage."""

import hashlib, os, re, sqlite3, stat, tomllib
from pathlib import Path
from contextlib import closing

MAX_TEXT = 4 * 1024 * 1024
KINDS = {
    "memory_summary.md": ("概览", "记忆摘要"),
    "memory.md": ("长期记忆", "记忆手册"),
    "raw_memories.md": ("提取记录", "原始记忆摘录"),
}


def home():
    return (
        Path(os.environ.get("CODEX_HOME") or Path.home() / ".codex")
        .expanduser()
        .resolve()
    )


def forbidden(p, root=None):
    base = root or home()
    try:
        target = p.resolve()
        return any(target.is_relative_to(base / k) for k in ("memories", "memories_v2"))
    except OSError:
        return True


def regular(p):
    try:
        flags = p.lstat()
        return (
            not (
                getattr(flags, "st_file_attributes", 0)
                & stat.FILE_ATTRIBUTE_REPARSE_POINT
            )
            and not p.is_symlink()
            and p.resolve() == p
        )
    except (OSError, RuntimeError):
        return False


def settings(base, warnings):
    path = base / "config.toml"
    cfg = {}
    if path.is_file() and regular(path):
        try:
            cfg = tomllib.loads(path.read_text("utf-8-sig"))
        except (OSError, ValueError):
            warnings.add("配置文件暂时无法读取。")
    feat = cfg.get("features", {})
    mem = cfg.get("memories", {})
    if not isinstance(mem, dict):
        mem = {}
    if not isinstance(feat, dict):
        feat = {}
    return dict(
        enabled=feat.get("memories"),
        generate=mem.get("generate_memories"),
        use=mem.get("use_memories"),
    )


def documents(base, warnings):
    for root in (base / "memories_v2", base / "memories"):
        if not root.is_dir():
            continue
        if not regular(root):
            warnings.add("已跳过指向其他位置的目录。")
            continue
        for parent, dirs, files in os.walk(
            root, onerror=lambda _: warnings.add("部分记忆目录无法读取。")
        ):
            p = Path(parent)
            dirs[:] = [
                d
                for d in dirs
                if not d.startswith(".")
                and d not in ("node_modules", "__pycache__")
                and regular(p / d)
            ]
            for name in sorted(files):
                f = p / name
                if (
                    f.suffix.lower() not in {".md", ".txt", ".mdx"}
                    or name.startswith(".")
                    or not regular(f)
                ):
                    continue
                try:
                    info = f.stat()
                    if not f.is_file() or info.st_nlink > 1:
                        continue
                    if info.st_size > MAX_TEXT:
                        warnings.add("已跳过大于 4 MB 的文件。")
                        continue
                    text = f.read_text("utf-8-sig")
                    if not text.strip() or "\0" in text:
                        continue
                    rel = f.relative_to(root)
                    kind, title = (
                        KINDS.get(name.lower(), ("其他资料", f.stem))
                        if p == root
                        else ("其他资料", f.stem)
                    )
                    if len(rel.parts) > 1 and rel.parts[0] == "rollout_summaries":
                        kind = "对话摘要"
                        heading = re.search(r"(?m)^#\s+(.+)$", text)
                        title = heading[1].strip() if heading else f.stem
                    if len(rel.parts) > 1 and rel.parts[0] == "skills":
                        kind = "经验笔记"
                        title = f.parent.name if name.lower() == "skill.md" else f.stem
                    yield (
                        kind,
                        title[:140],
                        text,
                        round(info.st_mtime * 1000),
                        root.name + "/" + rel.as_posix(),
                        str(f),
                    )
                except (OSError, UnicodeError):
                    warnings.add("部分记忆文件暂时无法读取。")


def extracted(base, warnings):
    for path in sorted(base.glob("memories_*.sqlite"), reverse=True):
        if (
            not re.fullmatch(r"memories_\d+\.sqlite", path.name)
            or not regular(path)
            or not path.is_file()
        ):
            continue
        try:
            with closing(
                sqlite3.connect(path.as_uri() + "?mode=ro", uri=True, timeout=0.6)
            ) as db:
                db.execute("pragma query_only=on")
                db.execute("pragma trusted_schema=off")
                cols = {c[1] for c in db.execute("pragma table_info(stage1_outputs)")}
                if not {"raw_memory", "generated_at", "thread_id"} <= cols:
                    warnings.add("有未识别的记忆索引格式，仍显示本地文档。")
                    continue
                extra = ",".join(
                    c if c in cols else "''"
                    for c in ("rollout_summary", "rollout_slug")
                )
                for content, stamp, tid, summary, label in db.execute(
                    "SELECT raw_memory,generated_at,thread_id,"
                    + extra
                    + " FROM stage1_outputs ORDER BY generated_at DESC"
                ):
                    blocks = [("记忆摘录", content), ("对话摘要", summary)]
                    body = "\n\n".join(
                        "## " + title + "\n\n" + val.strip()
                        for title, val in blocks
                        if isinstance(val, str) and val.strip()
                    )
                    if not body:
                        continue
                    if len(body.encode()) > MAX_TEXT:
                        warnings.add("已跳过大于 4 MB 的记录。")
                        continue
                    ts = int(stamp or 0)
                    if ts < 10**11:
                        ts *= 1000
                    n = hashlib.sha256(str(tid).encode()).hexdigest()[:10]
                    yield (
                        "提取记录",
                        str(label or "对话提取记录")[:140],
                        body,
                        ts,
                        path.name + " · " + n,
                        str(path),
                    )
        except (sqlite3.Error, OSError, ValueError, TypeError):
            warnings.add("记忆索引暂时无法读取，请稍后刷新。")


def lookup(payload, root=None):
    base = (root or home()).resolve()
    warnings = set()
    config = settings(base, warnings)
    needle = str(payload.get("query", "")).strip()[:180].casefold().split()[:12]
    kind = payload.get("kind", "")
    uid = payload.get("id")
    limit = 50
    offset = max(0, int(payload.get("offset", 0)))
    rows = {}
    totals = {}
    for source in (documents, extracted):
        for group, title, text, stamp, loc, path in source(base, warnings):
            digest = hashlib.sha256(text.strip().encode()).hexdigest()
            ident = hashlib.sha256((group + digest).encode()).hexdigest()
            if uid:
                if ident == uid:
                    return dict(
                        text=text, title=title, path=path, kind=group, stamp=stamp
                    )
                continue
            if ident in rows:
                rows[ident]["sources"].append(loc)
                continue
            hay = text.casefold()
            if not all(
                w in hay or w in (title + " " + loc + " " + group).casefold()
                for w in needle
            ):
                continue
            start = max(0, next((hay.find(w) for w in needle if w in hay), 0) - 45)
            snippet = ("…" if start else "") + re.sub(
                r"\s+", " ", text[start : start + 300]
            ).strip()[:185]
            rows[ident] = dict(
                id=ident,
                title=title,
                snippet=snippet,
                stamp=stamp,
                sources=[loc],
                kind=group,
            )
            totals[group] = totals.get(group, 0) + 1
    if uid:
        raise ValueError("这条记忆已经更新或移除，请刷新后重试。")
    pool = [r for r in rows.values() if not kind or kind == r["kind"]]
    pool.sort(key=lambda r: (not kind and r["kind"] != "概览", -r["stamp"], r["title"]))
    return dict(
        rows=pool[offset : offset + limit],
        total=len(pool),
        counts=totals,
        warnings=sorted(warnings),
        config=config,
        limit=limit,
    )
