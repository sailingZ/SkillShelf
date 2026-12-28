"""Local, version-independent recovery for complete personal skill directories."""

import hashlib
import json
import os
import re
import secrets
import shutil
import stat
import time
from pathlib import Path

DAYS = 30
LIFETIME = DAYS * 86400
ROOTS = (".agents", ".codex")
ENTRY = re.compile(r"([0-9]{10})-([0-9a-f]{32})")


def checked(path):
    info = path.lstat()
    if (
        stat.S_ISLNK(info.st_mode)
        or getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT
    ):
        raise ValueError("目录中有链接或联接点，不能移动。")
    return info


def direct(home, path):
    current = home
    for part in path.relative_to(home).parts:
        current /= part
        if os.path.lexists(current):
            checked(current)
    if path.resolve() != path:
        raise ValueError("路径包含链接，已停止操作。")


def location(home, root, relative):
    if root not in ROOTS or not isinstance(relative, str):
        raise ValueError("无效的技能位置。")
    parts = relative.split("/")
    if any(
        not re.fullmatch(r"[\w@+() .-]+", p)
        or p.startswith(".")
        or p.endswith((" ", "."))
        or Path(p).is_reserved()
        for p in parts
    ):
        raise ValueError("只能移动个人技能子目录。")
    target = home / root / "skills" / relative
    direct(home, target)
    # The same relative path in the other root shares a history key.
    for parent in ROOTS:
        other = home / parent / "skills" / relative
        if parent != root and (other / "SKILL.md").is_file():
            raise ValueError("另一个技能目录中存在同路径技能，请先处理重名。")
    return target


def inspect_tree(folder):
    """Validate every child without following reparse points. Detect changes between clicks."""
    digest = hashlib.sha256()
    pending = [folder]
    count = 0
    while pending:
        current = pending.pop()
        info = checked(current)
        digest.update(
            repr(
                (
                    str(current.relative_to(folder)),
                    info.st_dev,
                    info.st_ino,
                    info.st_size,
                    info.st_mtime_ns,
                )
            ).encode()
        )
        if stat.S_ISDIR(info.st_mode):
            pending.extend(sorted(current.iterdir()))
        elif stat.S_ISREG(info.st_mode):
            if current.name.lower() == "skill.md" and current.parent != folder:
                raise ValueError("目录内还有其他技能，不能整体移除。")
            count += 1
        else:
            raise ValueError("目录包含特殊文件，已停止操作。")
    if not (folder / "SKILL.md").is_file():
        raise ValueError("未找到 SKILL.md，请重新扫描。")
    return count, digest.hexdigest()


def retry_readonly(func, path, error):
    # Git-managed skills may contain read-only objects on Windows.
    info = checked(Path(path))
    if (
        os.name == "nt"
        and isinstance(error[1], PermissionError)
        and func in (os.unlink, os.remove, os.rmdir)
        and info.st_file_attributes & stat.FILE_ATTRIBUTE_READONLY
        and info.st_nlink == 1
    ):
        os.chmod(path, stat.S_IWRITE)
        func(path)
    else:
        raise error[1]


class SkillTrash:
    def __init__(self, home):
        self.home = home
        self.pending = {}
        self.next_cleanup = 0

    def bin(self, root):
        path = self.home / root / ".skill-shelf-trash"
        direct(self.home, path)
        return path

    def prepare(self, item, file):
        if not item or item["kind"] != "个人" or not item["editable"] or not file:
            raise ValueError("只能删除本机个人技能。")
        for root in ROOTS:
            base = self.home / root / "skills"
            if file.is_relative_to(base):
                break
        else:
            raise ValueError("不在个人技能目录中。")
        relative = file.parent.relative_to(base).as_posix()
        folder = location(self.home, root, relative)
        if folder / "SKILL.md" != file or str(file) != item["path"]:
            raise ValueError("技能位置已变化，请重新扫描。")
        count, fingerprint = inspect_tree(folder)
        if hashlib.sha256(file.read_bytes()).hexdigest() != item["hash"]:
            raise ValueError("技能已更新，请重新扫描。")
        return {
            "root": root,
            "relative": relative,
            "name": item["name"],
            "alias": item.get("alias", ""),
            "version": item["version"],
            "count": count,
            "fingerprint": fingerprint,
        }

    def request(self, item, file, data):
        plan = self.prepare(item, file)
        if any(item[k] != data.get(k) for k in ("hash", "version", "path")):
            raise ValueError("技能信息已变化，请重新打开详情。")
        token = secrets.token_hex(24)
        self.pending = {token: (time.monotonic() + 180, plan)}
        return {
            "token": token,
            "folder": str(file.parent),
            "count": plan["count"],
            "days": DAYS,
        }

    def move(self, item, file, token):
        saved = self.pending.pop(token, None)
        if not saved or saved[0] < time.monotonic():
            raise ValueError("确认已失效，请重新打开删除提示。")
        plan = self.prepare(item, file)
        if saved[1] != plan:
            raise ValueError("技能或附件已变化，请重新确认。")
        entry = self.bin(plan["root"]) / (
            str(int(time.time())) + "-" + secrets.token_hex(16)
        )
        entry.mkdir(parents=True)
        info = entry / "info.json"
        try:
            info.write_text(json.dumps(plan, ensure_ascii=False), encoding="utf-8")
            # Same filesystem, atomic. Never fall back to copy-and-delete.
            file.parent.rename(entry / "content")
        except OSError:
            info.unlink(missing_ok=True)
            entry.rmdir()
            raise

    @staticmethod
    def read_entry(entry):
        checked(entry)
        info = entry / "info.json"
        checked(info)
        checked(entry / "content")
        meta = json.loads(info.read_text("utf-8"))
        if not isinstance(meta, dict) or meta.get("root") != entry.parent.parent.name:
            raise ValueError("回收箱记录异常。")
        if not all(
            isinstance(meta.get(k), str)
            for k in ("name", "alias", "relative", "fingerprint")
        ):
            raise ValueError("回收箱记录不完整。")
        if not (entry / "content").is_dir():
            raise ValueError("回收箱目录异常。")
        return meta

    @staticmethod
    def finish(entry):
        (entry / "info.json").unlink(missing_ok=True)
        entry.rmdir()

    def records(self, force=False):
        now = time.time()
        cleanup = force or now >= self.next_cleanup
        if cleanup:
            self.next_cleanup = now + 60
        rows, errors = [], []
        for root in ROOTS:
            try:
                folder = self.bin(root)
                entries = list(folder.iterdir()) if folder.exists() else []
            except (ValueError, OSError) as e:
                errors.append(str(e))
                continue
            for entry in entries:
                match = ENTRY.fullmatch(entry.name)
                if not match:
                    continue
                try:
                    meta = self.read_entry(entry)
                    start = int(match[1])
                    expires = start + LIFETIME
                    if expires <= now and cleanup:
                        content = entry / "content"
                        if inspect_tree(content)[1] != meta["fingerprint"]:
                            raise ValueError("回收箱内容有变化，未自动清除。")
                        shutil.rmtree(content, onerror=retry_readonly)
                        self.finish(entry)
                        continue
                    rows.append(
                        {
                            "id": entry.name,
                            "name": meta["name"],
                            "alias": meta["alias"],
                            "path": str(self.home / root / "skills" / meta["relative"]),
                            "deleted": start * 1000,
                            "expires": expires * 1000,
                        }
                    )
                except (ValueError, OSError) as e:
                    errors.append(f"{entry.name} · {e}")
        return sorted(rows, key=lambda x: x["deleted"], reverse=True), errors

    def restore(self, key):
        match = ENTRY.fullmatch(key)
        if not match:
            raise ValueError("回收箱记录无效。")
        if time.time() >= int(match[1]) + LIFETIME:
            raise ValueError("已超过 30 天恢复期限。")
        for root in ROOTS:
            entry = self.bin(root) / key
            if not entry.exists():
                continue
            meta = self.read_entry(entry)
            target = location(self.home, root, meta["relative"])
            if os.path.lexists(target):
                raise ValueError("原位置已有同名文件或目录，未覆盖。请先移走冲突项。")
            for parent in target.parents:
                if parent == self.home / root / "skills":
                    break
                if (parent / "SKILL.md").is_file():
                    raise ValueError("上级目录已成为另一个技能，无法恢复。")
            content = entry / "content"
            inspect_tree(content)
            target.parent.mkdir(parents=True, exist_ok=True)
            direct(self.home, target)
            content.rename(target)
            self.finish(entry)
            return
        raise ValueError("该技能已恢复或已被清理。")
