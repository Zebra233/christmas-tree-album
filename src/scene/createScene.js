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

  // Soft undulating powdery snow drifts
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

  // Subtle crystalline frost glints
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
 * Dreamy atmospheric panoramic treeline silhouette ring painted on Canvas!
 * Replaces blocky low-poly stacked cones so the background melts romantically into winter mist
 * and the hero fir tree commands 100% of the 3D spotlight.
 */
function createMistyTreelineRing() {
  const group = new THREE.Group();

  function buildLayer(radius, height, yOffset, opacity, treeColor, tipColor, seedVal, treeDensity) {
    const w = 1024;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    let seed = seedVal;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Soft rolling snowy ridge at bottom
    ctx.fillStyle = treeColor;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const a = (x / w) * Math.PI * 2;
      const hill = h - 38 - Math.sin(a * 3 + seedVal) * 14 - Math.cos(a * 5) * 9;
      ctx.lineTo(x, hill);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Organic feathered pine silhouettes wrapping seamlessly around 360°
    for (let i = 0; i < treeDensity; i++) {
      const tx = (i / treeDensity) * w + (rand() - 0.5) * (w / treeDensity) * 0.7;
      const th = 72 + rand() * 118;
      const tw = 22 + rand() * 24;
      const baseY = h - 22;

      for (const ox of [0, -w, w]) {
        const cx = tx + ox;
        if (cx < -tw * 2 || cx > w + tw * 2) continue;

        const tiers = 7 + Math.floor(rand() * 4);
        for (let t = 0; t < tiers; t++) {
          const f = t / tiers;
          const yBot = baseY - f * th * 0.88;
          const yTop = yBot - (th / tiers) * 1.45;
          const halfW = tw * (1 - f * 0.86) * (0.82 + rand() * 0.34);

          const grad = ctx.createLinearGradient(cx, yTop, cx, yBot);
          grad.addColorStop(0, tipColor);
          grad.addColorStop(0.28, treeColor);
          grad.addColorStop(1, treeColor);
          ctx.fillStyle = grad;

          // Jagged organic feathery evergreen silhouette branchlets
          ctx.beginPath();
          ctx.moveTo(cx, yTop);
          ctx.lineTo(cx + halfW * 0.55, yTop + (yBot - yTop) * 0.45);
          ctx.lineTo(cx + halfW, yBot);
          ctx.quadraticCurveTo(cx + halfW * 0.45, yBot - 6, cx, yBot - 3);
          ctx.quadraticCurveTo(cx - halfW * 0.45, yBot - 6, cx - halfW, yBot);
          ctx.lineTo(cx - halfW * 0.55, yTop + (yBot - yTop) * 0.45);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Soft bottom mist fade so treeline merges seamlessly into snow clearing
    const mist = ctx.createLinearGradient(0, h - 55, 0, h);
    mist.addColorStop(0, 'rgba(13, 25, 48, 0)');
    mist.addColorStop(1, 'rgba(13, 25, 48, 0.85)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, h - 55, w, 55);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;

    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, height, 64, 1, true),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      })
    );
    cyl.position.y = yOffset;
    group.add(cyl);
  }

  // Far misty mountain-pine horizon layer
  buildLayer(31.5, 9.8, 3.6, 0.52, '#172b4a', '#2c4c78', 101, 78);
  // Mid-far crisp organic pine silhouette ring
  buildLayer(24.5, 6.2, 2.25, 0.78, '#0c1b33', '#223b63', 407, 56);

  // Soft distant warm village/fairy bokeh orbs twinkling beyond the clearing
  let seed = 8241;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const bokehPositions = [];
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    const r = 20.5 + rand() * 5.0;
    bokehPositions.push(Math.cos(a) * r, 0.6 + rand() * 2.2, Math.sin(a) * r);
  }
  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute('position', new THREE.Float32BufferAttribute(bokehPositions, 3));
  const bMat = new THREE.PointsMaterial({
    map: createSoftHaloTexture('rgba(255, 228, 174, 0.85)', 'rgba(255, 190, 108, 0.28)'),
    size: 0.9,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  group.add(new THREE.Points(bGeo, bMat));

  return { group, bokehMat: bMat };
}

export function createScene(container, initialTheme, isMobile) {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(initialTheme.fogColor, 0.036);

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
  // Soft baked radial contact shadows look cleaner & smoother than blocky shadow-map rectangles
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  // Night-bokeh reflection map so metallic baubles, finials, beads & crystal star sparkle
  scene.environment = createNightEnvironmentMap(renderer);
  if ('environmentIntensity' in scene) {
    scene.environmentIntensity = 0.85;
  }

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = false;
  controls.minDistance = 4.0;
  controls.maxDistance = 26;
  controls.minPolarAngle = 0.24;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.target.set(0, isMobile ? 2.8 : 2.9, 0);
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.42;
  controls.update();

  // Post-processing with selective soft bloom (high threshold keeps star facets sharp on mobile HDR/OLED)
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    isMobile ? 0.14 : 0.17,
    0.46,
    0.94
  );
  composer.addPass(bloomPass);

  // Pure sapphire-midnight winter sky dome (no muddy brown horizon band!)
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(initialTheme.skyTop) },
    uMidColor: { value: new THREE.Color(initialTheme.skyMid) },
    uBottomColor: { value: new THREE.Color(initialTheme.fogColor) },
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

  // Distant twinkling starfield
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
  const starUniforms = { uTime: { value: 0 } };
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
      varying float vPhase;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float twinkle = max(0.0, 0.52 + 0.48 * sin(uTime * (0.9 + fract(vPhase) * 1.4) + vPhase * 6.28));
        float alpha = smoothstep(0.5, 0.04, d) * twinkle * 0.9;
        gl_FragColor = vec4(vec3(0.95, 0.97, 1.0) * alpha, 1.0);
      }
    `,
  });
  scene.add(new THREE.Points(starGeo, starMat));

  // Snowy winter clearing (soft silver-slate moonlit snow blending gently into fog!)
  const snowTex = createSnowGroundTexture();
  const groundGeo = new THREE.CircleGeometry(36, 72);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const dist = Math.hypot(x, z);
    if (dist > 2.8) {
      const wave =
        Math.sin(x * 0.34) * Math.cos(z * 0.3) * 0.22 +
        Math.sin(dist * 0.3) * 0.14;
      posAttr.setY(i, Math.max(0, wave * Math.min(1, (dist - 2.8) / 6.0)));
    }
  }
  groundGeo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({
    map: snowTex,
    color: new THREE.Color('#6f84a1'),
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.08,
  });
  scene.add(new THREE.Mesh(groundGeo, groundMat));

  // Subtle sparkling snow micro-glints on the ground near the tree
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
  const glintUniforms = { uTime: { value: 0 }, uLit: { value: 0 } };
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
      varying float vPhase;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float s = pow(max(0.0, sin(uTime * 1.4 + vPhase * 12.0)), 8.0);
        float a = smoothstep(0.45, 0.0, d) * s * (0.3 + 0.55 * uLit);
        gl_FragColor = vec4(1.0, 0.96, 0.88, a);
      }
    `,
  });
  scene.add(new THREE.Points(glintGeo, glintMat));

  // Soft misty panoramic treeline silhouette ring
  const distantForest = createMistyTreelineRing();
  scene.add(distantForest.group);

  // Warm pool of light on snow radiating softly beneath the tree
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

  // Silky soft contact shadow beneath tree skirt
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

  // Balanced romantic evening lighting rig (keeps fir needles rich classic forest green!)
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

  // Theme interpolation targets
  const targetTheme = {
    skyTop: new THREE.Color(initialTheme.skyTop),
    skyMid: new THREE.Color(initialTheme.skyMid),
    fogColor: new THREE.Color(initialTheme.fogColor),
    treeGlow: new THREE.Color(initialTheme.treeGlow),
    lightSecondary: new THREE.Color(initialTheme.lightSecondary),
    starGlow: new THREE.Color(initialTheme.starGlow),
    rimColor: new THREE.Color(initialTheme.rimColor),
  };

  function setTheme(theme) {
    targetTheme.skyTop.set(theme.skyTop);
    targetTheme.skyMid.set(theme.skyMid);
    targetTheme.fogColor.set(theme.fogColor);
    targetTheme.treeGlow.set(theme.treeGlow);
    targetTheme.lightSecondary.set(theme.lightSecondary);
    targetTheme.starGlow.set(theme.starGlow);
    targetTheme.rimColor.set(theme.rimColor);
  }

  function update(dt, elapsed, litProgress, audioEnergy) {
    const k = Math.min(1, dt * 3.5);
    skyUniforms.uTopColor.value.lerp(targetTheme.skyTop, k);
    skyUniforms.uMidColor.value.lerp(targetTheme.skyMid, k);
    skyUniforms.uBottomColor.value.lerp(targetTheme.fogColor, k);
    scene.fog.color.lerp(targetTheme.fogColor, k);
    treeWarmLight.color.lerp(targetTheme.treeGlow, k);
    baseWarmLight.color.lerp(targetTheme.lightSecondary, k);
    rearWarmLight.color.lerp(targetTheme.treeGlow, k);
    starPointLight.color.lerp(targetTheme.starGlow, k);
    moonLight.color.lerp(targetTheme.rimColor, k * 0.45);
    distantForest.bokehMat.color.lerp(targetTheme.lightSecondary, k);

    starUniforms.uTime.value = elapsed;
    glintUniforms.uTime.value = elapsed;
    glintUniforms.uLit.value = litProgress;

    const pulse = 1 + audioEnergy * 0.16 * litProgress;
    treeWarmLight.intensity = (0.58 + litProgress * 1.95) * pulse;
    baseWarmLight.intensity = (0.42 + litProgress * 1.48) * (1 + audioEnergy * 0.12 * litProgress);
    rearWarmLight.intensity = (0.36 + litProgress * 1.40) * pulse;
    const starLit = Math.max(0, (litProgress - 0.72) / 0.28);
    starPointLight.intensity = (0.18 + starLit * 1.15) * (1 + 0.08 * Math.sin(elapsed * 2.8) + audioEnergy * 0.12);

    poolMat.color.copy(treeWarmLight.color);
    poolMat.opacity = 0.08 + litProgress * 0.34 * (0.94 + audioEnergy * 0.1);
    distantForest.bokehMat.opacity = 0.28 + 0.22 * litProgress + 0.05 * Math.sin(elapsed * 1.1);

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
