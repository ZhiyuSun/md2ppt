const { load } = require('../dependencies.cjs');
const { slideSize } = require('../theme.cjs');
const { drawChrome, drawTextPanel, drawLecturePanel } = require('./chrome.cjs');
const { normalizeSlideShapeIds } = require('./package.cjs');
const { starfield } = require('./starfield.cjs');

function textRuns(lines, theme) {
  return lines.flatMap((line, index) => {
    const nonempty = line.length ? line : [{ text: ' ' }];
    return nonempty.map((run, runIndex) => ({
      text: run.text,
      options: {
        bold: run.bold,
        italic: run.italic,
        strike: run.strike ? 'sngStrike' : undefined,
        fontFace: run.code ? theme.fonts.code : theme.fonts.body,
        breakLine: runIndex === nonempty.length - 1 && index < lines.length - 1,
        ...(run.link && { hyperlink: { url: run.link }, color: theme.colors.link }),
      },
    }));
  });
}

function putText(slide, element, theme) {
  const { colors } = theme;
  const padding = element.padding || 0;
  const color = {
    title: colors.title, heading: colors.title, body: colors.text, code: colors.text,
    warning: colors.warning, quote: colors.muted, caption: colors.muted, index: colors.accent,
    referenceEyebrow: 'E6EDF3',
  }[element.role];
  if (element.kind === 'code' || element.kind === 'warning' || element.role === 'caption') {
    drawTextPanel(slide, element, theme);
  }
  const runs = element.targetSlide ? [{
    text: element.lines.map((line) => line.map((run) => run.text).join('')).join('\n'),
    options: { hyperlink: { slide: element.targetSlide }, color: colors.link, underline: { style: 'none' } },
  }] : textRuns(element.lines, theme);
  slide.addText(runs, {
    x: element.x + padding, y: element.y + padding, w: element.w - 2 * padding, h: element.h - 2 * padding,
    fontFace: theme.fonts.body, fontSize: element.size, color, lang: 'zh-CN',
    objectName: element.role === 'title' ? 'Title' : (element.role === 'heading' ? 'Panel heading' : element.role),
    margin: 0, lineSpacing: element.lineHeight * 72, paraSpaceAfter: 0, valign: 'top', wrap: false,
    align: element.align,
  });
}

function putTable(slide, element, theme) {
  const { colors, design } = theme;
  const rule = { type: 'solid', pt: 0.5, color: colors.tableBorder };
  const noRule = { type: 'none' };
  const rows = element.rows.map((row) => row.cells.map((lines, index) => ({
    text: textRuns(lines, theme),
    options: {
      align: element.align[index] ?? 'left',
      color: row.header ? colors.tableHeaderText : colors.text,
      fill: { color: row.header ? colors.tableHeader : (row.alternate ? colors.tableAlternate : colors.tableRow) },
      bold: row.header,
    },
  })));
  slide.addTable(rows, {
    x: element.x, y: element.y, w: element.w, h: element.h,
    colW: element.colWidths, rowH: element.rows.map(({ height }) => height),
    fontFace: theme.fonts.body, fontSize: element.size,
    margin: element.padding < 1 ? element.padding : element.padding * 72,
    valign: 'top', lineSpacing: element.lineHeight * 72, paraSpaceAfter: 0,
    border: ['terminal', 'lecture', 'editorial', 'pdf-match'].includes(design.layout)
      ? [rule, noRule, rule, noRule] : rule, autoPage: false,
  });
}

function putLectureEntry(slide, element, theme, pageNumbers) {
  drawLecturePanel(slide, element, theme);
  const { x, w, y, size, lineHeight, ordinal, lines } = element;
  const reference = element.kind === 'referenceEntry';
  putText(slide, { x: x + 0.02, y: y + (reference ? 0.30 : 0.16), w: 0.46, h: lineHeight,
    size: reference ? 19.5 : 14, lineHeight,
    role: 'index', lines: [[{ text: ordinal, code: true }]] }, theme);
  putText(slide, { x: x + 0.64, y: y + 0.14, w: w - 0.82, h: lines.length * lineHeight, size,
    lineHeight, role: 'body', lines, targetSlide: pageNumbers.get(element.targetPage) }, theme);
}

function putMarker(slide, element, theme) {
  const { marker } = element;
  if (!marker) return;
  const size = element.size || theme.sizes.body;
  const anchor = element.markerX ?? element.x;
  const width = Math.max(0.28, marker.length * size / 100);
  slide.addText(marker, { x: Math.max(0, anchor - width - 0.055), y: element.y, w: width, h: size * theme.spacing.lineHeight / 72,
    fontFace: theme.fonts.body, fontSize: size, color: theme.colors.accent,
    align: 'right', valign: 'top', wrap: false, margin: 0, lang: 'zh-CN' });
}

async function writePresentation(pages, theme, title, backgroundPath) {
  const PptxGenJS = load('pptxgenjs');
  const deck = new PptxGenJS();
  deck.defineLayout({ name: 'MD2PPT_WIDE', ...slideSize });
  deck.layout = 'MD2PPT_WIDE';
  deck.title = title;
  deck.theme = { headFontFace: theme.fonts.body, bodyFontFace: theme.fonts.body, lang: 'zh-CN' };
  const pageNumbers = new Map(pages.map((page, index) => [page, index + 1]));
  const referenceMaster = theme.design.layout === 'pdf-match' ? 'PDF_REFERENCE' : undefined;
  if (referenceMaster) {
    const background = backgroundPath ? { path: backgroundPath } : { data: starfield() };
    deck.defineSlideMaster({ title: referenceMaster, background });
  }

  for (const page of pages) {
    const slide = referenceMaster ? deck.addSlide({ masterName: referenceMaster }) : deck.addSlide();
    drawChrome(slide, page, theme);
    putText(slide, page.title, theme);

    for (const element of page.elements) {
      putMarker(slide, element, theme);
      if (element.kind === 'image') {
        slide.addImage({ data: element.asset.data, altText: element.alt || '图片',
          x: element.x, y: element.y, w: element.w, h: element.h });
      } else if (element.kind === 'table') {
        putTable(slide, element, theme);
      } else if (element.kind === 'lecturePanel') {
        drawLecturePanel(slide, element, theme);
        for (const part of element.parts) putText(slide, { ...part, y: element.y + part.y }, theme);
      } else if (element.kind === 'lectureEntry' || element.kind === 'referenceEntry') {
        putLectureEntry(slide, element, theme, pageNumbers);
      } else {
        putText(slide, element, theme);
      }
    }
  }

  const bytes = Buffer.from(await deck.write({ outputType: 'nodebuffer', compression: true }));
  if (bytes.length < 22 || bytes.readUInt32LE(0) !== 0x04034b50) {
    throw new Error('生成的文件无法识别为 PPTX。');
  }
  return normalizeSlideShapeIds(bytes, theme.colors.link);
}

module.exports = { writePresentation };
