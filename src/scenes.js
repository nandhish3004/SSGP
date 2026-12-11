import * as THREE from 'three';
import {
  createEarthTextures,
  createSolarTexture,
  createPcbTexture,
  createJetsonTexture,
  createGlowSprite,
} from './textures.js';

export function buildSpaceMissionScene(scene) {
  // Lighting: Realistic crisp orbital sunlight + subtle Earthshine bounce + warm pad ambient
  const sunLight = new THREE.DirectionalLight(0xfff8eb, 3.6);
  sunLight.position.set(45, 28, 36);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  scene.add(sunLight);

  const earthBounce = new THREE.DirectionalLight(0x38bdf8, 0.75);
  earthBounce.position.set(-18, -32, -10);
  scene.add(earthBounce);

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0b1626, 0.55);
  scene.add(hemiLight);

  const glowWhite = createGlowSprite('#ffffff', 'rgba(180,225,255,0.35)');
  const glowAmber = createGlowSprite('#fff7ed', 'rgba(251,146,60,0.62)');
  const glowCyan = createGlowSprite('#ecfeff', 'rgba(56,189,248,0.65)');

  // ---------------------------------------------------------------------------
  // 1. REALISTIC STARFIELD + SUN CORONA + EARTH WITH ATMOSPHERIC FRESNEL HALO
  // ---------------------------------------------------------------------------
  const starGeo = new THREE.BufferGeometry();
  const starCount = 4200;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color(0xcbd5ff),
    new THREE.Color(0xffffff),
    new THREE.Color(0xfff4d6),
    new THREE.Color(0xffd7b5),
  ];
  for (let i = 0; i < starCount; i++) {
    const r = 420 + Math.random() * 280;
    const u = Math.random() * 2 - 1;
    const phi = Math.random() * Math.PI * 2;
    const sq = Math.sqrt(1 - u * u);
    starPos[i * 3] = r * sq * Math.cos(phi);
    starPos[i * 3 + 1] = r * u;
    starPos[i * 3 + 2] = r * sq * Math.sin(phi);
    const c = palette[Math.floor(Math.random() * palette.length)];
    const bright = 0.5 + Math.random() * 0.5;
    starCol[i * 3] = c.r * bright;
    starCol[i * 3 + 1] = c.g * bright;
    starCol[i * 3 + 2] = c.b * bright;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ size: 1.35, vertexColors: true, transparent: true, opacity: 0.92 })
  );
  scene.add(starField);

  // Sun disc + corona sprite
  const sunGroup = new THREE.Group();
  sunGroup.position.set(180, 112, 140);
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(5.5, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xfffbe6 })
  );
  sunGroup.add(sunCore);
  const sunCorona = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowAmber, color: 0xffedd5, transparent: true, blending: THREE.AdditiveBlending })
  );
  sunCorona.scale.set(58, 58, 1);
  sunGroup.add(sunCorona);
  scene.add(sunGroup);

  // Earth (positioned below orbital track)
  const earthGroup = new THREE.Group();
  earthGroup.position.set(0, -145, -45);
  const { map: earthMap, specMap: earthSpec, cloudMap } = createEarthTextures();
  const earthRadius = 115;
  const earthMesh = new THREE.Mesh(
    new THREE.SphereGeometry(earthRadius, 64, 48),
    new THREE.MeshPhongMaterial({
      map: earthMap,
      specularMap: earthSpec,
      specular: new THREE.Color(0x5ea9e6),
      shininess: 22,
    })
  );
  // Rotate so India / Sriharikota faces toward orbital track
  earthMesh.rotation.y = -2.95;
  earthMesh.rotation.x = 0.22;
  earthGroup.add(earthMesh);

  const cloudMesh = new THREE.Mesh(
    new THREE.SphereGeometry(earthRadius * 1.008, 48, 36),
    new THREE.MeshLambertMaterial({
      map: cloudMap,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    })
  );
  earthGroup.add(cloudMesh);

  // Fresnel Atmospheric Rayleigh limb glow
  const atmosMesh = new THREE.Mesh(
    new THREE.SphereGeometry(earthRadius * 1.035, 48, 36),
    new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: { glowColor: { value: new THREE.Color(0x38bdf8) } },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float rim = pow(0.68 - dot(vNormal, vView), 3.2);
          gl_FragColor = vec4(glowColor, clamp(rim * 1.35, 0.0, 0.85));
        }
      `,
    })
  );
  earthGroup.add(atmosMesh);
  scene.add(earthGroup);

  // ---------------------------------------------------------------------------
  // 2. SDSC SHAR SRIHARIKOTA LAUNCH PAD (Chapter 1)
  // ---------------------------------------------------------------------------
  const padGroup = new THREE.Group();
  const coastMat = new THREE.MeshStandardMaterial({ color: 0x2c4a32, roughness: 0.92 });
  const padTerrain = new THREE.Mesh(new THREE.CylinderGeometry(36, 42, 1.6, 36), coastMat);
  padTerrain.position.y = -0.8;
  padGroup.add(padTerrain);

  // Concrete flame trench & launch pedestal
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.8, 8.5), concreteMat);
  pedestal.position.y = 0.9;
  padGroup.add(pedestal);

  // Umbilical Service Tower (red/white lattice style)
  const towerGroup = new THREE.Group();
  towerGroup.position.set(-5.2, 0, 0);
  const redSteel = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.5 });
  const whiteSteel = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.3, roughness: 0.5 });
  for (let seg = 0; seg < 6; seg++) {
    const m = seg % 2 === 0 ? redSteel : whiteSteel;
    const block = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0, 2.2), m);
    block.position.y = 1.5 + seg * 3.0;
    towerGroup.add(block);
  }
  // Lightning mast + swing arm
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 4.5, 8), whiteSteel);
  mast.position.y = 21.5;
  towerGroup.add(mast);
  const swingArm = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.32, 0.36), redSteel);
  swingArm.position.set(2.8, 12.2, 0);
  towerGroup.add(swingArm);
  padGroup.add(towerGroup);
  scene.add(padGroup);

  // ---------------------------------------------------------------------------
  // 3. ISRO PSLV-XL ROCKET + STRAP-ONS + FAIRING + POEM-4 PLATFORM
  // ---------------------------------------------------------------------------
  const rocketRoot = new THREE.Group();
  const rocketBody = new THREE.Group();
  rocketRoot.add(rocketBody);

  const whiteHull = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.12 });
  const orangeBand = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4, metalness: 0.15 });
  const darkCarbon = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.45 });
  const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.85 });

  // Stage 1 (S139 Core) + 6 Strap-on boosters
  const stage1Group = new THREE.Group();
  const s1Core = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 7.6, 28), whiteHull);
  s1Core.position.y = 5.6;
  stage1Group.add(s1Core);
  const s1Band = new THREE.Mesh(new THREE.CylinderGeometry(0.935, 0.935, 0.95, 28), orangeBand);
  s1Band.position.y = 8.4;
  stage1Group.add(s1Band);
  const s1Nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 1.1, 20), nozzleMat);
  s1Nozzle.position.y = 1.3;
  stage1Group.add(s1Nozzle);

  // 6 S12 XL Strap-ons
  const strapOns = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const sg = new THREE.Group();
    sg.userData.angle = ang;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 4.8, 16), whiteHull);
    body.position.y = 4.2;
    sg.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.75, 16), orangeBand);
    nose.position.y = 6.95;
    sg.add(nose);
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.55, 12), nozzleMat);
    noz.position.y = 1.55;
    sg.add(noz);
    sg.position.set(Math.cos(ang) * 1.24, 0, Math.sin(ang) * 1.24);
    stage1Group.add(sg);
    strapOns.push(sg);
  }
  rocketBody.add(stage1Group);

  // Upper Stage (PS2/PS3/PS4 POEM-4 Deck)
  const upperStageGroup = new THREE.Group();
  const ps2Cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 4.2, 28), darkCarbon);
  ps2Cyl.position.y = 11.5;
  upperStageGroup.add(ps2Cyl);
  const ps4Band = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.94, 1.1, 28), orangeBand);
  ps4Band.position.y = 13.8;
  upperStageGroup.add(ps4Band);

  // POEM-4 Avionics Deck & 2U CubeSat Dispenser Frame at y=14.4
  const poemDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.90, 0.90, 0.45, 24), nozzleMat);
  poemDeck.position.y = 14.55;
  upperStageGroup.add(poemDeck);

  const dispenserGroup = new THREE.Group();
  dispenserGroup.position.set(0, 15.15, 0);
  const dispFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 1.1, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.78, roughness: 0.28, wireframe: false })
  );
  // Make dispenser hollow-looking with open side or door
  const dispRails = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 1.12, 0.96),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25, wireframe: true })
  );
  dispenserGroup.add(dispRails);
  const dispDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.08, 0.92),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7, roughness: 0.3 })
  );
  dispDoor.position.set(0, 0.58, 0);
  dispenserGroup.add(dispDoor);
  upperStageGroup.add(dispenserGroup);

  // Payload Fairing Clamshell Halves (split open in Ch 2)
  const fairingLeft = new THREE.Group();
  const fairingRight = new THREE.Group();
  const halfCylGeo = new THREE.CylinderGeometry(1.06, 1.06, 2.9, 24, 1, false, 0, Math.PI);
  const halfConeGeo = new THREE.ConeGeometry(1.06, 1.85, 24, 1, false, 0, Math.PI);

  const flBody = new THREE.Mesh(halfCylGeo, whiteHull);
  flBody.position.y = 15.8;
  const flCone = new THREE.Mesh(halfConeGeo, whiteHull);
  flCone.position.y = 18.17;
  fairingLeft.add(flBody, flCone);

  const frBody = new THREE.Mesh(halfCylGeo, whiteHull);
  frBody.rotation.y = Math.PI;
  frBody.position.y = 15.8;
  const frCone = new THREE.Mesh(halfConeGeo, whiteHull);
  frCone.rotation.y = Math.PI;
  frCone.position.y = 18.17;
  fairingRight.add(frBody, frCone);
  upperStageGroup.add(fairingLeft, fairingRight);

  rocketBody.add(upperStageGroup);

  // Exhaust Plume & Particle System
  const plumeCore = new THREE.Mesh(
    new THREE.ConeGeometry(0.78, 5.4, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffedd5,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  plumeCore.rotation.x = Math.PI;
  plumeCore.position.y = -1.6;
  rocketBody.add(plumeCore);

  const plumeSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowAmber, color: 0xfb923c, transparent: true, blending: THREE.AdditiveBlending })
  );
  plumeSprite.scale.set(6.5, 9.5, 1);
  plumeSprite.position.y = -1.4;
  rocketBody.add(plumeSprite);

  // Pad smoke puffs
  const smokeSprites = [];
  for (let i = 0; i < 24; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowWhite, color: 0xe2e8f0, transparent: true, opacity: 0 })
    );
    sp.userData = { seed: i * 0.41 };
    padGroup.add(sp);
    smokeSprites.push(sp);
  }
  scene.add(rocketRoot);

  // ---------------------------------------------------------------------------
  // 4. TESSERACT-2U SPACECRAFT (REALISTIC ORIGAMI PETALS + INNER CORE + JETSON NANO)
  // ---------------------------------------------------------------------------
  const satRoot = new THREE.Group();
  scene.add(satRoot);

  const solarTex = createSolarTexture();
  const pcbTex = createPcbTexture('TESSERACT-2U OUTER BLADE');
  const corePcbTex = createPcbTexture('MASTER TMR + JETSON CARRIER');
  const jetsonTex = createJetsonTexture();

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.88, roughness: 0.24 });
  const alMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.26 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.92, roughness: 0.22 });
  const z93WhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.08, roughness: 0.65 });
  const tantalumMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.82, roughness: 0.3 });
  const hdpeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.05, roughness: 0.5 });
  const kaptonMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.72, roughness: 0.28, side: THREE.DoubleSide });
  const peekMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.5, metalness: 0.1 });

  // Outer Cube Half-Size S = 1.25 units (represents 10 cm x 10 cm x 10 cm unfolded cube; scale: 1 unit = 4 cm)
  const S = 1.25;
  const petalSize = S * 2; // 2.50
  const petalThick = 0.075;

  // Inner Master Core (Suspended inside the Outer Cube on PEEK standoffs / truss)
  const innerCore = new THREE.Group();
  satRoot.add(innerCore);

  // Main Inner Carrier High-Tg PCB
  const coreCarrierMat = new THREE.MeshStandardMaterial({ map: corePcbTex, roughness: 0.45, metalness: 0.15 });
  const coreBoard = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.07, 1.48), coreCarrierMat);
  innerCore.add(coreBoard);

  // 4x PEEK Thermal Decoupling Standoffs connecting Core to Outer Chassis
  for (const [sx, sz] of [[-0.64, -0.64], [0.64, -0.64], [-0.64, 0.64], [0.64, 0.64]]) {
    const standoff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.48, 12), peekMat);
    standoff.position.set(sx, -0.25, sz);
    innerCore.add(standoff);
  }

  // NVIDIA Jetson Nano / Orin Nano SOM mounted directly on top of Inner Carrier PCB!
  const jetsonGroup = new THREE.Group();
  jetsonGroup.position.set(-0.08, 0.12, 0.05);
  const jetsonBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.11, 0.64),
    new THREE.MeshStandardMaterial({ map: jetsonTex, metalness: 0.45, roughness: 0.35 })
  );
  jetsonGroup.add(jetsonBody);

  // Al 6061-T6 Cold-Plate Spreader + 60g Paraffin PCM Thermal Buffer Cell
  const coldPlateMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
  const coldPlate = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.52), coldPlateMat);
  coldPlate.position.y = 0.08;
  jetsonGroup.add(coldPlate);

  const pcmChamber = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.06, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.35, roughness: 0.3 })
  );
  pcmChamber.position.set(0.2, 0.13, 0);
  jetsonGroup.add(pcmChamber);

  // 4x M2.5 Standoffs + Blue Epoxy Corner Staking around Jetson SOM
  for (const [jx, jz] of [[-0.43, -0.28], [0.43, -0.28], [-0.43, 0.28], [0.43, 0.28]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 10), alMat);
    post.position.set(jx, -0.02, jz);
    jetsonGroup.add(post);
  }

  // Flexible Braided Copper Thermal Strap curving from Jetson Cold-Plate out to Z93 White Radiator!
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.25, 0.13, 0.0),
    new THREE.Vector3(0.55, 0.22, -0.22),
    new THREE.Vector3(0.75, 0.05, -0.55),
    new THREE.Vector3(0.62, -0.45, -0.82),
    new THREE.Vector3(0.25, -0.95, -0.88),
  ]);
  const thermalStrap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 24, 0.048, 8, false), copperMat);
  innerCore.add(thermalStrap);

  // Heat-flow pulse beads along thermal strap
  const heatBeads = [];
  for (let i = 0; i < 6; i++) {
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.9 })
    );
    bead.userData = { curve: strapCurve, offset: i / 6 };
    innerCore.add(bead);
    heatBeads.push(bead);
  }
  innerCore.add(jetsonGroup);

  // Graded-Z Radiation Spot Shielding Plate (Al + Tantalum + HDPE cutaway floating just above Jetson)
  const gradedZGroup = new THREE.Group();
  gradedZGroup.position.set(-0.08, 0.42, 0.05);
  const gzAl = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.03, 0.74), alMat);
  gzAl.position.y = 0.06;
  const gzTa = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.022, 0.70), tantalumMat);
  gzTa.position.y = 0.03;
  const gzHdpe = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.025, 0.66), hdpeMat);
  gzHdpe.position.y = 0.0;
  gradedZGroup.add(gzAl, gzTa, gzHdpe);
  innerCore.add(gradedZGroup);

  // Master TMR Voter (3x STM32H7 chips + LEDs) + FRAM FM25V10 + <8.5us SEL Switch
  const tmrChips = [];
  for (let i = 0; i < 3; i++) {
    const chip = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.045, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.3 })
    );
    chip.position.set(-0.48 + i * 0.24, 0.06, -0.52);
    innerCore.add(chip);
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x22c55e })
    );
    led.position.set(-0.48 + i * 0.24, 0.09, -0.40);
    innerCore.add(led);
    tmrChips.push(led);
  }
  // SEL Switch + FRAM
  const selChip = new THREE.Mesh(
    new THREE.BoxGeometry(0.20, 0.045, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, emissive: 0x9a3412, emissiveIntensity: 0.3 })
  );
  selChip.position.set(0.45, 0.06, -0.50);
  innerCore.add(selChip);

  // Cylindrical 14500 LiFePO4 Power Blade (below carrier PCB, wrapped in Kapton heater + MLI)
  const powerBlade = new THREE.Group();
  powerBlade.position.set(0, -0.34, 0);
  const pBladeBoard = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 1.36), coreCarrierMat);
  powerBlade.add(pBladeBoard);
  for (let b = 0; b < 3; b++) {
    const cell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.96, 18),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.55, roughness: 0.3 })
    );
    cell.rotation.z = Math.PI / 2;
    cell.position.set(0, -0.15, -0.34 + b * 0.34);
    powerBlade.add(cell);
    // Kapton survival heater band
    const hBand = new THREE.Mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.32, 18), kaptonMat);
    hBand.rotation.z = Math.PI / 2;
    hBand.position.copy(cell.position);
    powerBlade.add(hBand);
  }
  innerCore.add(powerBlade);

  // Corner Guide Rods + Nichrome Burn-Wire Clamp (visible when stowed, releases at 33.8s)
  const launchClampGroup = new THREE.Group();
  satRoot.add(launchClampGroup);
  for (const [rx, rz] of [[-1.12, -1.12], [1.12, -1.12], [-1.12, 1.12], [1.12, 1.12]]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.8, 10), alMat);
    rod.position.set(rx, 0, rz);
    launchClampGroup.add(rod);
  }
  const burnWireMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, emissive: 0xf97316, emissiveIntensity: 0 });
  const burnWire = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.024, 8, 4), burnWireMat);
  burnWire.rotation.x = Math.PI / 2;
  burnWire.rotation.z = Math.PI / 4;
  burnWire.position.y = 0.85;
  launchClampGroup.add(burnWire);

  // ---------------------------------------------------------------------------
  // 6 OUTER HIGH-TG FR4 ORIGAMI SOLAR PETALS (Fold around Inner Core!)
  // ---------------------------------------------------------------------------
  const petalsGroup = new THREE.Group();
  satRoot.add(petalsGroup);

  const solarMatList = [];
  const pcbMatList = [];
  const epmGlowMats = [];

  function makeBladeMesh(isRadiatorBase = false) {
    const g = new THREE.Group();
    const sMat = isRadiatorBase
      ? z93WhiteMat.clone()
      : new THREE.MeshStandardMaterial({ map: solarTex, metalness: 0.25, roughness: 0.22 });
    const pMat = new THREE.MeshStandardMaterial({ map: pcbTex, metalness: 0.18, roughness: 0.45 });
    const edgeMat = goldMat.clone();
    solarMatList.push(sMat);
    pcbMatList.push(pMat);

    // BoxGeometry materials: [+x, -x, +y (outer), -y (inner), +z, -z]
    const blade = new THREE.Mesh(new THREE.BoxGeometry(petalSize, petalThick, petalSize), [
      edgeMat, edgeMat, sMat, pMat, edgeMat, edgeMat,
    ]);
    g.add(blade);

    // 45-deg Gold Beveled Chamfer Rail + Pole-Keyed EPM Blocks + 4 Gold Pogo Pins
    for (const sideX of [-1, 1]) {
      const epm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.24), copperMat);
      epm.position.set(sideX * (S - 0.14), -0.02, 0);
      g.add(epm);
      const epmGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.11, 0.28),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 })
      );
      epmGlow.position.copy(epm.position);
      g.add(epmGlow);
      epmGlowMats.push(epmGlow.material);
    }
    // 4 staggered gold pogo pins along mating edge
    for (let k = -1.5; k <= 1.5; k += 1) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), goldMat);
      pin.rotation.z = Math.PI / 2;
      pin.position.set(S + 0.02, -0.02, k * 0.22);
      g.add(pin);
    }
    // Inner aluminized MLI foil patch (thermally isolates core from outer solar panel)
    if (!isRadiatorBase) {
      const mli = new THREE.Mesh(
        new THREE.PlaneGeometry(petalSize * 0.72, petalSize * 0.72),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.25, side: THREE.DoubleSide })
      );
      mli.rotation.x = Math.PI / 2;
      mli.position.y = -petalThick * 0.55;
      g.add(mli);
    }
    return g;
  }

  // Bottom Base Petal = White Z93 Nadir Radiator Panel (y = -S)
  const basePetal = makeBladeMesh(true);
  basePetal.position.set(0, -S, 0);
  // Note: makeBladeMesh puts outer face on +y, so flip basePetal so White Z93 faces outward (-y)
  basePetal.rotation.x = Math.PI;
  petalsGroup.add(basePetal);

  // 4 Side Petals hinged to the 4 edges of the Base Petal!
  // Plus Top Petal hinged to the North (+Z) Side Petal!
  const sidePivots = [];
  const sideConfigs = [
    { pos: [0, -S, S],   rotY: 0,           axis: 'x', dir: -1 }, // Front (+Z) — opens in Cutaway!
    { pos: [0, -S, -S],  rotY: Math.PI,     axis: 'x', dir: -1 }, // Back (-Z)
    { pos: [S, -S, 0],   rotY: Math.PI / 2, axis: 'x', dir: -1 }, // Right (+X)
    { pos: [-S, -S, 0],  rotY: -Math.PI / 2,axis: 'x', dir: -1 }, // Left (-X)
  ];

  let backSidePivot = null;
  sideConfigs.forEach((cfg, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(...cfg.pos);
    pivot.rotation.y = cfg.rotY;
    // Kapton origami hinge strip
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(petalSize * 0.88, 0.03, 0.10), kaptonMat);
    pivot.add(hinge);

    const mesh = makeBladeMesh(false);
    // When angle=0 (flat), petal extends along +Z from the hinge; folding +90 deg tilts it up to +Y!
    // Outer solar surface faces -Y when flat so flipping -90 deg around X makes solar face +Z outward!
    mesh.position.set(0, 0, S);
    mesh.rotation.x = Math.PI; // so solar faces outward when folded up
    pivot.add(mesh);

    petalsGroup.add(pivot);
    sidePivots.push(pivot);
    if (idx === 1) backSidePivot = pivot;
  });

  // Top Petal hinged to the far edge of Back (-Z) Side Petal
  const topPivot = new THREE.Group();
  topPivot.position.set(0, 0, petalSize);
  backSidePivot.add(topPivot);
  const topHinge = new THREE.Mesh(new THREE.BoxGeometry(petalSize * 0.88, 0.03, 0.10), kaptonMat);
  topPivot.add(topHinge);
  const topMesh = makeBladeMesh(false);
  topMesh.position.set(0, 0, S);
  topMesh.rotation.x = Math.PI;
  topPivot.add(topMesh);

  // Deployable Nitinol UHF/LoRa Tape-Measure Antenna on Top Petal
  const antennaRod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 1.8, 8), alMat);
  antennaRod.position.set(0.6, 0.9, 0.6);
  topMesh.add(antennaRod);

  // ---------------------------------------------------------------------------
  // 5. SOLAR FLARE CME PARTICLE STREAM (Chapter 6 + Manual Test)
  // ---------------------------------------------------------------------------
  const flareGroup = new THREE.Group();
  scene.add(flareGroup);
  const flareCount = 420;
  const flareGeo = new THREE.BufferGeometry();
  const flarePos = new Float32Array(flareCount * 3);
  for (let i = 0; i < flareCount; i++) {
    flarePos[i * 3] = (Math.random() - 0.5) * 18;
    flarePos[i * 3 + 1] = (Math.random() - 0.5) * 12;
    flarePos[i * 3 + 2] = (Math.random() - 0.5) * 18;
  }
  flareGeo.setAttribute('position', new THREE.BufferAttribute(flarePos, 3));
  const flareParticles = new THREE.Points(
    flareGeo,
    new THREE.PointsMaterial({
      color: 0xf97316,
      size: 0.22,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    })
  );
  flareGroup.add(flareParticles);

  // Shield Aura Dome (glows cyan when Graded-Z shield + SEL protection activates)
  const shieldAura = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 24, 24),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      wireframe: true,
      blending: THREE.AdditiveBlending,
    })
  );
  satRoot.add(shieldAura);

  // ---------------------------------------------------------------------------
  // 6. HOTSPOTS WORLD ANCHORS (For 3D Projected Callout Pins)
  // ---------------------------------------------------------------------------
  const anchors = {
    pslv: new THREE.Object3D(),
    dispenser: new THREE.Object3D(),
    origami: new THREE.Object3D(),
    jetson: new THREE.Object3D(),
    strap: new THREE.Object3D(),
    radiator: new THREE.Object3D(),
    gradedZ: new THREE.Object3D(),
    epm: new THREE.Object3D(),
  };
  anchors.pslv.position.set(0, 10, 0);
  rocketBody.add(anchors.pslv);
  anchors.dispenser.position.set(0, 15.2, 0);
  upperStageGroup.add(anchors.dispenser);
  anchors.origami.position.set(1.4, 0.6, 1.4);
  satRoot.add(anchors.origami);
  anchors.jetson.position.set(-0.08, 0.25, 0.05);
  innerCore.add(anchors.jetson);
  anchors.strap.position.set(0.65, -0.35, -0.6);
  innerCore.add(anchors.strap);
  anchors.radiator.position.set(0, -1.35, 0);
  satRoot.add(anchors.radiator);
  anchors.gradedZ.position.set(-0.08, 0.55, 0.05);
  innerCore.add(anchors.gradedZ);
  anchors.epm.position.set(1.25, 1.15, 0);
  satRoot.add(anchors.epm);

  // ---------------------------------------------------------------------------
  // 7. SCENE UPDATE FUNCTION DRIVEN BY PHYSICS STATE
  // ---------------------------------------------------------------------------
  function update(st, elapsedSec, camera, controls, exploreMode) {
    // Rotate Earth & clouds subtly
    earthMesh.rotation.y = -2.95 + st.time * 0.004;
    cloudMesh.rotation.y = -2.92 + st.time * 0.0055;

    // Sky background transitions from Sriharikota coastal blue -> mesosphere -> crisp black LEO space
    const skySpaceMix = THREE.MathUtils.clamp((st.altKm - 10) / 85, 0, 1);
    const bgCol = new THREE.Color(0x3877b0).lerp(new THREE.Color(0x020611), skySpaceMix);
    scene.background = bgCol;
    starField.visible = skySpaceMix > 0.15;

    // Pad visibility & rocket ascent transform
    const inLaunchPhase = st.time < 22.0;
    padGroup.visible = st.time < 12.0;
    rocketRoot.visible = st.time < 34.0;

    if (st.time < 12.0) {
      // Launch ascent from pad
      const yLift = st.liftoff * 28.0 * Math.pow(st.time / 12.0, 1.85);
      const xDrift = 8.0 * Math.pow(Math.max(0, st.time - 2.0) / 10.0, 2.0);
      rocketRoot.position.set(xDrift, yLift, 0);
      rocketRoot.rotation.set(0, 0, -THREE.MathUtils.degToRad(90 - st.pitchDeg));
      padGroup.position.set(0, -yLift * 0.15, 0);

      // Smoke puffs on pad during ignition
      smokeSprites.forEach((sp, i) => {
        const active = st.time > 0.2 && st.time < 6.5;
        sp.visible = active;
        if (active) {
          const p = ((elapsedSec * 0.9 + sp.userData.seed) % 1);
          const ang = i * 1.3;
          sp.position.set(Math.cos(ang) * (1.5 + p * 8.5), 0.5 + p * 2.2, Math.sin(ang) * (1.5 + p * 8.5));
          sp.scale.setScalar(2.5 + p * 6.0);
          sp.material.opacity = (1 - p) * 0.55 * (1 - st.time / 6.5);
        }
      });
    } else if (st.time < 34.0) {
      // Orbital view: Rocket upper stage flies horizontally in 550 km LEO
      rocketRoot.position.set(-2.5, 0, 0);
      rocketRoot.rotation.set(0, 0, -Math.PI / 2);
    }

    // Strap-on separation (t=8.2..11.2s)
    strapOns.forEach((sg) => {
      const a = sg.userData.angle;
      const sep = st.strapOnSep;
      sg.position.set(Math.cos(a) * (1.24 + sep * 4.5), -sep * 6.5, Math.sin(a) * (1.24 + sep * 4.5));
      sg.rotation.z = sep * 0.8 * Math.cos(a);
      sg.visible = st.time < 12.5;
    });

    // Stage 1 separation
    stage1Group.position.y = -st.stage1Sep * 14.0;
    stage1Group.visible = st.time < 15.0;

    // Fairing clamshell separation
    fairingLeft.position.set(-st.fairingSep * 5.2, st.fairingSep * 2.2, 0);
    fairingLeft.rotation.z = st.fairingSep * 0.65;
    fairingRight.position.set(st.fairingSep * 5.2, st.fairingSep * 2.2, 0);
    fairingRight.rotation.z = -st.fairingSep * 0.65;
    fairingLeft.visible = st.time < 19.0;
    fairingRight.visible = st.time < 19.0;

    // Engine plume active during ascent burns
    const burning = st.time > 0.3 && st.time < 21.5;
    plumeCore.visible = burning;
    plumeSprite.visible = burning;
    if (burning) {
      const flicker = 0.88 + Math.sin(elapsedSec * 42) * 0.14;
      plumeCore.scale.set(flicker, 0.9 + Math.cos(elapsedSec * 36) * 0.18, flicker);
      plumeSprite.scale.set(6.2 * flicker, 9.2 * flicker, 1);
    }

    // POEM Dispenser Door & TESSERACT-2U Ejection
    dispDoor.rotation.x = st.poenDoorOpen * -1.85;
    dispDoor.position.set(0, 0.58 + st.poenDoorOpen * 0.35, -st.poenDoorOpen * 0.45);

    if (st.time < 24.2) {
      // Stowed inside PSLV POEM dispenser!
      satRoot.visible = st.time > 14.5;
      satRoot.position.set(-2.5 + 15.15 * 0.0, 0, 0);
      // Match rocket world pos for dispenser
      const wp = new THREE.Vector3();
      anchors.dispenser.getWorldPosition(wp);
      satRoot.position.copy(wp);
      satRoot.quaternion.copy(rocketRoot.quaternion);
      satRoot.scale.setScalar(0.32);
    } else {
      // Ejected cleanly into free space!
      satRoot.visible = true;
      satRoot.scale.setScalar(THREE.MathUtils.lerp(0.32, 1.0, THREE.MathUtils.clamp((st.time - 24.2) / 3.2, 0, 1)));
      const ejectX = THREE.MathUtils.lerp(-2.5 + 15.15, 0.0, THREE.MathUtils.clamp((st.time - 24.2) / 4.2, 0, 1));
      satRoot.position.set(st.time < 28.5 ? ejectX * (1 - st.ejectProgress) : 0, 0, 0);

      // Tip-off tumble damped out by B-dot magnetorquers!
      const tumble = st.tumbleAmp;
      satRoot.rotation.set(
        Math.sin(elapsedSec * 2.1) * 0.45 * tumble + 0.18,
        elapsedSec * 0.16 * (1 - st.cutaway * 0.85),
        Math.cos(elapsedSec * 1.7) * 0.35 * tumble
      );
    }

    // Launch Clamp & Nichrome Burn-Wire Release
    launchClampGroup.visible = !st.clampReleased;
    burnWireMat.emissiveIntensity = st.burnWireGlow * 3.5;

    // Origami Folding Kinematics!
    // When stowed (st.clampReleased === false): blades are stacked compactly around core
    // When released: side petals fold 0 -> 90 deg; front petal opens further in Cutaway mode!
    const frontCutOpen = st.cutaway * -1.35; // swings front solar petal open downward/outward to reveal Jetson!
    sidePivots[0].rotation.x = -(st.sideFoldAngle + frontCutOpen); // Front (+Z)
    sidePivots[1].rotation.x = -st.sideFoldAngle;                  // Back (-Z)
    sidePivots[2].rotation.x = -st.sideFoldAngle;                  // Right (+X)
    sidePivots[3].rotation.x = -st.sideFoldAngle;                  // Left (-X)
    topPivot.rotation.x = -st.topFoldAngle;

    // Also shift stowed/unfolded positions subtly so pre-release looks like compact 2U blade stack
    const stowFactor = st.clampReleased ? 0 : 1;
    petalsGroup.scale.set(1 - stowFactor * 0.12, 1, 1 - stowFactor * 0.12);

    // EPM pulse glow when edges capture!
    const pulse = Math.max(st.epmPulseSide, st.epmPulseCap);
    epmGlowMats.forEach((m) => {
      m.opacity = pulse * 0.85;
    });

    // Cutaway / X-Ray & Thermal Heatmap visual modes
    const heatAlpha = st.manualThermal ? 1.0 : 0.0;
    solarMatList.forEach((m, idx) => {
      if (st.manualThermal) {
        // Outer solar petals glow warm orange (+72.8 C), base radiator glows cool cyan (+23.7 C)
        m.emissive.setHex(idx === 0 ? 0x0ea5e9 : 0xea580c);
        m.emissiveIntensity = idx === 0 ? 0.55 : 0.72;
      } else {
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      }
      m.transparent = st.cutaway > 0.5 && idx !== 0;
      m.opacity = st.cutaway > 0.5 && idx !== 0 ? 0.24 : 1.0;
    });
    pcbMatList.forEach((m) => {
      m.transparent = st.cutaway > 0.5;
      m.opacity = st.cutaway > 0.5 ? 0.24 : 1.0;
    });
    // Lift Graded-Z shield slightly in Cutaway so Jetson Nano & thermal strap are 100% visible
    gradedZGroup.position.y = 0.42 + st.cutaway * 0.55;

    // Animated Heat-Flow Beads along Copper Thermal Strap (faster when Jetson runs!)
    const heatSpeed = st.jetsonPowerW > 0.5 ? 0.55 : 0.15;
    heatBeads.forEach((b) => {
      b.visible = st.jetsonPowerW > 0.2 || st.manualThermal;
      const u = (elapsedSec * heatSpeed + b.userData.offset) % 1;
      b.position.copy(b.userData.curve.getPointAt(u));
      b.material.color.setHex(u < 0.5 ? 0xf97316 : 0x38bdf8);
    });

    // TMR LEDs blink green normally, amber during flare Safe Storm Mode
    tmrChips.forEach((led, idx) => {
      const blink = 0.5 + 0.5 * Math.sin(elapsedSec * 6 + idx * 1.4);
      led.material.color.setHex(st.safeStormMode ? 0xf59e0b : 0x22c55e);
      led.scale.setScalar(0.8 + blink * 0.4);
    });

    // Deployable Nitinol Antenna
    antennaRod.scale.y = Math.max(0.05, st.antennaDeploy);
    antennaRod.visible = st.antennaDeploy > 0.05;

    // Solar Flare Particle Storm & Graded-Z Shield Aura
    flareParticles.material.opacity = st.flareActive * 0.88;
    shieldAura.material.opacity = st.flareActive * (0.28 + 0.14 * Math.sin(elapsedSec * 9));
    if (st.flareActive > 0.05) {
      const arr = flareGeo.attributes.position.array;
      for (let i = 0; i < flareCount; i++) {
        arr[i * 3] -= 0.34;
        arr[i * 3 + 1] -= 0.18;
        if (arr[i * 3] < -9) arr[i * 3] = 9;
        if (arr[i * 3 + 1] < -6) arr[i * 3 + 1] = 6;
      }
      flareGeo.attributes.position.needsUpdate = true;
    }

    // Cinematic Camera Choreography (unless user is in free Explore 3D mode)
    if (!exploreMode) {
      const desiredPos = new THREE.Vector3();
      const desiredTarget = new THREE.Vector3();

      if (st.time < 12.0) {
        const rp = rocketRoot.position;
        desiredPos.set(rp.x + 14.5, rp.y + 8.5, 19.0);
        desiredTarget.set(rp.x, rp.y + 7.5, 0);
      } else if (st.time < 22.0) {
        desiredPos.set(9.5, 13.5, 11.5);
        desiredTarget.set(11.5, 0, 0);
      } else if (st.time < 32.0) {
        desiredPos.set(satRoot.position.x + 4.8, 2.4, 5.2);
        desiredTarget.copy(satRoot.position);
      } else if (st.time < 48.0) {
        const sweep = (st.time - 32.0) * 0.14;
        desiredPos.set(Math.sin(sweep) * 5.2 + 3.2, 2.8, Math.cos(sweep) * 5.2 + 1.5);
        desiredTarget.set(0, 0, 0);
      } else if (st.time < 60.0) {
        // Close-up on Jetson Nano, Copper Thermal Strap & Graded-Z Shield!
        desiredPos.set(2.35, 1.85, 2.85);
        desiredTarget.set(0, -0.08, 0);
      } else {
        // Wide orbital shot for Solar Flare & Storm Survival
        desiredPos.set(4.5, 2.5, 5.4);
        desiredTarget.set(0, 0, 0);
      }

      camera.position.lerp(desiredPos, 0.06);
      controls.target.lerp(desiredTarget, 0.08);
    }
  }

  return { update, anchors, satRoot };
}
