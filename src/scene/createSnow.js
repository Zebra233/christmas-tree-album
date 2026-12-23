import * as THREE from 'three';

function createSnowflakeTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.35, 'rgba(235, 245, 255, 0.78)');
  grad.addColorStop(0.7, 'rgba(215, 232, 255, 0.22)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSnow(isMobile) {
  const count = isMobile ? 550 : 1150;
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const drifts = new Float32Array(count);
  const phases = new Float32Array(count);

  const area = 28;
  const height = 16;

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * area;
    positions[i * 3 + 1] = Math.random() * height;
    positions[i * 3 + 2] = (Math.random() - 0.5) * area;
    speeds[i] = 0.45 + Math.random() * 0.95;
    drifts[i] = 0.22 + Math.random() * 0.48;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    map: createSnowflakeTexture(),
    color: new THREE.Color('#f0f6ff'),
    size: isMobile ? 0.088 : 0.072,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.name = 'SnowSystem';

  let snowEnabled = true;
  let snowFade = 1.0;

  function setEnabled(flag) {
    snowEnabled = Boolean(flag);
  }

  function update(dt, elapsed, litProgress) {
    const targetFade = snowEnabled ? 1.0 : 0.0;
    snowFade += (targetFade - snowFade) * Math.min(1, dt * 3.8);
    points.visible = snowFade > 0.01;
    if (!points.visible) return;

    const pos = geo.attributes.position.array;
    const wind = Math.sin(elapsed * 0.35) * 0.35;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      pos[idx + 1] -= speeds[i] * dt;
      pos[idx] += (wind + Math.sin(elapsed * 0.8 + phases[i]) * drifts[i]) * dt;
      pos[idx + 2] += Math.cos(elapsed * 0.65 + phases[i]) * drifts[i] * 0.55 * dt;

      if (pos[idx + 1] < -0.1) {
        pos[idx + 1] = height;
        pos[idx] = (Math.random() - 0.5) * area;
        pos[idx + 2] = (Math.random() - 0.5) * area;
      }
      if (pos[idx] > area / 2) pos[idx] = -area / 2;
      if (pos[idx] < -area / 2) pos[idx] = area / 2;
    }

    geo.attributes.position.needsUpdate = true;
    // Slight warmth lift once the tree is lit
    mat.opacity = (0.68 + litProgress * 0.18) * snowFade;
  }

  return { group: points, setEnabled, update };
}
