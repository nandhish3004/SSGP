import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Procedural high-res Earth texture (with recognizable India / Sriharikota, Africa,
 * Eurasia, Americas, ocean bathymetry & specular mask).
 */
export function createEarthTextures() {
  const w = 1024, h = 512;
  const diff = makeCanvas(w, h);
  const ctx = diff.getContext('2d');

  // Deep ocean gradient
  const ocean = ctx.createLinearGradient(0, 0, 0, h);
  ocean.addColorStop(0.0, '#102a45');
  ocean.addColorStop(0.15, '#09345e');
  ocean.addColorStop(0.5, '#072a4f');
  ocean.addColorStop(0.85, '#0a335c');
  ocean.addColorStop(1.0, '#102a45');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, w, h);

  // Specular mask (ocean=bright, land=dark)
  const spec = makeCanvas(w, h);
  const sctx = spec.getContext('2d');
  sctx.fillStyle = '#c8c8c8';
  sctx.fillRect(0, 0, w, h);

  // Helper to paint stylized continent blobs
  function paintLand(points, fill, stroke = '#7c8a62') {
    const draw = (c, color, isSpec) => {
      c.beginPath();
      points.forEach(([lon, lat], idx) => {
        const x = ((lon + 180) / 360) * w;
        const y = ((90 - lat) / 180) * h;
        if (idx === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      });
      c.closePath();
      c.fillStyle = isSpec ? '#181818' : color;
      c.fill();
      if (!isSpec) {
        c.lineWidth = 2;
        c.strokeStyle = stroke;
        c.stroke();
      }
    };
    draw(ctx, fill, false);
    draw(sctx, fill, true);
  }

  // India & South Asia (detailed so Sriharikota SHAR at ~80.2E, 13.7N is recognizable)
  paintLand([
    [66, 24], [70, 34], [77, 36], [85, 29], [92, 27], [97, 22], [96, 15], [101, 6],
    [98, 12], [92, 21], [88, 22], [84, 19], [80.4, 14.5], [80.2, 13.2], [79.8, 10],
    [77.5, 8.1], [75, 11], [73, 18], [70, 21], [68, 23]
  ], '#4d6f44', '#a89f6d');
  // Sri Lanka
  paintLand([[80, 9.6], [81.8, 7.6], [80.5, 6.0], [79.7, 7.5]], '#4a6b42');
  // Eurasia
  paintLand([
    [-9, 36], [-9, 44], [2, 51], [10, 58], [28, 70], [65, 72], [115, 73], [168, 66],
    [155, 52], [135, 42], [122, 31], [109, 20], [97, 22], [88, 28], [75, 36],
    [60, 26], [48, 29], [36, 32], [28, 41], [15, 44], [4, 42]
  ], '#576f48', '#8d855c');
  // Arabian Peninsula & Africa
  paintLand([
    [35, 30], [45, 29], [58, 23], [52, 13], [43, 12], [35, 20]
  ], '#a48f60', '#c2ae7d');
  paintLand([
    [-16, 16], [-12, 34], [10, 37], [32, 31], [43, 12], [51, 11], [40, -10],
    [34, -26], [20, -35], [13, -18], [9, 4], [-5, 5], [-16, 12]
  ], '#6f7344', '#b89f68');
  // Australia
  paintLand([
    [114, -22], [130, -12], [143, -12], [153, -27], [148, -38], [132, -33], [115, -34]
  ], '#9c7849', '#c29963');
  // North America
  paintLand([
    [-166, 65], [-130, 70], [-82, 65], [-55, 50], [-78, 30], [-95, 28],
    [-105, 19], [-85, 9], [-83, 14], [-108, 24], [-125, 45], [-145, 60]
  ], '#566d47', '#8b835b');
  // South America
  paintLand([
    [-80, 10], [-62, 10], [-35, -6], [-40, -22], [-58, -38], [-69, -54], [-75, -42], [-72, -18]
  ], '#476e3f', '#7d7a4f');
  // Polar Ice Caps
  ctx.fillStyle = '#d9e7f5';
  ctx.fillRect(0, 0, w, 24);
  ctx.fillRect(0, h - 28, w, 28);

  // Subtle terrain noise
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(x, y, 3, 2);
  }

  // Cloud layer
  const clouds = makeCanvas(w, h);
  const cctx = clouds.getContext('2d');
  cctx.clearRect(0, 0, w, h);
  for (let i = 0; i < 320; i++) {
    const cx = Math.random() * w;
    const cy = 40 + Math.random() * (h - 80);
    const rx = 18 + Math.random() * 65;
    const ry = 6 + Math.random() * 18;
    const g = cctx.createRadialGradient(cx, cy, 1, cx, cy, rx);
    g.addColorStop(0, 'rgba(255,255,255,0.48)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    cctx.fillStyle = g;
    cctx.beginPath();
    cctx.ellipse(cx, cy, rx, ry, (Math.random() - 0.5) * 0.6, 0, Math.PI * 2);
    cctx.fill();
  }

  const map = new THREE.CanvasTexture(diff);
  map.colorSpace = THREE.SRGBColorSpace;
  const specMap = new THREE.CanvasTexture(spec);
  const cloudMap = new THREE.CanvasTexture(clouds);
  return { map, specMap, cloudMap };
}

/**
 * Monocrystalline Silicon Solar Cell Texture with silver busbars & chamfered cell grids.
 */
export function createSolarTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#081a38';
  ctx.fillRect(0, 0, 512, 512);

  // Gold FR4 border frame
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 498);

  // 2x4 monocrystalline cells
  const cols = 2, rows = 4;
  const pad = 22;
  const cw = (512 - pad * 2) / cols;
  const ch = (512 - pad * 2) / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = pad + col * cw + 4;
      const y = pad + r * ch + 4;
      const w = cw - 8;
      const h = ch - 8;
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, '#0d2c63');
      grad.addColorStop(0.5, '#123e87');
      grad.addColorStop(1, '#09214d');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      // Fine silver grid fingers
      ctx.strokeStyle = 'rgba(205, 224, 255, 0.35)';
      ctx.lineWidth = 1;
      for (let fy = y + 8; fy < y + h; fy += 9) {
        ctx.beginPath();
        ctx.moveTo(x + 2, fy);
        ctx.lineTo(x + w - 2, fy);
        ctx.stroke();
      }
      // Dual vertical silver busbars
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x + w * 0.28, y + 2, 3, h - 4);
      ctx.fillRect(x + w * 0.72, y + 2, 3, h - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Inner High-Tg FR4 PCB texture with copper traces, thermal vias, and silkscreen.
 */
export function createPcbTexture(label = 'TESSERACT-2U HIGH-TG FR4') {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0c4a2e';
  ctx.fillRect(0, 0, 512, 512);

  // Gold ENIG edge ring & pads
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 492);

  // Copper bus traces under solder mask
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 4;
  for (let i = 0; i < 14; i++) {
    const y = 48 + i * 30;
    ctx.beginPath();
    ctx.moveTo(30, y);
    ctx.lineTo(180 + (i % 3) * 40, y);
    ctx.lineTo(220 + (i % 3) * 40, y + 22);
    ctx.lineTo(480, y + 22);
    ctx.stroke();
  }

  // Gold thermal via grid in center
  ctx.fillStyle = '#facc15';
  for (let vx = 190; vx <= 322; vx += 18) {
    for (let vy = 190; vy <= 322; vy += 18) {
      ctx.beginPath();
      ctx.arc(vx, vy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Silkscreen markings
  ctx.fillStyle = '#ecfdf5';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(label, 36, 52);
  ctx.font = '14px monospace';
  ctx.fillStyle = '#a7f3d0';
  ctx.fillText('LTC4412 OR-ING | CAN BUS | 2oz Cu', 36, 472);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * NVIDIA Jetson Nano / Orin Nano SOM anodized cold-plate & PCB detail texture.
 */
export function createJetsonTexture() {
  const c = makeCanvas(512, 340);
  const ctx = c.getContext('2d');
  // Carrier PCB border
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 512, 340);

  // Brushed dark aluminum cold-plate / heat spreader
  const g = ctx.createLinearGradient(0, 0, 512, 340);
  g.addColorStop(0, '#1f2937');
  g.addColorStop(0.5, '#374151');
  g.addColorStop(1, '#111827');
  ctx.fillStyle = g;
  ctx.fillRect(22, 18, 468, 282);

  // CNC thermal spreader ribs
  ctx.fillStyle = '#0f172a';
  for (let x = 44; x < 460; x += 22) {
    ctx.fillRect(x, 32, 9, 252);
  }

  // Central laser label
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(110, 118, 292, 86);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(110, 118, 292, 86);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('JETSON NANO SOM', 256, 155);
  ctx.fillStyle = '#76b900';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('CU COLD-PLATE + PCM + GRADED-Z', 256, 184);

  // 260-pin SO-DIMM gold edge fingers at bottom
  ctx.fillStyle = '#facc15';
  for (let x = 28; x < 484; x += 7) {
    ctx.fillRect(x, 308, 4, 28);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Space-Grade White Z93 / Silvered FEP Cooling Radiator Face Texture (6th Face — NO Solar Cells).
 */
export function createRadiatorTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 512, 512);

  // Anodized Al 6061-T6 chamfer frame
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 494, 494);

  // Subtle thermal radiator grooves / OSR tiles
  for (let y = 44; y < 468; y += 36) {
    ctx.fillStyle = y % 72 === 44 ? '#e2e8f0' : '#f8fafc';
    ctx.fillRect(36, y, 440, 26);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, y, 440, 26);
  }

  // Clear engineering label
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(74, 206, 364, 96);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.strokeRect(74, 206, 364, 96);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('COOLING SURFACE (6TH FACE)', 256, 244);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('WHITE Z93 RADIATOR · ZERO SOLAR', 256, 278);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Radial soft glow sprite texture for stars, Sun corona, engine plume & EPM pulses.
 */
export function createGlowSprite(innerColor = '#ffffff', midColor = 'rgba(255,200,120,0.45)') {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.28, midColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
