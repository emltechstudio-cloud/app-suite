import { TEMPLATES, getTemplate, renderTemplate } from './templates.js';

const canvas = document.getElementById('preview-canvas');
const ctx = canvas.getContext('2d');
const list = document.getElementById('template-list');
const fieldList = document.getElementById('field-list');
const selectedTitle = document.getElementById('selected-title');
const selectedDescription = document.getElementById('selected-description');
const previewFormat = document.getElementById('preview-format');
const previewStatus = document.getElementById('preview-status');
const catalogueCount = document.getElementById('catalogue-count');
const exportMessage = document.getElementById('export-message');
const state = { category:'video', season:'all', templateId:'aurora', values:{name:'Your Name',message:'For all the good things you made possible.',logoSrc:'',logoImage:null}, lastBlob:null, lastFilename:'', lastMime:'' };
let previewFrame;

const defaults = template => ({ name: template.category === 'poster' ? 'You' : 'Your Name', message: template.fields.find(field => field.id === 'message')?.placeholder || '', logoSrc:'', logoImage:null });
const seasonMap = {aurora:'christmas',hearth:'christmas',confetti:'both',candlelight:'christmas',fireworks:'new-year','paper-star':'christmas','evergreen-card':'christmas','new-year-card':'new-year','business-card':'both','celebrate-card':'both','midnight-note':'christmas','new-year-poster':'new-year','thank-you-poster':'both','asset-coming':'both'};
const visibleTemplates = () => TEMPLATES.filter(template => template.category === state.category && (state.season === 'all' || seasonMap[template.id] === state.season || seasonMap[template.id] === 'both'));
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[char]));

function track(name, detail = {}) { window.__emlStudioEvents = window.__emlStudioEvents || []; window.__emlStudioEvents.push({ name, detail, at: Date.now() }); }
function currentTemplate() { return getTemplate(state.templateId); }
function draw(time = 0) { renderTemplate(currentTemplate(), ctx, time, state.values, canvas.width, canvas.height); }
function startPreview() { cancelAnimationFrame(previewFrame); const start = performance.now(); const duration = currentTemplate().duration; const loop = now => { const time = ((now - start) / 1000) % duration; draw(time); previewFrame = requestAnimationFrame(loop); }; previewFrame = requestAnimationFrame(loop); }

function renderCatalogue() {
  const templates = visibleTemplates(); catalogueCount.textContent = `${templates.length} ${state.category === 'video' ? 'video templates' : state.category === 'asset' ? 'collection' : 'templates'}`;
  list.innerHTML = templates.map(template => `<button class="template-card ${template.id === state.templateId ? 'active' : ''}" data-template="${template.id}" type="button"><div class="template-thumb"></div><h4>${escapeHtml(template.name)}</h4><p>${escapeHtml(template.short)}</p></button>`).join('');
  list.querySelectorAll('[data-template]').forEach(button => button.addEventListener('click', () => selectTemplate(button.dataset.template)));
}
function renderFields() {
  const template = currentTemplate();
  fieldList.innerHTML = template.fields.map(field => {
    if (field.type === 'file') return `<div class="field-group"><label>${escapeHtml(field.label)}</label><label class="file-label"><span id="logo-label">Choose a local image</span><strong>Browse</strong><input data-field="logo" type="file" accept="image/png,image/jpeg,image/webp"></label></div>`;
    if (field.type === 'textarea') return `<div class="field-group"><label for="field-${field.id}">${escapeHtml(field.label)}</label><textarea id="field-${field.id}" data-field="${field.id}" maxlength="140" placeholder="${escapeHtml(field.placeholder)}">${escapeHtml(state.values[field.id] || '')}</textarea></div>`;
    return `<div class="field-group"><label for="field-${field.id}">${escapeHtml(field.label)}</label><input id="field-${field.id}" data-field="${field.id}" maxlength="50" type="text" value="${escapeHtml(state.values[field.id] || '')}" placeholder="${escapeHtml(field.placeholder)}"></div>`;
  }).join('') || '<div class="form-note"><span>✦</span><p>This collection is being prepared. Start with a video, card or poster above.</p></div>';
  fieldList.querySelectorAll('[data-field]').forEach(input => {
    input.addEventListener('input', event => { const field = event.currentTarget.dataset.field; if (event.currentTarget.type === 'file') return; state.values[field] = event.currentTarget.value; draw(); });
    if (input.type === 'file') input.addEventListener('change', handleLogo);
  });
}
function handleLogo(event) {
  const file = event.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { const image = new Image(); image.onload = () => { state.values.logoSrc = reader.result; state.values.logoImage = image; document.getElementById('logo-label').textContent = file.name; draw(); }; image.src = reader.result; }; reader.readAsDataURL(file);
}
function selectTemplate(id) {
  const template = getTemplate(id); state.templateId = id; state.values = {...defaults(template)}; state.lastBlob = null; state.lastFilename = ''; state.lastMime = ''; selectedTitle.textContent = template.name; selectedDescription.textContent = template.description; previewFormat.textContent = template.format === 'Coming soon' ? 'Coming soon' : `${template.format} · ${template.duration} sec`; previewStatus.textContent = template.comingSoon ? 'PREPARING' : 'LIVE PREVIEW'; renderCatalogue(); renderFields(); draw(); startPreview(); track('template_selected', {templateId:id});
}
function setCategory(category) {
  state.category = category; const first = visibleTemplates()[0]; document.querySelectorAll('.category-tab').forEach(tab => { const active = tab.dataset.category === category; tab.classList.toggle('active', active); tab.setAttribute('aria-selected', String(active)); }); if (first) selectTemplate(first.id); else renderCatalogue(); track('category_selected',{category});
}
function setSeason(season) { state.season = season; const first = visibleTemplates()[0]; document.querySelectorAll('.season-tab').forEach(tab => { const active = tab.dataset.season === season; tab.classList.toggle('active', active); tab.setAttribute('aria-selected', String(active)); }); if (first) selectTemplate(first.id); else renderCatalogue(); track('season_selected',{season}); }
function resetCreation() { state.values = {...defaults(currentTemplate())}; renderFields(); draw(); exportMessage.textContent = 'Creation reset.'; track('creation_reset'); }
function preferredMime() { if (!window.MediaRecorder) return ''; return ['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(type => MediaRecorder.isTypeSupported(type)) || ''; }
function downloadBlob(blob, filename) { const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1500); }
function extensionFor(mime) { return mime.includes('mp4') ? 'mp4' : 'webm'; }
async function exportVideo() {
  const template = currentTemplate(); if (template.comingSoon) { exportMessage.textContent = 'This collection is coming soon. Choose a working template to create something now.'; return; }
  const mime = preferredMime(); if (!canvas.captureStream || !mime) { exportMessage.textContent = 'Video export is not available in this browser. You can still download a card or poster, or try Chrome on Android/desktop.'; return; }
  cancelAnimationFrame(previewFrame); exportMessage.textContent = 'Rendering your creation locally…'; previewStatus.textContent = 'EXPORTING'; track('export_started',{templateId:template.id});
  const chunks = []; const stream = canvas.captureStream(30); const recorder = new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:3500000}); const started = performance.now(); const duration = template.duration;
  recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
  recorder.onstop = () => { stream.getTracks().forEach(trackItem => trackItem.stop()); const blob = new Blob(chunks,{type:mime}); state.lastBlob = blob; state.lastMime = mime; state.lastFilename = `eml-festive-${template.id}.${extensionFor(mime)}`; downloadBlob(blob, state.lastFilename); exportMessage.textContent = `Downloaded ${extensionFor(mime).toUpperCase()} · ${(blob.size / 1024 / 1024).toFixed(1)} MB`; previewStatus.textContent = 'LIVE PREVIEW'; track('export_succeeded',{templateId:template.id,format:mime}); startPreview(); };
  recorder.onerror = () => { exportMessage.textContent = 'The browser could not finish this export. Your preview is still available.'; previewStatus.textContent = 'LIVE PREVIEW'; startPreview(); track('export_failed',{templateId:template.id}); };
  recorder.start(); const capture = now => { const elapsed = (now - started) / 1000; draw(Math.min(elapsed,duration)); if (elapsed < duration) requestAnimationFrame(capture); else setTimeout(() => recorder.stop(), 180); }; requestAnimationFrame(capture);
}
function exportImage() { const template = currentTemplate(); if (template.comingSoon) { exportMessage.textContent = 'This collection is coming soon.'; return; } draw(0); canvas.toBlob(blob => { if (!blob) return; downloadBlob(blob, `eml-festive-${template.id}.png`); exportMessage.textContent = 'Downloaded PNG · ready to share.'; track('image_export_succeeded',{templateId:template.id}); },'image/png'); }
async function shareCreation() {
  const template = currentTemplate(); if (template.comingSoon) { exportMessage.textContent = 'This collection is coming soon.'; return; }
  if (template.category !== 'video') { draw(0); canvas.toBlob(async blob => shareBlob(blob,'image/png',`eml-festive-${template.id}.png`),'image/png'); return; }
  if (!state.lastBlob || !state.lastFilename) { exportMessage.textContent = 'Export the video first, then share the finished file from your device.'; return; }
  await shareBlob(state.lastBlob, state.lastMime, state.lastFilename);
}
async function shareBlob(blob, type, filename) { const file = new File([blob],filename,{type}); if (navigator.canShare && navigator.canShare({files:[file]})) { try { await navigator.share({files:[file],title:'My EML Christmas creation'}); exportMessage.textContent = 'Share sheet opened.'; track('share_succeeded',{templateId:state.templateId}); return; } catch (_) {} } downloadBlob(blob,filename); exportMessage.textContent = 'Sharing is not available here, so the image was downloaded instead.'; }

document.querySelectorAll('.category-tab').forEach(tab => tab.addEventListener('click', () => setCategory(tab.dataset.category)));
document.querySelectorAll('.season-tab').forEach(tab => tab.addEventListener('click', () => setSeason(tab.dataset.season)));
document.getElementById('reset-button').addEventListener('click', resetCreation);
document.getElementById('export-button').addEventListener('click', () => currentTemplate().category === 'video' ? exportVideo() : exportImage());
document.getElementById('share-button').addEventListener('click', shareCreation);
selectTemplate(state.templateId);
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
