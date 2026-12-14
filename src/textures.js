import * as THREE from 'three';
import earthAtmosDataUrl from '../assets/earth/earth_atmos_2048.jpg';
import earthNormalDataUrl from '../assets/earth/earth_normal_2048.jpg';
import earthSpecDataUrl from '../assets/earth/earth_specular_2048.jpg';
import earthCloudsDataUrl from '../assets/earth/earth_clouds_1024.png';
import earthLightsDataUrl from '../assets/earth/earth_lights_2048.png';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

const loader = new THREE.TextureLoader();

function loadDataTexture(dataUrl, srgb = false, maxAniso = 8) {
  const tex = loader.load(dataUrl);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Real NASA Blue Marble + Normal Relief + Ocean Specular + Cloud Layer + Black Marble Night Lights.
 * Inlined via esbuild dataurl for zero-CORS offline file:// execution.
 */
export function createEarthTextures() {
  return {
    map: loadDataTexture(earthAtmosDataUrl, true, 16),
    normalMap: loadDataTexture(earthNormalDataUrl, false, 8),
    specMap: loadDataTexture(earthSpecDataUrl, false, 8),
    cloudMap: loadDataTexture(earthCloudsDataUrl, true, 8),
    nightMap: loadDataTexture(earthLightsDataUrl, true, 8),
  };
}

/**
 * 1024x1024 High-Detail Aerospace Solar Wall + PBR Map:
 * Bare SMD Anysolar SM141K10LV Monocrystalline cells (45x36mm, 307mW) reflow-soldered directly onto
 * ENIG gold pads of the 6-layer high-Tg FR4 wall (zero epoxy outgassing) + Vishay BPW34 glare photodiode.
 */
export function createSolarTexture(includeBpw34 = true) {
  const c = makeCanvas(1024, 1024);
  const ctx = c.getContext('2d');

  // Matte black carbon/FR4 outer bezel with subtle woven texture
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < 1024; y += 8) {
    for (let x = (y % 16 === 0 ? 0 : 4); x < 1024; x += 8) {
      ctx.fillRect(x, y, 4, 4);
    }
  }

  // Brushed ENIG Gold 45-deg bevel perimeter + corner fiducial solder pads
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 24;
  ctx.strokeRect(12, 12, 1000, 1000);
  for (const [fx, fy] of [[42, 42], [982, 42], [42, 982], [982, 982]]) {
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(fx, fy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(fx, fy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bare SMD Anysolar SM141K10LV cells soldered onto ENIG wall pads (zero epoxy resin)
  const inset = 112;
  const pan = 1024 - inset * 2;
  ctx.fillStyle = '#050d1e';
  ctx.fillRect(inset - 12, inset - 12, pan + 24, pan + 24);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  ctx.strokeRect(inset - 12, inset - 12, pan + 24, pan + 24);

  const cols = 2, rows = 2;
  const cw = pan / cols;
  const ch = pan / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = inset + col * cw + 14;
      const y = inset + r * ch + 14;
      const w = cw - 28;
      const h = ch - 28;
      // ENIG solder pad land perimeter under each SMD SM141K10LV wafer
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
      const chm = 16; // Chamfered monocrystalline IXOLAR cell corners

      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, '#071d49');
      grad.addColorStop(0.5, '#0f398a');
      grad.addColorStop(1, '#06173a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x + chm, y);
      ctx.lineTo(x + w - chm, y);
      ctx.lineTo(x + w, y + chm);
      ctx.lineTo(x + w, y + h - chm);
      ctx.lineTo(x + w - chm, y + h);
      ctx.lineTo(x + chm, y + h);
      ctx.lineTo(x, y + h - chm);
      ctx.lineTo(x, y + chm);
      ctx.closePath();
      ctx.fill();

      // Ultra-fine silver current-collecting fingers
      ctx.strokeStyle = 'rgba(215, 232, 255, 0.34)';
      ctx.lineWidth = 1.4;
      for (let fy = y + 10; fy < y + h - 4; fy += 11) {
        ctx.beginPath();
        ctx.moveTo(x + 4, fy);
        ctx.lineTo(x + w - 4, fy);
        ctx.stroke();
      }
      // Dual metallic busbars + solder tabs
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x + w * 0.28, y + 2, 4.5, h - 4);
      ctx.fillRect(x + w * 0.72, y + 2, 4.5, h - 4);
    }
  }

  // Glossy specular glass reflection band across epoxy cells
  const sheen = ctx.createLinearGradient(inset, inset, inset + pan, inset + pan);
  sheen.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.08)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(inset, inset, pan, pan);

  if (includeBpw34) {
    // Vishay BPW34 PIN photodiode window for solar-glare capture inhibit
    ctx.fillStyle = '#020617';
    ctx.fillRect(838, 46, 114, 68);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(838, 46, 114, 68);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(872, 62, 46, 36);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createNadirApertureTexture() {
  const c = makeCanvas(1024, 1024);
  const ctx = c.getContext('2d');
  // Brushed anodized aluminum + white thermal control rim
  const bg = ctx.createLinearGradient(0, 0, 1024, 1024);
  bg.addColorStop(0, '#e2e8f0');
  bg.addColorStop(0.5, '#cbd5e1');
  bg.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 26;
  ctx.strokeRect(13, 13, 998, 998);

  // Matte-black CNC optical baffle recessed plate
  ctx.fillStyle = '#090f1d';
  ctx.fillRect(116, 110, 792, 660);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 6;
  ctx.strokeRect(116, 110, 792, 660);

  // Micro-hex screws around baffle plate
  for (const [sx, sy] of [[146, 140], [878, 140], [146, 740], [878, 740]]) {
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.arc(sx, sy, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
  }

  const drawLens = (cx, cy, label, rimCol) => {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.arc(cx, cy, 120, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rimCol; ctx.lineWidth = 7; ctx.stroke();

    const g = ctx.createRadialGradient(cx - 24, cy - 24, 8, cx, cy, 86);
    g.addColorStop(0, '#7dd3fc');
    g.addColorStop(0.35, '#0c4a6e');
    g.addColorStop(1, '#020617');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, 84, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + 150);
  };
  drawLens(356, 260, 'OV9281 GS', '#38bdf8');
  // Recessed Vishay BPW34 glare photodiode beside OV9281 optical baffle
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(620, 184, 150, 150);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 6;
  ctx.strokeRect(620, 184, 150, 150);
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(654, 218, 82, 82);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BPW34', 695, 390);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createPcbTexture(label = 'SPARC-3 HIGH-TG 6L FR4') {
  const c = makeCanvas(1024, 1024);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#093e26';
  ctx.fillRect(0, 0, 1024, 1024);

  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 18;
  ctx.strokeRect(18, 18, 988, 988);

  // Dense multi-layer copper traces under translucent green solder mask
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 6;
  for (let i = 0; i < 24; i++) {
    const y = 96 + i * 34;
    ctx.beginPath();
    ctx.moveTo(54, y);
    ctx.lineTo(310 + (i % 4) * 58, y);
    ctx.lineTo(360 + (i % 4) * 58, y + 28);
    ctx.lineTo(970, y + 28);
    ctx.stroke();
  }

  // ENIG Gold thermal via stitching array
  ctx.fillStyle = '#facc15';
  for (let vx = 380; vx <= 644; vx += 26) {
    for (let vy = 380; vy <= 644; vy += 26) {
      ctx.beginPath();
      ctx.arc(vx, vy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createComputeTexture() {
  const c = makeCanvas(1024, 680);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0b111c';
  ctx.fillRect(0, 0, 1024, 680);

  // Dark metallic Panasonic PGS pyrolytic graphite thermal sheet base
  const g = ctx.createLinearGradient(0, 0, 1024, 680);
  g.addColorStop(0, '#0f172a');
  g.addColorStop(0.5, '#1e293b');
  g.addColorStop(1, '#0b1322');
  ctx.fillStyle = g;
  ctx.fillRect(42, 34, 940, 560);

  // Hailo-8 M.2 Key-M 2242 module + CM5 SoM outline
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(84, 74, 420, 480);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 4;
  ctx.strokeRect(84, 74, 420, 480);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(536, 74, 404, 480);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.strokeRect(536, 74, 404, 480);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CM5 8GB eMMC', 294, 300);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('HAILO-8 (26 TOPS)', 738, 300);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('TPS25982 <1us eFUSE + PGS GRAPHITE', 512, 370);

  // Hirose DF40C-100DS / Amphenol M.2 ENIG gold fingers
  ctx.fillStyle = '#facc15';
  for (let x = 56; x < 968; x += 13) {
    ctx.fillRect(x, 616, 8, 54);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createRadiatorTexture() {
  return createNadirApertureTexture();
}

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

export function createPslvHullTexture(stage = 'PS1') {
  const c = makeCanvas(1024, 1024);
  const ctx = c.getContext('2d');

  if (stage === 'PS2') {
    // PS2 Vikas hypergolic stage: matte thermal-black / dark titanium hull with white telemetry band & ISRO orange stripe
    ctx.fillStyle = '#18202c';
    ctx.fillRect(0, 0, 1024, 1024);

    // Metallic longitudinal panel shading & milled tank seams
    for (let x = 0; x < 1024; x += 64) {
      ctx.fillStyle = (x / 64) % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(x, 0, 64, 1024);
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1024);
      ctx.stroke();
    }
    // White cryogenic / propellant tank bands & ISRO orange band
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 130, 1024, 72);
    ctx.fillRect(0, 820, 1024, 58);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 202, 1024, 48);

    // Roll-pattern black/white optical tracking checkerboards
    for (let x = 0; x < 1024; x += 128) {
      ctx.fillStyle = (x / 128) % 2 === 0 ? '#0f172a' : '#f8fafc';
      ctx.fillRect(x, 146, 64, 40);
    }

    // Stencils around circumference
    for (const cx of [256, 768]) {
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 42px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ISRO', cx, 490);
      ctx.fillStyle = '#fb923c';
      ctx.font = 'bold 26px monospace';
      ctx.fillText('PSLV-XL  C62', cx, 534);
    }
  } else {
    // PS1 S139 & S-12 solid core / fairing: aerospace satin off-white maraging steel casing + thermal weld rings
    const bgGrad = ctx.createLinearGradient(0, 0, 1024, 0);
    bgGrad.addColorStop(0, '#e8eef5');
    bgGrad.addColorStop(0.25, '#f8fafc');
    bgGrad.addColorStop(0.5, '#eef3f9');
    bgGrad.addColorStop(0.75, '#ffffff');
    bgGrad.addColorStop(1, '#e8eef5');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle vertical cable-raceway & metallic panel seams
    for (let x = 0; x < 1024; x += 128) {
      ctx.strokeStyle = 'rgba(100,116,139,0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1024);
      ctx.stroke();
    }

    // Segment joint flange weld bands (5-segment S139 motor case)
    for (const y of [170, 340, 510, 680, 850]) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, y - 6, 1024, 12);
      ctx.fillStyle = '#64748b';
      for (let rx = 10; rx < 1024; rx += 24) {
        ctx.fillRect(rx, y - 2, 5, 4);
      }
    }

    // ISRO Saffron & Space-Blue telemetry livery + Indian Tricolor band
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 96, 1024, 54);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 152, 1024, 18);

    // Tricolor emblem stripe near interstage
    ctx.fillStyle = '#ff9933';
    ctx.fillRect(0, 740, 1024, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 756, 1024, 16);
    ctx.fillStyle = '#138808';
    ctx.fillRect(0, 772, 1024, 16);

    // Roll-pattern tracking checkerboards
    for (let row = 0; row < 2; row++) {
      for (let x = 0; x < 1024; x += 64) {
        ctx.fillStyle = ((x / 64 + row) % 2 === 0) ? '#0f172a' : '#f8fafc';
        ctx.fillRect(x, 224 + row * 34, 64, 34);
      }
    }

    // Vertical "PSLV" / "INDIA" markings on front & back hemispheres
    for (const cx of [256, 768]) {
      ctx.save();
      ctx.translate(cx, 510);
      ctx.fillStyle = '#ea580c';
      ctx.font = 'bold 54px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ISRO', 0, -56);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 46px sans-serif';
      ctx.fillText('PSLV-XL', 0, 8);
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createFairingInteriorTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  // Orthogrid / isogrid machined aluminum acoustic wall inside payload fairing
  ctx.fillStyle = '#3b4252';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  // Golden Kapton acoustic blanket patches
  ctx.fillStyle = 'rgba(217,119,6,0.34)';
  for (let gy = 32; gy < 480; gy += 128) {
    ctx.fillRect(32, gy, 448, 88);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPadConcreteTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 512, 512);
  // Subtle concrete blast-apron tiles, scorch weathering, safety chevron markings
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 55 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgba(${v},${v + 4},${v + 10},0.35)`;
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.strokeStyle = 'rgba(15,23,42,0.45)';
  ctx.lineWidth = 2;
  for (let p = 0; p <= 512; p += 64) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }
  // Yellow hazard perimeter stripe
  ctx.strokeStyle = 'rgba(250,204,21,0.75)';
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, 464, 464);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createTerrainDetailNormalMap() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(512, 512);
  const d = img.data;
  // Tileable multi-octave pseudo-terrain height -> tangent normal map to sharpen close Earth views
  const hAt = (x, y) => {
    const u = (x / 512) * Math.PI * 2;
    const v = (y / 512) * Math.PI * 2;
    return (
      Math.sin(u * 3 + Math.cos(v * 2)) * 0.45 +
      Math.sin(v * 5 - Math.sin(u * 4)) * 0.30 +
      Math.cos(u * 9 + v * 7) * 0.16 +
      Math.sin(u * 17 - v * 13) * 0.09
    );
  };
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const dx = (hAt((x + 1) & 511, y) - hAt((x - 1) & 511, y)) * 0.85;
      const dy = (hAt(x, (y + 1) & 511) - hAt(x, (y - 1) & 511)) * 0.85;
      const len = Math.hypot(-dx, -dy, 1);
      const idx = (y * 512 + x) * 4;
      d[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 18);
  tex.anisotropy = 8;
  return tex;
}
