const { slideSize } = require('../theme.cjs');
const { makeCover } = require('./cover.cjs');
const { lessonListRows, lectureAgenda } = require('./lecture.cjs');
const { referenceDivider, referenceAgenda, referenceClosing } = require('./pdf-reference.cjs');
const { textMetrics, expandTabs, headingRuns } = require('./text.cjs');

const epsilon = 0.00001;

function groupSections(blocks, fallbackTitle) {
  const sections = [];
  let section = { title: [{ text: fallbackTitle }], blocks: [], explicit: false };
  for (const block of blocks) {
    if (block.kind === 'heading' && block.level <= 2 && block.depth === 0 && block.quote === 0) {
      if (section.explicit || section.blocks.length) sections.push(section);
      section = { title: headingRuns(block.runs), blocks: [], explicit: true, level: block.level };
    } else {
      section.blocks.push(block);
    }
  }
  if (section.explicit || section.blocks.length) sections.push(section);
  return sections;
}

function layoutDocument(blocks, fallbackTitle, theme, warnings) {
  const { sizes, spacing } = theme;
  const { width, height } = slideSize;
  const contentWidth = width - 2 * spacing.marginX;
  const bottom = height - spacing.marginBottom;
  const { measure, wrap } = textMetrics(theme);
  const lineHeight = (size) => size * spacing.lineHeight / 72;
  const slides = [];
  const isLecture = theme.design.layout === 'lecture';
  const isReference = theme.design.layout === 'starfield';
  const formatLists = isLecture || isReference || theme.design.layout === 'editorial';
  const sectionStarts = [];

  const sections = groupSections(blocks, fallbackTitle);
  for (const [sectionIndex, section] of sections.entries()) {
    const cover = slides.length === 0 ? makeCover(section, theme, wrap, lineHeight) : null;
    if (cover) {
      slides.push(cover);
      continue;
    }
    const titleLines = wrap(section.title, contentWidth, sizes.title, { bold: true });
    const title = {
      kind: 'text', role: 'title', x: spacing.marginX, y: spacing.marginTop, w: contentWidth,
      h: Math.min(2, titleLines.length) * lineHeight(sizes.title),
      size: sizes.title, lineHeight: lineHeight(sizes.title), lines: titleLines.slice(0, 2),
    };
    const bodyTop = title.y + title.h + spacing.titleGap;
    const capacity = bottom - bodyTop;
    const chapter = (isLecture || isReference) && section.level === 2 ? sectionStarts.length + 1 : undefined;
    let slide;
    let y;

    function nextSlide() {
      slide = { role: 'body', title, elements: [], chapter };
      slides.push(slide);
      y = bodyTop;
    }

    function remaining() {
      return bottom - y;
    }

    function ensureSpace(h) {
      if (h > remaining() + epsilon && slide.elements.length) nextSlide();
    }

    function put(element, gap = spacing.blockGap) {
      slide.elements.push({ ...element, y });
      y += element.h + gap;
    }

    function blockFrame(block) {
      const indent = (block.depth || 0) * spacing.listIndent + (block.quote || 0) * spacing.listIndent;
      const inset = Math.min(indent, contentWidth / 3);
      return { x: spacing.marginX + inset, w: contentWidth - inset };
    }

    function placeLines(lines, frame, { kind = 'text', role = 'body', size = sizes.body, marker, padding = 0,
      gap = spacing.blockGap } = {}) {
      const step = lineHeight(size);
      let start = 0;
      while (start < lines.length) {
        ensureSpace(step + 2 * padding);
        const count = Math.max(1, Math.floor((remaining() - 2 * padding + epsilon) / step));
        const chunk = lines.slice(start, start + count);
        put({ ...frame, kind, role, size, padding, h: chunk.length * step + 2 * padding,
          lineHeight: step, lines: chunk, marker: start === 0 ? marker : undefined }, gap);
        start += chunk.length;
        if (start < lines.length) nextSlide();
      }
    }

    function placeText(block, role = 'body') {
      const frame = blockFrame(block);
      const size = role === 'heading' ? sizes.heading : (role === 'caption' ? Math.max(0.5, sizes.body - 1.5) : sizes.body);
      if (role === 'caption') {
        frame.x += 0.16;
        frame.w -= 0.16;
      }
      const runs = role === 'heading' ? headingRuns(block.runs) : block.runs;
      const lines = wrap(runs, frame.w, size, { bold: role === 'heading' });
      const h = lines.length * lineHeight(size);
      if (role === 'caption' && h <= capacity) ensureSpace(h);
      placeLines(lines, frame, { role, size, marker: block.marker, gap: block.depth ? spacing.blockGap * 0.6 : spacing.blockGap });
    }

    function placeImage(block) {
      const frame = blockFrame(block);
      if (!block.asset) {
        const message = block.alt ? `图片未能显示 · ${block.alt}` : '图片未能显示';
        const padding = Math.min(0.16, (capacity - lineHeight(sizes.body)) / 2);
        const lines = wrap([{ text: message }], frame.w - 2 * padding, sizes.body);
        placeLines(lines, frame, { kind: 'warning', role: 'warning', marker: block.marker, padding });
        return;
      }
      const asset = block.asset;
      const imageWidth = Math.min(frame.w, Math.max(4.5, asset.width / 96));
      const scale = Math.min(imageWidth / asset.width, capacity / asset.height);
      const w = asset.width * scale;
      const h = asset.height * scale;
      ensureSpace(h);
      put({ kind: 'image', x: frame.x + (frame.w - w) / 2, w, h, asset, alt: block.alt,
        marker: block.marker, markerX: frame.x });
    }

    function placeTable(block) {
      const frame = blockFrame(block);
      const pad = spacing.tableCellPadding;
      const step = lineHeight(sizes.table);
      const numCols = block.rows[0].length;
      const maxCols = Math.max(1, Math.floor(frame.w / Math.max(spacing.tableMinColumnWidth, 2 * pad + 0.16)));
      const allColumns = Array.from({ length: numCols }, (_, index) => index);
      const panels = [];
      for (let start = 0; start < numCols;) {
        const repeat = start > 0 && maxCols > 1;
        const columns = allColumns.slice(start, start + maxCols - Number(repeat));
        start += columns.length;
        panels.push(repeat ? [0, ...columns] : columns);
      }

      let marker = block.marker;
      for (const columns of panels) {
        const cellMin = Math.min(frame.w / columns.length,
          Math.max(spacing.tableMinColumnWidth, 2 * pad + 0.16));
        const preferred = columns.map((column) => block.rows.reduce((max, row, index) => {
          const w = row[column].reduce((total, run) => total + measure(run.text, sizes.table,
            { ...run, bold: index === 0 || run.bold }), 0);
          return Math.max(max, Math.min(frame.w * 0.55, w + 2 * pad));
        }, cellMin));
        const totalPreferred = preferred.reduce((total, value) => total + value, 0);
        const spareWidth = frame.w - cellMin * columns.length;
        const colWidths = preferred.map((value) => cellMin + spareWidth * value / totalPreferred);
        const wrapped = block.rows.map((row, index) => columns.map((column, colIndex) =>
          wrap(row[column], colWidths[colIndex] - 2 * pad, sizes.table, { bold: index === 0 })));
        const rowLines = (cells) => Math.max(...cells.map((lines) => lines.length));
        const rowHeight = (cells) => rowLines(cells) * step + 2 * pad;
        const [header, ...rows] = wrapped;
        const headerHeight = rowHeight(header);
        const pageRowLines = Math.floor((capacity - headerHeight - 2 * pad + epsilon) / step);

        if (headerHeight > capacity + epsilon || (rows.length > 0 && pageRowLines < 1)) {
          warnings.push({ code: 'table_as_text', line: block.line });
          for (const row of block.rows) {
            for (const column of columns) placeText({ ...block, marker: undefined, runs: row[column] });
          }
          continue;
        }

        const entries = [];
        for (const [index, row] of rows.entries()) {
          for (let start = 0; start < rowLines(row); start += pageRowLines) {
            const cells = row.map((cell) => cell.slice(start, start + pageRowLines));
            entries.push({ cells, height: rowHeight(cells), alternate: index % 2 === 1 });
          }
        }

        let index = 0;
        do {
          ensureSpace(headerHeight + (entries[index]?.height || 0));
          const fragment = [{ cells: header, height: headerHeight, header: true }];
          let h = headerHeight;
          while (index < entries.length && h + entries[index].height <= remaining() + epsilon) {
            fragment.push(entries[index]);
            h += entries[index++].height;
          }
          put({ ...frame, kind: 'table', h, rows: fragment, colWidths, size: sizes.table,
            lineHeight: step, padding: pad, align: columns.map((column) => block.align[column]), marker });
          marker = undefined;
          if (index < entries.length) nextSlide();
        } while (index < entries.length);
      }
    }

    const closing = isReference && chapter && sectionIndex === sections.length - 1 ? referenceClosing(section, wrap) : null;
    if (closing) {
      slides.push(closing);
      sectionStarts.push({ title: section.title, page: closing });
      continue;
    }
    const divider = isReference && chapter ? referenceDivider(section, chapter, wrap, measure) : null;
    if (divider) {
      slides.push(divider);
      if (!section.blocks.length) {
        sectionStarts.push({ title: section.title, page: divider });
        continue;
      }
    }
    nextSlide();
    if (chapter) sectionStarts.push({ title: section.title, page: divider || slide });
    if (titleLines.length > 2) {
      placeLines(titleLines.slice(2), { x: spacing.marginX, w: contentWidth },
        { role: 'heading', size: sizes.title });
    }

    const comparison = formatLists ? lessonListRows(section.blocks, { x: spacing.marginX, w: contentWidth },
      capacity, theme, wrap, lineHeight) : null;
    if (comparison) {
      for (const row of comparison) {
        ensureSpace(row.h);
        for (const panel of row.panels) slide.elements.push({ ...panel, y });
        y += row.h + spacing.blockGap;
      }
      continue;
    }

    for (const [index, block] of section.blocks.entries()) {
      if (block.kind === 'heading') {
        const nextLine = index + 1 < section.blocks.length ? lineHeight(sizes.body) + spacing.blockGap : 0;
        ensureSpace(lineHeight(sizes.heading) + nextLine);
        placeText(block, 'heading');
      } else if (block.kind === 'text') {
        const previous = section.blocks[index - 1];
        const caption = isLecture && block.depth === 0 && previous?.depth === 0
          && (previous.kind === 'table' || (previous.kind === 'image' && previous.asset));
        placeText(block, caption ? 'caption' : (block.quote ? 'quote' : 'body'));
      } else if (block.kind === 'code') {
        const frame = blockFrame(block);
        const pad = spacing.codePadding;
        const lines = wrap([{ text: expandTabs(block.text) }], frame.w - 2 * pad, sizes.code,
          { code: true, preserveSpaces: true });
        placeLines(lines, frame, { kind: 'code', role: 'code', size: sizes.code, padding: pad, marker: block.marker });
      } else if (block.kind === 'image') {
        placeImage(block);
      } else if (block.kind === 'table') {
        placeTable(block);
      }
    }
  }
  if (isLecture || isReference) {
    const agenda = isReference ? referenceAgenda(sectionStarts, wrap) : lectureAgenda(sectionStarts, theme, wrap, lineHeight);
    const index = slides[0]?.role === 'cover' ? 1 : 0;
    slides.splice(index, 0, ...agenda);
  }
  return slides;
}

module.exports = { layoutDocument };
