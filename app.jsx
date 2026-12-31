import MemoryPanel from "./MemoryPanel";
import React, { useState as state, useEffect as effect, useRef } from "react";
import { createRoot } from "react-dom/client";
import MDEditor from "@uiw/react-md-editor";
import sanitize from "rehype-sanitize";
import {
  MousePointer2,
  FileScan,
  ListChecks,
  Presentation,
  Sheet,
  ChartColumn,
  PanelsTopLeft,
  ChartPie,
  PackageOpen,
  Clapperboard,
  Video,
  Table2,
  CalendarDays,
  ContactRound,
  HardDrive,
  BellRing,
  Mail,
  AudioLines,
  Network,
  Workflow,
  Bot,
  Brush,
  Images,
  Palette,
  ScanLine,
  ArrowRightLeft,
  Armchair,
  Terminal,
  Download,
  Brain,
  Star,
  ChevronsUpDown,
  ChevronsDownUp,
  Sparkles,
  Layers,
  Library,
  BookOpen,
  FileText,
  Box,
  Film,
  Image,
  PenTool,
  Wrench,
  Send,
  MessagesSquare,
  Shapes,
  Settings2,
  SlidersHorizontal,
  Command,
  History,
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Check,
  Search,
  RefreshCw,
  Folder,
  Clock,
  Copy,
  Save,
  Pencil,
  X,
  LockKeyhole,
  GitBranch,
  CloudUpload,
  RotateCcw,
  FileCheck2,
  NotebookPen,
  Pin,
  Tags,
  Plus,
  ScanSearch,
  LoaderCircle,
  Monitor,
  Archive,
  Trash2,
} from "lucide-react";
import "./style.css";
import { outline, splitBody, markPositions } from "./outline.mjs";
const key = location.hash.slice(1),
  opts = {
    rehypePlugins: [sanitize],
    components: {
      a: ({ children }) => <span className="link">{children}</span>,
      img: () => null,
    },
  };
const api = async (name, data = {}) => {
  const r = await fetch("/" + name, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Key": key },
    body: JSON.stringify(data),
  });
  if (r.status === 403) throw Error("请重新启动 Codex 个性化管理。");
  const v = await r.json();
  if (!r.ok) throw Error(v.error);
  return v;
};
const fmt = (t, long = false) =>
  new Date(t)
    .toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      ...(long ? { hour: "2-digit", minute: "2-digit" } : {}),
    })
    .replaceAll("/", "-");
const palettes = {
  三维动画: ["#3866d7", "#eaf0ff", Box],
  后期制作: ["#7755cc", "#f0eaff", Film],
  视觉设计: ["#b85c32", "#fceee2", PenTool],
  钉钉: ["#128083", "#e0f4f3", Send],
  内容发布: ["#b04570", "#fbe9f2", MessagesSquare],
  工具: ["#557083", "#e9eff3", Wrench],
  规则: ["#3866d7", "#eaf0ff", FileText],
  系统: ["#5c6d87", "#e9eff3", Settings2],
  插件: ["#22856b", "#e0f4ec", Shapes],
};
const paint = (c) => palettes[c] || ["#7a65b0", "#efeafb", Folder];
const Icon = ({ c, size = 19 }) => {
  let [color, background, I] = paint(c);
  return (
    <span className="icon" style={{ color, background }}>
      <I size={size} />
    </span>
  );
};
const skillIcons = {
  MousePointer2,
  FileText,
  FileScan,
  ListChecks,
  Presentation,
  Sheet,
  ChartColumn,
  PanelsTopLeft,
  ChartPie,
  PackageOpen,
  Clapperboard,
  Box,
  Video,
  History,
  Search,
  Table2,
  CalendarDays,
  MessagesSquare,
  ContactRound,
  HardDrive,
  BellRing,
  Mail,
  AudioLines,
  Network,
  Workflow,
  Bot,
  BookOpen,
  Brush,
  Sparkles,
  Images,
  Palette,
  ScanLine,
  Layers,
  ArrowRightLeft,
  Armchair,
  Send,
  Terminal,
  Image,
  Settings2,
  FileCheck2,
  PenTool,
  Download,
};
const tones = [
  ["#255ec5", "#e8f0ff"],
  ["#7345c3", "#f0e9ff"],
  ["#087667", "#dcf6ef"],
  ["#b24a15", "#fff0df"],
  ["#ae366e", "#fee7f3"],
  ["#106f97", "#dff3ff"],
];
const displayName = (x) => x.alias || x.suggestion || x.name;
function SkillIcon({ item }) {
  if (item.rule) return <Icon c={item.category} />;
  const index = Object.keys(skillIcons).indexOf(item.icon);
  const symbol = index < 0 ? null : skillIcons[item.icon];
  const task = displayName(item) + " " + item.name;
  const Glyph =
    symbol ||
    (/搜索|查找|search/i.test(task)
      ? Search
      : /图像|照片|图片|image|photo/i.test(task)
        ? Image
        : /视频|剪辑|video/i.test(task)
          ? Film
          : /文档|document/i.test(task)
            ? FileText
            : paint(item.category)[2]);
  const code =
    index < 0 ? [...item.id].reduce((n, c) => n + c.codePointAt(0), 0) : index;
  const [color, background] = tones[code % tones.length];
  return (
    <span
      className="skill-mark"
      aria-hidden="true"
      style={{ "--ink": color, "--tint": background }}
    >
      <Glyph size={23} />
    </span>
  );
}
function Github() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
      <path d="M12 1C5.9 1 1 6 1 12.1c0 4.9 3.2 9.1 7.6 10.5.6.1.8-.2.8-.5v-2c-3.1.7-3.7-1.3-3.7-1.3-.5-1.3-1.3-1.6-1.3-1.6-1-.7.1-.7.1-.7 1.1.1 1.7 1.2 1.7 1.2 1 1.7 2.6 1.2 3.2.9.1-.7.4-1.2.7-1.5-2.5-.3-5.1-1.2-5.1-5.5 0-1.2.4-2.2 1.1-3-.1-.3-.5-1.4.1-3 0 0 .9-.3 3.1 1.1a10.7 10.7 0 0 1 5.6 0C17.1 5.3 18 5.6 18 5.6c.6 1.6.2 2.7.1 3 .7.8 1.1 1.8 1.1 3 0 4.3-2.6 5.2-5.1 5.5.4.3.8 1.1.8 2.1v3c0 .3.2.6.8.5A11.1 11.1 0 0 0 12 1Z" />
    </svg>
  );
}
import { Etching } from "./Etching";
const artIcons = [
  "Box",
  "Video",
  "History",
  "Clapperboard",
  "Layers",
  "Brush",
  "Sparkles",
  "Images",
  "Palette",
  "ScanLine",
  "Armchair",
  "Send",
  "PackageOpen",
  "Search",
  "ArrowRightLeft",
];
function CardArt({ item, image }) {
  const [failed, setFailed] = state(null);
  if (image && failed !== image && !item.rule) {
    return (
      <img
        className="art app-icon"
        alt=""
        draggable={false}
        src={image}
        onError={() => setFailed(image)}
      />
    );
  }
  const id = artIcons.indexOf(item.icon);
  return id >= 0 && !item.rule ? (
    <Etching id={id} />
  ) : (
    <SkillIcon item={item} />
  );
}
const cardName = (x) => x.name;
const summary = (x) =>
  x.note.trim() || (x.ai ? x.summary : x.cardSummary) || x.summary;
function Outline({ text, points, onJump, selected }) {
  const rows = React.useMemo(() => outline(text, points), [text, points]);
  const panel = useRef(null);
  React.useLayoutEffect(() => {
    if (selected)
      panel.current
        ?.querySelector('[aria-current="location"]')
        ?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  if (!rows.length) return null;
  return (
    <nav className="outline" ref={panel} aria-label="正文提要">
      <div className="outline-title">
        <b>正文提要</b>
        <small>
          {rows.some((r) => r.ai) ? "含 Codex 提炼" : "本地摘录"} · 点击跳到正文
        </small>
      </div>
      {rows.map((r) => (
        <button
          key={r.line}
          aria-current={selected === r.line ? "location" : undefined}
          className={r.level ? "subsection" : ""}
          style={{ "--indent": Math.min(3, r.level) }}
          onClick={() => onJump(r.line)}
        >
          <span className="outline-num">{r.number}</span>
          <span className="outline-text">
            {r.title && <strong>{r.title}</strong>}
            {r.point && <span>{r.point}</span>}
          </span>
          <ChevronRight size={15} />
        </button>
      ))}
    </nav>
  );
}
function BodyPreview({ text, jump }) {
  const { metadata, body } = splitBody(text);
  const box = useRef(null);
  React.useLayoutEffect(() => {
    if (!jump || !box.current) return;
    const pane = box.current.closest(".reading");
    const target = pane.querySelector('[data-reader-line="' + jump + '"]');
    if (target) {
      target.classList.add("jump-target");
      target.scrollIntoView({ block: "start" });
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }
  }, [jump, text]);
  return (
    <div ref={box} className="document-body">
      {body.trim() && metadata ? (
        <details className="metadata">
          <summary>文件头信息</summary>
          <pre>{metadata}</pre>
        </details>
      ) : null}
      {body.trim() ? (
        <MDEditor.Markdown
          source={body}
          {...opts}
          rehypePlugins={[sanitize, markPositions]}
        />
      ) : (
        <pre>{text}</pre>
      )}
    </div>
  );
}
function CardAlias({ item, onSave, tell }) {
  const [editing, edit] = state(null);
  const [saving, setSaving] = state(false);
  const finishing = useRef(false);
  const begin = () => {
    finishing.current = false;
    edit(item);
  };
  const finish = async (input, cancel = false) => {
    if (finishing.current) return;
    finishing.current = true;
    const value = input.value.trim().replace(/\s+/g, " ");
    if (cancel || value === editing.alias) {
      edit(null);
      return;
    }
    setSaving(true);
    try {
      await onSave(editing, value);
      edit(null);
    } catch (error) {
      finishing.current = false;
      tell(error.message);
    } finally {
      setSaving(false);
    }
  };
  if (editing)
    return (
      <input
        className="card-alias alias-input"
        autoFocus
        aria-label={"卡片备注名 · " + item.name}
        maxLength={24}
        placeholder="输入备注名"
        defaultValue={editing.alias}
        readOnly={saving}
        onFocus={(e) => e.target.select()}
        onClick={(e) => e.stopPropagation()}
        onBlur={(e) => finish(e.currentTarget)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          if (
            e.key === "Enter" ||
            e.key === "Escape" ||
            (e.ctrlKey && e.key === "s")
          ) {
            e.preventDefault();
            finish(e.currentTarget, e.key === "Escape");
          }
        }}
      />
    );
  return (
    <button
      className={"card-alias" + (item.alias ? " named" : "")}
      title={item.alias ? "单击编辑备注名 · " + item.alias : "单击添加备注名"}
      aria-label={
        (item.alias ? "编辑备注名" : "添加备注名") + " · " + item.name
      }
      onClick={(e) => {
        e.stopPropagation();
        begin();
      }}
    >
      {item.alias ? (
        <>
          <span>{item.alias}</span>
          <Pencil size={13} />
        </>
      ) : (
        <>
          <Pencil size={14} />
          <span>备注名</span>
        </>
      )}
    </button>
  );
}

const cardParts = {
  alias: "备注名",
  name: "技能原名",
  description: "用途说明",
  art: "图标大小",
  tone: "图标浓度",
  opacity: "图标不透明度",
};
function ShelfSlider({
  title,
  value,
  preview,
  commit,
  disabled,
  sizeMax,
  limited,
}) {
  const [draft, setDraft] = state(null);
  const original = useRef(value);
  const min = sizeMax ? 50 : 0,
    max = sizeMax ?? 100;
  return (
    <div
      className="tone"
      title={
        limited
          ? "为保持底边对齐，图标已达到卡片剩余空间的上限。缩小下方文字可腾出空间。"
          : undefined
      }
    >
      <span>
        {title}
        {limited && " *"}
      </span>
      <label className="percentage">
        <input
          type="number"
          inputMode="numeric"
          aria-label={title + "百分比"}
          min={min}
          max={max}
          step={1}
          disabled={disabled}
          value={draft ?? value}
          onFocus={(e) => {
            original.current = value;
            e.currentTarget.select();
          }}
          onChange={(e) => {
            const { value: text, valueAsNumber: n } = e.currentTarget;
            setDraft(text);
            if (Number.isInteger(n) && n >= min && n <= max) preview(n);
          }}
          onBlur={(e) => {
            const n = e.currentTarget.valueAsNumber;
            const next = Number.isFinite(n)
              ? Math.max(min, Math.min(max, Math.round(n)))
              : original.current;
            setDraft(null);
            if (next !== original.current) commit(next);
            else if (next !== value) preview(next);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              e.currentTarget.value = String(original.current);
              e.currentTarget.blur();
            } else if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
        />
        %
      </label>
      <input
        type="range"
        aria-label={title}
        min={min}
        max={max}
        step={1}
        disabled={disabled}
        value={value}
        aria-valuetext={value + "%"}
        onChange={(e) => preview(+e.target.value)}
        onPointerUp={(e) => commit(+e.currentTarget.value)}
        onKeyUp={(e) => {
          if (
            e.key.startsWith("Arrow") ||
            ["Home", "End", "PageUp", "PageDown"].includes(e.key)
          )
            commit(+e.currentTarget.value);
        }}
      />
    </div>
  );
}

function TrashDialog({
  plan,
  rows,
  errors,
  busy,
  refreshing,
  dismiss,
  onConfirm,
  restore,
}) {
  const dialog = useRef(null);
  effect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  const [error, setError] = state("");
  async function act(fn) {
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <dialog
      className={"trash-dialog" + (plan ? " removing" : "")}
      ref={dialog}
      aria-labelledby="trash-heading"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) dismiss();
      }}
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (!busy && e.target === dialog.current) dismiss();
      }}
    >
      <div className="trash-body">
        <div className="line">
          <h2 id="trash-heading">{plan ? "确认删除技能？" : "回收箱"}</h2>
          <button
            className="mini"
            aria-label="关闭弹窗"
            onClick={dismiss}
            disabled={busy}
          >
            <X />
          </button>
        </div>
        {plan ? (
          <>
            <div className="trash-target">
              <strong>{plan.name}</strong>
              <div className="trash-path">{plan.folder}</div>
            </div>
            <p>
              整个目录（共 {plan.count} 个文件）将移入回收箱。{plan.days}{" "}
              天内可恢复，之后自动清除。备注和版本历史会保留。
            </p>
          </>
        ) : (
          <>
            <p>删除后保留 30 天，到期自动清除。恢复时不会覆盖已有文件。</p>
            {errors.map((s, i) => (
              <div className="warn" key={i}>
                {s}
              </div>
            ))}
            <div className="trash-list">
              {!rows.length && !errors.length && (
                <div className="trash-empty">
                  <Trash2 size={30} />
                  回收箱是空的
                </div>
              )}
              {rows.map((row) => (
                <div className="trash-row" key={row.id}>
                  <div>
                    <strong>{row.alias || row.name}</strong>
                    {row.alias && <small>　{row.name}</small>}
                    <div className="trash-path">{row.path}</div>
                    <small>
                      {fmt(row.deleted, true)} 删除　·　{fmt(row.expires, true)}{" "}
                      到期
                    </small>
                  </div>
                  <button
                    className="btn"
                    disabled={busy || refreshing || Date.now() >= row.expires}
                    onClick={() => act(() => restore(row))}
                  >
                    <RotateCcw size={15} />
                    恢复
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
        {error && (
          <div role="alert" className="warn">
            {error}
          </div>
        )}
        {plan && (
          <div className="trash-actions">
            <button className="btn" disabled={busy} onClick={dismiss}>
              取消
            </button>
            <button
              className="btn confirm-trash"
              disabled={busy}
              onClick={() => act(onConfirm)}
            >
              <Trash2 size={16} />
              确认移入回收箱
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}

function App() {
  const [data, set] = state({ items: [], errors: [] }),
    [filter, F] = state("个人"),
    [searchInput, Q] = state(""),
    [fullText, setFullText] = state(false),
    [sort, S] = state("分类"),
    [item, I] = state(null),
    [tab, T] = state("概览"),
    [draft, D] = state({}),
    [modal, M] = state(""),
    [msg, N] = state(""),
    [busy, B] = state(""),
    [repo, R] = state(""),
    [accepted, A] = state(false),
    [hist, H] = state([]),
    [past, P] = state(null),
    [check, C] = state(""),
    [version, V] = state(""),
    [folderPath, setFolderPath] = state(""),
    [loaded, L] = state(false);
  const [trashPlan, setTrashPlan] = state(null);
  const [jump, setJump] = state(null);
  const [settingsOpen, setSettingsOpen] = state(false);
  const [styleDraft, setStyleDraft] = state({});
  const style = { ...data.cardStyle, ...styleDraft };
  const scale = (part) =>
    ((data.cardBase?.[part] ?? 100) * (style[part] ?? 100)) / 10000;
  // At large sizes, spend the available height on text before margins.
  const aliasHeight = Math.max(30, 18 * scale("alias"));
  const nameLine = Math.max(
    1.12 * 20 * scale("name"),
    Math.min(23, 1.3 * 20 * scale("name")),
  );
  const descLine = Math.min(
    1.3 * 14 * scale("description"),
    Math.max(20, 1.16 * 14 * scale("description")),
  );
  const spare = 128 - aliasHeight - nameLine - descLine;
  // Anchor to the text, excluding the alias button's extra click target.
  const aliasEdge = (aliasHeight + 15 * scale("alias")) / 2;
  const requestedArt = style.showArt ? 100 * scale("art") : 0;
  // Reserve the name and description before fitting oversized icons.
  const aliasTop = Math.max(
    Math.min(33 - aliasHeight / 2, spare * 0.3),
    Math.min(spare - 12, requestedArt + 5 - aliasEdge),
  );
  const artBottom = aliasTop + aliasEdge;
  const artSize = Math.min(requestedArt, artBottom - 5);
  const bottom = Math.min(14, spare * 0.38);
  const textGap = Math.min(4, spare * 0.18);
  const titleLines =
    128 - aliasTop - aliasHeight - descLine - textGap - 4 >= 2 * nameLine + 3
      ? 2
      : 1;
  const mix = (orig, quiet) =>
    "color-mix(in srgb, " + orig + " 22%, " + quiet + ")";

  const query = searchInput.trim();
  const main = useRef(),
    search = useRef(),
    timer = useRef(),
    task = useRef(0),
    pending = useRef(0);
  const tell = (t) => {
    clearTimeout(timer.current);
    N(t);
    timer.current = setTimeout(() => N(""), 4500);
  };
  const run = async (label, fn) => {
    if (task.current) return;
    task.current = 1;
    B(label);
    try {
      await fn();
    } catch (e) {
      tell(e.message);
    } finally {
      B("");
      task.current = 0;
    }
  };
  async function load(mode) {
    return run(mode === "auto" ? "" : "scan", async () => {
      let d = await api("list", { refresh: mode });
      set(d);
      L(true);
      if (mode === "full") {
        if (!d.autoAI) tell("清单已刷新 · 自动概括未开启");
        else if (d.queue.length)
          tell("已扫描，正在更新 " + d.queue.length + " 份概括");
        else tell("清单已刷新 · 无需更新概括");
      }
    });
  }
  effect(() => {
    load("");
    let t = setInterval(() => api("ping").catch(() => {}), 60000);
    return () => clearInterval(t);
  }, []);
  effect(() => {
    const t = setInterval(() => {
      if (!item && !modal && !document.hidden && filter !== "记忆")
        load("auto");
    }, 18000);
    return () => clearInterval(t);
  }, [item, modal, filter]);
  const queue = data.queue || [];
  const working = item && queue.includes(item.id);
  const generate = () =>
    run("生成中", async () => {
      const d = await api("abstract", { id: item.id, hash: item.hash });
      set(d);
      M("");
      tell("已提交到本机 Codex");
    });
  const config = () =>
    run("设置中", async () => {
      const d = await api("configure", { autoAI: !data.autoAI });
      set(d);
      M("");
      tell(
        d.autoAI
          ? "已开启 · 点「重新扫描」补齐已有文档的概括"
          : "已关闭自动概括",
      );
    });
  effect(() => {
    if (!queue.length) return;
    let cancelled = false;
    const t = setInterval(async () => {
      if (task.current) return;
      try {
        const d = await api("list");
        if (cancelled || task.current) return;
        set(d);
        if (item) {
          const updated = d.items.find((x) => x.id === item.id);
          if (
            updated &&
            updated.hash === item.hash &&
            updated.version === item.version
          )
            I(updated);
        }
        if (!d.queue.length) tell(d.aierror || "Codex 概括已更新");
      } catch {}
    }, 2000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [data, item]);
  const { items, errors, favorites = [], groups = {} } = data;
  const reading = tab === "正文" || tab === "编辑";
  const fontSize = data.fontSize ?? 16;
  const stars = new Set(favorites);
  const isFavorite = (x) => !x.rule && stars.has(x.id);
  // A background scan must not swallow a click. Serialize only view changes.
  const writes = useRef(Promise.resolve());
  const updateShelf = (change) => {
    writes.current = writes.current
      .then(async () => {
        const prefs = await api("shelf", change);
        set((prev) => ({ ...prev, ...prefs }));
      })
      .catch((error) => tell(error.message));
  };
  const previewStyle = (change) =>
    setStyleDraft((prev) => ({ ...prev, ...change }));
  function saveStyle(change) {
    previewStyle(change);
    updateShelf({ cardStyle: change });
  }
  effect(() => {
    main.current?.scrollTo(0, 0);
  }, [filter, query, sort, fullText]);
  const pers = items.filter((i) => i.kind === "个人");
  const scopes = ["全局规则", "项目规则", "工作目录规则"];
  const inRules = scopes.includes(filter) || filter === "全部规则";
  const ruleMatch = (i, f) =>
    f === "全部规则"
      ? !!i.rule
      : i.rule?.scope === f ||
        (f === "工作目录规则" &&
          i.rule?.scope === "项目规则" &&
          i.rule.shared > 0);
  const folderUpdate = (path, remove = false) =>
    run("scan", async () => {
      let d = await api("folder", { path, remove });
      set(d);
      setFolderPath("");
      if (!remove) {
        M("");
        to("全部规则");
        tell("已加入目录 · 仅显示实际存在的规则文件");
      } else tell("已移出手动列表，未删除文件");
    });

  const categories = [...new Set(pers.map((i) => i.category))].sort(
    (a, b) =>
      (Object.keys(palettes).indexOf(a) + 1 || 100) -
      (Object.keys(palettes).indexOf(b) + 1 || 100),
  );
  const categoryRank = (c) =>
    categories.includes(c) ? categories.indexOf(c) : categories.length;
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const view = items
    .filter((i) =>
      terms.length
        ? matches(i)
        : filter === "常用"
          ? isFavorite(i)
          : inRules
            ? ruleMatch(i, filter)
            : filter === "所有"
              ? i.kind !== "规则"
              : i.kind === filter,
    )
    .sort((a, b) =>
      sort === "最近更新"
        ? b.mtime - a.mtime
        : (sort === "分类"
            ? categoryRank(a.category) - categoryRank(b.category) ||
              a.category.localeCompare(b.category, "zh-CN")
            : 0) ||
          (sort === "名称"
            ? cardName(a).localeCompare(cardName(b), "zh-CN")
            : a.name.localeCompare(b.name)),
    );
  function matches(i) {
    const fields = [
      fullText ? i.text : "",
      i.name,
      displayName(i),
      i.suggestion,
      i.cardTitle,
      summary(i),
      i.summary,
      i.note,
      i.category,
      i.thirdParty ? "第三方" : "",
      i.recent,
      i.path,
      i.rule?.aliases?.join(" "),
      i.rule?.scope,
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => fields.includes(term));
  }
  const grouped =
    !query && sort === "分类" && ["个人", "所有"].includes(filter);
  const sections = new Map();
  for (const x of view) {
    const key = grouped ? x.category : "";
    if (!sections.has(key)) sections.set(key, []);
    sections.get(key).push(x);
  }
  const library = useRef();
  const [columns, setColumns] = state(3);
  effect(() => {
    if (!library.current) return;
    // Derive one column count for the entire library, including short groups.
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      setColumns(
        Math.max(
          1,
          Math.min(
            3,
            Math.floor((width + 14) / (inRules && !query ? 275 : 334)),
          ),
        ),
      );
    });
    observer.observe(library.current);
    return () => observer.disconnect();
  }, [filter === "记忆", inRules, !!query]);
  const allClosed = [...sections.keys()].every((c) => groups[c] === "closed");
  const toggleSections = () =>
    updateShelf({
      groups: Object.fromEntries(
        [...sections.keys()].map((c) => [c, allClosed ? "all" : "closed"]),
      ),
    });
  const dirty =
    item &&
    ["text", "note", "category", "alias"].some((k) => item[k] !== draft[k]);
  const leave = () => !dirty || confirm("放弃还没保存的修改？");
  const close = () => {
    if (["保存中", "核对目录", "回收箱"].includes(busy)) return;
    if (modal) {
      M("");
      return;
    }
    if (leave()) {
      I(null);
      pending.current++;
      if (item) load("auto");
    }
  };
  const to = (f) => {
    if (!leave()) return;
    F(f);
    setSettingsOpen(false);
    Q("");
    I(null);
  };
  const saveAlias = (x, alias) => {
    // Keep the original version and hash for optimistic conflict checks.
    const write = writes.current.then(async () => {
      const result = await api("save", { ...x, alias, message: "" });
      set(result);
    });
    writes.current = write.catch(() => {});
    return write;
  };
  function requestTrash() {
    run("核对目录", async () => {
      await writes.current;
      const { id, name, hash, version, path } = item;
      const plan = await api("trash/prepare", { id, hash, version, path });
      setTrashPlan({ ...plan, id, name });
      M("删除技能");
    });
  }
  async function changeTrash(row) {
    if (task.current) return;
    task.current = 1;
    B("回收箱");
    try {
      const next = row
        ? await api("trash/restore", { id: row.id })
        : await api("trash/move", { id: trashPlan.id, token: trashPlan.token });
      set(next);
      if (!row) {
        pending.current++;
        I(null);
        setTrashPlan(null);
        M("");
        tell("已移入回收箱，30 天内可以恢复");
      } else if (!next.trash.length) {
        M("");
        tell("已恢复 " + row.name);
      }
    } finally {
      B("");
      task.current = 0;
    }
  }
  const editingOnPress = useRef(null);
  function open(x, t = "概览") {
    if (!x) return;
    if (!leave()) return;
    I(x);
    setJump(null);
    D({ ...x, message: "" });
    changeTab(t, x);
  }
  async function changeTab(t, x = item) {
    if (t !== "概览") setJump(null);
    T(t);
    pending.current++;
    if (t === "历史") {
      let seq = pending.current;
      P(null);
      H([]);
      V("");
      try {
        let list = await api("history", { id: x.id });
        if (seq !== pending.current) return;
        H(list);
        if (list.length) showPast(list[0].ref, x);
      } catch (e) {
        tell(e.message);
      }
    }
  }
  async function showPast(ref, x = item) {
    let seq = ++pending.current;
    V(ref);
    P(null);
    try {
      let p = await api("past", { id: x.id, ref });
      if (seq === pending.current) P(p);
    } catch (e) {
      tell(e.message);
    }
  }
  function save() {
    if (!dirty) return;
    run("保存中", async () => {
      const d = await api("save", draft);
      set(d);
      let x = d.items.find((i) => i.id === item.id);
      I(x);
      D({ ...x, message: "" });
      setJump(null);
      T(reading ? "正文" : "概览");
      tell("已保存 · v" + x.version);
    });
  }
  effect(() => {
    const onkey = (e) => {
      if (e.key === "Escape") {
        if (settingsOpen && !item && !modal) setSettingsOpen(false);
        else close();
      }
      if (e.ctrlKey && e.key === "k") {
        e.preventDefault();
        if (leave()) {
          I(null);
          search.current?.focus();
        }
      }
      if (e.ctrlKey && e.key === "s" && item && !modal) {
        e.preventDefault();
        save();
      }
    };
    const unload = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("keydown", onkey);
    window.addEventListener("beforeunload", unload);
    return () => {
      window.removeEventListener("keydown", onkey);
      window.removeEventListener("beforeunload", unload);
    };
  });
  function ask(x) {
    C(
      "请只读检查" +
        (x
          ? x.path
          : "~/.agents/skills 下的个人技能以及以下持久规则文件：" +
            items
              .filter((i) => i.rule)
              .map((i) => i.path)
              .join("、")) +
        "，对照全局规则，检查重复、冲突、过时条目和失效路径。请逐条给出文件名、位置、依据和建议修改，区分不同适用场景。先给报告，等我确认再改。",
    );
    M("交给 Codex 检查");
  }
  const copy = async (s) => {
    try {
      await navigator.clipboard.writeText(s);
      tell("已复制");
    } catch {
      tell("请手动选择文字复制");
    }
  };
  const nav = (f, label, ico, count) => (
    <button
      key={f}
      onClick={() => to(f)}
      className={"nav " + (!query && filter === f ? "selected" : "")}
    >
      {ico}
      <span>{label}</span>
      <small>{count}</small>
    </button>
  );
  const spin = <LoaderCircle className="spin" />;
  const label = query
    ? "搜索结果"
    : filter === "常用"
      ? "我的常用"
      : inRules
        ? filter
        : filter === "个人"
          ? "个人技能"
          : filter === "所有"
            ? "所有技能"
            : filter + "技能";
  const sync = () => {
    R(data.repo || "");
    A(false);
    M("同步到 GitHub");
  };
  return (
    <div
      className="layout"
      style={{
        "--icon-opacity": (style.opacity ?? 100) / 100,
        "--icon-saturation": (style.tone ?? 100) / 100,
        "--ink": mix("#154eac", "#b8c0ca"),
        "--mid": mix("#b5d5ff", "#f1f3f6"),
        "--light": mix("#eef5ff", "#fafbfc"),
        "--dark": mix("#659ff3", "#e2e7ec"),
      }}
    >
      <aside>
        <div className="brand">
          <b>
            <Layers size={23} />
          </b>
          Codex 个性化管理
        </div>
        <div className="navs">
          {nav("常用", "我的常用", <Star />, items.filter(isFavorite).length)}
          {nav(
            "所有",
            "所有技能",
            <Library />,
            items.filter((i) => i.kind !== "规则").length,
          )}
          {nav("个人", "个人技能", <Box />, pers.length)}
          {nav(
            "系统",
            "系统内置",
            <Settings2 />,
            items.filter((i) => i.kind === "系统").length,
          )}
          {nav(
            "插件",
            "插件技能",
            <Shapes />,
            items.filter((i) => i.kind === "插件").length,
          )}
          {nav("记忆", "Codex 记忆", <Brain />, null)}
          <div className="cap caprule">
            持久规则
            <button title="管理扫描目录" onClick={() => M("管理扫描目录")}>
              <Plus size={16} />
            </button>
          </div>
          {["全部规则", ...scopes].map((f, j) =>
            nav(
              f,
              f,
              [<Layers />, <FileText />, <Folder />, <MessagesSquare />][j],
              items.filter((i) => ruleMatch(i, f)).length,
            ),
          )}
        </div>
        <div className="navbottom">
          <button
            className="nav"
            onClick={() => {
              M("回收箱");
              load("");
            }}
          >
            <Trash2 />
            <span>回收箱</span>
            <small>{data.trash?.length || ""}</small>
          </button>
          <button className="nav" onClick={() => M("Codex 自动概括")}>
            <Sparkles />
            <span>Codex 概括</span>
            <small>
              {queue.length
                ? "生成中 " + queue.length
                : data.autoAI
                  ? "已开启"
                  : "未开启"}
            </small>
          </button>
          <button className="nav" onClick={() => ask()}>
            <ScanSearch />
            规则检查
            <ArrowUpRight size={15} />
          </button>
          <button className="nav" onClick={sync}>
            <Github />
            <span>GitHub 同步</span>
            <small>
              {!data.repo
                ? "未配置"
                : data.head === data.synced
                  ? "已同步"
                  : "待推送"}
            </small>
          </button>
        </div>
      </aside>
      {filter === "记忆" ? (
        <MemoryPanel
          api={api}
          fmt={fmt}
          copy={copy}
          tell={tell}
          search={search}
          modal={modal}
        />
      ) : (
        <main ref={main}>
          <header>
            <div className="search">
              <Search />
              <input
                ref={search}
                value={searchInput}
                onChange={(e) => Q(e.target.value)}
                placeholder="搜索中文名、原名、规则或备注"
              />
              {query ? (
                <button onClick={() => Q("")}>
                  <X />
                </button>
              ) : (
                <kbd>Ctrl K</kbd>
              )}
            </div>
            <label className="fulltext">
              <input
                type="checkbox"
                checked={fullText}
                onChange={(e) => setFullText(e.target.checked)}
              />
              含正文
            </label>
            <span className="stretch" />
            {!inRules && (
              <button
                className="btn elements-toggle"
                aria-expanded={settingsOpen}
                aria-controls="element-settings"
                onClick={() => setSettingsOpen((v) => !v)}
              >
                <SlidersHorizontal />
                元素设置
              </button>
            )}
            <button
              className="btn rescan"
              title={
                data.autoAI
                  ? "重新扫描，并用 Codex 更新缺失或过期的概括"
                  : "重新扫描本地文件。开启 Codex 自动概括后可同步更新概括"
              }
              disabled={!!busy}
              onClick={() => load("full")}
            >
              <RefreshCw className={busy === "scan" ? "spin" : ""} />
              {busy === "scan" ? "扫描中" : "重新扫描"}
              {queue.length > 0 && (
                <span className="scan-progress" aria-live="polite">
                  概括中 · 剩余 {queue.length}
                </span>
              )}
            </button>
            {!inRules && settingsOpen && (
              <div
                className="shelf-sliders"
                id="element-settings"
                role="group"
                aria-label="卡片元素设置"
              >
                {Object.entries(cardParts).map(([part, title]) => (
                  <ShelfSlider
                    key={part}
                    title={title}
                    limited={part === "art" && artSize + 0.01 < requestedArt}
                    sizeMax={data.cardSizeMax?.[part]}
                    value={style[part]}
                    disabled={
                      !style.showArt &&
                      ["art", "tone", "opacity"].includes(part)
                    }
                    preview={(value) => previewStyle({ [part]: value })}
                    commit={(value) => saveStyle({ [part]: value })}
                  />
                ))}
                <div className="element-actions">
                  <label className="art-switch">
                    <input
                      type="checkbox"
                      role="switch"
                      checked={style.showArt}
                      onChange={(e) => saveStyle({ showArt: e.target.checked })}
                    />
                    显示图标
                  </label>
                  <button
                    className="restore-style"
                    disabled={!data.cardDefaults}
                    onClick={() => saveStyle(data.cardDefaults)}
                  >
                    <RotateCcw size={14} />
                    恢复默认
                  </button>
                </div>
              </div>
            )}
          </header>
          <section
            ref={library}
            className={
              "library gallery" + (inRules && !query ? "" : " skill-gallery")
            }
            style={{
              "--alias-scale": scale("alias"),
              "--alias-height": aliasHeight + "px",
              "--alias-top": aliasTop + "px",
              "--name-scale": scale("name"),
              "--description-scale": scale("description"),
              "--art-width": artSize + "px",
              "--art-top": artBottom - artSize + "px",
              "--title-lines": titleLines,
              "--name-line": nameLine + "px",
              "--desc-line": descLine + "px",
              "--text-gap": textGap + "px",
              "--bottom": bottom + "px",
              "--icon-gap": style.showArt ? "10px" : "0px",
            }}
          >
            <div className="toolbar">
              <h1>{label}</h1>
              <b className="count">{view.length}</b>
              <span className="stretch" />
              {inRules && !query && (
                <button className="btn" onClick={() => M("管理扫描目录")}>
                  <Plus />
                  扫描目录
                </button>
              )}
              {grouped && sections.size > 0 && (
                <button
                  className="fold"
                  onClick={toggleSections}
                  disabled={!!busy}
                >
                  {allClosed ? <ChevronsUpDown /> : <ChevronsDownUp />}
                  {allClosed ? "全部展开" : "全部折叠"}
                </button>
              )}
              <select
                aria-label="排序"
                value={sort}
                onChange={(e) => S(e.target.value)}
              >
                <option value="分类">按分类</option>
                <option value="名称">按名称</option>
                <option>最近更新</option>
              </select>
            </div>
            {inRules && !query && (
              <div className="ruleinfo">
                {filter === "工作目录规则"
                  ? "对话工作目录中实际存在的规则文件。与项目共用时两处都可查看，编辑同一份文件。不会读取聊天正文。"
                  : filter === "全局规则"
                    ? "同一目录优先读取非空 AGENTS.override.md，其次是 AGENTS.md。"
                    : filter === "项目规则"
                      ? "显示已发现的项目和子目录规则。ChatGPT 同步的镜像只读，相同镜像合并列出。"
                      : "按文件归集全局、项目及工作目录规则。文件存在不代表当前对话已加载。重新扫描可发现新文件。"}
              </div>
            )}
            {data.aierror && <p className="warn">{data.aierror}</p>}
            {errors.map((t) => (
              <p className="warn" key={t}>
                {t}
              </p>
            ))}
            {!loaded ? (
              <div className="empty">{spin}正在载入本地清单</div>
            ) : !view.length ? (
              <div className="empty">
                <Search />
                {filter === "常用" && !query
                  ? "点击技能旁的星标，把常用技能放到这里"
                  : inRules && !query
                    ? "该范围暂未找到持久规则文件"
                    : "没有找到匹配内容"}
              </div>
            ) : (
              <div className={grouped ? "sections" : "flat"}>
                {[...sections].map(([category, entries]) => {
                  const closed = grouped && groups[category] === "closed";
                  const setMode = (next) =>
                    updateShelf({ groups: { [category]: next } });
                  return (
                    <section className="shelf-section" key={category}>
                      {grouped && (
                        <button
                          className="section-head"
                          style={{
                            "--tone": paint(category)[0],
                            "--wash": paint(category)[1],
                          }}
                          aria-expanded={!closed}
                          onClick={() => setMode(closed ? "all" : "closed")}
                        >
                          <strong>{category}</strong>
                          <small>{entries.length}</small>
                          <span className="stretch" />
                          {closed ? <ChevronRight /> : <ChevronDown />}
                        </button>
                      )}
                      {!closed && (
                        <div
                          className="cards"
                          style={{
                            "--columns": columns,
                          }}
                        >
                          {entries.map((x) => (
                            <div
                              key={x.id}
                              className={
                                x.rule ? "row entry" : "row entry tile"
                              }
                              aria-label={cardName(x)}
                              aria-description={x.thirdParty ? "第三方" : undefined}
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (
                                  e.key === "Enter" &&
                                  e.target === e.currentTarget
                                )
                                  open(x);
                              }}
                              onPointerDown={(e) => {
                                editingOnPress.current =
                                  e.currentTarget.querySelector(".alias-input")
                                    ? x.id
                                    : null;
                              }}
                              onClick={() => {
                                if (editingOnPress.current !== x.id) open(x);
                              }}
                            >
                              {x.thirdParty && (
                                <span className="source-badge">第三方</span>
                              )}
                              <CardAlias
                                item={x}
                                onSave={saveAlias}
                                tell={tell}
                              />
                              <div className="info">
                                {(x.rule || style.showArt) && (
                                  <CardArt
                                    item={x}
                                    image={data.cardIcons?.[x.id]}
                                  />
                                )}
                                <div className="text">
                                  <strong>
                                    <span title={x.name}>{cardName(x)}</span>
                                    {queue.includes(x.id) ? (
                                      <LoaderCircle
                                        className="spin"
                                        size={14}
                                      />
                                    ) : null}
                                    {x.enabled === false && (
                                      <small> · 已停用</small>
                                    )}
                                    {!x.editable && <LockKeyhole size={12} />}
                                  </strong>
                                  {x.rule && (
                                    <div className="ruleline">
                                      {x.rule.mirror && (
                                        <span>同步镜像 · 只读</span>
                                      )}
                                      {x.rule.shared > 0 && (
                                        <span>
                                          {x.rule.shared} 个对话使用
                                          {x.rule.aliases.length
                                            ? "这些目录"
                                            : "该目录"}
                                        </span>
                                      )}
                                      {x.rule.aliases.length > 0 && (
                                        <span>
                                          {x.rule.aliases.length + 1} 个路径
                                        </span>
                                      )}
                                      {x.rule.hint && (
                                        <span>{x.rule.hint}</span>
                                      )}
                                    </div>
                                  )}
                                  <div className="desc" title={summary(x)}>
                                    {summary(x)}
                                  </div>
                                </div>
                              </div>
                              <div className="actions">
                                {x.rule && (
                                  <>
                                    {!grouped &&
                                      (query || filter !== x.category) && (
                                        <span
                                          className="chip"
                                          style={{
                                            color: paint(x.category)[0],
                                            background: paint(x.category)[1],
                                          }}
                                        >
                                          {x.category}
                                        </span>
                                      )}
                                    {sort === "最近更新" && (
                                      <span className="date">
                                        {fmt(x.mtime)}
                                      </span>
                                    )}
                                    <button
                                      className="ver"
                                      title="查看版本历史"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        open(x, "历史");
                                      }}
                                    >
                                      <History />v{x.version}
                                    </button>
                                    <button
                                      className={
                                        x.note.trim() ? "mini noted" : "mini"
                                      }
                                      title="编辑备注"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        open(x, "备注");
                                      }}
                                    >
                                      <NotebookPen />
                                      {x.note.trim() ? "已备注" : "备注"}
                                    </button>
                                  </>
                                )}
                                {!x.rule && (
                                  <button
                                    className="mini star"
                                    aria-pressed={isFavorite(x)}
                                    title={
                                      isFavorite(x) ? "移出常用" : "加入常用"
                                    }
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateShelf({
                                        favorite: x.id,
                                        active: !isFavorite(x),
                                      });
                                    }}
                                  >
                                    <Star
                                      fill={
                                        isFavorite(x) ? "currentColor" : "none"
                                      }
                                    />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      )}
      {item && (
        <div
          className="mask"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div
            className={tab === "概览" ? "drawer overview" : "drawer"}
            style={{ "--body-size": fontSize + "px" }}
            role="dialog"
            aria-label={displayName(item)}
          >
            <div className="dhead">
              <CardArt item={item} image={data.cardIcons?.[item.id]} />
              <div className="stretch">
                <h2>
                  {displayName(item)}
                  {displayName(item) !== item.name && (
                    <span className="source-name">{item.name}</span>
                  )}
                </h2>
                <button
                  className="path"
                  title={item.path}
                  onClick={() => copy(item.path)}
                >
                  {item.path}
                  <Copy size={13} />
                </button>
              </div>
              <button className="mini" aria-label="关闭详情" onClick={close}>
                <X />
              </button>
            </div>
            <div className="tabs">
              {["概览", "正文", "历史"].map((t) => (
                <button
                  key={t}
                  className={
                    tab === t ||
                    (t === "概览" && tab === "备注") ||
                    (t === "正文" && reading)
                      ? "active"
                      : ""
                  }
                  onClick={() => changeTab(t)}
                >
                  {t === "历史" ? "版本历史" : t === "正文" ? "正文预览" : t}
                </button>
              ))}
              {reading && (
                <div className="read-controls">
                  <div
                    className="font-controls"
                    role="group"
                    aria-label="正文字号"
                  >
                    <button
                      title="减小字号"
                      aria-label="减小字号"
                      disabled={fontSize <= 12}
                      onClick={() => updateShelf({ fontSize: fontSize - 1 })}
                    >
                      A−
                    </button>
                    <button
                      title="恢复默认字号"
                      aria-label="恢复默认字号"
                      onClick={() => updateShelf({ fontSize: 16 })}
                    >
                      {fontSize}px
                    </button>
                    <button
                      title="增大字号"
                      aria-label="增大字号"
                      disabled={fontSize >= 28}
                      onClick={() => updateShelf({ fontSize: fontSize + 1 })}
                    >
                      A+
                    </button>
                  </div>
                  {item.editable && (
                    <button
                      className="edit-body"
                      disabled={busy === "保存中"}
                      onClick={() => T(tab === "编辑" ? "正文" : "编辑")}
                    >
                      {tab === "编辑" ? (
                        <>
                          <ArrowLeft size={14} />
                          返回预览
                        </>
                      ) : (
                        <>
                          <Pencil size={14} />
                          编辑正文
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
            <div
              key={tab}
              className={
                "pane " +
                (tab === "编辑" ? "ed" : tab === "正文" ? "reading" : "")
              }
            >
              {tab === "概览" ? (
                <>
                  <div className="abstract">
                    <div className="line">
                      <b>用途</b>
                      <div className="stretch" />
                      {item.editable && (
                        <button
                          className="blue"
                          style={{ marginRight: 18 }}
                          disabled={dirty || !!busy || working}
                          onClick={() => M("用 Codex 生成概括")}
                        >
                          {working ? spin : <Sparkles size={14} />}
                          {working
                            ? "生成中"
                            : item.ai
                              ? "重新生成"
                              : "用 Codex 概括"}
                        </button>
                      )}
                      <button className="blue" onClick={() => T("备注")}>
                        <Pencil size={14} />
                        编辑备注
                      </button>
                    </div>
                    <p>{item.summary}</p>
                    {item.rule && (
                      <button className="blue" onClick={() => ask(item)}>
                        <ScanSearch size={14} />
                        规则检查
                      </button>
                    )}
                    {item.rule && (
                      <div className="rulemeta">
                        <b>{item.rule.scope}</b>
                        {item.rule.shared > 0 && (
                          <span> · {item.rule.shared} 个对话使用对应目录</span>
                        )}
                        {item.rule.hint && <p>{item.rule.hint}</p>}
                        {item.rule.mirror ? (
                          <p>
                            该文件由 ChatGPT
                            项目同步，正文只读。请在原项目中修改项目指令。
                          </p>
                        ) : item.rule.shared > 1 ? (
                          <p>
                            多个对话共用该目录。保存会修改原文件，后续加载该文件的对话都可能受影响。
                          </p>
                        ) : null}
                        {[item.path, ...item.rule.aliases].map((path) => (
                          <button
                            key={path}
                            className="path"
                            onClick={() => copy(path)}
                          >
                            {path}
                            <Copy size={13} />
                          </button>
                        ))}
                      </div>
                    )}
                    {item.recent && (
                      <p className="recent">最近变化 · {item.recent}</p>
                    )}
                    {draft.note && (
                      <p className="mynote">我的备注　{draft.note}</p>
                    )}
                  </div>
                  <Outline
                    text={draft.text}
                    points={
                      draft.text === item.text ? item.sections : undefined
                    }
                    selected={jump}
                    onJump={(line) => {
                      setJump(line);
                      T("正文");
                    }}
                  />
                </>
              ) : tab === "备注" ? (
                <>
                  <button className="blue" onClick={() => T("概览")}>
                    <ArrowLeft size={15} />
                    返回概览
                  </button>
                  <label htmlFor="display-title">卡片备注名</label>
                  <input
                    id="display-title"
                    maxLength={24}
                    value={draft.alias || ""}
                    onChange={(e) => D({ ...draft, alias: e.target.value })}
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        !e.nativeEvent.isComposing &&
                        !busy
                      ) {
                        e.preventDefault();
                        save();
                      }
                    }}
                    placeholder="输入备注名，按回车保存"
                  />
                  <p className="muted">
                    最多 24 个字，清空后保存即可移除。原名「{item.name}」保留。
                  </p>
                  <label>自动概括</label>
                  <p>{item.summary}</p>
                  {item.recent && <p className="recent">{item.recent}</p>}
                  <label>我的备注 · 更新时保留</label>
                  <textarea
                    rows="6"
                    maxLength={600}
                    value={draft.note}
                    onChange={(e) => D({ ...draft, note: e.target.value })}
                    placeholder="用自己的话写下用途、适用场景或注意事项…"
                  />
                  <label>分类</label>
                  <input
                    list="cats"
                    maxLength={24}
                    value={draft.category}
                    onChange={(e) => D({ ...draft, category: e.target.value })}
                  />
                  <datalist id="cats">
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </datalist>
                  <p className="muted">
                    可输入新分类。备注与分类保存在本地版本库，不写入原文。
                  </p>
                </>
              ) : reading ? (
                tab === "编辑" && item.editable ? (
                  <MDEditor
                    height="100%"
                    visibleDragbar={false}
                    preview="edit"
                    value={draft.text}
                    previewOptions={opts}
                    onChange={(s) => {
                      setJump(null);
                      D({ ...draft, text: s ?? "" });
                    }}
                  />
                ) : (
                  <BodyPreview text={draft.text} jump={jump} />
                )
              ) : (
                <>
                  <div className="timeline">
                    {hist.map((h, i) => (
                      <button
                        key={h.ref}
                        onClick={() => showPast(h.ref)}
                        className={version === h.ref ? "picked" : ""}
                      >
                        v{hist.length - i} · {fmt(h.time, true)}
                      </button>
                    ))}
                  </div>
                  {!past ? (
                    spin
                  ) : (
                    <>
                      <h3>{past.change}</h3>
                      <p className="muted">{past.summary}</p>
                      <p>卡片备注名　{past.alias || "无"}</p>
                      <p>
                        备注　{past.note || "无"}　 ·　分类　{past.category}
                      </p>
                      {hist[0]?.ref !== version && (
                        <button
                          className="btn"
                          onClick={() => {
                            if (!leave()) return;
                            D({
                              ...item,
                              text:
                                item.editable && past.text
                                  ? past.text
                                  : item.text,
                              alias: past.alias,
                              note: past.note,
                              category: past.category,
                              message: "恢复至 v" + past.version,
                            });
                            T(
                              item.editable &&
                                past.text &&
                                past.text !== item.text
                                ? "正文"
                                : "概览",
                            );
                            tell("已载入该版本，保存后才会生效");
                          }}
                        >
                          <RotateCcw />
                          载入此版本
                        </button>
                      )}
                      {past.diff ? (
                        <pre className="diff">
                          {past.diff
                            .split("\n")
                            .slice(4)
                            .map((l, i) => (
                              <span
                                key={i}
                                className={
                                  l[0] === "+"
                                    ? "add"
                                    : l[0] === "-"
                                      ? "del"
                                      : ""
                                }
                              >
                                {l + "\n"}
                              </span>
                            ))}
                        </pre>
                      ) : (
                        <p className="muted">
                          {hist.length === 1 || version === hist.at(-1)?.ref
                            ? "首次收录，无更早版本。"
                            : "此版本没有可对比的正文变更。"}
                        </p>
                      )}
                      {past.text && (
                        <details>
                          <summary>查看该版本原文</summary>
                          <pre>{past.text}</pre>
                        </details>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
            <footer>
              {item.kind === "个人" &&
                item.editable &&
                !dirty &&
                tab === "概览" && (
                  <button
                    className="btn delete-skill"
                    onClick={requestTrash}
                    disabled={!!busy}
                  >
                    <Trash2 size={15} />
                    删除技能
                  </button>
                )}
              {dirty ? (
                <input
                  className="stretch"
                  placeholder="版本说明（留空自动概括差异）"
                  value={draft.message}
                  maxLength={120}
                  onChange={(e) => D({ ...draft, message: e.target.value })}
                />
              ) : (
                <span className="stretch muted">
                  v{item.version}　·　
                  {item.editable
                    ? "文件更新于 " + fmt(item.mtime, true)
                    : "正文只读，可维护备注与分类"}
                </span>
              )}
              <button className="btn" onClick={close}>
                关闭
              </button>
              {(dirty || tab === "备注" || tab === "编辑") && (
                <button
                  disabled={!dirty || !!busy}
                  className="btn primary"
                  onClick={save}
                >
                  {busy === "保存中" ? spin : <Save />}保存
                </button>
              )}
            </footer>
          </div>
        </div>
      )}
      {modal === "删除技能" || modal === "回收箱" ? (
        <TrashDialog
          plan={modal === "删除技能" ? trashPlan : null}
          rows={data.trash || []}
          errors={data.trashErrors || []}
          busy={busy === "回收箱"}
          refreshing={!!busy}
          dismiss={() => {
            M("");
            setTrashPlan(null);
          }}
          onConfirm={() => changeTrash(null)}
          restore={changeTrash}
        />
      ) : (
        modal && (
          <div className="mask center">
            <div className="dialog">
              <div className="line">
                <h2>{modal}</h2>
                <button onClick={() => M("")} disabled={!!busy}>
                  <X />
                </button>
              </div>
              {modal === "管理扫描目录" ? (
                <>
                  <p>
                    自动检查本机 Codex
                    的项目目录、对话工作目录和项目子目录。可额外添加一个完整的本地文件夹路径。
                  </p>
                  <input
                    value={folderPath}
                    placeholder="粘贴本地文件夹路径"
                    onChange={(e) => setFolderPath(e.target.value)}
                  />
                  <p className="warn">
                    扫描会把找到的规则文件保存在本地版本库中。手动推送到私有仓库时会包含这些文件及历史。请只添加需要管理的项目目录。
                  </p>
                  {(data.folders || []).map((p) => (
                    <div key={p} className="line">
                      <small style={{ overflowWrap: "anywhere" }}>{p}</small>
                      <button
                        disabled={!!busy}
                        onClick={() => folderUpdate(p, true)}
                      >
                        移除
                      </button>
                    </div>
                  ))}
                  <button
                    className="btn primary"
                    disabled={!!busy || !folderPath.trim()}
                    onClick={() => folderUpdate(folderPath)}
                  >
                    {busy ? spin : <Plus />}加入扫描
                  </button>
                </>
              ) : modal.startsWith("Codex 自动") ||
                modal.startsWith("用 Codex") ? (
                <>
                  <p>
                    {modal.startsWith("用")
                      ? "只处理当前已保存的文档。提炼各节要点，更新用途概括和最近变化，为技能建议中文短名，保留自定义名称和手写备注。"
                      : "开启后自动处理新增或修改的个人技能和可编辑规则。点「重新扫描」还会补齐已有文档缺失的概括和旧版章节提要。已有最新概括的文档会跳过。"}
                  </p>
                  <p className="warn">
                    通过本机 Codex CLI 的 ChatGPT 登录，将文档内容和改动片段发给
                    OpenAI，消耗 Codex 用量。不会调用 API
                    Key。敏感文档请勿启用。
                  </p>
                  <p className="muted">
                    超长文档仅发送首尾部分，未生成的章节保留本地摘录。失败时保留原概括，可手动重试。关闭开关会清空待执行的自动任务，已提交的请求仍可能计入用量。
                  </p>
                  {data.aierror && <p className="warn">{data.aierror}</p>}
                  <button
                    className="btn primary"
                    disabled={!!busy}
                    onClick={modal.startsWith("用") ? generate : config}
                  >
                    <Sparkles />
                    {modal.startsWith("用")
                      ? "生成本篇概括"
                      : data.autoAI
                        ? "关闭自动概括"
                        : "开启自动概括"}
                  </button>
                </>
              ) : modal === "同步到 GitHub" ? (
                <>
                  <p>
                    通过 Git Credential Manager
                    登录。将本地版本库推送至已有私有仓库的 <b>codex-shelf</b>{" "}
                    分支，保留提交历史，不强制覆盖。
                  </p>
                  <label>私有仓库</label>
                  <input
                    value={repo}
                    onChange={(e) => {
                      R(e.target.value);
                      A(false);
                    }}
                    placeholder="用户名/仓库名"
                  />
                  <p className="warn">
                    包含所有已记录的个人
                    SKILL.md、全局规则、项目和工作目录规则（含只读镜像）、概括、自定义名称、备注及历史版本，可能含本机路径或敏感信息。不包含技能附件、系统和插件原文。
                  </p>
                  <label className="confirm">
                    <input
                      type="checkbox"
                      checked={accepted}
                      onChange={(e) => A(e.target.checked)}
                    />
                    我已检查内容并同意推送完整历史
                  </label>
                  <button
                    disabled={!accepted || !repo || !!busy}
                    className="btn primary"
                    onClick={() =>
                      run("推送中", async () => {
                        const d = await api("sync", { repo, head: data.head });
                        set(d);
                        M("");
                        tell("已同步到 " + d.repo);
                      })
                    }
                  >
                    {busy ? spin : <CloudUpload />}确认推送
                  </button>
                </>
              ) : (
                <>
                  <p>复制下方提示词，到 Codex 对话中检查。</p>
                  <textarea
                    value={check}
                    onChange={(e) => C(e.target.value)}
                    rows="6"
                  />
                  <button className="btn primary" onClick={() => copy(check)}>
                    <Copy />
                    复制提示词
                  </button>
                </>
              )}
            </div>
          </div>
        )
      )}
      {msg && <div className="toast">{msg}</div>}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
