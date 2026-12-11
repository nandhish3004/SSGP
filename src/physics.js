// Real-physics spacecraft simulation state for TESSERACT-2U ISRO PSLV-XL Mission

export const CHAPTERS = [
  { id: 'launch',   title: '1. SHAR Launch',      start: 0,  end: 12, camMode: 'launch' },
  { id: 'maxq',     title: '2. Fairing & PS4',    start: 12, end: 22, camMode: 'fairing' },
  { id: 'eject',    title: '3. 550km Ejection',   start: 22, end: 32, camMode: 'eject' },
  { id: 'origami',  title: '4. Origami Unfold',   start: 32, end: 48, camMode: 'origami' },
  { id: 'core',     title: '5. Jetson & Cooling', start: 48, end: 60, camMode: 'core' },
  { id: 'flare',    title: '6. Flare Survival',   start: 60, end: 72, camMode: 'flare' },
];

export const TOTAL_DURATION = 72;

export const VALIDATED_SPECS = {
  orbitAltKm: 550.0,
  inclinationDeg: 97.6,
  orbitalVelKms: 7.589,
  periodMin: 95.5,
  detumbleTimeMin: 6.7,
  epmHoldN: 8.34,
  pogoPushN: 1.18,
  jetsonSunlitC: 28.6,
  jetsonBurstPeakC: 32.8,
  jetsonEclipseC: 7.6,
  solarBladeC: 72.8,
  uncooledNaiveC: 154.6,
  tidShieldedKrad: 6.95,
  tidUnshieldedKrad: 18.5,
  selTripUs: 8.5,
  tmrReliabilityPct: 98.96,
  firstFreqHz: 99.0,
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Damped torsional spring curve matching BeCu + Kapton hinge ODE:
 * I*theta'' + c*theta' + k*(theta - pi/2) = 0, with slight silicone bumper bounce at 90 deg.
 */
export function computeOrigamiAngleRad(tauSec) {
  if (tauSec <= 0) return 0;
  if (tauSec >= 2.6) return Math.PI / 2;
  const wn = 4.2;
  const zeta = 0.48;
  const wd = wn * Math.sqrt(1 - zeta * zeta);
  const env = Math.exp(-zeta * wn * tauSec);
  const raw = 1 - env * (Math.cos(wd * tauSec) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * tauSec));
  if (raw > 1.0) {
    return (Math.PI / 2) * (1.0 - 0.16 * (raw - 1.0));
  }
  return (Math.PI / 2) * clamp(raw, 0, 1);
}

export function computeMissionState(t, manualFlare = false, manualCutaway = false, manualThermal = false) {
  const time = clamp(t, 0, TOTAL_DURATION);
  let chapterIdx = 0;
  for (let i = 0; i < CHAPTERS.length; i++) {
    if (time >= CHAPTERS[i].start) chapterIdx = i;
  }

  let altKm = 0;
  let velKms = 0;
  let accelG = 1.0;
  let qKpa = 0;
  let pitchDeg = 90;

  if (time < 12) {
    const p = time / 12;
    altKm = 52 * Math.pow(p, 2.15);
    velKms = 1.98 * Math.pow(p, 1.45);
    accelG = 1.35 + 2.35 * p;
    qKpa = 38.4 * Math.exp(-Math.pow((time - 9.2) / 2.6, 2));
    pitchDeg = 90 - 48 * smoothstep(2.0, 12.0, time);
  } else if (time < 22) {
    const p = (time - 12) / 10;
    altKm = 52 + (550 - 52) * smoothstep(0, 1, p);
    velKms = 1.98 + (7.589 - 1.98) * Math.pow(p, 0.85);
    accelG = 2.8 + 1.4 * Math.sin(p * Math.PI);
    qKpa = Math.max(0, 6.0 * Math.exp(-p * 5));
    pitchDeg = 42 * (1 - smoothstep(0, 0.85, p));
  } else {
    altKm = 550.0;
    velKms = 7.589;
    accelG = 0.0;
    qKpa = 0.0;
    pitchDeg = 0;
  }

  const liftoff = smoothstep(0.5, 1.6, time);
  const strapOnSep = smoothstep(8.2, 11.2, time);
  const stage1Sep = smoothstep(12.2, 14.5, time);
  const fairingSep = smoothstep(14.2, 18.0, time);
  const poenDoorOpen = smoothstep(22.5, 24.5, time);
  const ejectProgress = smoothstep(24.2, 29.0, time);
  const tumbleAmp = ejectProgress * (1 - smoothstep(27.5, 32.0, time));

  // Burn-wire glows orange at t=32.2..34.0s and snaps at t=33.8s
  const burnWireGlow = time >= 32.2 && time < 34.4 ? Math.sin(((time - 32.2) / 2.2) * Math.PI) : 0;
  const clampReleased = time >= 33.8;

  // Stage A (t=33.8 -> 38.0s): Vertical 2U Stacked Blades fan out into the flat Origami Cube-Net!
  // fanOut = 0 => Stowed 2U Vertical Stack; fanOut = 1 => Open Origami Cube-Net!
  const fanOut = clampReleased ? smoothstep(33.8, 38.2, time) : 0;

  // Stage B (t=38.2 -> 45.2s): 4 Side Petals & Top Lid fold 90 deg upward around the Inner Core!
  const sideFoldAngle = time >= 38.2 ? computeOrigamiAngleRad((time - 38.2) * 0.55) : 0;
  const topFoldAngle = time >= 40.6 ? computeOrigamiAngleRad((time - 40.6) * 0.55) : 0;

  const epmPulseSide = time >= 41.0 && time <= 43.0 ? Math.sin(((time - 41.0) / 2.0) * Math.PI) : 0;
  const epmPulseCap = time >= 43.4 && time <= 45.6 ? Math.sin(((time - 43.4) / 2.2) * Math.PI) : 0;
  const epmLocked = time >= 45.2;

  const autoCutaway = smoothstep(48.0, 50.2, time) * (1 - smoothstep(58.5, 60.5, time));
  const cutaway = manualCutaway ? 1.0 : autoCutaway;

  const autoFlare = smoothstep(61.5, 63.0, time) * (1 - smoothstep(69.5, 71.5, time));
  const flareActive = manualFlare ? 1.0 : autoFlare;
  const safeStormMode = flareActive > 0.35;

  let solarTempC = 22.0;
  let jetsonTempC = 22.0;
  let radiatorTempC = 20.0;
  let jetsonPowerW = 0.0;
  let doseRateRadHr = 0.001;
  const epmHoldN = epmLocked ? VALIDATED_SPECS.epmHoldN : 0.0;

  if (time < 22) {
    solarTempC = 24 + 14 * smoothstep(4, 20, time);
    jetsonTempC = 23 + 2 * smoothstep(4, 20, time);
    radiatorTempC = 22;
  } else if (time < 48) {
    solarTempC = 34 + 38.8 * smoothstep(24, 47, time);
    jetsonTempC = 21 + 3.0 * smoothstep(24, 47, time);
    radiatorTempC = 19 + 4.5 * smoothstep(24, 47, time);
    jetsonPowerW = 1.2;
    doseRateRadHr = 0.79;
  } else if (!safeStormMode) {
    solarTempC = VALIDATED_SPECS.solarBladeC;
    const burstPhase = smoothstep(50, 58, time);
    jetsonTempC = 28.6 + 4.2 * burstPhase;
    radiatorTempC = 23.7 + 1.8 * burstPhase;
    jetsonPowerW = 2.4 + 5.1 * burstPhase;
    doseRateRadHr = 0.79;
  } else {
    solarTempC = 76.4;
    jetsonTempC = 28.6 - 14.0 * flareActive;
    radiatorTempC = 14.0;
    jetsonPowerW = 0.0;
    doseRateRadHr = 0.79 + 11.4 * flareActive;
  }

  const antennaDeploy = smoothstep(45.5, 47.4, time);

  return {
    time,
    chapterIdx,
    chapter: CHAPTERS[chapterIdx],
    altKm,
    velKms,
    accelG,
    qKpa,
    pitchDeg,
    liftoff,
    strapOnSep,
    stage1Sep,
    fairingSep,
    poenDoorOpen,
    ejectProgress,
    tumbleAmp,
    burnWireGlow,
    clampReleased,
    fanOut,
    sideFoldAngle,
    topFoldAngle,
    epmPulseSide,
    epmPulseCap,
    epmLocked,
    antennaDeploy,
    cutaway,
    manualThermal,
    flareActive,
    safeStormMode,
    solarTempC,
    jetsonTempC,
    radiatorTempC,
    jetsonPowerW,
    doseRateRadHr,
    epmHoldN,
  };
}
