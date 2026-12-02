import { getFontEmbedCSS, toBlob } from "html-to-image";
import { zipSync } from "fflate";
import { sizes, type Format } from "./model";

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export async function exportCards(
  nodes: HTMLElement[],
  format: Format,
  current: number,
  all: boolean,
) {
  await document.fonts.ready;
  const selected = all ? nodes : [nodes[current]];
  if (!selected.length || selected.some((el) => !el))
    throw new Error("Missing print layout");
  const fontEmbedCSS = await getFontEmbedCSS(selected[0], {
    preferredFontFormat: "woff2",
  });
  const files: Record<string, Uint8Array> = {};
  for (const [i, el] of selected.entries()) {
    await Promise.all(
      [...el.querySelectorAll("img")].map((img) => img.decode()),
    );
    const [w, h] = sizes[format];
    const blob = await toBlob(el, {
      pixelRatio: 1,
      canvasWidth: w,
      canvasHeight: h,
      fontEmbedCSS,
    });
    if (!blob) throw new Error("PNG");
    const name =
      "cardagent-" + String((all ? i : current) + 1).padStart(2, "0") + ".png";
    if (!all) {
      save(blob, name);
      return;
    }
    files[name] = new Uint8Array(await blob.arrayBuffer());
  }
  const zipped = zipSync(files, { level: 0 });
  save(
    new Blob([new Uint8Array(zipped)], { type: "application/zip" }),
    "cardagent-cards.zip",
  );
}
