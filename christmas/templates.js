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
  const scale = Math.min(maxSize / image.naturalWidth, maxSize / image.naturalHeight);
  const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
  ctx.save(); ctx.globalAlpha = .94; ctx.drawImage(image, x - w / 2, y - h / 2, w, h); ctx.restore();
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
  paragraph(ctx, v.message, w / 2, h * .67, w, '#fff9eb', 24, 3); addressPair(ctx, v, w, h, h * .79); signature(ctx, w, h);
}
function renderCandlelight(ctx, t, v, w, h) {
  background(ctx, 'art-hearth', ['#143c36', '#122c32'], w, h, .37);
  const flicker = .2 + Math.sin(t * 6.8) * .035 + Math.sin(t * 11.3) * .018;
  const glow = ctx.createRadialGradient(w * .5, h * .41, 8, w * .5, h * .41, w * .53); glow.addColorStop(0, `rgba(244,188,110,${flicker})`); glow.addColorStop(1, 'rgba(244,188,110,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h); flecks(ctx, w, h, '#ffe9bd', 28, t * 5);
  label(ctx, 'A QUIETER KIND OF MAGIC', w / 2, h * .34, w, '#f4d9a5', 15); headline(ctx, 'Peace', w / 2, h * .47, w, '#fff2d1', 98); label(ctx, 'FOR THE SEASON AHEAD', w / 2, h * .53, w, '#f5cf8d', 13);
  paragraph(ctx, v.message, w / 2, h * .66, w, '#fff8e9', 25, 4); addressPair(ctx, v, w, h, h * .80); signature(ctx, w, h);
}
function renderFireworks(ctx, t, v, w, h) {
  background(ctx, 'art-new-year', ['#111f49', '#35213b'], w, h, .1); flecks(ctx, w, h, '#ffe8b1', 44, t * 2); fireworks(ctx, w, h, t);
  label(ctx, 'HERE’S TO A', w / 2, h * .31, w, '#e8efe2'); headline(ctx, 'Bright', w / 2, h * .43, w, '#f7d58c', 100); headline(ctx, 'New Year', w / 2, h * .51, w, '#fff6e7', 76);
  paragraph(ctx, v.message, w / 2, h * .65, w, '#fff5e3', 25, 4); addressPair(ctx, v, w, h, h * .80); signature(ctx, w, h);
}
function renderPaperStar(ctx, t, v, w, h) {
  background(ctx, 'art-golden-paper', ['#f5eddd', '#e9ddc9'], w, h, 0);
  ctx.fillStyle = 'rgba(255,250,239,.62)'; ctx.fillRect(w * .1, h * .13, w * .8, h * .73); frame(ctx, w, h, 'rgba(111,57,47,.58)', 28, 22);
  label(ctx, 'A NOTE FOR YOU', w / 2, h * .31, w, '#77513d', 15); headline(ctx, 'With love', w / 2, h * .43, w, '#872b42', 82, 36);
  paragraph(ctx, v.message, w / 2, h * .59, w, '#433b36', 25, 4); addressPair(ctx, v, w, h, h * .77, false); signature(ctx, w, h, false);
}
function renderEvergreen(ctx, t, v, w, h) {
  background(ctx, 'art-winter-forest', ['#173f34', '#24372d'], w, h, .24); frame(ctx, w, h, 'rgba(245,213,155,.72)', 30, 24);
  drawPine(ctx, w * .19, h * .38, .38, '#10372f'); drawPine(ctx, w * .81, h * .39, .42, '#10372f');
  label(ctx, 'SEASON’S GREETINGS', w / 2, h * .3, w, '#f1d99e', 15); headline(ctx, 'Joy', w / 2, h * .49, w, '#fff5dd', 105);
  paragraph(ctx, v.message, w / 2, h * .63, w, '#fff8e9', 25, 4); addressPair(ctx, v, w, h, h * .77); signature(ctx, w, h);
}
function renderNewYearCard(ctx, t, v, w, h) {
  background(ctx, 'art-new-year', ['#112044', '#6a2b49'], w, h, .08); frame(ctx, w, h, 'rgba(244,206,126,.8)', 32, 8);
  label(ctx, 'A FRESH CHAPTER', w / 2, h * .3, w, '#9ce1d0', 15); headline(ctx, '2027', w / 2, h * .47, w, '#f6d58f', 112);
  paragraph(ctx, v.message, w / 2, h * .61, w, '#fff7e6', 27, 4); addressPair(ctx, v, w, h, h * .76); signature(ctx, w, h);
}
function renderBusinessCard(ctx, t, v, w, h) {
  background(ctx, 'art-golden-paper', ['#f1e6d5', '#ded3c0'], w, h, 0); ctx.fillStyle = '#802941'; ctx.fillRect(0, 0, w, h * .19);
  label(ctx, 'WITH GRATITUDE', w / 2, h * .13, w, '#fff1dd', 14); headline(ctx, 'Thank you', w / 2, h * .39, w, '#7d293f', 75, 34); headline(ctx, 'for the trust', w / 2, h * .48, w, '#7d293f', 58, 30);
  paragraph(ctx, v.message, w / 2, h * .62, w, '#443a38', 24, 4); addressPair(ctx, v, w, h, h * .77, false, true); signature(ctx, w, h, false);
}
function renderCelebrate(ctx, t, v, w, h) {
  background(ctx, 'art-hearth', ['#85283e', '#12473d'], w, h, .24); confetti(ctx, w, h, t * .7);
  const pulse = 1 + Math.sin(t * 2) * .012; ctx.save(); ctx.translate(w / 2, h * .43); ctx.scale(pulse, pulse); ctx.textAlign = 'center'; ctx.fillStyle = '#fff7e6'; fitLine(ctx, 'Let it glow', '"Playfair Display", Georgia, serif', w * .84, 75, 34, 600); ctx.fillText('Let it glow', 0, 0); ctx.restore();
  label(ctx, 'THE GOOD TIMES ARE HERE', w / 2, h * .32, w, '#f7d592', 14); paragraph(ctx, v.message, w / 2, h * .58, w, '#fff8e8', 24, 4);
  addressPair(ctx, v, w, h, h * .77); signature(ctx, w, h);
}
function renderPoster(ctx, t, v, w, h) {
  background(ctx, 'art-winter-forest', ['#152a38', '#204d54'], w, h, .2); frame(ctx, w, h, 'rgba(236,226,196,.62)', 37, 2);
  label(ctx, 'A PERSONAL GREETING', w / 2, h * .31, w, '#d4e8cf', 15); headline(ctx, 'Warm wishes', w / 2, h * .45, w, '#fff2d6', 82, 38);
  paragraph(ctx, v.message, w / 2, h * .59, w, '#fff9ec', 27, 4); addressPair(ctx, v, w, h, h * .76); label(ctx, 'WISHING YOU BRIGHT DAYS', w / 2, h * .85, w, '#e5c889', 12); signature(ctx, w, h);
}
function renderNewYearPoster(ctx, t, v, w, h) {
  background(ctx, 'art-new-year', ['#102044', '#3d1d3c'], w, h, .12); flecks(ctx, w, h, '#ffebb7', 45, t * 3);
  label(ctx, 'CLOSE THE CHAPTER', w / 2, h * .29, w, '#91dfd0', 14); headline(ctx, 'Begin again.', w / 2, h * .45, w, '#f4d187', 77, 33);
  paragraph(ctx, v.message, w / 2, h * .61, w, '#fff6e2', 26, 4); addressPair(ctx, v, w, h, h * .76); signature(ctx, w, h);
}

export const TEMPLATES = [
  {id:'aurora',name:'A Season of Thanks',category:'video',short:'A warm, polished thank-you.',description:'A considered year-end thank-you for clients, teams or the people who showed up.',tag:'For appreciation',season:'christmas',art:'art-winter-forest',duration:15,format:'Video · 9:16',sampleMessage:'For all the good things you made possible this year.',render:renderAurora},
  {id:'hearth',name:'Home for Christmas',category:'video',short:'A personal note for your people.',description:'A gentle Christmas greeting for the friends and family who make a place feel like home.',tag:'For loved ones',season:'christmas',art:'art-hearth',duration:15,format:'Video · 9:16',sampleMessage:'Wishing you warmth, rest, and beautiful moments together.',render:renderHearth},
  {id:'confetti',name:'Merry Little Moment',category:'video',short:'Bright, but never too much.',description:'A cheerful seasonal note that brings energy without turning into a wall of glitter.',tag:'For a little joy',season:'christmas',art:'art-hearth',duration:15,format:'Video · 9:16',sampleMessage:'Here is to a merry little moment and all the joy still to come.',render:renderConfetti},
  {id:'candlelight',name:'Peace for the Season',category:'video',short:'A quieter kind of Christmas.',description:'A calm, thoughtful wish for peace, rest and good company.',tag:'For a quiet wish',season:'christmas',art:'art-hearth',duration:15,format:'Video · 9:16',sampleMessage:'Wishing you peace in all the little things this season.',render:renderCandlelight},
  {id:'fireworks',name:'A Bright New Year',category:'video',short:'A little hope for what is next.',description:'A midnight-blue New Year greeting with room for your own bright thought.',tag:'For New Year',season:'new-year',art:'art-new-year',duration:15,format:'Video · 9:16',sampleMessage:'Here is to fresh starts, brave ideas, and a bright year ahead.',render:renderFireworks},
  {id:'paper-star',name:'A Card to Keep',category:'card',short:'An intimate note, simply framed.',description:'A warm paper-inspired card for a message that means more than a quick hello.',tag:'For loved ones',season:'christmas',art:'art-golden-paper',duration:1,format:'Card · 4:5 PNG',sampleMessage:'Sending you peace, joy, and a little sparkle.',render:renderPaperStar},
  {id:'evergreen-card',name:'Season’s Joy',category:'card',short:'Classic evergreen, made personal.',description:'A familiar seasonal palette with a clean, modern finish for friends and family.',tag:'For everyone',season:'christmas',art:'art-winter-forest',duration:1,format:'Card · 4:5 PNG',sampleMessage:'Wishing you a season full of joy and good company.',render:renderEvergreen},
  {id:'new-year-card',name:'Welcome, 2027',category:'card',short:'A fresh start in midnight blue.',description:'A New Year card for sending a little optimism into the year ahead.',tag:'For New Year',season:'new-year',art:'art-new-year',duration:1,format:'Card · 4:5 PNG',sampleMessage:'May the new year bring bright beginnings and kinder days.',render:renderNewYearCard},
  {id:'business-card',name:'A Note of Thanks',category:'card',short:'A thoughtful year-end client note.',description:'A restrained, professional thank-you for customers, partners and collaborators.',tag:'For customers',season:'both',art:'art-golden-paper',duration:1,format:'Card · 4:5 PNG',sampleMessage:'Thank you for being part of our year. We appreciate your trust.',render:renderBusinessCard},
  {id:'celebrate-card',name:'Let the Good Times Glow',category:'card',short:'A festive note with a little lift.',description:'An upbeat card for celebrating the people, small wins and moments worth keeping.',tag:'For a little joy',season:'both',art:'art-hearth',duration:1,format:'Card · 4:5 PNG',sampleMessage:'Here is to good times, great people, and more reasons to celebrate.',render:renderCelebrate},
  {id:'midnight-note',name:'A Small Note',category:'poster',short:'A portrait greeting for your story.',description:'A share-ready seasonal poster with a quiet winter scene and a message that leads.',tag:'For your story',season:'christmas',art:'art-winter-forest',duration:1,format:'Poster · 4:5 PNG',sampleMessage:'Wishing you bright days, warm company and a little room to breathe.',render:renderPoster},
  {id:'new-year-poster',name:'Begin Again',category:'poster',short:'A little space for a new chapter.',description:'A New Year poster for sharing hope, gratitude or one intention for the year ahead.',tag:'For New Year',season:'new-year',art:'art-new-year',duration:1,format:'Poster · 4:5 PNG',sampleMessage:'Close the chapter with gratitude. Begin the next with hope.',render:renderNewYearPoster}
];

export function getTemplate(id) { return TEMPLATES.find(template => template.id === id) || TEMPLATES[0]; }
export function renderTemplate(template, ctx, time, values, w, h) { ctx.clearRect(0, 0, w, h); template.render(ctx, time, values, w, h); }
