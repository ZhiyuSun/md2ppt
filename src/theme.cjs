const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const defaults = require('../themes/default.json');

const slideSize = Object.freeze({ width: 13 + 1 / 3, height: 7.5 });
const themesDirectory = resolve(__dirname, '..', 'themes');
const legacyStarfield = 'pdf-match';
const styles = new Set(['blueprint', 'terminal', 'lab', 'lecture', 'editorial', 'starfield']);
const styledDefaults = {
  ...defaults,
  spacing: { ...defaults.spacing, marginX: 0.92, marginTop: 0.67, marginBottom: 0.52,
    titleGap: 0.46, blockGap: 0.24, lineHeight: 1.28, codePadding: 0.24, tableCellPadding: 0.12 },
};

async function loadTheme(path) {
  const legacyPath = path && resolve(path) === resolve(themesDirectory, `${legacyStarfield}.json`);
  const name = path === legacyStarfield || legacyPath ? 'starfield' : path;
  const themePath = styles.has(name) ? resolve(themesDirectory, `${name}.json`) : name;
  const overrides = themePath && themePath !== 'default' ? JSON.parse(await readFile(themePath, 'utf8')) : {};
  if (overrides?.design?.layout === legacyStarfield) overrides.design.layout = 'starfield';
  const base = styles.has(overrides?.design?.layout) ? styledDefaults : defaults;
  const theme = mergeTheme(base, overrides, '', overrides?.design?.layout === 'starfield');
  if (theme.design.layout !== 'minimal' && !styles.has(theme.design.layout)) {
    throw new Error(`未知的主题版式 ${theme.design.layout}。可选 minimal、${[...styles].join('、')}。`);
  }

  const { sizes, spacing } = theme;
  const width = slideSize.width - 2 * spacing.marginX;
  const height = slideSize.height - spacing.marginTop - spacing.marginBottom
    - spacing.titleGap - 2 * sizes.title * spacing.lineHeight / 72;
  const requiredHeight = Math.max(
    Math.max(sizes.title, sizes.heading, sizes.body) * spacing.lineHeight / 72,
    sizes.code * spacing.lineHeight / 72 + 2 * spacing.codePadding,
    2 * (sizes.table * spacing.lineHeight / 72 + 2 * spacing.tableCellPadding),
  ) + 0.05;

  if (width < 3 || width * 2 / 3 <= 2 * Math.max(spacing.codePadding, spacing.tableCellPadding) + 0.5
    || height < requiredHeight || spacing.lineHeight < 1.1) {
    throw new Error('主题的字号、边距或行距过大，页面没有足够空间容纳正文。');
  }
  theme.colors.link = overrides?.colors?.link ?? theme.colors.accent;
  return theme;
}

function mergeTheme(base, patch, prefix, preserveFontSizes) {
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new Error(`主题中的 ${prefix || '根节点'} 必须是 JSON 对象。`);
  }
  const merged = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    const field = prefix ? `${prefix}.${key}` : key;
    if (!Object.hasOwn(base, key)) throw new Error(`未知的主题字段 ${field}。`);
    if (typeof base[key] === 'object') {
      merged[key] = mergeTheme(base[key], value, field, preserveFontSizes);
      continue;
    }
    const valid = typeof base[key] === typeof value && (typeof value === 'number'
      ? Number.isFinite(value) && value > 0
      : value.trim() && (prefix !== 'colors' || /^[\da-f]{6}$/i.test(value))
        && (prefix !== 'fonts' || !/["<>&\u0000-\u001f]/.test(value)));
    if (!valid) throw new Error(`主题字段 ${field} 的值无效。`);
    const isFontSize = prefix === 'sizes' || field === 'design.coverTitleSize';
    merged[key] = isFontSize && !preserveFontSizes ? Math.max(0.5, Math.round(value * 2) / 2) : value;
  }
  return merged;
}

module.exports = { loadTheme, slideSize };
