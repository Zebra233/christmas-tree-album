import * as THREE from 'three';
import { TREE_BASE_Y, TREE_HEIGHT, getTreeRadiusAt } from './createTree.js';

const CARD_W = 0.60;
const CARD_H = 0.74;
const CARD_D = 0.022;
const CARD_TILT_X = -0.39; // closely matches Nordmann fir slope so entire card hugs foliage naturally
const HOOK_DROP = 0.14; // short crisp cord drop so photos hang seamlessly off outer pine tips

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
    color: '#e5be6d',
    roughness: 0.30,
    metalness: 0.88,
  });
  const twigMat = new THREE.MeshStandardMaterial({
    color: '#462e1e',
    roughness: 0.92,
    metalness: 0.0,
  });
  const ringGeo = new THREE.TorusGeometry(0.032, 0.008, 6, 16);
  const hookPinGeo = new THREE.TorusGeometry(0.026, 0.007, 6, 14);
  const clipGeo = new THREE.BoxGeometry(0.088, 0.084, 0.052);
  const clipMat = new THREE.MeshStandardMaterial({ color: '#d0a75f', roughness: 0.36, metalness: 0.72 });
  const hitGeo = new THREE.BoxGeometry(CARD_W + 0.14, CARD_H + 0.14, 0.16);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  // Living botanical fir sprig tucked onto every Polaroid's mount twig so even side-profile views
  // show photos hanging organically from real evergreen needle tips (never a bare fishing-rod stick!)
  const sprigLoader = new THREE.TextureLoader();
  const sprigTex = sprigLoader.load('./textures/fir-spray-main.png');
  sprigTex.colorSpace = THREE.SRGBColorSpace;
  sprigTex.wrapS = THREE.ClampToEdgeWrapping;
  sprigTex.wrapT = THREE.ClampToEdgeWrapping;
  const sprigMat = new THREE.MeshStandardMaterial({
    map: sprigTex,
    alphaTest: 0.28,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.80,
    metalness: 0.0,
    envMapIntensity: 0.12,
    color: new THREE.Color('#dce8d6'),
    emissive: new THREE.Color('#0c2212'),
    emissiveIntensity: 0.28,
  });
  const sprigGeo = new THREE.PlaneGeometry(0.46, 0.56, 2, 2);
  sprigGeo.translate(0, 0.28, 0);
  {
    const sp = sprigGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const px = sp.getX(i);
      const py = sp.getY(i);
      const v = py / 0.56;
      const cup = -Math.abs(px) * 0.18;
      const droop = Math.sin(v * Math.PI * 0.82) * 0.06;
      sp.setZ(i, cup + droop);
    }
    sprigGeo.computeVertexNormals();
  }

  let entries = [];
  let hitMeshes = [];

  function clearAll() {
    entries.forEach((e) => {
      e.frontTex.dispose();
      e.frontMat.dispose();
      e.cordGeo?.dispose();
      e.twigGeo?.dispose();
      group.remove(e.mountGroup);
    });
    entries = [];
    hitMeshes = [];
  }

  function buildFromPhotos(photos = []) {
    clearAll();
    const count = photos.length;
    if (count === 0) return;

    const goldenAngle = 2.39996;
    const startAngle = -0.35;
    const halfCos = (CARD_H * 0.5) * Math.cos(CARD_TILT_X);
    const halfSin = (CARD_H * 0.5) * Math.sin(-CARD_TILT_X);

    photos.forEach((photo, i) => {
      const ratio = count === 1 ? 0.5 : i / (count - 1);
      const t = 0.16 + ratio * 0.62;
      const y = TREE_BASE_Y + t * TREE_HEIGHT;
      const angle = startAngle + i * goldenAngle;
      const dirX = Math.cos(angle);
      const dirZ = Math.sin(angle);

      // Compute exact heights of Polaroid top edge and branch hook above it
      const yTop = y + halfCos;
      const anchorY = yTop + HOOK_DROP;

      // Embed twig deeply inside canopy, wrap it in a real lush fir sprig right out to the hook,
      // and hang Polaroid neatly from a short natural cord clear of all needles!
      const anchorR = Math.max(0.14, getTreeRadiusAt(anchorY) - 0.36);
      const hookR = getTreeRadiusAt(anchorY) + 0.18;
      const cardTopR = getTreeRadiusAt(yTop) + 0.28 + (i % 2 === 0 ? 0.015 : 0);

      // Non-swaying branch mount group positioned at the embedded twig root
      const mountGroup = new THREE.Group();
      mountGroup.position.set(dirX * anchorR, anchorY, dirZ * anchorR);
      mountGroup.rotation.y = Math.atan2(dirX, dirZ);

      // Local Z offset of brass branch hook & Polaroid top edge
      const hookZ = hookR - anchorR;
      const cardTopZ = cardTopR - anchorR;

      // 1. Subtle woody twig + lush green botanical pine sprig carrying the brass hook
      const twigPts = [
        new THREE.Vector3(0, 0.02, -0.08),
        new THREE.Vector3(0, 0.008, hookZ * 0.52),
        new THREE.Vector3(0, 0, hookZ + 0.01),
      ];
      const twigGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(twigPts), 6, 0.012, 5, false);
      mountGroup.add(new THREE.Mesh(twigGeo, twigMat));

      const mountSprig = new THREE.Mesh(sprigGeo, sprigMat);
      mountSprig.position.set(0, 0.015, 0.04);
      mountSprig.rotation.set(1.42, 0, 0);
      mountSprig.scale.set(0.95, Math.max(0.85, (hookZ + 0.04) / 0.52), 1.0);
      mountGroup.add(mountSprig);

      // Brass eye-hook gripping the pine sprig tip
      const branchHook = new THREE.Mesh(hookPinGeo, stringMat);
      branchHook.position.set(0, -0.01, hookZ);
      branchHook.rotation.y = Math.PI / 2;
      mountGroup.add(branchHook);

      // 2. Swaying pendulum pivot anchored RIGHT AT THE BRASS BRANCH HOOK (0, -0.01, hookZ)
      const pivot = new THREE.Group();
      pivot.position.set(0, -0.01, hookZ);
      mountGroup.add(pivot);

      // Relative position of Polaroid top clip inside pivot space
      const clipRelX = 0;
      const clipRelY = -HOOK_DROP;
      const clipRelZ = cardTopZ - hookZ;

      // Short natural satin-gold hanging cord tying branch tip straight down to the Polaroid clip
      const cordPts = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, clipRelY * 0.52, clipRelZ * 0.54 + 0.01),
        new THREE.Vector3(clipRelX, clipRelY + 0.015, clipRelZ),
      ];
      const cordGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cordPts), 10, 0.008, 5, false);
      pivot.add(new THREE.Mesh(cordGeo, stringMat));

      // Tiny brass hanging ring + mini clothespin clamping the top edge of the Polaroid
      const ring = new THREE.Mesh(ringGeo, stringMat);
      ring.position.set(clipRelX, clipRelY + 0.012, clipRelZ);
      pivot.add(ring);

      const clip = new THREE.Mesh(clipGeo, clipMat);
      clip.position.set(clipRelX, clipRelY - 0.02, clipRelZ + 0.012);
      clip.rotation.x = CARD_TILT_X;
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
      // Place card center so its top edge sits exactly inside the brass clip!
      cardMesh.position.set(clipRelX, clipRelY - halfCos, clipRelZ + halfSin);
      cardMesh.rotation.x = CARD_TILT_X;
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

      // Subtle charming handmade tilt Z
      const restTiltZ = ((i % 3) - 1) * 0.04;
      pivot.rotation.z = restTiltZ;

      const entry = {
        photo,
        index: i,
        mountGroup,
        pivot,
        cardMesh,
        canvas,
        frontTex,
        frontMat,
        cordGeo,
        twigGeo,
        hitMesh,
        restTiltZ,
        swayPhase: i * 1.37,
        swaySpeed: 0.85 + (i % 4) * 0.18,
        currentScale: 1,
        loadedImg: null,
        t,
      };
      entries.push(entry);
      group.add(mountGroup);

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

      // Gentle breeze sway around the branch hook without swinging backward into branches
      const swayAmp = isFocused || isHovered ? 0.008 : 0.028;
      e.pivot.rotation.z = e.restTiltZ + Math.sin(elapsed * e.swaySpeed + e.swayPhase) * swayAmp;
      e.pivot.rotation.x = Math.cos(elapsed * (e.swaySpeed * 0.7) + e.swayPhase) * (swayAmp * 0.25);

      const targetScale = isFocused ? 1.1 : isHovered ? 1.12 : 1.0;
      e.currentScale += (targetScale - e.currentScale) * Math.min(1, dt * 10);
      e.cardMesh.scale.setScalar(e.currentScale);

      const lit = THREE.MathUtils.smoothstep(litProgress, Math.max(0, e.t * 0.7), Math.min(1, e.t * 0.7 + 0.25));
      const targetEmissive = isHovered || isFocused ? 0.42 : 0.08 + lit * 0.24;
      e.frontMat.emissiveIntensity += (targetEmissive - e.frontMat.emissiveIntensity) * Math.min(1, dt * 8);
    });
  }

  /**
   * Computes an ideal world-space camera position looking straight onto the tilted Polaroid face.
   */
  function getFocusTransform(index) {
    const e = entries[index];
    if (!e) return null;

    group.updateMatrixWorld(true);
    const cardWorldPos = new THREE.Vector3();
    const cardWorldQuat = new THREE.Quaternion();
    e.cardMesh.getWorldPosition(cardWorldPos);
    e.cardMesh.getWorldQuaternion(cardWorldQuat);

    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(cardWorldQuat).normalize();
    const camPos = cardWorldPos.clone().addScaledVector(normal, 2.25);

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
