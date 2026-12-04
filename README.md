# Markdown 转 PowerPoint

本地命令将 Markdown 笔记转成 16:9 `.pptx` 课件。Agent 的调用方式放在 [转换工作流](workflows/md-to-ppt.md)。

## 安装为 Agent Skill

需要 Git 和 Node.js 22.12 或更新版本。Codex 用户可以安装到用户级技能目录。

```sh
mkdir -p ~/.agents/skills
git clone --depth 1 https://github.com/ZhiyuSun/md2ppt.git ~/.agents/skills/md2ppt
npm --prefix ~/.agents/skills/md2ppt ci
```

在 Codex 里说「用 `$md2ppt` 把 `/你的目录/第三课.md` 转成 PPT，用 `starfield` 主题」。它会调用同一个本地转换器，并汇报成品路径、页数和告警。

仓库根目录包含完整的 [Skill](SKILL.md) 和转换代码。使用 Codex 的 Skill Installer 时，选择 `ZhiyuSun/md2ppt` 的根目录 `.`，把安装名称设为 `md2ppt`，再在安装目录运行一次 `npm ci`。其他支持 Agent Skills 的 Agent 可按自己的规则安装仓库根目录。Agent 需要能运行 Node.js，并访问讲稿和成品目录。

## 在其他 Agent 上使用

| Agent | 放置方式和调用 |
| --- | --- |
| DeepSeek Harness | 默认可和 Codex 共用 `~/.agents/skills/md2ppt`。启用本地 Skill 发现的配置后，可通过 `/md2ppt` 调用。[DeepSeek Harness 技能目录](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/skill-filesystem/README.zh.md) |
| WorkBuddy Code CLI | 将完整项目放到 `~/.codebuddy/skills/md2ppt`，在该目录运行 `npm ci`，然后在 CLI 里用 `/md2ppt` 调用。[WorkBuddy Code CLI 技能说明](https://www.workbuddy.cn/docs/cli/skills) |

WorkBuddy 桌面端提供本地技能包导入。通过这一入口安装时，技能包需要带上完整项目，并让执行任务的环境能运行 Node.js 22.12 或更新版本。工作区需能读取讲稿和图片，也能写入成品目录。仅支持命令执行的 Agent 可以直接使用下方的 CLI 示例。[WorkBuddy 本地技能说明](https://www.tencentcloud.com/zh/document/product/1316/84503)

## 直接运行命令

需要 Node.js 22.12 或更新版本。首次在普通环境使用时运行 `npm ci`。当前 Codex 工作区可使用随运行环境安装的依赖。

```sh
node scripts/md-to-ppt '/你的目录/第三课.md'
node scripts/md-to-ppt '/你的目录/第三课.md' --output 'output/第三课.pptx' --overwrite
node scripts/md-to-ppt '/你的目录/第三课.md' --theme blueprint
node scripts/md-to-ppt '/你的目录/第三课.md' --theme lecture
node scripts/md-to-ppt '/你的目录/第三课.md' --theme '/你的目录/课堂主题.json'
node scripts/md-to-ppt examples/first-lesson.md --theme starfield
```

默认为项目下的 `output/第三课.pptx`。转换过程在本机完成。文本、代码和表格生成可编辑的 PowerPoint 元素。

## 科技主题

| 命令参数 | 样式 |
| --- | --- |
| `--theme blueprint` | [深蓝蓝图](themes/blueprint.json)，青色标尺、线框网格和深蓝表格 |
| `--theme terminal` | [暗绿终端](themes/terminal.json)，墨绿叠层封面、细分隔线、正文页码和横线表格 |
| `--theme lab` | [浅色实验室](themes/lab.json)，钴蓝封面图形、浅色正文和对比鲜明的表头 |
| `--theme lecture` | [青蓝讲义](themes/lecture.json)，可点击的章节导览、按内容排布的对照页和横线表格 |
| `--theme editorial` | [象牙白与钴蓝](themes/editorial.json)，对应《认识 GPT 模型》授课版的浅底、环形封面和留白 |
| `--theme starfield` | [星空青](themes/starfield.json)，星空背景、青色标题、双区目录和章节过渡页 |

科技主题各有对应的对齐线和字号层级。以一级标题开头、导语较短的笔记会使用对应的封面版式。青蓝讲义从二级标题生成导览，并根据长度把以加粗词开头的同级列表排成并列栏或对照行。自定义主题可以设置 `design.layout` 为上述名称或 `minimal`，并覆盖配色、字号和间距。

授课时先把原 Markdown 提炼成课件稿，每页保留一个主旨和少量支撑信息，再选择主题转换。`starfield` 默认生成深色星空背景，可以用 `--background '/你的目录/背景.png'` 指定本机的 16:9 PNG 或 JPEG。新文字是可编辑 PowerPoint 元素，字形和换行取决于本机字体。 旧参数 `--theme pdf-match` 仍可调用星空青。

## 分页与图片

- 一级、二级标题开始新章节，较低级别标题留在正文。章节过长时自动续页，长代码按显示行拆分，长表格续页重复表头。很宽的表格会分组显示并尽量重复首列。
- 图片相对路径以 Markdown 所在目录为准。支持本机 PNG、JPEG 等可读取的图像。缺图或网络图片会留占位，并通过 JSON 报出行号。表格单元格里的图片以替代文字标注，图片随表格后显示。
- 正文中的 HTTP 和 HTTPS 链接会保留为可点击的 PowerPoint 链接。主题可以用 `colors.link` 指定链接色，目录链接采用统一颜色。
- 默认样式在 [主题文件](themes/default.json)。传入的主题 JSON 可以只覆盖需要修改的字段。颜色用六位十六进制，字号用磅，位置和间距用英寸，`lineHeight` 是行高倍数。默认正文使用 Hiragino Sans GB，代码使用 Menlo。在其他系统上可通过主题指定已安装的字体，使测量和播放时的换行尽量一致。
