import { createRoot } from "react-dom/client";
import { useRef, useState } from "react";
import { PreviewCard, PrintCard, number } from "../components/card";
import { fonts, palettes, formats, templates, type Card } from "../lib/model";
import { names } from "../lib/style-names";
import { deckSchema, withDeck, type Deck } from "../lib/document";
import { exportCards, save } from "../lib/export";

declare const CARDAGENT_LANDSCAPE: string;
const initial = deckSchema.parse(
  JSON.parse(document.getElementById("cardagent-data")!.textContent!),
);

function Editor() {
  const [deck, setDeck] = useState(initial);
  const [index, setIndex] = useState(0),
    [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  const zh = deck.locale === "zh";
  const t = (cn: string, en: string) => (zh ? cn : en);
  document.documentElement.lang = zh ? "zh-CN" : "en";
  const card = deck.cards[index];
  const valid = deckSchema.safeParse(deck).success;
  const styleNames = names[deck.locale];
  function edit(field: keyof Card, value: string) {
    setMessage("");
    setDeck((d) => ({
      ...d,
      cards: d.cards.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    }));
  }
  function patch(values: Partial<Deck>) {
    setMessage("");
    setDeck((d) => ({ ...d, ...values }));
  }
  function saveHTML() {
    const head = document.head.cloneNode(true) as HTMLHeadElement;
    // React may add image preload hints for the visible art. It is already embedded.
    head.querySelectorAll("link[rel=preload]").forEach((el) => el.remove());
    const shell =
      "<!doctype html><html>" +
      head.outerHTML +
      '<body><div id="root"></div>' +
      document.getElementById("cardagent-runtime")!.outerHTML +
      "</body></html>";
    save(
      new Blob([withDeck(shell, deck)], { type: "text/html;charset=utf-8" }),
      "cardagent-edited.html",
    );
    setMessage(
      t(
        "已下载含当前修改的 HTML。",
        "Downloaded an HTML copy with your edits.",
      ),
    );
  }
  async function png(all: boolean) {
    setBusy(true);
    setMessage("");
    try {
      await exportCards(
        Array.from(stage.current!.querySelectorAll<HTMLElement>(".print")),
        deck.format,
        index,
        all,
      );
      setMessage(
        all
          ? t("已下载整组 PNG 压缩包。", "Downloaded the PNG set.")
          : t("已下载当前 PNG。", "Downloaded the current PNG."),
      );
    } catch {
      setMessage(
        t(
          "导出失败，请使用浏览器打开此 HTML 后重试。",
          "Export failed. Open this HTML in a browser and retry.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  const styles = {
    template: templates,
    palette: palettes,
    font: fonts,
    format: formats,
  };
  const labels = {
    template: t("模板", "Template"),
    palette: t("配色", "Palette"),
    font: t("字体", "Typeface"),
    format: t("尺寸", "Format"),
  };
  return (
    <>
      <header>
        <b>CardAgent</b>
        <button
          disabled={busy}
          onClick={() => patch({ locale: zh ? "en" : "zh" })}
        >
          {zh ? "English" : "中文"}
        </button>
      </header>
      <main>
        <section className="canvas-area" aria-label={t("卡片预览", "Preview")}>
          <PreviewCard
            {...deck}
            card={card}
            index={index}
            count={deck.cards.length}
            artworkURL={CARDAGENT_LANDSCAPE}
          />
          <nav>
            <button
              disabled={busy || index === 0}
              onClick={() => setIndex(index - 1)}
            >
              {t("上一张", "Previous")}
            </button>
            <span>
              {number(index + 1)} / {number(deck.cards.length)}
            </span>
            <button
              disabled={busy || index + 1 === deck.cards.length}
              onClick={() => setIndex(index + 1)}
            >
              {t("下一张", "Next")}
            </button>
          </nav>
        </section>
        <section className="editor">
          <h1>{t("编辑卡片", "Edit card")}</h1>
          <fieldset disabled={busy}>
            {(["topic", "title", "body"] as const).map((key, i) => (
              <label key={key}>
                {[t("主题", "Topic"), t("标题", "Title"), t("正文", "Body")][i]}
                <textarea
                  rows={[1, 2, 3][i]}
                  maxLength={[32, 80, 320][i]}
                  value={card[key]}
                  onChange={(e) => edit(key, e.target.value)}
                />
              </label>
            ))}
            <div className="options">
              {(Object.keys(styles) as (keyof typeof styles)[]).map((key) => (
                <label key={key}>
                  {labels[key]}
                  <select
                    value={deck[key]}
                    onChange={(e) => patch({ [key]: e.target.value })}
                  >
                    {styles[key].map((val) => (
                      <option key={val} value={val}>
                        {styleNames[val]}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <div className="actions">
              <button className="primary" disabled={!valid} onClick={saveHTML}>
                {t("保存 HTML 副本", "Save HTML copy")}
              </button>
              <button disabled={!valid} onClick={() => png(false)}>
                {t("导出 PNG", "Export PNG")}
              </button>
              <button disabled={!valid} onClick={() => png(true)}>
                {t("导出整组", "Export set")}
              </button>
            </div>
          </fieldset>
          <p role="status">
            {!valid
              ? t(
                  "请补全每张卡片的主题、标题和正文。",
                  "Fill in the topic, title and body of each card.",
                )
              : message ||
                (busy
                  ? t("正在导出…", "Exporting…")
                  : t(
                      "保存 HTML 副本可保留修改，或将卡组交给他人继续编辑。",
                      "Save an HTML copy to keep your edits or pass the deck on.",
                    ))}
          </p>
        </section>
      </main>
      <div className="print-stage" ref={stage} aria-hidden="true">
        {deck.cards.map((c, i) => (
          <PrintCard
            key={i}
            {...deck}
            card={c}
            index={i}
            count={deck.cards.length}
            artworkURL={CARDAGENT_LANDSCAPE}
          />
        ))}
      </div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Editor />);
