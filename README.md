# Markdown 转 PowerPoint

本地命令将 Markdown 笔记转成 16:9 `.pptx` 课件。Agent 的调用方式放在 [转换工作流](workflows/md-to-ppt.md)。

## 安装为 Agent Skill

把下面这段发给你的 Agent。

> 请安装 GitHub 仓库 `ZhiyuSun/md2ppt` 的 Markdown 转 PPT Skill。请按你的安装方式导入完整仓库，首次在安装目录运行 `npm ci`，再用 `examples/first-lesson.md` 试跑一次并告诉我成品路径。

仓库根目录包含 [SKILL.md](SKILL.md) 和配套转换器。运行需要 Node.js 22.12 或更新版本，并且执行环境需要能读取讲稿和图片、写入成品目录。安装成功后，可以直接说「用 md2ppt 把这份 Markdown 转成 PPT，主题选星空青」。

## 直接运行命令

需要 Node.js 22.12 或更新版本。首次使用时，在项目目录运行 `npm ci`。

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
