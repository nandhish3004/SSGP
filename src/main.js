import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CHAPTERS, TOTAL_DURATION, computeMissionState } from './physics.js';
import { buildSpaceMissionScene } from './scenes.js';

const glCanvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1200);
camera.position.set(16, 10, 22);

const controls = new OrbitControls(camera, glCanvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 1.8;
controls.maxDistance = 120;

const missionScene = buildSpaceMissionScene(scene);

// UI State
let playing = false;
let missionTime = 0;
let exploreMode = false;
let manualCutaway = false;
let manualThermal = false;
let manualFlare = false;
let recorder = null;
let recChunks = [];
let recStartMs = 0;

// DOM Elements
const startScreen = document.getElementById('start');
const btnStart = document.getElementById('btnStart');
const btnStartExplore = document.getElementById('btnStartExplore');
const btnPlay = document.getElementById('btnPlay');
const btnExplore = document.getElementById('btnExplore');
const btnCutaway = document.getElementById('btnCutaway');
const btnThermal = document.getElementById('btnThermal');
const btnFlare = document.getElementById('btnFlare');
const btnRecord = document.getElementById('btnRecord');
const recBadge = document.getElementById('recBadge');
const recTimeEl = document.getElementById('recTime');
const timeEl = document.getElementById('time');
const hintEl = document.getElementById('hint');
const chaptersEl = document.getElementById('chapters');
const hotspotsEl = document.getElementById('hotspots');
const telBox = document.getElementById('telemetry');
const infoToast = document.getElementById('infoToast');

// Build Chapter Bars
const chapBars = CHAPTERS.map((ch, idx) => {
  const el = document.createElement('div');
  el.className = 'chap';
  el.innerHTML = `<span>${ch.title}</span><div class="bar"><div class="fill"></div></div>`;
  el.addEventListener('click', () => {
    missionTime = ch.start + 0.05;
    playing = true;
    btnPlay.textContent = '❚❚';
    if (exploreMode) toggleExplore(false);
  });
  chaptersEl.appendChild(el);
  return { el, fill: el.querySelector('.fill'), ch };
});

// Interactive 3D Hotspots
const HOTSPOTS = [
  { key: 'pslv',      label: 'ISRO PSLV-XL (S139 + 6 Strap-ons)', jump: 3.0,  desc: '4-stage launch vehicle lifting TESSERACT-2U from SDSC SHAR to 550 km Sun-Synchronous Orbit (7.589 km/s).' },
  { key: 'dispenser', label: 'POEM-4 / 2U Rail Dispenser',        jump: 23.0, desc: 'Al 6061-T6 2U dispenser (100x100x227 mm) with dual launch-inhibit microswitches & 30-min post-eject safety timer.' },
  { key: 'origami',   label: '5 Solar Petals + 1 Cooling Face',   jump: 37.5, desc: '5 outer faces carry High-Tg FR4 solar panels; 6th nadir face is a dedicated White Z93 cooling radiator — zero wires.' },
  { key: 'epm',       label: '45° Bevel EPM + 4 Gold Pogo Pins',  jump: 43.5, desc: 'AlNiCo-5/N52 switchable EPMs (8.34 N hold vs 1.18 N pogo pushback) + LTC4412 ideal-diode CAN/power bus (zero wires).' },
  { key: 'jetson',    label: 'Jetson Nano on Solar PCB Surface',  jump: 52.0, desc: 'Mounted directly on inner surface of North Solar PCB (1 of 5 solar faces) with Cu vias, Al cold-plate & 60g PCM.' },
  { key: 'strap',     label: 'Zero-Wire Cu Via + 45° Al Thermal Bus', jump: 54.0, desc: 'Solid 2oz Cu PCB plane + 45° beveled Al chamfer pads conduct Jetson heat to the 6th cooling face with zero wires.' },
  { key: 'radiator',  label: '6th Face: White Z93 Cooling Blade', jump: 55.5, desc: 'Dedicated non-solar radiator face (ε=0.89, α=0.15) radiating core heat to 3K space while holding Jetson at 28.6°C.' },
  { key: 'gradedZ',   label: 'Graded-Z Al/Ta/HDPE + 8.5µs SEL',   jump: 64.0, desc: '2mm Al + 0.5mm Tantalum + 0.5mm HDPE cuts 1-yr TID to 6.95 krad(Si); STM32H7 TMR cuts Jetson in <8.5µs on flares.' },
];

const hotspotEls = HOTSPOTS.map((hs) => {
  const div = document.createElement('div');
  div.className = 'hotspot hidden';
  div.innerHTML = `<i></i><b>${hs.label}</b>`;
  div.addEventListener('click', (e) => {
    e.stopPropagation();
    missionTime = hs.jump;
    if (hs.key === 'jetson' || hs.key === 'strap' || hs.key === 'radiator') {
      manualCutaway = true;
      btnCutaway.classList.add('on');
    }
    if (hs.key === 'gradedZ') {
      manualFlare = true;
      btnFlare.classList.add('on');
    }
    infoToast.innerHTML = `<strong>${hs.label}</strong><p>${hs.desc}</p>`;
    infoToast.classList.remove('hidden');
    clearTimeout(infoToast._t);
    infoToast._t = setTimeout(() => infoToast.classList.add('hidden'), 6500);
  });
  hotspotsEl.appendChild(div);
  return { hs, div };
});

function toggleExplore(force) {
  exploreMode = typeof force === 'boolean' ? force : !exploreMode;
  btnExplore.classList.toggle('on', exploreMode);
  hintEl.classList.toggle('hidden', !exploreMode);
  if (exploreMode) {
    playing = false;
    btnPlay.textContent = '▶';
  }
}

btnStart.addEventListener('click', () => {
  startScreen.classList.add('gone');
  playing = true;
  btnPlay.textContent = '❚❚';
});

btnStartExplore.addEventListener('click', () => {
  startScreen.classList.add('gone');
  missionTime = 50.0;
  manualCutaway = true;
  btnCutaway.classList.add('on');
  toggleExplore(true);
});

btnPlay.addEventListener('click', () => {
  if (missionTime >= TOTAL_DURATION - 0.1) missionTime = 0;
  playing = !playing;
  btnPlay.textContent = playing ? '❚❚' : '▶';
  if (playing && exploreMode) toggleExplore(false);
});

btnExplore.addEventListener('click', () => toggleExplore());
btnCutaway.addEventListener('click', () => {
  manualCutaway = !manualCutaway;
  btnCutaway.classList.toggle('on', manualCutaway);
});
btnThermal.addEventListener('click', () => {
  manualThermal = !manualThermal;
  btnThermal.classList.toggle('on', manualThermal);
});
btnFlare.addEventListener('click', () => {
  manualFlare = !manualFlare;
  btnFlare.classList.toggle('on', manualFlare);
});

// Video Recording (matching saran799.github.io/conversational-ai/)
btnRecord.addEventListener('click', () => {
  if (recorder && recorder.state === 'recording') {
    recorder.stop();
    return;
  }
  const stream = glCanvas.captureStream(30);
  recChunks = [];
  recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
  recorder.ondataavailable = (e) => { if (e.data.size > 0) recChunks.push(e.data); };
  recorder.onstop = () => {
    const blob = new Blob(recChunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'TESSERACT_2U_ISRO_Mission.webm';
    a.click();
    recBadge.classList.add('hidden');
    btnRecord.classList.remove('on');
  };
  recorder.start();
  recStartMs = performance.now();
  recBadge.classList.remove('hidden');
  btnRecord.classList.add('on');
  if (!playing) {
    missionTime = 0;
    playing = true;
    btnPlay.textContent = '❚❚';
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function formatSec(sec) {
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

const projVec = new THREE.Vector3();
let lastFrame = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;

  if (playing) {
    missionTime += dt;
    if (missionTime >= TOTAL_DURATION) {
      missionTime = TOTAL_DURATION;
      playing = false;
      btnPlay.textContent = '▶';
    }
  }

  const st = computeMissionState(missionTime, manualFlare, manualCutaway, manualThermal);
  missionScene.update(st, now / 1000, camera, controls, exploreMode);
  controls.update();
  renderer.render(scene, camera);

  // Update Chapter Bars & Time
  timeEl.textContent = `${formatSec(st.time)} / ${formatSec(TOTAL_DURATION)}`;
  chapBars.forEach(({ el, fill, ch }, idx) => {
    el.classList.toggle('active', idx === st.chapterIdx);
    const pct = THREE.MathUtils.clamp(((st.time - ch.start) / (ch.end - ch.start)) * 100, 0, 100);
    fill.style.width = `${pct}%`;
  });

  if (recorder && recorder.state === 'recording') {
    recTimeEl.textContent = formatSec((now - recStartMs) / 1000);
  }

  // Update Live Physics Telemetry HUD
  const modeLabel = st.safeStormMode
    ? '<span class="bad">SAFE STORM MODE (SEL CUT)</span>'
    : st.time < 22
      ? '<span class="warn">PSLV-XL ASCENT</span>'
      : !st.clampReleased
        ? '<span class="warn">B-DOT DETUMBLE</span>'
        : !st.epmLocked
          ? '<span class="info">ORIGAMI FOLDING</span>'
          : st.jetsonPowerW > 3
            ? '<span class="ok">JETSON AI BURST (COOLED)</span>'
            : '<span class="ok">EPM LOCKED · NOMINAL</span>';

  telBox.innerHTML = `
    <div class="tel-head"><span>TESSERACT-2U · LIVE PHYSICS</span>${modeLabel}</div>
    <div class="tel-grid">
      <div><small>ORBIT ALT / VEL</small><b>${st.altKm.toFixed(1)} km · ${st.velKms.toFixed(2)} km/s</b></div>
      <div><small>ACCEL / MAX-Q</small><b>${st.accelG.toFixed(2)} g · ${st.qKpa.toFixed(1)} kPa</b></div>
      <div><small>SOLAR (5 FACES)</small><b>${st.solarTempC.toFixed(1)} °C</b></div>
      <div><small>JETSON ON SOLAR PCB</small><b class="${st.jetsonTempC < 45 ? 'ok' : 'warn'}">${st.jetsonTempC.toFixed(1)} °C (${st.jetsonPowerW.toFixed(1)} W)</b></div>
      <div><small>6TH COOLING FACE / EPM</small><b>${st.radiatorTempC.toFixed(1)} °C · ${st.epmHoldN.toFixed(2)} N</b></div>
      <div><small>GRADED-Z DOSE / TMR</small><b>${st.doseRateRadHr.toFixed(2)} rad/h · 98.96%</b></div>
    </div>
  `;

  // Update Projected 3D Hotspots
  const visibleMap = {
    pslv: st.time < 18,
    dispenser: st.time >= 16 && st.time < 28,
    origami: st.time >= 32 && st.time < 48,
    epm: st.time >= 39,
    jetson: st.time >= 46 || st.cutaway > 0.3,
    strap: st.time >= 48 || st.cutaway > 0.3,
    radiator: st.time >= 46 || st.cutaway > 0.3,
    gradedZ: st.time >= 48 || st.flareActive > 0.2,
  };

  hotspotEls.forEach(({ hs, div }) => {
    if (!visibleMap[hs.key]) {
      div.classList.add('hidden');
      return;
    }
    const anchor = missionScene.anchors[hs.key];
    anchor.getWorldPosition(projVec);
    projVec.project(camera);
    if (projVec.z > 1 || projVec.z < -1) {
      div.classList.add('hidden');
      return;
    }
    const x = (projVec.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-projVec.y * 0.5 + 0.5) * window.innerHeight;
    div.classList.remove('hidden');
    div.style.left = `${x}px`;
    div.style.top = `${y}px`;
  });
}

requestAnimationFrame(animate);
