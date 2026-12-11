import * as THREE from 'three';
import {
  createEarthTextures,
  createSolarTexture,
  createPcbTexture,
  createJetsonTexture,
  createRadiatorTexture,
  createGlowSprite,
} from './textures.js';

export function buildSpaceMissionScene(scene) {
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

  const sunGroup = new THREE.Group();
  sunGroup.position.set(180, 112, 140);
  sunGroup.add(new THREE.Mesh(new THREE.SphereGeometry(5.5, 24, 24), new THREE.MeshBasicMaterial({ color: 0xfffbe6 })));
  const sunCorona = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowAmber, color: 0xffedd5, transparent: true, blending: THREE.AdditiveBlending })
  );
  sunCorona.scale.set(58, 58, 1);
  sunGroup.add(sunCorona);
  scene.add(sunGroup);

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
  earthMesh.rotation.y = -2.95;
  earthMesh.rotation.x = 0.22;
  earthGroup.add(earthMesh);

  const cloudMesh = new THREE.Mesh(
    new THREE.SphereGeometry(earthRadius * 1.008, 48, 36),
    new THREE.MeshLambertMaterial({ map: cloudMap, transparent: true, opacity: 0.52, depthWrite: false })
  );
  earthGroup.add(cloudMesh);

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
  const padTerrain = new THREE.Mesh(
    new THREE.CylinderGeometry(36, 42, 1.6, 36),
    new THREE.MeshStandardMaterial({ color: 0x2c4a32, roughness: 0.92 })
  );
  padTerrain.position.y = -0.8;
  padGroup.add(padTerrain);

  const pedestal = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 1.8, 8.5),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })
  );
  pedestal.position.y = 0.9;
  padGroup.add(pedestal);

  const towerGroup = new THREE.Group();
  towerGroup.position.set(-5.2, 0, 0);
  const redSteel = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.5 });
  const whiteSteel = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.3, roughness: 0.5 });
  for (let seg = 0; seg < 6; seg++) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0, 2.2), seg % 2 === 0 ? redSteel : whiteSteel);
    block.position.y = 1.5 + seg * 3.0;
    towerGroup.add(block);
  }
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

  const stage1Group = new THREE.Group();
  const s1Core = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 7.6, 28), whiteHull);
  s1Core.position.y = 5.6;
  const s1Band = new THREE.Mesh(new THREE.CylinderGeometry(0.935, 0.935, 0.95, 28), orangeBand);
  s1Band.position.y = 8.4;
  const s1Nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 1.1, 20), nozzleMat);
  s1Nozzle.position.y = 1.3;
  stage1Group.add(s1Core, s1Band, s1Nozzle);

  const strapOns = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const sg = new THREE.Group();
    sg.userData.angle = ang;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 4.8, 16), whiteHull);
    body.position.y = 4.2;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.75, 16), orangeBand);
    nose.position.y = 6.95;
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.55, 12), nozzleMat);
    noz.position.y = 1.55;
    sg.add(body, nose, noz);
    sg.position.set(Math.cos(ang) * 1.24, 0, Math.sin(ang) * 1.24);
    stage1Group.add(sg);
    strapOns.push(sg);
  }
  rocketBody.add(stage1Group);

  const upperStageGroup = new THREE.Group();
  const ps2Cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 4.2, 28), darkCarbon);
  ps2Cyl.position.y = 11.5;
  const ps4Band = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.94, 1.1, 28), orangeBand);
  ps4Band.position.y = 13.8;
  const poemDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.90, 0.90, 0.45, 24), nozzleMat);
  poemDeck.position.y = 14.55;
  upperStageGroup.add(ps2Cyl, ps4Band, poemDeck);

  // 2U CubeSat Dispenser on POEM-4 Deck (100 x 100 x 227 mm proportions)
  const dispenserGroup = new THREE.Group();
  dispenserGroup.position.set(0, 15.35, 0);
  const dispRails = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 1.65, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25, wireframe: true })
  );
  dispenserGroup.add(dispRails);
  const dispDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.90, 0.08, 0.90),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7, roughness: 0.3 })
  );
  dispDoor.position.set(0, 0.85, 0);
  dispenserGroup.add(dispDoor);
  upperStageGroup.add(dispenserGroup);

  const fairingLeft = new THREE.Group();
  const fairingRight = new THREE.Group();
  const halfCylGeo = new THREE.CylinderGeometry(1.06, 1.06, 3.2, 24, 1, false, 0, Math.PI);
  const halfConeGeo = new THREE.ConeGeometry(1.06, 1.85, 24, 1, false, 0, Math.PI);

  const flBody = new THREE.Mesh(halfCylGeo, whiteHull);
  flBody.position.y = 15.95;
  const flCone = new THREE.Mesh(halfConeGeo, whiteHull);
  flCone.position.y = 18.47;
  fairingLeft.add(flBody, flCone);

  const frBody = new THREE.Mesh(halfCylGeo, whiteHull);
  frBody.rotation.y = Math.PI;
  frBody.position.y = 15.95;
  const frCone = new THREE.Mesh(halfConeGeo, whiteHull);
  frCone.rotation.y = Math.PI;
  frCone.position.y = 18.47;
  fairingRight.add(frBody, frCone);
  upperStageGroup.add(fairingLeft, fairingRight);
  rocketBody.add(upperStageGroup);

  const plumeCore = new THREE.Mesh(
    new THREE.ConeGeometry(0.78, 5.4, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffedd5, transparent: true, opacity: 0.88,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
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

  const smokeSprites = [];
  for (let i = 0; i < 24; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowWhite, color: 0xe2e8f0, transparent: true, opacity: 0 }));
    sp.userData = { seed: i * 0.41 };
    padGroup.add(sp);
    smokeSprites.push(sp);
  }
  scene.add(rocketRoot);

  // ---------------------------------------------------------------------------
  // 4. TESSERACT-2U SPACECRAFT — EXACT 2U VERTICAL BLADE STACK -> CUBE-NET -> 3D TESSERACT
  // ---------------------------------------------------------------------------
  const satRoot = new THREE.Group();
  scene.add(satRoot);

  const solarTex = createSolarTexture();
  const radiatorTex = createRadiatorTexture();
  const pcbTex = createPcbTexture('TESSERACT-2U SOLAR PCB');
  const corePcbTex = createPcbTexture('MASTER TMR + FRAM + SEL');
  const jetsonTex = createJetsonTexture();

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.88, roughness: 0.24 });
  const alMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.26 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.92, roughness: 0.22 });
  const z93WhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.08, roughness: 0.65 });
  const tantalumMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.82, roughness: 0.3 });
  const hdpeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.05, roughness: 0.5 });
  const kaptonMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.72, roughness: 0.28, side: THREE.DoubleSide });
  const peekMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.5, metalness: 0.1 });

  // Outer Cube Half-Size S = 1.25 (2.50 x 2.50 x 2.50 = 10x10x10 cm unfolded)
  const S = 1.25;
  const petalSize = S * 2; // 2.50
  const petalThick = 0.08;

  // --- A. 2U VERTICAL RAIL DISPENSER & BURN-WIRE LOCK (Matches Diagram 1: "1. STOWED 2U STACK") ---
  const launchClampGroup = new THREE.Group();
  satRoot.add(launchClampGroup);

  // Base support plate + 4 vertical Al 6061-T6 2U corner rails (tall enough for stacked 10x10 cm blades)
  const railBase = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.14, 2.75), alMat);
  railBase.position.y = -1.42;
  launchClampGroup.add(railBase);
  for (const [rx, rz] of [[-1.32, -1.32], [1.32, -1.32], [-1.32, 1.32], [1.32, 1.32]]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.90, 0.11), alMat);
    rail.position.set(rx, -0.02, rz);
    launchClampGroup.add(rail);
  }
  // Red dashed-style Nichrome Burn-Wire Lock across top of stack!
  const burnWireMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xf97316, emissiveIntensity: 0.2 });
  const burnWireBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.8, 12), burnWireMat);
  burnWireBar.rotation.z = Math.PI / 2;
  burnWireBar.position.set(0, 1.36, 0);
  launchClampGroup.add(burnWireBar);
  const burnNode = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), burnWireMat);
  burnNode.position.set(0, 1.36, 0);
  launchClampGroup.add(burnNode);

  // --- B. INNER MASTER CORE + CYLINDRICAL 14500 POWER BLADE (2 Green Vertical Blades in Center of Stack!) ---
  // In Stowed 2U Stack: two vertical green blades stand side-by-side at X = -0.14 and X = +0.14!
  // When Unfolded (fanOut -> 1): they open into the suspended Inner Cube (Master Core + Power Blade)!
  const innerCore = new THREE.Group();
  satRoot.add(innerCore);

  // Inner Blade 1: Master TMR Voter (3x STM32H7) + FRAM + 8.5us SEL Switch + Camera (ZERO WIRES)
  const masterBladeGroup = new THREE.Group();
  innerCore.add(masterBladeGroup);
  const coreCarrierMat = new THREE.MeshStandardMaterial({ map: corePcbTex, roughness: 0.45, metalness: 0.15 });
  const coreBoard = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.075, 1.48), coreCarrierMat);
  masterBladeGroup.add(coreBoard);

  // Master TMR Voter (3x STM32H7 + LEDs) + <8.5us SEL Switch + FRAM FM25V10
  const tmrChips = [];
  for (let i = 0; i < 3; i++) {
    const chip = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.055, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.3 })
    );
    chip.position.set(-0.42 + i * 0.34, 0.065, -0.32);
    masterBladeGroup.add(chip);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    led.position.set(-0.42 + i * 0.34, 0.10, -0.16);
    masterBladeGroup.add(led);
    tmrChips.push(led);
  }
  const framChip = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.05, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.35, metalness: 0.4 })
  );
  framChip.position.set(-0.32, 0.065, 0.34);
  masterBladeGroup.add(framChip);
  const selChip = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.05, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, emissive: 0x9a3412, emissiveIntensity: 0.35 })
  );
  selChip.position.set(0.32, 0.065, 0.34);
  masterBladeGroup.add(selChip);

  // Inner Blade 2: Dedicated Cylindrical 14500 LiFePO4 Power Blade + PEEK Standoffs
  const powerBlade = new THREE.Group();
  innerCore.add(powerBlade);
  const pBladeBoard = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.055, 1.36), coreCarrierMat);
  powerBlade.add(pBladeBoard);
  for (let b = 0; b < 3; b++) {
    const cell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.96, 18),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.55, roughness: 0.3 })
    );
    cell.rotation.z = Math.PI / 2;
    cell.position.set(0, -0.15, -0.34 + b * 0.34);
    powerBlade.add(cell);
    const hBand = new THREE.Mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.32, 18), kaptonMat);
    hBand.rotation.z = Math.PI / 2;
    hBand.position.copy(cell.position);
    powerBlade.add(hBand);
  }
  for (const [sx, sz] of [[-0.58, -0.58], [0.58, -0.58], [-0.58, 0.58], [0.58, 0.58]]) {
    const standoff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.44, 10), peekMat);
    standoff.position.set(sx, 0.22, sz);
    powerBlade.add(standoff);
  }

  // --- C. 6 OUTER HIGH-TG FR4 SOLAR BLADES (Exact 2U Vertical Stack -> Origami Net -> 3D Cube) ---
  const solarMatList = [];
  const pcbMatList = [];
  const epmGlowMats = [];

  function makeBladeMesh(isCoolingSurface = false) {
    const g = new THREE.Group();
    const sMat = isCoolingSurface
      ? new THREE.MeshStandardMaterial({ map: radiatorTex, metalness: 0.12, roughness: 0.55 })
      : new THREE.MeshStandardMaterial({ map: solarTex, metalness: 0.25, roughness: 0.22 });
    const pMat = new THREE.MeshStandardMaterial({ map: pcbTex, metalness: 0.18, roughness: 0.45 });
    const edgeMat = goldMat.clone();
    solarMatList.push(sMat);
    pcbMatList.push(pMat);

    // +Y = solar (or 6th Z93 cooling surface), -Y = green PCB inner face
    const blade = new THREE.Mesh(new THREE.BoxGeometry(petalSize, petalThick, petalSize), [
      edgeMat, edgeMat, sMat, pMat, edgeMat, edgeMat,
    ]);
    g.add(blade);

    // 45° beveled gold chamfer indicators + Pole-keyed EPMs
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
    return g;
  }

  // 5 OUTER SOLAR FACES (Base, West, East, North, South) + 1 DEDICATED COOLING FACE (Top Lid = 6th Face!)
  const basePetalGroup = makeBladeMesh(false); // Solar face 1 (Bottom)
  satRoot.add(basePetalGroup);

  const westMesh = makeBladeMesh(false);       // Solar face 2 (Left -X)
  satRoot.add(westMesh);

  const eastMesh = makeBladeMesh(false);       // Solar face 3 (Right +X)
  satRoot.add(eastMesh);

  const northMesh = makeBladeMesh(false);      // Solar face 4 (Back -Z) — HOSTS JETSON NANO ON INNER PCB FACE!
  satRoot.add(northMesh);

  // Mount NVIDIA Jetson Nano SOM directly on the INNER PCB surface (-Y) of the North Solar Blade (ZERO WIRES!)
  // Faces straight forward (+Z) when North folds up 90 deg, visible head-on when Front South petal swings open!
  const jetsonGroup = new THREE.Group();
  jetsonGroup.position.set(0.0, -0.10, 0.05);
  jetsonGroup.rotation.x = Math.PI;
  const jetsonBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.11, 0.66),
    new THREE.MeshStandardMaterial({ map: jetsonTex, metalness: 0.45, roughness: 0.35 })
  );
  jetsonGroup.add(jetsonBody);
  const coldPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.05, 0.54),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 })
  );
  coldPlate.position.y = 0.08;
  jetsonGroup.add(coldPlate);
  const pcmChamber = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.06, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.35, roughness: 0.3 })
  );
  pcmChamber.position.set(0.2, 0.13, 0);
  jetsonGroup.add(pcmChamber);
  for (const [jx, jz] of [[-0.44, -0.28], [0.44, -0.28], [-0.44, 0.28], [0.44, 0.28]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 10), alMat);
    post.position.set(jx, -0.02, jz);
    jetsonGroup.add(post);
  }
  northMesh.add(jetsonGroup);

  // Solid 2oz Cu PCB Thermal Bus Bar running UP (+Z in northMesh local coords -> +Y world) -> 45-deg Al Chamfer -> 6th Cooling Face (Top Lid)! ZERO WIRES!
  const cuThermalBus = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.026, 0.88), copperMat);
  cuThermalBus.position.set(0, -0.052, 0.78);
  northMesh.add(cuThermalBus);
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.12, 0.32),
    new THREE.Vector3(0, -0.09, 0.80),
    new THREE.Vector3(0, -0.06, 1.24),
  ]);
  const heatBeads = [];
  for (let i = 0; i < 4; i++) {
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.9 })
    );
    bead.userData = { curve: strapCurve, offset: i / 4 };
    northMesh.add(bead);
    heatBeads.push(bead);
  }

  // Graded-Z Radiation Spot Shield (Al + Tantalum + HDPE) over Jetson on North Solar PCB
  const gradedZGroup = new THREE.Group();
  gradedZGroup.position.set(0.0, -0.32, 0.05);
  gradedZGroup.rotation.x = Math.PI;
  const gzAl = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.03, 0.76), alMat);
  gzAl.position.y = 0.06;
  const gzTa = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.022, 0.72), tantalumMat);
  gzTa.position.y = 0.03;
  const gzHdpe = new THREE.Mesh(new THREE.BoxGeometry(1.00, 0.025, 0.68), hdpeMat);
  gradedZGroup.add(gzAl, gzTa, gzHdpe);
  northMesh.add(gradedZGroup);

  const southMesh = makeBladeMesh(false);      // Solar face 5 (Front +Z — swings open in Cutaway)
  satRoot.add(southMesh);

  const topLidMesh = makeBladeMesh(true);      // 6TH FACE = DEDICATED COOLING SURFACE (White Z93 Radiator, NO Solar!)
  satRoot.add(topLidMesh);

  // Curved Kapton flex-hinge loops visible at top of STOWED 2U STACK (exact match to Image 1!)
  const stowLoops = new THREE.Group();
  for (const lx of [-0.94, -0.66, 0.66, 0.94]) {
    const loop = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.022, 8, 16, Math.PI),
      kaptonMat
    );
    loop.position.set(lx, 1.25, 0);
    stowLoops.add(loop);
  }
  satRoot.add(stowLoops);

  // Deployable Nitinol UHF/LoRa Antenna on Top Lid (+Y outward!)
  const antennaRod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 1.8, 8), alMat);
  antennaRod.position.set(0.6, 0.9, 0.6);
  topLidMesh.add(antennaRod);

  // ---------------------------------------------------------------------------
  // 5. SOLAR FLARE CME PARTICLE STREAM & GRADED-Z SHIELD AURA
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
    new THREE.PointsMaterial({ color: 0xf97316, size: 0.22, transparent: true, opacity: 0, blending: THREE.AdditiveBlending })
  );
  flareGroup.add(flareParticles);

  const shieldAura = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0, wireframe: true, blending: THREE.AdditiveBlending })
  );
  satRoot.add(shieldAura);

  // ---------------------------------------------------------------------------
  // 6. HOTSPOT WORLD ANCHORS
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
  anchors.dispenser.position.set(0, 15.35, 0);
  upperStageGroup.add(anchors.dispenser);
  anchors.origami.position.set(1.4, 0.6, 1.4);
  satRoot.add(anchors.origami);
  anchors.jetson.position.set(0.0, -0.15, 0.05);
  northMesh.add(anchors.jetson);
  anchors.strap.position.set(0.0, -0.10, 0.82);
  northMesh.add(anchors.strap);
  anchors.radiator.position.set(0, 1.35, 0);
  satRoot.add(anchors.radiator);
  anchors.gradedZ.position.set(0.0, -0.45, 0.05);
  northMesh.add(anchors.gradedZ);
  anchors.epm.position.set(1.25, 1.15, 0);
  satRoot.add(anchors.epm);

  // ---------------------------------------------------------------------------
  // 7. REALISTIC KINEMATIC UPDATE (2U VERTICAL STACK -> ORIGAMI NET -> 3D CUBE)
  // ---------------------------------------------------------------------------
  function update(st, elapsedSec, camera, controls, exploreMode) {
    earthMesh.rotation.y = -2.95 + st.time * 0.004;
    cloudMesh.rotation.y = -2.92 + st.time * 0.0055;

    const skySpaceMix = THREE.MathUtils.clamp((st.altKm - 10) / 85, 0, 1);
    scene.background = new THREE.Color(0x3877b0).lerp(new THREE.Color(0x020611), skySpaceMix);
    starField.visible = skySpaceMix > 0.15;

    padGroup.visible = st.time < 12.0;
    rocketRoot.visible = st.time < 34.0;

    if (st.time < 12.0) {
      const yLift = st.liftoff * 28.0 * Math.pow(st.time / 12.0, 1.85);
      const xDrift = 8.0 * Math.pow(Math.max(0, st.time - 2.0) / 10.0, 2.0);
      rocketRoot.position.set(xDrift, yLift, 0);
      rocketRoot.rotation.set(0, 0, -THREE.MathUtils.degToRad(90 - st.pitchDeg));
      padGroup.position.set(0, -yLift * 0.15, 0);

      smokeSprites.forEach((sp, i) => {
        const active = st.time > 0.2 && st.time < 6.5;
        sp.visible = active;
        if (active) {
          const p = (elapsedSec * 0.9 + sp.userData.seed) % 1;
          const ang = i * 1.3;
          sp.position.set(Math.cos(ang) * (1.5 + p * 8.5), 0.5 + p * 2.2, Math.sin(ang) * (1.5 + p * 8.5));
          sp.scale.setScalar(2.5 + p * 6.0);
          sp.material.opacity = (1 - p) * 0.55 * (1 - st.time / 6.5);
        }
      });
    } else if (st.time < 34.0) {
      rocketRoot.position.set(-2.5, 0, 0);
      rocketRoot.rotation.set(0, 0, -Math.PI / 2);
    }

    strapOns.forEach((sg) => {
      const a = sg.userData.angle;
      const sep = st.strapOnSep;
      sg.position.set(Math.cos(a) * (1.24 + sep * 4.5), -sep * 6.5, Math.sin(a) * (1.24 + sep * 4.5));
      sg.rotation.z = sep * 0.8 * Math.cos(a);
      sg.visible = st.time < 12.5;
    });

    stage1Group.position.y = -st.stage1Sep * 14.0;
    stage1Group.visible = st.time < 15.0;

    fairingLeft.position.set(-st.fairingSep * 5.2, st.fairingSep * 2.2, 0);
    fairingLeft.rotation.z = st.fairingSep * 0.65;
    fairingRight.position.set(st.fairingSep * 5.2, st.fairingSep * 2.2, 0);
    fairingRight.rotation.z = -st.fairingSep * 0.65;
    fairingLeft.visible = st.time < 19.0;
    fairingRight.visible = st.time < 19.0;

    const burning = st.time > 0.3 && st.time < 21.5;
    plumeCore.visible = burning;
    plumeSprite.visible = burning;
    if (burning) {
      const flicker = 0.88 + Math.sin(elapsedSec * 42) * 0.14;
      plumeCore.scale.set(flicker, 0.9 + Math.cos(elapsedSec * 36) * 0.18, flicker);
      plumeSprite.scale.set(6.2 * flicker, 9.2 * flicker, 1);
    }

    dispDoor.rotation.x = st.poenDoorOpen * -1.85;
    dispDoor.position.set(0, 0.85 + st.poenDoorOpen * 0.35, -st.poenDoorOpen * 0.45);

    if (st.time < 24.2) {
      satRoot.visible = st.time > 14.5;
      const wp = new THREE.Vector3();
      anchors.dispenser.getWorldPosition(wp);
      satRoot.position.copy(wp);
      satRoot.quaternion.copy(rocketRoot.quaternion);
      satRoot.scale.setScalar(0.30);
    } else {
      satRoot.visible = true;
      satRoot.scale.setScalar(THREE.MathUtils.lerp(0.30, 1.0, THREE.MathUtils.clamp((st.time - 24.2) / 3.2, 0, 1)));
      const ejectX = THREE.MathUtils.lerp(-2.5 + 15.35, 0.0, THREE.MathUtils.clamp((st.time - 24.2) / 4.2, 0, 1));
      satRoot.position.set(st.time < 28.5 ? ejectX * (1 - st.ejectProgress) : 0, 0, 0);

      const tumble = st.tumbleAmp;
      const orbitYaw = THREE.MathUtils.lerp(Math.sin(elapsedSec * 0.35) * 0.65, 0.22, st.cutaway);
      satRoot.rotation.set(
        Math.sin(elapsedSec * 2.1) * 0.45 * tumble + THREE.MathUtils.lerp(0.18, 0.10, st.cutaway),
        orbitYaw,
        Math.cos(elapsedSec * 1.7) * 0.35 * tumble
      );
    }

    // -------------------------------------------------------------------------
    // EXACT 3-STAGE TESSERACT-2U MORPHING:
    //   fan = 0: STOWED 2U STACK (All 8 blades vertical side-by-side inside 2U rails!)
    //   fan = 1: ORIGAMI CUBE-NET -> folds 90 deg up into SELF-LOCKED 3D TESSERACT!
    // -------------------------------------------------------------------------
    const fan = st.fanOut;
    const fold = st.sideFoldAngle;
    const topFold = st.topFoldAngle;
    const frontCutOpen = st.cutaway * -1.75; // swings front South petal open ~100 deg downward like Image 2!

    launchClampGroup.visible = !st.clampReleased;
    stowLoops.visible = fan < 0.35;
    burnWireMat.emissiveIntensity = st.burnWireGlow * 3.8;

    // Inner Core Blades (2 green vertical blades in center of 2U stack -> tucked neatly in lower center when unfolded)
    masterBladeGroup.position.set(THREE.MathUtils.lerp(-0.14, 0, fan), THREE.MathUtils.lerp(0, -0.42, fan), THREE.MathUtils.lerp(0, 0.18, fan));
    masterBladeGroup.rotation.z = THREE.MathUtils.lerp(Math.PI / 2, 0, fan);
    masterBladeGroup.scale.setScalar(THREE.MathUtils.lerp(1.0, 0.66, fan));

    powerBlade.position.set(THREE.MathUtils.lerp(0.14, 0, fan), THREE.MathUtils.lerp(0, -0.78, fan), THREE.MathUtils.lerp(0, 0.18, fan));
    powerBlade.rotation.z = THREE.MathUtils.lerp(-Math.PI / 2, 0, fan);
    powerBlade.scale.setScalar(THREE.MathUtils.lerp(1.0, 0.66, fan));

    // Helper for exact Quaternion + Vector3 morphing from vertical slotX -> Origami Hinge Pose
    const qFlip = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0));
    const qStowL = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));
    const qStowR = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2));
    const qHinge = new THREE.Quaternion();
    const vStow = new THREE.Vector3();
    const vOrig = new THREE.Vector3();
    const qOrig = new THREE.Quaternion();

    function placeMorphBlade(mesh, slotX, stowedQ, hingePos, axisVec, angle, localOff) {
      vStow.set(slotX, 0, 0);
      qHinge.setFromAxisAngle(axisVec, angle);
      vOrig.copy(localOff).applyQuaternion(qHinge).add(hingePos);
      qOrig.copy(qHinge).multiply(qFlip);
      mesh.position.lerpVectors(vStow, vOrig, fan);
      mesh.quaternion.slerpQuaternions(stowedQ, qOrig, fan);
    }

    const axX = new THREE.Vector3(1, 0, 0);
    const axZ = new THREE.Vector3(0, 0, 1);

    // 1. Base Petal (Solar Face 1): slot -0.45 -> bottom (0, -S, 0)
    placeMorphBlade(basePetalGroup, -0.45, qStowL, new THREE.Vector3(0, -S, 0), axX, 0, new THREE.Vector3(0, 0, 0));

    // 2. West Petal (Solar Face 2, -X): slot -0.68 -> hinge (-S, -S, 0)
    placeMorphBlade(westMesh, -0.68, qStowL, new THREE.Vector3(-S, -S, 0), axZ, -fold, new THREE.Vector3(-S, 0, 0));

    // 3. North Petal (Solar Face 4, -Z — HOSTS JETSON NANO ON INNER FACE): slot -1.14 -> hinge (0, -S, -S)
    placeMorphBlade(northMesh, -1.14, qStowR, new THREE.Vector3(0, -S, -S), axX, fold, new THREE.Vector3(0, 0, -S));

    // 4. East Petal (Solar Face 3, +X): slot +0.48 -> hinge (+S, -S, 0)
    placeMorphBlade(eastMesh, 0.48, qStowR, new THREE.Vector3(S, -S, 0), axZ, fold, new THREE.Vector3(S, 0, 0));

    // 5. South Petal (Solar Face 5, +Z — Front petal, swings open ~100 deg in Cutaway): slot +0.76 -> hinge (0, -S, +S)
    placeMorphBlade(southMesh, 0.76, qStowR, new THREE.Vector3(0, -S, S), axX, -(fold + frontCutOpen), new THREE.Vector3(0, 0, S));

    // 6. Top Lid Petal (6TH DEDICATED COOLING SURFACE — White Z93 Radiator): slot +1.05 -> hinged to outer edge of North wall
    const northTip = new THREE.Vector3(0, -S + petalSize * Math.sin(fold), -S - petalSize * Math.cos(fold));
    placeMorphBlade(topLidMesh, 1.05, qStowR, northTip, axX, fold + topFold, new THREE.Vector3(0, 0, -S));

    // EPM pulse glow when edges capture!
    const pulse = Math.max(st.epmPulseSide, st.epmPulseCap);
    epmGlowMats.forEach((m) => { m.opacity = pulse * 0.85; });

    // Cutaway & Thermal Heatmap modes (idx 5 = Top Lid 6th Cooling Face; idx 0..4 = 5 Solar Faces)
    solarMatList.forEach((m, idx) => {
      if (st.manualThermal) {
        m.emissive.setHex(idx === 5 ? 0x0ea5e9 : 0xea580c);
        m.emissiveIntensity = idx === 5 ? 0.55 : 0.72;
      } else {
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      }
      // In cutaway, front South petal swings open 100 deg; keep Top Cooling Face & North Jetson Solar PCB solid and clear!
      const makeGlass = st.cutaway > 0.5 && (idx === 1 || idx === 2);
      m.transparent = makeGlass;
      m.opacity = makeGlass ? 0.20 : 1.0;
    });
    pcbMatList.forEach((m, idx) => {
      const makeGlass = st.cutaway > 0.5 && (idx === 1 || idx === 2);
      m.transparent = makeGlass;
      m.opacity = makeGlass ? 0.20 : 1.0;
    });

    gradedZGroup.position.y = -0.32 - st.cutaway * 0.36;

    const heatSpeed = st.jetsonPowerW > 0.5 ? 0.55 : 0.15;
    heatBeads.forEach((b) => {
      b.visible = (st.jetsonPowerW > 0.2 || st.manualThermal) && fan > 0.8;
      const u = (elapsedSec * heatSpeed + b.userData.offset) % 1;
      b.position.copy(b.userData.curve.getPointAt(u));
      b.material.color.setHex(u < 0.5 ? 0xf97316 : 0x38bdf8);
    });

    tmrChips.forEach((led, idx) => {
      const blink = 0.5 + 0.5 * Math.sin(elapsedSec * 6 + idx * 1.4);
      led.material.color.setHex(st.safeStormMode ? 0xf59e0b : 0x22c55e);
      led.scale.setScalar(0.8 + blink * 0.4);
    });

    antennaRod.scale.y = Math.max(0.05, st.antennaDeploy);
    antennaRod.visible = st.antennaDeploy > 0.05;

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
        desiredPos.set(Math.sin(sweep) * 5.6 + 3.0, 3.2, Math.cos(sweep) * 5.6 + 1.8);
        desiredTarget.set(0, 0, 0);
      } else if (st.time < 60.0) {
        desiredPos.set(1.45, 1.55, 3.85);
        desiredTarget.set(0, 0.05, -0.35);
      } else {
        desiredPos.set(4.5, 2.5, 5.4);
        desiredTarget.set(0, 0, 0);
      }

      camera.position.lerp(desiredPos, 0.06);
      controls.target.lerp(desiredTarget, 0.08);
    }
  }

  return { update, anchors, satRoot };
}
