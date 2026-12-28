import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import main as m
from skill_trash import LIFETIME


class SkillTrashTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        base = Path(tmp.name).resolve()
        ctx = patch.multiple(
            m,
            HOME=base / "user",
            DATA=base / "data",
            REPO=base / "data/history",
            seed={},
        )
        ctx.start()
        self.addCleanup(ctx.stop)
        self.folder = m.HOME / ".agents/skills/@sample/photo"
        self.file = self.folder / "SKILL.md"
        self.asset = self.folder / "assets/sample.bin"
        m.put(self.file, "---\nname: photo\ndescription: demo\n---\nMy skill")
        m.put(self.asset, b"\x00\x01")
        m.put(m.HOME / ".codex/skills/.system/helper/SKILL.md", "built-in")
        m.put(m.HOME / ".codex/AGENTS.md", "rule")
        self.v = m.Vault(False)
        self.key = "skills/@sample/photo"

    def prepare(self):
        return self.v.trash_action("prepare", self.v.items[self.key])

    def remove(self):
        return self.v.trash_action(
            "move", {"id": self.key, "token": self.prepare()["token"]}
        )

    def test_restore_full_folder_after_restart(self):
        self.v.save(
            dict(self.v.items[self.key], note="notes", alias="My photo", message="")
        )
        self.v.shelf_view({"favorite": self.key, "active": True})
        head = self.v.head
        self.v.jobs.append((self.key, "mock", True))
        result = self.remove()
        self.assertFalse(self.folder.exists())
        self.assertFalse(self.v.jobs)
        self.assertNotIn(self.key, self.v.items)
        (row,) = result["trash"]
        self.assertEqual(row["expires"] - row["deleted"], 30 * 86400000)
        self.assertEqual(row["alias"], "My photo")
        v = m.Vault(False)
        self.assertNotIn(self.key, v.items)
        self.assertEqual(v.catalog()["trash"], [row])
        self.assertFalse(v.trash_action("restore", row)["trash"])
        self.assertEqual(self.asset.read_bytes(), b"\x00\x01")
        self.assertEqual(v.items[self.key]["note"], "notes")
        self.assertEqual(v.items[self.key]["alias"], "My photo")
        self.assertIn(self.key, v.prefs["favorites"])
        self.assertEqual(v.head, head)
        with self.assertRaises(ValueError):
            v.trash_action("restore", row)

    def test_confirmation_and_changed_attachment(self):
        plan = self.prepare()
        self.assertEqual(plan["count"], 2)
        with self.assertRaises(ValueError):
            self.v.trash_action("move", {"id": self.key})
        m.put(self.asset, b"replaced")
        with self.assertRaises(ValueError):
            self.v.trash_action("move", {"id": self.key, "token": plan["token"]})
        self.assertTrue(self.file.is_file())
        with self.assertRaises(ValueError):
            self.v.trash_action("prepare", dict(self.v.items[self.key], path="changed"))
        self.assertFalse(self.v.catalog()["trash"])

    def test_expiry_and_invalid_records(self):
        if os.name == "nt":
            self.asset.chmod(0o444)
        (row,) = self.remove()["trash"]
        trash = m.HOME / ".agents/.skill-shelf-trash"
        other = trash / "unmanaged/file"
        m.put(other, "safe")
        until = row["expires"] / 1000
        with patch("skill_trash.time.time", return_value=until - 1):
            self.assertEqual(self.v.trash.records(True)[0], [row])
        with patch("skill_trash.time.time", return_value=until):
            with self.assertRaises(ValueError):
                self.v.trash_action("restore", row)
            self.assertEqual(self.v.trash.records(True), ([], []))
        self.assertFalse((trash / row["id"]).exists())
        self.assertTrue(other.exists())
        self.assertEqual(LIFETIME, 30 * 86400)

    def test_conflict_and_path_safety(self):
        (row,) = self.remove()["trash"]
        m.put(self.file, "new")
        with self.assertRaises(ValueError):
            self.v.trash_action("restore", row)
        self.assertEqual(self.file.read_text(), "new")
        with self.assertRaises(ValueError):
            self.v.trash_action("restore", {"id": "../anything"})
        self.assertEqual(self.v.catalog()["trash"], [row])

    def test_changed_trash_not_purged(self):
        (row,) = self.remove()["trash"]
        content = m.HOME / ".agents/.skill-shelf-trash" / row["id"] / "content"
        m.put(content / "added.txt", "keep")
        with patch("skill_trash.time.time", return_value=row["expires"] / 1000 + 1):
            self.assertTrue(self.v.trash.records(True)[1])
        self.assertTrue((content / "added.txt").exists())

    def test_codex_root_and_expired_confirmation(self):
        file = m.HOME / ".codex/skills/example/SKILL.md"
        m.put(file, "extra")
        self.v.scan()
        item = self.v.items["skills/example"]
        plan = self.v.trash_action("prepare", item)
        with (
            patch("skill_trash.time.monotonic", return_value=float("inf")),
            self.assertRaises(ValueError),
        ):
            self.v.trash_action("move", dict(item, token=plan["token"]))
        self.assertTrue(file.exists())
        plan = self.v.trash_action("prepare", item)
        (row,) = self.v.trash_action("move", dict(item, token=plan["token"]))["trash"]
        self.assertFalse(file.exists())
        self.v.trash_action("restore", row)
        self.assertTrue(file.exists())

    def test_personal_only(self):
        for key in ("system/.system/helper", "AGENTS"):
            with self.assertRaises(ValueError):
                self.v.trash_action("prepare", self.v.items[key])
        m.put(self.folder / "nested/SKILL.md", "other skill")
        with self.assertRaises(ValueError):
            self.prepare()
        self.assertTrue(self.file.exists())

    def test_reparse_point(self):
        outside = m.HOME / "other"
        m.put(outside / "keep.txt", "safe")
        link = self.folder / "docs"
        if os.name == "nt":
            import _winapi

            _winapi.CreateJunction(str(outside), str(link))
        else:
            link.symlink_to(outside, target_is_directory=True)
        with self.assertRaises(ValueError):
            self.prepare()
        self.assertTrue((outside / "keep.txt").exists())
