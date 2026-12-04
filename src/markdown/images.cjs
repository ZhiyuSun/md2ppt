const { readFile, stat } = require('node:fs/promises');
const { dirname, isAbsolute, resolve } = require('node:path');
const { fileURLToPath } = require('node:url');
const { load } = require('../dependencies.cjs');

function imagePath(href, documentPath) {
  if (/^(?:\/\/|\\\\)/.test(href)) return null;
  if (/^file:/i.test(href)) {
    const url = new URL(href);
    return url.hostname ? null : fileURLToPath(url);
  }
  if (!isAbsolute(href) && /^[a-z][a-z\d+.-]*:/i.test(href)) return null;
  let path = href;
  try {
    path = decodeURIComponent(href);
  } catch {
    // A literal percent sign is also valid in a local filename.
  }
  if (/^(?:\/\/|\\\\)/.test(path)) return null;
  return resolve(dirname(documentPath), path);
}

async function readImage(path) {
  if (!(await stat(path)).isFile()) throw new Error('not a file');
  const bytes = await readFile(path);
  const { createCanvas, loadImage } = load('@napi-rs/canvas');
  const image = await loadImage(bytes);
  const { width, height } = image;
  if (!width || !height) throw new Error('empty image');
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return { width, height, data: `image/png;base64,${bytes.toString('base64')}` };
  }
  const scale = Math.min(1, 2400 / Math.max(width, height));
  const canvas = createCanvas(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  return { width, height, data: `image/png;base64,${canvas.toBuffer('image/png').toString('base64')}` };
}

async function resolveImages(blocks, documentPath, warnings) {
  const images = new Map();
  for (const block of blocks) {
    if (block.kind !== 'image') continue;
    try {
      const path = imagePath(block.href, documentPath);
      if (path === null) {
        warnings.push({ code: 'non_local_image', line: block.line });
        continue;
      }
      if (!images.has(path)) images.set(path, readImage(path));
      block.asset = await images.get(path);
    } catch (error) {
      const code = error.code === 'ENOENT' || error.code === 'ENOTDIR' ? 'missing_image' : 'unreadable_image';
      warnings.push({ code, line: block.line });
    }
  }
}

module.exports = { resolveImages };
