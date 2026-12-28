import os
import tempfile
import unittest
from unittest.mock import patch
from pathlib import Path
import codex_cli as cli


class Discovery(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name).resolve()
        env = patch.dict(
            os.environ,
            {
                "LOCALAPPDATA": str(self.home),
                "PATH": "",
                "CODEX_APP_RUNTIME_CLI_PATH": "",
                "APPDATA": "",
            },
        )
        env.start()
        self.addCleanup(env.stop)

    def fake(self, folder, name="codex.exe"):
        exe = cli.bundled_bin() / folder / name
        exe.parent.mkdir(parents=True, exist_ok=True)
        exe.write_text("fake")
        return exe

    def test_desktop(self):
        exe = self.fake("versionA")
        rg = self.fake("versionB", "rg.exe")
        with patch.object(cli, "validate", return_value=True):
            self.assertEqual(cli.resolve_codex(), str(exe))
            self.assertIn(str(rg.parent), cli.child_env(exe)["PATH"])
            self.assertEqual(os.environ["PATH"], "")
            newer = self.fake("versionC")
            os.utime(newer, (2000000000, 2000000000))
            self.assertEqual(cli.resolve_codex(), str(newer))

    def test_invalid_skipped(self):
        good = self.fake("good")
        bad = self.fake("bad")
        os.environ["CODEX_APP_RUNTIME_CLI_PATH"] = str(bad)
        with patch.object(cli, "validate", side_effect=lambda p, *a: p == good):
            self.assertEqual(cli.resolve_codex(), str(good))

    def test_explicit_path(self):
        first = self.fake("first")
        self.fake("second")
        os.environ["PATH"] = str(first.parent)
        with patch.object(cli, "validate", return_value=True):
            self.assertEqual(cli.resolve_codex(), str(first))
