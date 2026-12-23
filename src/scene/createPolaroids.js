import * as THREE from 'three';
import { TREE_BASE_Y, TREE_HEIGHT, getTreeRadiusAt } from './createTree.js';

const CARD_W = 0.62;
const CARD_H = 0.76;
const CARD_D = 0.022;
const STRING_LEN = 0.24;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const ir = iw / ih;
  const tr = w / h;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;
  if (ir > tr) {
    sw = ih * tr;
    sx = (iw - sw) / 2;
  } else {
    sh = iw / tr;
    sy = (ih - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function truncateText(ctx, text, maxWidth) {
  if (!text) return '';
  if (ctx.measureText(text).width <= maxWidth) return text;
  let str = text;
  while (str.length > 1 && ctx.measureText(`${str}…`).width > maxWidth) {
    str = str.slice(0, -1);
  }
  return `${str}…`;
}

function paintPolaroidFront(canvas, photo, img) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d');

  // Warm ivory paper background
  ctx.fillStyle = '#f8f4ec';
  ctx.fillRect(0, 0, W, H);

  // Subtle paper vignette / texture tint
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
  grad.addColorStop(1, 'rgba(220, 206, 186, 0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Photo viewport
  const padX = 32;
  const padTop = 34;
  const photoW = W - padX * 2;
  const photoH = 420;

  // Inner soft photo placeholder backdrop while loading
  ctx.fillStyle = '#1b2638';
  ctx.fillRect(padX, padTop, photoW, photoH);

  if (img) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(padX, padTop, photoW, photoH);
    ctx.clip();
    drawCoverImage(ctx, img, padX, padTop, photoW, photoH);
    // Tiny warm film edge shadow
    const innerShadow = ctx.createRadialGradient(
      W / 2, padTop + photoH / 2, photoW * 0.35,
      W / 2, padTop + photoH / 2, photoW * 0.72
    );
    innerShadow.addColorStop(0, 'rgba(0,0,0,0)');
    innerShadow.addColorStop(1, 'rgba(15,10,5,0.14)');
    ctx.fillStyle = innerShadow;
    ctx.fillRect(padX, padTop, photoW, photoH);
    ctx.restore();
  }

  // Hairline inset frame around photo
  ctx.strokeStyle = 'rgba(120, 102, 82, 0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(padX, padTop, photoW, photoH);

  // Date stamp
  const textCenterY = padTop + photoH;
  ctx.fillStyle = '#9a7a52';
  ctx.font = '500 24px "Cormorant Garamond", "Georgia", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(photo.date || '', W / 2, textCenterY + 46);

  // Handwritten caption
  ctx.fillStyle = '#332922';
  ctx.font = '400 32px "Ma Shan Zheng", "Kaiti SC", "STKaiti", cursive';
  const caption = truncateText(ctx, photo.caption || '', W - 56);
  ctx.fillText(caption, W / 2, textCenterY + 102);

  // Subtle decorative gold dot near eyelet
  ctx.fillStyle = 'rgba(202, 162, 84, 0.55)';
  ctx.beginPath();
  ctx.arc(W / 2, 16, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function createBackTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#efe9dc';
  ctx.fillRect(0, 0, 256, 320);

  ctx.strokeStyle = 'rgba(164, 132, 86, 0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 220, 284);

  // Minimalist gold wax heart seal
  ctx.fillStyle = 'rgba(176, 82, 88, 0.55)';
  ctx.font = '40px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('♥', 128, 148);

  ctx.fillStyle = 'rgba(130, 108, 82, 0.55)';
  ctx.font = 'italic 18px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('for you', 128, 192);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPolaroidGallery() {
  const group = new THREE.Group();
  group.name = 'PolaroidGallery';

  const cardGeo = new THREE.BoxGeometry(CARD_W, CARD_H, CARD_D);
  const sideMat = new THREE.MeshStandardMaterial({
    color: '#ede6d8',
    roughness: 0.9,
    metalness: 0.02,
  });
  const backMat = new THREE.MeshStandardMaterial({
    map: createBackTexture(),
    roughness: 0.92,
    metalness: 0.02,
  });
  const stringMat = new THREE.MeshStandardMaterial({
    color: '#d8b062',
    roughness: 0.35,
    metalness: 0.85,
  });
  const ringGeo = new THREE.TorusGeometry(0.036, 0.008, 6, 16);
  const stringGeo = new THREE.CylinderGeometry(0.006, 0.006, STRING_LEN, 6);
  const clipGeo = new THREE.BoxGeometry(0.085, 0.09, 0.056);
  const clipMat = new THREE.MeshStandardMaterial({ color: '#c8a15e', roughness: 0.42, metalness: 0.65 });
  const hitGeo = new THREE.BoxGeometry(CARD_W + 0.14, CARD_H + 0.14, 0.16);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  let entries = [];
  let hitMeshes = [];

  function clearAll() {
    entries.forEach((e) => {
      e.frontTex.dispose();
      e.frontMat.dispose();
      group.remove(e.pivot);
    });
    entries = [];
    hitMeshes = [];
  }

  function buildFromPhotos(photos = []) {
    clearAll();
    const count = photos.length;
    if (count === 0) return;

    // Distribute gracefully in a golden spiral around the tree canopy
    const goldenAngle = 2.39996;
    const startAngle = -0.35; // ensure first memory faces front right/center nicely

    photos.forEach((photo, i) => {
      const ratio = count === 1 ? 0.5 : i / (count - 1);
      // Bottom-to-top gentle distribution, avoiding very base and very tip
      const t = 0.15 + ratio * 0.65;
      const y = TREE_BASE_Y + t * TREE_HEIGHT;
      // Hang Polaroids cleanly outside the outer Nordmann fir tips so zero clipping occurs
      const radius = getTreeRadiusAt(y) + 0.32 + (i % 2 === 0 ? 0.05 : 0);
      const angle = startAngle + i * goldenAngle;

      // Pivot positioned at the branch hanging hook so sway rotates realistically
      const pivot = new THREE.Group();
      pivot.position.set(
        Math.cos(angle) * radius,
        y + STRING_LEN * 0.5 + CARD_H * 0.3,
        Math.sin(angle) * radius
      );
      // Face outward along the radial vector
      const outwardAngle = Math.atan2(pivot.position.x, pivot.position.z);
      pivot.rotation.y = outwardAngle;

      // Gold hanging string
      const strMesh = new THREE.Mesh(stringGeo, stringMat);
      strMesh.position.y = -STRING_LEN / 2;
      pivot.add(strMesh);

      // Tiny brass hanging ring + miniature wooden-gold clip clasping the top edge
      const ring = new THREE.Mesh(ringGeo, stringMat);
      ring.position.y = -STRING_LEN;
      pivot.add(ring);

      const clip = new THREE.Mesh(clipGeo, clipMat);
      clip.position.set(0, -STRING_LEN - 0.036, 0.008);
      pivot.add(clip);

      // Front Polaroid canvas texture
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 640;
      paintPolaroidFront(canvas, photo, null);

      const frontTex = new THREE.CanvasTexture(canvas);
      frontTex.colorSpace = THREE.SRGBColorSpace;
      frontTex.anisotropy = 4;

      const frontMat = new THREE.MeshStandardMaterial({
        map: frontTex,
        emissiveMap: frontTex,
        emissive: new THREE.Color('#fff5e4'),
        emissiveIntensity: 0.14,
        roughness: 0.88,
        metalness: 0.02,
      });

      const mats = [sideMat, sideMat, sideMat, sideMat, frontMat, backMat];
      const cardMesh = new THREE.Mesh(cardGeo, mats);
      cardMesh.position.y = -STRING_LEN - CARD_H / 2;
      // Gentle resting tilt matching tree cone slope so Polaroid sits naturally
      cardMesh.rotation.x = -0.11;
      cardMesh.castShadow = true;
      cardMesh.receiveShadow = true;
      pivot.add(cardMesh);

      // Invisible generous hit target for easy click/tap on both desktop & mobile
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.copy(cardMesh.position);
      hitMesh.rotation.copy(cardMesh.rotation);
      hitMesh.userData = {
        type: 'polaroid',
        index: i,
        photoId: photo.id,
      };
      pivot.add(hitMesh);
      hitMeshes.push(hitMesh);

      // Slight random natural tilt Z for charming handmade feel
      const restTiltZ = ((i % 3) - 1) * 0.055;
      pivot.rotation.z = restTiltZ;

      const entry = {
        photo,
        index: i,
        pivot,
        cardMesh,
        canvas,
        frontTex,
        frontMat,
        hitMesh,
        restTiltZ,
        swayPhase: i * 1.37,
        swaySpeed: 0.85 + (i % 4) * 0.18,
        currentScale: 1,
        loadedImg: null,
        t,
      };
      entries.push(entry);
      group.add(pivot);

      // Async load actual image and repaint texture sharply
      if (photo.image) {
        loadImage(photo.image)
          .then((img) => {
            if (!entries.includes(entry)) return;
            entry.loadedImg = img;
            paintPolaroidFront(entry.canvas, entry.photo, img);
            entry.frontTex.needsUpdate = true;
          })
          .catch((err) => {
            console.warn('[Polaroids] Failed to load photo:', photo.image, err);
          });
      }
    });
  }

  /**
   * Repaint Polaroid text once custom web fonts finish loading so handwriting renders accurately.
   */
  function refreshCaptions() {
    entries.forEach((entry) => {
      paintPolaroidFront(entry.canvas, entry.photo, entry.loadedImg);
      entry.frontTex.needsUpdate = true;
    });
  }

  function update(dt, elapsed, litProgress, hoveredIndex = -1, focusedIndex = -1) {
    entries.forEach((e) => {
      const isHovered = e.index === hoveredIndex;
      const isFocused = e.index === focusedIndex;

      // Gentle breeze sway around top hook pivot (slow down while focused/hovered)
      const swayAmp = isFocused || isHovered ? 0.012 : 0.052;
      e.pivot.rotation.z = e.restTiltZ + Math.sin(elapsed * e.swaySpeed + e.swayPhase) * swayAmp;
      e.cardMesh.rotation.x = -0.11 + Math.cos(elapsed * (e.swaySpeed * 0.7) + e.swayPhase) * (swayAmp * 0.45);

      // Scale pop on hover
      const targetScale = isFocused ? 1.12 : isHovered ? 1.14 : 1.0;
      e.currentScale += (targetScale - e.currentScale) * Math.min(1, dt * 10);
      e.cardMesh.scale.setScalar(e.currentScale);

      // Soft internal paper warmth when lit so photos look luminous against dark pine without blooming
      const lit = THREE.MathUtils.smoothstep(litProgress, Math.max(0, e.t * 0.7), Math.min(1, e.t * 0.7 + 0.25));
      const targetEmissive = isHovered || isFocused ? 0.42 : 0.08 + lit * 0.24;
      e.frontMat.emissiveIntensity += (targetEmissive - e.frontMat.emissiveIntensity) * Math.min(1, dt * 8);
    });
  }

  /**
   * Computes an ideal world-space camera position & lookAt target facing straight onto Polaroid #index.
   */
  function getFocusTransform(index) {
    const e = entries[index];
    if (!e) return null;

    group.updateMatrixWorld(true);
    const cardWorldPos = new THREE.Vector3();
    e.cardMesh.getWorldPosition(cardWorldPos);

    const outward = new THREE.Vector3(cardWorldPos.x, 0, cardWorldPos.z).normalize();
    const camPos = cardWorldPos
      .clone()
      .addScaledVector(outward, 2.35)
      .add(new THREE.Vector3(0, 0.08, 0));

    return {
      cameraPosition: camPos,
      target: cardWorldPos.clone(),
    };
  }

  return {
    group,
    getHitMeshes: () => hitMeshes,
    buildFromPhotos,
    refreshCaptions,
    update,
    getFocusTransform,
    getCount: () => entries.length,
  };
}
