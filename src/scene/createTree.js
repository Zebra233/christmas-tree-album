import * as THREE from 'three';

export const TREE_BASE_Y = 0.52;
export const TREE_TOP_Y = 5.65;
export const TREE_HEIGHT = TREE_TOP_Y - TREE_BASE_Y; // 5.13
export const TREE_BASE_RADIUS = 2.28;

/**
 * Shared silhouette function so lights, baubles, and Polaroids hug the tree organically.
 */
export function getTreeRadiusAt(y) {
  const t = THREE.MathUtils.clamp((y - TREE_BASE_Y) / TREE_HEIGHT, 0, 1);
  // Subtle curved bell-like evergreen profile (fuller bottom, graceful slender tip)
  const curve = Math.pow(1 - t, 0.88);
  const tierRipple = 1 + 0.055 * Math.sin(t * Math.PI * 10);
  return Math.max(0.08, TREE_BASE_RADIUS * curve * tierRipple);
}

/**
 * Paint a realistic feathery evergreen pine bough texture with subtle snow dusting.
 */
function createPineBoughTexture() {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Central woody stem
  const stemGrad = ctx.createLinearGradient(w / 2, h, w / 2, h * 0.14);
  stemGrad.addColorStop(0, '#3a281d');
  stemGrad.addColorStop(1, '#203b2a');
  ctx.strokeStyle = stemGrad;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w / 2, h * 0.96);
  ctx.lineTo(w / 2, h * 0.12);
  ctx.stroke();

  // Draw dense feathery pine sub-branches and needles
  const rows = 26;
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1); // 0 bottom -> 1 tip
    const y = h * (0.92 - t * 0.78);
    const spread = (1 - t * 0.82) * w * 0.44 + 26;

    for (const side of [-1, 1]) {
      // Main lateral twig
      const tipX = w / 2 + side * spread * (0.85 + Math.random() * 0.2);
      const tipY = y - spread * (0.18 + Math.random() * 0.24);
      ctx.strokeStyle = t > 0.6 ? '#1f4f38' : '#163829';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(w / 2, y);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Needles sprouting along each lateral twig
      const needles = 22;
      for (let n = 0; n < needles; n++) {
        const u = n / (needles - 1);
        const nx = w / 2 + (tipX - w / 2) * u;
        const ny = y + (tipY - y) * u;
        const nLen = (1 - u * 0.35) * (36 - t * 14) + Math.random() * 14;
        const baseAngle = Math.atan2(tipY - y, tipX - w / 2);

        for (const s2 of [-1, 1]) {
          const ang = baseAngle + s2 * (0.55 + Math.random() * 0.45);
          const shade = Math.random();
          if (shade > 0.72) {
            ctx.strokeStyle = '#4e9c70'; // luminous frosted spruce tip
          } else if (shade > 0.32) {
            ctx.strokeStyle = '#2d7550'; // rich emerald pine green
          } else {
            ctx.strokeStyle = '#1b4f36'; // soft deep pine shadow
          }
          ctx.lineWidth = 2.8 + Math.random() * 1.4;
          ctx.beginPath();
          ctx.moveTo(nx, ny);
          ctx.lineTo(nx + Math.cos(ang) * nLen, ny + Math.sin(ang) * nLen);
          ctx.stroke();
        }
      }
    }
  }

  // Delicate frost / snow dusting near the outer bough tips
  for (let i = 0; i < 180; i++) {
    const a = Math.random() * Math.PI;
    const rad = 55 + Math.random() * 180;
    const sx = w / 2 + Math.cos(a) * rad * 0.92;
    const sy = h * 0.56 - Math.sin(a) * rad * 0.85 + (Math.random() - 0.5) * 35;
    const r = 3 + Math.random() * 9;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    g.addColorStop(0, `rgba(232, 244, 255, ${0.18 + Math.random() * 0.2})`);
    g.addColorStop(1, 'rgba(232, 244, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createBarkTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#3b2419';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(24, 13, 9, 0.45)' : 'rgba(92, 60, 42, 0.28)';
    const x = Math.random() * size;
    const w = 2 + Math.random() * 8;
    ctx.fillRect(x, 0, w, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarShape(outerR = 0.42, innerR = 0.17, points = 5) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createStarHaloTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size / 2);
  grad.addColorStop(0, 'rgba(255, 248, 210, 0.95)');
  grad.addColorStop(0.22, 'rgba(255, 214, 128, 0.55)');
  grad.addColorStop(0.55, 'rgba(255, 184, 88, 0.16)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle 4-point lens sparkle rays
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(255, 250, 224, 0.55)';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(0, -112);
    ctx.lineTo(4, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createChristmasTree(initialTheme, isMobile) {
  const group = new THREE.Group();
  group.name = 'ChristmasTree';

  // 1. Woody trunk
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.30, 1.35, 16);
  const trunkMat = new THREE.MeshStandardMaterial({
    map: createBarkTexture(),
    roughness: 0.92,
    metalness: 0.04,
  });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 0.62;
  trunk.castShadow = !isMobile;
  trunk.receiveShadow = true;
  group.add(trunk);

  // 2. Dark lush inner foliage cone so no empty holes pierce the silhouette
  const innerCoreGeo = new THREE.ConeGeometry(TREE_BASE_RADIUS * 0.72, TREE_HEIGHT * 0.96, 20, 8);
  const corePos = innerCoreGeo.attributes.position;
  for (let i = 0; i < corePos.count; i++) {
    const x = corePos.getX(i);
    const y = corePos.getY(i);
    const z = corePos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.05) {
      const jitter = 0.9 + 0.16 * Math.sin(y * 5.2 + Math.atan2(z, x) * 6);
      corePos.setX(i, x * jitter);
      corePos.setZ(i, z * jitter);
    }
  }
  innerCoreGeo.computeVertexNormals();
  const innerCoreMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#143928'),
    emissive: new THREE.Color('#0a2117'),
    emissiveIntensity: 0.45,
    roughness: 0.95,
    metalness: 0.02,
  });
  const innerCore = new THREE.Mesh(innerCoreGeo, innerCoreMat);
  innerCore.position.y = TREE_BASE_Y + TREE_HEIGHT * 0.47;
  innerCore.castShadow = !isMobile;
  innerCore.receiveShadow = true;
  group.add(innerCore);

  // 3. Instanced feathery layered pine boughs
  const boughTex = createPineBoughTexture();
  // Gently arched curved bough card so it looks 3D from top, side, and below
  const boughGeo = new THREE.PlaneGeometry(1.0, 1.0, 2, 3);
  boughGeo.translate(0, 0.5, 0);
  const bPos = boughGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const py = bPos.getY(i);
    const px = bPos.getX(i);
    // Arch downward toward the branch tip + slight cup curvature across width
    const droop = -py * py * 0.24;
    const cup = -px * px * 0.18;
    bPos.setZ(i, droop + cup);
  }
  boughGeo.computeVertexNormals();

  const boughMat = new THREE.MeshStandardMaterial({
    map: boughTex,
    alphaTest: 0.24,
    side: THREE.DoubleSide,
    roughness: 0.86,
    metalness: 0.02,
    color: new THREE.Color('#e2f3e8'),
    emissive: new THREE.Color('#133626'),
    emissiveIntensity: 0.52,
  });

  // Compute all bough transforms across dense whorls
  const transforms = [];
  const colors = [];
  const tmpColor = new THREE.Color();
  const tiers = isMobile ? 11 : 13;

  // Deterministic pseudo-random helper so tree looks consistently lush
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / (tiers - 1); // 0 bottom -> 1 top
    const y = TREE_BASE_Y + 0.05 + t * (TREE_HEIGHT - 0.35);
    const ringRadius = getTreeRadiusAt(y);
    const count = Math.max(8, Math.round((isMobile ? 22 : 28) * (1 - t * 0.62) + 5));

    for (let i = 0; i < count; i++) {
      const baseAngle = (i / count) * Math.PI * 2 + tier * 0.58 + (rand() - 0.5) * 0.22;
      // Keep outer tip tightly aligned with getTreeRadiusAt(y) so Polaroids never clip!
      const startR = ringRadius * (0.14 + rand() * 0.1);
      const boughLen = Math.max(0.28, (ringRadius - startR) * (0.86 + rand() * 0.14));
      const boughWidth = boughLen * (0.94 + rand() * 0.26);

      const pos = new THREE.Vector3(
        Math.cos(baseAngle) * startR,
        y + (rand() - 0.5) * 0.12,
        Math.sin(baseAngle) * startR
      );

      // Pitch branches gently outward and slightly downward (more upright near top)
      const tiltOut = THREE.MathUtils.lerp(1.24, 0.72, Math.pow(t, 1.15)) + (rand() - 0.5) * 0.14;

      const dummy = new THREE.Object3D();
      dummy.position.copy(pos);
      dummy.rotation.order = 'YXZ';
      dummy.rotation.y = -baseAngle + Math.PI / 2;
      dummy.rotation.x = tiltOut;
      dummy.rotation.z = (rand() - 0.5) * 0.2;
      dummy.scale.set(boughWidth, boughLen, 1);
      dummy.updateMatrix();
      transforms.push(dummy.matrix.clone());

      // Gentle vertical shading variation (deeper green underneath, lighter frosty tip at top)
      const shade = 0.85 + t * 0.28 + (rand() - 0.5) * 0.16;
      tmpColor.setRGB(shade * 0.88, shade * 1.06, shade * 0.92);
      colors.push(tmpColor.clone());
    }
  }

  // Crown tuft right at the very top
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const dummy = new THREE.Object3D();
    dummy.position.set(Math.cos(a) * 0.04, TREE_TOP_Y - 0.42, Math.sin(a) * 0.04);
    dummy.rotation.order = 'YXZ';
    dummy.rotation.y = a;
    dummy.rotation.x = 0.36;
    dummy.scale.set(0.36, 0.52, 1);
    dummy.updateMatrix();
    transforms.push(dummy.matrix.clone());
    colors.push(new THREE.Color('#b6dec4'));
  }

  const boughInst = new THREE.InstancedMesh(boughGeo, boughMat, transforms.length);
  boughInst.castShadow = !isMobile;
  boughInst.receiveShadow = true;
  transforms.forEach((mat, idx) => {
    boughInst.setMatrixAt(idx, mat);
    boughInst.setColorAt(idx, colors[idx]);
  });
  boughInst.instanceMatrix.needsUpdate = true;
  if (boughInst.instanceColor) boughInst.instanceColor.needsUpdate = true;
  group.add(boughInst);

  // 4. Glowing beveled 3D Star Topper
  const starGroup = new THREE.Group();
  starGroup.position.set(0, TREE_TOP_Y + 0.34, 0);

  const starShape = createStarShape(0.42, 0.17, 5);
  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  starGeo.center();

  const starMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialTheme.starColor),
    emissive: new THREE.Color(initialTheme.starGlow),
    emissiveIntensity: 0.25,
    roughness: 0.24,
    metalness: 0.84,
  });
  const starMesh = new THREE.Mesh(starGeo, starMat);
  starGroup.add(starMesh);

  // Smaller diamond cross star nested for festive depth
  const innerStarGeo = createStarShape(0.24, 0.095, 4);
  const crossGeo = new THREE.ExtrudeGeometry(innerStarGeo, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.022,
    bevelSegments: 2,
  });
  crossGeo.center();
  const crossMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff9e6'),
    emissive: new THREE.Color(initialTheme.starColor),
    emissiveIntensity: 0.25,
    roughness: 0.15,
    metalness: 0.55,
  });
  const crossMesh = new THREE.Mesh(crossGeo, crossMat);
  crossMesh.rotation.z = Math.PI / 4;
  starGroup.add(crossMesh);

  // Delicate brass finial collar attaching star to tip
  const collar = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.36, 12),
    new THREE.MeshStandardMaterial({ color: '#cfa14e', roughness: 0.32, metalness: 0.86 })
  );
  collar.rotation.x = Math.PI;
  collar.position.y = -0.34;
  starGroup.add(collar);

  // Glow halo sprite around star topper
  const haloMat = new THREE.SpriteMaterial({
    map: createStarHaloTexture(),
    color: new THREE.Color(initialTheme.starGlow),
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.scale.set(2.05, 2.05, 1);
  starGroup.add(haloSprite);

  // Large invisible hit sphere so clicking the star on mobile or desktop is effortless
  const starHitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  starHitMesh.userData = { type: 'star' };
  starGroup.add(starHitMesh);

  group.add(starGroup);

  const targetStarColor = new THREE.Color(initialTheme.starColor);
  const targetGlowColor = new THREE.Color(initialTheme.starGlow);

  function setTheme(theme) {
    targetStarColor.set(theme.starColor);
    targetGlowColor.set(theme.starGlow);
  }

  function update(dt, elapsed, litProgress, audioEnergy) {
    const k = Math.min(1, dt * 4);
    starMat.color.lerp(targetStarColor, k);
    starMat.emissive.lerp(targetGlowColor, k);
    crossMat.emissive.lerp(targetStarColor, k);
    haloMat.color.lerp(targetGlowColor, k);

    // Star glows warmly while preserving crisp 3D beveled facets
    const starLit = THREE.MathUtils.smoothstep(litProgress, 0.72, 1.0);
    const twinkle = 0.94 + 0.06 * Math.sin(elapsed * 3.1) + audioEnergy * 0.18 * starLit;
    starMat.emissiveIntensity = (0.24 + starLit * 1.15) * twinkle;
    crossMat.emissiveIntensity = (0.2 + starLit * 1.05) * twinkle;
    haloMat.opacity = (0.12 + starLit * 0.48) * (0.94 + 0.08 * Math.sin(elapsed * 2.4) + audioEnergy * 0.14);

    const haloScale = 1.5 + starLit * 0.92 + audioEnergy * 0.28 * starLit;
    haloSprite.scale.set(haloScale, haloScale, 1);

    // Gentle noble spin for star
    starGroup.rotation.y = elapsed * 0.38;
  }

  return {
    group,
    starHitMesh,
    setTheme,
    update,
  };
}
