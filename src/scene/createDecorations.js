import * as THREE from 'three';
import { TREE_BASE_Y, TREE_TOP_Y, TREE_HEIGHT, getTreeRadiusAt } from './createTree.js';

function createRng(seed = 93017) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

/**
 * Procedural luxury holiday wrapping paper textures for grounded high-craft gift boxes.
 */
function createGiftPaperTexture(style, baseColor, accentColor) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  if (style === 'tartan') {
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#0c1f17';
    for (let i = 0; i < size; i += 64) {
      ctx.fillRect(i, 0, 22, size);
      ctx.fillRect(0, i, size, 22);
    }
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = accentColor;
    for (let i = 0; i < size; i += 64) {
      ctx.fillRect(i + 38, 0, 3, size);
      ctx.fillRect(0, i + 38, size, 3);
    }
    ctx.globalAlpha = 1;
  } else if (style === 'stars') {
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.72;
    for (let y = 24; y < size; y += 48) {
      for (let x = 24; x < size; x += 48) {
        const ox = (Math.floor(y / 48) % 2) * 24;
        const px = (x + ox) % size;
        ctx.beginPath();
        ctx.moveTo(px, y - 7);
        ctx.lineTo(px + 2, y - 2);
        ctx.lineTo(px + 7, y);
        ctx.lineTo(px + 2, y + 2);
        ctx.lineTo(px, y + 7);
        ctx.lineTo(px - 2, y + 2);
        ctx.lineTo(px - 7, y);
        ctx.lineTo(px - 2, y - 2);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  } else if (style === 'stripes') {
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.38;
    for (let i = 0; i < size; i += 24) {
      ctx.fillRect(i, 0, 6, size);
    }
    ctx.globalAlpha = 1;
  } else if (style === 'diamonds') {
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.42;
    for (let y = 0; y <= size; y += 32) {
      for (let x = 0; x <= size; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x + 16, y);
        ctx.lineTo(x + 32, y + 16);
        ctx.lineTo(x + 16, y + 32);
        ctx.lineTo(x, y + 16);
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Subtle paper grain
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGiftBox({ w, h, d, boxColor, ribbonColor, pattern = 'stripes', isHero = false }) {
  const group = new THREE.Group();

  const paperTex = createGiftPaperTexture(pattern, boxColor, ribbonColor);
  const boxMat = new THREE.MeshStandardMaterial({
    map: paperTex,
    roughness: isHero ? 0.42 : 0.62,
    metalness: isHero ? 0.14 : 0.06,
    emissive: isHero ? new THREE.Color('#471019') : new THREE.Color('#000000'),
    emissiveIntensity: isHero ? 0.22 : 0,
  });

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(ribbonColor),
    roughness: 0.24,
    metalness: 0.68,
    emissive: isHero ? new THREE.Color('#b68032') : new THREE.Color('#000000'),
    emissiveIntensity: isHero ? 0.15 : 0,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const lidH = h * 0.22;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.055, lidH, d + 0.055), boxMat);
  lid.position.y = h - lidH / 2 + 0.015;
  lid.castShadow = true;
  lid.receiveShadow = true;
  group.add(lid);

  const rw = Math.min(w, d) * 0.14;
  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.07, h + 0.03, rw), ribbonMat);
  rib1.position.y = h / 2 + 0.012;
  group.add(rib1);

  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(rw, h + 0.03, d + 0.07), ribbonMat);
  rib2.position.y = h / 2 + 0.012;
  group.add(rib2);

  // Full layered double-tier ribbon bow + drooping ribbon tails
  const bowGroup = new THREE.Group();
  bowGroup.position.y = h + 0.035;
  const loopGeo = new THREE.TorusGeometry(Math.min(w, d) * 0.155, rw * 0.3, 10, 22);
  for (let layer = 0; layer < 2; layer++) {
    const cnt = 4;
    const sc = layer === 0 ? 1.0 : 0.72;
    for (let i = 0; i < cnt; i++) {
      const loop = new THREE.Mesh(loopGeo, ribbonMat);
      const a = (i / cnt) * Math.PI * 2 + (layer === 0 ? Math.PI / 4 : 0);
      loop.rotation.y = a;
      loop.rotation.x = layer === 0 ? 0.85 : 0.52;
      loop.scale.set(sc, sc * 0.75, sc);
      loop.position.set(
        Math.cos(a) * rw * (layer === 0 ? 0.62 : 0.4),
        rw * (layer === 0 ? 0.34 : 0.58),
        Math.sin(a) * rw * (layer === 0 ? 0.62 : 0.4)
      );
      bowGroup.add(loop);
    }
  }
  // Curved ribbon tails falling gently across the front edge of the lid
  for (const side of [-1, 1]) {
    const tailPts = [
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(side * w * 0.16, 0.03, d * 0.25),
      new THREE.Vector3(side * w * 0.22, -0.02, d * 0.54),
      new THREE.Vector3(side * w * 0.25, -lidH * 0.7, d * 0.57),
    ];
    const tailGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), 14, rw * 0.18, 5, false);
    bowGroup.add(new THREE.Mesh(tailGeo, ribbonMat));
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(rw * 0.48, 12, 12), ribbonMat);
  knot.scale.set(1, 0.75, 1);
  knot.position.y = rw * 0.28;
  bowGroup.add(knot);
  group.add(bowGroup);

  // Tiny gold wax seal medallion on the front of the hero Love Letter gift
  if (isHero) {
    const seal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.072, 0.022, 18),
      new THREE.MeshStandardMaterial({ color: '#e2bd6a', roughness: 0.28, metalness: 0.85, emissive: '#a87628', emissiveIntensity: 0.28 })
    );
    seal.rotation.x = Math.PI / 2;
    seal.position.set(0, h * 0.56, d / 2 + 0.028);
    group.add(seal);
  }

  return { group, boxMat, ribbonMat };
}

/**
 * Vintage elongated glass teardrop finial ornament profile.
 */
function createFinialGeometry() {
  const pts = [
    new THREE.Vector2(0.002, -0.17),
    new THREE.Vector2(0.025, -0.11),
    new THREE.Vector2(0.064, -0.03),
    new THREE.Vector2(0.072, 0.03),
    new THREE.Vector2(0.048, 0.09),
    new THREE.Vector2(0.022, 0.12),
    new THREE.Vector2(0.002, 0.125),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

/**
 * Sculpted miniature velvet bow mesh (two angled loops + two downward tails + knot)
 * to pin gracefully around the fir branches like a Parisian boutique tree.
 */
function createVelvetBowGeometry() {
  const group = new THREE.Group();
  const loopGeo = new THREE.TorusGeometry(0.088, 0.024, 8, 18);
  const left = new THREE.Mesh(loopGeo);
  left.position.set(-0.08, 0.015, 0);
  left.rotation.set(0.25, 0.15, 0.35);
  left.scale.set(1.05, 0.68, 0.72);
  group.add(left);

  const right = left.clone();
  right.position.x = 0.08;
  right.rotation.set(0.25, -0.15, -0.35);
  group.add(right);

  const tailGeo = new THREE.BoxGeometry(0.032, 0.18, 0.012);
  const tailL = new THREE.Mesh(tailGeo);
  tailL.position.set(-0.042, -0.095, -0.008);
  tailL.rotation.z = -0.26;
  tailL.rotation.x = 0.12;
  group.add(tailL);

  const tailR = tailL.clone();
  tailR.position.x = 0.042;
  tailR.rotation.z = 0.26;
  group.add(tailR);

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10));
  knot.scale.set(1, 0.85, 0.85);
  group.add(knot);

  return group;
}

export function createDecorations(initialTheme, isMobile) {
  const group = new THREE.Group();
  group.name = 'Decorations';

  const rand = createRng(93017);
  const dummy = new THREE.Object3D();

  // 1. Delicate scalloped Champagne Pearl Beaded Garlands (NO chunky black hoops!)
  const beadPositions = [];
  const swagTiers = 4;
  for (let tier = 0; tier < swagTiers; tier++) {
    const tBase = 0.14 + (tier / (swagTiers - 1)) * 0.60;
    const swagsInRing = Math.max(4, Math.round(7 - tier * 1.0));
    const beadsPerSwag = isMobile ? 12 : 16;

    for (let s = 0; s < swagsInRing; s++) {
      const a0 = (s / swagsInRing) * Math.PI * 2 + tier * 0.4;
      const a1 = ((s + 1) / swagsInRing) * Math.PI * 2 + tier * 0.4;
      for (let b = 0; b < beadsPerSwag; b++) {
        const u = b / beadsPerSwag;
        const a = THREE.MathUtils.lerp(a0, a1, u);
        // Gentle catenary drape dip between anchor branches
        const dip = Math.sin(u * Math.PI) * THREE.MathUtils.lerp(0.24, 0.12, tBase);
        const y = TREE_BASE_Y + tBase * TREE_HEIGHT - dip;
        const r = getTreeRadiusAt(y) + 0.03 + Math.sin(u * Math.PI) * 0.035;
        beadPositions.push({
          pos: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r),
          scale: u < 0.08 || u > 0.92 ? 1.18 : 0.78 + Math.sin(u * Math.PI) * 0.45,
        });
      }
    }
  }
  const beadGeo = new THREE.SphereGeometry(0.025, 6, 5);
  const beadMat = new THREE.MeshStandardMaterial({
    color: '#ebd199',
    roughness: 0.22,
    metalness: 0.9,
  });
  const beadInst = new THREE.InstancedMesh(beadGeo, beadMat, beadPositions.length);
  beadPositions.forEach((b, i) => {
    dummy.position.copy(b.pos);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(b.scale);
    dummy.updateMatrix();
    beadInst.setMatrixAt(i, dummy.matrix);
  });
  beadInst.instanceMatrix.needsUpdate = true;
  group.add(beadInst);

  // 2. Photographic Micro-LED Fairy Lights (nested softly with delicate thin pine wires + shader bokeh halos!)
  const bulbMeta = [];
  const wireMat = new THREE.MeshStandardMaterial({
    color: '#183624',
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.36, // ultra-subtle so zero harsh dark lines cut across the tree
  });

  const strands = 2;
  const bulbsPerStrand = isMobile ? 64 : 96;

  for (let s = 0; s < strands; s++) {
    const curvePts = [];
    const totalTurns = 5.6;
    const phaseOffset = (s / strands) * Math.PI * 2;
    const steps = 80;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = THREE.MathUtils.lerp(TREE_BASE_Y + 0.16, TREE_TOP_Y - 0.18, t);
      const r = getTreeRadiusAt(y) * 1.02 + 0.03 + Math.sin(t * Math.PI * 12) * 0.025;
      const angle = t * Math.PI * 2 * totalTurns + phaseOffset;
      const sag = Math.sin(t * Math.PI * totalTurns * 2) * 0.045;
      curvePts.push(new THREE.Vector3(Math.cos(angle) * r, y + sag, Math.sin(angle) * r));
    }

    const curve = new THREE.CatmullRomCurve3(curvePts);
    const tubeGeo = new THREE.TubeGeometry(curve, isMobile ? 54 : 78, 0.004, 4, false);
    group.add(new THREE.Mesh(tubeGeo, wireMat));

    for (let b = 0; b < bulbsPerStrand; b++) {
      const t = b / (bulbsPerStrand - 1);
      const pt = curve.getPoint(t);
      const jitter = 0.045;
      pt.x += (rand() - 0.5) * jitter;
      pt.y += (rand() - 0.5) * jitter;
      pt.z += (rand() - 0.5) * jitter;
      bulbMeta.push({
        pos: pt,
        t,
        phase: rand() * Math.PI * 2,
        speed: 1.4 + rand() * 2.4,
        temp: rand(),
        scale: 0.8 + rand() * 0.55,
      });
    }
  }

  // Scattered deep interior warm bulbs nestled just inside outer crown
  const innerBulbs = isMobile ? 36 : 64;
  for (let i = 0; i < innerBulbs; i++) {
    const t = Math.pow(rand(), 0.94);
    const y = THREE.MathUtils.lerp(TREE_BASE_Y + 0.22, TREE_TOP_Y - 0.35, t);
    const r = getTreeRadiusAt(y) * (0.86 + rand() * 0.16);
    const a = rand() * Math.PI * 2;
    bulbMeta.push({
      pos: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r),
      t,
      phase: rand() * Math.PI * 2,
      speed: 1.8 + rand() * 2.8,
      temp: rand() * 0.65,
      scale: 0.82 + rand() * 0.52,
    });
  }

  // Crisp luminous micro-LED cores
  const bulbGeo = new THREE.SphereGeometry(0.032, 6, 5);
  const bulbMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  });
  const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbMeta.length);
  bulbMeta.forEach((b, i) => {
    dummy.position.copy(b.pos);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(b.scale);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(i, dummy.matrix);
  });
  bulbInst.instanceMatrix.needsUpdate = true;
  group.add(bulbInst);

  // Additive optical bokeh halo shader sprite at EVERY fairy bulb!
  const haloPos = new Float32Array(bulbMeta.length * 3);
  const haloT = new Float32Array(bulbMeta.length);
  const haloPhase = new Float32Array(bulbMeta.length);
  const haloTemp = new Float32Array(bulbMeta.length);
  const haloSize = new Float32Array(bulbMeta.length);
  bulbMeta.forEach((b, i) => {
    haloPos[i * 3] = b.pos.x;
    haloPos[i * 3 + 1] = b.pos.y;
    haloPos[i * 3 + 2] = b.pos.z;
    haloT[i] = b.t;
    haloPhase[i] = b.phase;
    haloTemp[i] = b.temp;
    haloSize[i] = b.scale;
  });
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
  haloGeo.setAttribute('aTierT', new THREE.BufferAttribute(haloT, 1));
  haloGeo.setAttribute('aPhase', new THREE.BufferAttribute(haloPhase, 1));
  haloGeo.setAttribute('aTemp', new THREE.BufferAttribute(haloTemp, 1));
  haloGeo.setAttribute('aSize', new THREE.BufferAttribute(haloSize, 1));

  const haloUniforms = {
    uTime: { value: 0 },
    uLitProgress: { value: 0 },
    uAudioEnergy: { value: 0 },
    uColorWarm: { value: new THREE.Color(initialTheme.lightWarm) },
    uColorSec: { value: new THREE.Color(initialTheme.lightSecondary) },
  };
  const haloMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: haloUniforms,
    vertexShader: `
      attribute float aTierT;
      attribute float aPhase;
      attribute float aTemp;
      attribute float aSize;
      uniform float uTime;
      uniform float uLitProgress;
      uniform float uAudioEnergy;
      varying float vAlpha;
      varying float vTemp;
      void main() {
        float bulbLit = smoothstep(aTierT * 0.72, aTierT * 0.72 + 0.18, uLitProgress);
        float twinkle = 0.74 + 0.26 * sin(uTime * (1.8 + fract(aPhase) * 2.1) + aPhase * 6.28);
        vAlpha = bulbLit * twinkle * (0.85 + 0.24 * uAudioEnergy);
        vTemp = aTemp;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float px = (0.19 + 0.11 * aSize) * (0.65 + 0.45 * bulbLit) * (1.0 + 0.1 * uAudioEnergy);
        gl_PointSize = px * (340.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColorWarm;
      uniform vec3 uColorSec;
      varying float vAlpha;
      varying float vTemp;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        // Crisp jewel-like pinprick micro-LED core + silky delicate halo
        float core = exp(-d * d * 68.0);
        float glow = exp(-d * d * 12.0) * 0.36;
        vec3 base = mix(uColorSec, uColorWarm, smoothstep(0.15, 0.75, vTemp));
        vec3 col = mix(base, vec3(1.0, 0.96, 0.86), core * 0.65);
        float a = (core + glow) * vAlpha;
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  group.add(new THREE.Points(haloGeo, haloMat));

  // 3. Multi-type Luxury Ornaments reflecting our night-bokeh PMREM environment map!
  const capGeo = new THREE.CylinderGeometry(0.026, 0.036, 0.048, 12);
  const capMat = new THREE.MeshStandardMaterial({
    color: '#e5c174',
    roughness: 0.24,
    metalness: 0.92,
  });
  const loopGeo = new THREE.TorusGeometry(0.02, 0.004, 6, 12);

  // 3a. Glossy mirrored glass baubles (crisp reflections!)
  const glossyCount = isMobile ? 22 : 34;
  const baubleGeo = new THREE.SphereGeometry(0.11, 22, 18);
  const glossyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.08,
    metalness: 0.92,
    envMapIntensity: 1.5,
  });
  const glossyInst = new THREE.InstancedMesh(baubleGeo, glossyMat, glossyCount);
  const capInst = new THREE.InstancedMesh(capGeo, capMat, glossyCount + (isMobile ? 16 : 26) + (isMobile ? 10 : 18));
  const ringInst = new THREE.InstancedMesh(loopGeo, capMat, glossyCount + (isMobile ? 16 : 26) + (isMobile ? 10 : 18));
  let capIdx = 0;
  const glossyPaletteIndices = [];

  for (let i = 0; i < glossyCount; i++) {
    const t = 0.08 + (i / glossyCount) * 0.78;
    const y = TREE_BASE_Y + t * TREE_HEIGHT;
    const r = getTreeRadiusAt(y) * (0.86 + rand() * 0.13);
    const angle = i * 2.39996 + 0.35 + (rand() - 0.5) * 0.22;
    const s = 0.68 + (1 - t * 0.45) * (0.42 + rand() * 0.3);
    const bx = Math.cos(angle) * r;
    const bz = Math.sin(angle) * r;

    dummy.position.set(bx, y, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    glossyInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, y + 0.108 * s, bz);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    capInst.setMatrixAt(capIdx, dummy.matrix);

    dummy.position.set(bx, y + 0.145 * s, bz);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    ringInst.setMatrixAt(capIdx, dummy.matrix);
    capIdx++;

    glossyPaletteIndices.push(i % initialTheme.baubleColors.length);
  }
  glossyInst.instanceMatrix.needsUpdate = true;
  group.add(glossyInst);

  // 3b. Matte velvet / satin pearl baubles for gorgeous material contrast
  const matteCount = isMobile ? 16 : 26;
  const matteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.68,
    metalness: 0.12,
  });
  const matteInst = new THREE.InstancedMesh(baubleGeo, matteMat, matteCount);
  const mattePaletteIndices = [];

  for (let i = 0; i < matteCount; i++) {
    const t = 0.1 + (i / matteCount) * 0.74;
    const y = TREE_BASE_Y + t * TREE_HEIGHT;
    const r = getTreeRadiusAt(y) * (0.88 + rand() * 0.11);
    const angle = i * 2.39996 + 1.9 + (rand() - 0.5) * 0.28;
    const s = 0.62 + (1 - t * 0.4) * (0.38 + rand() * 0.25);
    const bx = Math.cos(angle) * r;
    const bz = Math.sin(angle) * r;

    dummy.position.set(bx, y, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    matteInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, y + 0.108 * s, bz);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    capInst.setMatrixAt(capIdx, dummy.matrix);

    dummy.position.set(bx, y + 0.145 * s, bz);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    ringInst.setMatrixAt(capIdx, dummy.matrix);
    capIdx++;

    mattePaletteIndices.push((i + 2) % initialTheme.baubleColors.length);
  }
  matteInst.instanceMatrix.needsUpdate = true;
  group.add(matteInst);

  // 3c. Vintage teardrop glass finial ornaments hanging near outer tips
  const finialCount = isMobile ? 10 : 18;
  const finialGeo = createFinialGeometry();
  const finialMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.1,
    metalness: 0.88,
    envMapIntensity: 1.6,
  });
  const finialInst = new THREE.InstancedMesh(finialGeo, finialMat, finialCount);
  const finialPaletteIndices = [];

  for (let i = 0; i < finialCount; i++) {
    const t = 0.12 + (i / finialCount) * 0.66;
    const y = TREE_BASE_Y + t * TREE_HEIGHT;
    const r = getTreeRadiusAt(y) * (0.98 + rand() * 0.06);
    const angle = i * 2.39996 + 4.1 + (rand() - 0.5) * 0.25;
    const s = 0.88 + rand() * 0.36;
    const bx = Math.cos(angle) * r;
    const bz = Math.sin(angle) * r;

    dummy.position.set(bx, y - 0.1, bz);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    finialInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, y + 0.028 * s, bz);
    dummy.scale.setScalar(s * 0.8);
    dummy.updateMatrix();
    capInst.setMatrixAt(capIdx, dummy.matrix);

    dummy.position.set(bx, y + 0.056 * s, bz);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.setScalar(s * 0.8);
    dummy.updateMatrix();
    ringInst.setMatrixAt(capIdx, dummy.matrix);
    capIdx++;

    finialPaletteIndices.push(i % 2 === 0 ? 1 : 0);
  }
  finialInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  ringInst.instanceMatrix.needsUpdate = true;
  group.add(finialInst);
  group.add(capInst);
  group.add(ringInst);

  // 3d. Sculpted velvet bows tucked organically onto outer branch tips
  const bowCount = isMobile ? 10 : 18;
  const bowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialTheme.baubleColors[0] || '#9b2434'),
    roughness: 0.56,
    metalness: 0.14,
  });
  const bowsGroup = new THREE.Group();
  for (let i = 0; i < bowCount; i++) {
    const t = 0.14 + (i / bowCount) * 0.68;
    const y = TREE_BASE_Y + t * TREE_HEIGHT;
    const r = getTreeRadiusAt(y) * 0.99 + 0.04;
    const angle = i * 2.39996 + 0.95;
    const bow = createVelvetBowGeometry();
    bow.traverse((obj) => {
      if (obj.isMesh) obj.material = bowMat;
    });
    bow.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    bow.rotation.y = Math.atan2(bow.position.x, bow.position.z);
    bow.rotation.z = ((i % 3) - 1) * 0.12;
    const sc = 0.95 + (1 - t) * 0.35;
    bow.scale.setScalar(sc);
    bowsGroup.add(bow);
  }
  group.add(bowsGroup);

  const tmpColor = new THREE.Color();
  function applyBaublePalette(palette) {
    glossyPaletteIndices.forEach((ci, idx) => {
      tmpColor.set(palette[ci % palette.length]);
      glossyInst.setColorAt(idx, tmpColor);
    });
    if (glossyInst.instanceColor) glossyInst.instanceColor.needsUpdate = true;

    mattePaletteIndices.forEach((ci, idx) => {
      tmpColor.set(palette[ci % palette.length]);
      matteInst.setColorAt(idx, tmpColor);
    });
    if (matteInst.instanceColor) matteInst.instanceColor.needsUpdate = true;

    finialPaletteIndices.forEach((ci, idx) => {
      tmpColor.set(palette[ci % palette.length]);
      finialInst.setColorAt(idx, tmpColor);
    });
    if (finialInst.instanceColor) finialInst.instanceColor.needsUpdate = true;

    bowMat.color.set(palette[0]);
  }
  applyBaublePalette(initialTheme.baubleColors);

  // 4. Patterned luxury wrapped Gift Boxes around the tree skirt with silky contact shadows
  const giftShadowCanvas = document.createElement('canvas');
  giftShadowCanvas.width = 64;
  giftShadowCanvas.height = 64;
  const gCtx = giftShadowCanvas.getContext('2d');
  const gGrad = gCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
  gGrad.addColorStop(0, 'rgba(3, 8, 18, 0.56)');
  gGrad.addColorStop(0.6, 'rgba(3, 8, 18, 0.2)');
  gGrad.addColorStop(1, 'rgba(3, 8, 18, 0)');
  gCtx.fillStyle = gGrad;
  gCtx.fillRect(0, 0, 64, 64);
  const giftShadowMat = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(giftShadowCanvas),
    transparent: true,
    depthWrite: false,
  });
  const giftShadowGeo = new THREE.PlaneGeometry(1, 1);
  giftShadowGeo.rotateX(-Math.PI / 2);

  const giftsGroup = new THREE.Group();
  const giftSpecs = [
    { x: 0.98, z: 1.98, w: 0.78, h: 0.56, d: 0.66, rot: 0.32, boxColor: '#8f1f2f', ribbonColor: '#e2bd70', pattern: 'diamonds', isHero: true },
    { x: -1.16, z: 1.66, w: 0.74, h: 0.48, d: 0.72, rot: -0.4, boxColor: '#1d4738', ribbonColor: '#e4c37b', pattern: 'tartan' },
    { x: -0.14, z: 2.04, w: 0.54, h: 0.38, d: 0.52, rot: 0.16, boxColor: '#eee5d5', ribbonColor: '#9c2434', pattern: 'stripes' },
    { x: 1.88, z: 0.98, w: 0.68, h: 0.64, d: 0.62, rot: -0.62, boxColor: '#1f3554', ribbonColor: '#e0b760', pattern: 'stars' },
    { x: -1.96, z: 0.48, w: 0.64, h: 0.44, d: 0.54, rot: 0.55, boxColor: '#7a2534', ribbonColor: '#f2e6cf', pattern: 'stripes' },
    { x: 1.4, z: -1.48, w: 0.74, h: 0.52, d: 0.68, rot: 0.25, boxColor: '#204237', ribbonColor: '#d15a68', pattern: 'diamonds' },
    { x: -0.95, z: -1.64, w: 0.68, h: 0.58, d: 0.56, rot: -0.32, boxColor: '#e5dac6', ribbonColor: '#c89b44', pattern: 'stars' },
    { x: 0.15, z: -1.96, w: 0.54, h: 0.38, d: 0.54, rot: 0.48, boxColor: '#6d1d29', ribbonColor: '#e2bf74', pattern: 'tartan' },
  ];

  let heroGiftGroup = null;
  let heroGiftHalo = null;
  const giftHitMeshes = [];

  giftSpecs.forEach((spec) => {
    const built = createGiftBox(spec);
    built.group.position.set(spec.x, 0, spec.z);
    built.group.rotation.y = spec.rot;

    const shadow = new THREE.Mesh(giftShadowGeo, giftShadowMat);
    shadow.position.set(0.06, 0.018, 0.04);
    shadow.scale.set(spec.w * 1.55, 1, spec.d * 1.55);
    built.group.add(shadow);

    if (spec.isHero) {
      heroGiftGroup = built.group;
      const haloGeo = new THREE.PlaneGeometry(1.85, 1.85);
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

  // 5. Floating golden stardust spiral rising delicately around the tree
  const dustCount = isMobile ? 64 : 130;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustAngles = new Float32Array(dustCount);
  const dustHeights = new Float32Array(dustCount);
  const dustSpeeds = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustAngles[i] = rand() * Math.PI * 2;
    dustHeights[i] = rand() * (TREE_TOP_Y + 0.7);
    dustSpeeds[i] = 0.22 + rand() * 0.28;
    const r = getTreeRadiusAt(dustHeights[i]) + 0.55 + rand() * 0.72;
    dustPositions[i * 3] = Math.cos(dustAngles[i]) * r;
    dustPositions[i * 3 + 1] = dustHeights[i];
    dustPositions[i * 3 + 2] = Math.sin(dustAngles[i]) * r;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    map: createSoftDotTexture(),
    color: new THREE.Color(initialTheme.lightWarm),
    size: isMobile ? 0.13 : 0.11,
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  group.add(new THREE.Points(dustGeo, dustMat));

  // Smooth theme interpolation state
  const currentWarm = new THREE.Color(initialTheme.lightWarm);
  const currentSec = new THREE.Color(initialTheme.lightSecondary);
  const targetWarm = new THREE.Color(initialTheme.lightWarm);
  const targetSec = new THREE.Color(initialTheme.lightSecondary);
  const targetDust = new THREE.Color(initialTheme.lightWarm);
  const targetHalo = new THREE.Color(initialTheme.starGlow);
  const dimColor = new THREE.Color('#283854');
  const outColor = new THREE.Color();
  const mixedColor = new THREE.Color();
  const ivoryTint = new THREE.Color('#fff9ec');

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
    haloUniforms.uColorWarm.value.copy(currentWarm);
    haloUniforms.uColorSec.value.copy(currentSec);
    haloUniforms.uTime.value = elapsed;
    haloUniforms.uLitProgress.value = litProgress;
    haloUniforms.uAudioEnergy.value = audioEnergy;
    if (heroGiftHalo) heroGiftHalo.material.color.lerp(targetHalo, k);

    for (let i = 0; i < bulbMeta.length; i++) {
      const b = bulbMeta[i];
      const bulbLit = THREE.MathUtils.smoothstep(litProgress, b.t * 0.72, b.t * 0.72 + 0.18);
      const twinkle = 0.78 + 0.22 * Math.sin(elapsed * b.speed + b.phase);
      const beatBoost = 1 + audioEnergy * 0.36 * bulbLit;

      outColor.copy(currentSec).lerp(currentWarm, THREE.MathUtils.smoothstep(b.temp, 0.15, 0.78));
      outColor.lerp(ivoryTint, b.temp * 0.45);
      mixedColor.copy(dimColor).lerp(outColor, bulbLit);
      const hdr = THREE.MathUtils.lerp(0.28, 1.9, bulbLit) * twinkle * beatBoost;
      mixedColor.multiplyScalar(hdr);
      bulbInst.setColorAt(i, mixedColor);
    }
    if (bulbInst.instanceColor) bulbInst.instanceColor.needsUpdate = true;

    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      dustHeights[i] += dustSpeeds[i] * dt;
      dustAngles[i] += dt * (0.28 + (i % 3) * 0.08);
      if (dustHeights[i] > TREE_TOP_Y + 0.85) dustHeights[i] = 0.15;
      const r = getTreeRadiusAt(Math.min(TREE_TOP_Y, Math.max(TREE_BASE_Y, dustHeights[i]))) + 0.52 + (i % 7) * 0.11;
      const idx = i * 3;
      dArr[idx] = Math.cos(dustAngles[i]) * r;
      dArr[idx + 1] = dustHeights[i];
      dArr[idx + 2] = Math.sin(dustAngles[i]) * r;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = 0.06 + litProgress * (0.54 + audioEnergy * 0.2);

    if (heroGiftGroup && heroGiftHalo) {
      const targetScale = isGiftHovered ? 1.09 : 1 + Math.sin(elapsed * 2.2) * 0.016;
      heroGiftGroup.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), Math.min(1, dt * 10));
      heroGiftHalo.material.opacity = (isGiftHovered ? 0.7 : 0.3 + 0.14 * Math.sin(elapsed * 2.4)) * (0.4 + 0.6 * litProgress);
      const hs = isGiftHovered ? 1.18 : 0.96 + 0.07 * Math.sin(elapsed * 2.4);
      heroGiftHalo.scale.set(hs, hs, 1);
    }
  }

  return {
    group,
    giftHitMeshes,
    getBulbData: () => bulbMeta,
    setTheme,
    update,
  };
}
