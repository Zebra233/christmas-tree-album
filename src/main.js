import './styles/main.css';
import * as THREE from 'three';
import { siteConfig } from './config/siteConfig.js';
import {
  loadPhotos,
  savePhotos,
  resetPhotosToDefaults,
  createPhotoId,
  fileToDataUrl,
  exportPhotosJson,
} from './data/photoStore.js';
import { AudioEngine, toAppleMusicEmbedUrl } from './audio/audioEngine.js';
import { createScene } from './scene/createScene.js';
import { createChristmasTree } from './scene/createTree.js';
import { createDecorations } from './scene/createDecorations.js';
import { createPolaroidGallery } from './scene/createPolaroids.js';
import { createSnow } from './scene/createSnow.js';
import { exportGreetingCardSnapshot } from './scene/snapshotExport.js';

const isMobile = window.matchMedia('(max-width: 768px)').matches || navigator.maxTouchPoints > 1;

// DOM refs
const container = document.getElementById('canvas-container');
const siteTitleEl = document.getElementById('site-title');
const siteSubtitleEl = document.getElementById('site-subtitle');
const lightCtaWrap = document.getElementById('light-cta-wrap');
const btnLightTree = document.getElementById('btn-light-tree');
const lightBtnLabel = document.getElementById('light-btn-label');
const lightHint = document.getElementById('light-hint');
const controlDock = document.getElementById('control-dock');
const photoCountBadge = document.getElementById('photo-count-badge');
const btnToggleRotate = document.getElementById('btn-toggle-rotate');
const btnSnapshot = document.getElementById('btn-snapshot');
const btnOpenLetter = document.getElementById('btn-open-letter');
const btnOpenDrawer = document.getElementById('btn-open-drawer');
const btnCloseDrawer = document.getElementById('btn-close-drawer');
const photoDrawer = document.getElementById('photo-drawer');
const drawerPhotoList = document.getElementById('drawer-photo-list');
const dropZone = document.getElementById('drop-zone');
const inputUploadPhotos = document.getElementById('input-upload-photos');
const btnResetPhotos = document.getElementById('btn-reset-photos');
const btnExportJson = document.getElementById('btn-export-json');

// Background selector refs
const btnBgPanel = document.getElementById('btn-bg-panel');
const bgPopover = document.getElementById('bg-popover');
const btnCloseBg = document.getElementById('btn-close-bg');
const bgGrid = document.getElementById('bg-grid');
const btnToggleSnow = document.getElementById('btn-toggle-snow');

// Music refs
const btnMusicPanel = document.getElementById('btn-music-panel');
const musicStatusLabel = document.getElementById('music-status-label');
const musicPopover = document.getElementById('music-popover');
const btnCloseMusic = document.getElementById('btn-close-music');
const audioTabs = document.querySelectorAll('.audio-tab');
const paneMusicBox = document.getElementById('audio-pane-musicbox');
const paneMp3 = document.getElementById('audio-pane-mp3');
const paneApple = document.getElementById('audio-pane-apple');
const musicboxTrackName = document.getElementById('musicbox-track-name');
const btnAudioToggle = document.getElementById('btn-audio-toggle');
const mp3TrackName = document.getElementById('mp3-track-name');
const inputMp3File = document.getElementById('input-mp3-file');
const btnMp3Toggle = document.getElementById('btn-mp3-toggle');
const inputAppleUrl = document.getElementById('input-apple-url');
const btnApplyApple = document.getElementById('btn-apply-apple');
const appleEmbedContainer = document.getElementById('apple-embed-container');

// Polaroid modal refs
const polaroidModal = document.getElementById('polaroid-modal');
const polaroidFlipper = document.getElementById('polaroid-flipper');
const modalClosePolaroid = document.getElementById('modal-close-polaroid');
const modalPhotoImg = document.getElementById('modal-photo-img');
const modalPhotoDate = document.getElementById('modal-photo-date');
const modalPhotoCaption = document.getElementById('modal-photo-caption');
const modalBackDate = document.getElementById('modal-back-date');
const modalPhotoNote = document.getElementById('modal-photo-note');
const modalPhotoCounter = document.getElementById('modal-photo-counter');
const btnFlipPolaroid = document.getElementById('btn-flip-polaroid');
const btnPrevPhoto = document.getElementById('btn-prev-photo');
const btnNextPhoto = document.getElementById('btn-next-photo');

// Letter modal refs
const letterModal = document.getElementById('letter-modal');
const modalCloseLetter = document.getElementById('modal-close-letter');
const letterSalutation = document.getElementById('letter-salutation');
const letterBody = document.getElementById('letter-body');
const letterClosing = document.getElementById('letter-closing');
const letterSignature = document.getElementById('letter-signature');
const letterDate = document.getElementById('letter-date');

const toastEl = document.getElementById('toast');

// Populate static personalized copy from siteConfig
document.title = `${siteConfig.title} · 3D 圣诞树情侣相册`;
siteTitleEl.textContent = siteConfig.title;
siteSubtitleEl.textContent = siteConfig.subtitle;
lightBtnLabel.textContent = siteConfig.lightButtonText;
lightHint.textContent = siteConfig.lightHintText;

letterSalutation.textContent = siteConfig.letter.salutation;
letterBody.innerHTML = '';
siteConfig.letter.paragraphs.forEach((p) => {
  const el = document.createElement('p');
  el.textContent = p;
  letterBody.appendChild(el);
});
letterClosing.textContent = siteConfig.letter.closing;
letterSignature.textContent = siteConfig.letter.signature;
letterDate.textContent = siteConfig.letter.date;

// Toast helper
let toastTimer = null;
function showToast(message, duration = 2600) {
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('is-visible');
  }, duration);
}

// App State (restore last selected background from localStorage if valid)
const BG_STORAGE_KEY = 'cta_background_v1';
function getInitialBackground() {
  try {
    const saved = localStorage.getItem(BG_STORAGE_KEY);
    if (saved && siteConfig.backgrounds[saved]) {
      return siteConfig.backgrounds[saved];
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
  return siteConfig.backgrounds[siteConfig.defaultBackground] || siteConfig.backgrounds.forest;
}

let activeBg = getInitialBackground();
let activeTheme = siteConfig.themes[activeBg.defaultTheme] || siteConfig.themes.warm;
let snowEnabled = activeBg.defaultSnow !== false;
let photos = [];
let litStarted = false;
let litProgress = 0; // 0 (dim moonlight) -> 1 (fully illuminated)
let litTarget = 0;
let hoveredPolaroidIndex = -1;
let isGiftHovered = false;
let focusedPhotoIndex = -1;
let isFlipped = false;
let userAutoRotate = true;

// Camera smooth tween state
let camTween = null; // { startPos, endPos, startTarget, endTarget, progress, duration }

// Init Three.js world
document.documentElement.style.setProperty('--accent-rgb', activeTheme.accentRgb);
const sceneApi = createScene(container, activeTheme, activeBg, isMobile);
const tree = createChristmasTree(activeTheme, isMobile);
const decorations = createDecorations(activeTheme, isMobile);
tree.bakeBulbGlow(decorations.getBulbData());
const polaroids = createPolaroidGallery();
const snow = createSnow(isMobile);
snow.setEnabled(snowEnabled);

sceneApi.scene.add(tree.group);
sceneApi.scene.add(decorations.group);
sceneApi.scene.add(polaroids.group);
sceneApi.scene.add(snow.group);

// Init audio engine
const audioEngine = new AudioEngine(siteConfig.audio);
if (siteConfig.audio.appleMusicUrl) {
  inputAppleUrl.value = siteConfig.audio.appleMusicUrl;
  renderAppleMusicEmbed(siteConfig.audio.appleMusicUrl);
}
if (siteConfig.audio.mp3Url) {
  mp3TrackName.textContent = siteConfig.audio.mp3Title || '已配置本地音频';
}

// Lighting ritual trigger
function igniteTree() {
  if (litStarted) return;
  litStarted = true;
  litTarget = 1;
  lightCtaWrap.classList.add('is-hidden');
  controlDock.classList.remove('is-hidden');
  showToast('圣诞树已点亮 · 点击树下礼盒可以拆情书', 3400);
}

btnLightTree.addEventListener('click', igniteTree);

// Smooth camera tween helper
function tweenCameraTo(endPos, endTarget, duration = 0.95) {
  camTween = {
    startPos: sceneApi.camera.position.clone(),
    endPos: endPos.clone(),
    startTarget: sceneApi.controls.target.clone(),
    endTarget: endTarget.clone(),
    progress: 0,
    duration,
  };
}

function easeOutCubic(x) {
  return 1 - Math.pow(1 - x, 3);
}

// Theme switching
function applyTheme(themeId) {
  const next = siteConfig.themes[themeId];
  if (!next) return;
  activeTheme = next;
  document.documentElement.style.setProperty('--accent-rgb', next.accentRgb);
  sceneApi.setTheme(next);
  tree.setTheme(next);
  decorations.setTheme(next);
  document.querySelectorAll('.swatch-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.theme === themeId);
  });
}

// Sync initial theme swatch button with restored background's default theme
document.querySelectorAll('.swatch-btn').forEach((btn) => {
  btn.classList.toggle('is-active', btn.dataset.theme === activeTheme.id);
});

// Snow toggle helper
function syncSnowSwitch() {
  btnToggleSnow.classList.toggle('is-on', snowEnabled);
  btnToggleSnow.setAttribute('aria-checked', String(snowEnabled));
}
syncSnowSwitch();

btnToggleSnow.addEventListener('click', () => {
  snowEnabled = !snowEnabled;
  snow.setEnabled(snowEnabled);
  syncSnowSwitch();
  showToast(snowEnabled ? '已开启漫天飘雪' : '已关闭漫天飘雪', 1600);
});

// Build Background Selector cards from siteConfig.backgrounds
function renderBackgroundCards() {
  bgGrid.innerHTML = '';
  Object.values(siteConfig.backgrounds).forEach((bg) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `bg-card${bg.id === activeBg.id ? ' is-active' : ''}`;
    card.dataset.bg = bg.id;
    card.setAttribute('aria-label', `切换${bg.label}背景`);
    card.innerHTML = `
      <div class="bg-thumb-wrap">
        <img src="${bg.thumbnail}" alt="${bg.label}" loading="lazy" />
        <span class="bg-check" aria-hidden="true">✓</span>
      </div>
      <div class="bg-card-meta">
        <span class="bg-card-name">${bg.label}</span>
        <span class="bg-card-desc">${bg.desc}</span>
      </div>
    `;
    card.addEventListener('click', () => applyBackground(bg.id));
    bgGrid.appendChild(card);
  });
}

async function applyBackground(bgId) {
  const next = siteConfig.backgrounds[bgId];
  if (!next || next.id === activeBg.id) return;

  const targetCard = bgGrid.querySelector(`[data-bg="${bgId}"]`);
  if (targetCard) targetCard.classList.add('is-loading');

  try {
    const ok = await sceneApi.setBackground(next);
    if (!ok) return;
    activeBg = next;
    try {
      localStorage.setItem(BG_STORAGE_KEY, next.id);
    } catch {
      // ignore storage errors
    }

    // Automatically apply paired lighting theme & default snow state (user can override anytime afterward)
    if (next.defaultTheme && siteConfig.themes[next.defaultTheme]) {
      applyTheme(next.defaultTheme);
    }
    snowEnabled = next.defaultSnow !== false;
    snow.setEnabled(snowEnabled);
    syncSnowSwitch();

    bgGrid.querySelectorAll('.bg-card').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.bg === next.id);
    });
    showToast(`已切换为「${next.label}」`, 1800);
  } catch (err) {
    console.warn('[Background] Failed to load panorama:', next.id, err);
    showToast('背景加载失败，请稍后重试', 2200);
  } finally {
    if (targetCard) targetCard.classList.remove('is-loading');
  }
}

renderBackgroundCards();

btnBgPanel.addEventListener('click', () => {
  const opening = bgPopover.classList.contains('is-hidden');
  bgPopover.classList.toggle('is-hidden');
  if (opening) musicPopover.classList.add('is-hidden');
});
btnCloseBg.addEventListener('click', () => {
  bgPopover.classList.add('is-hidden');
});

document.querySelectorAll('.swatch-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    applyTheme(btn.dataset.theme);
    showToast(`已切换为「${siteConfig.themes[btn.dataset.theme].label}」氛围`, 1800);
  });
});

// Auto-rotate toggle
btnToggleRotate.addEventListener('click', () => {
  userAutoRotate = !userAutoRotate;
  sceneApi.controls.autoRotate = userAutoRotate && focusedPhotoIndex === -1;
  btnToggleRotate.classList.toggle('is-active', userAutoRotate);
  showToast(userAutoRotate ? '已开启缓缓旋转' : '已暂停自动旋转', 1500);
});

// Snapshot export
btnSnapshot.addEventListener('click', () => {
  // Ensure latest frame is rendered cleanly before capture
  sceneApi.render();
  exportGreetingCardSnapshot(sceneApi.renderer, siteConfig);
  showToast('已导出高清圣诞贺卡 PNG', 2400);
});

// Polaroid Modal logic
function showPolaroidModal(index) {
  if (photos.length === 0) return;
  const wrapped = ((index % photos.length) + photos.length) % photos.length;
  focusedPhotoIndex = wrapped;
  const photo = photos[wrapped];

  isFlipped = false;
  polaroidFlipper.classList.remove('is-flipped');
  btnFlipPolaroid.textContent = '翻到背面看情话';

  modalPhotoImg.src = photo.image;
  modalPhotoImg.alt = photo.caption || '回忆照片';
  modalPhotoDate.textContent = photo.date || '';
  modalPhotoCaption.textContent = photo.caption || '';
  modalBackDate.textContent = photo.date || '';
  modalPhotoNote.textContent = photo.note || '写下这一刻想说的话吧。';
  modalPhotoCounter.textContent = `${wrapped + 1} / ${photos.length}`;

  polaroidModal.classList.remove('is-hidden');
  sceneApi.controls.autoRotate = false;

  // Smoothly fly the 3D camera toward the selected Polaroid on the tree
  const focus = polaroids.getFocusTransform(wrapped);
  if (focus) {
    tweenCameraTo(focus.cameraPosition, focus.target, 1.0);
  }
}

function closePolaroidModal() {
  if (focusedPhotoIndex === -1) return;
  focusedPhotoIndex = -1;
  polaroidModal.classList.add('is-hidden');
  sceneApi.controls.autoRotate = userAutoRotate;
  // Pull back smoothly to full tree overview
  tweenCameraTo(sceneApi.getDefaultCameraPosition(), new THREE.Vector3(0, 2.75, 0), 0.9);
}

function toggleFlipPolaroid() {
  isFlipped = !isFlipped;
  polaroidFlipper.classList.toggle('is-flipped', isFlipped);
  btnFlipPolaroid.textContent = isFlipped ? '翻回照片正面' : '翻到背面看情话';
}

polaroidFlipper.addEventListener('click', toggleFlipPolaroid);
btnFlipPolaroid.addEventListener('click', toggleFlipPolaroid);
modalClosePolaroid.addEventListener('click', closePolaroidModal);
btnPrevPhoto.addEventListener('click', (e) => {
  e.stopPropagation();
  showPolaroidModal(focusedPhotoIndex - 1);
});
btnNextPhoto.addEventListener('click', (e) => {
  e.stopPropagation();
  showPolaroidModal(focusedPhotoIndex + 1);
});
polaroidModal.addEventListener('click', (e) => {
  if (e.target === polaroidModal) closePolaroidModal();
});

// Touch swipe on Polaroid modal
let swipeStartX = 0;
polaroidModal.addEventListener(
  'touchstart',
  (e) => {
    swipeStartX = e.touches[0].clientX;
  },
  { passive: true }
);
polaroidModal.addEventListener(
  'touchend',
  (e) => {
    if (focusedPhotoIndex === -1) return;
    const dx = e.changedTouches[0].clientX - swipeStartX;
    if (Math.abs(dx) > 56) {
      if (dx > 0) showPolaroidModal(focusedPhotoIndex - 1);
      else showPolaroidModal(focusedPhotoIndex + 1);
    }
  },
  { passive: true }
);

// Love Letter Modal
function openLetterModal() {
  letterModal.classList.remove('is-hidden');
}
function closeLetterModal() {
  letterModal.classList.add('is-hidden');
}
btnOpenLetter.addEventListener('click', openLetterModal);
modalCloseLetter.addEventListener('click', closeLetterModal);
letterModal.addEventListener('click', (e) => {
  if (e.target === letterModal) closeLetterModal();
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (focusedPhotoIndex !== -1) closePolaroidModal();
    if (!letterModal.classList.contains('is-hidden')) closeLetterModal();
    if (!bgPopover.classList.contains('is-hidden')) bgPopover.classList.add('is-hidden');
    if (!musicPopover.classList.contains('is-hidden')) musicPopover.classList.add('is-hidden');
    if (!photoDrawer.classList.contains('is-hidden')) photoDrawer.classList.add('is-hidden');
  } else if (focusedPhotoIndex !== -1 && e.key === 'ArrowLeft') {
    showPolaroidModal(focusedPhotoIndex - 1);
  } else if (focusedPhotoIndex !== -1 && e.key === 'ArrowRight') {
    showPolaroidModal(focusedPhotoIndex + 1);
  }
});

// Audio UI controls
function refreshAudioUI() {
  const playing = audioEngine.isPlaying;
  btnMusicPanel.classList.toggle('is-active', playing);
  if (playing) {
    musicStatusLabel.textContent = '播放中';
  } else {
    musicStatusLabel.textContent = '音乐';
  }
  btnAudioToggle.textContent = playing && audioEngine.mode === 'musicbox' ? '暂停八音盒' : '播放八音盒';
  btnMp3Toggle.textContent = playing && audioEngine.mode === 'mp3' ? '暂停' : '播放';
  musicboxTrackName.textContent = audioEngine.getCurrentTrackLabel();
}

function setAudioTab(mode) {
  audioTabs.forEach((tab) => {
    tab.classList.toggle('is-active', tab.dataset.mode === mode);
  });
  paneMusicBox.classList.toggle('is-hidden', mode !== 'musicbox');
  paneMp3.classList.toggle('is-hidden', mode !== 'mp3');
  paneApple.classList.toggle('is-hidden', mode !== 'apple_music');
  audioEngine.setMode(mode);
  refreshAudioUI();
}

function renderAppleMusicEmbed(rawUrl) {
  const embedUrl = toAppleMusicEmbedUrl(rawUrl);
  if (!embedUrl) {
    appleEmbedContainer.innerHTML = '';
    if (rawUrl) {
      showToast('请输入有效的 music.apple.com 分享链接', 2600);
    }
    return false;
  }
  const isPlaylistOrAlbum = embedUrl.includes('/playlist/') || (embedUrl.includes('/album/') && !embedUrl.includes('?i='));
  const height = isPlaylistOrAlbum ? 220 : 150;
  appleEmbedContainer.innerHTML = `<iframe allow="autoplay *; encrypted-media *;" height="${height}" sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation" src="${embedUrl}" title="Apple Music 播放器"></iframe>`;
  return true;
}

btnMusicPanel.addEventListener('click', () => {
  const opening = musicPopover.classList.contains('is-hidden');
  musicPopover.classList.toggle('is-hidden');
  if (opening) bgPopover.classList.add('is-hidden');
});
btnCloseMusic.addEventListener('click', () => {
  musicPopover.classList.add('is-hidden');
});
audioTabs.forEach((tab) => {
  tab.addEventListener('click', () => setAudioTab(tab.dataset.mode));
});
btnAudioToggle.addEventListener('click', async () => {
  audioEngine.setMode('musicbox');
  await audioEngine.toggle();
  refreshAudioUI();
});
btnMp3Toggle.addEventListener('click', async () => {
  if (!audioEngine.mp3Url) {
    showToast('请先选择一首本地 MP3 歌曲', 2200);
    return;
  }
  audioEngine.setMode('mp3');
  await audioEngine.toggle();
  refreshAudioUI();
});
inputMp3File.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  audioEngine.setCustomMp3File(file);
  mp3TrackName.textContent = file.name;
  refreshAudioUI();
  showToast(`开始播放：${file.name}`, 2400);
});
btnApplyApple.addEventListener('click', () => {
  const url = inputAppleUrl.value.trim();
  if (renderAppleMusicEmbed(url)) {
    audioEngine.setAppleMusicUrl(url);
    showToast('已加载 Apple Music 播放器', 2200);
  }
});
if (siteConfig.audio.defaultMode !== 'musicbox') {
  setAudioTab(siteConfig.audio.defaultMode);
}

// Photo Management Drawer
function syncPhotosToScene(persist = true) {
  photoCountBadge.textContent = String(photos.length);
  polaroids.buildFromPhotos(photos);
  renderDrawerList();
  if (persist) {
    savePhotos(photos);
  }
}

function renderDrawerList() {
  drawerPhotoList.innerHTML = '';
  photos.forEach((photo, idx) => {
    const item = document.createElement('div');
    item.className = 'drawer-item';

    const thumbWrap = document.createElement('div');
    thumbWrap.className = 'drawer-thumb-wrap';
    thumbWrap.title = '点击替换这张照片';
    const img = document.createElement('img');
    img.src = photo.image;
    img.alt = photo.caption || '';
    const overlay = document.createElement('span');
    overlay.className = 'drawer-thumb-overlay';
    overlay.textContent = '换图';
    const replaceInput = document.createElement('input');
    replaceInput.type = 'file';
    replaceInput.accept = 'image/*';
    replaceInput.hidden = true;
    replaceInput.addEventListener('change', async () => {
      const f = replaceInput.files?.[0];
      if (!f) return;
      try {
        photo.image = await fileToDataUrl(f);
        syncPhotosToScene(true);
        showToast('照片已替换并挂回树上', 1800);
      } catch (err) {
        showToast(err.message || '图片处理失败', 2200);
      }
    });
    thumbWrap.addEventListener('click', () => replaceInput.click());
    thumbWrap.append(img, overlay, replaceInput);

    const fields = document.createElement('div');
    fields.className = 'drawer-fields';

    const dateInput = document.createElement('input');
    dateInput.type = 'text';
    dateInput.placeholder = '日期，如 2026.12.25';
    dateInput.value = photo.date || '';
    dateInput.addEventListener('change', () => {
      photo.date = dateInput.value.trim();
      savePhotos(photos);
      polaroids.buildFromPhotos(photos);
    });

    const captionInput = document.createElement('input');
    captionInput.type = 'text';
    captionInput.placeholder = '正面短句（手写体）';
    captionInput.value = photo.caption || '';
    captionInput.addEventListener('change', () => {
      photo.caption = captionInput.value.trim();
      savePhotos(photos);
      polaroids.buildFromPhotos(photos);
    });

    const noteInput = document.createElement('textarea');
    noteInput.rows = 2;
    noteInput.placeholder = '背面悄悄话...';
    noteInput.value = photo.note || '';
    noteInput.addEventListener('change', () => {
      photo.note = noteInput.value.trim();
      savePhotos(photos);
    });

    const actions = document.createElement('div');
    actions.className = 'drawer-item-actions';

    const leftBtns = document.createElement('div');
    const viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'mini-btn';
    viewBtn.textContent = '预览';
    viewBtn.addEventListener('click', () => {
      photoDrawer.classList.add('is-hidden');
      showPolaroidModal(idx);
    });
    leftBtns.appendChild(viewBtn);

    if (idx > 0) {
      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'mini-btn';
      upBtn.textContent = '↑';
      upBtn.title = '上移';
      upBtn.addEventListener('click', () => {
        [photos[idx - 1], photos[idx]] = [photos[idx], photos[idx - 1]];
        syncPhotosToScene(true);
      });
      leftBtns.appendChild(upBtn);
    }

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'mini-btn danger';
    delBtn.textContent = '删除';
    delBtn.addEventListener('click', () => {
      photos.splice(idx, 1);
      syncPhotosToScene(true);
      showToast('已从树上取下', 1600);
    });

    actions.append(leftBtns, delBtn);
    fields.append(dateInput, captionInput, noteInput, actions);
    item.append(thumbWrap, fields);
    drawerPhotoList.appendChild(item);
  });
}

async function handleUploadedFiles(fileList) {
  const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
  if (files.length === 0) return;

  const today = new Date();
  const dateStr = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;
  let added = 0;

  for (const file of files) {
    try {
      const dataUrl = await fileToDataUrl(file);
      photos.push({
        id: createPhotoId(),
        image: dataUrl,
        date: dateStr,
        caption: file.name.replace(/\.[^.]+$/, '').slice(0, 18) || '新的冬日回忆',
        note: '这是新挂上圣诞树的一张回忆，点击左侧即可随时修改想写的话。',
      });
      added++;
    } catch (err) {
      console.warn(err);
    }
  }

  if (added > 0) {
    syncPhotosToScene(true);
    showToast(`已成功挂上 ${added} 张新照片`, 2400);
  }
}

inputUploadPhotos.addEventListener('change', (e) => {
  handleUploadedFiles(e.target.files);
  inputUploadPhotos.value = '';
});

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('is-dragover');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('is-dragover'));
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('is-dragover');
  handleUploadedFiles(e.dataTransfer.files);
});

btnOpenDrawer.addEventListener('click', () => {
  photoDrawer.classList.remove('is-hidden');
  bgPopover.classList.add('is-hidden');
  musicPopover.classList.add('is-hidden');
});
btnCloseDrawer.addEventListener('click', () => {
  photoDrawer.classList.add('is-hidden');
});
btnResetPhotos.addEventListener('click', async () => {
  photos = await resetPhotosToDefaults();
  syncPhotosToScene(false);
  showToast('已恢复默认示例回忆', 2000);
});
btnExportJson.addEventListener('click', () => {
  exportPhotosJson(photos);
  showToast('已导出 photos.json', 2200);
});

// Raycasting for Star Topper, Polaroids, and Hero Gift Box
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

function updatePointer(e) {
  const rect = sceneApi.renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function hitTestInteractive(e) {
  updatePointer(e);
  raycaster.setFromCamera(pointer, sceneApi.camera);
  const targets = [
    tree.starHitMesh,
    ...decorations.giftHitMeshes,
    ...polaroids.getHitMeshes(),
  ];
  const hits = raycaster.intersectObjects(targets, false);
  return hits.length > 0 ? hits[0].object : null;
}

// Ensure clicks on UI chrome never trigger 3D raycasting beneath
function isAnyOverlayOpen() {
  return (
    focusedPhotoIndex !== -1 ||
    !letterModal.classList.contains('is-hidden') ||
    !photoDrawer.classList.contains('is-hidden') ||
    !bgPopover.classList.contains('is-hidden') ||
    !musicPopover.classList.contains('is-hidden')
  );
}

[controlDock, bgPopover, musicPopover, photoDrawer, polaroidModal, letterModal, lightCtaWrap].forEach((el) => {
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  el.addEventListener('pointerup', (e) => e.stopPropagation());
});

sceneApi.renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.target !== sceneApi.renderer.domElement) return;
  pointerDownPos = { x: e.clientX, y: e.clientY };
  // Cancel camera tween if user manually drags
  if (camTween && focusedPhotoIndex === -1) {
    camTween = null;
  }
});

sceneApi.renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.target !== sceneApi.renderer.domElement || isAnyOverlayOpen()) {
    hoveredPolaroidIndex = -1;
    isGiftHovered = false;
    return;
  }
  const hit = hitTestInteractive(e);
  hoveredPolaroidIndex = -1;
  isGiftHovered = false;
  if (hit) {
    sceneApi.renderer.domElement.style.cursor = 'pointer';
    if (hit.userData.type === 'polaroid') {
      hoveredPolaroidIndex = hit.userData.index;
    } else if (hit.userData.type === 'gift') {
      isGiftHovered = true;
    }
  } else {
    sceneApi.renderer.domElement.style.cursor = 'grab';
  }
});

sceneApi.renderer.domElement.addEventListener('pointerup', (e) => {
  if (e.target !== sceneApi.renderer.domElement || isAnyOverlayOpen()) return;
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist > 6) return; // was an orbit drag, not a tap/click

  const hit = hitTestInteractive(e);
  if (!hit) return;

  if (hit.userData.type === 'star') {
    if (!litStarted) {
      igniteTree();
    } else {
      showToast('愿这颗星星一直照亮我们的冬天', 2200);
    }
  } else if (hit.userData.type === 'polaroid') {
    if (!litStarted) igniteTree();
    showPolaroidModal(hit.userData.index);
  } else if (hit.userData.type === 'gift') {
    if (!litStarted) igniteTree();
    openLetterModal();
  }
});

// Resize listener
window.addEventListener('resize', () => {
  sceneApi.resize();
});

// Animation Loop
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  // Progress the bottom-to-top lighting ritual smoothly over ~3.2s
  if (litProgress !== litTarget) {
    const step = dt / 3.2;
    litProgress = litTarget > litProgress ? Math.min(litTarget, litProgress + step) : Math.max(litTarget, litProgress - step);
  }

  // Smooth camera focus tween
  if (camTween) {
    camTween.progress = Math.min(1, camTween.progress + dt / camTween.duration);
    const k = easeOutCubic(camTween.progress);
    sceneApi.camera.position.lerpVectors(camTween.startPos, camTween.endPos, k);
    sceneApi.controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, k);
    if (camTween.progress >= 1) camTween = null;
  }

  const audioEnergy = audioEngine.update(dt, elapsed);
  sceneApi.controls.update();
  sceneApi.update(dt, elapsed, litProgress, audioEnergy);
  tree.update(dt, elapsed, litProgress, audioEnergy);
  decorations.update(dt, elapsed, litProgress, audioEnergy, isGiftHovered);
  polaroids.update(dt, elapsed, litProgress, hoveredPolaroidIndex, focusedPhotoIndex);
  snow.update(dt, elapsed, litProgress);
  sceneApi.render();
}

// Bootstrap
(async function init() {
  photos = await loadPhotos();
  syncPhotosToScene(false);

  // Repaint Polaroid captions once handwritten webfonts finish loading
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      polaroids.refreshCaptions();
    });
  }

  animate();
})();
