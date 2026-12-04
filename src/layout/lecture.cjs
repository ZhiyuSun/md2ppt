const { slideSize } = require('../theme.cjs');
const { headingRuns } = require('./text.cjs');

function splitListItem(block) {
  const leadEnd = block.runs.findIndex((run) => !run.bold);
  if (leadEnd < 1) return null;
  const title = block.runs.slice(0, leadEnd).map((run) => ({ ...run }));
  const lead = title.map(({ text }) => text).join('').trim();
  if (lead.length < 2 || lead.length > 40) return null;
  const body = block.runs.slice(leadEnd).map((run) => ({ ...run }));
  const separator = body[0].text.match(/^\s*([：:])\s*/);
  if (separator) {
    title.at(-1).text += separator[1];
    body[0].text = body[0].text.slice(separator[0].length);
  }
  return { title: headingRuns(title), body, step: /^\d+\.$/.test(block.marker) ? block.marker : null };
}

function lessonListRows(blocks, frame, capacity, theme, wrap, lineHeight) {
  if (blocks.length < 2 || blocks.some((block) => block.kind !== 'text' || block.depth !== 1
    || !block.marker || block.quote)) return null;
  const items = blocks.map(splitListItem);
  if (items.some((item) => item === null)) return null;

  const panelPad = 0.24;
  const gap = 0.25;
  const bodySize = Math.max(1, theme.sizes.body - 1);
  const headingSize = theme.sizes.heading;
  const buildText = (runs, x, y, w, size, role) => {
    const lines = wrap(runs, w, size, { bold: role === 'heading' });
    return { x, y, w, size, role, lines, h: lines.length * lineHeight(size), lineHeight: lineHeight(size) };
  };

  function makeRow(columns, offset) {
    const w = (frame.w - (columns - 1) * gap) / columns;
    if (w < 2.65) return null;
    const row = items.slice(offset, offset + columns).map(({ title, body, step }, i) => {
      const x = frame.x + i * (w + gap);
      const label = step ? [{ text: `${step}  `, code: true }, ...title] : title;
      const heading = buildText(label, x + panelPad, panelPad, w - 2 * panelPad, headingSize, 'heading');
      const copy = buildText(body, x + panelPad, heading.y + heading.h + 0.13, w - 2 * panelPad, bodySize, 'body');
      return { kind: 'lecturePanel', variant: 'column', x, w, h: copy.y + copy.h + panelPad, parts: [heading, copy] };
    });
    const h = Math.max(...row.map((panel) => panel.h));
    return h <= capacity ? { h, panels: row.map((panel) => ({ ...panel, h })) } : null;
  }

  // Keep directly comparable concepts in sight at the same time when their text fits comfortably.
  if (items.length <= 3) {
    const columns = makeRow(items.length, 0);
    if (columns && columns.h <= capacity * 0.91) return [columns];
  } else if (items.length === 4) {
    const rows = [makeRow(2, 0), makeRow(2, 2)];
    if (rows.every(Boolean) && rows[0].h + rows[1].h + theme.spacing.blockGap <= capacity) return rows;
  }

  const labelWidth = Math.min(frame.w * 0.24, 2.83);
  const rows = items.map(({ title, body, step }) => {
    const label = step ? [{ text: `${step}  `, code: true }, ...title] : title;
    const heading = buildText(label, frame.x + panelPad, 0.17, labelWidth - panelPad, headingSize, 'heading');
    const copy = buildText(body, frame.x + labelWidth + gap, 0.18,
      frame.w - labelWidth - gap - panelPad, bodySize, 'body');
    const h = Math.max(heading.y + heading.h, copy.y + copy.h) + 0.17;
    return { h, panels: [{ ...frame, kind: 'lecturePanel', variant: 'row', h, parts: [heading, copy] }] };
  });
  return rows.every(({ h }) => h <= capacity) ? rows : null;
}

function lectureAgenda(sections, theme, wrap, lineHeight) {
  if (sections.length < 3) return [];
  const { marginX, marginTop, marginBottom, titleGap } = theme.spacing;
  const contentWidth = slideSize.width - marginX * 2;
  const titleSize = theme.sizes.title;
  const title = {
    kind: 'text', role: 'title', x: marginX, y: marginTop, w: contentWidth,
    lines: [[{ text: '本课导览', bold: true }]], size: titleSize,
    h: lineHeight(titleSize), lineHeight: lineHeight(titleSize),
  };
  const start = title.y + title.h + titleGap + 0.11;
  const maxHeight = slideSize.height - marginBottom - start;
  if (maxHeight < 1.2 || contentWidth < 6) return [];
  const gap = 0.41;
  const w = (contentWidth - gap) / 2;
  const labelSize = Math.min(theme.sizes.body, 20);
  const labelHeight = lineHeight(labelSize);
  const entries = sections.map(({ title, page }, index) => ({
    ordinal: String(index + 1).padStart(2, '0'), targetPage: page,
    lines: wrap(title, w - 0.92, labelSize),
  }));
  const stride = 0.23 + Math.max(2, ...entries.map(({ lines }) => lines.length)) * labelHeight;
  const perColumn = Math.floor(maxHeight / stride);
  if (perColumn < 1) return [];

  const pages = [];
  for (let offset = 0; offset < entries.length; offset += perColumn * 2) {
    const segment = entries.slice(offset, offset + perColumn * 2);
    const rowCount = Math.min(perColumn, Math.ceil(segment.length / 2));
    const elements = segment.map((entry, index) => ({
      ...entry, kind: 'lectureEntry', role: 'body', size: labelSize, lineHeight: labelHeight, h: stride, w,
      x: marginX + Math.floor(index / rowCount) * (w + gap), y: start + index % rowCount * stride,
    }));
    pages.push({ role: 'agenda', title, elements });
  }
  return pages;
}

module.exports = { lessonListRows, lectureAgenda };
