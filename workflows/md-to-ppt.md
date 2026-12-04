# 将本地 Markdown 转成 PowerPoint

1. 从用户请求取得 Markdown 路径。让本地转换程序读取讲稿和图片。默认使用统一的 16:9 主题。`--theme editorial` 选择象牙白与钴蓝授课风，`--theme pdf-match` 选择星空背景的 PDF 同款。其他内置主题为 `blueprint`、`terminal`、`lab` 和 `lecture`。也可以传入用户指定的主题文件路径。用户要讲课稿时，先提炼每页重点，再调用转换程序。
2. 在项目目录调用命令。带空格的路径要作为一个独立参数传入。省略 `--output` 时，成品写入项目的 `output/` 目录，沿用输入文件名。用户给了 `pdf-match` 的本地背景文件时，用 `--background` 传入该路径。

   ```sh
   node scripts/md-to-ppt '/本地目录/第三课.md' --output 'output/第三课.pptx'
   ```

3. 读取命令标准输出的一行 JSON。退出码为 0 且 `status` 为 `ok` 时，报告 `output` 和 `slideCount`。`warnings` 记录问题类型和 Markdown 行号。
4. `missing_image`、`unreadable_image` 和 `non_local_image` 对应课件中的图片占位。`table_as_text` 表示有一组表头太长，相关单元格以文本呈现。汇报问题位置，用户修正源文件后可重新运行转换。
5. 退出码为 1 表示转换失败，按 `code` 和 `message` 定位原因。出现 `output_exists` 时可以选一个新路径。用户要求更新已有成品时，传入 `--overwrite`。

在当前机器的 Codex 环境中可使用已安装的运行库。普通环境需要 Node.js 22.12 或更新版本，并在项目目录运行一次 `npm install`。如需指定已安装的库目录，设置 `MD2PPT_NODE_MODULES`。
