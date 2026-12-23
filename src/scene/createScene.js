import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

function createSnowGroundTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#c8d2de';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 720; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 10 + Math.random() * 38;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    const bright = Math.random() > 0.48 ? 245 : 178;
    grad.addColorStop(0, `rgba(${bright}, ${bright + 4}, ${Math.min(255, bright + 10)}, 0.08)`);
    grad.addColorStop(1, 'rgba(200, 210, 222, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 1100; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.18 + Math.random() * 0.42})`;
    ctx.fillRect(x, y, 1.3, 1.3);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(7, 7);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createWoodFloorTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const planks = 8;
  const ph = size / planks;
  let seed = 7319;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let p = 0; p < planks; p++) {
    const y = p * ph;
    const shade = 0.86 + rand() * 0.24;
    const r = Math.round(98 * shade);
    const g = Math.round(68 * shade);
    const b = Math.round(46 * shade);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y, size, ph);

    // Fine wood grain fibers
    for (let i = 0; i < 65; i++) {
      const gy = y + rand() * ph;
      ctx.strokeStyle = rand() > 0.45 ? 'rgba(42,24,12,0.22)' : 'rgba(165,120,82,0.12)';
      ctx.lineWidth = 0.8 + rand() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(size * 0.3, gy + (rand() - 0.5) * 4, size * 0.7, gy + (rand() - 0.5) * 4, size, gy);
      ctx.stroke();
    }

    // Plank horizontal bevel seam
    ctx.fillStyle = 'rgba(20, 10, 4, 0.55)';
    ctx.fillRect(0, y, size, 2);
    ctx.fillStyle = 'rgba(255, 215, 175, 0.08)';
    ctx.fillRect(0, y + 2, size, 1.5);

    // Staggered vertical plank end joint
    const jx = Math.floor(((p * 173 + 90) % size));
    ctx.fillStyle = 'rgba(20, 10, 4, 0.52)';
    ctx.fillRect(jx, y, 2, ph);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCobblestoneTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Snowy mortar base
  ctx.fillStyle = '#aeb9cc';
  ctx.fillRect(0, 0, size, size);

  let seed = 4192;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const rows = 18;
  const cols = 12;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const ox = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + ox + 2.5;
      const y = r * rh + 2.5;
      const w = cw - 5;
      const h = rh - 5;
      const s = 0.88 + rand() * 0.2;
      const cr = Math.round(138 * s);
      const cg = Math.round(148 * s);
      const cb = Math.round(168 * s);
      ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 5);
      ctx.fill();

      ctx.fillStyle = `rgba(220, 230, 246, ${0.28 + rand() * 0.28})`;
      ctx.beginPath();
      ctx.roundRect(x + 1, y + 1, w - 2, h * 0.56, 4);
      ctx.fill();
    }
  }

  // Generous powdery snow dusting across the cobblestone plaza
  for (let i = 0; i < 64; i++) {
    const sx = rand() * size;
    const sy = rand() * size;
    const sr = 28 + rand() * 68;
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
    grad.addColorStop(0, `rgba(218, 228, 244, ${0.38 + rand() * 0.30})`);
    grad.addColorStop(1, 'rgba(218, 228, 244, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(11, 11);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGroundAlphaMap() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.20, size / 2, size / 2, size * 0.49);
  g.addColorStop(0.0, 'rgba(255,255,255,1)');
  g.addColorStop(0.55, 'rgba(255,255,255,1)');
  g.addColorStop(0.84, 'rgba(130,130,130,1)');
  g.addColorStop(1.0, 'rgba(0,0,0,1)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

function createVelvetFloorTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#382a3a';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,220,235,0.035)' : 'rgba(10,5,15,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftHaloTexture(innerColor = 'rgba(255,214,132,0.55)', midColor = 'rgba(255, 198, 120, 0.16)') {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.42, midColor);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural equirectangular night-sky + golden fairy-light bokeh environment map.
 */
function createNightEnvironmentMap(renderer) {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#071124');
  grad.addColorStop(0.32, '#142644');
  grad.addColorStop(0.50, '#2c3d58');
  grad.addColorStop(0.58, '#4a3d32');
  grad.addColorStop(0.75, '#1d2635');
  grad.addColorStop(1.0, '#0a101d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const moonGrad = ctx.createRadialGradient(w * 0.22, h * 0.24, 4, w * 0.22, h * 0.24, 72);
  moonGrad.addColorStop(0, 'rgba(235, 244, 255, 0.95)');
  moonGrad.addColorStop(0.35, 'rgba(170, 202, 245, 0.42)');
  moonGrad.addColorStop(1, 'rgba(170, 202, 245, 0)');
  ctx.fillStyle = moonGrad;
  ctx.fillRect(0, 0, w, h);

  const warmStrip = ctx.createRadialGradient(w * 0.72, h * 0.46, 6, w * 0.72, h * 0.46, 92);
  warmStrip.addColorStop(0, 'rgba(255, 224, 168, 0.95)');
  warmStrip.addColorStop(0.4, 'rgba(255, 186, 108, 0.45)');
  warmStrip.addColorStop(1, 'rgba(255, 170, 90, 0)');
  ctx.fillStyle = warmStrip;
  ctx.fillRect(0, 0, w, h);

  let seed = 2026;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 64; i++) {
    const x = rand() * w;
    const y = h * (0.14 + rand() * 0.62);
    const r = 4 + rand() * 14;
    const bGrad = ctx.createRadialGradient(x, y, 0, x, y, r);
    const warm = rand() > 0.25;
    bGrad.addColorStop(0, warm ? 'rgba(255, 240, 198, 0.95)' : 'rgba(220, 236, 255, 0.9)');
    bGrad.addColorStop(0.45, warm ? 'rgba(255, 196, 108, 0.45)' : 'rgba(155, 198, 255, 0.3)');
    bGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const eqTex = new THREE.CanvasTexture(canvas);
  eqTex.mapping = THREE.EquirectangularReflectionMapping;
  eqTex.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envMap = pmrem.fromEquirectangular(eqTex).texture;
  eqTex.dispose();
  pmrem.dispose();
  return envMap;
}

/**
 * Create one crossfadable panoramic backdrop cylinder layer with smooth top/bottom feathering
 * and exact sRGB->linear decoding inside EffectComposer.
 */
function createPanoramaLayer(radius = 29.0, height = 22.8) {
  const geo = new THREE.CylinderGeometry(radius, radius, height, 64, 1, true);
  const uniforms = {
    uMap: { value: null },
    uOpacity: { value: 0.0 },
    uExposure: { value: 0.95 },
    uTopFeather: { value: 0.14 },
    uBotFeather: { value: 0.08 },
    uFlipX: { value: 0.0 },
    uHasMap: { value: 0.0 },
  };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uOpacity;
      uniform float uExposure;
      uniform float uTopFeather;
      uniform float uBotFeather;
      uniform float uFlipX;
      uniform float uHasMap;
      varying vec2 vUv;
      void main() {
        if (uHasMap < 0.5 || uOpacity <= 0.002) discard;
        // Flip U horizontally by default so looking toward -Z inside the cylinder maps PNG left->right naturally
        vec2 sampleUv = vec2(uFlipX > 0.5 ? vUv.x : (1.0 - vUv.x), vUv.y);
        vec3 srgb = texture2D(uMap, sampleUv).rgb;
        // WebGL2 SRGBColorSpace textures decode sRGB->linear automatically on sample; avoid double pow(2.2)!
        vec3 lin = max(srgb, vec3(0.0)) * uExposure;
        float topFade = smoothstep(1.0, 1.0 - uTopFeather, vUv.y);
        float botFade = smoothstep(0.0, uBotFeather, vUv.y);
        float a = uOpacity * topFade * botFade;
        gl_FragColor = vec4(lin, a);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = height * 0.5 - 2.3;
  // Center u=0.25 (middle of the primary hero panel in our [orig, flip(orig)] wrap) dead-on behind the tree at -Z
  mesh.rotation.y = Math.PI / 2;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}

/**
 * Flowing animated GLSL Aurora Borealis curtain ribbons for the Nordic aurora field scene.
 */
function createAuroraCurtains() {
  const geo = new THREE.CylinderGeometry(20.2, 20.2, 13.0, 72, 1, true);
  const uniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        if (uOpacity <= 0.002) discard;
        float a1 = vUv.x * 6.28318;
        float wave1 = sin(a1 * 3.0 + uTime * 0.22 + sin(a1 * 2.0 - uTime * 0.14) * 1.4);
        float wave2 = sin(a1 * 5.0 - uTime * 0.18 + cos(a1 * 3.0 + uTime * 0.12) * 1.1);
        float curtain = max(0.0, 0.5 + 0.5 * wave1) * max(0.0, 0.45 + 0.55 * wave2);
        float rays = pow(max(0.0, 0.52 + 0.48 * sin(a1 * 26.0 + uTime * 0.55 + wave1 * 2.2)), 2.5);
        float vert = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.42, vUv.y);
        float intensity = max(0.0, curtain * (0.45 + 0.55 * rays) * vert * uOpacity * 0.34);

        vec3 emerald = vec3(0.14, 0.92, 0.62);
        vec3 cyan = vec3(0.18, 0.72, 0.96);
        vec3 violet = vec3(0.46, 0.28, 0.88);
        vec3 col = mix(emerald, cyan, smoothstep(0.2, 0.68, vUv.y));
        col = mix(col, violet, smoothstep(0.62, 0.98, vUv.y) * 0.55);
        gl_FragColor = vec4(col * intensity, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 11.4;
  mesh.visible = false;
  return { mesh, uniforms };
}

/**
 * Floating luminous particle system used for:
 * - Warm rising embers/dust motes in the cozy cabin
 * - Soft out-of-focus bokeh orbs in the velvet studio
 * - Distant twinkling streetlamp halos in the European village
 */
function createFloatingOrbs({ count, radiusMin, radiusMax, yMin, yMax, sizeMin, sizeMax, colors, speedY, seedVal, alphaScale }) {
  let seed = seedVal;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const sz = new Float32Array(count);
  const tmpC = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const r = radiusMin + rand() * (radiusMax - radiusMin);
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = yMin + rand() * (yMax - yMin);
    pos[i * 3 + 2] = Math.sin(a) * r;
    tmpC.set(colors[Math.floor(rand() * colors.length)]);
    col[i * 3] = tmpC.r;
    col[i * 3 + 1] = tmpC.g;
    col[i * 3 + 2] = tmpC.b;
    phase[i] = rand() * Math.PI * 2;
    sz[i] = sizeMin + rand() * (sizeMax - sizeMin);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));

  const uniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
    uAlphaScale: { value: alphaScale },
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: `
      attribute vec3 aColor;
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      varying vec3 vColor;
      varying float vPulse;
      void main() {
        vColor = aColor;
        vPulse = max(0.0, 0.62 + 0.38 * sin(uTime * 1.15 + aPhase * 5.0));
        vec3 p = position;
        p.x += sin(uTime * 0.25 + aPhase * 3.0) * 0.35;
        p.y += sin(uTime * 0.35 + aPhase * 4.0) * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * (280.0 / max(1.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      uniform float uAlphaScale;
      varying vec3 vColor;
      varying float vPulse;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5)) * 2.0;
        if (d > 1.0) discard;
        // Soft creamy circular lens bokeh falloff with strict non-negative additive RGB
        float disc = smoothstep(1.0, 0.72, d) * 0.42 + exp(-d * d * 4.8) * 0.58;
        float e = max(0.0, disc * vPulse * uOpacity * uAlphaScale);
        gl_FragColor = vec4(max(vec3(0.0), vColor) * e, 1.0);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.visible = false;

  function step(dt, elapsed) {
    if (speedY <= 0 || !points.visible) return;
    const arr = geo.attributes.position.array;
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] += speedY * (0.65 + (i % 5) * 0.14) * dt;
      if (arr[i * 3 + 1] > yMax) arr[i * 3 + 1] = yMin;
    }
    geo.attributes.position.needsUpdate = true;
    uniforms.uTime.value = elapsed;
  }

  return { points, uniforms, step };
}

export function createScene(container, initialTheme, initialBg, isMobile) {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(initialBg.fogColor, initialBg.fogDensity);

  const camera = new THREE.PerspectiveCamera(isMobile ? 48 : 42, width / height, 0.1, 140);
  const defaultCamPos = getDefaultCameraPosition(width / height);
  camera.position.copy(defaultCamPos);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  scene.environment = createNightEnvironmentMap(renderer);
  if ('environmentIntensity' in scene) {
    scene.environmentIntensity = 0.85;
  }

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = false;
  controls.minDistance = 4.0;
  controls.maxDistance = 18.5;
  controls.minPolarAngle = 0.24;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.target.set(0, isMobile ? 2.8 : 2.9, 0);
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.42;
  controls.update();

  // Selective soft bloom (high threshold keeps star facets sharp on mobile HDR/OLED)
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    isMobile ? 0.14 : 0.17,
    0.46,
    0.94
  );
  composer.addPass(bloomPass);

  // Seamless sky dome behind panoramic backdrops
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(initialBg.skyTop) },
    uMidColor: { value: new THREE.Color(initialBg.skyMid) },
    uBottomColor: { value: new THREE.Color(initialBg.fogColor) },
  };
  const skyGeo = new THREE.SphereGeometry(72, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float midMix = smoothstep(-0.08, 0.28, h);
        float topMix = smoothstep(0.22, 0.88, h);
        vec3 col = mix(uBottomColor, uMidColor, midMix);
        col = mix(col, uTopColor, topMix);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Distant twinkling starfield (strictly non-negative additive RGB prevents dark holes in HDR FBO!)
  const starCount = isMobile ? 480 : 980;
  const starPositions = new Float32Array(starCount * 3);
  const starPhases = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.18 + Math.random() * 0.82);
    const r = 42 + Math.random() * 20;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    starPhases[i] = Math.random() * Math.PI * 2;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
  const starUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: initialBg.starOpacity ?? 0.92 },
  };
  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: starUniforms,
    vertexShader: `
      attribute float aPhase;
      varying float vPhase;
      void main() {
        vPhase = aPhase;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (1.5 + 1.4 * sin(aPhase * 3.1)) * (250.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      varying float vPhase;
      void main() {
        if (uOpacity <= 0.01) discard;
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float twinkle = max(0.0, 0.52 + 0.48 * sin(uTime * (0.9 + fract(vPhase) * 1.4) + vPhase * 6.28));
        float alpha = smoothstep(0.5, 0.04, d) * twinkle * 0.9 * uOpacity;
        gl_FragColor = vec4(vec3(0.95, 0.97, 1.0) * alpha, 1.0);
      }
    `,
  });
  scene.add(new THREE.Points(starGeo, starMat));

  // Dual crossfading 360° panoramic backdrop cylinders (~5.76:1 matches mirrored 16:9 wraps near 1:1!)
  const panoA = createPanoramaLayer(22.0, 24.0);
  const panoB = createPanoramaLayer(21.8, 24.0);
  scene.add(panoA.mesh);
  scene.add(panoB.mesh);

  const panoLoader = new THREE.TextureLoader();
  const panoCache = new Map();
  let activeLayer = panoA;
  let outgoingLayer = panoB;
  let panoFadeProgress = 1.0;
  let currentBg = initialBg;
  let requestedBgId = initialBg.id;

  function loadPanorama(bg) {
    if (panoCache.has(bg.id)) {
      return Promise.resolve(panoCache.get(bg.id));
    }
    return new Promise((resolve, reject) => {
      panoLoader.load(
        bg.panorama,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.anisotropy = isMobile ? 2 : 4;
          panoCache.set(bg.id, tex);
          resolve(tex);
        },
        undefined,
        (err) => reject(err)
      );
    });
  }

  function applyTextureToLayer(layer, tex, bg) {
    layer.uniforms.uMap.value = tex;
    layer.uniforms.uExposure.value = bg.panoExposure ?? 0.95;
    layer.uniforms.uTopFeather.value = bg.topFeather ?? 0.14;
    layer.uniforms.uBotFeather.value = bg.botFeather ?? 0.08;
    layer.uniforms.uFlipX.value = bg.flipX ? 1.0 : 0.0;
    layer.uniforms.uHasMap.value = 1.0;
  }

  // Preload default opening background immediately
  loadPanorama(initialBg)
    .then((tex) => {
      if (requestedBgId !== initialBg.id) return;
      applyTextureToLayer(activeLayer, tex, initialBg);
      activeLayer.uniforms.uOpacity.value = 1.0;
    })
    .catch((err) => console.warn('[Scene] Failed to load initial panorama:', err));

  // Scene-specific dynamic 3D effects
  const aurora = createAuroraCurtains();
  scene.add(aurora.mesh);

  const cabinMotes = createFloatingOrbs({
    count: isMobile ? 48 : 85,
    radiusMin: 2.8,
    radiusMax: 11.5,
    yMin: 0.4,
    yMax: 7.2,
    sizeMin: 0.12,
    sizeMax: 0.28,
    colors: ['#ffd180', '#ffae54', '#fff0c8'],
    speedY: 0.22,
    seedVal: 1923,
    alphaScale: 0.65,
  });
  scene.add(cabinMotes.points);

  const studioBokeh = createFloatingOrbs({
    count: isMobile ? 22 : 36,
    radiusMin: 11.5,
    radiusMax: 18.8,
    yMin: 1.8,
    yMax: 10.5,
    sizeMin: 1.1,
    sizeMax: 2.6,
    colors: ['#f3c992', '#df8fa4', '#b45a74', '#ffe9c6'],
    speedY: 0.08,
    seedVal: 5511,
    alphaScale: 0.28,
  });
  scene.add(studioBokeh.points);

  const villageLanterns = createFloatingOrbs({
    count: isMobile ? 20 : 32,
    radiusMin: 15.8,
    radiusMax: 20.2,
    yMin: 1.1,
    yMax: 3.4,
    sizeMin: 0.45,
    sizeMax: 0.95,
    colors: ['#ffd078', '#ffad52', '#ffe5a8'],
    speedY: 0.0,
    seedVal: 8241,
    alphaScale: 0.42,
  });
  scene.add(villageLanterns.points);

  // Switchable 3D ground materials (snow / wood / cobblestone / velvet)
  const groundTextures = {
    snow: createSnowGroundTexture(),
    wood: createWoodFloorTexture(),
    cobblestone: createCobblestoneTexture(),
    velvet: createVelvetFloorTexture(),
  };

  const groundGeo = new THREE.CircleGeometry(24.5, 72);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const dist = Math.hypot(x, z);
    if (dist > 3.2) {
      const wave =
        Math.sin(x * 0.34) * Math.cos(z * 0.3) * 0.14 +
        Math.sin(dist * 0.28) * 0.08;
      posAttr.setY(i, Math.max(0, wave * Math.min(1, (dist - 3.2) / 5.5)));
    }
  }
  groundGeo.computeVertexNormals();
  const baseGroundY = Float32Array.from(posAttr.array);

  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTextures[initialBg.groundType] || groundTextures.snow,
    alphaMap: createGroundAlphaMap(),
    transparent: true,
    depthWrite: false,
    color: new THREE.Color(initialBg.groundColor),
    roughness: initialBg.groundType === 'wood' ? 0.72 : initialBg.groundType === 'velvet' ? 0.96 : 0.90,
    metalness: 0.0,
    envMapIntensity: initialBg.groundType === 'wood' ? 0.18 : 0.08,
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.renderOrder = -2;
  scene.add(groundMesh);

  function applyGroundType(bg) {
    const tex = groundTextures[bg.groundType] || groundTextures.snow;
    if (groundMat.map !== tex) {
      groundMat.map = tex;
      groundMat.needsUpdate = true;
    }
    const isFlat = bg.groundType === 'wood' || bg.groundType === 'velvet';
    const arr = groundGeo.attributes.position.array;
    for (let i = 0; i < posAttr.count; i++) {
      arr[i * 3 + 1] = isFlat ? 0 : baseGroundY[i * 3 + 1];
    }
    posAttr.needsUpdate = true;
    groundGeo.computeVertexNormals();
    groundMat.roughness = bg.groundType === 'wood' ? 0.72 : bg.groundType === 'velvet' ? 0.96 : 0.90;
    groundMat.envMapIntensity = bg.groundType === 'wood' ? 0.18 : 0.08;
  }
  applyGroundType(initialBg);

  // Sparkling snow micro-glints on outdoor snowy ground
  const glintCount = isMobile ? 160 : 300;
  const glintPos = new Float32Array(glintCount * 3);
  const glintPhase = new Float32Array(glintCount);
  for (let i = 0; i < glintCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 1.8 + Math.random() * 7.5;
    glintPos[i * 3] = Math.cos(a) * r;
    glintPos[i * 3 + 1] = 0.06 + Math.max(0, (r - 2.8) * 0.02);
    glintPos[i * 3 + 2] = Math.sin(a) * r;
    glintPhase[i] = Math.random() * Math.PI * 2;
  }
  const glintGeo = new THREE.BufferGeometry();
  glintGeo.setAttribute('position', new THREE.BufferAttribute(glintPos, 3));
  glintGeo.setAttribute('aPhase', new THREE.BufferAttribute(glintPhase, 1));
  const glintUniforms = {
    uTime: { value: 0 },
    uLit: { value: 0 },
    uOpacity: { value: initialBg.glintOpacity ?? 1.0 },
  };
  const glintMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: glintUniforms,
    vertexShader: `
      attribute float aPhase;
      varying float vPhase;
      void main() {
        vPhase = aPhase;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (0.55 + 0.35 * sin(aPhase * 5.0)) * (85.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uLit;
      uniform float uOpacity;
      varying float vPhase;
      void main() {
        if (uOpacity <= 0.01) discard;
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float s = pow(max(0.0, sin(uTime * 1.4 + vPhase * 12.0)), 8.0);
        float a = smoothstep(0.45, 0.0, d) * s * (0.3 + 0.55 * uLit) * uOpacity;
        gl_FragColor = vec4(vec3(1.0, 0.96, 0.88) * a, 1.0);
      }
    `,
  });
  scene.add(new THREE.Points(glintGeo, glintMat));

  // Warm light pool & soft contact shadow beneath tree skirt
  const poolMat = new THREE.MeshBasicMaterial({
    map: createSoftHaloTexture('rgba(255, 206, 118, 0.65)', 'rgba(255, 178, 92, 0.16)'),
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const poolGeo = new THREE.PlaneGeometry(11.8, 11.8);
  poolGeo.rotateX(-Math.PI / 2);
  const lightPool = new THREE.Mesh(poolGeo, poolMat);
  lightPool.position.y = 0.02;
  scene.add(lightPool);

  const shadowGeo = new THREE.PlaneGeometry(7.2, 7.2);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d');
  const sGrad = sCtx.createRadialGradient(64, 64, 14, 64, 64, 62);
  sGrad.addColorStop(0, 'rgba(3, 8, 18, 0.72)');
  sGrad.addColorStop(0.58, 'rgba(3, 8, 18, 0.30)');
  sGrad.addColorStop(1, 'rgba(3, 8, 18, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const shadowMesh = new THREE.Mesh(
    shadowGeo,
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(shadowCanvas),
      transparent: true,
      depthWrite: false,
    })
  );
  shadowMesh.position.y = 0.014;
  scene.add(shadowMesh);

  // Balanced romantic evening lighting rig
  const hemiLight = new THREE.HemisphereLight('#bfd2ee', '#223120', 0.72);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight('#7a8799', 0.28);
  scene.add(ambientLight);

  const moonLight = new THREE.DirectionalLight('#d4e4ff', 1.05);
  moonLight.position.set(-7, 13, -6);
  scene.add(moonLight);

  const frontFill = new THREE.DirectionalLight('#fff0d8', 0.70);
  frontFill.position.set(5, 7, 10);
  scene.add(frontFill);

  const backFill = new THREE.DirectionalLight('#c4d6f0', 0.48);
  backFill.position.set(7, 5, -9);
  scene.add(backFill);

  const treeWarmLight = new THREE.PointLight(initialTheme.treeGlow, 0.75, 18, 1.35);
  treeWarmLight.position.set(3.8, 3.3, 4.2);
  scene.add(treeWarmLight);

  const baseWarmLight = new THREE.PointLight(initialTheme.lightSecondary, 0.52, 16, 1.45);
  baseWarmLight.position.set(-3.9, 2.2, 3.5);
  scene.add(baseWarmLight);

  const rearWarmLight = new THREE.PointLight(initialTheme.treeGlow, 0.45, 16, 1.45);
  rearWarmLight.position.set(0.2, 2.8, -4.6);
  scene.add(rearWarmLight);

  const starPointLight = new THREE.PointLight(initialTheme.starGlow, 0.25, 12, 1.5);
  starPointLight.position.set(0, 6.4, 0);
  scene.add(starPointLight);

  // Dedicated crackling hearth light aligned with the cozy cabin stone fireplace
  const cabinFireLight = new THREE.PointLight('#ff8c38', 0, 22, 1.35);
  cabinFireLight.position.set(-4.6, 2.2, -4.8);
  scene.add(cabinFireLight);

  // Theme & Background interpolation targets
  const targetTheme = {
    treeGlow: new THREE.Color(initialTheme.treeGlow),
    lightSecondary: new THREE.Color(initialTheme.lightSecondary),
    starGlow: new THREE.Color(initialTheme.starGlow),
    rimColor: new THREE.Color(initialTheme.rimColor),
  };

  const targetBgColors = {
    skyTop: new THREE.Color(initialBg.skyTop),
    skyMid: new THREE.Color(initialBg.skyMid),
    fogColor: new THREE.Color(initialBg.fogColor),
    groundColor: new THREE.Color(initialBg.groundColor),
  };

  let targetFogDensity = initialBg.fogDensity;
  let targetStarOpacity = initialBg.starOpacity ?? 0.92;
  let targetGlintOpacity = initialBg.glintOpacity ?? 1.0;

  let effectWeights = {
    aurora: initialBg.effect === 'aurora' ? 1 : 0,
    cabin: initialBg.effect === 'cabin' ? 1 : 0,
    bokeh: initialBg.effect === 'bokeh' ? 1 : 0,
    village: initialBg.effect === 'village' ? 1 : 0,
  };

  function setTheme(theme) {
    targetTheme.treeGlow.set(theme.treeGlow);
    targetTheme.lightSecondary.set(theme.lightSecondary);
    targetTheme.starGlow.set(theme.starGlow);
    targetTheme.rimColor.set(theme.rimColor);
  }

  async function setBackground(bg) {
    requestedBgId = bg.id;
    currentBg = bg;

    targetBgColors.skyTop.set(bg.skyTop);
    targetBgColors.skyMid.set(bg.skyMid);
    targetBgColors.fogColor.set(bg.fogColor);
    targetBgColors.groundColor.set(bg.groundColor);
    targetFogDensity = bg.fogDensity;
    targetStarOpacity = bg.starOpacity ?? 0.92;
    targetGlintOpacity = bg.glintOpacity ?? 1.0;
    applyGroundType(bg);

    const tex = await loadPanorama(bg);
    if (requestedBgId !== bg.id) return false;

    // Swap active & outgoing cylinders and kick off smooth ~0.8s crossfade
    const prev = activeLayer;
    activeLayer = outgoingLayer;
    outgoingLayer = prev;
    applyTextureToLayer(activeLayer, tex, bg);
    activeLayer.uniforms.uOpacity.value = 0.0;
    outgoingLayer.uniforms.uOpacity.value = 1.0;
    panoFadeProgress = 0.0;
    return true;
  }

  function update(dt, elapsed, litProgress, audioEnergy) {
    const k = Math.min(1, dt * 3.5);

    // Smooth crossfade between outgoing and active panorama cylinders
    if (panoFadeProgress < 1.0) {
      panoFadeProgress = Math.min(1.0, panoFadeProgress + dt / 0.8);
      const ease = panoFadeProgress * panoFadeProgress * (3 - 2 * panoFadeProgress);
      activeLayer.uniforms.uOpacity.value = ease;
      outgoingLayer.uniforms.uOpacity.value = 1.0 - ease;
    }

    skyUniforms.uTopColor.value.lerp(targetBgColors.skyTop, k);
    skyUniforms.uMidColor.value.lerp(targetBgColors.skyMid, k);
    skyUniforms.uBottomColor.value.lerp(targetBgColors.fogColor, k);
    scene.fog.color.lerp(targetBgColors.fogColor, k);
    scene.fog.density += (targetFogDensity - scene.fog.density) * k;
    groundMat.color.lerp(targetBgColors.groundColor, k);

    starUniforms.uTime.value = elapsed;
    starUniforms.uOpacity.value += (targetStarOpacity - starUniforms.uOpacity.value) * k;

    glintUniforms.uTime.value = elapsed;
    glintUniforms.uLit.value = litProgress;
    glintUniforms.uOpacity.value += (targetGlintOpacity - glintUniforms.uOpacity.value) * k;

    treeWarmLight.color.lerp(targetTheme.treeGlow, k);
    baseWarmLight.color.lerp(targetTheme.lightSecondary, k);
    rearWarmLight.color.lerp(targetTheme.treeGlow, k);
    starPointLight.color.lerp(targetTheme.starGlow, k);
    moonLight.color.lerp(targetTheme.rimColor, k * 0.45);

    const pulse = 1 + audioEnergy * 0.16 * litProgress;
    treeWarmLight.intensity = (0.58 + litProgress * 1.95) * pulse;
    baseWarmLight.intensity = (0.42 + litProgress * 1.48) * (1 + audioEnergy * 0.12 * litProgress);
    rearWarmLight.intensity = (0.36 + litProgress * 1.40) * pulse;
    const starLit = Math.max(0, (litProgress - 0.72) / 0.28);
    starPointLight.intensity = (0.18 + starLit * 1.15) * (1 + 0.08 * Math.sin(elapsed * 2.8) + audioEnergy * 0.12);

    // Smoothly interpolate scene-specific atmospheric effect weights
    const ek = Math.min(1, dt * 2.8);
    const activeEff = currentBg.effect;
    effectWeights.aurora += ((activeEff === 'aurora' ? 1 : 0) - effectWeights.aurora) * ek;
    effectWeights.cabin += ((activeEff === 'cabin' ? 1 : 0) - effectWeights.cabin) * ek;
    effectWeights.bokeh += ((activeEff === 'bokeh' ? 1 : 0) - effectWeights.bokeh) * ek;
    effectWeights.village += ((activeEff === 'village' ? 1 : 0) - effectWeights.village) * ek;

    aurora.mesh.visible = effectWeights.aurora > 0.01;
    aurora.uniforms.uOpacity.value = effectWeights.aurora;
    aurora.uniforms.uTime.value = elapsed;

    cabinMotes.points.visible = effectWeights.cabin > 0.01;
    cabinMotes.uniforms.uOpacity.value = effectWeights.cabin * (0.55 + 0.45 * litProgress);
    cabinMotes.step(dt, elapsed);

    const hearthFlicker = 0.85 + 0.15 * Math.sin(elapsed * 6.2) + 0.08 * Math.sin(elapsed * 13.7);
    cabinFireLight.intensity = effectWeights.cabin * 3.1 * hearthFlicker;

    studioBokeh.points.visible = effectWeights.bokeh > 0.01;
    studioBokeh.uniforms.uOpacity.value = effectWeights.bokeh * (0.65 + 0.35 * litProgress);
    studioBokeh.step(dt, elapsed);

    villageLanterns.points.visible = effectWeights.village > 0.01;
    villageLanterns.uniforms.uOpacity.value = effectWeights.village * (0.55 + 0.45 * litProgress);
    villageLanterns.uniforms.uTime.value = elapsed;

    poolMat.color.copy(treeWarmLight.color);
    poolMat.opacity = 0.08 + litProgress * 0.34 * (0.94 + audioEnergy * 0.1);

    bloomPass.strength = (isMobile ? 0.14 : 0.16) + litProgress * 0.08 + audioEnergy * 0.03 * litProgress;
  }

  let lastPortrait = camera.aspect < 0.9;
  function resize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
    const nowPortrait = camera.aspect < 0.9;
    if (nowPortrait !== lastPortrait) {
      lastPortrait = nowPortrait;
      const nextPos = getDefaultCameraPosition(camera.aspect);
      camera.position.copy(nextPos);
      controls.target.set(0, nowPortrait ? 2.75 : 2.9, 0);
      controls.update();
    }
  }

  function render() {
    composer.render();
  }

  return {
    scene,
    camera,
    renderer,
    controls,
    composer,
    bloomPass,
    setTheme,
    setBackground,
    update,
    resize,
    render,
    getDefaultCameraPosition: () => getDefaultCameraPosition(camera.aspect),
  };
}

export function getDefaultCameraPosition(aspect) {
  if (aspect < 0.75) {
    return new THREE.Vector3(0, 3.3, 14.8);
  }
  if (aspect < 1.1) {
    return new THREE.Vector3(0, 3.15, 13.4);
  }
  return new THREE.Vector3(0, 3.15, 12.2);
}
