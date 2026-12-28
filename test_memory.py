import unittest, tempfile, sqlite3, hashlib, json, os
from pathlib import Path
from unittest.mock import patch
from contextlib import closing
import memory_view as mem
import main


class MemoryReading(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.user = Path(tmp.name).resolve()
        self.h = self.user / ".codex"
        self.h.mkdir()
        self.root = self.h / "memories_v2"
        self.old = self.h / "memories"
        self.db = self.h / "memories_1.sqlite"
        self.write(
            self.h / "config.toml",
            "[features]\nmemories = true\n[memories]\ngenerate_memories = true\nuse_memories = false\n",
        )

    def write(self, path, text):
        path.parent.mkdir(exist_ok=True, parents=True)
        path.write_text(text, "utf8")

    def query(self, **kw):
        return mem.lookup(kw, self.h)

    def test_empty(self):
        d = self.query()
        self.assertEqual(d["total"], 0)
        self.assertEqual(d["config"], dict(enabled=True, generate=True, use=False))
        self.assertFalse(self.root.exists())
        self.assertFalse(self.db.exists())

    def test_search(self):
        for d in (self.root, self.old):
            self.write(d / "memory_summary.md", "## 示例摘要\n偏好分项目整理")
        self.write(self.root / "MEMORY.md", "正文\n演示条目")
        self.write(self.root / "rollout_summaries" / "demo.md", "# 测试主题\n素材清点")
        self.write(self.root / "skills" / "demo" / "SKILL.md", "另一种经验")
        self.write(self.h / "sessions" / "fake.md", "非常私密的聊天")
        d = self.query()
        self.assertEqual(d["total"], 4)
        self.assertEqual(len(d["rows"][0]["sources"]), 2)
        self.assertEqual(self.query(query="私密")["total"], 0)
        row = self.query(query="素材 测试")["rows"][0]
        self.assertEqual(row["kind"], "对话摘要")
        self.assertIn("清点", self.query(id=row["id"])["text"])
        self.assertRaises(ValueError, self.query, id="../config.toml")
        self.write(self.root / "rollout_summaries" / "demo.md", "新内容")
        self.assertRaises(ValueError, self.query, id=row["id"])

    def test_db(self):
        with closing(sqlite3.connect(self.db)) as c:
            c.execute(
                "CREATE TABLE stage1_outputs (thread_id text,raw_memory text,rollout_summary text,generated_at integer)"
            )
            c.execute(
                "insert into stage1_outputs values('abcd','示例候选','摘要内容',1790000000)"
            )
            c.commit()
        original = self.db.read_bytes()
        d = self.query(query="示例候选")
        self.assertEqual(d["total"], 1)
        self.assertEqual(d["rows"][0]["kind"], "提取记录")
        self.assertEqual(self.db.read_bytes(), original)
        self.assertNotIn("abcd", str(d))

    def test_private(self):
        self.write(self.root / "AGENTS.md", "private-example-memory")
        self.write(self.root / "skills/test/SKILL.md", "private-example-memory")
        self.write(self.h / "AGENTS.md", "global")
        data = self.user / "shelf"
        repo = data / "history"
        self.write(data / "folders.json", json.dumps([str(self.root)]))
        with (
            patch.dict(os.environ, {"CODEX_HOME": str(self.h)}),
            patch.multiple(main, DATA=data, HOME=self.user, REPO=repo),
        ):
            v = main.Vault(False)
            before = v.head
            self.assertTrue(mem.lookup({})["total"])
            v.scan(True)
            self.assertEqual(before, v.head)
            self.assertNotIn("private-example-memory", str(v.catalog()))
            self.assertFalse(
                main.git("grep", "private-example-memory", "HEAD", check=False)
            )
            self.assertEqual(len(v.items), 1)


if __name__ == "__main__":
    unittest.main()
