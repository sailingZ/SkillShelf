import React, { useState, useEffect, useRef } from "react";
import {
  Brain,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  LockKeyhole,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  BookOpen,
  MessagesSquare,
} from "lucide-react";
import "./memory.css";
const groups = [
  "概览",
  "长期记忆",
  "对话摘要",
  "提取记录",
  "经验笔记",
  "其他资料",
];
function mark(text, query) {
  const words = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 12)
    .map((x) => x.replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&"));
  if (!words.length) return text;
  return text
    .split(new RegExp("(" + words.join("|") + ")", "gi"))
    .map((s, i) => (i % 2 ? <mark key={i}>{s}</mark> : s));
}
const status = (v) =>
  v === true ? "已开启" : v === false ? "已关闭" : "未显式设置";
export default function MemoryPanel({ api, search, fmt, tell, copy, modal }) {
  const [q, setQ] = useState(""),
    [category, cat] = useState(""),
    [offset, page] = useState(0),
    [result, setResult] = useState(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [current, open] = useState(null),
    [nonce, refresh] = useState(0);
  const pane = useRef(),
    ticket = useRef(0);
  useEffect(() => {
    let ready = true;
    const seq = ++ticket.current;
    wait(true);
    fail("");
    const handle = setTimeout(
      async () => {
        try {
          const r = await api("memories", { query: q, kind: category, offset });
          if (ready && seq === ticket.current) setResult(r);
        } catch {
          if (ready) fail("记忆暂时无法读取，请刷新重试。");
        } finally {
          if (ready) wait(false);
        }
      },
      q ? 220 : 0,
    );
    return () => {
      ready = false;
      clearTimeout(handle);
    };
  }, [q, category, offset, nonce]);
  useEffect(() => {
    const timeout = setInterval(() => {
      if (!current && !modal && !q && !offset && !document.hidden)
        refresh((n) => n + 1);
    }, 60000);
    const key = (e) => {
      if (modal) return;
      if (e.key === "Escape") open(null);
      if (e.ctrlKey && e.key === "k") {
        e.preventDefault();
        open(null);
        search.current?.focus();
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      clearInterval(timeout);
    };
  }, [current, modal, q, offset]);
  useEffect(() => {
    if (current && q.trim())
      pane.current?.querySelector("mark")?.scrollIntoView({ block: "center" });
  }, [current]);
  const read = async (r) => {
    const seq = ++ticket.current;
    try {
      const d = await api("memories", { id: r.id });
      if (seq === ticket.current) open({ ...d, sources: r.sources });
    } catch (e) {
      tell(e.message);
      refresh((n) => n + 1);
    }
  };
  const blocks = React.useMemo(
    () =>
      current
        ? current.text
            .split(/(?=^#{1,3} +)/m)
            .map((text, i) => ({
              text,
              i,
              heading: text.match(/^#{1,3} +(.+)/)?.[1]?.slice(0, 95),
            }))
        : [],
    [current],
  );
  const headings = blocks.filter((b) => b.heading);
  const config = result?.config || {},
    counts = result?.counts || {},
    all = Object.values(counts).reduce((a, b) => a + b, 0);
  return (
    <main className="mem">
      <header>
        <div className="search">
          <Search />
          <input
            value={q}
            ref={search}
            onChange={(e) => {
              setQ(e.target.value);
              page(0);
            }}
            maxLength={180}
            placeholder="搜索本机记忆的标题、来源或正文"
          />
          {q ? (
            <button
              onClick={() => {
                setQ("");
                page(0);
              }}
            >
              <X />
            </button>
          ) : (
            <kbd>Ctrl K</kbd>
          )}
        </div>
        <button
          className="btn"
          onClick={() => {
            refresh((n) => n + 1);
            page(0);
          }}
          disabled={busy}
        >
          <RefreshCw className={busy ? "spin" : ""} />
          刷新记忆
        </button>
      </header>
      <section className="library">
        <div className="toolbar">
          <h1>Codex 记忆</h1>
          <span className="stretch" />
          <span className="mprivacy">
            <ShieldCheck size={16} />
            本机只读 · 不同步到 GitHub
          </span>
        </div>
        {result && (
          <div className="mstatus">
            {[
              ["记忆功能", config.enabled],
              ["从对话生成", config.generate],
              ["在对话中使用", config.use],
            ].map(([s, v]) => (
              <div key={s}>
                <span>{s}</span>
                <b className={v === true ? "yes" : ""}>
                  <i />
                  {status(v)}
                </b>
              </div>
            ))}
          </div>
        )}
        {result?.warnings.map((w) => (
          <div className="warn" key={w}>
            {w}
          </div>
        ))}
        {error ? (
          <p className="warn">{error}</p>
        ) : !result ? (
          <p className="empty">正在读取本机记忆…</p>
        ) : (
          <>
            <div className="mfilters">
              {["", ...groups]
                .filter((g) => !g || counts[g] || g === category)
                .map((g) => (
                  <button
                    key={g}
                    className={category === g ? "picked" : ""}
                    onClick={() => {
                      cat(g);
                      page(0);
                    }}
                  >
                    {g || "全部"}
                    <small>{g ? counts[g] || 0 : all}</small>
                  </button>
                ))}
            </div>
            {category === "提取记录" && (
              <p className="ruleinfo">
                这些是 Codex 从对话中提取的候选材料，未必已用于后续回答。
              </p>
            )}
            {!result.rows.length ? (
              <div className="mempty">
                <span>
                  <Brain size={31} />
                </span>
                <h2>
                  {q || category
                    ? "没有匹配的记忆"
                    : result.warnings.length
                      ? "暂未读到可显示的记忆"
                      : "暂时没有已生成的记忆"}
                </h2>
                <p>
                  {q || category
                    ? "试试更短的关键词或切回全部。"
                    : config.enabled === false
                      ? "本机配置中记忆功能已关闭，可在 Codex 的个性化设置中开启。"
                      : "Codex 会在符合条件的对话闲置一段时间后，后台整理记忆。生成后可在这里查看。"}
                </p>
                {(q || category) && (
                  <button
                    className="btn"
                    onClick={() => {
                      setQ("");
                      cat("");
                      page(0);
                    }}
                  >
                    清除筛选
                  </button>
                )}
              </div>
            ) : (
              <div className="mlist">
                {result.rows.map((r) => (
                  <button className="mrow" key={r.id} onClick={() => read(r)}>
                    <span className="icon">
                      {r.kind === "概览" ? (
                        <Brain />
                      ) : r.kind === "对话摘要" ? (
                        <MessagesSquare />
                      ) : (
                        <FileText />
                      )}
                    </span>
                    <span className="stretch">
                      <span className="mname">{mark(r.title, q)}</span>
                      <span className="mtext">{mark(r.snippet, q)}</span>
                      <span className="mloc">
                        {r.kind}　·　{mark(r.sources[0], q)}
                        {r.sources.length > 1
                          ? "　等 " + r.sources.length + " 个来源"
                          : ""}
                      </span>
                    </span>
                    <small>{r.stamp ? fmt(r.stamp) : ""}</small>
                    <ChevronRight />
                  </button>
                ))}
              </div>
            )}
            {result.total > result.limit && (
              <div className="mpages">
                <button
                  className="btn"
                  onClick={() => page(Math.max(0, offset - result.limit))}
                  disabled={!offset}
                >
                  <ChevronLeft />
                  上一页
                </button>
                {offset + 1} – {Math.min(offset + result.limit, result.total)} /{" "}
                {result.total}
                <button
                  className="btn"
                  onClick={() => page(offset + result.limit)}
                  disabled={offset + result.limit >= result.total}
                >
                  下一页
                  <ChevronRight />
                </button>
              </div>
            )}
            <div className="mfoot">
              <LockKeyhole size={14} />
              <div>
                只查看 Codex
                已生成的本地记忆与提取记录，不读取聊天原文。数量按文档或记录统计，内容相同的同类条目合并显示。
                <br />
                来源为 memories、memories_v2
                和本机记忆索引。此处显示的是本机配置，单次对话可另行设置。
              </div>
            </div>
          </>
        )}
      </section>
      {current && (
        <div
          className="mask"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) open(null);
          }}
        >
          <div className="drawer">
            <div className="dhead">
              <span className="icon">
                <Brain />
              </span>
              <div className="stretch">
                <h2>{current.title}</h2>
                <small>
                  {current.kind}　·　
                  {current.stamp ? fmt(current.stamp, true) : "本地记忆"}
                </small>
              </div>
              <button
                className="mini"
                title="关闭详情"
                onClick={() => open(null)}
              >
                <X />
              </button>
            </div>
            {headings.length > 1 && (
              <div className="mjump">
                <BookOpen size={16} />
                快速定位
                <select
                  aria-label="定位记忆章节"
                  defaultValue=""
                  onChange={(e) =>
                    pane.current
                      ?.querySelector('[data-section="' + e.target.value + '"]')
                      ?.scrollIntoView({ block: "start" })
                  }
                >
                  <option value="" disabled>
                    选择章节
                  </option>
                  {headings.map((b) => (
                    <option key={b.i} value={b.i}>
                      {b.heading}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="pane" ref={pane}>
              <div className="msources">
                {current.sources.map((s) => (
                  <div key={s}>{s}</div>
                ))}
              </div>
              <pre className="mcontent">
                {blocks.map((b) => (
                  <span key={b.i} data-section={b.i}>
                    {mark(b.text, q)}
                  </span>
                ))}
              </pre>
            </div>
            <footer>
              <span className="muted stretch">只读 · 不进入技能版本库</span>
              <button className="btn" onClick={() => copy(current.path)}>
                <Copy />
                复制来源路径
              </button>
              <button
                className="btn primary"
                onClick={() => copy(current.text)}
              >
                <Copy />
                复制正文
              </button>
            </footer>
          </div>
        </div>
      )}
    </main>
  );
}
