import { TEMPLATES } from './templates.js';

const grid = document.getElementById('template-grid');
const count = document.getElementById('results-count');
const state = { category: new URLSearchParams(location.search).get('category') || 'all', season: new URLSearchParams(location.search).get('season') || 'all' };
const formatLabel = category => category === 'video' ? 'MOTION · 9:16' : category === 'card' ? 'CARD · 4:5' : 'POSTER · 4:5';
const seasonLabel = season => season === 'new-year' ? 'NEW YEAR' : season === 'both' ? 'CHRISTMAS + NEW YEAR' : 'CHRISTMAS';

function visible() {
  return TEMPLATES.filter(item => (state.category === 'all' || item.category === state.category) && (state.season === 'all' || item.season === state.season || item.season === 'both'));
}
function render() {
  const items = visible();
  count.textContent = `${items.length} ${items.length === 1 ? 'design' : 'designs'}`;
  grid.innerHTML = items.map(item => `
    <article class="template-card">
      <a class="template-card-link" href="./create.html?template=${encodeURIComponent(item.id)}" aria-label="Use ${item.name}">
        <div class="template-art">
          <img src="./assets/${encodeURIComponent(item.art)}.jpg" alt="" loading="lazy">
          <span class="art-wash"></span>
          <span class="template-format">${formatLabel(item.category)}</span>
          <span class="template-season">${seasonLabel(item.season)}</span>
          <div class="mini-type"><small>${item.id === 'new-year-card' || item.id === 'new-year-poster' || item.id === 'fireworks' ? 'A FRESH CHAPTER' : 'A NOTE FOR YOU'}</small><strong>${item.id === 'fireworks' || item.id === 'new-year-card' ? '2027' : item.id === 'business-card' ? 'Thank you' : item.id === 'evergreen-card' ? 'Joy' : item.id === 'hearth' ? 'Dear' : item.id === 'candlelight' ? 'Peace' : item.id === 'new-year-poster' ? 'Begin again.' : item.id === 'confetti' ? 'Merry' : item.id === 'celebrate-card' ? 'Let it glow' : item.id === 'aurora' ? 'Thanks' : item.id === 'midnight-note' ? 'You' : 'With love'}</strong><span>made with care · EML</span></div>
          <span class="card-arrow" aria-hidden="true">↗</span>
        </div>
        <div class="template-info"><div class="template-title-row"><h3>${item.name}</h3><span class="use-mark" aria-hidden="true">+</span></div><p>${item.short}</p><span class="template-tag">${item.tag}</span></div>
      </a>
    </article>`).join('');
  grid.classList.toggle('empty-grid', items.length === 0);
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
render();

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
