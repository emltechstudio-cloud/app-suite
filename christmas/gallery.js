import { ensureTemplateArt, renderTemplate, TEMPLATES } from './templates.js';

const grid = document.getElementById('template-grid');
const count = document.getElementById('results-count');
const state = { category: new URLSearchParams(location.search).get('category') || 'all', season: new URLSearchParams(location.search).get('season') || 'all' };
const byId = new Map(TEMPLATES.map(item => [item.id, item]));
const previewValues = { recipient: 'Friend', name: 'Your Name', message: 'Wishing you warmth, joy and a beautiful year ahead.', logoImage: null };
const formatLabel = category => category === 'video' ? 'VIDEO · 9:16' : category === 'card' ? 'CARD · 4:5' : 'POSTER · 4:5';
const seasonLabel = season => season === 'new-year' ? 'NEW YEAR' : season === 'both' ? 'CHRISTMAS + NEW YEAR' : 'CHRISTMAS';

function visible() {
  return TEMPLATES.filter(item => (state.category === 'all' || item.category === state.category) && (state.season === 'all' || item.season === state.season || item.season === 'both'));
}
function drawPreviews() {
  grid.querySelectorAll('canvas[data-template]').forEach(canvas => {
    const item = byId.get(canvas.dataset.template);
    if (!item) return;
    const ctx = canvas.getContext('2d');
    const baseWidth = item.category === 'video' ? 720 : 960;
    const baseHeight = item.category === 'video' ? 1280 : 1200;
    ctx.setTransform(canvas.width / baseWidth, 0, 0, canvas.height / baseHeight, 0, 0);
    renderTemplate(item, ctx, 0, previewValues, baseWidth, baseHeight);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  });
}
function render() {
  const items = visible();
  count.textContent = `${items.length} ${items.length === 1 ? 'design' : 'designs'}`;
  document.querySelectorAll('[data-count-category]').forEach(node => {
    const category = node.dataset.countCategory;
    const amount = category === 'all' ? TEMPLATES.length : TEMPLATES.filter(item => item.category === category).length;
    node.textContent = String(amount).padStart(2, '0');
  });
  grid.innerHTML = items.map(item => `
    <article class="template-card">
      <a class="template-card-link" href="./create.html?template=${encodeURIComponent(item.id)}" aria-label="Use ${item.name}">
        <div class="template-art" data-category="${item.category}">
          <canvas class="template-preview" data-template="${item.id}" width="${item.category === 'video' ? 270 : 360}" height="${item.category === 'video' ? 480 : 450}" aria-hidden="true"></canvas>
          <span class="template-format">${formatLabel(item.category)}</span>
          <span class="template-season">${seasonLabel(item.season)}</span>
          <span class="card-arrow" aria-hidden="true">↗</span>
        </div>
        <div class="template-info"><div class="template-title-row"><h3>${item.name}</h3><span class="use-mark" aria-hidden="true">+</span></div><p>${item.short}</p><span class="template-tag">${item.tag}</span></div>
      </a>
    </article>`).join('');
  grid.classList.toggle('empty-grid', items.length === 0);
  drawPreviews();
}
function setFilter(kind, value) {
  state[kind] = value;
  document.querySelectorAll(kind === 'category' ? '.filter-button' : '.season-button').forEach(button => {
    const selected = button.dataset[kind] === value;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  render();
  const url = new URL(location.href);
  state.category === 'all' ? url.searchParams.delete('category') : url.searchParams.set('category', state.category);
  state.season === 'all' ? url.searchParams.delete('season') : url.searchParams.set('season', state.season);
  history.replaceState({}, '', url);
}
document.querySelectorAll('.filter-button').forEach(button => button.addEventListener('click', () => setFilter('category', button.dataset.category)));
document.querySelectorAll('.season-button').forEach(button => button.addEventListener('click', () => setFilter('season', button.dataset.season)));
for (const kind of ['category', 'season']) {
  const selected = document.querySelector(`.${kind === 'category' ? 'filter-button' : 'season-button'}[data-${kind}="${state[kind]}"]`);
  if (selected) { document.querySelectorAll(kind === 'category' ? '.filter-button' : '.season-button').forEach(button => { const on = button === selected; button.classList.toggle('active', on); button.setAttribute('aria-pressed', String(on)); }); }
  else state[kind] = 'all';
}
window.addEventListener('eml-art-ready', drawPreviews);
render();
Promise.all([...new Set(TEMPLATES.map(item => item.art))].map(art => ensureTemplateArt({ art }).catch(() => null))).then(drawPreviews);

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
