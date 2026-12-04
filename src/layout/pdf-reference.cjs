const pt = (value) => value / 72;

function fitLine(runs, w, maxSize, minSize, wrap) {
  for (let size = maxSize; size >= minSize; size -= 2) {
    const lines = wrap(runs, w, size, { bold: true });
    if (lines.length === 1) return { size, lines };
  }
  return null;
}

function referenceDivider(section, chapter, wrap, measure) {
  const x = pt(48);
  const fitted = fitLine(section.title, 12, 67.2, 51.2, wrap);
  if (!fitted) return null;
  const { size, lines } = fitted;
  const lineHeight = pt(size * 77.3 / 67.2);
  const textWidth = lines[0].reduce((w, run) => w + measure(run.text, size, run), 0);
  const title = { kind: 'text', role: 'title', x, y: pt(301), w: Math.min(12, 1.05 * textWidth + 0.05),
    h: lines.length * lineHeight, size, lines, lineHeight };
  return { role: 'divider', title, chapter, elements: [] };
}

function referenceClosing(section, wrap) {
  const [block] = section.blocks;
  if (section.blocks.length !== 1 || block.kind !== 'text' || block.depth || block.quote) return null;
  const x = pt(48);
  const w = 12;
  const fitted = fitLine(section.title, w, 81.6, 53.6, wrap);
  const leadSize = 22.1;
  const leadLines = wrap(block.runs, w, leadSize);
  if (!fitted || leadLines.length > 2) return null;
  const lineHeight = pt(fitted.size * 1.16);
  const title = { ...fitted, kind: 'text', role: 'title', x, w, y: pt(187.6), h: lineHeight, lineHeight, align: 'center' };
  const leadHeight = pt(leadSize * 1.16);
  const lead = { kind: 'text', role: 'body', x, w, y: pt(305.7), h: leadLines.length * leadHeight,
    lines: leadLines, size: leadSize, lineHeight: leadHeight, align: 'center' };
  return { role: 'closing', title, elements: [lead] };
}

function referenceAgenda(sections, wrap) {
  if (sections.length < 2) return [];
  const pages = [];
  const title = { kind: 'text', role: 'title', x: pt(48), y: pt(234.7), w: pt(280),
    h: pt(64), size: 54, lineHeight: pt(64), lines: [[{ text: '本课目录', bold: true }]] };
  for (let start = 0; start < sections.length; start += 5) {
    const entries = sections.slice(start, start + 5);
    const elements = entries.map(({ title, page }, offset) => {
      const size = wrap(title, pt(527), 25.5).length > 1 ? 21 : 25.5;
      const lineHeight = pt(size * 1.14);
      return { kind: 'referenceEntry', ordinal: String(start + offset + 1).padStart(2, '0'), targetPage: page,
        x: pt(336), y: pt(129 + offset * 56.25), w: pt(576), h: pt(56.25),
        size, lineHeight, lines: wrap(title, pt(527), size).slice(0, 2) };
    });
    pages.push({ role: 'agenda', title, elements });
  }
  return pages;
}

module.exports = { referenceDivider, referenceAgenda, referenceClosing };
