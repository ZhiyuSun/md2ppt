const { load } = require('../dependencies.cjs');

const words = new Intl.Segmenter('zh', { granularity: 'word' });
const graphemes = new Intl.Segmenter('zh', { granularity: 'grapheme' });
const closingPunctuation = /^[，。！？；：、）》】〕〉」』］｝…]/u;
const openingPunctuation = /[（《【〔〈「『［｛]$/u;

function headingRuns(runs) {
  const last = runs.findLastIndex(({ text }) => text.trim());
  if (last < 0) return runs;
  const text = runs[last].text.trimEnd();
  const content = runs.map((run) => run.text).join('').trimEnd();
  // Keep abbreviations such as U.S. and intentional ellipses in titles.
  if (/(?:\b[A-Za-z]\.){2,}$/.test(content) || content.endsWith('...')) return runs;
  const cleaned = text.replace(/[。.]+$/u, '').trimEnd();
  return cleaned === text ? runs : [...runs.slice(0, last), { ...runs[last], text: cleaned }];
}

function textMetrics(theme) {
  const { createCanvas } = load('@napi-rs/canvas');
  const context = createCanvas(1, 1).getContext('2d');
  const cache = new Map();

  function measure(text, size, options = {}) {
    const font = options.code ? theme.fonts.code : theme.fonts.body;
    const cssFont = `${options.italic ? 'italic ' : ''}${options.bold ? 'bold ' : ''}${size * 4 / 3}px ${JSON.stringify(font)}`;
    const key = `${cssFont}\0${text}`;
    if (cache.has(key)) return cache.get(key);
    context.font = cssFont;
    const width = context.measureText(text).width / 96;
    if (cache.size >= 12000) cache.clear();
    cache.set(key, width);
    return width;
  }

  function wrap(runs, width, size, { bold = false, code = false, preserveSpaces = false } = {}) {
    const lines = [];
    let line = [];
    let used = 0;
    // Office can substitute a slightly wider font when opening the file.
    const limit = width * 0.95;

    function flush() {
      const merged = [];
      for (const part of line) {
        if (merged.at(-1)?.source === part.source) merged.at(-1).text += part.text;
        else merged.push({ ...part });
      }
      while (!preserveSpaces && merged.length) {
        const last = merged.at(-1);
        last.text = last.text.trimEnd();
        if (last.text) break;
        merged.pop();
      }
      lines.push(merged);
      line = [];
      used = 0;
    }

    for (const [source, run] of runs.entries()) {
      const style = { ...run, bold: bold || run.bold, code: code || run.code };
      delete style.text;
      function append(text) {
        if (!preserveSpaces && !line.length && /^\s+$/.test(text)) return;
        const width = measure(text, size, style);
        if (line.length && used + width > limit) {
          const last = line.at(-1);
          const joinsPunctuation = closingPunctuation.test(text) || openingPunctuation.test(last.text);
          const carry = !preserveSpaces && joinsPunctuation && line.length > 1 && /\S/.test(last.text)
            && measure(last.text, size, last) + width <= limit ? line.pop() : null;
          flush();
          if (carry) {
            line.push(carry);
            used = measure(carry.text, size, carry);
          }
        }
        if (!preserveSpaces && !line.length && /^\s+$/.test(text)) return;
        line.push({ ...style, text, source });
        used += width;
      }
      for (const part of run.text.split(/(\n)/)) {
        if (part === '\n') {
          flush();
          continue;
        }
        for (const { segment } of words.segment(part)) {
          if (measure(segment, size, style) <= limit) append(segment);
          else for (const { segment: character } of graphemes.segment(segment)) append(character);
        }
      }
    }
    flush();
    return lines;
  }

  return { measure, wrap };
}

function expandTabs(text) {
  return text.split('\n').map((line) => {
    let expanded = '';
    for (const char of line) {
      expanded += char === '\t' ? ' '.repeat(4 - expanded.length % 4) : char;
    }
    return expanded;
  }).join('\n');
}

module.exports = { textMetrics, expandTabs, headingRuns };
