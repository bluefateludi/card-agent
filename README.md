# CardAgent

CardAgent 是一款开源知识卡片编辑器。粘贴文章、Markdown 笔记或论文正文，即可用自己的模型提取知识点，再逐张编辑并导出适合社交媒体的 PNG。首次打开时已经有一组示例，可以直接切换模板、修改文字和下载图片。

![CardAgent 中文工作室，左侧为原文和排版设置，右侧为实际卡片预览](docs/studio.png)

## 本地运行

需要 Node.js 22.13 或更高版本和 npm。

```shell
git clone https://github.com/bluefateludi/card-agent.git
cd card-agent
npm ci
npm run dev
```

打开 [localhost:3000](http://localhost:3000)。生产模式依次执行 `npm run build` 和 `npm start`。应用采用 Next.js App Router，无需配置数据库或账户服务。

## 从原文到卡片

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

## 数据与 API

原文、卡组、样式、语言、Base URL 和模型名保存在当前浏览器的 LocalStorage，刷新即可继续。API Key 只保存在页面内存里，刷新后须重新输入。存储不可用时仍可在当前页面编辑与导出。

点击生成会把原文和密钥直接发给所填写的端点。请使用自己信任的服务，并在服务侧允许工作室来源的 CORS 请求，包括 `Authorization` 和 `Content-Type` 请求头。远程地址使用 HTTPS，本机回环地址可使用 HTTP。浏览器开发者工具可以查看本机发出的请求。生成超时为两分钟，可取消。导出和编辑均在本地完成。

## 项目结构

| 位置 | 职责 |
| --- | --- |
| `app/` | Next.js 页面入口、Tailwind CSS 和五种版式 |
| `components/studio.tsx` | 输入、卡组编辑、样式与本地草稿 |
| `components/card.tsx` | 实时预览与导出共用的卡片组件 |
| `components/settings.tsx`、`components/ui/` | 模型配置与 shadcn/ui 按钮 |
| `lib/model.ts`、`lib/generate.ts` | 数据结构、Zod 校验和 Vercel AI SDK 调用 |
| `lib/export.ts` | html-to-image 高清栅格化与 ZIP 打包 |
| `tests/` | Playwright 浏览器验收 |

## 验证

```shell
npm ci
npx playwright install chromium
npm run build
npm run typecheck
npm test
```

Playwright 会启动本地生产服务。已安装桌面 Chrome 时，可将环境变量 `PLAYWRIGHT_CHANNEL` 设为 `chrome` 使用该浏览器。测试覆盖 Markdown 导入、双语切换、编辑与草稿恢复、自定义模型请求、错误响应、三种导出分辨率、整组 PNG 文件，以及五种模板的移动端长文本排版。模型响应使用测试夹具，无需真实 API Key。

## 参考项目与许可证

| 项目与核对版本 | 调研内容与使用方式 |
| --- | --- |
| [answer-me-with-html · 4b65906](https://github.com/QingYunA/answer-me-with-html/tree/4b65906f31335fd6d55c8811681cd9bd5d53e857) · MIT | 阅读内容草稿到页面的工作流、主题编辑模型和颜色处理函数。配色勾选标记复用了亮度计算。 |
| [ppt-master · 36da878](https://github.com/hugohe3/ppt-master/tree/36da87803977e55bb6ea5de6ec1deab18f4656c2) · MIT | 阅读模板安装脚本与阶段化设计方案。借鉴将版式、配色与内容分开描述的做法。 |
| [dashi-ppt-skill · d2b7538](https://github.com/chuspeeism/dashi-ppt-skill/tree/d2b75389ca056a3a8fb5b997b79a098acce0c189) · AGPL-3.0 | 阅读生成流程与主题元数据，参考浏览器编辑体验。项目源码、模板及素材均未引入。 |

CardAgent 原创代码和插画采用 [MIT License](LICENSE)。第三方代码、字体和图标的归属及授权条款见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## English quick start

CardAgent turns plain text and Markdown into editable knowledge cards. Run `npm ci` and `npm run dev`, open the app and select **English**. Try the included deck immediately, or enter your own CORS-enabled Chat Completions endpoint under **Model settings** and select **Generate cards**. Export a single high-resolution PNG or download the entire set as a ZIP. Drafts stay in this browser. The API key lives in page memory until reload.
