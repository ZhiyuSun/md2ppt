const { load } = require('../dependencies.cjs');

function starfield() {
  const { createCanvas } = load('@napi-rs/canvas');
  const width = 1280;
  const height = 720;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const base = ctx.createLinearGradient(0, 0, width, height);
  base.addColorStop(0, '#10142C');
  base.addColorStop(0.55, '#080C1B');
  base.addColorStop(1, '#0A171F');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(1030, 600, 14, 1030, 600, 650);
  glow.addColorStop(0, 'rgba(32, 98, 105, 0.23)');
  glow.addColorStop(1, 'rgba(16, 46, 56, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  let seed = 49271;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  ctx.fillStyle = '#AFD8E8';
  for (let i = 0; i < 245; i += 1) {
    const x = random() * width;
    const y = random() * height;
    const r = 0.38 + random() * 1.16;
    ctx.globalAlpha = 0.08 + Math.pow(random(), 3) * 0.28;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return `image/png;base64,${canvas.toBuffer('image/png').toString('base64')}`;
}

module.exports = { starfield };
