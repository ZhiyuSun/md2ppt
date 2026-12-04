const { load } = require('../dependencies.cjs');

async function normalizeSlideShapeIds(bytes, linkColor) {
  const zip = await load('jszip').loadAsync(bytes);
  const slideFiles = Object.keys(zip.files).filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name));

  const changes = await Promise.all(slideFiles.map(async (name) => {
    const xml = await zip.file(name).async('string');
    const ids = /<p:cNvPr id="(\d+)"/g;
    const used = new Set();
    const reserved = [...xml.matchAll(ids)].map((match) => Number(match[1]));
    let next = Math.max(0, ...reserved) + 1;
    // PptxGenJS allocates some table and slide-number IDs independently of other shapes.
    const fixed = xml.replace(ids, (tag, id) => {
      const value = Number(id);
      if (used.has(value)) return `<p:cNvPr id="${next++}"`;
      used.add(value);
      return tag;
    });
    if (fixed === xml) return false;
    zip.file(name, fixed);
    return true;
  }));
  let changed = changes.some(Boolean);
  if (linkColor) {
    for (const name of Object.keys(zip.files).filter((name) => /^ppt\/theme\/theme\d+\.xml$/.test(name))) {
      const xml = await zip.file(name).async('string');
      const fixed = xml.replace(/<a:(hlink|folHlink)>.*?<\/a:\1>/gs,
        (_, type) => `<a:${type}><a:srgbClr val="${linkColor}"/></a:${type}>`);
      if (fixed === xml) continue;
      zip.file(name, fixed);
      changed = true;
    }
  }
  return changed ? zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }) : bytes;
}

module.exports = { normalizeSlideShapeIds };
