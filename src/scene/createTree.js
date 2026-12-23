import * as THREE from 'three';

export const TREE_BASE_Y = 0.42;
export const TREE_TOP_Y = 5.68;
export const TREE_HEIGHT = TREE_TOP_Y - TREE_BASE_Y; // 5.26
export const TREE_BASE_RADIUS = 2.34;

/**
 * Shared Nordmann fir silhouette function: slightly full rounded bottom skirt,
 * graceful tiered undulations, and a slender upper crown tapering to the star collar.
 */
export function getTreeRadiusAt(y) {
  const t = THREE.MathUtils.clamp((y - TREE_BASE_Y) / TREE_HEIGHT, 0, 1);
  const bellCurve = Math.pow(1 - t, 0.92);
  // Subtle rounded bottom skirt tuck like a real mature fir tree
  const skirt = 0.9 + 0.1 * THREE.MathUtils.smoothstep(t, 0.0, 0.11);
  const tierRipple = 1 + 0.045 * Math.sin(t * Math.PI * 14);
  return Math.max(0.06, TREE_BASE_RADIUS * bellCurve * skirt * tierRipple);
}

/**
 * Deterministic PRNG (mulberry32) so every device renders the exact same curated fir tree.
 */
function createRng(seed = 20261225) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Paint a dense botanical Nordmann fir spray texture (768x768) in two passes:
 * 1) Dark dense under-layer so silhouettes are lush with zero ragged gaps
 * 2) Swept-forward glossy upper needles with waxy midrib highlights & delicate tip frost
 */
function createFirSprayTexture(size = 768) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const rand = createRng(51982);
  const cx = size * 0.5;

  // Helper to paint one plush needle twig shoot
  function paintShoot(x0, y0, x1, y1, widthScale, isUnderLayer) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const count = Math.max(14, Math.round((len / size) * (isUnderLayer ? 120 : 145)));

    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      const px = x0 + dx * u;
      const py = y0 + dy * u;
      // Fuller needles in the middle of the shoot, tapering neatly near stem tip
      const env = Math.sin(Math.pow(u, 0.72) * Math.PI * 0.96);
      const nLen = (size * 0.048 + rand() * size * 0.022) * (0.38 + env * 0.78) * widthScale;

      for (const side of [-1, 1]) {
        const sweep = 0.62 + u * 0.28 + (rand() - 0.5) * 0.28;
        const nAng = angle + side * (Math.PI * 0.5 - sweep * 0.68);
        const nx = px + Math.cos(nAng) * nLen;
        const ny = py + Math.sin(nAng) * nLen;

        if (isUnderLayer) {
          ctx.strokeStyle = rand() > 0.45 ? '#102e20' : '#0b2217';
          ctx.lineWidth = (size / 256) * (2.6 + rand() * 1.1);
        } else {
          // Rich authentic Nordmann fir / classic Christmas pine green palette
          const r = rand();
          const tipLift = u * 0.25;
          if (r + tipLift > 0.96) {
            ctx.strokeStyle = '#628a4f'; // soft sunlit pine tip
          } else if (r + tipLift > 0.68) {
            ctx.strokeStyle = '#366838'; // lush upper spruce green
          } else if (r > 0.32) {
            ctx.strokeStyle = '#1f4c28'; // deep classic Christmas fir green
          } else {
            ctx.strokeStyle = '#13331b'; // warm pine shadow
          }
          ctx.lineWidth = (size / 256) * (1.55 + rand() * 0.75);
        }
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        // Thin waxy specular ridge line down bright top needles
        if (!isUnderLayer && rand() > 0.62) {
          ctx.strokeStyle = 'rgba(205, 228, 192, 0.24)';
          ctx.lineWidth = (size / 256) * 0.45;
          ctx.beginPath();
          ctx.moveTo(px + Math.cos(nAng) * nLen * 0.16, py + Math.sin(nAng) * nLen * 0.16);
          ctx.lineTo(px + Math.cos(nAng) * nLen * 0.85, py + Math.sin(nAng) * nLen * 0.85);
          ctx.stroke();
        }
      }
    }

    // Woody reddish-brown inner twig stem
    if (!isUnderLayer) {
      ctx.strokeStyle = '#473022';
      ctx.lineWidth = (size / 256) * (2.4 * widthScale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  }

  // Pass 1: plush dark under-layer twigs
  const rows = 10;
  for (let pass = 0; pass < 2; pass++) {
    const isUnder = pass === 0;
    for (let r = 0; r < rows; r++) {
      const t = r / (rows - 1);
      const y = size * (0.93 - t * 0.74);
      const spread = size * (0.43 * Math.pow(1 - t * 0.76, 0.85) + 0.05);
      const lift = spread * (0.44 + (rand() - 0.5) * 0.1);
      for (const side of [-1, 1]) {
        paintShoot(
          cx,
          y + (rand() - 0.5) * size * 0.015,
          cx + side * spread * (0.9 + rand() * 0.16),
          y - lift,
          1.05 - t * 0.25,
          isUnder
        );
      }
    }
    // Central main leader shoot
    paintShoot(cx, size * 0.96, cx, size * 0.06, 1.05, isUnder);
  }

  // Subtle snowy frost kiss across the outer upper tips of the spray
  for (let i = 0; i < 160; i++) {
    const a = rand() * Math.PI;
    const rad = size * (0.14 + rand() * 0.32);
    const sx = cx + Math.cos(a) * rad * 0.94;
    const sy = size * 0.56 - Math.sin(a) * rad * 0.96 + (rand() - 0.5) * size * 0.05;
    const r = size * (0.007 + rand() * 0.016);
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    g.addColorStop(0, `rgba(244, 248, 252, ${0.12 + rand() * 0.16})`);
    g.addColorStop(1, 'rgba(244, 248, 252, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/**
 * Tileable deep pine-needle texture for the inner core so even gaps look like dense foliage.
 */
function createInnerNeedleTile() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = createRng(9931);

  ctx.fillStyle = '#091f15';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 10 + rand() * 14;
    const ang = -Math.PI / 2 + (rand() - 0.5) * 1.9;
    const c = rand();
    ctx.strokeStyle = c > 0.7 ? '#1d4d35' : c > 0.35 ? '#123624' : '#0a2217';
    ctx.lineWidth = 1.6 + rand() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 3D V-shaped dihedral needle spray geometry (two curved wings meeting along central twig)
 * with outward-and-up tilted normals so every spray shades like a fluffy 3D volume instead
 * of a flat cardboard card!
 */
function createCurvedDihedralSprayGeometry() {
  const segX = 2; // 2 wings meeting along spine (8 tris instead of 32 — 4x faster!)
  const segY = 2;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY; // 0 base -> 1 tip
    // With X-pitch ~+81°, local +Z points downward (-Y) and local -Z points upward (+Y):
    // Natural gravity droop bows toward +Z, then gentle tip curl lifts slightly toward -Z
    const zDroop = Math.sin(v * Math.PI * 0.78) * 0.14 - Math.pow(v, 3) * 0.06;
    const yPos = v;

    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX; // 0 left -> 1 right
      const xCentered = u - 0.5;
      // Shallow open-upward V cross-section along spine (wings lift toward local -Z / world +Y)
      const vLift = -Math.abs(xCentered) * 0.30;
      positions.push(xCentered, yPos, zDroop + vLift);

      // Volume-bent normal pointing upward (local -Z -> world +Y) and slightly outward so moonlight shines warmly on needle tops
      const n = new THREE.Vector3(xCentered * 0.5, 0.25 + v * 0.22, -0.92).normalize();
      normals.push(n.x, n.y, n.z);
      uvs.push(u, v);
    }
  }

  const rowLen = segX + 1;
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * rowLen + ix;
      const b = a + 1;
      const c = a + rowLen;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function createBarkTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#382218';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(20, 10, 6, 0.5)' : 'rgba(92, 60, 42, 0.32)';
    const x = Math.random() * size;
    const w = 1.5 + Math.random() * 6;
    ctx.fillRect(x, 0, w, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Plush creamy quilted velvet tree skirt with soft radial folds & embroidered gold trim ring.
 */
function createTreeSkirt() {
  const group = new THREE.Group();

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const cx = 256;
  const cy = 256;

  // Warm ivory velvet radial sheen
  const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 250);
  grad.addColorStop(0.0, '#d8ccb9');
  grad.addColorStop(0.52, '#f0e8db');
  grad.addColorStop(0.86, '#e3d7c3');
  grad.addColorStop(0.95, '#d4af63');
  grad.addColorStop(1.0, '#b98f3f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven faux-fur / radial drape folds
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(130,108,82,0.14)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
    ctx.lineTo(cx + Math.cos(a) * 238, cy + Math.sin(a) * 238);
    ctx.stroke();
  }

  // Delicate gold embroidered snowflake stars border
  ctx.strokeStyle = 'rgba(196, 152, 72, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 212, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.arc(cx, cy, 200, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  // Slightly domed circular skirt with ruffled outer edge
  const geo = new THREE.RingGeometry(0.18, 1.98, 64, 6);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);
    const t = THREE.MathUtils.clamp((r - 0.18) / 1.8, 0, 1);
    const dome = (1 - t * t) * 0.16;
    const ruffle = Math.sin(angle * 16) * 0.025 * Math.pow(t, 1.4);
    pos.setY(i, Math.max(0.015, dome + ruffle));
  }
  geo.computeVertexNormals();

  // Map UVs cleanly from polar coordinates to circular texture
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, 0.5 + pos.getX(i) / 3.96, 0.5 + pos.getZ(i) / 3.96);
  }

  const skirtMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.88,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const skirt = new THREE.Mesh(geo, skirtMat);
  skirt.receiveShadow = true;
  group.add(skirt);

  // Soft gold braided trim torus right along the outer hem
  const trim = new THREE.Mesh(
    new THREE.TorusGeometry(1.96, 0.026, 8, 64),
    new THREE.MeshStandardMaterial({ color: '#d8b263', roughness: 0.32, metalness: 0.78 })
  );
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.028;
  group.add(trim);

  return group;
}

/**
 * Faceted 3D pyramidal starburst geometry (true sharp Moravian/Bethlehem crystal points!)
 */
function createFacetedStarMesh(outerR, innerR, depth, points, mat) {
  const verts = [];
  const frontApex = [0, 0, depth];
  const backApex = [0, 0, -depth];
  const ring = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    ring.push([Math.cos(a) * r, Math.sin(a) * r, 0]);
  }
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const p1 = ring[i];
    const p2 = ring[(i + 1) % n];
    verts.push(...frontApex, ...p1, ...p2);
    verts.push(...backApex, ...p2, ...p1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

/**
 * Pure analytical float GLSL camera-facing billboard glow for the star topper.
 * Eliminates 8-bit CanvasTexture alpha/sRGB quantization and premultiplied-alpha black dots
 * on all GPUs (Metal/Safari/DirectX/ANGLE/SwiftShader). Every RGB component is strictly >= 0.
 */
function createStarGlowBillboard(initialColor) {
  const geo = new THREE.PlaneGeometry(1, 1);
  const uniforms = {
    uGlowColor: { value: new THREE.Color(initialColor) },
    uIntensity: { value: 0.15 },
    uScale: { value: 1.8 },
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: `
      uniform float uScale;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        // Always face camera cleanly right behind the 3D faceted star center
        vec4 mvOrigin = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mvOrigin.z -= 0.08;
        mvOrigin.xy += position.xy * uScale;
        gl_Position = projectionMatrix * mvOrigin;
      }
    `,
    fragmentShader: `
      uniform vec3 uGlowColor;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - vec2(0.5);
        float d = length(p) * 2.0; // 0 center -> 1 quad edge
        if (d > 1.0) discard;

        float mask = smoothstep(1.0, 0.58, d);
        float core = exp(-d * d * 24.0);
        float halo = exp(-d * d * 5.2) * 0.44;

        float ang = atan(p.y, p.x);
        float r = max(length(p), 0.0001);
        float spikeMain = pow(max(0.0, abs(cos(ang * 2.0))), 64.0) * exp(-r * 6.0) * 0.58;
        float spikeDiag = pow(max(0.0, abs(cos(ang * 2.0 + 0.785398))), 96.0) * exp(-r * 9.5) * 0.28;

        float energy = max(0.0, (core + halo + spikeMain + spikeDiag) * mask * uIntensity);
        vec3 warmCore = vec3(1.0, 0.97, 0.88);
        vec3 col = max(vec3(0.0), mix(uGlowColor, warmCore, clamp(core * 0.75 + spikeMain * 0.55, 0.0, 1.0)));
        // Strict non-negative additive RGB with alpha=1.0 prevents darkening artifacts mathematically
        gl_FragColor = vec4(col * energy, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

export function createChristmasTree(initialTheme, isMobile) {
  const group = new THREE.Group();
  group.name = 'ChristmasTree';

  const rand = createRng(42191);

  // 1. Plush quilted ivory tree skirt + gold hem hiding the stand
  group.add(createTreeSkirt());

  // 2. Natural slightly tapered woody trunk (tucked cleanly below crown tip so nothing dark pokes under star)
  const barkTex = createBarkTexture();
  const trunkMat = new THREE.MeshStandardMaterial({
    map: barkTex,
    roughness: 0.94,
    metalness: 0.02,
  });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.28, TREE_HEIGHT + 0.05, 14),
    trunkMat
  );
  trunk.position.y = (TREE_HEIGHT + 0.05) / 2;
  trunk.castShadow = !isMobile;
  trunk.receiveShadow = true;
  group.add(trunk);

  // 3. Textured deep-foliage inner cone (uses dense tiled needle texture, never a flat solid green cone!)
  const innerTex = createInnerNeedleTile();
  const innerGeo = new THREE.CylinderGeometry(0.05, TREE_BASE_RADIUS * 0.62, TREE_HEIGHT * 0.94, 24, 16, false);
  const ip = innerGeo.attributes.position;
  for (let i = 0; i < ip.count; i++) {
    const x = ip.getX(i);
    const y = ip.getY(i);
    const z = ip.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.04) {
      const worldY = y + TREE_BASE_Y + TREE_HEIGHT * 0.47;
      const targetR = getTreeRadiusAt(worldY) * 0.64;
      const ang = Math.atan2(z, x);
      const bump = 0.88 + 0.16 * Math.sin(worldY * 7.4 + ang * 7.0);
      ip.setX(i, Math.cos(ang) * targetR * bump);
      ip.setZ(i, Math.sin(ang) * targetR * bump);
    }
  }
  innerGeo.computeVertexNormals();
  const innerCoreMat = new THREE.MeshStandardMaterial({
    map: innerTex,
    color: '#1b4731',
    emissive: '#071810',
    emissiveIntensity: 0.35,
    roughness: 0.95,
    metalness: 0.0,
  });
  const innerCore = new THREE.Mesh(innerGeo, innerCoreMat);
  innerCore.position.y = TREE_BASE_Y + TREE_HEIGHT * 0.47;
  group.add(innerCore);

  // 4. Procedural whorls of curved wooden branches + dense 3D V-shaped fir needle sprays
  const sprayTex = createFirSprayTexture(isMobile ? 512 : 512);
  const sprayGeo = createCurvedDihedralSprayGeometry();

  const boughUniforms = {
    uBulbGlowColor: { value: new THREE.Color(initialTheme.treeGlow) },
    uLitProgress: { value: 0 },
    uAudioBoost: { value: 0 },
  };

  const boughMat = new THREE.MeshStandardMaterial({
    map: sprayTex,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.0,
    envMapIntensity: 0.20,
    color: new THREE.Color('#eef2e6'),
    emissive: new THREE.Color('#0f2612'),
    emissiveIntensity: 0.28,
  });

  // Inject baked interior fairy-light bounce glow into every needle spray!
  boughMat.onBeforeCompile = (shader) => {
    shader.uniforms.uBulbGlowColor = boughUniforms.uBulbGlowColor;
    shader.uniforms.uLitProgress = boughUniforms.uLitProgress;
    shader.uniforms.uAudioBoost = boughUniforms.uAudioBoost;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aBulbGlow;
        attribute float aTierT;
        varying float vBulbGlow;
        varying float vTierT;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vBulbGlow = aBulbGlow;
        vTierT = aTierT;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uBulbGlowColor;
        uniform float uLitProgress;
        uniform float uAudioBoost;
        varying float vBulbGlow;
        varying float vTierT;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float firLit = smoothstep(vTierT * 0.70, vTierT * 0.70 + 0.24, uLitProgress);
        // Multiply by actual needle albedo (diffuseColor.rgb) so bulbs cast rich warm light
        // across pine textures instead of washing branches into flat pastel silhouettes!
        totalEmissiveRadiance += diffuseColor.rgb * uBulbGlowColor * vBulbGlow * firLit * (0.65 + 0.22 * uAudioBoost);`
      );
  };

  const sprayMatrices = [];
  const sprayColors = [];
  const sprayCenters = []; // world pos for baking garland light
  const sprayTierTs = [];

  const whorls = isMobile ? 15 : 18;
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const goldenAngle = 2.3999632;

  for (let w = 0; w < whorls; w++) {
    const t = w / (whorls - 1); // 0 bottom skirt -> 1 upper crown
    const y = TREE_BASE_Y + t * (TREE_HEIGHT - 0.14);
    const maxR = getTreeRadiusAt(y);
    const boughCount = Math.max(5, Math.round((isMobile ? 9 : 11) * (1 - t * 0.56) + 3));
    const whorlRot = w * goldenAngle;

    for (let b = 0; b < boughCount; b++) {
      const baseAngle = whorlRot + (b / boughCount) * Math.PI * 2 + (rand() - 0.5) * 0.22;
      const dirX = Math.cos(baseAngle);
      const dirZ = Math.sin(baseAngle);

      const branchLen = maxR * (0.9 + rand() * 0.1);
      const droopFactor = THREE.MathUtils.lerp(0.24, 0.05, t);
      const p0 = new THREE.Vector3(dirX * 0.08, y, dirZ * 0.08);
      const p1 = new THREE.Vector3(dirX * branchLen * 0.58, y - branchLen * droopFactor, dirZ * branchLen * 0.58);
      const p2 = new THREE.Vector3(dirX * branchLen, y - branchLen * droopFactor * 0.55 + (t > 0.65 ? 0.09 : 0.03), dirZ * branchLen);
      const bCurve = new THREE.QuadraticBezierCurve3(p0, p1, p2);

      // Sculpted fuller overlapping sprays (fewer draws, richer silhouette, minimal overdraw)
      const spraysAlong = t > 0.72 ? 2 : isMobile ? 2 : 3;

      for (let s = 0; s < spraysAlong; s++) {
        const u = spraysAlong === 1 ? 0.55 : spraysAlong === 2 ? 0.34 + s * 0.44 : 0.22 + s * 0.31;
        const pos = bCurve.getPoint(u);
        const tangent = bCurve.getTangent(u);

        const subSides = !isMobile && u > 0.32 && u < 0.72 && t < 0.62 && b % 2 === 0 ? [-1, 0, 1] : [0];
        for (const side of subSides) {
          const sideYaw = side * (0.5 + rand() * 0.2);
          const sprayLen = Math.min(
            branchLen * (0.64 - u * 0.14) + 0.2,
            THREE.MathUtils.lerp(0.92, 0.42, t) * (side === 0 ? 1.0 : 0.84)
          ) * (0.9 + rand() * 0.2);
          const sprayW = sprayLen * (1.02 + rand() * 0.26);

          dummy.position.copy(pos);
          if (side !== 0) {
            const perpX = -dirZ * side;
            const perpZ = dirX * side;
            dummy.position.x += perpX * 0.07;
            dummy.position.z += perpZ * 0.07;
            dummy.position.y += (rand() - 0.5) * 0.05;
          }

          dummy.rotation.order = 'YXZ';
          const yaw = Math.atan2(tangent.x, tangent.z) + sideYaw;
          const pitch = THREE.MathUtils.lerp(1.42, 0.78, Math.pow(t, 1.08)) + (rand() - 0.5) * 0.15 - (side === 0 ? 0.05 : 0.0);
          dummy.rotation.y = yaw;
          dummy.rotation.x = pitch;
          dummy.rotation.z = side * 0.16 + (rand() - 0.5) * 0.18;
          dummy.scale.set(sprayW, sprayLen, sprayLen);
          dummy.updateMatrix();
          sprayMatrices.push(dummy.matrix.clone());

          const depthShade = THREE.MathUtils.lerp(0.72, 1.12, u);
          const tierLift = 0.90 + t * 0.18;
          const jitter = 0.93 + rand() * 0.14;
          const lum = depthShade * tierLift * jitter;
          tmpColor.setRGB(lum * 0.92, lum * 1.04, lum * 0.78);
          sprayColors.push(tmpColor.clone());

          const center = dummy.position.clone().addScaledVector(
            new THREE.Vector3(Math.sin(yaw), 0.1, Math.cos(yaw)),
            sprayLen * 0.45
          );
          sprayCenters.push(center);
          sprayTierTs.push(t);
        }
      }
    }
  }

  // Soft lush crown tuft hugging the very top leader stem
  for (let ring = 0; ring < 2; ring++) {
    const cnt = ring === 0 ? 5 : 5;
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * Math.PI * 2 + ring * 0.5;
      dummy.position.set(Math.cos(a) * (0.04 + ring * 0.02), TREE_TOP_Y - (0.28 + ring * 0.22), Math.sin(a) * (0.04 + ring * 0.02));
      dummy.rotation.order = 'YXZ';
      dummy.rotation.y = a;
      dummy.rotation.x = 0.34 + ring * 0.28;
      dummy.rotation.z = 0;
      const sc = ring === 0 ? 0.32 : 0.42;
      dummy.scale.set(sc * 0.95, sc * 1.15, sc);
      dummy.updateMatrix();
      sprayMatrices.push(dummy.matrix.clone());
      sprayColors.push(new THREE.Color('#c2dab4'));
      sprayCenters.push(dummy.position.clone());
      sprayTierTs.push(0.96);
    }
  }

  // Build InstancedBufferAttributes for baked garland glow & lighting-ritual tier height
  const count = sprayMatrices.length;
  const glowArr = new Float32Array(count).fill(0.18);
  const tierArr = new Float32Array(sprayTierTs);
  sprayGeo.setAttribute('aBulbGlow', new THREE.InstancedBufferAttribute(glowArr, 1));
  sprayGeo.setAttribute('aTierT', new THREE.InstancedBufferAttribute(tierArr, 1));

  const sprayInst = new THREE.InstancedMesh(sprayGeo, boughMat, count);
  // Inner core + contact shadow ground the tree cleanly without expensive per-needle alpha shadows
  sprayInst.castShadow = false;
  sprayInst.receiveShadow = false;
  for (let i = 0; i < count; i++) {
    sprayInst.setMatrixAt(i, sprayMatrices[i]);
    sprayInst.setColorAt(i, sprayColors[i]);
  }
  sprayInst.instanceMatrix.needsUpdate = true;
  if (sprayInst.instanceColor) sprayInst.instanceColor.needsUpdate = true;
  group.add(sprayInst);

  // 5. Exquisite Faceted Crystal-Gold Starburst Topper
  const starGroup = new THREE.Group();
  starGroup.position.set(0, TREE_TOP_Y + 0.36, 0);

  const goldStarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialTheme.starColor),
    emissive: new THREE.Color(initialTheme.starGlow),
    emissiveIntensity: 0.32,
    roughness: 0.16,
    metalness: 0.92,
  });
  const crystalCoreMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fffaf0'),
    emissive: new THREE.Color(initialTheme.starColor),
    emissiveIntensity: 0.38,
    roughness: 0.08,
    metalness: 0.35,
  });

  // Primary slender 4-point Bethlehem faceted star
  const mainStar = createFacetedStarMesh(0.49, 0.13, 0.11, 4, goldStarMat);
  starGroup.add(mainStar);

  // Secondary rotated 4-point crystal star (forms regal 8-point faceted compass star)
  const diagStar = createFacetedStarMesh(0.32, 0.1, 0.095, 4, crystalCoreMat);
  diagStar.rotation.z = Math.PI / 4;
  starGroup.add(diagStar);

  // Slender delicate gold wire rays with tiny pearl finials between main points
  const rayMat = new THREE.MeshStandardMaterial({
    color: '#ebd08a',
    roughness: 0.2,
    metalness: 0.95,
    emissive: new THREE.Color(initialTheme.starGlow),
    emissiveIntensity: 0.22,
  });
  const rayGeo = new THREE.CylinderGeometry(0.004, 0.009, 0.34, 6);
  const pearlGeo = new THREE.SphereGeometry(0.022, 10, 10);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const holder = new THREE.Group();
    holder.rotation.z = a;
    const ray = new THREE.Mesh(rayGeo, rayMat);
    ray.position.y = 0.22;
    holder.add(ray);
    const pearl = new THREE.Mesh(pearlGeo, crystalCoreMat);
    pearl.position.y = 0.39;
    holder.add(pearl);
    starGroup.add(holder);
  }

  // Ornate brass spiral spring base collar hugging top leader branch
  const spiralPts = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const ang = u * Math.PI * 2 * 3.5;
    const rad = THREE.MathUtils.lerp(0.11, 0.032, u);
    spiralPts.push(new THREE.Vector3(Math.cos(ang) * rad, -0.46 + u * 0.34, Math.sin(ang) * rad));
  }
  const spiralGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 48, 0.011, 6, false);
  starGroup.add(new THREE.Mesh(spiralGeo, rayMat));

  // Pure GLSL analytical 8-point starburst glow billboard (zero CanvasTexture black-dot artifacts!)
  const starGlow = createStarGlowBillboard(initialTheme.starGlow);
  starGroup.add(starGlow.mesh);

  // Invisible generous hit sphere so clicking/tapping the star is effortless
  const starHitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  starHitMesh.userData = { type: 'star' };
  starGroup.add(starHitMesh);

  group.add(starGroup);

  // Bake localized proximity glow from fairy bulbs into each fir spray
  function bakeBulbGlow(bulbList = []) {
    if (!bulbList.length) return;
    const attr = sprayGeo.getAttribute('aBulbGlow');
    for (let i = 0; i < count; i++) {
      const p = sprayCenters[i];
      let energy = 0.02;
      for (let j = 0; j < bulbList.length; j++) {
        const bp = bulbList[j].pos;
        const dx = p.x - bp.x;
        const dy = p.y - bp.y;
        const dz = p.z - bp.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > 0.95) continue;
        energy += 0.014 / (0.08 + d2);
      }
      attr.setX(i, Math.min(0.62, energy));
    }
    attr.needsUpdate = true;
  }

  const targetStarColor = new THREE.Color(initialTheme.starColor);
  const targetGlowColor = new THREE.Color(initialTheme.starGlow);
  const targetTreeGlow = new THREE.Color(initialTheme.treeGlow);

  function setTheme(theme) {
    targetStarColor.set(theme.starColor);
    targetGlowColor.set(theme.starGlow);
    targetTreeGlow.set(theme.treeGlow);
  }

  function update(dt, elapsed, litProgress, audioEnergy) {
    const k = Math.min(1, dt * 4);
    goldStarMat.color.lerp(targetStarColor, k);
    goldStarMat.emissive.lerp(targetGlowColor, k);
    crystalCoreMat.emissive.lerp(targetStarColor, k);
    rayMat.emissive.lerp(targetGlowColor, k);
    starGlow.uniforms.uGlowColor.value.lerp(targetGlowColor, k);
    boughUniforms.uBulbGlowColor.value.lerp(targetTreeGlow, k);

    boughUniforms.uLitProgress.value = litProgress;
    boughUniforms.uAudioBoost.value = audioEnergy;

    const starLit = THREE.MathUtils.smoothstep(litProgress, 0.72, 1.0);
    const twinkle = 0.94 + 0.06 * Math.sin(elapsed * 3.1) + audioEnergy * 0.16 * starLit;
    goldStarMat.emissiveIntensity = (0.28 + starLit * 0.95) * twinkle;
    crystalCoreMat.emissiveIntensity = (0.34 + starLit * 1.15) * twinkle;
    rayMat.emissiveIntensity = (0.16 + starLit * 0.65) * twinkle;
    starGlow.uniforms.uIntensity.value = (0.16 + starLit * 0.72) * (0.94 + 0.08 * Math.sin(elapsed * 2.4) + audioEnergy * 0.14);
    starGlow.uniforms.uScale.value = 1.65 + starLit * 1.05 + audioEnergy * 0.25 * starLit;

    starGroup.rotation.y = elapsed * 0.32;
  }

  return {
    group,
    starHitMesh,
    bakeBulbGlow,
    setTheme,
    update,
  };
}
