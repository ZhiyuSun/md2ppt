const { load } = require('../dependencies.cjs');

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const formats = { strong: 'bold', em: 'italic', del: 'strike' };

function decode(text) {
  return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (literal, entity) => {
    if (entity[0] !== '#') {
      const name = entity.toLowerCase();
      return Object.hasOwn(entities, name) ? entities[name] : literal;
    }
    const hex = entity[1].toLowerCase() === 'x';
    const value = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
    return value > 0 && value <= 0x10ffff && !(value >= 0xd800 && value <= 0xdfff)
      ? String.fromCodePoint(value)
      : '\ufffd';
  });
}

const countNewlines = (text) => (text.match(/\n/g) || []).length;

function inline(tokens, line, style = {}) {
  const parts = [];
  for (const token of tokens) {
    if (token.type === 'image') {
      parts.push({ kind: 'image', href: decode(token.href), alt: decode(token.text), line });
    } else if (token.type === 'codespan') {
      parts.push({ text: token.text, ...style, code: true });
    } else if (token.type === 'br' || (token.type === 'html' && /^<br\s*\/?\s*>$/i.test(token.raw))) {
      parts.push({ text: '\n', ...style });
    } else if (token.tokens) {
      const format = Object.hasOwn(formats, token.type) ? formats[token.type] : undefined;
      const link = token.type === 'link' && /^https?:\/\//i.test(token.href) ? decode(token.href) : undefined;
      const nextStyle = { ...style, ...(format && { [format]: true }), ...(link && { link }) };
      parts.push(...inline(token.tokens, line, nextStyle));
    } else {
      parts.push({ text: decode(token.text ?? token.raw).replace(/\n/g, ' '), ...style });
    }
    line += countNewlines(token.raw);
  }
  return parts;
}

function textAndImages(parts) {
  const images = [];
  const runs = parts.map((part) => {
    if (part.kind !== 'image') return part;
    images.push(part);
    return { text: part.alt || '图片' };
  });
  return { images, runs };
}

function paragraph(parts, meta) {
  const blocks = [];
  let buffer = [];
  let marker = meta.marker;
  function flush() {
    if (buffer.some(({ text }) => /\S/.test(text))) {
      blocks.push({ ...meta, marker, kind: 'text', runs: buffer });
      marker = undefined;
    }
    buffer = [];
  }
  for (const part of parts) {
    if (part.kind === 'image') {
      flush();
      blocks.push({ ...meta, ...part, marker });
      marker = undefined;
    } else {
      buffer.push(part);
    }
  }
  flush();
  return blocks;
}

function blocksFrom(tokens, firstLine, context = {}) {
  const blocks = [];
  let line = firstLine;
  let marker = context.marker;
  for (const token of tokens) {
    const contextWithoutMarker = { depth: context.depth || 0, quote: context.quote || 0, line };
    let group = [];
    switch (token.type) {
      case 'heading': {
        const { runs, images } = textAndImages(inline(token.tokens, line));
        group = [{ ...contextWithoutMarker, kind: 'heading', level: token.depth, runs }, ...images];
        break;
      }
      case 'paragraph':
      case 'text':
        group = paragraph(inline(token.tokens || [token], line), { ...contextWithoutMarker, marker });
        break;
      case 'list': {
        let itemLine = line;
        for (const [index, item] of token.items.entries()) {
          group.push(...blocksFrom(item.tokens, itemLine, {
            depth: contextWithoutMarker.depth + 1,
            quote: contextWithoutMarker.quote,
            marker: item.task ? (item.checked ? '☑' : '☐') : (token.ordered ? `${token.start + index}.` : '•'),
          }));
          itemLine += countNewlines(item.raw);
          if (!item.raw.endsWith('\n')) itemLine += 1;
        }
        break;
      }
      case 'blockquote':
        group = blocksFrom(token.tokens, line, { ...context, quote: contextWithoutMarker.quote + 1, marker });
        break;
      case 'code':
        group = [{ ...contextWithoutMarker, marker, kind: 'code', text: token.text }];
        break;
      case 'table': {
        const images = [];
        const rows = [token.header, ...token.rows].map((row, index) => row.map((cell) => {
          const parts = textAndImages(inline(cell.tokens, line + index + (index > 0 ? 1 : 0)));
          images.push(...parts.images);
          return parts.runs;
        }));
        group = [{ ...contextWithoutMarker, marker, kind: 'table', rows, align: token.align }, ...images];
        break;
      }
      case 'html':
        if (!/^\s*<!--[\s\S]*?-->\s*$/.test(token.raw)) {
          group = paragraph([{ text: token.raw.trim() }], { ...contextWithoutMarker, marker });
        }
        break;
      default:
        break;
    }
    if (group.length > 0) marker = undefined;
    blocks.push(...group);
    line += countNewlines(token.raw);
  }
  return blocks;
}

function parseMarkdown(text) {
  const { marked } = load('marked');
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '\ufffd');
  return blocksFrom(marked.lexer(source, { gfm: true }), 1);
}

module.exports = { parseMarkdown };
