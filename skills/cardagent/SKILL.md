---
name: cardagent
description: Turn a conversation, article, or Markdown notes into an editable knowledge-card deck delivered as one offline HTML file, with high-resolution PNG export.
---

# CardAgent

Use the conversation or supplied source to write 1–8 self-contained cards in the user's language. Preserve numbers, conditions, and uncertainty. The bundled renderer supplies the layout.

Write a temporary UTF-8 JSON file with this shape:

```json
{"locale":"zh","cards":[{"topic":"交付方式","title":"一个文件，继续编辑","body":"打开 HTML 修改内容，再保存一份副本或导出 PNG。"}]}
```

Each field is required and nonblank. Maximum lengths are 32 for `topic`, 80 for `title`, and 320 for `body` in UTF-16 code units. The optional settings are `locale` (zh/en), `template` (atlas/orbit/column/index/memo), `format` (portrait/square/wide), `palette` (forest/ocean/clay/plum), and `font` (serif/sans/mono). The first value in each list is the default.

Run Node.js 22+ with the bundled script, resolving its path relative to this SKILL.md. Input and output paths are relative to the caller's working directory.

```shell
node "<skill-directory>/scripts/render.mjs" "<input.json>" "<output.html>"
```

Choose a new output filename in the intended delivery directory. On a validation error correct the indicated field and retry. Return the resulting HTML as an attachment or clickable file link. The recipient opens it in a browser, edits the cards, saves an HTML copy, or exports PNGs. Rendering requires no API key, network request, npm install, or running server.
