# CardAgent

CardAgent 把 Agent 对话、文章和笔记整理成可编辑的知识卡片。用户在聊天里提出需求，Agent 从上下文提取要点，调用本地渲染器，最后交付**一个独立的 HTML 文件**。一份 HTML 可以包含 1–8 张卡片，内嵌排版、插画与 PNG 导出工具。生成文件和后续改稿都无需额外调用模型。

![独立 HTML 在浏览器里打开，可修改内容、保存副本或导出 PNG](docs/standalone.png)

## 在 Agent 中使用

将仓库里的整个 `skills/cardagent/` 目录复制到 Agent 的技能目录。例如，可以放在目标项目的 `.agents/skills/cardagent/`，也可以按该 Agent 的方式加载 [SKILL.md](skills/cardagent/SKILL.md)。目录中已包含渲染脚本和模板。Agent 机器需要 Node.js 22 或更高版本，接收文件的人只需要浏览器。

对 Agent 说：「把我们刚才讨论的三个结论做成一组卡片，给我一份可以修改的 HTML。」Agent 将卡片的主题、标题和正文写入临时 JSON，然后调用渲染器。也可以在仓库根目录手动运行：

```sh
node skills/cardagent/scripts/render.mjs deck.json my-cards.html
```

`deck.json` 的最小示例：

```json
{
  "cards": [
    {"topic":"改稿流程","title":"把改稿权留给读者","body":"打开 HTML 就能修改这段话。保存副本可交给下一位编辑，导出 PNG 可用于发布。"}
  ]
}
```

## 收到 HTML 后怎么用

1. 下载文件，用桌面浏览器打开。即使断网也能翻页、查看和编辑。
2. 修改当前卡片的主题、标题、正文，或者调整整组的模板、配色、字体和尺寸。
3. 点击「保存 HTML 副本」下载包含修改的文件，下次打开这份副本即可继续。关闭页面前请保存需要保留的修改。
4. 点击「导出 PNG」下载当前卡片，或点「导出整组」下载含编号 PNG 的 ZIP。

## 可选的网页工作室

工作室支持粘贴原文、配置模型和自动保存本地草稿。它也能通过「保存 HTML」把当前卡组交给其他人。文件只含卡片内容、语言和样式设置。

![CardAgent 网页工作室](docs/studio.png)

### 启动工作室

需要 Node.js 22.13 或更高版本和 npm。

```shell
git clone https://github.com/bluefateludi/card-agent.git
cd card-agent
npm ci
npm run dev
```

打开 [localhost:3000](http://localhost:3000)。生产模式依次执行 `npm run build` 和 `npm start`。应用采用 Next.js App Router，无需配置数据库或账户服务。

### 从原文到卡片

1. 粘贴纯文本或 Markdown，或者点击「导入」选择 UTF-8 编码的 `.txt`、`.md`、`.markdown` 文件。每次最多 60,000 个字符，实际可用长度还取决于模型上下文。
2. 打开「模型设置」，填写 OpenAI 兼容的 Base URL、模型名和 API Key。例如 Base URL 为 `https://api.openai.com/v1`，模型名填写账户可用的聊天模型。SDK 会追加 `/chat/completions`。本机免密服务可使用 `http://localhost:端口/v1`，并留空密钥。
3. 点击「生成知识卡片」。模型按原文语言生成 1–8 张卡片，每张包含主题、标题、正文。新结果通过 Zod 校验后替换当前卡组。取消请求、服务报错或返回格式错误时，已有卡组会保留。
4. 点击「编辑卡片」可修改当前卡片，使用预览下方箭头翻页。模板、配色、字体和画布比例应用于整组。顶部语言按钮切换中英文界面，已编辑的内容保持原文语言。
5. 「PNG」下载当前图片。「导出整组」下载 ZIP，里面的 PNG 按阅读顺序编号。

| 发布场景 | 比例 | 导出像素 |
| --- | --- | --- |
| 小红书竖版 | 3:4 | 1080 × 1440 |
| 微信公众号配图 | 1:1 | 1080 × 1080 |
| X 横版 | 16:9 | 1600 × 900 |

五种模板分别采用山景版画、轨道线图、报刊栏线、几何色块、横线笔记纸。四套主题配色可与衬线、无衬线、等宽字体组合。中日韩文字使用设备上可用的系统字体，导出的字形可能因设备而异。

### 工作室数据与 API

原文、卡组、样式、语言、Base URL 和模型名保存在当前浏览器的 LocalStorage，刷新即可继续。API Key 只保存在页面内存里，刷新后须重新输入。存储不可用时仍可在当前页面编辑与导出。

点击生成会把原文和密钥直接发给所填写的端点。请使用自己信任的服务，并在服务侧允许工作室来源的 CORS 请求，包括 `Authorization` 和 `Content-Type` 请求头。远程地址使用 HTTPS，本机回环地址可使用 HTTP。浏览器开发者工具可以查看本机发出的请求。生成超时为两分钟，可取消。导出和编辑均在本地完成。

## 项目结构

| 位置 | 职责 |
| --- | --- |
| `skills/cardagent/` | 可整体分发的 Agent Skill、渲染命令与自包含 HTML 模板 |
| `standalone/` | 独立编辑器、渲染器和打包脚本源码 |
| `app/`、`components/print.css` | 工作室入口、Tailwind CSS 和共用的卡片版式 |
| `components/studio.tsx` | 输入、卡组编辑、样式与本地草稿 |
| `components/card.tsx` | 实时预览与导出共用的卡片组件 |
| `components/settings.tsx`、`components/ui/` | 模型配置与 shadcn/ui 按钮 |
| `lib/model.ts`、`lib/generate.ts` | 数据结构、Zod 校验和 Vercel AI SDK 调用 |
| `lib/export.ts` | html-to-image 高清栅格化与 ZIP 打包 |
| `tests/` | Playwright 浏览器验收 |

## 验证

```shell
npm ci
npm run build:skill
npx playwright install chromium
npm run build
npm run typecheck
npm test
```

修改独立编辑器或共用的排版代码后，执行 `npm run build:skill` 更新 Skill 内的两个分发文件。Playwright 会启动本地生产服务，并用浏览器离线打开 Agent 生成的 HTML，验证改稿、保存与 PNG 导出。已安装桌面 Chrome 时，可将环境变量 `PLAYWRIGHT_CHANNEL` 设为 `chrome` 使用该浏览器。测试覆盖 Markdown 导入、双语切换、编辑与草稿恢复、自定义模型请求、错误响应、三种导出分辨率、整组 PNG 文件，以及五种模板的移动端长文本排版。模型响应使用测试夹具，无需真实 API Key。

## 许可证

CardAgent 原创代码和插画采用 [MIT License](LICENSE)。第三方代码、字体和图标的归属及授权条款见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## English quick start

Give a coding agent the bundled `skills/cardagent/` skill and ask it to turn your conversation into cards. It returns one standalone HTML deck. Open the file in a browser to edit, save an updated HTML copy, or export PNGs offline. To render a deck manually, run `node skills/cardagent/scripts/render.mjs deck.json cards.html`. The optional web studio starts with `npm ci` and `npm run dev`.
