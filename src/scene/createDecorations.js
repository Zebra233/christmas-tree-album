import * as THREE from 'three';
import { TREE_BASE_Y, TREE_TOP_Y, TREE_HEIGHT, getTreeRadiusAt } from './createTree.js';

function createSoftDotTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,240,196,0.72)');
  grad.addColorStop(1, 'rgba(255,210,120,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGiftBox({ w, h, d, boxColor, ribbonColor, isHero = false }) {
  const group = new THREE.Group();

  const boxMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(boxColor),
    roughness: isHero ? 0.36 : 0.48,
    metalness: isHero ? 0.14 : 0.08,
    emissive: isHero ? new THREE.Color('#5a1420') : new THREE.Color('#000000'),
    emissiveIntensity: isHero ? 0.25 : 0,
  });

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(ribbonColor),
    roughness: 0.28,
    metalness: 0.72,
    emissive: isHero ? new THREE.Color('#c8923a') : new THREE.Color('#000000'),
    emissiveIntensity: isHero ? 0.18 : 0,
  });

  // Main box body
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Lid slightly wider for realistic wrapped feel
  const lidH = h * 0.22;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, lidH, d + 0.05), boxMat);
  lid.position.y = h - lidH / 2 + 0.015;
  lid.castShadow = true;
  lid.receiveShadow = true;
  group.add(lid);

  // Crossed satin ribbons
  const rw = Math.min(w, d) * 0.16;
  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.065, h + 0.03, rw), ribbonMat);
  rib1.position.y = h / 2 + 0.012;
  group.add(rib1);

  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(rw, h + 0.03, d + 0.065), ribbonMat);
  rib2.position.y = h / 2 + 0.012;
  group.add(rib2);

  // Sculpted double loop bow on top
  const bowGroup = new THREE.Group();
  bowGroup.position.y = h + 0.04;
  const loopGeo = new THREE.TorusGeometry(Math.min(w, d) * 0.16, rw * 0.34, 8, 20);
  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    loop.rotation.y = a;
    loop.rotation.x = 0.72;
    loop.position.set(Math.cos(a) * rw * 0.55, rw * 0.35, Math.sin(a) * rw * 0.55);
    bowGroup.add(loop);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(rw * 0.52, 10, 10), ribbonMat);
  knot.position.y = rw * 0.25;
  bowGroup.add(knot);
  group.add(bowGroup);

  return { group, boxMat, ribbonMat };
}

export function createDecorations(initialTheme, isMobile) {
  const group = new THREE.Group();
  group.name = 'Decorations';

  // Deterministic pseudo-random generator
  let seed = 9301;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 1. Two graceful spiral garland wires + instanced glowing fairy lights
  const bulbMeta = [];
  const wireMat = new THREE.MeshStandardMaterial({
    color: '#112217',
    roughness: 0.9,
    metalness: 0.1,
  });

  const strands = 2;
  const bulbsPerStrand = isMobile ? 76 : 122;

  for (let s = 0; s < strands; s++) {
    const curvePts = [];
    const totalTurns = 5.4;
    const phaseOffset = s * Math.PI;
    const steps = 110;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = THREE.MathUtils.lerp(TREE_BASE_Y + 0.18, TREE_TOP_Y - 0.18, t);
      const r = getTreeRadiusAt(y) + 0.09 + Math.sin(t * Math.PI * 10) * 0.03;
      const angle = t * Math.PI * 2 * totalTurns + phaseOffset;
      const sag = Math.sin(t * Math.PI * totalTurns * 2) * 0.035;
      curvePts.push(new THREE.Vector3(Math.cos(angle) * r, y + sag, Math.sin(angle) * r));
    }

    const curve = new THREE.CatmullRomCurve3(curvePts);
    const tubeGeo = new THREE.TubeGeometry(curve, isMobile ? 84 : 130, 0.012, 5, false);
    group.add(new THREE.Mesh(tubeGeo, wireMat));

    for (let b = 0; b < bulbsPerStrand; b++) {
      const t = b / (bulbsPerStrand - 1);
      const pt = curve.getPoint(t);
      const jitter = 0.04;
      pt.x += (rand() - 0.5) * jitter;
      pt.y += (rand() - 0.5) * jitter;
      pt.z += (rand() - 0.5) * jitter;
      bulbMeta.push({
        pos: pt,
        t,
        phase: rand() * Math.PI * 2,
        speed: 1.5 + rand() * 2.2,
        isPrimary: rand() > 0.34,
        scale: 0.78 + rand() * 0.45,
      });
    }
  }

  // Extra scattered twinkle bulbs tucked deep inside the outer foliage
  const accentBulbs = isMobile ? 28 : 54;
  for (let i = 0; i < accentBulbs; i++) {
    const t = Math.pow(rand(), 0.92);
    const y = THREE.MathUtils.lerp(TREE_BASE_Y + 0.2, TREE_TOP_Y - 0.32, t);
    const r = getTreeRadiusAt(y) * (0.94 + rand() * 0.14);
    const a = rand() * Math.PI * 2;
    bulbMeta.push({
      pos: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r),
      t,
      phase: rand() * Math.PI * 2,
      speed: 1.8 + rand() * 2.6,
      isPrimary: rand() > 0.4,
      scale: 0.7 + rand() * 0.5,
    });
  }

  const bulbGeo = new THREE.SphereGeometry(0.042, 8, 8);
  const bulbMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false, // HDR instanceColor selectively triggers Bloom
  });
  const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbMeta.length);
  const dummy = new THREE.Object3D();
  bulbMeta.forEach((b, i) => {
    dummy.position.copy(b.pos);
    dummy.scale.setScalar(b.scale);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(i, dummy.matrix);
  });
  bulbInst.instanceMatrix.needsUpdate = true;
  group.add(bulbInst);

  // 2. Metallic Christmas baubles with tiny brass caps
  const baubleCount = isMobile ? 38 : 58;
  const baubleGeo = new THREE.SphereGeometry(0.115, 18, 16);
  const capGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.045, 10);
  const baubleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.78,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: '#d9ae5a',
    roughness: 0.3,
    metalness: 0.88,
  });
  const baubleInst = new THREE.InstancedMesh(baubleGeo, baubleMat, baubleCount);
  const capInst = new THREE.InstancedMesh(capGeo, capMat, baubleCount);
  baubleInst.castShadow = !isMobile;

  const baubleColorIndices = [];
  for (let i = 0; i < baubleCount; i++) {
    const t = 0.06 + (i / baubleCount) * 0.84;
    const y = TREE_BASE_Y + t * TREE_HEIGHT;
    const r = getTreeRadiusAt(y) * (0.86 + rand() * 0.14);
    const angle = i * 2.39996 + rand() * 0.35; // golden angle spacing
    const s = 0.72 + (1 - t * 0.45) * (0.45 + rand() * 0.35);

    const bx = Math.cos(angle) * r;
    const bz = Math.sin(angle) * r;
    dummy.position.set(bx, y, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    baubleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, y + 0.115 * s, bz);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    capInst.setMatrixAt(i, dummy.matrix);

    baubleColorIndices.push(i % initialTheme.baubleColors.length);
  }
  baubleInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;

  const tmpColor = new THREE.Color();
  function applyBaublePalette(palette) {
    baubleColorIndices.forEach((ci, idx) => {
      tmpColor.set(palette[ci % palette.length]);
      baubleInst.setColorAt(idx, tmpColor);
    });
    if (baubleInst.instanceColor) baubleInst.instanceColor.needsUpdate = true;
  }
  applyBaublePalette(initialTheme.baubleColors);

  group.add(baubleInst);
  group.add(capInst);

  // 3. Wrapped Gift Boxes around the base (including interactive hero Love Letter box!)
  const giftsGroup = new THREE.Group();
  const giftSpecs = [
    { x: 0.95, z: 1.95, w: 0.78, h: 0.56, d: 0.66, rot: 0.35, boxColor: '#8f1f2f', ribbonColor: '#e2bd70', isHero: true },
    { x: -1.15, z: 1.65, w: 0.72, h: 0.48, d: 0.72, rot: -0.4, boxColor: '#1d4738', ribbonColor: '#e4c37b' },
    { x: -0.18, z: 2.02, w: 0.52, h: 0.38, d: 0.52, rot: 0.18, boxColor: '#e8decb', ribbonColor: '#9c2434' },
    { x: 1.88, z: 0.95, w: 0.68, h: 0.64, d: 0.62, rot: -0.62, boxColor: '#253c59', ribbonColor: '#d9ae58' },
    { x: -1.95, z: 0.48, w: 0.64, h: 0.42, d: 0.54, rot: 0.55, boxColor: '#7a2534', ribbonColor: '#f2e6cf' },
    { x: 1.38, z: -1.48, w: 0.74, h: 0.52, d: 0.68, rot: 0.25, boxColor: '#204237', ribbonColor: '#c94c5b' },
    { x: -0.95, z: -1.62, w: 0.68, h: 0.58, d: 0.56, rot: -0.32, boxColor: '#dfd3be', ribbonColor: '#c89b44' },
    { x: 0.15, z: -1.95, w: 0.54, h: 0.36, d: 0.54, rot: 0.48, boxColor: '#6d1d29', ribbonColor: '#e2bf74' },
  ];

  let heroGiftGroup = null;
  let heroGiftHalo = null;
  const giftHitMeshes = [];

  giftSpecs.forEach((spec) => {
    const built = createGiftBox(spec);
    built.group.position.set(spec.x, 0, spec.z);
    built.group.rotation.y = spec.rot;

    if (spec.isHero) {
      heroGiftGroup = built.group;
      // Glowing pulse halo under hero gift so it subtly invites clicking
      const haloGeo = new THREE.PlaneGeometry(1.75, 1.75);
      haloGeo.rotateX(-Math.PI / 2);
      heroGiftHalo = new THREE.Mesh(
        haloGeo,
        new THREE.MeshBasicMaterial({
          map: createSoftDotTexture(),
          color: new THREE.Color(initialTheme.starGlow),
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      heroGiftHalo.position.set(spec.x, 0.03, spec.z);
      giftsGroup.add(heroGiftHalo);

      // Slightly padded hit box for effortless click/tap
      const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(spec.w + 0.35, spec.h + 0.4, spec.d + 0.35),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = (spec.h + 0.2) / 2;
      hitMesh.userData = { type: 'gift' };
      built.group.add(hitMesh);
      giftHitMeshes.push(hitMesh);
    }

    giftsGroup.add(built.group);
  });
  group.add(giftsGroup);

  // 4. Floating golden stardust spiral rising delicately around the tree
  const dustCount = isMobile ? 60 : 120;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustAngles = new Float32Array(dustCount);
  const dustHeights = new Float32Array(dustCount);
  const dustSpeeds = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustAngles[i] = rand() * Math.PI * 2;
    dustHeights[i] = rand() * (TREE_TOP_Y + 0.6);
    dustSpeeds[i] = 0.22 + rand() * 0.28;
    const r = getTreeRadiusAt(dustHeights[i]) + 0.5 + rand() * 0.7;
    dustPositions[i * 3] = Math.cos(dustAngles[i]) * r;
    dustPositions[i * 3 + 1] = dustHeights[i];
    dustPositions[i * 3 + 2] = Math.sin(dustAngles[i]) * r;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    map: createSoftDotTexture(),
    color: new THREE.Color(initialTheme.lightWarm),
    size: isMobile ? 0.14 : 0.12,
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const stardust = new THREE.Points(dustGeo, dustMat);
  group.add(stardust);

  // Smooth theme interpolation state
  const currentWarm = new THREE.Color(initialTheme.lightWarm);
  const currentSec = new THREE.Color(initialTheme.lightSecondary);
  const targetWarm = new THREE.Color(initialTheme.lightWarm);
  const targetSec = new THREE.Color(initialTheme.lightSecondary);
  const targetDust = new THREE.Color(initialTheme.lightWarm);
  const targetHalo = new THREE.Color(initialTheme.starGlow);
  const dimColor = new THREE.Color('#23324f');
  const outColor = new THREE.Color();

  function setTheme(theme) {
    targetWarm.set(theme.lightWarm);
    targetSec.set(theme.lightSecondary);
    targetDust.set(theme.lightWarm);
    targetHalo.set(theme.starGlow);
    applyBaublePalette(theme.baubleColors);
  }

  function update(dt, elapsed, litProgress, audioEnergy, isGiftHovered) {
    const k = Math.min(1, dt * 4);
    currentWarm.lerp(targetWarm, k);
    currentSec.lerp(targetSec, k);
    dustMat.color.lerp(targetDust, k);
    if (heroGiftHalo) heroGiftHalo.material.color.lerp(targetHalo, k);

    // Update every fairy bulb color with bottom->top lighting wave + twinkle + audio pulse
    for (let i = 0; i < bulbMeta.length; i++) {
      const b = bulbMeta[i];
      // Sweep threshold spans 0.0 -> 0.85 so bulbs finish lighting slightly before star topper bursts
      const bulbLit = THREE.MathUtils.smoothstep(litProgress, b.t * 0.72, b.t * 0.72 + 0.18);
      const twinkle = 0.78 + 0.22 * Math.sin(elapsed * b.speed + b.phase);
      const beatBoost = 1 + audioEnergy * 0.42 * bulbLit;

      const baseCol = b.isPrimary ? currentWarm : currentSec;
      outColor.copy(dimColor).lerp(baseCol, bulbLit);
      // Push intensity > 1.0 when lit to trigger selective Bloom cleanly
      const hdr = THREE.MathUtils.lerp(0.32, 1.85, bulbLit) * twinkle * beatBoost;
      outColor.multiplyScalar(hdr);
      bulbInst.setColorAt(i, outColor);
    }
    if (bulbInst.instanceColor) bulbInst.instanceColor.needsUpdate = true;

    // Gentle upward stardust drift
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      dustHeights[i] += dustSpeeds[i] * dt;
      dustAngles[i] += dt * (0.28 + (i % 3) * 0.08);
      if (dustHeights[i] > TREE_TOP_Y + 0.8) dustHeights[i] = 0.15;
      const r = getTreeRadiusAt(Math.min(TREE_TOP_Y, Math.max(TREE_BASE_Y, dustHeights[i]))) + 0.48 + ((i % 7) * 0.12);
      const idx = i * 3;
      dArr[idx] = Math.cos(dustAngles[i]) * r;
      dArr[idx + 1] = dustHeights[i];
      dArr[idx + 2] = Math.sin(dustAngles[i]) * r;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = 0.08 + litProgress * (0.58 + audioEnergy * 0.22);

    // Subtle inviting pulse + hover lift on hero Love Letter gift box
    if (heroGiftGroup && heroGiftHalo) {
      const targetScale = isGiftHovered ? 1.09 : 1 + Math.sin(elapsed * 2.2) * 0.018;
      heroGiftGroup.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), Math.min(1, dt * 10));
      heroGiftHalo.material.opacity = (isGiftHovered ? 0.72 : 0.34 + 0.16 * Math.sin(elapsed * 2.4)) * (0.45 + 0.55 * litProgress);
      const hs = isGiftHovered ? 1.18 : 0.96 + 0.08 * Math.sin(elapsed * 2.4);
      heroGiftHalo.scale.set(hs, hs, 1);
    }
  }

  return {
    group,
    giftHitMeshes,
    setTheme,
    update,
  };
}
