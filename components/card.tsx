"use client";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Layers3 } from "lucide-react";
import { colors, sizes, type Card, type Draft } from "@/lib/model";

type Props = Pick<Draft, "template" | "font" | "format" | "palette"> & {
  card: Card;
  index: number;
  count: number;
  artworkURL?: string;
};
export const number = (value: number) => String(value).padStart(2, "0");
export const printNames = {
  atlas: "FIELD NOTES",
  orbit: "ORBIT JOURNAL",
  column: "THE REVIEW",
  index: "INDEX SERIES",
  memo: "STUDY NOTES",
};

export function Artwork({
  template,
  artworkURL = "/field-notes.webp",
}: Pick<Props, "template" | "artworkURL">) {
  return (
    <div className={"artwork art-" + template} aria-hidden="true">
      {template === "atlas" ? (
        <img src={artworkURL} alt="" draggable={false} />
      ) : template === "orbit" ? (
        <>
          <i />
          <i />
          <i />
          <i />
          <b />
        </>
      ) : template === "index" ? (
        <>
          <i />
          <i />
          <i />
        </>
      ) : template === "column" ? (
        <>
          <i />
          <b>¶</b>
        </>
      ) : (
        <>
          <i />
          <i />
          <i />
          <i />
          <i />
        </>
      )}
    </div>
  );
}

export function PrintCard({
  card,
  template,
  palette,
  font,
  format,
  index,
  count,
  artworkURL,
}: Props) {
  const copy = useRef<HTMLDivElement>(null);
  const width = format === "wide" ? 480 : 360;
  const [w, h] = sizes[format];
  const height = (width * h) / w;
  useLayoutEffect(() => {
    const el = copy.current;
    if (!el) return;
    let active = true;
    function fit() {
      if (!el || !active) return;
      let scale = 1;
      el.style.setProperty("--text-scale", "1");
      while (el.scrollHeight > el.clientHeight + 1 && scale > 0.28) {
        scale -= 0.025;
        el.style.setProperty("--text-scale", String(scale));
      }
    }
    fit();
    void document.fonts.ready.then(fit);
    return () => {
      active = false;
    };
  }, [card, template, palette, font, format]);
  return (
    <article
      className={[
        "print",
        "t-" + template,
        "p-" + palette,
        "f-" + font,
        "r-" + format,
      ].join(" ")}
      style={{ "--ink": colors[palette], width, height } as CSSProperties}
    >
      <div className="print-head">
        <span>
          <i />
          {printNames[template]}
        </span>
        <span>NO. {number(index + 1)}</span>
      </div>
      <div ref={copy} className="print-copy">
        <span className="print-topic">{card.topic}</span>
        <h2>{card.title}</h2>
        <p>{card.body}</p>
      </div>
      <Artwork template={template} artworkURL={artworkURL} />
      <div className="print-foot">
        <span>
          <Layers3 size={13} /> CardAgent
        </span>
        <span>
          {number(index + 1)} / {number(count)}
        </span>
      </div>
    </article>
  );
}
export function PreviewCard(props: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const width = props.format === "wide" ? 480 : 360;
  const [w, h] = sizes[props.format];
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const update = () => setScale(node.clientWidth / width);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [width]);
  return (
    <div
      ref={ref}
      className={"preview-card preview-" + props.format}
      style={{ aspectRatio: w + "/" + h }}
    >
      <div
        style={{
          transform: "scale(" + scale + ")",
          transformOrigin: "top left",
        }}
      >
        <PrintCard {...props} />
      </div>
    </div>
  );
}
