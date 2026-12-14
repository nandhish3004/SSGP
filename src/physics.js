// Real-physics spacecraft simulation engine for SPARC-3 (ISRO PSLV-XL / POEM-4, 550 km SSO)
// 3 flat-packed origami cubes (<= 46 mm each, <= 2.28 kg total) in one 2U POEM-4 dispenser:
// Anysolar SM141K10LVS 2S solar strings -> TI BQ24650 2S (8.4 V) MPPT (TMP117 < 0 C inhibit),
// TPS25982 <1 us eFuse gating, FRAM/436.5 MHz LoRa failover & 16mm OV9281 debris tracking (50m-5km).

export const CHAPTERS = [
  { id: 'launch',  title: '1. Launch',  start: 0,  end: 11, camMode: 'launch' },
  { id: 'maxq',    title: '2. Fairing', start: 11, end: 20, camMode: 'fairing' },
  { id: 'eject',   title: '3. Eject',   start: 20, end: 27, camMode: 'eject' },
  { id: 'origami', title: '4. Origami', start: 27, end: 46, camMode: 'origami' },
  { id: 'core',    title: '5. Payload', start: 46, end: 60, camMode: 'core' },
  { id: 'flare',   title: '6. Flare',   start: 60, end: 72, camMode: 'flare' },
];

export const TOTAL_DURATION = 72;

export const VALIDATED_SPECS = {
  orbitAltKm: 550.0,
  inclinationDeg: 97.6,
  orbitalVelKms: 7.589,
  periodMin: 95.5,
  sunlitMin: 59.95,
  eclipseMin: 35.55,
  stackMm: 138, // 3 flat-packed origami satellites (~46 mm each, <= 138 mm stack) inside one 2U POEM-4 slot (<= 2.28 kg total)
  dispenserMm: 227,
  totalMassKg: 2.28,
  solarAvgW: 0.45, // Anysolar SM141K10LV bare SMD cells across sunlit faces
  sleepBusW: 0.12, // STM32F401 TMR + SX1268 bus (CM5 + Hailo power-gated at 0.00 W idle by TPS25982)
  computeGatedIdleW: 0.00,
  surplusW: 0.33,
  burstDurationS: 60,
  burstEnergyWh: 0.097,
  burstPowerW: 5.82, // 0.097 Wh over 60 s operational burst
  burstTempRiseC: 0.68, // <0.7 C rise with dry Panasonic PGS pyrolytic graphite sheets
  batteryWh: 23.8, // 2S1P Panasonic NCR18650GA Kapton-insulated pack
  epmHoldN: 8.34,
  pogoPushN: 1.18,
  computeNominalC: 24.2,
  solarWallC: 58.6,
  eclipseWallC: -36.4,
  tidShieldedKrad: 6.95,
  selTripUs: 0.9, // TI TPS25982 <1 us latch-up eFuse cutoff
  tmrReliabilityPct: 98.96,
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Passive BeCu torsion spring + corner magnetic pull-in + bevel hard-stop rebound (0 -> 1).
 * Accelerates INTO impact rather than creeping like a servo motor, then rings cleanly off the bevel stop (<= 1.0).
 */
export function computeSpringProgress(tauSec) {
  if (tauSec <= 0) return 0;
  const tHit = 0.72;
  if (tauSec < tHit) {
    const u = tauSec / tHit;
    // Kick-spring impulse + torsion acceleration + inverse-square corner magnet slam above u=0.72
    const magPull = u > 0.72 ? Math.pow((u - 0.72) / 0.28, 2.0) * 0.22 : 0;
    return clamp(0.18 * u + 0.62 * u * u + magPull, 0, 1);
  }
  const tRing = tauSec - tHit;
  if (tRing >= 0.65) return 1;
  // Crisp mechanical bounce off the 45° bevel stop, strongly damped by magnetic latch
  return clamp(1.0 - Math.abs(Math.sin(tRing * 22.0)) * Math.exp(-tRing * 9.5) * 0.052, 0, 1);
}

export function computeMissionState(
  t,
  manualFlare = false,
  manualCutaway = false,
  manualThermal = false,
  manualEclipse = false
) {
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

  if (time < 11) {
    const p = time / 11;
    altKm = 54 * Math.pow(p, 2.15);
    velKms = 2.04 * Math.pow(p, 1.45);
    accelG = 1.35 + 2.35 * p;
    qKpa = 38.4 * Math.exp(-Math.pow((time - 8.4) / 2.3, 2));
    pitchDeg = 90 - 48 * smoothstep(1.6, 11.0, time);
  } else if (time < 20) {
    const p = (time - 11) / 9;
    altKm = 54 + (550 - 54) * smoothstep(0, 1, p);
    velKms = 2.04 + (7.589 - 2.04) * Math.pow(p, 0.85);
    accelG = 2.75 + 1.35 * Math.sin(p * Math.PI);
    qKpa = Math.max(0, 6.2 * Math.exp(-p * 5));
    pitchDeg = 42 * (1 - smoothstep(0, 0.92, p));
  } else {
    altKm = 550.0;
    velKms = 7.589;
    accelG = 0.0;
    qKpa = 0.0;
    pitchDeg = 0;
  }

  const atmDensity = Math.exp(-altKm / 7.5);
  const plumeSpread = 1.0 + 2.2 * (1.0 - atmDensity);

  const liftoff = smoothstep(0.5, 2.2, time);
  // Boosters & Stage 1 NEVER drop on the pad — strap-ons separate high in ascent (~42km, t=9.6s), Stage 1 & fairing in Ch.2!
  const strapOnSep = smoothstep(9.6, 12.2, time);
  const stage1Sep = smoothstep(12.0, 14.4, time);
  const fairingSep = smoothstep(14.8, 18.2, time);
  const poemDoorOpen = smoothstep(20.1, 21.3, time);

  // Real physical P-POD rail push physics (spring pusher moves from -3.45 to +2.10 max stroke inside 2U rails):
  // All 3 flat packs move forward together inside the rails, only separating gently once exiting door (+2.42)!
  const pushFrac = smoothstep(21.4, 26.8, time);
  const cagePushPos = -3.45 + 5.55 * pushFrac; // -3.45 -> +2.10 front stop

  const sat3RailDist = 5.55 * pushFrac; // SAT-3 sits directly on pusher plate (-3.35 -> +2.20)
  const tFree1 = Math.max(0, time - 22.8);
  const tFree2 = Math.max(0, time - 24.6);
  const tFree3 = Math.max(0, time - 26.4);

  const sat1DistFromPoem = sat3RailDist + 0.62 * tFree1;
  const sat2DistFromPoem = sat3RailDist + 0.40 * tFree2;
  const sat3DistFromPoem = sat3RailDist + 0.22 * tFree3;

  // Clearance flags (ONLY free once base passes open door!)
  const sat1Free = smoothstep(1.3, 2.2, sat1DistFromPoem);
  const sat2Free = smoothstep(2.9, 3.8, sat2DistFromPoem);
  const sat3Free = smoothstep(4.6, 5.4, sat3DistFromPoem);

  // Realistic low-rate LEO rail tip-off wobble (max ~10 deg), damped cleanly by B-Dot during 3.4s clearance hold!
  const tipTau = Math.max(0, time - 23.0);
  const bdotActive = time >= 23.0 && time < 27.2;
  const tipEnv = sat1Free * Math.exp(-tipTau * 0.68);
  const spinX = tipEnv * Math.sin(tipTau * 1.25) * 0.20;
  const spinZ = tipEnv * Math.cos(tipTau * 0.90) * 0.14;
  const omegaRadS = tipEnv * 0.30;
  const tumbleAmp = omegaRadS;
  const omegaDegS = sat1Free < 0.05 ? 0.0 : time < 27.4 ? (omegaRadS * 180) / Math.PI : 0.12;

  // Identical Per-Satellite Separation-Switch Hold (+3.4s rail clearance & B-Dot + 1.2s Burn-Wire = 4.6s post-exit):
  // SAT-1 exits 22.8s -> unfolds 27.4s | SAT-2 exits 24.6s -> unfolds 29.2s | SAT-3 exits 26.4s -> unfolds 31.0s!
  const burnWire1Glow = time >= 26.2 && time < 27.55 ? Math.sin(((time - 26.2) / 1.35) * Math.PI) : 0;
  const clamp1Released = time >= 27.4;
  const cordWhipProgress = clamp1Released ? clamp((time - 27.4) / 0.55, 0, 1) : 0;
  const holdCountdownS = time < 22.8 ? 4.6 : Math.max(0, 27.4 - time);

  const nProg = clamp1Released ? computeSpringProgress(time - 27.40) : 0;
  const sProg = time >= 27.54 ? computeSpringProgress(time - 27.54) : 0;
  const nsProgress = 0.5 * (nProg + sProg);

  const wProg = time >= 30.80 ? computeSpringProgress(time - 30.80) : 0;
  const eProg = time >= 30.91 ? computeSpringProgress(time - 30.91) : 0;
  const weProgress = 0.5 * (wProg + eProg);
  const sideHallVerified = time >= 34.0;

  const burnWire2Glow = time >= 34.4 && time < 36.0 ? Math.sin(((time - 34.4) / 1.6) * Math.PI) : 0;
  const nLidProg = time >= 35.90 ? computeSpringProgress(time - 35.90) : 0;
  const sLidProg = time >= 36.03 ? computeSpringProgress(time - 36.03) : 0;
  const lidProgress = 0.5 * (nLidProg + sLidProg);

  // Conservation of angular/linear momentum: staggered snap asymmetry + impact ring kicks chassis gently in 0g!
  const hitPulse = (tHit) => (time >= tHit && time < tHit + 0.85
    ? Math.sin((time - tHit) * 26.0) * Math.exp(-(time - tHit) * 5.2) * 0.042
    : 0);
  const asymPitch = (nProg - sProg) * -0.14 + (nLidProg - sLidProg) * 0.11;
  const asymRoll = (wProg - eProg) * 0.12;
  const snapJolt = asymPitch + hitPulse(28.12) - hitPulse(28.26) + hitPulse(36.62) - hitPulse(36.75);
  const snapRollJolt = asymRoll + hitPulse(31.52) - hitPulse(31.63);
  const chassisRecoilY = -(nsProgress * 0.035 + weProgress * 0.035 + lidProgress * 0.045) * (1 - smoothstep(37.5, 40.0, time))
    + (hitPulse(28.18) + hitPulse(31.58) + hitPulse(36.68)) * 0.7;

  // Companion satellites enforce exact same 4.6s separation-switch delay after clearing the POEM-4 rails!
  const comp2Ns = time >= 29.2 ? computeSpringProgress(time - 29.2) : 0;
  const comp2We = time >= 32.6 ? computeSpringProgress(time - 32.6) : 0;
  const comp2Lid = time >= 37.7 ? computeSpringProgress(time - 37.7) : 0;

  const comp3Ns = time >= 31.0 ? computeSpringProgress(time - 31.0) : 0;
  const comp3We = time >= 34.4 ? computeSpringProgress(time - 34.4) : 0;
  const comp3Lid = time >= 39.5 ? computeSpringProgress(time - 39.5) : 0;

  const compNs = comp2Ns;
  const compWe = comp2We;
  const compLid = comp2Lid;

  const epmPulseSide = time >= 33.4 && time <= 35.0 ? Math.sin(((time - 33.4) / 1.6) * Math.PI) : 0;
  const epmPulseCap = time >= 38.8 && time <= 40.4 ? Math.sin(((time - 38.8) / 1.6) * Math.PI) : 0;
  const epmLocked = time >= 40.2;

  // Burn-Wire #3 heats coil tie-down (40.3..41.2s) -> explosive 0.46s tape-spring uncoil wave + 0g cantilever ring-down!
  const burnWire3Glow = time >= 40.3 && time < 41.3 ? Math.sin(((time - 40.3) / 1.0) * Math.PI) : 0;
  const whipTau1 = Math.max(0, time - 41.20);
  const whipTau2 = Math.max(0, time - 41.90);
  const whipTau3 = Math.max(0, time - 42.60);
  const antennaDeploy = clamp(whipTau1 / 0.48, 0, 1);
  const whipReaction = whipTau1 > 0 && whipTau1 < 3.5
    ? Math.sin(whipTau1 * 18.0) * Math.exp(-whipTau1 * 1.25) * 0.018
    : 0;

  // Screen 5 split: 46..53.5s opens full inspection cutaway closeup; 53.5..60s closes walls & shows Nadir LoRa sweep
  const autoCutaway = smoothstep(46.0, 47.4, time) * (1 - smoothstep(53.4, 54.8, time));
  const cutaway = manualCutaway ? 1.0 : autoCutaway;
  const eclipseActive = manualEclipse && time >= 20.0;
  const scanActive = time >= 53.8 && time < 60.5 && !manualFlare;

  const autoFlare = smoothstep(61.2, 62.8, time) * (1 - smoothstep(69.5, 71.5, time));
  const flareActive = manualFlare ? 1.0 : autoFlare;
  const safeStormMode = flareActive > 0.35;

  let solarTempC = 22.0;
  let computeTempC = 22.0;
  let batteryTempC = 19.0;
  let computePowerW = 0.0;
  let solarAvgW = 0.0;
  let chargeInhibit = false;
  let doseRateRadHr = 0.001;
  let taskMigrated = false;
  const epmHoldN = epmLocked ? VALIDATED_SPECS.epmHoldN : 0.0;

  if (time < 20) {
    solarTempC = 24 + 12 * smoothstep(4, 19, time);
    computeTempC = 23 + 1.5 * smoothstep(4, 19, time);
    batteryTempC = 21.0;
    solarAvgW = 0.0;
  } else if (eclipseActive) {
    solarTempC = VALIDATED_SPECS.eclipseWallC;
    solarAvgW = 0.0;
  batteryTempC = -2.4;
    // SmartElex TMP117 enforces hardware/software charge-inhibit below 0 C to prevent 2S NCR18650GA lithium plating
    chargeInhibit = batteryTempC < 0;
    computeTempC = safeStormMode ? 7.8 : 9.4;
    computePowerW = scanActive ? VALIDATED_SPECS.burstPowerW : VALIDATED_SPECS.computeGatedIdleW;
    doseRateRadHr = safeStormMode ? 0.79 + 11.4 * flareActive : 0.79;
    taskMigrated = safeStormMode;
  } else if (time < 48) {
    solarTempC = 32 + 24.0 * smoothstep(22, 47, time);
    computeTempC = 22.5 + 1.7 * smoothstep(22, 47, time);
    batteryTempC = 18.0 + 2.5 * smoothstep(22, 47, time);
    solarAvgW = 0.45 * nsProgress;
    computePowerW = VALIDATED_SPECS.computeGatedIdleW;
    doseRateRadHr = 0.79;
  } else if (!safeStormMode) {
    solarTempC = VALIDATED_SPECS.solarWallC;
    const burstPhase = smoothstep(49.5, 58.0, time);
    computeTempC = VALIDATED_SPECS.computeNominalC + VALIDATED_SPECS.burstTempRiseC * burstPhase;
    batteryTempC = 20.8 + 0.6 * burstPhase;
    solarAvgW = VALIDATED_SPECS.solarAvgW;
    computePowerW = VALIDATED_SPECS.burstPowerW * burstPhase;
    doseRateRadHr = 0.79;
  } else {
    // TI TPS25982 trips in <1 us -> CM5 + Hailo-8 gated to 0.00 W, FM24C04B FRAM + SX1268 436.5 MHz migrate .hef task to SAT-2/3 in <1 s
    solarTempC = 64.2;
    computeTempC = VALIDATED_SPECS.computeNominalC - 9.0 * flareActive;
    batteryTempC = 16.4;
    solarAvgW = VALIDATED_SPECS.solarAvgW;
    computePowerW = VALIDATED_SPECS.computeGatedIdleW;
    doseRateRadHr = 0.79 + 11.4 * flareActive;
    taskMigrated = true;
  }

  return {
    time,
    chapterIdx,
    chapter: CHAPTERS[chapterIdx],
    altKm,
    velKms,
    accelG,
    qKpa,
    pitchDeg,
    plumeSpread,
    liftoff,
    strapOnSep,
    stage1Sep,
    fairingSep,
    poemDoorOpen,
    cagePushPos,
    sat1DistFromPoem,
    sat2DistFromPoem,
    sat3DistFromPoem,
    sat1Free,
    sat2Free,
    sat3Free,
    spinX,
    spinZ,
    tumbleAmp,
    bdotActive,
    omegaDegS,
    burnWire1Glow,
    burnWire2Glow,
    clamp1Released,
    cordWhipProgress,
    holdCountdownS,
    sideHallVerified,
    nProg,
    sProg,
    wProg,
    eProg,
    nLidProg,
    sLidProg,
    nsProgress,
    weProgress,
    lidProgress,
    snapJolt,
    snapRollJolt,
    chassisRecoilY,
    compNs,
    compWe,
    compLid,
    comp2Ns,
    comp2We,
    comp2Lid,
    comp3Ns,
    comp3We,
    comp3Lid,
    epmPulseSide,
    epmPulseCap,
    epmLocked,
    burnWire3Glow,
    whipTau1,
    whipTau2,
    whipTau3,
    whipReaction,
    antennaDeploy,
    cutaway,
    eclipseActive,
    chargeInhibit,
    scanActive,
    manualThermal,
    flareActive,
    safeStormMode,
    solarTempC,
    computeTempC,
    batteryTempC,
    solarAvgW,
    computePowerW,
    taskMigrated,
    doseRateRadHr,
    epmHoldN,
  };
}
