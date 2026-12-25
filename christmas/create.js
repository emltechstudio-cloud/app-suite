import { ensureTemplateArt, getTemplate, renderTemplate } from './templates.js';

const qs = new URLSearchParams(location.search);
const template = getTemplate(qs.get('template'));
const STUDIO_URL = 'https://apps.emltechstudio.space/christmas/';
const canvas = document.getElementById('preview-canvas');
const finalCanvas = document.getElementById('final-canvas');
const ctx = canvas.getContext('2d');
const finalCtx = finalCanvas.getContext('2d');
const messageInput = document.getElementById('message-field');
const recipientInput = document.getElementById('recipient-field');
const senderInput = document.getElementById('sender-field');
const messageCount = document.getElementById('message-count');
const exportMessage = document.getElementById('export-message');
const durationControl = document.getElementById('video-duration-control');
const durationField = document.getElementById('video-duration-field');
const durationValue = document.getElementById('video-duration-value');
const videoMode = template.category === 'video';
const width = videoMode ? 720 : 960;
const height = videoMode ? 1280 : 1200;
const fallbackName = template.category === 'poster' ? 'You' : template.category === 'card' && template.id === 'business-card' ? 'Your Business' : 'Your Name';
const fallbackRecipient = template.id === 'business-card' ? 'Customer' : template.category === 'poster' ? 'You' : 'Friend';
const state = { recipient: fallbackRecipient, name: fallbackName, message: template.sampleMessage || '', logoImage: null, duration: videoMode ? template.duration : 0, lastBlob: null, lastMime: '', lastFilename: '' };
let previewFrame = 0;
let currentStep = 1;

for (const target of [canvas, finalCanvas]) { target.width = width; target.height = height; }
document.getElementById('selected-title').textContent = template.name;
document.getElementById('page-description').textContent = template.description;
document.title = `${template.name} | EML Christmas Studio`;
document.getElementById('format-chip').textContent = videoMode ? 'MOTION · 9:16' : `${template.category.toUpperCase()} · 4:5`;
durationControl.hidden = !videoMode;
durationField.value = String(videoMode ? template.duration : 15);
document.getElementById('share-format').textContent = videoMode ? 'Vertical greeting video' : `${template.category === 'card' ? 'Shareable card' : 'Portrait poster'} · 4:5 PNG`;
document.getElementById('share-detail').textContent = videoMode ? `${template.duration} seconds · Add music in your social app` : 'High-resolution PNG · Made on this device';
document.getElementById('download-button').innerHTML = videoMode ? 'Download greeting video <span aria-hidden="true">↓</span>' : 'Download greeting PNG <span aria-hidden="true">↓</span>';
document.getElementById('share-button').innerHTML = `${videoMode ? 'Share video' : template.category === 'card' ? 'Share card' : 'Share poster'} + greeting + Studio link <span aria-hidden="true">↗</span>`;
recipientInput.placeholder = template.id === 'business-card' ? 'Customer or partner' : 'Friend, teammate, or customer';
recipientInput.value = state.recipient;
senderInput.placeholder = template.category === 'card' && template.id === 'business-card' ? 'Your business or team' : 'Your name or business';
senderInput.value = state.name;
messageInput.value = state.message;
messageCount.textContent = `${messageInput.value.length} / 180`;

function draw(time = 0, targetCtx = ctx) { renderTemplate(template, targetCtx, time, state, width, height); }
function sharePageUrl() {
  const url = new URL(STUDIO_URL);
  url.searchParams.set('category', template.category);
  if (template.season !== 'both') url.searchParams.set('season', template.season);
  return url.href;
}
function shareCaption() {
  const greeting = template.season === 'new-year' ? 'Happy New Year' : template.season === 'christmas' ? "Season's greetings" : 'Warm wishes';
  return `${greeting} from ${state.name || fallbackName} to ${state.recipient || fallbackRecipient}! Made with EML Christmas Studio.`;
}
function updateShareLinks() {
  document.getElementById('youtube-link').href = 'https://www.youtube.com/upload';
}
function update() {
  state.lastBlob = null; state.lastFilename = ''; state.lastMime = '';
  exportMessage.textContent = '';
  state.recipient = recipientInput.value.trim() || fallbackRecipient;
  state.name = senderInput.value.trim() || fallbackName;
  state.message = messageInput.value.trim() || template.sampleMessage;
  if (videoMode) {
    state.duration = Math.max(8, Math.min(60, Math.round(Number(durationField.value) || 15)));
    durationField.value = String(state.duration);
    durationValue.textContent = `${state.duration} seconds`;
    document.getElementById('share-detail').textContent = `${state.duration} seconds · Add music in your social app`;
  }
  messageCount.textContent = `${messageInput.value.length} / 180`;
  updateShareLinks();
  draw();
  if (currentStep === 2) draw(0, finalCtx);
}
function startPreview() {
  cancelAnimationFrame(previewFrame);
  if (!videoMode || currentStep !== 1) { draw(0); return; }
  const start = performance.now();
  const loop = now => {
    if (currentStep !== 1) return;
    const t = ((now - start) / 1000) % (state.duration || template.duration);
    draw(t); previewFrame = requestAnimationFrame(loop);
  };
  previewFrame = requestAnimationFrame(loop);
}
function setStep(step) {
  currentStep = step;
  document.getElementById('personalize-step').hidden = step !== 1;
  document.getElementById('share-step').hidden = step !== 2;
  document.querySelectorAll('[data-step-indicator]').forEach(node => {
    const active = Number(node.dataset.stepIndicator) === step;
    node.classList.toggle('active', active);
    node.setAttribute('aria-current', active ? 'step' : 'false');
  });
  if (step === 2) { cancelAnimationFrame(previewFrame); draw(0, finalCtx); }
  else startPreview();
  window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a'); link.href = url; link.download = filename; link.rel = 'noopener'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function mimeType() {
  if (!window.MediaRecorder) return '';
  return ['video/webm;codecs=vp8','video/mp4;codecs=avc1.42E01E','video/webm;codecs=vp9','video/webm'].find(type => MediaRecorder.isTypeSupported(type)) || '';
}
function probeVideoDuration(blob) {
  return new Promise(resolve => {
    const video = document.createElement('video'); const url = URL.createObjectURL(blob); let settled = false;
    const finish = value => {
      if (settled) return; settled = true; window.clearTimeout(timer); video.pause(); video.removeAttribute('src'); video.load(); video.remove(); URL.revokeObjectURL(url); resolve(value);
    };
    const timer = window.setTimeout(() => finish(null), 5000);
    video.preload = 'metadata'; video.muted = true;
    video.addEventListener('loadedmetadata', () => finish(Number.isFinite(video.duration) ? video.duration : null), { once: true });
    video.addEventListener('error', () => finish(null), { once: true }); video.src = url;
  });
}
function extension(mime) { return mime.includes('mp4') ? 'mp4' : 'webm'; }
function setExportProgress(percent, detail) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  document.getElementById('export-progress').hidden = false;
  document.getElementById('progress-fill').style.width = `${value}%`;
  document.getElementById('progress-track').setAttribute('aria-valuenow', String(value));
  document.getElementById('progress-percent').textContent = `${value}%`;
  document.getElementById('progress-detail').textContent = detail;
}
function hideExportProgress() { document.getElementById('export-progress').hidden = true; }
async function exportImage() {
  const button = document.getElementById('download-button');
  button.disabled = true;
  exportMessage.textContent = 'Preparing the full artwork…';
  try { await ensureTemplateArt(template); }
  catch (_) { button.disabled = false; exportMessage.textContent = 'The artwork did not finish loading. Check your connection and try the download again.'; return; }
  draw(0, finalCtx);
  finalCanvas.toBlob(blob => {
    button.disabled = false;
    if (!blob) { exportMessage.textContent = 'This browser could not create the image. Try a current version of Chrome or Safari.'; return; }
    state.lastBlob = blob; state.lastMime = 'image/png'; state.lastFilename = `eml-christmas-${template.id}.png`;
    downloadBlob(blob, state.lastFilename); exportMessage.textContent = 'Your PNG is downloaded and ready to send.';
  }, 'image/png');
}
async function exportVideo() {
  try { await ensureTemplateArt(template); }
  catch (_) { exportMessage.textContent = 'The artwork did not finish loading. Check your connection and try the video again.'; return; }
  const mime = mimeType();
  if (!finalCanvas.captureStream || !mime) {
    draw(0, finalCtx); finalCanvas.toBlob(blob => {
      if (!blob) { exportMessage.textContent = 'Video export is not available in this browser. Try Chrome on Android or desktop.'; return; }
      state.lastBlob = blob; state.lastMime = 'image/png'; state.lastFilename = `eml-christmas-${template.id}-preview.png`;
      downloadBlob(blob, state.lastFilename); exportMessage.textContent = 'This browser cannot export video here, so we saved a shareable PNG preview instead.';
    }, 'image/png');
    return;
  }
  hideExportProgress();
  document.getElementById('download-button').disabled = true;
  document.getElementById('edit-button').disabled = true;
  document.getElementById('share-button').disabled = true;
  exportMessage.textContent = '';
  const exportDuration = state.duration;
  const androidProfile = /Android/i.test(navigator.userAgent);
  document.getElementById('progress-title').textContent = `Rendering your ${exportDuration}-second greeting`;
  setExportProgress(0, androidProfile ? 'Using a mobile-safe recording profile…' : 'Setting the scene… your download will start automatically.');
  const recordCanvas = androidProfile ? document.createElement('canvas') : finalCanvas;
  if (androidProfile) {
    recordCanvas.width = 416; recordCanvas.height = 740;
    recordCanvas.setAttribute('aria-hidden', 'true');
    recordCanvas.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none;z-index:-1';
    document.body.append(recordCanvas);
  }
  const recordCtx = androidProfile ? recordCanvas.getContext('2d', { alpha: false }) : finalCtx;
  const recordFrame = time => {
    draw(time, finalCtx);
    if (androidProfile) recordCtx.drawImage(finalCanvas, 0, 0, recordCanvas.width, recordCanvas.height);
  };
  recordFrame(0);
  const frameRate = androidProfile ? 24 : 30;
  const chunks = []; const stream = recordCanvas.captureStream(frameRate);
  let recorder;
  try { recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: androidProfile ? 1400000 : 3500000 }); }
  catch (_) { stream.getTracks().forEach(track => track.stop()); if (androidProfile) recordCanvas.remove(); hideExportProgress(); document.getElementById('download-button').disabled = false; document.getElementById('edit-button').disabled = false; document.getElementById('share-button').disabled = false; exportMessage.textContent = 'Video export is not supported by this browser.'; return; }
  let started = 0; let lastProgressUpdate = 0; let animationFrame = 0; let durationTimer = 0; let stopTimer = 0; let finalizing = false;
  recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
  recorder.onerror = () => {
    window.clearTimeout(durationTimer); window.clearTimeout(stopTimer); if (animationFrame) cancelAnimationFrame(animationFrame);
    stream.getTracks().forEach(track => track.stop()); if (androidProfile) recordCanvas.remove(); hideExportProgress();
    document.getElementById('download-button').disabled = false; document.getElementById('edit-button').disabled = false; document.getElementById('share-button').disabled = false;
    exportMessage.textContent = 'The video export did not finish. Your preview is still here—please try again.'; draw(0, finalCtx);
  };
  recorder.onstop = async () => {
    window.clearTimeout(durationTimer); window.clearTimeout(stopTimer); if (animationFrame) cancelAnimationFrame(animationFrame);
    stream.getTracks().forEach(track => track.stop()); if (androidProfile) recordCanvas.remove();
    const actualMime = recorder.mimeType || mime; const blob = new Blob(chunks, { type: actualMime });
    if (!blob.size) { hideExportProgress(); exportMessage.textContent = 'No video data was created. Please try again.'; document.getElementById('download-button').disabled = false; document.getElementById('edit-button').disabled = false; document.getElementById('share-button').disabled = false; draw(0, finalCtx); return; }
    const encodedDuration = await probeVideoDuration(blob);
    if (Number.isFinite(encodedDuration) && encodedDuration < exportDuration - 1) {
      state.lastBlob = null; state.lastMime = ''; state.lastFilename = ''; hideExportProgress();
      exportMessage.textContent = `Your phone encoded only ${encodedDuration.toFixed(1)} seconds of the ${exportDuration}-second video. The incomplete file was not downloaded. Please retry; if it happens again, tell us your phone model and browser.`;
      document.getElementById('download-button').disabled = false; document.getElementById('edit-button').disabled = false; document.getElementById('share-button').disabled = false; draw(0, finalCtx); return;
    }
    state.lastBlob = blob; state.lastMime = actualMime; state.lastFilename = `eml-christmas-${template.id}.${extension(actualMime)}`;
    downloadBlob(blob, state.lastFilename); setExportProgress(100, 'Finished — your video is downloading now.');
    document.getElementById('progress-title').textContent = 'Your greeting is ready';
    exportMessage.textContent = `Your ${extension(actualMime).toUpperCase()} is downloaded and ready to send.`;
    document.getElementById('download-button').disabled = false; document.getElementById('edit-button').disabled = false; document.getElementById('share-button').disabled = false;
  };
  const finishCapture = () => {
    if (finalizing || recorder.state === 'inactive') return;
    finalizing = true; window.clearTimeout(durationTimer); recordFrame(exportDuration);
    setExportProgress(98, 'Finishing the video and preparing your download…');
    stopTimer = window.setTimeout(() => { if (recorder.state !== 'inactive') recorder.stop(); }, 180);
  };
  recorder.start();
  started = performance.now();
  const capture = now => {
    if (finalizing || recorder.state === 'inactive') return;
    const elapsed = Math.max(0, (now - started) / 1000); recordFrame(Math.min(elapsed, exportDuration));
    if (now - lastProgressUpdate > 180 || elapsed >= exportDuration) {
      lastProgressUpdate = now;
      const percent = Math.min(96, (elapsed / exportDuration) * 96);
      const secondsLeft = Math.max(0, Math.ceil(exportDuration - elapsed));
      setExportProgress(percent, secondsLeft ? `Animating frames · about ${secondsLeft}s left` : 'Finalizing your video…');
    }
    if (elapsed < exportDuration + 0.3) animationFrame = requestAnimationFrame(capture); else finishCapture();
  };
  animationFrame = requestAnimationFrame(capture);
  // The timer guarantees a full-length recording even if mobile browsers throttle animation frames.
  durationTimer = window.setTimeout(finishCapture, (exportDuration + 0.5) * 1000);
}
async function shareFile() {
  if (!state.lastBlob) { exportMessage.textContent = `Download your ${videoMode ? 'video' : 'PNG'} first. The saved file will then be available to share.`; return; }
  const file = new File([state.lastBlob], state.lastFilename, { type: state.lastMime });
  if (navigator.canShare?.({ files: [file] }) && navigator.share) {
    try { await navigator.share({ files: [file], title: template.name, text: shareCaption(), url: sharePageUrl() }); exportMessage.textContent = 'Choose an app from the share menu to send your greeting.'; return; }
    catch (error) { if (error?.name === 'AbortError') { exportMessage.textContent = 'Share cancelled. Your download is still ready.'; return; } }
  }
  exportMessage.textContent = 'This browser cannot open a file share menu. Your video is downloaded; upload it in YouTube or attach it from your gallery in a messaging app.';
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (_) {
    const field = document.createElement('textarea'); field.value = text; field.setAttribute('readonly', '');
    field.style.position = 'fixed'; field.style.opacity = '0'; document.body.appendChild(field); field.select();
    let copied = false; try { copied = document.execCommand('copy'); } catch (_) {} field.remove(); return copied;
  }
}
function shareText() { return `${shareCaption()} Create yours: ${sharePageUrl()}`; }
async function copyShareText() {
  const copied = await copyText(shareText());
  exportMessage.textContent = copied ? 'Caption and Studio link copied.' : `Copy this caption and Studio link: ${shareText()}`;
}
async function prepareYouTubeLink() {
  const copied = await copyText(shareText());
  exportMessage.textContent = copied
    ? 'Greeting and Studio link copied. Select your downloaded video in YouTube, then paste the greeting as its caption.'
    : `Select your downloaded video in YouTube, then use this greeting: ${shareText()}`;
}

recipientInput.addEventListener('input', update);
senderInput.addEventListener('input', update);
messageInput.addEventListener('input', update);
durationField.addEventListener('input', update);
document.getElementById('continue-button').addEventListener('click', () => { update(); setStep(2); });
document.getElementById('edit-button').addEventListener('click', () => setStep(1));
document.getElementById('download-button').addEventListener('click', () => videoMode ? exportVideo() : exportImage());
document.getElementById('share-button').addEventListener('click', shareFile);
document.getElementById('copy-share-link').addEventListener('click', copyShareText);
document.getElementById('youtube-link').addEventListener('click', prepareYouTubeLink);
document.getElementById('logo-field').addEventListener('change', event => {
  const file = event.currentTarget.files?.[0]; if (!file) return;
  if (file.size > 6 * 1024 * 1024) { exportMessage.textContent = 'That logo is over 6 MB. Choose a smaller image to keep everything quick.'; event.currentTarget.value = ''; return; }
  const reader = new FileReader();
  reader.onerror = () => { exportMessage.textContent = 'This image could not be read. Try a PNG, JPEG, or WebP file.'; };
  reader.onload = () => {
    const image = new Image();
    image.onerror = () => { exportMessage.textContent = 'This image could not be opened. Try a PNG, JPEG, or WebP file.'; };
    image.onload = () => {
      state.logoImage = image;
      document.getElementById('logo-name').textContent = file.name;
      document.getElementById('logo-preview-image').src = reader.result;
      document.getElementById('logo-preview').hidden = false;
      document.getElementById('clear-logo').hidden = false;
      update();
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
});
document.getElementById('clear-logo').addEventListener('click', () => { state.logoImage = null; document.getElementById('logo-field').value = ''; document.getElementById('logo-name').textContent = 'Choose an image from this device'; document.getElementById('logo-preview-image').removeAttribute('src'); document.getElementById('logo-preview').hidden = true; document.getElementById('clear-logo').hidden = true; update(); });
window.addEventListener('eml-art-ready', () => { draw(); if (currentStep === 2) draw(0, finalCtx); });
update(); startPreview();
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
