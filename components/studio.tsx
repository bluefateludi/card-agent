"use client";
import { useEffect, useRef, useState } from "react";
import {
  Archive,
  ArrowDownToLine,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  FileText,
  Globe2,
  Layers3,
  LayoutTemplate,
  LoaderCircle,
  Monitor,
  Palette as PaletteIcon,
  PencilLine,
  Settings2,
  Sparkles,
  Square,
  Type,
  Upload,
  X,
} from "lucide-react";
import { Button } from "./ui/button";
import { Artwork, number, PreviewCard, PrintCard } from "./card";
import { Settings } from "./settings";
import {
  cardsSchema,
  colors,
  draftSchema,
  exampleSource,
  fonts,
  formats,
  initialDraft,
  palettes,
  samples,
  sizes,
  SOURCE_LIMIT,
  templates,
  type Card,
  type Draft,
  type Locale,
} from "@/lib/model";
import { names } from "@/lib/style-names";
import { swatchInk } from "@/lib/utils";

const KEY = "cardagent.studio.v1";
export function Studio() {
  const [d, setD] = useState<Draft>(() => initialDraft());
  const [ready, setReady] = useState(false),
    [saved, setSaved] = useState(false);
  const [tab, setTab] = useState<"source" | "edit">("source");
  const [settings, setSettings] = useState(false),
    [apiKey, setApiKey] = useState("");
  const [exporting, setExporting] = useState(false),
    [generating, setGenerating] = useState(false);
  const [connected, setConnected] = useState(false);
  const [notice, setNotice] = useState("");
  const file = useRef<HTMLInputElement>(null),
    print = useRef<HTMLDivElement>(null);
  const controller = useRef<AbortController | null>(null);
  const editRef = useRef<HTMLInputElement>(null);
  const zh = d.locale === "zh";
  const t = (cn: string, en: string) => (zh ? cn : en);
  const dict = names[d.locale];
  const card = d.cards[d.index];
  function patch(values: Partial<Draft>) {
    setD((prev) => ({ ...prev, ...values }));
  }
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const result = draftSchema.safeParse(JSON.parse(raw));
        if (result.success)
          setD({
            ...result.data,
            index: Math.min(result.data.index, result.data.cards.length - 1),
          });
      }
    } catch {
      /* A fresh in-memory workspace also works with storage disabled. */
    }
    setReady(true);
    return () => controller.current?.abort();
  }, []);
  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = d.locale === "zh" ? "zh-CN" : "en";
    try {
      if (!draftSchema.safeParse(d).success) {
        setSaved(false);
        return;
      }
      localStorage.setItem(KEY, JSON.stringify(d));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [ready, d]);
  useEffect(() => {
    if (tab === "edit") editRef.current?.focus({ preventScroll: true });
  }, [tab]);
  function switchLanguage() {
    const locale: Locale = zh ? "en" : "zh";
    const untouched =
      JSON.stringify(d.cards) === JSON.stringify(samples[d.locale]);
    patch({
      locale,
      ...(untouched ? { cards: samples[locale] } : {}),
      ...(d.source === exampleSource(d.locale)
        ? { source: exampleSource(locale) }
        : {}),
    });
    setNotice("");
  }
  async function generate() {
    if (!d.source.trim() || generating) return;
    if (!connected) {
      setSettings(true);
      return;
    }
    setGenerating(true);
    setNotice("");
    const abort = new AbortController();
    controller.current = abort;
    const timeout = setTimeout(() => abort.abort("timeout"), 120000);
    try {
      const { generateCards } = await import("@/lib/generate");
      const cards = await generateCards(
        d.source,
        d.baseURL,
        d.model,
        apiKey,
        abort.signal,
      );
      patch({ cards, index: 0 });
      setNotice(
        t("卡片已生成，可逐张编辑。", "Cards generated and ready to edit."),
      );
    } catch (err) {
      const status = (err as { statusCode?: number })?.statusCode;
      const msg = abort.signal.aborted
        ? abort.signal.reason === "timeout"
          ? t(
              "请求超时，请缩短原文或重试。",
              "Request timed out. Shorten the source or retry.",
            )
          : t("已取消生成。", "Generation canceled.")
        : err instanceof Error && err.message === "INVALID_CARDS"
          ? t(
              "模型返回的卡片格式有误。请重试或切换模型。",
              "The model returned an invalid card set. Retry or change models.",
            )
          : status === 401 || status === 403
            ? t(
                "服务拒绝访问，请检查 API Key。",
                "Access denied. Check your API key.",
              )
            : status === 429
              ? t(
                  "模型服务限流或额度不足，请稍后重试。",
                  "Provider rate or quota limit reached. Retry later.",
                )
              : t(
                  "生成失败。请检查模型、Base URL、网络和服务的 CORS 设置。",
                  "Generation failed. Check the model, base URL, network and provider CORS settings.",
                );
      setNotice(msg);
    } finally {
      clearTimeout(timeout);
      controller.current = null;
      setGenerating(false);
    }
  }
  async function downloadHTML() {
    setExporting(true);
    setNotice("");
    try {
      const { withDeck } = await import("@/lib/document");
      const { save } = await import("@/lib/export");
      const response = await fetch("/cardagent.html");
      if (!response.ok) throw new Error("HTML template unavailable");
      const html = withDeck(await response.text(), d);
      save(
        new Blob([html], { type: "text/html;charset=utf-8" }),
        "cardagent.html",
      );
      setNotice(
        t(
          "已下载可离线编辑的 HTML。",
          "Downloaded an editable offline HTML file.",
        ),
      );
    } catch {
      setNotice(
        t("HTML 导出失败，请重试。", "HTML export failed. Please retry."),
      );
    } finally {
      setExporting(false);
    }
  }
  async function download(all: boolean) {
    if (!print.current || exporting) return;
    setExporting(true);
    setNotice("");
    try {
      const { exportCards } = await import("@/lib/export");
      await exportCards(
        Array.from(print.current.querySelectorAll<HTMLElement>(".print")),
        d.format,
        d.index,
        all,
      );
      setNotice(
        all
          ? t("整组 PNG 已打包为 ZIP。", "The PNG set is ready as a ZIP.")
          : t("PNG 已导出。", "PNG exported."),
      );
    } catch {
      setNotice(t("导出失败，请重试。", "Export failed. Please try again."));
    } finally {
      setExporting(false);
    }
  }
  function edit(field: keyof Card, value: string) {
    patch({
      cards: d.cards.map((c, i) =>
        i === d.index ? { ...c, [field]: value } : c,
      ),
    });
  }
  async function importFile(item?: File) {
    if (!item) return;
    try {
      if (
        item.size > SOURCE_LIMIT * 4 ||
        !/\.(txt|md|markdown)$/i.test(item.name)
      )
        throw new Error();
      const source = (await item.text()).replace(/^\uFEFF/, "");
      if (source.length > SOURCE_LIMIT) throw new Error();
      patch({ source });
      setNotice("");
    } catch {
      setNotice(
        t(
          "请选择 60,000 字符以内的 TXT 或 Markdown 文件。",
          "Choose a TXT or Markdown file of up to 60,000 characters.",
        ),
      );
    }
  }
  const busy = generating || exporting;
  const validCards = cardsSchema.safeParse(d.cards).success;
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="top-inner">
          <div className="brand">
            <span className="brand-mark">
              <Layers3 size={22} strokeWidth={2.1} />
            </span>
            CardAgent
          </div>
          <div className="top-actions">
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={switchLanguage}
            >
              <Globe2 size={16} />
              {zh ? "English" : "中文"}
            </Button>
            <i className="separator" />
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSettings(true)}
              disabled={busy}
            >
              <Settings2 size={16} />
              {t("模型设置", "Model settings")}
            </Button>
          </div>
        </div>
      </header>
      <main className="workspace">
        <div className="page-heading">
          <div>
            <h1>{t("知识卡片工作室", "Knowledge card studio")}</h1>
            <p>
              {t(
                "从一段文字开始，制作一组值得分享的知识卡片。",
                "Turn your reading notes into a collection of illustrated knowledge cards.",
              )}
            </p>
          </div>
          <span className="save-state">
            <CheckCheck size={15} />
            {saved
              ? t("已保存到本机", "Saved on this device")
              : t("当前页面草稿", "In-memory draft")}
          </span>
        </div>
        <div className="columns">
          <div className="controls">
            <section className="panel source-panel">
              <div className="section-head">
                <h2>
                  <span className="section-icon">
                    <FileText size={17} />
                  </span>
                  {tab === "source"
                    ? t("内容输入", "Source material")
                    : t("编辑卡片", "Edit card")}
                </h2>
                {tab === "source" ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => file.current?.click()}
                  >
                    <Upload size={14} />
                    {t("导入", "Import")}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setTab("source")}
                  >
                    <ChevronLeft size={14} />
                    {t("原文", "Source")}
                  </Button>
                )}
              </div>
              <input
                hidden
                type="file"
                accept=".txt,.md,.markdown,text/plain,text/markdown"
                ref={file}
                onChange={(e) => {
                  void importFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {tab === "source" ? (
                <>
                  <div className="source-box">
                    <textarea
                      aria-label={t("原文", "Source text")}
                      disabled={busy}
                      value={d.source}
                      maxLength={SOURCE_LIMIT}
                      placeholder={t(
                        "粘贴文章或 Markdown 笔记…",
                        "Paste an article or Markdown notes…",
                      )}
                      onChange={(e) => patch({ source: e.target.value })}
                    />
                    <div className="input-meta">
                      <span>
                        <span className="md-mark">M↓</span> Markdown / TXT
                      </span>
                      <span>
                        {d.source.length.toLocaleString()} {t("字符", "chars")}
                      </span>
                    </div>
                  </div>
                  <div className="generate-row">
                    <Button
                      className="generate"
                      disabled={!ready || busy || !d.source.trim()}
                      onClick={generate}
                    >
                      {generating ? (
                        <LoaderCircle className="spin" size={17} />
                      ) : (
                        <Sparkles size={17} />
                      )}{" "}
                      {generating
                        ? t("正在生成…", "Generating…")
                        : t("生成知识卡片", "Generate cards")}
                    </Button>
                    {generating && (
                      <Button
                        aria-label={t("取消生成", "Cancel generation")}
                        variant="outline"
                        size="icon"
                        onClick={() => controller.current?.abort()}
                      >
                        <X size={16} />
                      </Button>
                    )}
                  </div>
                </>
              ) : (
                <div className="edit-fields">
                  {(["topic", "title", "body"] as const).map((field, i) => (
                    <label key={field}>
                      {
                        [
                          t("主题", "Topic"),
                          t("标题", "Title"),
                          t("正文", "Body"),
                        ][i]
                      }
                      {field === "body" ? (
                        <textarea
                          disabled={busy}
                          maxLength={320}
                          rows={4}
                          value={card.body}
                          onChange={(e) => edit("body", e.target.value)}
                        />
                      ) : (
                        <input
                          ref={field === "title" ? editRef : undefined}
                          disabled={busy}
                          maxLength={field === "title" ? 80 : 32}
                          value={card[field]}
                          onChange={(e) => edit(field, e.target.value)}
                        />
                      )}
                    </label>
                  ))}
                </div>
              )}
            </section>
            <section className="panel style-panel">
              <div className="section-head">
                <h2>
                  <span className="section-icon">
                    <LayoutTemplate size={17} />
                  </span>
                  {t("卡片样式", "Card design")}
                </h2>
              </div>
              <div className="field-label">{t("设计模板", "Template")}</div>
              <div className="templates">
                {templates.map((k) => (
                  <button
                    key={k}
                    disabled={busy}
                    className={"tile " + (d.template === k ? "chosen" : "")}
                    onClick={() => patch({ template: k })}
                    aria-pressed={d.template === k}
                  >
                    <span aria-hidden="true" className={"tile-frame mini-" + k}>
                      <span className="mini-sheet">
                        <span className="mini-rule" />
                        <b>Aa</b>
                        <Artwork template={k} />
                      </span>
                      {d.template === k && (
                        <span className="tick">
                          <Check size={9} />
                        </span>
                      )}
                    </span>
                    <span>{dict[k]}</span>
                  </button>
                ))}
              </div>
              <div className="style-line">
                <span className="field-label">
                  <PaletteIcon size={15} />
                  {t("主题配色", "Palette")}
                </span>
                <div className="swatches">
                  {palettes.map((k) => (
                    <button
                      key={k}
                      title={dict[k]}
                      aria-label={dict[k]}
                      aria-pressed={d.palette === k}
                      disabled={busy}
                      onClick={() => patch({ palette: k })}
                      style={{
                        background: colors[k],
                        color: swatchInk(colors[k]),
                      }}
                    >
                      {d.palette === k && <Check size={13} />}
                    </button>
                  ))}
                </div>
              </div>
              <div className="style-line">
                <span className="field-label">
                  <Type size={15} />
                  {t("卡片字体", "Typeface")}
                </span>
                <div className="font-group">
                  {fonts.map((k) => (
                    <button
                      key={k}
                      disabled={busy}
                      aria-pressed={k === d.font}
                      onClick={() => patch({ font: k })}
                    >
                      {dict[k]}
                    </button>
                  ))}
                </div>
              </div>
              <label className="format-row">
                <span className="field-label">
                  <Square size={14} />
                  {t("发布尺寸", "Format")}
                </span>
                <select
                  disabled={busy}
                  value={d.format}
                  onChange={(e) =>
                    patch({ format: e.target.value as Draft["format"] })
                  }
                >
                  {formats.map((k, i) => (
                    <option key={k} value={k}>
                      {dict[k]}　{["3:4", "1:1", "16:9"][i]}
                    </option>
                  ))}
                </select>
              </label>
            </section>
          </div>
          <section className="panel preview-panel">
            <div className="section-head">
              <h2>
                <span className="section-icon">
                  <Monitor size={17} />
                </span>
                {t("实时预览", "Live preview")}
              </h2>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setTab(tab === "edit" ? "source" : "edit");
                  if (window.innerWidth < 800)
                    window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                <PencilLine size={14} />
                {tab === "edit"
                  ? t("返回原文", "Back to source")
                  : t("编辑卡片", "Edit card")}
              </Button>
            </div>
            <div className="canvas">
              <div className="canvas-meta">
                <span className="live-dot" />
                {dict[d.template]}
              </div>
              <span className="canvas-size">{sizes[d.format].join(" × ")}</span>
              <PreviewCard {...d} card={card} count={d.cards.length} />
            </div>
            <div className="preview-tools">
              <div className="pagination">
                <Button
                  size="icon"
                  variant="outline"
                  disabled={busy || d.index === 0}
                  aria-label={t("上一张", "Previous card")}
                  onClick={() => patch({ index: d.index - 1 })}
                >
                  <ChevronLeft size={16} />
                </Button>
                <span>
                  <b>{number(d.index + 1)}</b> / {number(d.cards.length)}
                </span>
                <Button
                  size="icon"
                  variant="outline"
                  disabled={busy || d.index === d.cards.length - 1}
                  aria-label={t("下一张", "Next card")}
                  onClick={() => patch({ index: d.index + 1 })}
                >
                  <ChevronRight size={16} />
                </Button>
              </div>
              <div className="export-actions">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy || !validCards}
                  onClick={downloadHTML}
                >
                  {t("保存 HTML", "Save HTML")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy || !validCards}
                  onClick={() => download(true)}
                >
                  <Archive size={15} />
                  {t("导出整组", "Export set")}
                </Button>
                <Button
                  size="sm"
                  disabled={busy || !validCards}
                  onClick={() => download(false)}
                >
                  {exporting ? (
                    <LoaderCircle className="spin" size={15} />
                  ) : (
                    <ArrowDownToLine size={15} />
                  )}{" "}
                  PNG
                </Button>
              </div>
            </div>
          </section>
        </div>
        {notice && (
          <div className="notice" role="status">
            {notice}
            <button
              onClick={() => setNotice("")}
              aria-label={t("关闭提示", "Dismiss")}
            >
              <X size={15} />
            </button>
          </div>
        )}
      </main>
      <div ref={print} className="print-stage" aria-hidden="true">
        {d.cards.map((c, i) => (
          <PrintCard key={i} {...d} index={i} card={c} count={d.cards.length} />
        ))}
      </div>
      {settings && (
        <Settings
          locale={d.locale}
          baseURL={d.baseURL}
          model={d.model}
          apiKey={apiKey}
          onClose={() => setSettings(false)}
          onSave={(baseURL, model, key) => {
            patch({ baseURL, model });
            setApiKey(key);
            setConnected(true);
            setSettings(false);
            setNotice(
              t(
                "设置已保存，可从原文生成卡片。",
                "Settings saved. Generate cards from your source when ready.",
              ),
            );
          }}
        />
      )}
    </div>
  );
}
