import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const skill = path.join(root, "skills/cardagent");
const read = (name) => readFile(path.join(root, name), "utf8");
const dataURL = async (file, mime) =>
  "data:" +
  mime +
  ";base64," +
  (await readFile(path.join(root, file))).toString("base64");
const options = {
  absWorkingDir: root,
  bundle: true,
  minify: true,
  legalComments: "inline",
  write: false,
  charset: "utf8",
};
const [browser, cli] = await Promise.all([
  build({
    ...options,
    entryPoints: ["standalone/editor.tsx"],
    format: "iife",
    platform: "browser",
    define: {
      "process.env.NODE_ENV": '"production"',
      CARDAGENT_LANDSCAPE: JSON.stringify(
        await dataURL("public/field-notes.webp", "image/webp"),
      ),
    },
  }),
  build({
    ...options,
    entryPoints: ["standalone/render.ts"],
    platform: "node",
    format: "esm",
    target: "node22",
  }),
]);
const font = await dataURL(
  "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  "font/woff2",
);
const css =
  '@font-face{font-family:"DM Sans Variable";font-weight:100 1000;src:url(' +
  font +
  ') format("woff2")}\n' +
  (await read("standalone/editor.css")) +
  "\n" +
  (await read("components/print.css"));
const licenses = [
  "LICENSE",
  "public/licenses/DM-Sans.txt",
  "public/licenses/Lucide.txt",
  ...["react", "react-dom", "scheduler", "fflate", "html-to-image", "zod"].map(
    (name) => "node_modules/" + name + "/LICENSE",
  ),
];
const notices = (
  await Promise.all(
    licenses.map(async (name) => name + "\n" + (await read(name))),
  )
).join("\n\n");
const demo = {
  cards: [
    {
      topic: "Agent 协作",
      title: "让对话变成\n可编辑的卡片",
      body: "Agent 从已有对话中提炼要点，交付一份独立 HTML。打开文件，就可以修改文字、试换模板并导出图片。",
    },
    {
      topic: "交付方式",
      title: "把改稿权留给读者",
      body: "同一份文件可以继续流转。改完后保存 HTML 副本交给下一位编辑，定稿后导出高清 PNG。",
    },
  ],
};
const json = (data) => JSON.stringify(data).replace(/</g, "\\u003c");
const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CardAgent</title>
<style>${css}</style>
<script id="cardagent-data" type="application/json">${json(demo)}</script>
<script type="application/json" id="licenses">${json(notices)}</script>
</head><body><div id="root"></div><script id="cardagent-runtime">${browser.outputFiles[0].text.replace(/<\/script/gi, "<\\/script")}</script></body></html>`;
await mkdir(path.join(skill, "assets"), { recursive: true });
await mkdir(path.join(skill, "scripts"), { recursive: true });
await writeFile(path.join(skill, "assets/cardagent.html"), html);
await writeFile(
  path.join(skill, "scripts/render.mjs"),
  "// Generated from standalone/render.ts.\n/*\n" +
    (await read("LICENSE")) +
    "\n" +
    (await read("node_modules/zod/LICENSE")) +
    "\n*/\n" +
    cli.outputFiles[0].text,
);
