const TAU = Math.PI * 2;
const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
const ease = n => n < .5 ? 2 * n * n : 1 - Math.pow(-2 * n + 2, 2) / 2;
const art = new Map();

function loadArt(name) {
  if (!art.has(name)) {
    const image = new Image();
    image.onload = () => window.dispatchEvent(new Event('eml-art-ready'));
    image.src = `./assets/${name}.jpg`;
    art.set(name, image);
  }
  return art.get(name);
}
export function ensureTemplateArt(template) {
  const image = loadArt(template.art);
  if (image.complete) return image.naturalWidth ? Promise.resolve(image) : Promise.reject(new Error(`Artwork could not be loaded: ${template.art}`));
  return new Promise((resolve, reject) => {
    image.addEventListener('load', () => resolve(image), { once: true });
    image.addEventListener('error', () => reject(new Error(`Artwork could not be loaded: ${template.art}`)), { once: true });
  });
}
function cover(ctx, image, w, h) {
  if (!image?.complete || !image.naturalWidth) return false;
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const sw = w / scale, sh = h / scale;
  ctx.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, 0, 0, w, h);
  return true;
}
function background(ctx, name, fallback, w, h, shade = .18) {
  if (!cover(ctx, loadArt(name), w, h)) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, fallback[0]); g.addColorStop(1, fallback[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  const veil = ctx.createLinearGradient(0, 0, 0, h);
  veil.addColorStop(0, `rgba(14,12,24,${shade * .8})`);
  veil.addColorStop(.48, `rgba(14,12,24,${shade})`);
  veil.addColorStop(1, `rgba(14,12,24,${shade * 1.35})`);
  ctx.fillStyle = veil; ctx.fillRect(0, 0, w, h);
}
function wrapText(ctx, text, maxWidth, maxLines = 5) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = []; let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) { lines.push(line); line = word; }
    else line = next;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,;:]?$/, '')}…`; }
  return lines;
}
function fitLine(ctx, text, family, maxWidth, start, min = 28, weight = 600) {
  let size = start;
  do { ctx.font = `${weight} ${size}px ${family}`; size -= 2; }
  while (ctx.measureText(text).width > maxWidth && size > min);
  ctx.font = `${weight} ${Math.max(min, size + 2)}px ${family}`;
}
function label(ctx, text, x, y, w, color = '#fff3dd', size = 17) {
  ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = color; ctx.font = `800 ${size}px "DM Sans", sans-serif`; ctx.letterSpacing = '3px';
  fitLine(ctx, text.toUpperCase(), '"DM Sans", sans-serif', w * .84, size, 12, 800); ctx.fillText(text.toUpperCase(), x, y); ctx.restore();
}
function headline(ctx, text, x, y, w, color = '#fff8e9', size = 82, min = 38) {
  ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = color; fitLine(ctx, text, '"Playfair Display", Georgia, serif', w * .87, size, min, 600); ctx.fillText(text, x, y); ctx.restore();
}
function paragraph(ctx, text, x, y, w, color = '#fff7e9', size = 27, maxLines = 4) {
  ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = color; ctx.font = `500 ${size}px "DM Sans", sans-serif`;
  let lines = wrapText(ctx, text, w * .74, maxLines);
  while (lines.some(line => ctx.measureText(line).width > w * .78) && size > 17) { size -= 2; ctx.font = `500 ${size}px "DM Sans", sans-serif`; lines = wrapText(ctx, text, w * .74, maxLines); }
  const gap = size * 1.42; lines.forEach((line, i) => ctx.fillText(line, x, y + i * gap)); ctx.restore();
}
function frame(ctx, w, h, color = 'rgba(255,244,219,.62)', inset = 30, radius = 22) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, radius);
  else ctx.rect(inset, inset, w - inset * 2, h - inset * 2);
  ctx.stroke(); ctx.restore();
}
function signature(ctx, w, h, light = true) {
  ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = light ? 'rgba(255,248,231,.76)' : 'rgba(45,32,39,.7)';
  ctx.font = '600 15px "DM Sans", sans-serif'; ctx.fillText('Made with care · EML Tech Studio', w / 2, h - 27); ctx.restore();
}

function addressPair(ctx, values, w, h, y, light = true, formal = false) {
  const enteredRecipient = values.recipient || 'Friend';
  const recipient = /^you$/i.test(enteredRecipient) ? 'you' : enteredRecipient;
  const sender = values.name || 'Your Name';
  const lines = [formal || recipient === 'you' ? `For ${recipient}` : `Dear ${recipient},`, formal ? `With appreciation, ${sender}` : `With love, ${sender}`];
  ctx.save(); ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(0,0,0,.46)'; ctx.shadowBlur = 5;
  const size = Math.min(40, Math.max(28, w * .04));
  lines.forEach((text, index) => {
    ctx.fillStyle = light ? (index ? '#f3d596' : '#fff9ec') : (index ? '#285345' : '#61473f');
    const lineSize = index ? size * .88 : size;
    fitLine(ctx, text, '"DM Sans", sans-serif', w * .94, lineSize, 22, 800);
    ctx.fillText(text, w / 2, y + index * Math.max(42, h * .035));
  });
  ctx.restore();
}
function drawLogo(ctx, values, x, y, maxSize = 74) {
  const image = values.logoImage; if (!image?.complete || !image.naturalWidth) return;
  const fittedSize = Math.min(120, maxSize * 1.8);
  const scale = Math.min(fittedSize / image.naturalWidth, fittedSize / image.naturalHeight);
  const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
  ctx.save();
  const pad = Math.max(8, fittedSize * .12);
  ctx.shadowColor = 'rgba(16,20,24,.2)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 3;
  ctx.fillStyle = 'rgba(255,252,244,.96)';
  if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x - w / 2 - pad, y - h / 2 - pad, w + pad * 2, h + pad * 2, 10); ctx.fill(); }
  else ctx.fillRect(x - w / 2 - pad, y - h / 2 - pad, w + pad * 2, h + pad * 2);
  ctx.shadowColor = 'transparent'; ctx.globalAlpha = 1; ctx.drawImage(image, x - w / 2, y - h / 2, w, h); ctx.restore();
}
function drawPine(ctx, x, y, scale = 1, color = '#173f33') {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, -170); ctx.lineTo(-56, -30); ctx.lineTo(-22, -30); ctx.lineTo(-82, 47); ctx.lineTo(-30, 47); ctx.lineTo(-104, 125); ctx.lineTo(104, 125); ctx.lineTo(30, 47); ctx.lineTo(82, 47); ctx.lineTo(22, -30); ctx.lineTo(56, -30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a9794b'; ctx.fillRect(-11, 112, 22, 38); ctx.restore();
}
function flecks(ctx, w, h, color = '#fff7e7', count = 40, t = 0) {
  ctx.save(); ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const x = (Math.sin(i * 89.1 + 3) * .5 + .5) * w;
    const y = ((Math.cos(i * 53.7 + 8) * .5 + .5) * h + t * (5 + i % 9)) % h;
    const r = i % 7 === 0 ? 2.8 : 1.25;
    ctx.globalAlpha = .22 + (i % 4) * .1; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function confetti(ctx, w, h, t = 0) {
  const colors = ['#f5ca7b', '#d96b61', '#d3e5bd', '#fff2d5', '#8ed6cb'];
  ctx.save();
  for (let i = 0; i < 27; i++) {
    const x = (i * 103 + Math.sin(i * 4) * 24) % w;
    const y = (i * 137 + t * (28 + i % 4 * 8)) % h;
    ctx.translate(x, y); ctx.rotate(t * .5 + i); ctx.fillStyle = colors[i % colors.length]; ctx.globalAlpha = .8; ctx.fillRect(-4, -11, 8, 22); ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  ctx.restore();
}
function fireworks(ctx, w, h, t = 0) {
  const colors = ['#f5cf82', '#ffefcf', '#99e1d1', '#e98583'];
  const bursts = [{x:.22,y:.2,offset:0},{x:.77,y:.24,offset:1.55},{x:.49,y:.15,offset:3.05}];
  ctx.save();
  bursts.forEach((burst, burstIndex) => {
    const phase = ((t + burst.offset) % 4.5) / 4.5;
    if (phase > .72) return;
    const progress = phase / .72, radius = w * (.018 + progress * .15), alpha = 1 - progress;
    for (let ray = 0; ray < 18; ray++) {
      const angle = (Math.PI * 2 * ray) / 18 + burstIndex * .13;
      const distance = radius * (.65 + (ray % 3) * .17);
      ctx.globalAlpha = alpha; ctx.fillStyle = colors[(ray + burstIndex) % colors.length]; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(w * burst.x + Math.cos(angle) * distance, h * burst.y + Math.sin(angle) * distance, Math.max(1.7, 4 - progress * 2), 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.restore();
}

function renderAurora(ctx, t, v, w, h) {
  const rise = ease(clamp(t / 1.2)); background(ctx, 'art-winter-forest', ['#153b36', '#151b2e'], w, h, .27); flecks(ctx, w, h, '#fff5dc', 42, t * 12);
  label(ctx, 'A SEASON OF', w / 2, h * .31 - (1 - rise) * 12, w, '#d8e9cf'); headline(ctx, 'Thanks', w / 2, h * .43, w, '#fff4dc', 98);
  paragraph(ctx, v.message, w / 2, h * .56, w, '#fff8eb', 26, 4); drawLogo(ctx, v, w / 2, h * .73, 76);
  addressPair(ctx, v, w, h, h * .84); signature(ctx, w, h);
}
function renderHearth(ctx, t, v, w, h) {
  background(ctx, 'art-hearth', ['#642a3a', '#2c1c27'], w, h, .16); flecks(ctx, w, h, '#ffe9bd', 23, t * 4);
  label(ctx, 'HOME FOR CHRISTMAS', w / 2, h * .28, w, '#f7e2ba'); addressPair(ctx, v, w, h, h * .47);
  paragraph(ctx, v.message, w / 2, h * .65, w, '#fff7e9', 25, 4); drawLogo(ctx, v, w / 2, h * .82, 62); signature(ctx, w, h);
}
function renderConfetti(ctx, t, v, w, h) {
  background(ctx, 'art-hearth', ['#7d293e', '#163e38'], w, h, .24); confetti(ctx, w, h, t); frame(ctx, w, h, 'rgba(255,245,222,.56)', 35, 30);
  label(ctx, 'A LITTLE MORE JOY', w / 2, h * .32, w, '#fff0ce'); headline(ctx, 'Merry', w / 2, h * .44, w, '#fff9e9', 91); headline(ctx, 'Moment', w / 2, h * .53, w, '#f8d58d', 76);
  paragraph(ctx, v.message, w / 2, h * .67, w, '#fff9eb', 24, 3); addressPair(ctx, v, w, h, h * .79); drawLogo(ctx, v, w / 2, h * .90, 54); signature(ctx, w, h);
}
function renderCandlelight(ctx, t, v, w, h) {
  background(ctx, 'art-hearth', ['#143c36', '#122c32'], w, h, .37);
  const flicker = .2 + Math.sin(t * 6.8) * .035 + Math.sin(t * 11.3) * .018;
  const glow = ctx.createRadialGradient(w * .5, h * .41, 8, w * .5, h * .41, w * .53); glow.addColorStop(0, `rgba(244,188,110,${flicker})`); glow.addColorStop(1, 'rgba(244,188,110,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h); flecks(ctx, w, h, '#ffe9bd', 28, t * 5);
  label(ctx, 'A QUIETER KIND OF MAGIC', w / 2, h * .34, w, '#f4d9a5', 15); headline(ctx, 'Peace', w / 2, h * .47, w, '#fff2d1', 98); label(ctx, 'FOR THE SEASON AHEAD', w / 2, h * .53, w, '#f5cf8d', 13);
  paragraph(ctx, v.message, w / 2, h * .66, w, '#fff8e9', 25, 4); addressPair(ctx, v, w, h, h * .80); drawLogo(ctx, v, w / 2, h * .91, 52); signature(ctx, w, h);
}
function renderFireworks(ctx, t, v, w, h) {
  background(ctx, 'art-new-year', ['#111f49', '#35213b'], w, h, .1); flecks(ctx, w, h, '#ffe8b1', 44, t * 2); fireworks(ctx, w, h, t);
  label(ctx, 'HERE’S TO A', w / 2, h * .31, w, '#e8efe2'); headline(ctx, 'Bright', w / 2, h * .43, w, '#f7d58c', 100); headline(ctx, 'New Year', w / 2, h * .51, w, '#fff6e7', 76);
  paragraph(ctx, v.message, w / 2, h * .65, w, '#fff5e3', 25, 4); addressPair(ctx, v, w, h, h * .80); drawLogo(ctx, v, w / 2, h * .91, 52); signature(ctx, w, h);
}
function renderPaperStar(ctx, t, v, w, h) {
  background(ctx, 'art-golden-paper', ['#f5eddd', '#e9ddc9'], w, h, 0);
  ctx.fillStyle = 'rgba(255,250,239,.62)'; ctx.fillRect(w * .1, h * .13, w * .8, h * .73); frame(ctx, w, h, 'rgba(111,57,47,.58)', 28, 22);
  label(ctx, 'A NOTE FOR YOU', w / 2, h * .31, w, '#77513d', 15); headline(ctx, 'With love', w / 2, h * .43, w, '#872b42', 82, 36);
  paragraph(ctx, v.message, w / 2, h * .59, w, '#433b36', 25, 4); addressPair(ctx, v, w, h, h * .77, false); drawLogo(ctx, v, w / 2, h * .89, 52); signature(ctx, w, h, false);
}
function renderEvergreen(ctx, t, v, w, h) {
  background(ctx, 'art-winter-forest', ['#173f34', '#24372d'], w, h, .24); frame(ctx, w, h, 'rgba(245,213,155,.72)', 30, 24);
  drawPine(ctx, w * .19, h * .38, .38, '#10372f'); drawPine(ctx, w * .81, h * .39, .42, '#10372f');
  label(ctx, 'SEASON’S GREETINGS', w / 2, h * .3, w, '#f1d99e', 15); headline(ctx, 'Joy', w / 2, h * .49, w, '#fff5dd', 105);
  paragraph(ctx, v.message, w / 2, h * .63, w, '#fff8e9', 25, 4); addressPair(ctx, v, w, h, h * .77); drawLogo(ctx, v, w / 2, h * .89, 52); signature(ctx, w, h);
}
function renderNewYearCard(ctx, t, v, w, h) {
  background(ctx, 'art-new-year', ['#112044', '#6a2b49'], w, h, .08); frame(ctx, w, h, 'rgba(244,206,126,.8)', 32, 8);
  label(ctx, 'A FRESH CHAPTER', w / 2, h * .3, w, '#9ce1d0', 15); headline(ctx, '2027', w / 2, h * .47, w, '#f6d58f', 112);
  paragraph(ctx, v.message, w / 2, h * .61, w, '#fff7e6', 27, 4); addressPair(ctx, v, w, h, h * .76); drawLogo(ctx, v, w / 2, h * .89, 52); signature(ctx, w, h);
}
function renderBusinessCard(ctx, t, v, w, h) {
  background(ctx, 'art-golden-paper', ['#f1e6d5', '#ded3c0'], w, h, 0); ctx.fillStyle = '#802941'; ctx.fillRect(0, 0, w, h * .19);
  label(ctx, 'WITH GRATITUDE', w / 2, h * .13, w, '#fff1dd', 14); headline(ctx, 'Thank you', w / 2, h * .39, w, '#7d293f', 75, 34); headline(ctx, 'for the trust', w / 2, h * .48, w, '#7d293f', 58, 30);
  paragraph(ctx, v.message, w / 2, h * .62, w, '#443a38', 24, 4); addressPair(ctx, v, w, h, h * .77, false, true); drawLogo(ctx, v, w / 2, h * .89, 52); signature(ctx, w, h, false);
}
function renderCelebrate(ctx, t, v, w, h) {
  background(ctx, 'art-hearth', ['#85283e', '#12473d'], w, h, .24); confetti(ctx, w, h, t * .7);
  const pulse = 1 + Math.sin(t * 2) * .012; ctx.save(); ctx.translate(w / 2, h * .43); ctx.scale(pulse, pulse); ctx.textAlign = 'center'; ctx.fillStyle = '#fff7e6'; fitLine(ctx, 'Let it glow', '"Playfair Display", Georgia, serif', w * .84, 75, 34, 600); ctx.fillText('Let it glow', 0, 0); ctx.restore();
  label(ctx, 'THE GOOD TIMES ARE HERE', w / 2, h * .32, w, '#f7d592', 14); paragraph(ctx, v.message, w / 2, h * .58, w, '#fff8e8', 24, 4);
  addressPair(ctx, v, w, h, h * .77); drawLogo(ctx, v, w / 2, h * .89, 52); signature(ctx, w, h);
}
function renderPoster(ctx, t, v, w, h) {
  background(ctx, 'art-winter-forest', ['#152a38', '#204d54'], w, h, .2); frame(ctx, w, h, 'rgba(236,226,196,.62)', 37, 2);
  label(ctx, 'A PERSONAL GREETING', w / 2, h * .31, w, '#d4e8cf', 15); headline(ctx, 'Warm wishes', w / 2, h * .45, w, '#fff2d6', 82, 38);
  paragraph(ctx, v.message, w / 2, h * .59, w, '#fff9ec', 27, 4); addressPair(ctx, v, w, h, h * .76); label(ctx, 'WISHING YOU BRIGHT DAYS', w / 2, h * .85, w, '#e5c889', 12); drawLogo(ctx, v, w / 2, h * .91, 48); signature(ctx, w, h);
}
function renderNewYearPoster(ctx, t, v, w, h) {
  background(ctx, 'art-new-year', ['#102044', '#3d1d3c'], w, h, .12); flecks(ctx, w, h, '#ffebb7', 45, t * 3);
  label(ctx, 'CLOSE THE CHAPTER', w / 2, h * .29, w, '#91dfd0', 14); headline(ctx, 'Begin again.', w / 2, h * .45, w, '#f4d187', 77, 33);
  paragraph(ctx, v.message, w / 2, h * .61, w, '#fff6e2', 26, 4); addressPair(ctx, v, w, h, h * .76); drawLogo(ctx, v, w / 2, h * .90, 50); signature(ctx, w, h);
}

function drawSnowflake(ctx, x, y, radius, color = '#fff6e7', alpha = .7) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = Math.max(1, radius * .035); ctx.lineCap = 'round';
  for (let arm = 0; arm < 6; arm++) {
    ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, -radius); ctx.lineTo(0, radius); ctx.moveTo(0, -radius * .56); ctx.lineTo(-radius * .2, -radius * .34); ctx.moveTo(0, -radius * .56); ctx.lineTo(radius * .2, -radius * .34); ctx.stroke();
  }
  ctx.restore();
}
function drawWreath(ctx, x, y, radius, t = 0) {
  const greens = ['#163f32', '#235641', '#31694d', '#477656'];
  ctx.save();
  for (let i = 0; i < 44; i++) {
    const angle = (i / 44) * TAU, sway = Math.sin(t * 1.3 + i) * .012;
    const r = radius * (1 + sway), px = x + Math.cos(angle) * r, py = y + Math.sin(angle) * r;
    ctx.save(); ctx.translate(px, py); ctx.rotate(angle + Math.PI / 2); ctx.fillStyle = greens[i % greens.length];
    ctx.beginPath(); ctx.ellipse(0, 0, radius * .11, radius * .25, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + .18; ctx.fillStyle = i % 2 ? '#c5504f' : '#e5bd70'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * radius, y + Math.sin(a) * radius, radius * .075, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function drawBranch(ctx, x, y, length, angle, color = '#376348') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, length * .018); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(length * .45, -length * .08, length, 0); ctx.stroke();
  for (let i = 1; i <= 7; i++) {
    const p = i / 8, lx = p * length, ly = -Math.sin(p * Math.PI) * length * .08;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(side * (.45 + p * .5)); ctx.fillStyle = i % 3 === 0 ? '#78905f' : color;
      ctx.beginPath(); ctx.ellipse(0, -length * .075, length * .11, length * .035, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
    if (i % 2 === 0) { ctx.fillStyle = '#bd5150'; ctx.beginPath(); ctx.arc(lx, ly, length * .025, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}
function paper(ctx, w, h, a = '#f8f0df', b = '#eadcc5') {
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
function renderWinterWindow(ctx, t, v, w, h) {
  background(ctx, 'art-hearth', ['#542638', '#182d32'], w, h, .36); flecks(ctx, w, h, '#fff3d8', 28, t * 14);
  const x = w * .2, y = h * .16, ww = w * .6, hh = h * .29;
  ctx.save(); ctx.fillStyle = 'rgba(17,32,39,.56)'; ctx.fillRect(x, y, ww, hh); ctx.strokeStyle = '#d5ad73'; ctx.lineWidth = 8; ctx.strokeRect(x, y, ww, hh);
  ctx.beginPath(); ctx.moveTo(w / 2, y); ctx.lineTo(w / 2, y + hh); ctx.moveTo(x, y + hh * .55); ctx.lineTo(x + ww, y + hh * .55); ctx.stroke(); ctx.restore();
  drawSnowflake(ctx, w * .33, h * .25, 26, '#e6f3e9', .85); drawSnowflake(ctx, w * .7, h * .33, 19, '#e6f3e9', .75);
  label(ctx, 'A LITTLE LIGHT IN THE WINDOW', w / 2, h * .53, w, '#f1d9a8', 14); headline(ctx, 'Come home to joy', w / 2, h * .62, w, '#fff5e4', 70, 34);
  paragraph(ctx, v.message, w / 2, h * .72, w, '#fff7e8', 23, 3); drawLogo(ctx, v, w / 2, h * .84, 48); addressPair(ctx, v, w, h, h * .9); signature(ctx, w, h);
}
function renderRibbon(ctx, t, v, w, h) {
  background(ctx, 'art-golden-paper', ['#f7eddd', '#79283b'], w, h, .08); frame(ctx, w, h, 'rgba(255,248,229,.7)', 28, 12);
  ctx.save(); ctx.strokeStyle = '#9d3345'; ctx.lineWidth = w * .11; ctx.lineCap = 'round'; ctx.globalAlpha = .82;
  ctx.beginPath(); ctx.moveTo(w * .13, h * .19); ctx.bezierCurveTo(w * .9, h * .25, w * .12, h * .39, w * .86, h * .49); ctx.stroke();
  ctx.lineWidth = w * .025; ctx.strokeStyle = '#e9c67f'; ctx.beginPath(); ctx.moveTo(w * .13, h * .19); ctx.bezierCurveTo(w * .9, h * .25, w * .12, h * .39, w * .86, h * .49); ctx.stroke(); ctx.restore();
  const orbX = w * (.72 + Math.sin(t * .7) * .018); ctx.fillStyle = '#ddbb75'; ctx.beginPath(); ctx.arc(orbX, h * .25, 27, 0, TAU); ctx.fill(); ctx.fillStyle = '#963143'; ctx.beginPath(); ctx.arc(w * .31, h * .41, 19, 0, TAU); ctx.fill();
  label(ctx, 'WRAPPED IN GOOD WISHES', w / 2, h * .56, w, '#71384a', 14); headline(ctx, 'A gift of joy', w / 2, h * .65, w, '#79283b', 76, 35);
  paragraph(ctx, v.message, w / 2, h * .74, w, '#43373b', 22, 3); addressPair(ctx, v, w, h, h * .84, false); drawLogo(ctx, v, w / 2, h * .92, 46); signature(ctx, w, h, false);
}
function renderCountdown(ctx, t, v, w, h) {
  background(ctx, 'art-new-year', ['#112348', '#532b49'], w, h, .12); flecks(ctx, w, h, '#fff0c7', 34, t * 3); fireworks(ctx, w, h, t);
  ctx.save(); ctx.strokeStyle = 'rgba(231,204,143,.44)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(w / 2, h * .41, w * (.3 + Math.sin(t) * .01), h * .13, -.2, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.ellipse(w / 2, h * .41, w * .38, h * .16, .2, 0, TAU); ctx.stroke(); ctx.restore();
  label(ctx, 'COUNT EVERY GOOD THING', w / 2, h * .31, w, '#a8e1d4', 14); headline(ctx, 'Hello, 2027', w / 2, h * .45, w, '#f5d389', 82, 34);
  paragraph(ctx, v.message, w / 2, h * .61, w, '#fff6e4', 24, 4); addressPair(ctx, v, w, h, h * .80); drawLogo(ctx, v, w / 2, h * .91, 50); signature(ctx, w, h);
}
function renderSnowglobeCard(ctx, t, v, w, h) {
  paper(ctx, w, h); frame(ctx, w, h, 'rgba(118,76,60,.45)', 30, 15);
  const cx = w / 2, cy = h * .29, r = w * .24; ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.strokeStyle = '#9a7057'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - r * .72, cy + r * .43); ctx.lineTo(cx - r * .1, cy - r * .35); ctx.lineTo(cx + r * .08, cy + r * .05); ctx.lineTo(cx + r * .34, cy - r * .18); ctx.lineTo(cx + r * .73, cy + r * .46); ctx.closePath(); ctx.fillStyle = '#43674f'; ctx.fill();
  ctx.fillStyle = '#8b3942'; ctx.fillRect(cx - r * .48, cy + r * .54, r * .96, r * .18); ctx.restore();
  drawSnowflake(ctx, cx - r * .55, cy - r * .44, 12, '#9d845e', .9); drawSnowflake(ctx, cx + r * .53, cy - r * .19, 14, '#9d845e', .9);
  label(ctx, 'KEEP THE WONDER', cx, h * .51, w, '#876143', 14); headline(ctx, 'A little magic', cx, h * .59, w, '#7b3044', 72, 34);
  paragraph(ctx, v.message, cx, h * .68, w, '#493d37', 23, 3); addressPair(ctx, v, w, h, h * .80, false); drawLogo(ctx, v, cx, h * .9, 50); signature(ctx, w, h, false);
}
function renderBotanicalCard(ctx, t, v, w, h) {
  paper(ctx, w, h, '#f5f0e5', '#e1e3d1'); frame(ctx, w, h, 'rgba(54,91,69,.5)', 34, 4);
  drawBranch(ctx, w * .1, h * .17, w * .72, -.53); drawBranch(ctx, w * .91, h * .34, w * .59, 2.72, '#587454');
  label(ctx, 'A THOUGHTFUL LITTLE NOTE', w / 2, h * .38, w, '#5b704e', 13); headline(ctx, 'Gather close', w / 2, h * .48, w, '#694a3d', 74, 36);
  paragraph(ctx, v.message, w / 2, h * .61, w, '#493f38', 23, 4); addressPair(ctx, v, w, h, h * .79, false); drawLogo(ctx, v, w / 2, h * .9, 50); signature(ctx, w, h, false);
}
function renderPostmarkCard(ctx, t, v, w, h) {
  background(ctx, 'art-golden-paper', ['#f4e8d3', '#e7d7bd'], w, h, 0); ctx.fillStyle = 'rgba(255,252,241,.7)'; ctx.fillRect(w * .08, h * .1, w * .84, h * .8);
  ctx.save(); ctx.strokeStyle = '#a5404a'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.strokeRect(w * .64, h * .16, w * .2, h * .17); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(w * .74, h * .245, w * .045, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#7e3440'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(w * .83, h * (.19 + i * .027)); ctx.lineTo(w * .91, h * (.19 + i * .027)); ctx.stroke(); } ctx.restore();
  label(ctx, 'SENT WITH CARE', w * .43, h * .31, w * .76, '#7c5747', 14); headline(ctx, 'A note for you', w / 2, h * .45, w, '#8b2d43', 73, 34);
  paragraph(ctx, v.message, w / 2, h * .59, w, '#443c35', 24, 4); addressPair(ctx, v, w, h, h * .78, false); drawLogo(ctx, v, w / 2, h * .9, 50); signature(ctx, w, h, false);
}
function renderWreathCard(ctx, t, v, w, h) {
  background(ctx, 'art-winter-forest', ['#143c32', '#1b332e'], w, h, .34); drawWreath(ctx, w / 2, h * .3, w * .2, t);
  label(ctx, 'A CIRCLE OF GOOD WISHES', w / 2, h * .49, w, '#e5ce96', 13); headline(ctx, 'Season’s greetings', w / 2, h * .58, w, '#fff4dc', 69, 32);
  paragraph(ctx, v.message, w / 2, h * .68, w, '#fff8e9', 22, 3); addressPair(ctx, v, w, h, h * .8); drawLogo(ctx, v, w / 2, h * .9, 48); signature(ctx, w, h);
}
function renderSunriseCard(ctx, t, v, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff0d9'); g.addColorStop(.6, '#f3c49e'); g.addColorStop(1, '#c86c66'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,244,214,.85)'; ctx.beginPath(); ctx.arc(w * .5, h * .25, w * .17, 0, TAU); ctx.fill();
  ctx.fillStyle = '#a75958'; ctx.beginPath(); ctx.moveTo(0, h * .42); ctx.quadraticCurveTo(w * .45, h * .34, w, h * .43); ctx.lineTo(w, h * .52); ctx.lineTo(0, h * .52); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(0, h * .53, w, h * .18); frame(ctx, w, h, 'rgba(255,250,231,.8)', 32, 4);
  label(ctx, 'THE YEAR OPENS', w / 2, h * .36, w, '#733f43', 14); headline(ctx, 'Begin in light', w / 2, h * .53, w, '#5d343e', 73, 34);
  paragraph(ctx, v.message, w / 2, h * .65, w, '#523c3d', 23, 3); addressPair(ctx, v, w, h, h * .8, false); drawLogo(ctx, v, w / 2, h * .9, 50); signature(ctx, w, h, false);
}
function renderMidnightToastCard(ctx, t, v, w, h) {
  paper(ctx, w, h, '#dbe4e0', '#b8ccc9'); ctx.fillStyle = '#142840'; if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(w * .08, h * .08, w * .84, h * .84, 26); ctx.fill(); } else ctx.fillRect(w * .08, h * .08, w * .84, h * .84);
  flecks(ctx, w, h, '#fff1cc', 22, t * 2); label(ctx, 'A MIDNIGHT TOAST', w / 2, h * .25, w, '#a9e0d1', 13); headline(ctx, '2027', w / 2, h * .41, w, '#f2cc80', 124, 50);
  headline(ctx, 'Cheers to you', w / 2, h * .54, w, '#fff6e4', 54, 28); paragraph(ctx, v.message, w / 2, h * .67, w, '#fff6e5', 22, 3);
  addressPair(ctx, v, w, h, h * .81); drawLogo(ctx, v, w / 2, h * .91, 48); signature(ctx, w, h);
}
function renderWinterLandscapePoster(ctx, t, v, w, h) {
  background(ctx, 'art-winter-forest', ['#1a3444', '#c5d4c7'], w, h, .23); flecks(ctx, w, h, '#fff7e4', 26, t * 2);
  ctx.fillStyle = 'rgba(21,57,58,.68)'; ctx.beginPath(); ctx.moveTo(0, h * .43); ctx.lineTo(w * .24, h * .23); ctx.lineTo(w * .44, h * .42); ctx.lineTo(w * .69, h * .2); ctx.lineTo(w, h * .44); ctx.lineTo(w, h * .58); ctx.lineTo(0, h * .58); ctx.fill();
  drawPine(ctx, w * .18, h * .5, .27, '#12372f'); drawPine(ctx, w * .82, h * .5, .26, '#12372f'); frame(ctx, w, h, 'rgba(255,245,222,.65)', 28, 3);
  label(ctx, 'A WISH THAT TRAVELS', w / 2, h * .59, w, '#f0d399', 13); headline(ctx, 'Warmth, wherever you are', w / 2, h * .67, w, '#fff4dc', 63, 28);
  paragraph(ctx, v.message, w / 2, h * .75, w, '#fff9ed', 21, 2); addressPair(ctx, v, w, h, h * .83); drawLogo(ctx, v, w / 2, h * .92, 40); signature(ctx, w, h);
}
function renderSkylinePoster(ctx, t, v, w, h) {
  background(ctx, 'art-new-year', ['#112247', '#372341'], w, h, .16); fireworks(ctx, w, h, t); flecks(ctx, w, h, '#ffe9b6', 25, t * 2);
  ctx.save(); ctx.fillStyle = '#17233a'; for (let i = 0; i < 11; i++) { const bw = w * (.055 + (i % 3) * .015), bx = i * w * .09, bh = h * (.12 + (i % 4) * .035); ctx.fillRect(bx, h * .55 - bh, bw, bh); ctx.fillStyle = 'rgba(245,209,139,.8)'; for (let row = 0; row < 3; row++) ctx.fillRect(bx + bw * .28, h * .55 - bh + row * 18 + 7, Math.max(2, bw * .16), 5); ctx.fillStyle = '#17233a'; } ctx.restore();
  label(ctx, 'A NEW PAGE. A NEW SKY.', w / 2, h * .59, w, '#9be0d0', 13); headline(ctx, 'Hello, 2027', w / 2, h * .67, w, '#f2d084', 82, 36);
  paragraph(ctx, v.message, w / 2, h * .76, w, '#fff7e6', 21, 2); addressPair(ctx, v, w, h, h * .84); drawLogo(ctx, v, w / 2, h * .92, 40); signature(ctx, w, h);
}
function renderWishListPoster(ctx, t, v, w, h) {
  paper(ctx, w, h, '#fbf2df', '#ead9bd'); ctx.fillStyle = '#8f3444'; ctx.fillRect(0, 0, w * .035, h); frame(ctx, w, h, 'rgba(114,79,59,.42)', 28, 0);
  label(ctx, 'THE BEST THINGS ARE SHARED', w / 2, h * .27, w, '#617459', 13); headline(ctx, 'More joy.', w / 2, h * .4, w, '#8a3045', 76, 35); headline(ctx, 'More peace.', w / 2, h * .49, w, '#315947', 65, 32); headline(ctx, 'More us.', w / 2, h * .57, w, '#8a3045', 76, 35);
  paragraph(ctx, v.message, w / 2, h * .68, w, '#453c36', 22, 3); addressPair(ctx, v, w, h, h * .81, false); drawLogo(ctx, v, w / 2, h * .91, 48); signature(ctx, w, h, false);
}

export const TEMPLATES = [
  {id:'aurora',name:'A Season of Thanks',category:'video',short:'A warm, polished thank-you.',description:'A considered year-end thank-you for clients, teams or the people who showed up.',tag:'For appreciation',season:'christmas',art:'art-winter-forest',duration:15,format:'Video · 9:16',sampleMessage:'For all the good things you made possible this year.',render:renderAurora},
  {id:'hearth',name:'Home for Christmas',category:'video',short:'A personal note for your people.',description:'A gentle Christmas greeting for the friends and family who make a place feel like home.',tag:'For loved ones',season:'christmas',art:'art-hearth',duration:15,format:'Video · 9:16',sampleMessage:'Wishing you warmth, rest, and beautiful moments together.',render:renderHearth},
  {id:'confetti',name:'Merry Little Moment',category:'video',short:'Bright, but never too much.',description:'A cheerful seasonal note that brings energy without turning into a wall of glitter.',tag:'For a little joy',season:'christmas',art:'art-hearth',duration:15,format:'Video · 9:16',sampleMessage:'Here is to a merry little moment and all the joy still to come.',render:renderConfetti},
  {id:'candlelight',name:'Peace for the Season',category:'video',short:'A quieter kind of Christmas.',description:'A calm, thoughtful wish for peace, rest and good company.',tag:'For a quiet wish',season:'christmas',art:'art-hearth',duration:15,format:'Video · 9:16',sampleMessage:'Wishing you peace in all the little things this season.',render:renderCandlelight},
  {id:'fireworks',name:'A Bright New Year',category:'video',short:'A little hope for what is next.',description:'A midnight-blue New Year greeting with room for your own bright thought.',tag:'For New Year',season:'new-year',art:'art-new-year',duration:15,format:'Video · 9:16',sampleMessage:'Here is to fresh starts, brave ideas, and a bright year ahead.',render:renderFireworks},
  {id:'winter-window-video',name:'A Light in the Window',category:'video',short:'A warm welcome, even from afar.',description:'A window lit against a winter night, with softly falling snow and room for a personal note.',tag:'For home',season:'christmas',art:'art-hearth',duration:15,format:'Video · 9:16',sampleMessage:'Wherever you are, may there be warmth waiting for you.',render:renderWinterWindow},
  {id:'wrapped-wishes-video',name:'Wrapped in Good Wishes',category:'video',short:'A playful ribbon-led greeting.',description:'A rich paper-and-ribbon composition for a bright, personal Christmas message.',tag:'For a little joy',season:'christmas',art:'art-golden-paper',duration:15,format:'Video · 9:16',sampleMessage:'Sending you a little joy, tied up with all my best wishes.',render:renderRibbon},
  {id:'countdown-video',name:'Count Every Good Thing',category:'video',short:'A sparkling New Year countdown.',description:'Midnight blue, moving orbital lines and fireworks set the scene for a fresh start.',tag:'For New Year',season:'new-year',art:'art-new-year',duration:15,format:'Video · 9:16',sampleMessage:'May the year ahead give us more good things to count.',render:renderCountdown},
  {id:'paper-star',name:'A Card to Keep',category:'card',short:'An intimate note, simply framed.',description:'A warm paper-inspired card for a message that means more than a quick hello.',tag:'For loved ones',season:'christmas',art:'art-golden-paper',duration:1,format:'Card · 4:5 PNG',sampleMessage:'Sending you peace, joy, and a little sparkle.',render:renderPaperStar},
  {id:'evergreen-card',name:'Season’s Joy',category:'card',short:'Classic evergreen, made personal.',description:'A familiar seasonal palette with a clean, modern finish for friends and family.',tag:'For everyone',season:'christmas',art:'art-winter-forest',duration:1,format:'Card · 4:5 PNG',sampleMessage:'Wishing you a season full of joy and good company.',render:renderEvergreen},
  {id:'new-year-card',name:'Welcome, 2027',category:'card',short:'A fresh start in midnight blue.',description:'A New Year card for sending a little optimism into the year ahead.',tag:'For New Year',season:'new-year',art:'art-new-year',duration:1,format:'Card · 4:5 PNG',sampleMessage:'May the new year bring bright beginnings and kinder days.',render:renderNewYearCard},
  {id:'business-card',name:'A Note of Thanks',category:'card',short:'A thoughtful year-end client note.',description:'A restrained, professional thank-you for customers, partners and collaborators.',tag:'For customers',season:'both',art:'art-golden-paper',duration:1,format:'Card · 4:5 PNG',sampleMessage:'Thank you for being part of our year. We appreciate your trust.',render:renderBusinessCard},
  {id:'celebrate-card',name:'Let the Good Times Glow',category:'card',short:'A festive note with a little lift.',description:'An upbeat card for celebrating the people, small wins and moments worth keeping.',tag:'For a little joy',season:'both',art:'art-hearth',duration:1,format:'Card · 4:5 PNG',sampleMessage:'Here is to good times, great people, and more reasons to celebrate.',render:renderCelebrate},
  {id:'wonder-snowglobe-card',name:'A Little Snow Globe',category:'card',short:'A tiny winter scene to keep.',description:'A hand-drawn snow globe and a keepsake-style note for someone special.',tag:'For loved ones',season:'christmas',art:'art-golden-paper',duration:1,format:'Card · 4:5 PNG',sampleMessage:'May you find a little wonder in the simplest moments.',render:renderSnowglobeCard},
  {id:'botanical-greeting',name:'Gather Close',category:'card',short:'Botanical greens on warm paper.',description:'Leafy seasonal sprigs and a calm, contemporary layout for friends or family.',tag:'For everyone',season:'christmas',art:'art-golden-paper',duration:1,format:'Card · 4:5 PNG',sampleMessage:'Wishing you good company and a table full of joy.',render:renderBotanicalCard},
  {id:'postmark-card',name:'Sent with Care',category:'card',short:'A modern take on a mailed note.',description:'An illustrated stamp and paper texture make this one feel personal before it is even opened.',tag:'For a personal note',season:'christmas',art:'art-golden-paper',duration:1,format:'Card · 4:5 PNG',sampleMessage:'A little note to say I am thinking of you this season.',render:renderPostmarkCard},
  {id:'wreath-card',name:'A Circle of Good Wishes',category:'card',short:'A hand-drawn wreath, not a photo.',description:'A wreath of evergreen and berries frames a clear, readable message.',tag:'For Christmas',season:'christmas',art:'art-winter-forest',duration:1,format:'Card · 4:5 PNG',sampleMessage:'May your Christmas be full of warmth and good company.',render:renderWreathCard},
  {id:'year-opens-card',name:'The Year Opens',category:'card',short:'Soft sunrise for a fresh start.',description:'A gentle sunrise palette turns a New Year wish into a hopeful, shareable card.',tag:'For New Year',season:'new-year',art:'art-golden-paper',duration:1,format:'Card · 4:5 PNG',sampleMessage:'May this new beginning bring you closer to what matters.',render:renderSunriseCard},
  {id:'midnight-toast-card',name:'A Midnight Toast',category:'card',short:'A crisp, celebratory 2027 card.',description:'An inset midnight-blue panel, warm gold numerals and a personal toast to the year ahead.',tag:'For New Year',season:'new-year',art:'art-new-year',duration:1,format:'Card · 4:5 PNG',sampleMessage:'Here is to more laughter, brave ideas, and good people.',render:renderMidnightToastCard},
  {id:'midnight-note',name:'A Small Note',category:'poster',short:'A portrait greeting for your story.',description:'A share-ready seasonal poster with a quiet winter scene and a message that leads.',tag:'For your story',season:'christmas',art:'art-winter-forest',duration:1,format:'Poster · 4:5 PNG',sampleMessage:'Wishing you bright days, warm company and a little room to breathe.',render:renderPoster},
  {id:'new-year-poster',name:'Begin Again',category:'poster',short:'A little space for a new chapter.',description:'A New Year poster for sharing hope, gratitude or one intention for the year ahead.',tag:'For New Year',season:'new-year',art:'art-new-year',duration:1,format:'Poster · 4:5 PNG',sampleMessage:'Close the chapter with gratitude. Begin the next with hope.',render:renderNewYearPoster},
  {id:'winter-landscape-poster',name:'Warmth, Wherever You Are',category:'poster',short:'A layered winter landscape.',description:'A mountain-and-evergreen scene makes a calm story poster for far-away friends.',tag:'For your story',season:'christmas',art:'art-winter-forest',duration:1,format:'Poster · 4:5 PNG',sampleMessage:'Even from far away, I am wishing you warmth and peace.',render:renderWinterLandscapePoster},
  {id:'new-year-skyline-poster',name:'A New Page, A New Sky',category:'poster',short:'A city skyline beneath fireworks.',description:'A graphic midnight skyline and fireworks make a bold New Year story design.',tag:'For New Year',season:'new-year',art:'art-new-year',duration:1,format:'Poster · 4:5 PNG',sampleMessage:'Here is to looking up and stepping into something new.',render:renderSkylinePoster},
  {id:'shared-wishes-poster',name:'More Joy. More Peace.',category:'poster',short:'An editorial Christmas wish list.',description:'Three bold lines give your own greeting room to breathe in a warm paper layout.',tag:'For your story',season:'christmas',art:'art-golden-paper',duration:1,format:'Poster · 4:5 PNG',sampleMessage:'More time together, more small kindnesses, and more reasons to smile.',render:renderWishListPoster}
];

export function getTemplate(id) { return TEMPLATES.find(template => template.id === id) || TEMPLATES[0]; }
export function renderTemplate(template, ctx, time, values, w, h) { ctx.clearRect(0, 0, w, h); template.render(ctx, time, values, w, h); }
