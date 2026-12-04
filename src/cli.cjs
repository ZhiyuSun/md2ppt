const { link, mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } = require('node:fs/promises');
const { basename, dirname, extname, resolve } = require('node:path');
const { parseArgs } = require('node:util');
const { loadTheme } = require('./theme.cjs');

const projectRoot = resolve(__dirname, '..');
const help = `用法 md-to-ppt <笔记.md> [--output <文件.pptx>] [--theme <名称或主题.json>] [--background <图片>] [--overwrite]

内置主题为 default、blueprint、terminal、lab、lecture、editorial 和 pdf-match。省略输出路径时，成品写入项目的 output/ 目录。
pdf-match 支持 --background 指定本地 PNG 或 JPEG。
成功或失败均返回一行 JSON。--overwrite 允许替换同名成品。`;

async function savePresentation(path, data, overwrite) {
  const directory = dirname(path);
  await mkdir(directory, { recursive: true });
  const staging = await mkdtemp(resolve(directory, '.md2ppt-'));
  const temporary = resolve(staging, 'deck.pptx');
  try {
    await writeFile(temporary, data, { flag: 'wx', mode: 0o600 });
    if (overwrite) await rename(temporary, path);
    else await link(temporary, path);
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

async function convert(input, options) {
  const { parseMarkdown } = require('./markdown/parse.cjs');
  const { resolveImages } = require('./markdown/images.cjs');
  const { layoutDocument } = require('./layout/index.cjs');
  const { writePresentation } = require('./pptx/write.cjs');

  const inputPath = resolve(input);
  if (!/\.(?:md|markdown)$/i.test(extname(inputPath))) throw new Error('请提供 .md 或 .markdown 文件。');
  if (!(await stat(inputPath)).isFile()) throw new Error('输入路径必须指向文件。');
  const name = basename(inputPath, extname(inputPath));
  const output = options.output ? resolve(options.output) : resolve(projectRoot, 'output', `${name}.pptx`);
  if (extname(output).toLowerCase() !== '.pptx') throw new Error('输出路径必须以 .pptx 结尾。');
  const theme = await loadTheme(options.theme);
  let backgroundPath;
  if (options.background !== undefined) {
    if (theme.design.layout !== 'pdf-match') throw new Error('--background 用于 pdf-match 版式。');
    backgroundPath = resolve(options.background);
    if (!/\.(?:png|jpe?g)$/i.test(extname(backgroundPath)) || !(await stat(backgroundPath)).isFile()) {
      throw new Error('背景路径必须指向本地 PNG 或 JPEG 文件。');
    }
  }
  const source = await readFile(inputPath);
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(source);
  } catch {
    throw new Error('请将笔记保存为 UTF-8 Markdown。');
  }
  const blocks = parseMarkdown(text);
  if (!blocks.length) throw new Error('Markdown 中没有可转换的内容。');
  const warnings = [];
  await resolveImages(blocks, inputPath, warnings);
  const pages = layoutDocument(blocks, name, theme, warnings);
  const data = await writePresentation(pages, theme, name, backgroundPath);
  await savePresentation(output, data, options.overwrite);
  return { status: 'ok', output, slideCount: pages.length, warnings };
}

async function run(args) {
  try {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        output: { type: 'string', short: 'o' },
        theme: { type: 'string' },
        background: { type: 'string' },
        overwrite: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
      },
    });
    if (values.help) {
      process.stdout.write(`${help}\n`);
      return;
    }
    if (positionals.length !== 1) throw new Error('请提供一个 Markdown 文件路径。用 --help 查看用法。');
    if (values.output === '' || values.theme === '' || values.background === '') {
      throw new Error('输出、主题和背景路径必须是非空字符串。');
    }
    const result = await convert(positionals[0], values);
    process.stdout.write(`${JSON.stringify(result)}\n`);
  } catch (error) {
    const code = error.code === 'EEXIST' ? 'output_exists' : (error.code || 'conversion_failed');
    const message = code === 'output_exists' ? '成品已存在。请指定另一个路径，或使用 --overwrite 替换。' : error.message;
    process.stdout.write(`${JSON.stringify({ status: 'error', code, message })}\n`);
    process.exitCode = 1;
  }
}

module.exports = { run };
