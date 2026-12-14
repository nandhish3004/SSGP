import * as THREE from 'three';
import {
  createEarthTextures,
  createSolarTexture,
  createNadirApertureTexture,
  createPcbTexture,
  createComputeTexture,
  createGlowSprite,
  createPslvHullTexture,
  createFairingInteriorTexture,
  createPadConcreteTexture,
  createTerrainDetailNormalMap,
} from './textures.js';

export function buildSpaceMissionScene(scene) {
  const sunLight = new THREE.DirectionalLight(0xfff9ee, 4.4);
  sunLight.position.set(55, 32, 42);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  scene.add(sunLight);

  const earthBounce = new THREE.DirectionalLight(0x7dd3fc, 0.95);
  earthBounce.position.set(-6, -24, 14);
  scene.add(earthBounce);

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x040914, 0.18);
  scene.add(hemiLight);

  const glowWhite = createGlowSprite('#ffffff', 'rgba(180,225,255,0.35)');
  const glowAmber = createGlowSprite('#fff7ed', 'rgba(251,146,60,0.62)');

  // ---------------------------------------------------------------------------
  // 1. STARFIELD, SUN CORONA & 2K TOPOGRAPHIC EARTH (DAY/NIGHT + CITY LIGHTS)
  // ---------------------------------------------------------------------------
  const starGeo = new THREE.BufferGeometry();
  const starCount = 4800;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color(0xcbd5ff),
    new THREE.Color(0xffffff),
    new THREE.Color(0xfff4d6),
    new THREE.Color(0xffd7b5),
  ];
  for (let i = 0; i < starCount; i++) {
    const r = 1600 + Math.random() * 650;
    const u = Math.random() * 2 - 1;
    const phi = Math.random() * Math.PI * 2;
    const sq = Math.sqrt(1 - u * u);
    starPos[i * 3] = r * sq * Math.cos(phi);
    starPos[i * 3 + 1] = r * u;
    starPos[i * 3 + 2] = r * sq * Math.sin(phi);
    const c = palette[Math.floor(Math.random() * palette.length)];
    const bright = 0.40 + Math.random() * 0.60;
    starCol[i * 3] = c.r * bright;
    starCol[i * 3 + 1] = c.g * bright;
    starCol[i * 3 + 2] = c.b * bright;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ size: 2.8, vertexColors: true, transparent: true, opacity: 0.94, sizeAttenuation: true })
  );
  scene.add(starField);

  const sunDirWorld = new THREE.Vector3(38, 62, 34).normalize();
  const sunGroup = new THREE.Group();
  sunGroup.position.copy(sunDirWorld).multiplyScalar(1150);
  sunGroup.add(new THREE.Mesh(new THREE.SphereGeometry(24, 24, 24), new THREE.MeshBasicMaterial({ color: 0xfffbe6 })));
  const sunCorona = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowAmber, color: 0xffedd5, transparent: true, blending: THREE.AdditiveBlending })
  );
  sunCorona.scale.set(240, 240, 1);
  sunGroup.add(sunCorona);
  scene.add(sunGroup);

  const earthGroup = new THREE.Group();
  const earthRadius = 210;
  earthGroup.position.set(0, -242, -32); // Surface top sits at y = -32; crisp South India/Bay of Bengal + wide limb!
  const { map: earthMap, normalMap: earthNormal, specMap: earthSpec, cloudMap, nightMap } = createEarthTextures();
  const detailNormal = createTerrainDetailNormalMap();

  const earthUniforms = {
    uMap: { value: earthMap },
    uNormalMap: { value: earthNormal },
    uDetailNormal: { value: detailNormal },
    uSpecMap: { value: earthSpec },
    uCloudMap: { value: cloudMap },
    uNightMap: { value: nightMap },
    uSunDir: { value: sunDirWorld.clone() },
    uEclipse: { value: 0.0 },
  };
  const earthMat = new THREE.ShaderMaterial({
    uniforms: earthUniforms,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vWorldTangent;
      varying vec3 vWorldBitangent;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vec3 upAxis = abs(normal.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 tang = normalize(cross(upAxis, normal));
        vec3 bitang = normalize(cross(tang, normal));
        vWorldTangent = normalize(mat3(modelMatrix) * tang);
        vWorldBitangent = normalize(mat3(modelMatrix) * bitang);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform sampler2D uNormalMap;
      uniform sampler2D uDetailNormal;
      uniform sampler2D uSpecMap;
      uniform sampler2D uCloudMap;
      uniform sampler2D uNightMap;
      uniform vec3 uSunDir;
      uniform float uEclipse;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vWorldTangent;
      varying vec3 vWorldBitangent;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float s = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          s += a * vnoise(p);
          p *= 2.15;
          a *= 0.5;
        }
        return s;
      }

      void main() {
        vec3 Ngeom = normalize(vWorldNormal);
        vec3 T = normalize(vWorldTangent);
        vec3 B = normalize(vWorldBitangent);
        vec3 nBase = texture2D(uNormalMap, vUv).xyz * 2.0 - 1.0;
        vec3 nDet = texture2D(uDetailNormal, vUv * vec2(44.0, 22.0)).xyz * 2.0 - 1.0;
        vec3 N = normalize(Ngeom + (nBase.x * 1.25 + nDet.x * 0.38) * T + (nBase.y * 1.25 + nDet.y * 0.38) * B);

        vec3 L = normalize(uSunDir);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndlGeom = dot(Ngeom, L);
        float ndl = max(dot(N, L), 0.0);

        float dayMask = smoothstep(-0.14, 0.20, ndlGeom) * (1.0 - uEclipse * 0.94);
        float twilight = smoothstep(-0.22, 0.02, ndlGeom) * (1.0 - smoothstep(0.02, 0.25, ndlGeom)) * (1.0 - uEclipse * 0.85);
        float nightMask = clamp(smoothstep(0.08, -0.16, ndlGeom) + uEclipse * 0.94, 0.0, 1.0);

        vec3 albedo = texture2D(uMap, vUv).rgb;
        float waterMask = texture2D(uSpecMap, vUv).r;
        // Procedural multi-octave micro-variation adds crisp terrain & coastal wave detail at close orbital range
        float micro = fbm(vUv * vec2(260.0, 130.0));
        albedo *= mix(0.86 + micro * 0.28, 0.94 + micro * 0.12, waterMask);

        // Soft volumetric cloud-shadow projection onto Earth surface below
        float cShad = smoothstep(0.25, 0.85, texture2D(uCloudMap, vUv + vec2(0.0024, 0.0014)).r);
        float shadowFactor = 1.0 - cShad * 0.36;

        // Oceanic sun-glint + subtle Rayleigh horizon haze
        vec3 H = normalize(L + V);
        float gloss = mix(18.0, 96.0, waterMask);
        float spec = pow(max(dot(N, H), 0.0), gloss) * waterMask * dayMask * shadowFactor;
        float fresnel = pow(1.0 - max(dot(Ngeom, V), 0.0), 3.4);
        vec3 rayleighSurface = vec3(0.22, 0.56, 1.0) * fresnel * (dayMask * 0.58 + 0.04);

        // Clean Black Marble city lights (clipped dark navy background so daytime stays pristine)
        vec3 lightsRaw = texture2D(uNightMap, vUv).rgb;
        vec3 cityLights = max(lightsRaw - vec3(0.085, 0.095, 0.16), vec3(0.0));
        cityLights = pow(cityLights, vec3(1.1)) * vec3(1.9, 1.4, 0.85);

        vec3 col = albedo * (ndl * dayMask * shadowFactor * 1.45 + 0.022 * vec3(0.35, 0.55, 0.92))
                 + vec3(1.0, 0.96, 0.88) * spec * 0.88
                 + albedo * twilight * vec3(1.05, 0.42, 0.16) * 0.55
                 + rayleighSurface
                 + cityLights * nightMask * 1.85;

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(earthRadius, 128, 96), earthMat);
  earthMesh.rotation.y = -2.97;
  earthMesh.rotation.x = -1.26;
  earthGroup.add(earthMesh);

  // Alpha-masked Cloud Shell (zero black haze over oceans!) with twilight & night terminator dimming
  const cloudUniforms = {
    uCloudMap: { value: cloudMap },
    uSunDir: { value: sunDirWorld.clone() },
    uEclipse: { value: 0.0 },
  };
  const cloudMat = new THREE.ShaderMaterial({
    uniforms: cloudUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uCloudMap;
      uniform vec3 uSunDir;
      uniform float uEclipse;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        float c = texture2D(uCloudMap, vUv).r;
        float alpha = smoothstep(0.08, 0.86, c) * 0.88;
        if (alpha < 0.01) discard;
        vec3 N = normalize(vWorldNormal);
        float ndl = dot(N, normalize(uSunDir));
        float dayLit = smoothstep(-0.18, 0.25, ndl) * (1.0 - uEclipse * 0.90);
        float dusk = smoothstep(-0.22, 0.0, ndl) * (1.0 - smoothstep(0.0, 0.20, ndl)) * (1.0 - uEclipse * 0.8);
        vec3 cloudCol = mix(vec3(0.025, 0.04, 0.08), vec3(0.96, 0.98, 1.0), dayLit)
                      + vec3(0.95, 0.45, 0.18) * dusk * 0.55;
        gl_FragColor = vec4(cloudCol, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const cloudMesh = new THREE.Mesh(new THREE.SphereGeometry(earthRadius * 1.0045, 96, 72), cloudMat);
  cloudMesh.rotation.copy(earthMesh.rotation);
  earthGroup.add(cloudMesh);

  // Dual-Shell Rayleigh Atmospheric Scatter (Horizon Limbs + Sunset Twilight Scatter)
  const atmoUniforms = {
    uSunDir: { value: sunDirWorld.clone() },
    uEclipse: { value: 0.0 },
  };
  const atmosInner = new THREE.Mesh(
    new THREE.SphereGeometry(earthRadius * 1.012, 96, 72),
    new THREE.ShaderMaterial({
      uniforms: atmoUniforms,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform float uEclipse;
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;
        void main() {
          vec3 N = normalize(vWorldNormal);
          vec3 V = normalize(cameraPosition - vWorldPos);
          float fres = pow(clamp(1.0 - dot(N, V), 0.0, 1.0), 4.0);
          float sunSide = clamp(dot(N, normalize(uSunDir)) * 0.75 + 0.35, 0.05, 1.0) * (1.0 - uEclipse * 0.85);
          vec3 sky = mix(vec3(0.95, 0.48, 0.22), vec3(0.28, 0.68, 1.0), clamp(sunSide * 1.35, 0.0, 1.0));
          gl_FragColor = vec4(sky, fres * sunSide * 0.82);
        }
      `,
    })
  );
  earthGroup.add(atmosInner);

  const atmosMesh = new THREE.Mesh(
    new THREE.SphereGeometry(earthRadius * 1.044, 72, 54),
    new THREE.ShaderMaterial({
      uniforms: atmoUniforms,
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vView;
        varying vec3 vWorldNormal;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vec4 mv = viewMatrix * wp;
          vNormal = normalize(normalMatrix * normal);
          vView = normalize(-mv.xyz);
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform float uEclipse;
        varying vec3 vNormal;
        varying vec3 vView;
        varying vec3 vWorldNormal;
        void main() {
          float rim = pow(clamp(0.66 - dot(vNormal, vView), 0.0, 1.0), 3.6);
          float sunFacing = clamp(dot(normalize(vWorldNormal), normalize(uSunDir)) * 0.65 + 0.45, 0.08, 1.0) * (1.0 - uEclipse * 0.85);
          gl_FragColor = vec4(vec3(0.22, 0.60, 1.0), clamp(rim * 1.45 * sunFacing, 0.0, 0.85));
        }
      `,
    })
  );
  earthGroup.add(atmosMesh);
  scene.add(earthGroup);

  // ---------------------------------------------------------------------------
  // 2. SDSC SHAR SECOND LAUNCH PAD (SLP) & STEEL LATTICE UMBILICAL TOWER
  // ---------------------------------------------------------------------------
  const pslv1Tex = createPslvHullTexture('PS1');
  const pslv2Tex = createPslvHullTexture('PS2');
  const fairingInTex = createFairingInteriorTexture();
  const padApronTex = createPadConcreteTexture();
  padApronTex.repeat.set(8, 8);
  const solarTex = createSolarTexture(true);

  const padGroup = new THREE.Group();
  const coastalGround = new THREE.Mesh(
    new THREE.CircleGeometry(460, 56),
    new THREE.MeshStandardMaterial({ color: 0x243b28, roughness: 0.94 })
  );
  coastalGround.rotation.x = -Math.PI / 2;
  coastalGround.position.y = -0.06;
  padGroup.add(coastalGround);

  const bayOcean = new THREE.Mesh(
    new THREE.PlaneGeometry(700, 900),
    new THREE.MeshStandardMaterial({ color: 0x093762, roughness: 0.16, metalness: 0.34 })
  );
  bayOcean.rotation.x = -Math.PI / 2;
  bayOcean.position.set(370, 0.01, 0);
  padGroup.add(bayOcean);

  // Concrete Launch Apron + Twin Flame Deflector Trench
  const apronMat = new THREE.MeshStandardMaterial({ map: padApronTex, roughness: 0.86, metalness: 0.05 });
  const blastApron = new THREE.Mesh(new THREE.BoxGeometry(26, 0.35, 22), apronMat);
  blastApron.position.set(0, 0.14, 0);
  blastApron.receiveShadow = true;
  padGroup.add(blastApron);

  const trenchWallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.90 });
  for (const tz of [-1.85, 1.85]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(16, 1.9, 1.1), trenchWallMat);
    wall.position.set(0.5, 1.05, tz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    padGroup.add(wall);
  }
  const deflectorWedge = new THREE.Mesh(
    new THREE.ConeGeometry(2.4, 2.0, 4),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.35 })
  );
  deflectorWedge.rotation.y = Math.PI / 4;
  deflectorWedge.position.set(0, 0.95, 0);
  padGroup.add(deflectorWedge);

  // Launch Ring Platform & 4 Hold-Down Clamps
  const launchDeck = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.42, 6.2),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.55, roughness: 0.48 })
  );
  launchDeck.position.set(0, 1.95, 0);
  padGroup.add(launchDeck);
  for (const ang of [0.4, Math.PI - 0.4, Math.PI + 0.4, -0.4]) {
    const clamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.85, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.4, roughness: 0.45 })
    );
    clamp.position.set(Math.cos(ang) * 1.38, 2.38, Math.sin(ang) * 1.38);
    clamp.rotation.y = -ang;
    padGroup.add(clamp);
  }

  // Open 8-Bay Steel Lattice Umbilical Tower (Zero solid blocks!)
  const towerGroup = new THREE.Group();
  towerGroup.position.set(-5.6, 0.3, 0);
  const redSteel = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.45, roughness: 0.42 });
  const whiteSteel = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.35, roughness: 0.45 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.38 });

  const bayH = 2.7;
  const tHalf = 1.05;
  const totalH = bayH * 8;
  for (const [cx, cz] of [[-tHalf, -tHalf], [tHalf, -tHalf], [-tHalf, tHalf], [tHalf, tHalf]]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.16, totalH, 0.16), redSteel);
    col.position.set(cx, totalH / 2, cz);
    col.castShadow = true;
    towerGroup.add(col);
  }
  const addStrut = (pA, pB, radius, mat) => {
    const dir = new THREE.Vector3().subVectors(pB, pA);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, dir.length(), 6), mat);
    m.position.copy(pA).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    m.castShadow = true;
    towerGroup.add(m);
  };
  for (let bay = 0; bay < 8; bay++) {
    const y0 = bay * bayH;
    const y1 = (bay + 1) * bayH;
    const mat = bay % 2 === 0 ? redSteel : whiteSteel;
    const corners0 = [
      new THREE.Vector3(-tHalf, y0, -tHalf), new THREE.Vector3(tHalf, y0, -tHalf),
      new THREE.Vector3(tHalf, y0, tHalf), new THREE.Vector3(-tHalf, y0, tHalf),
    ];
    const corners1 = [
      new THREE.Vector3(-tHalf, y1, -tHalf), new THREE.Vector3(tHalf, y1, -tHalf),
      new THREE.Vector3(tHalf, y1, tHalf), new THREE.Vector3(-tHalf, y1, tHalf),
    ];
    for (let f = 0; f < 4; f++) {
      const fn = (f + 1) % 4;
      addStrut(corners1[f], corners1[fn], 0.055, mat);
      addStrut(corners0[f], corners1[fn], 0.042, mat);
      addStrut(corners0[fn], corners1[f], 0.042, mat);
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(tHalf * 1.92, 0.06, tHalf * 1.92), darkSteel);
    deck.position.y = y1;
    towerGroup.add(deck);
  }
  // Top Service Crane & Dual Lightning Arrestor Masts
  for (const lz of [-0.85, 0.85]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.095, 5.2, 8), whiteSteel);
    mast.position.set(0, totalH + 2.6, lz);
    towerGroup.add(mast);
  }
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const towerBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), beaconMat);
  towerBeacon.position.set(0, totalH + 5.25, 0.85);
  towerGroup.add(towerBeacon);

  // 3 Articulated Retracting Umbilical Swing Arms (swing clear -82 deg at ignition!)
  const swingArms = [];
  for (const [armY, armLen] of [[6.2, 4.3], [11.6, 4.3], [15.8, 4.1]]) {
    const armPivot = new THREE.Group();
    armPivot.position.set(tHalf, armY, 0);
    const armTruss = new THREE.Mesh(new THREE.BoxGeometry(armLen, 0.24, 0.30), redSteel);
    armTruss.position.set(armLen / 2, 0, 0);
    const clampHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.48), darkSteel);
    clampHead.position.set(armLen, 0, 0);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, armLen, 8), whiteSteel);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(armLen / 2, -0.18, 0.14);
    armPivot.add(armTruss, clampHead, pipe);
    towerGroup.add(armPivot);
    swingArms.push(armPivot);
  }
  padGroup.add(towerGroup);
  scene.add(padGroup);

  // ---------------------------------------------------------------------------
  // 3. ISRO PSLV-XL ROCKET (LIVERY, BELL NOZZLES, OGIVE FAIRING & MACH PLUME)
  // ---------------------------------------------------------------------------
  function makeBellNozzleGeo(throatR, exitR, height, radialSegs = 28) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const y = (1 - t) * height;
      const r = t < 0.16
        ? THREE.MathUtils.lerp(throatR * 1.15, throatR, t / 0.16)
        : throatR + (exitR - throatR) * Math.pow((t - 0.16) / 0.84, 0.62);
      pts.push(new THREE.Vector2(r, y));
    }
    return new THREE.LatheGeometry(pts, radialSegs);
  }

  const rocketRoot = new THREE.Group();
  const rocketBody = new THREE.Group();
  rocketRoot.add(rocketBody);

  const hull1Mat = new THREE.MeshStandardMaterial({ map: pslv1Tex, roughness: 0.28, metalness: 0.16 });
  const hull2Mat = new THREE.MeshStandardMaterial({ map: pslv2Tex, roughness: 0.34, metalness: 0.42 });
  const darkCarbon = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.50 });
  const whiteHull = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.26, metalness: 0.14 });
  const orangeBand = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.36, metalness: 0.18 });
  const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.26, metalness: 0.88, side: THREE.DoubleSide });
  const nozzleGlowMat = new THREE.MeshStandardMaterial({
    color: 0x475569, emissive: 0xff5500, emissiveIntensity: 0.0, roughness: 0.4, metalness: 0.5, side: THREE.BackSide,
  });
  const fairingInMat = new THREE.MeshStandardMaterial({
    map: fairingInTex, roughness: 0.46, metalness: 0.55, side: THREE.BackSide,
  });

  const stage1Group = new THREE.Group();
  const s1Core = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 7.6, 32), hull1Mat);
  s1Core.position.y = 5.6;
  s1Core.castShadow = true;
  // External avionics wire tunnels along PS1
  for (const rz of [-0.94, 0.94]) {
    const raceway = new THREE.Mesh(new THREE.BoxGeometry(0.14, 7.2, 0.10), whiteHull);
    raceway.position.set(0, 5.6, rz);
    stage1Group.add(raceway);
  }
  const s1Nozzle = new THREE.Mesh(makeBellNozzleGeo(0.42, 0.78, 1.25, 32), nozzleMat);
  s1Nozzle.position.y = 0.72;
  const s1NozzleThroat = new THREE.Mesh(makeBellNozzleGeo(0.39, 0.74, 1.22, 24), nozzleGlowMat);
  s1NozzleThroat.position.y = 0.73;
  stage1Group.add(s1Core, s1Nozzle, s1NozzleThroat);

  // 6x S-12 XL Strap-On Solid Boosters with Canted Nozzles & Thrust Struts
  const strapOns = [];
  const s12OgivePts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    s12OgivePts.push(new THREE.Vector2(Math.max(0.012, 0.325 * Math.cos(t * Math.PI * 0.49)), t * 0.92));
  }
  const s12NoseGeo = new THREE.LatheGeometry(s12OgivePts, 18);
  const s12BellGeo = makeBellNozzleGeo(0.14, 0.28, 0.62, 18);

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const sg = new THREE.Group();
    sg.userData.angle = ang;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.325, 5.4, 20), hull1Mat);
    body.position.y = 4.5;
    body.castShadow = true;
    const nose = new THREE.Mesh(s12NoseGeo, orangeBand);
    nose.position.y = 7.2;
    const noz = new THREE.Mesh(s12BellGeo, nozzleMat);
    noz.position.y = 1.24;
    noz.rotation.z = -0.11; // Outward cant!
    const strap1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.12), darkSteel);
    strap1.position.set(-0.26, 6.4, 0);
    const strap2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.14), darkSteel);
    strap2.position.set(-0.26, 2.5, 0);
    sg.add(body, nose, noz, strap1, strap2);
    sg.rotation.y = -ang;
    sg.position.set(Math.cos(ang) * 1.25, 0, Math.sin(ang) * 1.25);
    stage1Group.add(sg);
    strapOns.push(sg);
  }
  rocketBody.add(stage1Group);

  const upperStageGroup = new THREE.Group();
  // PS1->PS2 Vented Truss Interstage Collar + Vikas Hypergolic Tank + Engine Bell
  const ps2Interstage = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.72, 28), whiteHull);
  ps2Interstage.position.y = 9.75;
  const ps2Cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 4.1, 32), hull2Mat);
  ps2Cyl.position.y = 11.9;
  const ps2Nozzle = new THREE.Mesh(makeBellNozzleGeo(0.28, 0.56, 0.95, 24), nozzleMat);
  ps2Nozzle.position.y = 9.1;
  // PS3 -> PS4 Conical Adapter + Dual-Burn PS4 / POEM-4 Orbital Platform with Wrap Solar Arrays
  const ps3Cone = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.92, 0.85, 28), whiteHull);
  ps3Cone.position.y = 14.32;
  const ps4Band = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.78, 0.72, 28), orangeBand);
  ps4Band.position.y = 14.95;
  const poemSolarWrap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.855, 0.855, 0.42, 24, 1, true),
    new THREE.MeshStandardMaterial({ map: solarTex, metalness: 0.35, roughness: 0.22 })
  );
  poemSolarWrap.position.y = 14.95;
  const poemDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.90, 0.84, 0.38, 28), nozzleMat);
  poemDeck.position.y = 15.42;
  for (const rcsAng of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const rcs = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.12), nozzleMat);
    rcs.position.set(Math.cos(rcsAng) * 0.90, 15.36, Math.sin(rcsAng) * 0.90);
    upperStageGroup.add(rcs);
  }
  upperStageGroup.add(ps2Interstage, ps2Cyl, ps2Nozzle, ps3Cone, ps4Band, poemSolarWrap, poemDeck);

  const maxQCone = new THREE.Mesh(
    new THREE.ConeGeometry(2.35, 3.8, 32, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xe2e8f0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false,
    })
  );
  maxQCone.position.y = 18.6;
  upperStageGroup.add(maxQCone);

  const dispenserGroup = new THREE.Group();
  dispenserGroup.position.set(0, 16.0, 0);
  const dispRails = new THREE.Mesh(
    new THREE.BoxGeometry(0.94, 2.05, 0.94),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25, wireframe: true })
  );
  dispenserGroup.add(dispRails);
  upperStageGroup.add(dispenserGroup);

  // 3.2m Hammerhead Ogive Clamshell Fairing (Outer Livery + Inner Orthogrid Ribs!)
  const fairingOuterPts = [new THREE.Vector2(0.86, 0.0), new THREE.Vector2(1.08, 0.42), new THREE.Vector2(1.08, 3.65)];
  for (let i = 1; i <= 14; i++) {
    const t = i / 14;
    fairingOuterPts.push(new THREE.Vector2(Math.max(0.015, 1.08 * Math.cos(t * Math.PI * 0.495)), 3.65 + t * 2.35));
  }
  const fairingInnerPts = fairingOuterPts.map((p) => new THREE.Vector2(Math.max(0.01, p.x * 0.955), p.y));
  const halfOuterGeo = new THREE.LatheGeometry(fairingOuterPts, 28, 0, Math.PI);
  const halfInnerGeo = new THREE.LatheGeometry(fairingInnerPts, 28, 0, Math.PI);

  const fairingLeft = new THREE.Group();
  const fairingRight = new THREE.Group();
  const flOuter = new THREE.Mesh(halfOuterGeo, hull1Mat); flOuter.position.y = 15.25;
  const flInner = new THREE.Mesh(halfInnerGeo, fairingInMat); flInner.position.y = 15.25;
  fairingLeft.add(flOuter, flInner);

  const frOuter = new THREE.Mesh(halfOuterGeo, hull1Mat); frOuter.rotation.y = Math.PI; frOuter.position.y = 15.25;
  const frInner = new THREE.Mesh(halfInnerGeo, fairingInMat); frInner.rotation.y = Math.PI; frInner.position.y = 15.25;
  fairingRight.add(frOuter, frInner);
  upperStageGroup.add(fairingLeft, fairingRight);
  rocketBody.add(upperStageGroup);

  // Volumetric Supersonic Mach Shock-Diamond Plume Shader (PS1 Core) & PS2 Hypergolic Vacuum Plume
  const plumeUniforms = {
    uTime: { value: 0 },
    uSpread: { value: 1.0 },
  };
  const plumeCore = new THREE.Mesh(
    new THREE.ConeGeometry(0.88, 7.6, 28, 12, true),
    new THREE.ShaderMaterial({
      uniforms: plumeUniforms,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uSpread;
        void main() {
          vUv = uv;
          vec3 p = position;
          float down = 1.0 - uv.y;
          p.xz *= 1.0 + down * (uSpread - 1.0) * 0.45 + sin(uTime * 38.0 + down * 14.0) * 0.04;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uSpread;
        varying vec2 vUv;
        void main() {
          float axial = clamp(vUv.y, 0.0, 1.0);
          float shock = pow(0.5 + 0.5 * sin(axial * 36.0 + uTime * 32.0), 3.0) * smoothstep(0.1, 0.9, axial);
          float turb = 0.85 + 0.15 * sin(vUv.x * 24.0 + uTime * 45.0);
          vec3 whiteHot = vec3(1.0, 0.97, 0.88);
          vec3 orangeFlame = vec3(1.0, 0.42, 0.08);
          vec3 machViolet = vec3(0.95, 0.65, 1.0);
          vec3 col = mix(orangeFlame, whiteHot, clamp(axial * 0.9 + shock * 0.55, 0.0, 1.0));
          col += machViolet * shock * max(0.0, 1.3 - uSpread * 0.35) * 0.45;
          float alpha = pow(axial, 1.35) * (0.45 + shock * 0.55) * turb;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
        }
      `,
    })
  );
  plumeCore.rotation.x = Math.PI;
  plumeCore.position.y = -3.0;
  stage1Group.add(plumeCore);

  const plumeSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowAmber, color: 0xfb923c, transparent: true, blending: THREE.AdditiveBlending })
  );
  plumeSprite.scale.set(6.5, 9.5, 1);
  plumeSprite.position.y = -1.6;
  stage1Group.add(plumeSprite);

  // PS2 Vikas Vacuum Exhaust Plume attached directly beneath PS2 bell nozzle!
  const ps2Plume = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 6.2, 24, 8, true),
    new THREE.ShaderMaterial({
      uniforms: plumeUniforms,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 p = position;
          float down = 1.0 - uv.y;
          p.xz *= 0.45 + down * 1.15 + sin(uTime * 30.0 + down * 10.0) * 0.03;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        void main() {
          float axial = clamp(vUv.y, 0.0, 1.0);
          vec3 core = vec3(0.92, 0.96, 1.0);
          vec3 halo = vec3(0.76, 0.38, 1.0);
          vec3 col = mix(halo, core, smoothstep(0.45, 1.0, axial));
          gl_FragColor = vec4(col, pow(axial, 1.65) * 0.85);
        }
      `,
    })
  );
  ps2Plume.rotation.x = Math.PI;
  ps2Plume.position.y = 5.95;
  ps2Plume.visible = false;
  upperStageGroup.add(ps2Plume);

  const smokeSprites = [];
  for (let i = 0; i < 32; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowWhite, color: 0xe2e8f0, transparent: true, opacity: 0 }));
    sp.userData = { seed: i * 0.31, dir: i % 2 === 0 ? 1 : -1 };
    padGroup.add(sp);
    smokeSprites.push(sp);
  }
  scene.add(rocketRoot);

  // ---------------------------------------------------------------------------
  // 4. AEROSPACE PBR MATERIALS & FIXED-PIVOT SPLIT-COLLAR ORIGAMI HELPERS
  // ---------------------------------------------------------------------------
  const nadirTex = createNadirApertureTexture();
  const pcbTex = createPcbTexture('SPARC-3 HIGH-TG 6L FR4');
  const computeTex = createComputeTexture();

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.90, roughness: 0.20 });
  const alMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.24 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.92, roughness: 0.22 });
  const hdpeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.05, roughness: 0.5 });
  const kaptonMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.78, roughness: 0.24, side: THREE.DoubleSide });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.65, roughness: 0.30 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9, metalness: 0.1, roughness: 0.05, reflectivity: 0.95, clearcoat: 1.0,
  });

  const S = 1.25;         // Half-width of 1U cube (2.50 x 2.50 x 2.50 = 10x10x10 cm)
  const wallSize = S * 2; // 2.50
  const wallThick = 0.07;

  const solarMatList = [];
  const pcbMatList = [];
  const epmGlowMats = [];
  const hallLedMats = [];
  const tmrLeds = [];

  function makeVerticalFlap(flapW, flapH, outerDir, addPogo = true) {
    const g = new THREE.Group();
    const outMat = new THREE.MeshStandardMaterial({ map: solarTex, metalness: 0.28, roughness: 0.22 });
    const inMat = new THREE.MeshStandardMaterial({ map: pcbTex, metalness: 0.18, roughness: 0.42 });
    const edgeMat = goldMat.clone();
    solarMatList.push(outMat);
    pcbMatList.push(inMat);

    const mats = [edgeMat, edgeMat, edgeMat, edgeMat, edgeMat, edgeMat];
    if (outerDir === '-Z') { mats[5] = outMat; mats[4] = inMat; }
    else if (outerDir === '+Z') { mats[4] = outMat; mats[5] = inMat; }
    else if (outerDir === '-X') { mats[1] = outMat; mats[0] = inMat; }
    else if (outerDir === '+X') { mats[0] = outMat; mats[1] = inMat; }

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(
        outerDir.endsWith('Z') ? flapW : wallThick,
        flapH,
        outerDir.endsWith('Z') ? wallThick : flapW
      ),
      mats
    );
    mesh.position.y = flapH / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);

    if (addPogo) {
      const span = flapW / 2 - 0.16;
      const inSign = outerDir.startsWith('-') ? 1 : -1;
      const inOff = inSign * (wallThick / 2 + 0.024);
      for (const sgn of [-1, 1]) {
        // Mounted strictly on the INNER PCB face so nothing protrudes through outer solar cells!
        const mag = new THREE.Mesh(
          outerDir.endsWith('Z') ? new THREE.BoxGeometry(0.14, 0.11, 0.048) : new THREE.BoxGeometry(0.048, 0.11, 0.14),
          copperMat
        );
        if (outerDir.endsWith('Z')) mag.position.set(sgn * span, flapH - 0.08, inOff);
        else mag.position.set(inOff, flapH - 0.08, sgn * span);
        g.add(mag);

        const glow = new THREE.Mesh(
          outerDir.endsWith('Z') ? new THREE.BoxGeometry(0.18, 0.15, 0.07) : new THREE.BoxGeometry(0.07, 0.15, 0.18),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 })
        );
        glow.position.copy(mag.position);
        g.add(glow);
        epmGlowMats.push(glow.material);

        const led = new THREE.Mesh(
          new THREE.SphereGeometry(0.022, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b })
        );
        led.position.copy(mag.position).add(new THREE.Vector3(0, -0.10, 0));
        g.add(led);
        hallLedMats.push(led.material);
      }
      // Flush ENIG Gold Spring-Contact Pads inside upper seam lip (zero protruding pins!)
      const padOff = inSign * (wallThick / 2 + 0.008);
      for (const px of [-0.42, -0.14, 0.14, 0.42]) {
        const contactPad = new THREE.Mesh(
          outerDir.endsWith('Z') ? new THREE.BoxGeometry(0.075, 0.045, 0.016) : new THREE.BoxGeometry(0.016, 0.045, 0.075),
          goldMat
        );
        if (outerDir.endsWith('Z')) contactPad.position.set(px, flapH - 0.04, padOff);
        else contactPad.position.set(padOff, flapH - 0.04, px);
        g.add(contactPad);
      }
    }
    return g;
  }

  function makeKaptonFlexStrip(len, axis = 'x', inSign = 1, inOffset = 0.036) {
    // Strictly recessed on the interior hinge crease — zero cylinder or spring passes through outer solar faces!
    const hg = new THREE.Group();
    const flex = new THREE.Mesh(
      axis === 'x' ? new THREE.BoxGeometry(len, 0.016, 0.056) : new THREE.BoxGeometry(0.056, 0.016, len),
      kaptonMat
    );
    const knuckle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, len, 10),
      copperMat
    );
    if (axis === 'x') {
      knuckle.rotation.z = Math.PI / 2;
      flex.position.set(0, 0, inSign * inOffset);
      knuckle.position.set(0, 0, inSign * inOffset);
    } else {
      knuckle.rotation.x = Math.PI / 2;
      flex.position.set(inSign * inOffset, 0, 0);
      knuckle.position.set(inSign * inOffset, 0, 0);
    }
    hg.add(flex, knuckle);

    // Dual Coiled Beryllium-Copper (BeCu) Torsion Kick-Springs along interior hinge shaft
    for (const sp of [-0.58, 0.58]) {
      for (let turn = -1; turn <= 1; turn++) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12), copperMat);
        if (axis === 'x') {
          coil.rotation.y = Math.PI / 2;
          coil.position.set(sp + turn * 0.018, 0, inSign * inOffset);
        } else {
          coil.position.set(inSign * inOffset, 0, sp + turn * 0.018);
        }
        hg.add(coil);
      }
    }
    return hg;
  }

  // ---------------------------------------------------------------------------
  // 5. RAIL-GUIDED VERTICAL 2U POEM-4 DISPENSER (Pancakes stack cleanly along +Y!)
  //    All 3 cubes are 10x10cm rail-fit; POEM-4 recoils -Y while satellites exit +Y!
  // ---------------------------------------------------------------------------
  const clusterRoot = new THREE.Group();
  scene.add(clusterRoot);

  const poemDispenser = new THREE.Group();
  clusterRoot.add(poemDispenser);

  const poemStageHull = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 1.8, 28), darkCarbon);
  poemStageHull.position.y = -5.15;
  const poemGoldRing = new THREE.Mesh(new THREE.CylinderGeometry(2.14, 2.14, 0.35, 28), orangeBand);
  poemGoldRing.position.y = -4.40;
  poemDispenser.add(poemStageHull, poemGoldRing);

  // 4 Guide Rails spanning y = -4.20 to +2.42 (6.62 units) inside poemDispenser
  for (const [rx, rz] of [[-1.33, -1.33], [1.33, -1.33], [-1.33, 1.33], [1.33, 1.33]]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 6.62, 0.14), alMat);
    rail.position.set(rx, -0.89, rz);
    poemDispenser.add(rail);
  }
  const cageBasePlate = new THREE.Mesh(new THREE.BoxGeometry(2.80, 0.14, 2.80), alMat);
  cageBasePlate.position.y = -4.20;
  poemDispenser.add(cageBasePlate);

  // True 3D helical compression spring + aluminum pusher plate pressing flush under SAT-3
  const helixPts = [];
  const helixTurns = 8;
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const ang = t * helixTurns * Math.PI * 2;
    helixPts.push(new THREE.Vector3(Math.cos(ang) * 0.62, t * 0.65, Math.sin(ang) * 0.62));
  }
  const helixCurve = new THREE.CatmullRomCurve3(helixPts);
  const cageSpring = new THREE.Mesh(
    new THREE.TubeGeometry(helixCurve, 120, 0.045, 8, false),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.18 })
  );
  cageSpring.position.y = -4.12;
  poemDispenser.add(cageSpring);

  const cagePusher = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.08, 2.38), alMat);
  cagePusher.position.y = -3.47;
  poemDispenser.add(cagePusher);

  const cageDoorHinge = new THREE.Group();
  cageDoorHinge.position.set(0, 2.42, -1.34);
  poemDispenser.add(cageDoorHinge);
  const cageTopDoor = new THREE.Mesh(
    new THREE.BoxGeometry(2.76, 0.10, 2.76),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.72, roughness: 0.28 })
  );
  cageTopDoor.position.set(0, 0, 1.34);
  cageDoorHinge.add(cageTopDoor);

  // ---------------------------------------------------------------------------
  // 6. SAT-1 PRIMARY AI LEADER: RIGID FIXED-PIVOT SPLIT-COLLAR ORIGAMI
  //    ZERO moving hinge pivots! Every hinge is permanently pinned to the collar rim.
  // ---------------------------------------------------------------------------
  const sat1Root = new THREE.Group();
  clusterRoot.add(sat1Root);

  const baseOuterMat = new THREE.MeshStandardMaterial({ map: nadirTex, metalness: 0.20, roughness: 0.40 });
  const baseInnerMat = new THREE.MeshStandardMaterial({ map: pcbTex, metalness: 0.18, roughness: 0.42 });
  solarMatList.push(baseOuterMat);
  pcbMatList.push(baseInnerMat);

  const basePlate = new THREE.Mesh(
    new THREE.BoxGeometry(wallSize, wallThick, wallSize),
    [goldMat, goldMat, baseInnerMat, baseOuterMat, goldMat, goldMat]
  );
  basePlate.position.set(0, -S, 0);
  sat1Root.add(basePlate);

  // Rigid Lower Collar Skirts (Stepped: W/E inset 2.43 width, height=1.20; N/S 2.50 width, height=1.34 -> zero corner clash!)
  const innerFlapW = wallSize - wallThick; // 2.43
  const collarW = makeVerticalFlap(innerFlapW, 1.20, '-X', false); collarW.position.set(-S, -S, 0);
  const collarE = makeVerticalFlap(innerFlapW, 1.20, '+X', false); collarE.position.set(S, -S, 0);
  const collarN = makeVerticalFlap(wallSize, 1.34, '-Z', false); collarN.position.set(0, -S, -S);
  const collarS = makeVerticalFlap(wallSize, 1.34, '+Z', false); collarS.position.set(0, -S, S);
  sat1Root.add(collarN, collarW, collarE, collarS);

  for (const [cx, cz] of [[-S - 0.01, -S - 0.01], [S + 0.01, -S - 0.01], [-S - 0.01, S + 0.01], [S + 0.01, S + 0.01]]) {
    const cornerRail = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.34, 0.085), alMat);
    cornerRail.position.set(cx, -S + 0.67, cz);
    sat1Root.add(cornerRail);
  }

  const nirGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe11d48, emissive: 0x4c0519, emissiveIntensity: 0.45,
    metalness: 0.12, roughness: 0.04, reflectivity: 0.98, clearcoat: 1.0,
  });
  const rgbGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8, emissive: 0x0c4a6e, emissiveIntensity: 0.40,
    metalness: 0.12, roughness: 0.04, reflectivity: 0.98, clearcoat: 1.0,
  });

  // Arducam OV9281 1MP Global-Shutter Monochrome + 16mm Narrow-FOV M12 Telephoto Lens (lx = -0.38)
  // paired with Vishay BPW34 solar-glare inhibit photodiode bay (lx = +0.48)
  {
    const camX = -0.38;
    const camZ = 0.66;
    const camPcb = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.045, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.35 })
    );
    camPcb.position.set(camX, -S + 0.08, camZ);
    const sensorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), darkMetal);
    sensorHousing.position.set(camX, -S + 0.21, camZ);
    const topCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.06, 18), alMat);
    topCollar.position.set(camX, -S + 0.35, camZ);
    const camLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    camLed.position.set(camX - 0.16, -S + 0.12, camZ + 0.16);

    // Narrow-FOV 16mm M12 telephoto lens barrel (13.7 deg HFOV, 0.188 mrad/px for 50m-5km tracking)
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 24), alMat);
    flange.position.set(camX, -S - 0.05, camZ);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.28, 24), darkMetal);
    barrel.position.set(camX, -S - 0.20, camZ);
    const focusRing = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.022, 10, 24), goldMat);
    focusRing.rotation.x = Math.PI / 2;
    focusRing.position.set(camX, -S - 0.30, camZ);
    const lensGlass = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 16), rgbGlassMat);
    lensGlass.scale.set(1, 0.55, 1);
    lensGlass.position.set(camX, -S - 0.35, camZ);

    // 22-pin-to-15-pin MIPI CSI-2 FFC ribbon plugging straight into RPi CM5 carrier
    const csiCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(camX, -S + 0.11, camZ - 0.22),
      new THREE.Vector3(camX * 0.85, -S + 0.36, 0.46),
      new THREE.Vector3(camX * 0.65, -S + 0.60, 0.34),
    ]);
    const csiRibbon = new THREE.Mesh(
      new THREE.TubeGeometry(csiCurve, 16, 0.028, 4, false),
      kaptonMat
    );

    // Adjacent Vishay BPW34 PIN photodiode solar-glare inhibit sensor
    const bpwBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.04, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
    );
    bpwBoard.position.set(0.48, -S + 0.08, camZ);
    const bpwDiode = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.14), glassMat);
    bpwDiode.position.set(0.48, -S - 0.05, camZ);
    sat1Root.add(camPcb, sensorHousing, topCollar, camLed, flange, barrel, focusRing, lensGlass, csiRibbon, bpwBoard, bpwDiode);
  }

  // Narrow-FOV 13.7 deg RSO/debris tracking frustum (converges cleanly on tracked resident object)
  const frustumVerts = new Float32Array([
    -0.38, -S - 0.36, 0.66,  -3.2, -30.5, -2.6,
    -0.38, -S - 0.36, 0.66,   2.4, -30.5, -2.6,
    -0.38, -S - 0.36, 0.66,   2.4, -30.5,  2.6,
    -0.38, -S - 0.36, 0.66,  -3.2, -30.5,  2.6,
    -3.2, -30.5, -2.6,   2.4, -30.5, -2.6,
     2.4, -30.5, -2.6,   2.4, -30.5,  2.6,
     2.4, -30.5,  2.6,  -3.2, -30.5,  2.6,
    -3.2, -30.5,  2.6,  -3.2, -30.5, -2.6,
  ]);
  const frustumGeo = new THREE.BufferGeometry();
  frustumGeo.setAttribute('position', new THREE.BufferAttribute(frustumVerts, 3));
  const frustumMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 });
  const fovFrustum = new THREE.LineSegments(frustumGeo, frustumMat);
  sat1Root.add(fovFrustum);

  // Orbiting sunlit aluminum orbital-debris target tracked in Ch.5 (50 m - 5 km NETRA gap)
  const debrisTarget = new THREE.Group();
  const debrisCore = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.42, 0),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.25 })
  );
  const debrisPlate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.35), alMat);
  debrisPlate.rotation.z = 0.45;
  debrisTarget.add(debrisCore, debrisPlate);
  debrisTarget.position.set(-0.4, -14.5, 0.4);
  sat1Root.add(debrisTarget);

  const mliLiner = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.02, 2.26), kaptonMat);
  mliLiner.position.set(0, -S + 0.05, 0);
  sat1Root.add(mliLiner);

  // 2S1P Panasonic NCR18650GA (23.8 Wh) Kapton-insulated Li-Ion pack + SmartElex TMP117 (<0 C charge-inhibit)
  const batteryPackGroup = new THREE.Group();
  batteryPackGroup.position.set(0, -S + 0.22, -0.82);
  sat1Root.add(batteryPackGroup);
  for (const bx of [-0.42, 0.42]) {
    const cell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.145, 0.96, 18),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.28 })
    );
    cell.rotation.z = Math.PI / 2;
    cell.position.set(bx, 0.10, 0);
    cell.castShadow = true;
    const capPos = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 14), alMat);
    capPos.rotation.z = Math.PI / 2;
    capPos.position.set(bx + 0.49, 0.10, 0);
    const capNeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 14), alMat);
    capNeg.rotation.z = Math.PI / 2;
    capNeg.position.set(bx - 0.49, 0.10, 0);
    const kapWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.152, 0.38, 16), kaptonMat);
    kapWrap.rotation.z = Math.PI / 2;
    kapWrap.position.copy(cell.position);
    batteryPackGroup.add(cell, capPos, capNeg, kapWrap);
  }
  // SmartElex TMP117 +/-0.1 C sensor feeding BQ24650 < 0 C battery charge-inhibit
  const tmp117 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.20), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 }));
  tmp117.position.set(0, 0.28, 0);
  batteryPackGroup.add(tmp117);

  // Stacked Raspberry Pi CM5 8GB + Hailo-8 M.2 (26 TOPS) over Dry Panasonic PGS Graphite Sheet
  const computeCarrier = new THREE.Group();
  computeCarrier.position.set(0, -S + 0.62, -0.04);
  sat1Root.add(computeCarrier);
  const computeSom = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.11, 0.88),
    new THREE.MeshStandardMaterial({ map: computeTex, metalness: 0.45, roughness: 0.30 })
  );
  computeSom.castShadow = true;
  computeSom.receiveShadow = true;
  computeCarrier.add(computeSom);
  // Dry Panasonic PGS pyrolytic graphite sheet (<0.7 C burst thermal rise) + Cu bus strap
  const pgsSheet = new THREE.Mesh(
    new THREE.BoxGeometry(1.30, 0.025, 0.82),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.22 })
  );
  pgsSheet.position.set(0, 0.068, 0);
  computeCarrier.add(pgsSheet);
  const heatPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.32, 12), copperMat);
  heatPipe.rotation.z = Math.PI / 2;
  heatPipe.position.set(0, 0.09, -0.22);
  computeCarrier.add(heatPipe);
  for (const [sx, sz] of [[-0.58, -0.34], [0.58, -0.34], [-0.58, 0.34], [0.58, 0.34]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.56, 10), goldMat);
    post.position.set(sx, -0.28, sz);
    computeCarrier.add(post);
  }
  const gradedZGroup = new THREE.Group();
  gradedZGroup.position.set(0, 0.17, 0);
  const gzAl = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.035, 0.94), alMat); gzAl.position.y = 0.05;
  const gzCu = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.025, 0.90), copperMat); gzCu.position.y = 0.025;
  const gzHdpe = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.03, 0.86), hdpeMat);
  gradedZGroup.add(gzAl, gzCu, gzHdpe);
  computeCarrier.add(gradedZGroup);

  // SX1268 E22-400 TCXO (436.5 MHz) RF Can + TI BQ24650 2S MPPT / TPS25982 eFuse + BNO085 IMU
  const sx1268Can = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.34), alMat);
  sx1268Can.position.set(S - 0.06, -S + 0.92, -0.52);
  const bnoImu = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.24), new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.38 }));
  bnoImu.position.set(S - 0.06, -S + 0.92, 0.52);
  sat1Root.add(sx1268Can, bnoImu);

  for (let i = 0; i < 3; i++) {
    const mcu = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.24), darkMetal);
    mcu.position.set(-S + 0.06, -S + 0.65, -0.55 + i * 0.55);
    sat1Root.add(mcu);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    led.position.set(-S + 0.09, -S + 0.82, -0.55 + i * 0.55);
    sat1Root.add(led);
    tmrLeds.push(led);
  }

  const bdotCoilMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.9, roughness: 0.2, emissive: 0xf59e0b, emissiveIntensity: 0 });
  const bdotCoil = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.024, 6, 4), bdotCoilMat);
  bdotCoil.rotation.y = Math.PI / 2;
  bdotCoil.rotation.x = Math.PI / 4;
  bdotCoil.position.set(S - 0.06, -S + 0.62, 0);
  sat1Root.add(bdotCoil);

  const burnWire1Mat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xf97316, emissiveIntensity: 0.2 });
  const burnWire2Mat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf97316, emissiveIntensity: 0.2 });
  const bw1Bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.48, 10), burnWire1Mat);
  bw1Bar.rotation.z = Math.PI / 2;
  bw1Bar.position.set(0, 0.16, 0);
  const dyneemaMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const cordNorthPivot = new THREE.Group();
  cordNorthPivot.position.set(0, 0.17, -1.25);
  const cordNorthHalf = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.25, 8), dyneemaMat);
  cordNorthHalf.rotation.x = Math.PI / 2;
  cordNorthHalf.position.z = 0.625;
  cordNorthPivot.add(cordNorthHalf);

  const cordSouthPivot = new THREE.Group();
  cordSouthPivot.position.set(0, 0.17, 1.25);
  const cordSouthHalf = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.25, 8), dyneemaMat);
  cordSouthHalf.rotation.x = Math.PI / 2;
  cordSouthHalf.position.z = -0.625;
  cordSouthPivot.add(cordSouthHalf);
  sat1Root.add(bw1Bar, cordNorthPivot, cordSouthPivot);

  // FIXED HINGE PIVOTS (zero runtime position change, flush seam geometry, recessed inner hinges!):
  // West & East fixed at y = -0.05 (flap height = 1.23 -> reaches y = +1.18 flush against half-lid underside!)
  const westFlapHinge = new THREE.Group(); westFlapHinge.position.set(-S, -0.05, 0);
  westFlapHinge.add(makeKaptonFlexStrip(1.9, 'z', 1, 0.036)); sat1Root.add(westFlapHinge);
  const westFlap = makeVerticalFlap(innerFlapW, 1.23, '-X', true); westFlapHinge.add(westFlap);

  const eastFlapHinge = new THREE.Group(); eastFlapHinge.position.set(S, -0.05, 0);
  eastFlapHinge.add(makeKaptonFlexStrip(1.9, 'z', -1, 0.036)); sat1Root.add(eastFlapHinge);
  const eastFlap = makeVerticalFlap(innerFlapW, 1.23, '+X', true); eastFlapHinge.add(eastFlap);

  // North & South fixed at y = +0.09 (14mm stepped above W/E! flap height = 1.16 -> reaches exact y = +1.25 cube top!)
  const northFlapHinge = new THREE.Group(); northFlapHinge.position.set(0, 0.09, -S);
  northFlapHinge.add(makeKaptonFlexStrip(1.9, 'x', 1, 0.036)); sat1Root.add(northFlapHinge);
  const northFlap = makeVerticalFlap(wallSize, 1.16, '-Z', true); northFlapHinge.add(northFlap);

  const southFlapHinge = new THREE.Group(); southFlapHinge.position.set(0, 0.09, S);
  southFlapHinge.add(makeKaptonFlexStrip(1.9, 'x', -1, 0.036)); sat1Root.add(southFlapHinge);
  const southFlap = makeVerticalFlap(wallSize, 1.16, '+Z', true); southFlapHinge.add(southFlap);

  // Dual Symmetric Half-Lids anchored flush on N/S inner edge (z = ±0.035, y = 1.125 -> seats flush onto W/E + center z=0!)
  const lidW = 2.43;
  const lidLen = 1.215;
  const northLidHinge = new THREE.Group(); northLidHinge.position.set(0, 1.125, 0.035);
  northLidHinge.add(makeKaptonFlexStrip(1.9, 'x', 1, 0.018)); northFlap.add(northLidHinge);
  const northHalfLid = makeVerticalFlap(lidW, lidLen, '-Z', true); northLidHinge.add(northHalfLid);

  const southLidHinge = new THREE.Group(); southLidHinge.position.set(0, 1.125, -0.035);
  southLidHinge.add(makeKaptonFlexStrip(1.9, 'x', -1, 0.018)); southFlap.add(southLidHinge);
  const southHalfLid = makeVerticalFlap(lidW, lidLen, '+Z', true); southLidHinge.add(southHalfLid);

  const bw2Node = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), burnWire2Mat);
  bw2Node.position.set(0, 1.125, 0.035);
  northFlap.add(bw2Node);

  // Interior inspection light for Screen 5 Cutaway
  const interiorLight = new THREE.PointLight(0xe0f2fe, 0, 7.5);
  interiorLight.position.set(0.55, 0.45, 1.15);
  sat1Root.add(interiorLight);

  // Shared Real Tape-Spring 433 MHz Whip Assembly (Concentric Coil Bezel + Burn-Wire #3 + 14-Seg Cantilever Blade)
  const burnWire3Mat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf97316, emissiveIntensity: 0.2 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  function buildWhipAssembly(parentLid, originZ = -0.055) {
    const smaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.11, 14), goldMat);
    smaBase.rotation.x = Math.PI / 2;
    smaBase.position.set(0.76, 0.86, originZ);
    parentLid.add(smaBase);

    // Anodized perimeter coil housing bezel wall (keeps 1.52 coiled turns nested flush on roof)
    const whipCupRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.024, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.70 })
    );
    whipCupRing.position.set(0.76, 0.86, originZ - 0.01);
    parentLid.add(whipCupRing);

    const bw3Node = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), burnWire3Mat);
    bw3Node.position.set(0.76, 1.07, originZ - 0.032);
    const bw3Strap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.016), strapMat);
    bw3Strap.position.set(0.76, 0.86, originZ - 0.036);
    parentLid.add(bw3Node, bw3Strap);

    const whipRoot = new THREE.Group();
    whipRoot.position.set(0.76, 0.86, originZ - 0.026);
    parentLid.add(whipRoot);

    const segments = [];
    let parentJoint = whipRoot;
    const segLen = 0.145;
    for (let s = 0; s < 14; s++) {
      const joint = new THREE.Group();
      if (s > 0) joint.position.set(0, 0, -segLen);
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.042 - s * 0.0018, 0.010, segLen),
        alMat
      );
      blade.position.set(0, 0, -segLen / 2);
      joint.add(blade);
      parentJoint.add(joint);
      segments.push(joint);
      parentJoint = joint;
    }
    return { whipRoot, segments, bw3Strap, bw3Node };
  }

  function updateWhipAssembly(whipObj, whipTau, bwGlow) {
    whipObj.bw3Strap.visible = whipTau <= 0;
    whipObj.bw3Node.visible = whipTau <= 0.4;
    if (bwGlow !== null) burnWire3Mat.emissiveIntensity = bwGlow * 4.8;

    // 1. Base hinge snaps from flat-stowed roof plane (PI/2) upright to zenith (0) in 0.18s!
    const baseProg = THREE.MathUtils.clamp(whipTau / 0.18, 0, 1);
    const baseEase = 1.0 - Math.pow(1.0 - baseProg, 2.2);
    const baseKick = whipTau > 0.18 ? Math.sin((whipTau - 0.18) * 18.0) * Math.exp(-(whipTau - 0.18) * 1.25) * 0.11 : 0;
    whipObj.whipRoot.rotation.x = THREE.MathUtils.lerp(Math.PI / 2, 0, baseEase) + baseKick;

    // 2. Propagating stored-strain uncoil wave (root s=0 -> tip s=13) + Euler-Bernoulli 0g cantilever ring-down!
    whipObj.segments.forEach((seg, s) => {
      const segStart = s * 0.022;
      const segTau = Math.max(0, whipTau - segStart);
      const segProg = THREE.MathUtils.clamp(segTau / 0.17, 0, 1);
      // Accelerates briskly as buckled radius snaps open into straight C-channel profile
      const coilRem = (1.0 - segProg * segProg) * 0.68;
      // Vacuum cantilever bending: 1st fundamental mode (~2.9 Hz) + tip whipping 2nd overtone
      const tRing = Math.max(0, segTau - 0.17);
      const mode1 = tRing > 0 ? Math.sin(tRing * 18.0) * Math.exp(-tRing * 1.15) * 0.088 : 0;
      const mode2 = tRing > 0 ? Math.sin(tRing * 44.0 - s * 0.25) * Math.exp(-tRing * 3.6) * 0.032 : 0;
      const modalWeight = (1.0 - s / 16.0);
      seg.rotation.y = coilRem;
      seg.rotation.x = (mode1 * modalWeight + mode2);
    });
  }

  const sat1Whip = buildWhipAssembly(northHalfLid);
  const whipRoot = sat1Whip.whipRoot;

  // ---------------------------------------------------------------------------
  // 7. TWO FULL-WIDTH (10x10 cm) COMPANION CUBES (SAT-2 & SAT-3) RIDING SAME RAILS
  // ---------------------------------------------------------------------------
  function buildCompanionSat() {
    const root = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(wallSize, wallThick, wallSize),
      [goldMat, goldMat, baseInnerMat, baseInnerMat, goldMat, goldMat]
    );
    base.position.set(0, -S, 0);
    root.add(base);

    const cW = makeVerticalFlap(innerFlapW, 1.20, '-X', false); cW.position.set(-S, -S, 0);
    const cE = makeVerticalFlap(innerFlapW, 1.20, '+X', false); cE.position.set(S, -S, 0);
    const cN = makeVerticalFlap(wallSize, 1.34, '-Z', false); cN.position.set(0, -S, -S);
    const cS = makeVerticalFlap(wallSize, 1.34, '+Z', false); cS.position.set(0, -S, S);
    root.add(cN, cW, cE, cS);

    for (const bx of [-0.36, 0.36]) {
      const cell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.84, 14),
        new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.45, roughness: 0.32 })
      );
      cell.rotation.z = Math.PI / 2;
      cell.position.set(bx, -S + 0.22, -0.25);
      root.add(cell);
    }
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.8), darkMetal);
    pcb.position.set(0, -S + 0.22, 0.35);
    root.add(pcb);

    const wH = new THREE.Group(); wH.position.set(-S, -0.05, 0); wH.add(makeKaptonFlexStrip(1.9, 'z', 1, 0.036)); root.add(wH);
    wH.add(makeVerticalFlap(innerFlapW, 1.23, '-X', false));

    const eH = new THREE.Group(); eH.position.set(S, -0.05, 0); eH.add(makeKaptonFlexStrip(1.9, 'z', -1, 0.036)); root.add(eH);
    eH.add(makeVerticalFlap(innerFlapW, 1.23, '+X', false));

    const nH = new THREE.Group(); nH.position.set(0, 0.09, -S); nH.add(makeKaptonFlexStrip(1.9, 'x', 1, 0.036)); root.add(nH);
    const nF = makeVerticalFlap(wallSize, 1.16, '-Z', false); nH.add(nF);

    const sH = new THREE.Group(); sH.position.set(0, 0.09, S); sH.add(makeKaptonFlexStrip(1.9, 'x', -1, 0.036)); root.add(sH);
    const sF = makeVerticalFlap(wallSize, 1.16, '+Z', false); sH.add(sF);

    const nLH = new THREE.Group(); nLH.position.set(0, 1.125, 0.035); nLH.add(makeKaptonFlexStrip(1.9, 'x', 1, 0.018)); nF.add(nLH);
    const nHL = makeVerticalFlap(lidW, lidLen, '-Z', false); nLH.add(nHL);

    const sLH = new THREE.Group(); sLH.position.set(0, 1.125, -0.035); sLH.add(makeKaptonFlexStrip(1.9, 'x', -1, 0.018)); sF.add(sLH);
    const sHL = makeVerticalFlap(lidW, lidLen, '+Z', false); sLH.add(sHL);

    const whip = buildWhipAssembly(nHL);

    return { root, wH, eH, nH, sH, nLH, sLH, whip };
  }

  const sat2 = buildCompanionSat();
  const sat3 = buildCompanionSat();
  clusterRoot.add(sat2.root, sat3.root);

  // Subtle Clean 433 MHz LoRa RF Link Vectors + Telemetry Packet Dot
  const rfLineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 });
  const rfLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(),
  ]);
  const rfCrossLinkLine = new THREE.Line(rfLineGeo, rfLineMat);
  scene.add(rfCrossLinkLine);

  const rfPacketDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
  );
  scene.add(rfPacketDot);

  // ---------------------------------------------------------------------------
  // 8. SOLAR FLARE CME PARTICLE STREAKS
  // ---------------------------------------------------------------------------
  const flareGroup = new THREE.Group();
  scene.add(flareGroup);
  const flareCount = 360;
  const flareGeo = new THREE.BufferGeometry();
  const flarePos = new Float32Array(flareCount * 3);
  for (let i = 0; i < flareCount; i++) {
    flarePos[i * 3] = (Math.random() - 0.5) * 20;
    flarePos[i * 3 + 1] = (Math.random() - 0.5) * 14;
    flarePos[i * 3 + 2] = (Math.random() - 0.5) * 20;
  }
  flareGeo.setAttribute('position', new THREE.BufferAttribute(flarePos, 3));
  const flareParticles = new THREE.Points(
    flareGeo,
    new THREE.PointsMaterial({ color: 0xfb923c, size: 0.16, transparent: true, opacity: 0, blending: THREE.AdditiveBlending })
  );
  flareGroup.add(flareParticles);

  const gzFlashMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 });
  const gzFlashOverlay = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.02, 0.98), gzFlashMat);
  gzFlashOverlay.position.y = 0.08;
  gradedZGroup.add(gzFlashOverlay);

  // ---------------------------------------------------------------------------
  // 9. HOTSPOT WORLD ANCHORS
  // ---------------------------------------------------------------------------
  const anchors = {
    pslv: new THREE.Object3D(),
    dispenser: new THREE.Object3D(),
    origami: new THREE.Object3D(),
    epm: new THREE.Object3D(),
    compute: new THREE.Object3D(),
    cameras: new THREE.Object3D(),
    lora: new THREE.Object3D(),
    gradedZ: new THREE.Object3D(),
  };
  anchors.pslv.position.set(0, 10, 0);
  rocketBody.add(anchors.pslv);
  anchors.dispenser.position.set(0, 16.0, 0);
  upperStageGroup.add(anchors.dispenser);
  anchors.origami.position.set(-1.35, 0.35, 0.8);
  sat1Root.add(anchors.origami);
  anchors.epm.position.set(1.2, 1.25, 0.0);
  sat1Root.add(anchors.epm);
  anchors.compute.position.set(0, -S + 0.65, -0.04);
  sat1Root.add(anchors.compute);
  anchors.cameras.position.set(0, -S - 0.28, 0.66);
  sat1Root.add(anchors.cameras);
  anchors.lora.position.set(0.76, 0.86, -1.9);
  northHalfLid.add(anchors.lora);
  anchors.gradedZ.position.set(0, -S + 0.88, -0.04);
  sat1Root.add(anchors.gradedZ);

  // Strictly PURE ROTATIONAL KINEMATICS on Fixed Hinges with individual ballistic spring-latch timing!
  function applyPureRotationalOrigami(wH, eH, nH, sH, nLH, sLH, wP, eP, nP, sP, nLP, sLP, cutOpen = 0) {
    nH.rotation.x = THREE.MathUtils.lerp(Math.PI / 2, 0, nP);
    sH.rotation.x = THREE.MathUtils.lerp(-Math.PI / 2, 0, sP) + cutOpen * 1.48;

    wH.rotation.z = THREE.MathUtils.lerp(-Math.PI / 2, 0, wP);
    eH.rotation.z = THREE.MathUtils.lerp(Math.PI / 2, 0, eP) - cutOpen * 1.28;

    nLH.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.96, Math.PI / 2, nLP);
    sLH.rotation.x = THREE.MathUtils.lerp(-Math.PI * 0.96, -Math.PI / 2, sLP) - cutOpen * 0.55;
  }

  function smoothstep_local(x, e0, e1) {
    const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  // ---------------------------------------------------------------------------
  // 10. REAL-TIME KINEMATIC, ORBITAL & ECLIPSE UPDATE
  // ---------------------------------------------------------------------------
  function update(st, elapsedSec, camera, controls, exploreMode) {
    earthMesh.rotation.y = -2.97 + st.time * 0.0042;
    cloudMesh.rotation.y = -2.94 + st.time * 0.0058;

    earthGroup.visible = st.altKm > 12;
    padGroup.visible = st.altKm < 26;
    rocketRoot.visible = st.time < 20.6;

    const inSpace = st.altKm > 85;
    const sunStrength = st.eclipseActive ? 0.06 : (inSpace ? 4.4 : 3.4);
    sunLight.intensity += (sunStrength - sunLight.intensity) * 0.08;
    earthBounce.intensity += ((st.eclipseActive ? 0.14 : 0.95) - earthBounce.intensity) * 0.08;
    hemiLight.intensity += ((st.eclipseActive ? 0.06 : inSpace ? 0.16 : 0.62) - hemiLight.intensity) * 0.08;

    const eclipseTarget = st.eclipseActive ? 1.0 : 0.0;
    earthUniforms.uEclipse.value += (eclipseTarget - earthUniforms.uEclipse.value) * 0.08;
    cloudUniforms.uEclipse.value = earthUniforms.uEclipse.value;
    atmoUniforms.uEclipse.value = earthUniforms.uEclipse.value;
    sunGroup.visible = !st.eclipseActive;

    const skySpaceMix = THREE.MathUtils.clamp((st.altKm - 8) / 85, 0, 1);
    scene.background = new THREE.Color(st.eclipseActive ? 0x01030a : 0x4b8cc4).lerp(
      new THREE.Color(0x010309),
      st.eclipseActive ? 1.0 : skySpaceMix
    );
    starField.visible = skySpaceMix > 0.12 || st.eclipseActive;

    // Beacon blink on SDSC SHAR lightning mast + Retracting Umbilical Swing Arms
    beaconMat.color.setHex(Math.sin(elapsedSec * 5.0) > 0 ? 0xff2222 : 0x450a0a);
    const armRetract = smoothstep_local(st.time, 0.0, 1.55);
    swingArms.forEach((arm, idx) => {
      arm.rotation.y = -armRetract * (1.35 + idx * 0.06);
    });

    if (st.time < 20.6) {
      const p = st.time / 20.0;
      const yLift = 72.0 * Math.pow(Math.min(p, 1.0), 1.55);
      const xDrift = 36.0 * Math.pow(Math.max(0, st.time - 1.6) / 18.4, 2.15);
      rocketRoot.position.set(xDrift, yLift, 0);
      rocketRoot.rotation.set(0, 0, -THREE.MathUtils.degToRad(90 - st.pitchDeg));
      padGroup.position.set(0, -yLift * 0.03, 0);

      // Flame trench sideways water-deluge exhaust steam billows at liftoff
      smokeSprites.forEach((sp, i) => {
        const active = st.time > 0.15 && st.time < 6.0;
        sp.visible = active;
        if (active) {
          const prog = (elapsedSec * 0.95 + sp.userData.seed) % 1;
          const trenchSide = sp.userData.dir;
          sp.position.set(
            trenchSide * (2.2 + prog * 19.5),
            1.1 + Math.pow(prog, 1.6) * 4.8,
            Math.sin(i * 1.7) * (0.9 + prog * 2.8)
          );
          sp.scale.setScalar(2.6 + prog * 7.5);
          sp.material.opacity = (1 - prog) * 0.62 * (1 - st.time / 6.0);
        }
      });
    }

    maxQCone.material.opacity = st.time < 13.0 ? THREE.MathUtils.clamp(st.qKpa / 38.4, 0, 1) * 0.28 : 0;
    maxQCone.visible = maxQCone.material.opacity > 0.02;

    strapOns.forEach((sg) => {
      const a = sg.userData.angle;
      const sep = st.strapOnSep;
      sg.position.set(Math.cos(a) * (1.25 + sep * 4.8), -sep * 6.8, Math.sin(a) * (1.25 + sep * 4.8));
      sg.rotation.z = sep * 0.8 * Math.cos(a);
      sg.visible = st.time < 13.0;
    });

    stage1Group.position.y = -st.stage1Sep * 18.0;
    stage1Group.visible = st.time < 15.2;

    fairingLeft.position.set(-st.fairingSep * 5.2, st.fairingSep * 2.2, 0);
    fairingLeft.rotation.z = st.fairingSep * 0.65;
    fairingRight.position.set(st.fairingSep * 5.2, st.fairingSep * 2.2, 0);
    fairingRight.rotation.z = -st.fairingSep * 0.65;
    fairingLeft.visible = st.time < 19.6;
    fairingRight.visible = st.time < 19.6;

    const ps1Burn = st.time > 0.2 && st.stage1Sep < 0.45;
    const ps2Burn = st.stage1Sep >= 0.35 && st.time < 19.6;
    plumeCore.visible = ps1Burn;
    plumeSprite.visible = ps1Burn;
    ps2Plume.visible = ps2Burn;
    nozzleGlowMat.emissiveIntensity = ps1Burn ? 1.85 : 0.0;
    if (ps1Burn || ps2Burn) {
      const flicker = 0.90 + Math.sin(elapsedSec * 42) * 0.12;
      const spread = st.plumeSpread;
      plumeUniforms.uTime.value = elapsedSec;
      plumeUniforms.uSpread.value = spread;
      plumeCore.scale.set(flicker * (0.85 + spread * 0.22), 0.92 + Math.cos(elapsedSec * 36) * 0.14, flicker * (0.85 + spread * 0.22));
      plumeSprite.scale.set(6.5 * flicker * (0.82 + spread * 0.24), 10.5 * flicker, 1);
      ps2Plume.scale.set(flicker * 1.1, 0.95 + Math.cos(elapsedSec * 30) * 0.12, flicker * 1.1);
    }

    // Seamless Handover -> True Rail-Guided Axial Ejection (+Y exit propelled flush by spring-driven pusher plate)
    if (st.time < 20.5) {
      clusterRoot.visible = st.time > 14.5;
      const wp = new THREE.Vector3();
      anchors.dispenser.getWorldPosition(wp);
      clusterRoot.position.copy(wp);
      clusterRoot.quaternion.copy(rocketRoot.quaternion);
      clusterRoot.scale.setScalar(0.32);
      poemDispenser.visible = false;
    } else {
      clusterRoot.visible = true;
      clusterRoot.scale.setScalar(THREE.MathUtils.lerp(0.32, 1.0, smoothstep_local(st.time, 20.5, 21.8)));
      clusterRoot.position.set(0, 0, 0);

      const ejTilt = THREE.MathUtils.lerp(-0.42, 0, smoothstep_local(st.time, 25.0, 27.2));
      clusterRoot.quaternion.setFromEuler(new THREE.Euler(0, 0, ejTilt));

      // POEM-4 Dispenser starts around the 3-pancake stack and smoothly drifts -Y out of view
      poemDispenser.visible = st.time < 34.0;
      poemDispenser.position.set(0, -1.0 - st.sat1DistFromPoem, 0);
      cageDoorHinge.rotation.x = -st.poemDoorOpen * 1.95;

      cagePusher.position.y = st.cagePushPos;
      const springLen = st.cagePushPos - (-4.12);
      cageSpring.scale.y = Math.max(0.4, springLen / 0.65);
    }

    // SAT-1 centered at LVLH with realistic Newton 3rd-law chassis recoil & staggered spring reaction jolts!
    sat1Root.position.set(0, st.chassisRecoilY, 0);
    sat1Root.rotation.set(
      st.spinX + st.snapJolt + st.whipReaction,
      THREE.MathUtils.lerp(0.08 * Math.sin(elapsedSec * 0.35), 0.16, st.cutaway),
      st.spinZ + st.snapRollJolt - st.whipReaction * 0.65
    );
    bdotCoilMat.emissiveIntensity = st.bdotActive ? (1.2 + 0.8 * Math.sin(elapsedSec * 8)) : 0.0;
    interiorLight.intensity = st.cutaway * 2.5;
    gradedZGroup.position.y = 0.17 + st.cutaway * 0.24;

    // SAT-2 & SAT-3 start flat-stacked inside rails, ride out pushed by cagePusher, then drift into trailing swarm slots
    const formBlend2 = smoothstep_local(st.time, 27.4, 46.0);
    const axialY2 = -1.60 - st.sat1DistFromPoem + st.sat2DistFromPoem;
    sat2.root.position.set(
      THREE.MathUtils.lerp(0, -5.2, formBlend2),
      THREE.MathUtils.lerp(axialY2, 1.05, formBlend2),
      THREE.MathUtils.lerp(0, -4.0, formBlend2)
    );
    sat2.root.scale.setScalar(THREE.MathUtils.lerp(1.0, 0.84, formBlend2));
    sat2.root.rotation.set(st.spinX * 0.65 * st.sat2Free, 0, st.spinZ * 0.55 * st.sat2Free);

    const formBlend3 = smoothstep_local(st.time, 28.4, 46.0);
    const axialY3 = -3.10 - st.sat1DistFromPoem + st.sat3DistFromPoem;
    sat3.root.position.set(
      THREE.MathUtils.lerp(0, -9.2, formBlend3),
      THREE.MathUtils.lerp(axialY3, 1.70, formBlend3),
      THREE.MathUtils.lerp(0, -7.0, formBlend3)
    );
    sat3.root.scale.setScalar(THREE.MathUtils.lerp(1.0, 0.84, formBlend3));
    sat3.root.rotation.set(-st.spinX * 0.50 * st.sat3Free, 0, st.spinZ * 0.60 * st.sat3Free);

    // Pure Fixed-Pivot Split-Collar Origami Pose with staggered BeCu spring-latch + bevel rebound!
    applyPureRotationalOrigami(
      westFlapHinge, eastFlapHinge, northFlapHinge, southFlapHinge, northLidHinge, southLidHinge,
      st.wProg, st.eProg, st.nProg, st.sProg, st.nLidProg, st.sLidProg, st.cutaway
    );
    collarS.position.y = -S - st.cutaway * 1.45;
    collarS.visible = st.cutaway < 0.82;
    collarE.position.y = -S - st.cutaway * 1.45;
    collarE.visible = st.cutaway < 0.82;

    bw1Bar.visible = !st.clamp1Released;
    const cw = st.cordWhipProgress;
    cordNorthPivot.visible = cw < 0.98;
    cordSouthPivot.visible = cw < 0.98;
    cordNorthPivot.rotation.x = cw * 1.95;
    cordSouthPivot.rotation.x = -cw * 1.95;
    burnWire1Mat.emissiveIntensity = st.burnWire1Glow * 4.5;
    bw2Node.visible = st.lidProgress < 0.25;
    burnWire2Mat.emissiveIntensity = st.burnWire2Glow * 4.5;

    applyPureRotationalOrigami(
      sat2.wH, sat2.eH, sat2.nH, sat2.sH, sat2.nLH, sat2.sLH,
      st.comp2We, st.comp2We, st.comp2Ns, st.comp2Ns, st.comp2Lid, st.comp2Lid, 0
    );
    applyPureRotationalOrigami(
      sat3.wH, sat3.eH, sat3.nH, sat3.sH, sat3.nLH, sat3.sLH,
      st.comp3We, st.comp3We, st.comp3Ns, st.comp3Ns, st.comp3Lid, st.comp3Lid, 0
    );

    // Stored-strain coiled 433 MHz steel tape-spring whips: Burn-Wire #3 cut -> propagating wave snap -> 0g cantilever ring-down!
    updateWhipAssembly(sat1Whip, st.whipTau1, st.burnWire3Glow);
    updateWhipAssembly(sat2.whip, st.whipTau2, null);
    updateWhipAssembly(sat3.whip, st.whipTau3, null);

    const pulse = Math.max(st.epmPulseSide, st.epmPulseCap);
    epmGlowMats.forEach((m) => { m.opacity = pulse * 0.85; });
    hallLedMats.forEach((m) => { m.color.setHex(st.epmLocked ? 0x22c55e : st.sideHallVerified ? 0x38bdf8 : 0xf59e0b); });

    solarMatList.forEach((m, idx) => {
      if (st.manualThermal) {
        m.emissive.setHex(st.eclipseActive ? 0x1d4ed8 : (idx === 0 ? 0x0ea5e9 : 0xea580c));
        m.emissiveIntensity = st.eclipseActive ? 0.55 : (idx === 0 ? 0.50 : 0.65);
      } else {
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      }
      m.transparent = false;
      m.opacity = 1.0;
    });
    pcbMatList.forEach((m) => { m.transparent = false; m.opacity = 1.0; });

    fovFrustum.visible = st.scanActive || st.taskMigrated;
    frustumMat.opacity = (st.scanActive || st.taskMigrated) ? (0.48 + 0.16 * Math.sin(elapsedSec * 4.0)) : 0;
    debrisTarget.visible = st.time >= 48.0;
    debrisTarget.rotation.set(elapsedSec * 0.85, elapsedSec * 1.15, elapsedSec * 0.4);
    debrisTarget.position.set(
      -0.38 + Math.sin(elapsedSec * 0.65) * 1.1,
      -13.5 + Math.cos(elapsedSec * 0.4) * 0.6,
      0.2 + Math.cos(elapsedSec * 0.55) * 0.9
    );

    const rfOn = st.epmLocked && st.time >= 42.0;
    const p1 = new THREE.Vector3();
    const p2 = new THREE.Vector3();
    const p3 = new THREE.Vector3();
    const pGnd = new THREE.Vector3(-2.4, -31.5, -4.0);
    anchors.lora.getWorldPosition(p1);
    sat2.root.getWorldPosition(p2);
    sat3.root.getWorldPosition(p3);

    rfCrossLinkLine.visible = rfOn;
    rfPacketDot.visible = rfOn;
    if (rfOn) {
      const posAttr = rfLineGeo.attributes.position;
      posAttr.setXYZ(0, p1.x, p1.y, p1.z);
      posAttr.setXYZ(1, p2.x, p2.y + 1.2, p2.z);
      posAttr.setXYZ(2, p3.x, p3.y + 1.2, p3.z);
      posAttr.setXYZ(3, pGnd.x, pGnd.y, pGnd.z);
      posAttr.needsUpdate = true;
      // Highlight SX1268 436.5 MHz task-migration link in amber when fault/flare triggers offload to SAT-2/SAT-3
      rfLineMat.color.setHex(st.taskMigrated ? 0xfbbf24 : 0x38bdf8);
      rfLineMat.opacity = st.taskMigrated ? 0.78 : 0.42;

      const u = (elapsedSec * (st.taskMigrated ? 1.2 : 0.55)) % 1;
      rfPacketDot.material.color.setHex(st.taskMigrated ? 0xf59e0b : 0x7dd3fc);
      rfPacketDot.position.lerpVectors(p1, u < 0.5 ? p2 : pGnd, u < 0.5 ? u * 2 : (u - 0.5) * 2);
    }

    tmrLeds.forEach((led, idx) => {
      const blink = 0.5 + 0.5 * Math.sin(elapsedSec * 6 + idx * 1.4);
      led.material.color.setHex(st.safeStormMode ? 0xf59e0b : 0x22c55e);
      led.scale.setScalar(0.8 + blink * 0.4);
    });

    flareParticles.material.opacity = st.flareActive * 0.85;
    gzFlashMat.opacity = st.flareActive * (0.22 + 0.12 * Math.sin(elapsedSec * 10));
    if (st.flareActive > 0.05) {
      const arr = flareGeo.attributes.position.array;
      for (let i = 0; i < flareCount; i++) {
        arr[i * 3] -= 0.42;
        arr[i * 3 + 1] -= 0.22;
        if (arr[i * 3] < -10) arr[i * 3] = 10;
        if (arr[i * 3 + 1] < -7) arr[i * 3 + 1] = 7;
      }
      flareGeo.attributes.position.needsUpdate = true;
    }

    if (!exploreMode) {
      const desiredPos = new THREE.Vector3();
      const desiredTarget = new THREE.Vector3();

      if (st.time < 11.0) {
        const rp = rocketRoot.position;
        desiredPos.set(rp.x + 16.0, rp.y + 8.5, 22.5);
        desiredTarget.set(rp.x + 0.5, rp.y + 8.5, 0);
      } else if (st.time < 20.5) {
        const wp = new THREE.Vector3();
        anchors.dispenser.getWorldPosition(wp);
        desiredPos.set(wp.x + 6.8, wp.y + 3.4, wp.z + 10.6);
        desiredTarget.set(wp.x - 1.4, wp.y - 1.2, wp.z);
      } else if (st.time < 27.2) {
        desiredPos.set(6.8, 2.0, 10.6);
        desiredTarget.set(0.0, -2.0, 0.0);
      } else if (st.time < 46.0) {
        const sweep = (st.time - 27.0) * 0.11;
        desiredPos.set(Math.sin(sweep) * 4.8 + 1.6, 2.8, Math.cos(sweep) * 5.2 + 1.4);
        desiredTarget.set(0.0, 0.05, 0.0);
      } else if (st.time < 50.0) {
        desiredPos.set(2.45, 1.05, 4.15);
        desiredTarget.set(-0.05, -0.45, 0.22);
      } else if (st.time < 53.6) {
        desiredPos.set(2.15, -1.85, 4.25);
        desiredTarget.set(0.0, -1.05, 0.68);
      } else if (st.time < 60.0) {
        desiredPos.set(3.4, 2.7, 9.2);
        desiredTarget.set(-1.6, -1.6, -1.2);
      } else {
        desiredPos.set(5.2, 2.6, 6.8);
        desiredTarget.set(-0.6, 0.1, -0.6);
      }

      const distJump = camera.position.distanceTo(desiredPos);
      const jumpAlpha = st.time < 20.5 ? (distJump > 12.0 ? 0.88 : 0.42) : (distJump > 14.0 ? 0.42 : 0.12);
      camera.position.lerp(desiredPos, jumpAlpha);
      controls.target.lerp(desiredTarget, st.time < 20.5 ? 0.92 : Math.min(0.45, jumpAlpha + 0.04));
    }
  }

  return { update, anchors, satRoot: sat1Root };
}
