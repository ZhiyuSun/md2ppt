const { slideSize } = require('../theme.cjs');

function referenceCover(section, theme, wrap, lineHeight) {
  const x = 48 / 72;
  const w = 12;
  const size = theme.design.coverTitleSize;
  const lines = wrap(section.title, w - 0.12, size, { bold: true });
  const title = { kind: 'text', role: 'title', x, y: 195 / 72, w, size, lines,
    h: lines.length * lineHeight(size), lineHeight: lineHeight(size) };
  const leadSize = 22;
  let y = Math.max(304 / 72, title.y + title.h + 0.22);
  const lead = [...section.blocks];
  const elements = [];
  if (lead.length > 1) {
    const size = 31.5;
    const lines = wrap(lead[0].runs, w, size, { bold: true });
    if (lines.length === 1) {
      elements.push({ kind: 'text', role: 'referenceEyebrow', x, w, y: 128.2 / 72, h: lineHeight(size),
        size, lines, lineHeight: lineHeight(size) });
      lead.shift();
    }
  }
  for (const block of lead) {
    const lines = wrap(block.runs, w, leadSize);
    const h = lines.length * lineHeight(leadSize);
    elements.push({ kind: 'text', role: 'body', x, w, y, h, size: leadSize, lines, lineHeight: lineHeight(leadSize) });
    y += h + theme.spacing.blockGap;
  }
  return y <= 7.05 ? { role: 'cover', title, elements } : null;
}

function makeCover(section, theme, wrap, lineHeight) {
  if (theme.design.layout === 'minimal' || section.level !== 1 || section.blocks.length > 3
    || section.blocks.some((block) => block.kind !== 'text' || block.depth || block.quote)) return null;

  if (theme.design.layout === 'pdf-match') return referenceCover(section, theme, wrap, lineHeight);

  const editorial = theme.design.layout === 'editorial';
  const x = editorial ? theme.spacing.marginX : Math.max(theme.spacing.marginX, 0.92);
  const w = (editorial ? 7.93 : 8.45) - x;
  if (w < 3) return null;
  const titleSize = theme.design.coverTitleSize;
  const leadSize = theme.sizes.body;
  const titleLines = wrap(section.title, w, titleSize, { bold: true });
  const paragraphs = section.blocks.map(({ runs }) => wrap(runs, w, leadSize));
  const leadLines = paragraphs.reduce((total, lines) => total + lines.length, 0);
  if (titleLines.length > 3 || leadLines > 5) return null;

  const titleHeight = titleLines.length * lineHeight(titleSize);
  const leadHeight = leadLines * lineHeight(leadSize) + Math.max(0, paragraphs.length - 1) * theme.spacing.blockGap;
  const gap = leadLines ? 0.36 : 0;
  const y = (slideSize.height - titleHeight - gap - leadHeight) / 2;
  if (y < 1.08) return null;

  const title = { kind: 'text', role: 'title', x, y, w, h: titleHeight, size: titleSize,
    lines: titleLines, lineHeight: lineHeight(titleSize) };
  let nextY = y + titleHeight + gap;
  const elements = paragraphs.map((lines) => {
    const h = lines.length * lineHeight(leadSize);
    const element = { kind: 'text', role: 'body', x, y: nextY, w, h, size: leadSize,
      lines, lineHeight: lineHeight(leadSize) };
    nextY += h + theme.spacing.blockGap;
    return element;
  });
  return { role: 'cover', title, elements };
}

module.exports = { makeCover };
