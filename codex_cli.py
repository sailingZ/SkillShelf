"""Locate the Windows Codex CLI without changing the user or machine PATH."""

from pathlib import Path
import os
import subprocess
import functools


def bundled_bin():
    local = os.environ.get("LOCALAPPDATA")
    return (
        Path(local) if local else Path.home() / "AppData/Local"
    ) / "OpenAI/Codex/bin"


def binaries(root, filename):
    def stamp(file):
        try:
            return file.stat().st_mtime_ns
        except OSError:
            return 0

    try:
        matches = [root / filename, *root.glob("*/" + filename)]
        return sorted(
            (
                f
                for f in matches
                if f.is_file() and f.resolve().is_relative_to(root.resolve())
            ),
            key=stamp,
            reverse=True,
        )
    except OSError:
        return []


def candidates():
    hint = os.environ.get("CODEX_APP_RUNTIME_CLI_PATH")
    if hint:
        path = Path(hint)
        if path.is_absolute() and path.name.lower() == "codex.exe":
            yield path
    # Never search the current working directory implicitly on Windows.
    for entry in os.environ.get("PATH", "").split(os.pathsep):
        p = Path(entry.strip('"'))
        if p.is_absolute():
            yield p / "codex.exe"
    yield from binaries(bundled_bin(), "codex.exe")
    yield Path.home() / ".local/bin/codex.exe"
    roaming = os.environ.get("APPDATA")
    if roaming:
        npm = Path(roaming) / "npm/node_modules/@openai/codex"
        for arch in ("x64", "arm64"):
            triple = ("x86_64" if arch == "x64" else "aarch64") + "-pc-windows-msvc"
            for pkg in [npm, npm / "node_modules/@openai" / ("codex-win32-" + arch)]:
                yield pkg / "vendor" / triple / "codex/codex.exe"


def child_env(exe):
    env = os.environ.copy()
    search = [str(Path(exe).parent)]
    base = bundled_bin()
    if Path(exe).is_relative_to(base):
        search.extend(str(f.parent) for f in binaries(base, "rg.exe")[:1])
    env["PATH"] = os.pathsep.join(search + [env.get("PATH", "")])
    return env


@functools.lru_cache(maxsize=6)
def validate(path, mtime, size):
    try:
        probe = subprocess.run(
            [str(path), "--version"],
            stdin=subprocess.DEVNULL,
            capture_output=True,
            creationflags=0x08000000,
            timeout=5,
            env=child_env(path),
        )
        return probe.returncode == 0 and b"codex-cli " in probe.stdout.lower()
    except (OSError, subprocess.TimeoutExpired):
        return False


def resolve_codex():
    seen = set()
    for path in candidates():
        if path in seen or not path.is_absolute():
            continue
        seen.add(path)
        try:
            if not path.is_file():
                continue
            info = path.stat()
            if validate(path, info.st_mtime_ns, info.st_size):
                return str(path)
        except OSError:
            continue
    return None
