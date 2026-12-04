const { slideSize } = require('../theme.cjs');

const { width, height } = slideSize;

function box(slide, x, y, w, h, fill, outline) {
  slide.addShape('rect', { x, y, w, h,
    fill: fill ? { color: fill } : { color: 'FFFFFF', transparency: 100 },
    line: outline ? { color: outline, width: 0.8 } : { transparency: 100 } });
}

function circle(slide, x, y, diameter, color, filled = false) {
  slide.addShape('ellipse', { x: x - diameter / 2, y: y - diameter / 2, w: diameter, h: diameter,
    fill: filled ? { color } : { color, transparency: 100 },
    line: filled ? { transparency: 100 } : { color, width: 0.85 } });
}

function diagonal(slide, x1, y1, x2, y2, color, weight = 1.15) {
  slide.addShape('line', { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1),
    h: Math.abs(y2 - y1), flipV: (x2 - x1) * (y2 - y1) < 0,
    line: { color, width: weight, beginArrowType: 'none', endArrowType: 'none' } });
}

function blueprintCover(slide, title, colors) {
  const panel = { x: 8.77, y: 0.56, w: 3.9, h: 6.38 };
  box(slide, panel.x, panel.y, panel.w, panel.h, colors.surface, colors.rule);
  for (let x = panel.x + 0.32; x < panel.x + panel.w; x += 0.42) {
    box(slide, x, panel.y, 0.009, panel.h, colors.rule);
  }
  for (let y = panel.y + 0.32; y < panel.y + panel.h; y += 0.42) {
    box(slide, panel.x, y, panel.w, 0.009, colors.rule);
  }
  const x = 10.72;
  const y = 3.58;
  box(slide, x - 1.60, y, 3.2, 0.012, colors.accentSecondary);
  box(slide, x, y - 1.68, 0.012, 3.36, colors.accentSecondary);
  circle(slide, x, y, 2.71, colors.accent);
  circle(slide, x, y, 2.14, colors.accentSecondary);
  circle(slide, x, y, 0.84, colors.accent);
  circle(slide, x, y, 0.13, colors.accent, true);
  diagonal(slide, x + 0.34, y - 0.34, x + 1.25, y - 1.28, colors.accent);
  circle(slide, x + 1.25, y - 1.28, 0.14, colors.accent, true);
  box(slide, title.x, title.y - 0.29, 0.77, 0.07, colors.accent);
  box(slide, title.x, height - 0.57, 7.5, 0.012, colors.rule);
}

function terminalCover(slide, title, colors) {
  const edge = 8.66;
  const center = 10.98;
  box(slide, edge, 0, width - edge, height, colors.surface);
  box(slide, edge, 0, 0.014, height, colors.rule);

  // The abstract stack is isolated from the headline and editable in PowerPoint.
  box(slide, center, 1.20, 0.012, 5.10, colors.rule);
  box(slide, center, 1.20, 1.00, 0.012, colors.accentSecondary);
  circle(slide, center + 1.0, 1.20, 0.067, colors.accent, true);
  box(slide, center - 1.05, 6.30, 1.05, 0.012, colors.rule);
  circle(slide, center - 1.05, 6.30, 0.063, colors.accentSecondary, true);

  const stackWidth = 3.61;
  [3.50, 3.04, 2.58].forEach((y, index) => {
    const top = index === 2;
    slide.addShape('diamond', { x: center - stackWidth / 2, y, w: stackWidth, h: 1.98,
      fill: { color: top ? colors.tableHeader : colors.codeBackground },
      line: { color: top ? colors.accentSecondary : colors.rule, width: top ? 1.0 : 0.8 } });
  });
  slide.addShape('diamond', { x: center - 0.57, y: 3.26, w: 1.14, h: 0.61,
    fill: { color: colors.surface }, line: { color: colors.accent, width: 1.15 } });
  circle(slide, center, 3.565, 0.078, colors.accent, true);
  box(slide, title.x, title.y - 0.30, 0.82, 0.033, colors.accent);
  box(slide, title.x, height - 0.70, title.w, 0.012, colors.rule);
}

function labCover(slide, title, colors) {
  box(slide, 8.94, 0, width - 8.94, height, colors.tableHeader);
  box(slide, 8.84, 0, 0.10, height, colors.rule);
  box(slide, 9.37, 0.52, 3.45, 6.45, null, colors.accentSecondary);
  const links = [
    [9.78, 4.82, 10.58, 2.56], [10.58, 2.56, 11.77, 3.29], [11.77, 3.29, 12.46, 1.95],
    [11.77, 3.29, 12.25, 4.91], [10.58, 2.56, 11.23, 5.55], [11.23, 5.55, 12.25, 4.91],
  ];
  for (const link of links) diagonal(slide, ...link, colors.accentSecondary);
  const nodes = [[9.78, 4.82], [10.58, 2.56], [11.77, 3.29], [12.46, 1.95], [12.25, 4.91], [11.23, 5.55]];
  for (const [x, y] of nodes) circle(slide, x, y, 0.12, colors.tableHeaderText, true);
  circle(slide, 11.77, 3.29, 0.46, colors.tableHeaderText);
  box(slide, title.x, title.y - 0.31, 1.04, 0.065, colors.accent);
}

function lectureCover(slide, title, colors) {
  // An original set of signal paths stays to the right of the text column.
  const edge = 8.67;
  box(slide, edge, 0, width - edge, height, colors.surface);
  box(slide, edge, 0.6, 0.012, height - 1.2, colors.rule);
  const paths = [
    { y: 5.95, end: 4.25, parked: 12.57 },
    { y: 5.17, end: 3.47, parked: 12.91, selected: true },
    { y: 4.39, end: 2.69, parked: 12.57 },
    { y: 3.61, end: 1.91, parked: 12.22 },
  ];
  for (const { y, end, parked, selected } of paths) {
    const color = selected ? colors.accent : colors.rule;
    box(slide, 9.13, y, 0.9, 0.014, color);
    diagonal(slide, 10.03, y, 11.73, end, color, selected ? 1.65 : 0.9);
    box(slide, 11.73, end, parked - 11.73, 0.014, color);
    circle(slide, parked, end, selected ? 0.13 : 0.075, color, true);
  }
  circle(slide, 12.91, 3.47, 0.31, colors.accentSecondary);
  box(slide, title.x, title.y - 0.32, 0.72, 0.038, colors.accent);
  box(slide, title.x, height - 0.73, title.w, 0.011, colors.rule);
}

function pageNumber(slide, title, theme) {
  const { colors, spacing } = theme;
  if (spacing.marginBottom < 0.44) return;
  const edge = title.x + title.w;
  const footerY = height - spacing.marginBottom * 0.66;
  box(slide, title.x, footerY, title.w - 0.48, 0.010, colors.rule);
  slide.slideNumber = { x: edge - 0.34, y: footerY - 0.085, w: 0.34, h: 0.23,
    margin: 0, fontFace: theme.fonts.code, fontSize: 10.5, color: colors.muted, align: 'right' };
}

function editorialCover(slide, title, colors) {
  const x = 10.78;
  const y = 3.65;
  const panel = 8.22;
  box(slide, panel, 0, width - panel, height, colors.accent);
  circle(slide, x, y, 4.27, colors.accentSecondary);
  circle(slide, x, y, 3.28, 'DDE4FF');
  circle(slide, x, y, 2.11, '172777', true);
  circle(slide, x, y, 1.17, colors.background, true);
  box(slide, 8.81, y, 3.92, 0.013, 'DDE4FF');
  box(slide, x, 1.38, 0.013, 4.50, 'DDE4FF');
  circle(slide, 12.17, 2.78, 0.24, colors.background, true);
  circle(slide, 9.15, 4.50, 0.12, 'DDE4FF', true);
  box(slide, title.x, title.y - 0.27, 0.56, 0.039, colors.accent);
  box(slide, title.x, 6.46, 6.4, 0.012, colors.rule);
}

function referenceChrome(slide, page, theme) {
  const { colors } = theme;
  const { title } = page;
  if (page.role === 'cover' || page.role === 'divider') {
    const divider = page.role === 'divider';
    if (divider) {
      slide.addText(String(page.chapter).padStart(2, '0'), { x: 48 / 72, y: 121.5 / 72,
        w: 4.3, h: 2.5, fontFace: 'Helvetica Neue', fontSize: 168, margin: 0,
        color: '143B3D', bold: true, wrap: false });
    }
    const y = (divider ? 306.7 : 201) / 72;
    const h = (divider ? 77.3 : 83.2) / 72 + (title.lines.length - 1) * title.lineHeight;
    slide.addShape('rect', { x: title.x, y, w: title.w, h,
      fill: { color: colors.accent, transparency: 98 }, line: { color: colors.accent, transparency: 75, width: 0.8 } });
  }
  slide.slideNumber = { x: 909 / 72, y: 509.4 / 72, w: 23 / 72, h: 0.23,
    margin: 0, fontFace: theme.fonts.code, fontSize: 10.5, color: colors.muted, align: 'right' };
}

const covers = { blueprint: blueprintCover, terminal: terminalCover, lab: labCover, lecture: lectureCover,
  editorial: editorialCover };

function drawChrome(slide, page, theme) {
  const { colors, design, spacing } = theme;
  const { title } = page;
  const layout = design.layout;
  if (layout === 'starfield') {
    referenceChrome(slide, page, theme);
    return;
  }
  slide.background = { color: colors.background };
  if (page.role === 'cover') {
    covers[layout](slide, title, colors);
    return;
  }

  const headerEnd = title.y + title.h + spacing.titleGap * 0.5;
  if (layout === 'blueprint') {
    box(slide, 0, 0, width, headerEnd, colors.surface);
    box(slide, 0, headerEnd - 0.012, width, 0.012, colors.rule);
    box(slide, title.x, headerEnd - 0.037, 0.80, 0.037, colors.accent);
    box(slide, title.x, height - spacing.marginBottom * 0.55, title.w, 0.010, colors.rule);
  } else if (layout === 'terminal') {
    box(slide, title.x, title.y * 0.5, 0.40, 0.026, colors.accent);
    box(slide, title.x, headerEnd, title.w, 0.010, colors.rule);
    pageNumber(slide, title, theme);
  } else if (layout === 'lab') {
    box(slide, 0, 0, 0.10, height, colors.accent);
    box(slide, 0.10, 0, 0.16, height, colors.surface);
    box(slide, title.x, headerEnd, title.w, 0.013, colors.rule);
  } else if (layout === 'lecture') {
    box(slide, title.x, title.y * 0.50, 0.42, 0.024, colors.accent);
    if (page.chapter && title.y > 0.47) {
      slide.addText(String(page.chapter).padStart(2, '0'), { x: title.x + 0.53, y: title.y * 0.5 - 0.084,
        w: 0.58, h: 0.20, fontFace: theme.fonts.code, fontSize: 10.5, color: colors.accent, margin: 0 });
    }
    box(slide, title.x, headerEnd, title.w, 0.011, colors.rule);
    pageNumber(slide, title, theme);
  } else if (layout === 'editorial') {
    pageNumber(slide, title, theme);
  } else {
    box(slide, title.x, title.y * 0.5, 0.48, Math.min(0.04, title.y * 0.25), colors.accent);
  }
}

function drawTextPanel(slide, element, theme) {
  const { colors, design } = theme;
  const { kind, x, y, w, h } = element;
  if (element.role === 'caption') {
    if (h > 0.08) box(slide, x - 0.16, y + 0.04, 0.026, h - 0.08, colors.accentSecondary);
    return;
  }
  const isCode = kind === 'code';
  box(slide, x, y, w, h, isCode ? colors.codeBackground : colors.warningBackground,
    isCode && design.layout !== 'minimal' ? colors.rule : undefined);
  if (isCode && design.layout !== 'minimal') box(slide, x, y, 0.047, h, colors.accent);
}

function drawLecturePanel(slide, element, theme) {
  const { colors, design } = theme;
  const { x, y, w, h, variant } = element;
  if (design.layout === 'editorial') {
    box(slide, x, y, w, 0.012, colors.rule);
    return;
  }
  if (design.layout === 'starfield' && variant === 'column') {
    slide.addShape('rect', { x, y, w, h, fill: { color: 'FFFFFF', transparency: 98 },
      line: { color: colors.rule, transparency: 20, width: 0.65 } });
    return;
  }
  if (variant === 'column') {
    box(slide, x, y, w, h, colors.surface);
    box(slide, x, y, w, 0.025, colors.accentSecondary);
  } else {
    box(slide, x, y, w, 0.011, colors.rule);
    if (variant === 'row') box(slide, x, y, 0.37, 0.022, colors.accentSecondary);
  }
}

module.exports = { drawChrome, drawTextPanel, drawLecturePanel };
