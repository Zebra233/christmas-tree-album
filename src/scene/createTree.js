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
 * Outer botanical foliage tip radius matching real multi-angle fir sprays on both desktop & mobile.
 */
export function getOuterFoliageRadiusAt(y) {
  const t = THREE.MathUtils.clamp((y - TREE_BASE_Y) / TREE_HEIGHT, 0, 1);
  return getTreeRadiusAt(y) + THREE.MathUtils.lerp(0.24, 0.10, t);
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
 * Load a pre-processed botanical branch cutout texture (RGB-dilated RGBA PNG to avoid mip white fringes).
 */
function loadBranchTexture(loader, path, anisotropy) {
  const tex = loader.load(path);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Shared AAA foliage material (SpeedTree / WardenWood style):
 * - Macro-photographed fir/spruce cutout with zero white halo
 * - Fragment-level conical normal transfer blended 78% toward smooth outward tree cone normal
 *   (completely removes dark undersides & flat horizontal zebra shelves!)
 * - Soft foliage self-bounce + warm subsurface glow from interior fairy lights
 */
function createFoliageMaterial(map, boughUniforms, tintHex) {
  const mat = new THREE.MeshStandardMaterial({
    map,
    alphaTest: 0.26,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.0,
    envMapIntensity: 0.12,
    color: new THREE.Color(tintHex),
    emissive: new THREE.Color('#000000'),
    emissiveIntensity: 1.0,
  });

  mat.customProgramCacheKey = () => 'fir-conical-foliage-v2';

  mat.onBeforeCompile = (shader) => {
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
        varying float vTierT;
        varying vec3 vConeViewNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vBulbGlow = aBulbGlow;
        vTierT = aTierT;
        vec4 _fw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          _fw = instanceMatrix * _fw;
        #endif
        _fw = modelMatrix * _fw;
        vec3 _coneDir = normalize(vec3(_fw.x, max(length(_fw.xz), 0.14) * 0.44 + 0.20, _fw.z));
        vConeViewNormal = normalize((viewMatrix * vec4(_coneDir, 0.0)).xyz);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uBulbGlowColor;
        uniform float uLitProgress;
        uniform float uAudioBoost;
        varying float vBulbGlow;
        varying float vTierT;
        varying vec3 vConeViewNormal;`
      )
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
        // Blend BOTH front & back faces smoothly toward outward-upward tree cone normal
        // so the evergreen crown shades as a plush continuous 3D volume with zero black undersides
        normal = normalize(mix(normal, normalize(vConeViewNormal), 0.78));`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float firLit = smoothstep(vTierT * 0.70, vTierT * 0.70 + 0.24, uLitProgress);
        // Gentle deep-forest self-bounce + warm translucent fairy-light wrap inside pine needles
        totalEmissiveRadiance += diffuseColor.rgb * 0.22;
        totalEmissiveRadiance += diffuseColor.rgb * uBulbGlowColor * vBulbGlow * firLit * (0.74 + 0.22 * uAudioBoost);`
      );
  };

  return mat;
}

/**
 * 3D arched V-cup needle spray geometry (8 tris per spray for blazing 60 FPS on mobile Safari).
 * Gives delicate side-profile curvature and gravity droop without bulky shelf flatness.
 */
function createCurvedDihedralSprayGeometry(cupDepth = 0.24, droop = 0.16) {
  const segX = 2;
  const segY = 2;
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY; // 0 base -> 1 tip
    // Natural gravity arch bowing slightly outward/downward (+Z), gently curling tip slightly upward (-Z)
    const zDroop = Math.sin(v * Math.PI * 0.80) * droop - Math.pow(v, 3) * (droop * 0.45);
    const yPos = v;

    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX; // 0 left -> 1 right
      const xCentered = u - 0.5;
      // Soft curved botanical cup across spray wings
      const vLift = -Math.abs(xCentered) * cupDepth;
      positions.push(xCentered, yPos, zDroop + vLift);

      const n = new THREE.Vector3(xCentered * 0.65, 0.30 + v * 0.25, -0.88).normalize();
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

        float mask = smoothstep(1.0, 0.54, d);
        float core = exp(-d * d * 28.0);
        float halo = exp(-d * d * 7.2) * 0.26;

        float ang = atan(p.y, p.x);
        float r = max(length(p), 0.0001);
        float spikeMain = pow(max(0.0, abs(cos(ang * 2.0))), 104.0) * exp(-r * 6.8) * 0.52;
        float spikeDiag = pow(max(0.0, abs(cos(ang * 2.0 + 0.785398))), 136.0) * exp(-r * 10.5) * 0.24;

        float energy = max(0.0, (core + halo + spikeMain + spikeDiag) * mask * uIntensity);
        vec3 warmCore = vec3(1.0, 0.96, 0.86);
        vec3 col = max(vec3(0.0), mix(uGlowColor, warmCore, clamp(core * 0.65 + spikeMain * 0.5, 0.0, 1.0)));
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
  const texLoader = new THREE.TextureLoader();
  const maxAniso = isMobile ? 4 : 8;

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
  trunk.receiveShadow = false;
  group.add(trunk);

  // 3. Dense photorealistic inner pine-needle canopy cone (zero black voids between boughs!)
  const innerTex = texLoader.load('./textures/fir-inner-tile.jpg');
  innerTex.wrapS = THREE.RepeatWrapping;
  innerTex.wrapT = THREE.RepeatWrapping;
  innerTex.repeat.set(5, 4);
  innerTex.colorSpace = THREE.SRGBColorSpace;
  innerTex.anisotropy = maxAniso;

  const innerGeo = new THREE.CylinderGeometry(0.05, TREE_BASE_RADIUS * 0.65, TREE_HEIGHT * 0.92, 24, 16, false);
  const ip = innerGeo.attributes.position;
  for (let i = 0; i < ip.count; i++) {
    const x = ip.getX(i);
    const y = ip.getY(i);
    const z = ip.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.04) {
      const worldY = y + TREE_BASE_Y + TREE_HEIGHT * 0.46;
      const targetR = getTreeRadiusAt(worldY) * 0.67;
      const ang = Math.atan2(z, x);
      const bump = 0.88 + 0.14 * Math.sin(worldY * 7.2 + ang * 7.0);
      ip.setX(i, Math.cos(ang) * targetR * bump);
      ip.setZ(i, Math.sin(ang) * targetR * bump);
    }
  }
  innerGeo.computeVertexNormals();
  const innerCoreMat = new THREE.MeshStandardMaterial({
    map: innerTex,
    color: '#6b8861',
    emissive: '#0c2314',
    emissiveIntensity: 0.48,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.06,
  });
  const innerCore = new THREE.Mesh(innerGeo, innerCoreMat);
  innerCore.position.y = TREE_BASE_Y + TREE_HEIGHT * 0.46;
  group.add(innerCore);

  // 4. Dual-layer photorealistic botanical Nordmann fir / Norway spruce foliage
  const fullTex = loadBranchTexture(texLoader, './textures/fir-spray-full.png', maxAniso);
  const mainTex = loadBranchTexture(texLoader, './textures/fir-spray-main.png', maxAniso);

  const boughUniforms = {
    uBulbGlowColor: { value: new THREE.Color(initialTheme.treeGlow) },
    uLitProgress: { value: 0 },
    uAudioBoost: { value: 0 },
  };

  const fullMat = createFoliageMaterial(fullTex, boughUniforms, '#e4ede0');
  const mainMat = createFoliageMaterial(mainTex, boughUniforms, '#edf3e7');

  const fullGeo = createCurvedDihedralSprayGeometry(0.24, 0.14);
  const mainGeo = createCurvedDihedralSprayGeometry(0.20, 0.18);

  const layers = {
    full: { matrices: [], colors: [], centers: [], tierTs: [], geo: fullGeo, mat: fullMat },
    main: { matrices: [], colors: [], centers: [], tierTs: [], geo: mainGeo, mat: mainMat },
  };
  const limbMatrices = [];

  const whorls = isMobile ? 17 : 20;
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const goldenAngle = 2.3999632;
  const yAxis = new THREE.Vector3(0, 1, 0);
  const limbDir = new THREE.Vector3();
  const limbQuat = new THREE.Quaternion();
  const limbScale = new THREE.Vector3();
  const limbPos = new THREE.Vector3();
  const limbMat4 = new THREE.Matrix4();

  function pushSpray(layerKey, pos, yaw, pitch, stemTwist, sideTilt, sprayW, sprayLen, lum, t, tintR = 0.94, tintG = 1.02, tintB = 0.88) {
    dummy.position.copy(pos);
    dummy.rotation.set(0, 0, 0);
    dummy.rotation.order = 'YXZ';
    dummy.rotation.y = yaw;
    dummy.rotation.x = pitch;
    dummy.rotateZ(sideTilt);
    // Genuine twist around the spray's own woody stem axis (eliminates flat horizontal pancake shelves!)
    dummy.rotateY(stemTwist);
    dummy.scale.set(sprayW, sprayLen, sprayLen);
    dummy.updateMatrix();

    const L = layers[layerKey];
    L.matrices.push(dummy.matrix.clone());
    tmpColor.setRGB(lum * tintR, lum * tintG, lum * tintB);
    L.colors.push(tmpColor.clone());

    const center = dummy.position.clone().addScaledVector(
      new THREE.Vector3(Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), Math.cos(yaw) * Math.sin(pitch)),
      sprayLen * 0.45
    );
    L.centers.push(center);
    L.tierTs.push(t);
  }

  for (let w = 0; w < whorls; w++) {
    const t = w / (whorls - 1); // 0 bottom skirt -> 1 upper crown
    const y = TREE_BASE_Y + t * (TREE_HEIGHT - 0.14);
    const maxR = getTreeRadiusAt(y);
    // Keep desktop & mobile outer silhouettes closely matched so Polaroids nestle neatly on every screen
    const boughCount = Math.max(5, Math.round((isMobile ? 9 : 11) * (1 - t * 0.56) + 3));
    const whorlRot = w * goldenAngle;

    for (let b = 0; b < boughCount; b++) {
      const baseAngle = whorlRot + (b / boughCount) * Math.PI * 2 + (rand() - 0.5) * 0.24;
      const dirX = Math.cos(baseAngle);
      const dirZ = Math.sin(baseAngle);

      const branchLen = maxR * (0.86 + rand() * 0.18);
      const droopFactor = THREE.MathUtils.lerp(0.26, 0.04, t);
      const p0 = new THREE.Vector3(dirX * 0.08, y, dirZ * 0.08);
      const p1 = new THREE.Vector3(dirX * branchLen * 0.56, y - branchLen * droopFactor, dirZ * branchLen * 0.56);
      const p2 = new THREE.Vector3(
        dirX * branchLen,
        y - branchLen * droopFactor * 0.52 + (t > 0.62 ? 0.10 : 0.01),
        dirZ * branchLen
      );
      const bCurve = new THREE.QuadraticBezierCurve3(p0, p1, p2);

      // Subtle woody primary inner branch limb reaching outward from trunk
      if (t < 0.85 && (b % 2 === 0 || !isMobile)) {
        const limbEnd = bCurve.getPoint(0.76);
        limbDir.subVectors(limbEnd, p0);
        const lLen = limbDir.length();
        limbPos.addVectors(p0, limbEnd).multiplyScalar(0.5);
        limbQuat.setFromUnitVectors(yAxis, limbDir.normalize());
        const thick = THREE.MathUtils.lerp(1.0, 0.42, t);
        limbScale.set(thick, lLen, thick);
        limbMat4.compose(limbPos, limbQuat, limbScale);
        limbMatrices.push(limbMat4.clone());
      }

      const yawBase = Math.atan2(dirX, dirZ);

      // 1) Inner-to-mid lush Norway spruce volume fan (full texture, multi-angle stem twist!)
      const innerCount = t > 0.72 ? 1 : 2;
      for (let s = 0; s < innerCount; s++) {
        const u = innerCount === 1 ? 0.24 : 0.14 + s * 0.28;
        const pos = bCurve.getPoint(u);
        const tangent = bCurve.getTangent(u);
        const yaw = Math.atan2(tangent.x, tangent.z) + (rand() - 0.5) * 0.22;
        const pitch = THREE.MathUtils.lerp(1.28, 0.76, Math.pow(t, 1.0)) + (rand() - 0.5) * 0.34;
        const twistSign = (w + b + s) % 2 === 0 ? 1 : -1;
        const stemTwist = twistSign * (0.28 + rand() * 0.40);
        const sprayLen = Math.min(
          branchLen * (0.56 - u * 0.10) + 0.22,
          THREE.MathUtils.lerp(0.86, 0.40, t)
        ) * (0.90 + rand() * 0.20);
        const sprayW = sprayLen * (1.06 + rand() * 0.24);
        const lum = THREE.MathUtils.lerp(0.68, 0.92, u) * (0.90 + t * 0.16) * (0.92 + rand() * 0.16);
        pushSpray('full', pos, yaw, pitch, stemTwist, (rand() - 0.5) * 0.20, sprayW, sprayLen, lum, t, 0.92, 1.0, 0.88);
      }

      // 2) Angled cross-filler spray on alternate lower/mid boughs (breaks up horizontal whorl gaps completely!)
      if (t < 0.78 && (b % 2 === 0 || (!isMobile && b % 3 === 1))) {
        const pos = bCurve.getPoint(0.42 + rand() * 0.12);
        const crossSign = (w + b) % 2 === 0 ? 1 : -1;
        const yaw = yawBase + crossSign * (0.26 + rand() * 0.22);
        const pitch = THREE.MathUtils.lerp(1.52, 0.92, t) + (rand() - 0.5) * 0.24;
        const stemTwist = crossSign * (0.62 + rand() * 0.36);
        const sprayLen = THREE.MathUtils.lerp(0.76, 0.38, t) * (0.88 + rand() * 0.18);
        const sprayW = sprayLen * (0.98 + rand() * 0.20);
        const lum = THREE.MathUtils.lerp(0.78, 1.0, t) * (0.90 + rand() * 0.16);
        pushSpray('full', pos, yaw, pitch, stemTwist, crossSign * 0.18, sprayW, sprayLen, lum, t, 0.90, 1.02, 0.87);
      }

      // 3) Outer crisp feathery Nordmann fir tip sprays (defines the natural evergreen silhouette!)
      const tipSides = t < 0.65 && (b % 2 === 0 || !isMobile) ? [-1, 0, 1] : [0];
      for (const side of tipSides) {
        const u = side === 0 ? (t > 0.72 ? 0.50 : 0.64) : 0.52;
        const pos = bCurve.getPoint(u);
        if (side !== 0) {
          pos.x += -dirZ * side * 0.08;
          pos.z += dirX * side * 0.08;
          pos.y += (rand() - 0.5) * 0.06;
        }
        const tangent = bCurve.getTangent(u);
        const yaw = Math.atan2(tangent.x, tangent.z) + side * (0.48 + rand() * 0.20) + (rand() - 0.5) * 0.12;
        // Gently drooping lower tips, lifting upper crown tips — varied so zero flat shelf lines!
        const basePitch = side === 0
          ? THREE.MathUtils.lerp(1.48, 0.76, Math.pow(t, 0.96))
          : THREE.MathUtils.lerp(1.36, 0.86, t);
        const pitch = basePitch + (rand() - 0.5) * 0.28;
        const stemTwist = side !== 0
          ? side * (0.42 + rand() * 0.28)
          : (((w + b) % 2 === 0 ? 1 : -1) * (0.18 + rand() * 0.34));
        const sprayLen = Math.min(
          branchLen * (side === 0 ? 0.44 : 0.38) + 0.26,
          THREE.MathUtils.lerp(0.84, 0.38, t) * (side === 0 ? 1.0 : 0.84)
        ) * (0.90 + rand() * 0.18);
        const sprayW = sprayLen * (1.02 + rand() * 0.20);
        const lum = (side === 0 ? 1.06 : 0.96) * (0.92 + t * 0.14) * (0.92 + rand() * 0.16);
        pushSpray('main', pos, yaw, pitch, stemTwist, side * 0.16 + (rand() - 0.5) * 0.14, sprayW, sprayLen, lum, t, 0.95, 1.04, 0.86);
      }
    }
  }

  // Soft lush crown tuft hugging the very top leader stem right below star collar
  for (let ring = 0; ring < 2; ring++) {
    const cnt = ring === 0 ? 5 : 6;
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * Math.PI * 2 + ring * 0.52;
      const pos = new THREE.Vector3(
        Math.cos(a) * (0.035 + ring * 0.025),
        TREE_TOP_Y - (0.26 + ring * 0.22),
        Math.sin(a) * (0.035 + ring * 0.025)
      );
      const sc = ring === 0 ? 0.32 : 0.42;
      pushSpray(
        'main',
        pos,
        Math.atan2(Math.cos(a), Math.sin(a)),
        0.30 + ring * 0.26 + (rand() - 0.5) * 0.10,
        (i % 2 === 0 ? 1 : -1) * 0.24,
        0,
        sc * 0.92,
        sc * 1.15,
        1.04,
        0.96
      );
    }
  }

  // Add subtle instanced primary woody limbs (1 draw call)
  if (limbMatrices.length > 0) {
    const limbGeo = new THREE.CylinderGeometry(0.011, 0.032, 1, 5);
    const limbInst = new THREE.InstancedMesh(limbGeo, trunkMat, limbMatrices.length);
    for (let i = 0; i < limbMatrices.length; i++) {
      limbInst.setMatrixAt(i, limbMatrices[i]);
    }
    limbInst.instanceMatrix.needsUpdate = true;
    group.add(limbInst);
  }

  // Build InstancedMesh for both botanical layers (full inner spruce + main outer Nordmann fir)
  Object.values(layers).forEach((L) => {
    const count = L.matrices.length;
    const glowArr = new Float32Array(count).fill(0.14);
    const tierArr = new Float32Array(L.tierTs);
    L.geo.setAttribute('aBulbGlow', new THREE.InstancedBufferAttribute(glowArr, 1));
    L.geo.setAttribute('aTierT', new THREE.InstancedBufferAttribute(tierArr, 1));

    const inst = new THREE.InstancedMesh(L.geo, L.mat, count);
    inst.castShadow = false;
    inst.receiveShadow = false;
    for (let i = 0; i < count; i++) {
      inst.setMatrixAt(i, L.matrices[i]);
      inst.setColorAt(i, L.colors[i]);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    group.add(inst);
  });

  // 5. Exquisite Faceted Crystal-Gold Starburst Topper (tuned to stay crisp & jewel-like on iPhone OLED!)
  const starGroup = new THREE.Group();
  starGroup.position.set(0, TREE_TOP_Y + 0.36, 0);

  const goldStarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialTheme.starColor),
    emissive: new THREE.Color(initialTheme.starGlow),
    emissiveIntensity: 0.16,
    roughness: 0.16,
    metalness: 0.92,
  });
  const crystalCoreMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fffaf0'),
    emissive: new THREE.Color(initialTheme.starColor),
    emissiveIntensity: 0.20,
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
    emissiveIntensity: 0.12,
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

  // Bake localized proximity glow from fairy bulbs into BOTH botanical spray layers
  function bakeBulbGlow(bulbList = []) {
    if (!bulbList.length) return;
    Object.values(layers).forEach((L) => {
      const attr = L.geo.getAttribute('aBulbGlow');
      for (let i = 0; i < L.centers.length; i++) {
        const p = L.centers[i];
        let energy = 0.02;
        for (let j = 0; j < bulbList.length; j++) {
          const bp = bulbList[j].pos;
          const dx = p.x - bp.x;
          const dy = p.y - bp.y;
          const dz = p.z - bp.z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > 0.95) continue;
          energy += 0.015 / (0.08 + d2);
        }
        attr.setX(i, Math.min(0.64, energy));
      }
      attr.needsUpdate = true;
    });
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

    // Balanced jewel-like star glow that sparkles warmly while keeping facets sharp on mobile HDR/OLED
    const starLit = THREE.MathUtils.smoothstep(litProgress, 0.72, 1.0);
    const twinkle = 0.94 + 0.06 * Math.sin(elapsed * 3.1) + audioEnergy * 0.12 * starLit;
    goldStarMat.emissiveIntensity = (0.14 + starLit * 0.44) * twinkle;
    crystalCoreMat.emissiveIntensity = (0.18 + starLit * 0.56) * twinkle;
    rayMat.emissiveIntensity = (0.09 + starLit * 0.30) * twinkle;
    starGlow.uniforms.uIntensity.value = (0.06 + starLit * 0.38) * (0.94 + 0.08 * Math.sin(elapsed * 2.4) + audioEnergy * 0.10);
    starGlow.uniforms.uScale.value = 1.42 + starLit * 0.72 + audioEnergy * 0.14 * starLit;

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
