/**
 * 一键导出当前 3D 视角的高清圣诞贺卡壁纸 PNG
 */
export function exportGreetingCardSnapshot(renderer, siteConfig) {
  const glCanvas = renderer.domElement;
  const srcW = glCanvas.width;
  const srcH = glCanvas.height;

  // Ensure crisp high-res card output
  const outW = Math.max(srcW, 1280);
  const scale = outW / srcW;
  const outH = Math.round(srcH * scale);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');

  // 1. Draw the live 3D render
  ctx.drawImage(glCanvas, 0, 0, outW, outH);

  // 2. Gentle bottom dark vignette for crisp typography
  const grad = ctx.createLinearGradient(0, outH * 0.62, 0, outH);
  grad.addColorStop(0, 'rgba(6, 12, 26, 0)');
  grad.addColorStop(1, 'rgba(6, 12, 26, 0.68)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, outH * 0.62, outW, outH * 0.38);

  // 3. Delicate hairline champagne gold card border
  const inset = Math.round(Math.min(outW, outH) * 0.032);
  ctx.strokeStyle = 'rgba(255, 218, 148, 0.42)';
  ctx.lineWidth = Math.max(1.5, outW * 0.0014);
  ctx.strokeRect(inset, inset, outW - inset * 2, outH - inset * 2);

  // 4. Greeting card typography
  const baseFont = Math.round(Math.min(outW, outH) * 0.038);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';

  ctx.fillStyle = 'rgba(255, 240, 210, 0.96)';
  ctx.font = `600 ${baseFont}px "Noto Serif SC", "Songti SC", serif`;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 12;
  ctx.fillText(siteConfig.title || '我们的圣诞星光', outW / 2, outH - inset * 2.15);

  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 218, 148, 0.85)';
  ctx.font = `400 ${Math.round(baseFont * 0.44)}px "Cormorant Garamond", "Noto Serif SC", serif`;
  ctx.fillText(
    `${siteConfig.snapshotFooter || 'Merry Christmas'}  ·  ${siteConfig.letter?.date || ''}`,
    outW / 2,
    outH - inset * 1.15
  );

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.download = `christmas-tree-${stamp}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  link.remove();

  return dataUrl;
}
