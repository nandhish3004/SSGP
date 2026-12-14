import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CHAPTERS, TOTAL_DURATION, computeMissionState } from './physics.js';
import { buildSpaceMissionScene } from './scenes.js';

const glCanvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();

// Procedural Orbital PBR Environment Map (Sunlit Sky + Deep Space + Blue Earthshine Reflection)
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x040914);
  const earthGlowDome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 24, 16, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
    new THREE.MeshBasicMaterial({ color: 0x1d6fa5, side: THREE.BackSide })
  );
  envScene.add(earthGlowDome);
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff8e6 })
  );
  sunDisc.position.set(14, 9, 11);
  envScene.add(sunDisc);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();
}

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.12, 4500);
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
let manualEclipse = false;
let manualFlare = false;
let showLabels = false;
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
const btnEclipse = document.getElementById('btnEclipse');
const btnFlare = document.getElementById('btnFlare');
const btnLabels = document.getElementById('btnLabels');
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

// Interactive 3D Hotspots for SPARC-3
const HOTSPOTS = [
  { key: 'pslv',      label: 'PSLV-XL',          jump: 2.5,  desc: '4-stage ISRO launch vehicle delivering SPARC-3 into 550 km SSO.' },
  { key: 'dispenser', label: 'POEM-4 2U',        jump: 22.5, desc: '2U rail deployer ejecting 3 flat-packed cubes (<= 46 mm each, <= 2.28 kg total).' },
  { key: 'origami',   label: 'BeCu + SM141LVS',  jump: 31.0, desc: 'Anysolar SM141K10LVS 2-cell series strings on BeCu torsion-spring PCB walls.' },
  { key: 'epm',       label: 'Hall + Latch',     jump: 39.2, desc: 'SS 304 45° dowels, A3144 Hall sensors, DRV8871 capture & DGH105Q2R7 (+85°C) caps.' },
  { key: 'compute',   label: 'CM5 + Hailo-8',    jump: 48.5, desc: 'RPi CM5 8GB + Hailo-8 (26 TOPS), 2S1P NCR18650GA, BQ24650 2S MPPT (<0°C inhibit) & PGS sink (<0.7°C rise).' },
  { key: 'cameras',   label: 'OV9281 16mm',      jump: 51.5, desc: '13.7° narrow-FOV 16mm M12 global-shutter RSO tracking (50 m–5 km) + BPW34 glare inhibit.' },
  { key: 'lora',      label: '436.5 MHz LoRa',   jump: 56.5, desc: 'SX1268 TCXO tape-spring whip migrating .hef tasks via FM24C04B FRAM in <1 s.' },
  { key: 'gradedZ',   label: 'TPS25982 + Shield',jump: 64.0, desc: 'TI TPS25982 <1 us eFuse (0 W gated idle) + Graded-Z Al/Cu/HDPE radiation spot shield.' },
];

const hotspotEls = HOTSPOTS.map((hs) => {
  const div = document.createElement('div');
  div.className = 'hotspot hidden';
  div.innerHTML = `<i></i><b>${hs.label}</b>`;
  div.addEventListener('click', (e) => {
    e.stopPropagation();
    missionTime = hs.jump;
    if (hs.key === 'compute' || hs.key === 'cameras') {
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
btnEclipse.addEventListener('click', () => {
  manualEclipse = !manualEclipse;
  btnEclipse.classList.toggle('on', manualEclipse);
  if (manualEclipse && missionTime < 22) {
    missionTime = 48.5;
  }
});
btnFlare.addEventListener('click', () => {
  manualFlare = !manualFlare;
  btnFlare.classList.toggle('on', manualFlare);
});
btnLabels.addEventListener('click', () => {
  showLabels = !showLabels;
  btnLabels.classList.toggle('on', showLabels);
});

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
    a.download = 'SPARC3_ISRO_Mission.webm';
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

  const st = computeMissionState(missionTime, manualFlare, manualCutaway, manualThermal, manualEclipse);
  missionScene.update(st, now / 1000, camera, controls, exploreMode);
  controls.update();
  renderer.render(scene, camera);

  timeEl.textContent = `${formatSec(st.time)} / ${formatSec(TOTAL_DURATION)}`;
  chapBars.forEach(({ el, fill, ch }, idx) => {
    el.classList.toggle('active', idx === st.chapterIdx);
    const pct = THREE.MathUtils.clamp(((st.time - ch.start) / (ch.end - ch.start)) * 100, 0, 100);
    fill.style.width = `${pct}%`;
  });

  if (recorder && recorder.state === 'recording') {
    recTimeEl.textContent = formatSec((now - recStartMs) / 1000);
  }

  const modeLabel = st.safeStormMode
    ? '<span class="bad">MIGRATED &lt;1s</span>'
    : st.chargeInhibit
      ? '<span class="info">&lt;0°C INHIBIT</span>'
      : st.time < 20
        ? '<span class="warn">ASCENT</span>'
        : !st.clamp1Released
          ? `<span class="warn">HOLD ${st.holdCountdownS.toFixed(1)}s</span>`
          : !st.epmLocked
            ? '<span class="info">DEPLOYING</span>'
            : st.scanActive
              ? '<span class="ok">RSO 50m-5km</span>'
              : '<span class="ok">LOCKED</span>';

  telBox.innerHTML = `
    <div class="tel-head"><span>TELEMETRY</span>${modeLabel}</div>
    <div class="tel-grid">
      <div><small>ALTITUDE</small><b>${st.altKm.toFixed(1)} km</b></div>
      <div><small>VELOCITY</small><b>${st.velKms.toFixed(2)} km/s</b></div>
      <div><small>CM5 + HAILO</small><b class="${st.computeTempC < 45 ? 'ok' : 'warn'}">${st.computeTempC.toFixed(1)}°C · ${st.computePowerW.toFixed(2)}W</b></div>
      <div><small>BAT (TMP117)</small><b class="${st.chargeInhibit ? 'info' : 'ok'}">${st.batteryTempC.toFixed(1)}°C · ${st.omegaDegS.toFixed(2)}°/s</b></div>
    </div>
  `;

  const pinsActive = showLabels || exploreMode;
  const visibleMap = {
    pslv: pinsActive && st.time < 17.5,
    dispenser: pinsActive && ((st.time >= 15.0 && st.time < 26.8) || exploreMode),
    origami: pinsActive && ((st.time >= 27.0 && st.time < 39.5) || exploreMode),
    epm: pinsActive && ((st.time >= 34.0 && st.time < 45.8) || exploreMode),
    compute: pinsActive && ((st.time >= 46.0 && st.time < 54.0) || manualCutaway || exploreMode),
    cameras: pinsActive && ((st.time >= 46.0 && st.time < 59.8) || manualCutaway || exploreMode),
    lora: pinsActive && ((st.time >= 40.8 && st.time < 60.0) || exploreMode),
    gradedZ: pinsActive && (st.time >= 60.0 || st.flareActive > 0.25 || manualCutaway || exploreMode),
  };

  const topGuard = (document.getElementById('topbar')?.offsetHeight || 54) + 24;
  const botGuard = window.innerHeight - 86;
  const leftGuard = window.innerWidth > 720 ? 275 : 70;
  const rightGuard = window.innerWidth - 95;

  const placedPins = [];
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
    const x = THREE.MathUtils.clamp((projVec.x * 0.5 + 0.5) * window.innerWidth, leftGuard, rightGuard);
    const y = THREE.MathUtils.clamp((-projVec.y * 0.5 + 0.5) * window.innerHeight, topGuard, botGuard);
    placedPins.push({ div, x, y });
  });

  // Sort top-to-bottom and resolve vertical label collisions cleanly
  placedPins.sort((a, b) => a.y - b.y);
  for (let i = 0; i < placedPins.length; i++) {
    if (i > 0 && Math.abs(placedPins[i].x - placedPins[i - 1].x) < 210 && placedPins[i].y < placedPins[i - 1].y + 30) {
      placedPins[i].y = Math.min(botGuard, placedPins[i - 1].y + 30);
    }
    placedPins[i].div.classList.remove('hidden');
    placedPins[i].div.style.left = `${placedPins[i].x}px`;
    placedPins[i].div.style.top = `${placedPins[i].y}px`;
  }
}

requestAnimationFrame(animate);
