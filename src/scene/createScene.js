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

  ctx.fillStyle = '#d8e4f5';
  ctx.fillRect(0, 0, size, size);

  // Soft snow drifts and sparkle speckles
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 6 + Math.random() * 28;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    const bright = Math.random() > 0.45 ? 255 : 196;
    grad.addColorStop(0, `rgba(${bright}, ${Math.min(255, bright + 4)}, 255, 0.08)`);
    grad.addColorStop(1, 'rgba(216, 228, 245, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle crystalline snow glints
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.2 + Math.random() * 0.4})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(6, 6);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createSoftHaloTexture(innerColor = 'rgba(255,214,132,0.55)') {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.45, 'rgba(255, 198, 120, 0.18)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createScene(container, initialTheme, isMobile) {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(initialTheme.fogColor, 0.03);

  const camera = new THREE.PerspectiveCamera(isMobile ? 48 : 42, width / height, 0.1, 140);
  const defaultCamPos = getDefaultCameraPosition(width / height);
  camera.position.copy(defaultCamPos);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true, // needed for clean PNG wallpaper export
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !isMobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = false;
  controls.minDistance = 4.2;
  controls.maxDistance = 26;
  controls.minPolarAngle = 0.28;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.target.set(0, isMobile ? 2.85 : 2.95, 0);
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.42;
  controls.update();

  // Post-processing with selective warm bloom
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    isMobile ? 0.26 : 0.32, // subtle tasteful bloom so star facets stay crisp
    0.52, // radius
    0.84 // threshold — keeps photos crisp while lights glow
  );
  composer.addPass(bloomPass);

  // Sky dome shader
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(initialTheme.skyTop) },
    uMidColor: { value: new THREE.Color(initialTheme.skyMid) },
    uBottomColor: { value: new THREE.Color(initialTheme.skyBottom) },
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
        float midMix = smoothstep(-0.15, 0.32, h);
        float topMix = smoothstep(0.22, 0.92, h);
        vec3 col = mix(uBottomColor, uMidColor, midMix);
        col = mix(col, uTopColor, topMix);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Distant twinkling starfield
  const starCount = isMobile ? 420 : 850;
  const starPositions = new Float32Array(starCount * 3);
  const starPhases = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.18 + Math.random() * 0.82); // upper hemisphere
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
        gl_PointSize = (1.6 + 1.4 * sin(aPhase * 3.1)) * (260.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying float vPhase;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float twinkle = 0.52 + 0.48 * sin(uTime * (0.9 + fract(vPhase) * 1.4) + vPhase * 6.28);
        float alpha = smoothstep(0.5, 0.05, d) * twinkle * 0.85;
        gl_FragColor = vec4(0.92, 0.95, 1.0, alpha);
      }
    `,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Snowy ground with gentle undulating drifts
  const snowTex = createSnowGroundTexture();
  const groundGeo = new THREE.CircleGeometry(34, 64);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const dist = Math.hypot(x, z);
    if (dist > 2.2) {
      const wave = Math.sin(x * 0.42) * Math.cos(z * 0.38) * 0.22 + Math.sin(dist * 0.35) * 0.14;
      posAttr.setY(i, Math.max(0, wave * Math.min(1, (dist - 2.2) / 4.5)));
    }
  }
  groundGeo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({
    map: snowTex,
    color: new THREE.Color('#c0d2eb'),
    roughness: 0.92,
    metalness: 0.02,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // Warm pool of light on snow beneath the tree
  const poolMat = new THREE.MeshBasicMaterial({
    map: createSoftHaloTexture('rgba(255, 210, 128, 0.58)'),
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const poolGeo = new THREE.PlaneGeometry(11.5, 11.5);
  poolGeo.rotateX(-Math.PI / 2);
  const lightPool = new THREE.Mesh(poolGeo, poolMat);
  lightPool.position.y = 0.02;
  scene.add(lightPool);

  // Subtle dark contact ring right under the base branches
  const shadowGeo = new THREE.PlaneGeometry(6.4, 6.4);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d');
  const sGrad = sCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  sGrad.addColorStop(0, 'rgba(3, 8, 20, 0.55)');
  sGrad.addColorStop(0.55, 'rgba(3, 8, 20, 0.22)');
  sGrad.addColorStop(1, 'rgba(3, 8, 20, 0)');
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
  shadowMesh.position.y = 0.015;
  scene.add(shadowMesh);

  // Soft 360-degree balanced lighting rig so pine foliage stays lush green with no black holes or hotspots
  const hemiLight = new THREE.HemisphereLight('#a8c9ff', '#314b46', 1.15);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight('#7a9ec2', 0.48);
  scene.add(ambientLight);

  const moonLight = new THREE.DirectionalLight('#c8e0ff', 1.25);
  moonLight.position.set(-7, 13, -6);
  if (!isMobile) {
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.near = 2;
    moonLight.shadow.camera.far = 30;
    const s = 6.5;
    moonLight.shadow.camera.left = -s;
    moonLight.shadow.camera.right = s;
    moonLight.shadow.camera.top = s;
    moonLight.shadow.camera.bottom = -s;
    moonLight.shadow.bias = -0.0005;
  }
  scene.add(moonLight);

  const frontFill = new THREE.DirectionalLight('#e6efff', 0.92);
  frontFill.position.set(5, 7, 10);
  scene.add(frontFill);

  const backFill = new THREE.DirectionalLight('#b4d1ff', 0.65);
  backFill.position.set(7, 5, -9);
  scene.add(backFill);

  // Outer warm candle-glow fill lights (placed outside canopy so there's zero hotspot on the trunk!)
  const treeWarmLight = new THREE.PointLight(initialTheme.treeGlow, 0.9, 18, 1.35);
  treeWarmLight.position.set(3.6, 3.3, 4.0);
  scene.add(treeWarmLight);

  const baseWarmLight = new THREE.PointLight(initialTheme.lightSecondary, 0.65, 16, 1.45);
  baseWarmLight.position.set(-3.8, 2.2, 3.4);
  scene.add(baseWarmLight);

  const rearWarmLight = new THREE.PointLight(initialTheme.treeGlow, 0.55, 16, 1.45);
  rearWarmLight.position.set(0.2, 2.8, -4.4);
  scene.add(rearWarmLight);

  const starPointLight = new THREE.PointLight(initialTheme.starGlow, 0.35, 11, 1.5);
  starPointLight.position.set(0, 6.35, 0);
  scene.add(starPointLight);

  // Theme color target for smooth lerping
  const targetTheme = {
    skyTop: new THREE.Color(initialTheme.skyTop),
    skyMid: new THREE.Color(initialTheme.skyMid),
    skyBottom: new THREE.Color(initialTheme.skyBottom),
    fogColor: new THREE.Color(initialTheme.fogColor),
    treeGlow: new THREE.Color(initialTheme.treeGlow),
    lightSecondary: new THREE.Color(initialTheme.lightSecondary),
    starGlow: new THREE.Color(initialTheme.starGlow),
    rimColor: new THREE.Color(initialTheme.rimColor),
  };

  function setTheme(theme) {
    targetTheme.skyTop.set(theme.skyTop);
    targetTheme.skyMid.set(theme.skyMid);
    targetTheme.skyBottom.set(theme.skyBottom);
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
    skyUniforms.uBottomColor.value.lerp(targetTheme.skyBottom, k);
    scene.fog.color.lerp(targetTheme.fogColor, k);
    treeWarmLight.color.lerp(targetTheme.treeGlow, k);
    baseWarmLight.color.lerp(targetTheme.lightSecondary, k);
    rearWarmLight.color.lerp(targetTheme.treeGlow, k);
    starPointLight.color.lerp(targetTheme.starGlow, k);
    moonLight.color.lerp(targetTheme.rimColor, k * 0.5);

    starUniforms.uTime.value = elapsed;

    // Warm up lighting smoothly as tree lights turn on without washing out the lower trunk
    const pulse = 1 + audioEnergy * 0.22 * litProgress;
    treeWarmLight.intensity = (0.75 + litProgress * 2.6) * pulse;
    baseWarmLight.intensity = (0.55 + litProgress * 1.9) * (1 + audioEnergy * 0.16 * litProgress);
    rearWarmLight.intensity = (0.45 + litProgress * 1.8) * pulse;
    const starLit = Math.max(0, (litProgress - 0.72) / 0.28);
    starPointLight.intensity = (0.25 + starLit * 2.0) * (1 + 0.12 * Math.sin(elapsed * 2.8) + audioEnergy * 0.16);

    poolMat.color.copy(treeWarmLight.color);
    poolMat.opacity = 0.08 + litProgress * 0.36 * (0.94 + audioEnergy * 0.12);

    // Gentle tasteful bloom so star facets and Polaroids remain crisp
    bloomPass.strength = (isMobile ? 0.22 : 0.26) + litProgress * 0.10 + audioEnergy * 0.05 * litProgress;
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
    // Tall mobile portrait: fits full tree width + gifts + generous sky above star for header
    return new THREE.Vector3(0, 3.3, 14.8);
  }
  if (aspect < 1.1) {
    return new THREE.Vector3(0, 3.15, 13.4);
  }
  // Desktop: full tree + star + front gifts comfortably framed between header and dock
  return new THREE.Vector3(0, 3.15, 12.2);
}
