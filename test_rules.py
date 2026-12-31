import unittest, tempfile, sqlite3, json
from pathlib import Path
from unittest.mock import patch
import main as m
import rules


class RuleFiles(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        d = Path(temp.name).resolve()
        home = d / "account"
        home.mkdir()
        ctx = patch.multiple(
            m, HOME=home, DATA=d / "state", REPO=d / "state/history", seed={}
        )
        ctx.start()
        self.addCleanup(ctx.stop)
        self.root = d / "demo"
        self.cwd = d / "date" / "work"
        self.current = self.root / "AGENTS.md"
        self.alt = self.root / "AGENTS.override.md"
        self.rule = self.cwd / "AGENTS.md"
        m.put(home / ".codex/AGENTS.md", "Global")
        m.put(self.current, "project")
        m.put(self.alt, "override")
        m.put(self.root / "sub" / "AGENTS.md", "sub")
        m.put(self.root / "alt" / "RULES.md", "fallback")
        m.put(self.rule, "thread")
        m.put(
            home / ".codex/config.toml", 'project_doc_fallback_filenames=["RULES.md"]'
        )
        con = sqlite3.connect(home / ".codex/state_5.sqlite")
        con.executescript(
            'CREATE TABLE threads(cwd TEXT); CREATE TABLE projects(id TEXT,name TEXT); CREATE TABLE project_roots(project_id TEXT,path TEXT); INSERT INTO projects VALUES ("A","测试");'
        )
        con.executemany(
            "INSERT INTO threads VALUES (?)", [(str(self.cwd),), (str(self.cwd),)]
        )
        con.execute('INSERT INTO project_roots VALUES ("A",?)', (str(self.root),))
        con.commit()
        con.close()

    def test_scopes(self):
        files, w = rules.scan(m.HOME, m.DATA, [])
        self.assertEqual(w, [])
        self.assertEqual(len(files), 6)
        self.assertEqual(files[self.current]["scope"], rules.PROJECT)
        self.assertIn("override", files[self.current]["hint"])
        self.assertEqual(files[self.rule]["scope"], rules.WORK)
        self.assertEqual(files[self.rule]["shared"], 2)
        self.assertIn(self.root / "alt" / "RULES.md", files)
        self.assertEqual(files[self.root / "sub" / "AGENTS.md"]["subdir"], "sub")
        m.put(self.alt, " ")
        files, w = rules.scan(m.HOME, m.DATA, [])
        self.assertFalse(files[self.current]["hint"])

    def test_edit(self):
        v = m.Vault(False)
        x = next(x for x in v.items.values() if x["path"] == str(self.current))
        v.save(dict(x, text="revised", note="user note", message="test"))
        self.assertEqual(m.read(self.current), "revised")
        self.assertEqual(m.read(self.rule), "thread")
        history = v.log(x["id"])
        self.assertEqual(v.past(x["id"], history[1]["ref"])["text"], "project")
        with self.assertRaises(ValueError):
            v.save(x)

    def test_rescan_backfill(self):
        skill = m.HOME / ".agents/skills/sample/SKILL.md"
        m.put(skill, "# Demo")
        v = m.Vault(False)
        key = "skills/sample"
        self.assertFalse(v.rescan()["queue"])
        v.configure_ai(True)
        v.scan(True)
        self.assertFalse(v.jobs)
        cache = m.cache_file(key, v.items[key])
        m.put(cache, m.dump({"summary": "旧"}))
        m.put(m.cache_file('AGENTS', v.items['AGENTS']), m.dump({'summary': '全局', 'sections': []}))
        v.prefs["rulesAI"] = False
        self.assertEqual(v.rescan()["queue"], [key])
        v.running = v.jobs.pop()[:2]
        self.assertEqual(v.rescan()["queue"], [key])
        self.assertFalse(v.jobs)
        v.running = None
        v.configure_ai(True)
        expected = {k for k, x in v.items.items() if x["editable"]}
        expected.discard('AGENTS')
        self.assertEqual(set(v.rescan()["queue"]), expected)
        self.assertEqual(len(v.rescan()["queue"]), len(expected))
        for k in expected:
            m.put(m.cache_file(k, v.items[k]), m.dump({"summary": "新", "sections": []}))
        v.jobs.clear()
        self.assertFalse(v.rescan()["queue"])
        m.put(cache, "invalid")
        self.assertEqual(v.rescan()["queue"], [key])
        m.put(skill, "# Changed")
        self.assertEqual(v.rescan()["queue"], [key])
        self.assertEqual(v.jobs[0][1], v.items[key]["hash"])
        v.configure_ai(False)
        self.assertFalse(v.rescan()["queue"])
        v.queue_ai(key, True)
        self.assertEqual(v.rescan()["queue"], [key])

    def test_rule_card_alias(self):
        v = m.Vault(False)
        key = next(k for k, x in v.items.items() if x["path"] == str(self.current))
        x = v.items[key]
        v.save(dict(x, alias="  手写名称 ", note="原备注"))
        v.rescan()
        self.assertEqual(v.items[key]["alias"], "手写名称")
        self.assertEqual(v.items[key]["name"], x["name"])
        self.assertEqual(m.read(self.current), "project")
        v.save(dict(v.items[key], alias=""))
        self.assertEqual(v.items[key]["note"], "原备注")
        self.assertEqual(v.items[key]["alias"], "")
        self.assertEqual(v.past(key, v.log(key)[1]["ref"])["alias"], "手写名称")

    def test_section_cache(self):
        skill = m.HOME / ".agents/skills/sample/SKILL.md"
        m.put(skill, "# Demo\n## 源文件\n保留原件。")
        v = m.Vault(False)
        key = "skills/sample"
        def current():
            return next(x for x in v.catalog()["items"] if x["id"] == key)

        cache = m.cache_file(key, current())
        m.put(cache, m.dump({"summary": "旧概括"}))
        self.assertEqual(current()["sections"], [])
        point = {"heading": "源文件", "point": "保留源文件。"}
        m.put(cache, m.dump({"summary": "用途", "sections": [point, None, {"point": 3}]}))
        self.assertEqual(current()["sections"], [point])
        self.assertEqual(current()["summary"], "用途")
        m.put(skill, "# Demo\n## 新内容\n请检查。")
        v.scan(True)
        self.assertNotIn("sections", current())

    def test_display_names(self):
        skill = m.HOME / ".agents/skills/sample/SKILL.md"
        m.put(skill, "# Sample")
        v = m.Vault(False)
        key = "skills/sample"

        def current():
            return next(x for x in v.catalog()["items"] if x["id"] == key)

        self.assertEqual(current()["suggestion"], "sample")
        head = v.head
        m.put(
            m.cache_file(key, current()),
            m.dump({"title": "自动短名", "summary": "概括"}),
        )
        self.assertEqual(current()["suggestion"], "自动短名")
        m.cache_file(key, current()).unlink()
        m.put(
            m.DATA / "display-names.json",
            m.dump({key: {"title": "本机预设", "icon": "Box"}}),
        )
        v = m.Vault(False)
        self.assertEqual(v.head, head)
        self.assertEqual(current()["suggestion"], "本机预设")
        v.save(dict(current(), alias="自定义名称"))
        self.assertEqual(m.read(skill), "# Sample")
        m.put(skill, "# Sample revised")
        v.scan(True)
        self.assertEqual(current()["alias"], "自定义名称")
        self.assertEqual(current()["name"], "sample")
        v.save(dict(current(), alias=""))
        self.assertEqual(current()["alias"], "")
        self.assertEqual(current()["suggestion"], "本机预设")
        self.assertEqual(v.past(key, v.log(key)[1]["ref"])["alias"], "自定义名称")

    def test_local_card_icons(self):
        m.put(m.HOME / ".agents/skills/demo/SKILL.md", "# Demo")
        v = m.Vault(False)
        head = v.head
        folder = m.DATA / "card-icons"
        key = "skills/demo"
        m.put(folder / "index.json", m.dump({key: "example.png", "invalid": "../test.png"}))
        self.assertEqual(m.load_card_icons(), {})
        (folder / "example.png").write_bytes(b"\x89PNG\r\n\x1a\n")
        v.scan(True)
        self.assertEqual(list(v.catalog()["cardIcons"]), [key])
        self.assertNotIn("cardIcons", v.items[key])
        self.assertEqual(v.head, head)
        m.put(folder / "index.json", "invalid")
        v.scan(True)
        self.assertEqual(v.catalog()["cardIcons"], {})

    def test_card_defaults(self):
        expected = dict(alias=100, name=100, description=100, art=82, tone=100, opacity=100, showArt=True)
        v = m.Vault(False)
        self.assertEqual(v.catalog()["cardDefaults"], expected)
        self.assertEqual(v.prefs["cardStyle"], expected)
        v.shelf_view({"cardStyle": {"art": 92, "opacity": 0}})
        self.assertEqual(m.Vault(False).prefs["cardStyle"], {**expected, "art": 92, "opacity": 0})
        v.shelf_view({"cardStyle": v.catalog()["cardDefaults"]})
        self.assertEqual(m.Vault(False).prefs["cardStyle"], expected)

    def test_icon_size_limit(self):
        v = m.Vault(False)
        self.assertEqual(v.catalog()["cardSizeMax"]["art"], 120)
        for old in (121, 173, 200):
            self.assertEqual(m.load_card_style({"cardStyle": {"art": old}})["art"], 120)
            with self.assertRaises(ValueError):
                v.shelf_view({"cardStyle": {"art": old}})
        self.assertEqual(m.load_card_style({"cardScales": {"art": 80}})["art"], 120)

    def test_upgrade_card_style(self):
        old = dict(alias=122, name=88, description=109, art=42)
        m.put(m.DATA / "settings.json", m.dump({"cardScales": old, "tone": 22}))
        v = m.Vault(False)
        default = dict.fromkeys(m.CARD_BASE, 100) | {"tone": 100, "opacity": 79}
        self.assertEqual(v.prefs["cardStyle"], {**default, "showArt": True})
        v.shelf_view({"cardStyle": {"art": 120, "showArt": False}})
        prefs = m.Vault(False).prefs
        self.assertNotIn("cardScales", prefs)
        self.assertEqual(prefs["cardStyle"], {**default, "art": 120, "showArt": False})
        hidden = m.load_card_style({"cardScales": {"art": 0}})
        self.assertFalse(hidden["showArt"])
        self.assertEqual(hidden["art"], 100)
        self.assertEqual(m.load_card_style({"cardScale": 95})["name"], 108)

    def test_card_color_controls(self):
        legacy = m.load_card_style({"cardStyle": {"tone": 150}})
        self.assertEqual((legacy["tone"], legacy["opacity"]), (100, 96))
        v = m.Vault(False)
        for part in ("tone", "opacity"):
            for invalid in (True, -1, 101, "50", 61.2):
                with self.assertRaises(ValueError):
                    v.shelf_view({"cardStyle": {part: invalid}})
        v.shelf_view({"cardStyle": {"tone": 0, "opacity": 100}})
        v.shelf_view({"cardStyle": {"showArt": False}})
        saved = m.Vault(False).prefs["cardStyle"]
        self.assertEqual((saved["tone"], saved["opacity"], saved["showArt"]), (0, 100, False))
        v.shelf_view({"cardStyle": {"opacity": 0}})
        saved = m.Vault(False).prefs["cardStyle"]
        self.assertEqual((saved["tone"], saved["opacity"]), (0, 0))

    def test_source_badge_is_local_and_independent_of_alias(self):
        m.put(m.HOME / ".agents/skills/@org/demo/SKILL.md", "# Demo")
        m.put(m.HOME / ".codex/skills/.system/helper/SKILL.md", "# Built-in")
        v = m.Vault(False)
        key = "skills/@org/demo"
        x = v.items[key]
        v.save(dict(x, alias="我的备注名", note="手写说明"))
        head = v.head
        path = m.DATA / "third-party.json"

        def marked():
            return [i for i in v.catalog()["items"] if i["thirdParty"]]

        self.assertEqual(marked(), [])
        m.put(path, m.dump([key, key, "missing", None, *v.items.keys()]))
        (card,) = marked()
        self.assertEqual((card["id"], card["alias"], card["note"]),
                         (key, "我的备注名", "手写说明"))
        for data in ("[]", "null", "bad json", "{}"):
            m.put(path, data)
            self.assertEqual(marked(), [])
        self.assertEqual(v.head, head)
        self.assertEqual(m.git("status", "--porcelain").strip(), "")

    def test_local_shelf_preferences(self):
        skill = m.HOME / ".agents/skills/demo/SKILL.md"
        m.put(skill, "# Demo")
        v = m.Vault(False)
        head = v.head
        x = next(x for x in v.items.values() if not x["rule"])
        key = x["id"]
        v.shelf_view({"favorite": key, "active": True})
        v.shelf_view({"groups": {x["category"]: "closed"}})
        for invalid in (True, 11, 29, "16", 14.5):
            with self.assertRaises(ValueError):
                v.shelf_view({"fontSize": invalid})
        v.shelf_view({"fontSize": 20})
        for part in m.CARD_BASE:
            for invalid in (False, 49, 201, "125", 110.5):
                with self.assertRaises(ValueError):
                    v.shelf_view({"cardStyle": {part: invalid}})
        for invalid in ([], 95, {}, {"showArt": 1}, {"other": 99}, {"art": 90, "name": 201}):
            with self.assertRaises(ValueError):
                v.shelf_view({"cardStyle": invalid})
        self.assertEqual(v.prefs["cardStyle"], m.CARD_DEFAULTS)
        expected = dict(alias=50, name=200, description=116, art=110, tone=58, opacity=0, showArt=False)
        for part, value in expected.items():
            v.shelf_view({"cardStyle": {part: value}})
        m.put(m.DATA / "settings.json", m.dump({**v.prefs, "grid": False}))
        with self.assertRaises(ValueError):
            v.shelf_view({"favorite": "AGENTS", "active": True})
        with self.assertRaises(ValueError):
            v.shelf_view({"groups": {x["category"]: "invalid"}})
        reloaded = m.Vault(False)
        catalog = reloaded.catalog()
        self.assertEqual(catalog["favorites"], [key])
        self.assertEqual(catalog["groups"][x["category"]], "closed")
        self.assertNotIn("grid", catalog)
        self.assertEqual(catalog["cardStyle"], expected)
        self.assertEqual(catalog["cardBase"], m.CARD_BASE)
        self.assertEqual(catalog["fontSize"], 20)
        self.assertEqual(reloaded.head, head)
        self.assertEqual(m.read(skill), "# Demo")
        self.assertEqual(m.git("status", "--porcelain").strip(), "")
        reloaded.shelf_view({"favorite": key, "active": False})
        self.assertEqual(reloaded.catalog()["favorites"], [])

    def test_mirror(self):
        body = "# ChatGPT project context\nproject “Demo”\n## Project instructions\nexample"
        m.put(self.current, body)
        m.put(self.rule, body)
        v = m.Vault(False)
        mirrors = [x for x in v.items.values() if x["rule"]["mirror"]]
        self.assertEqual(len(mirrors), 1)
        x = mirrors[0]
        self.assertFalse(x["editable"])
        self.assertEqual(len(x["rule"]["aliases"]), 1)
        with self.assertRaises(ValueError):
            v.save(dict(x, text="error"))
        v.save(dict(x, note="note"))
        self.assertEqual(m.read(self.current), body)
        self.assertEqual(m.read(self.rule), body)


if __name__ == "__main__":
    unittest.main()
