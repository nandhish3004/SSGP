# TESSERACT-2U (SSGP) — Space-Grade Origami Modular CubeSat

**TESSERACT-2U** is a 2U CubeSat-compatible (`100 × 100 × 227 mm`, ~2.4 kg) modular spacecraft architecture engineered for **ISRO PSLV-XL / POEM-4 (550 km Sun-Synchronous Orbit, 97.6° inclination)** and the **TNSCST Student Satellite Design Grant**.

It folds **six High-Tg (`170 °C`) 4-layer FR4 PCB petals (5 solar-powered petals + 1 dedicated White Z93 cooling radiator face)** around a **Master TMR STM32H7 / FRAM Core + cylindrical `14500` LiFePO4 Power Blade** with **zero wires anywhere in the spacecraft**—using **SiO₂-coated Kapton + BeCu origami hinges**, **45° beveled chamfers**, **pole-keyed switchable EPMs (`8.34 N`)**, and **4 staggered gold pogo pins (`1.18 N`, `LTC4412` ideal-diode OR-ing)**. A surface-mounted **NVIDIA Jetson Nano SOM** sits directly on the inner PCB surface of one solar blade and is cooled wire-free via filled Cu thermal vias, `60 g` PCM, and `45°` Al chamfer thermal pads into the 6th Z93 cooling face.

---

## Live 3D Physics Demo (`index.html`)

The repository root contains a **100% self-contained Three.js WebGL interactive 3D mission film** (`index.html`, deployable directly on **GitHub Pages** or opened locally in any browser):

1. **SDSC SHAR Launch (ISRO PSLV-XL):** Multi-stage ascent physics, gravity turn, Max-Q, and 6 strap-on separations.
2. **Fairing Jettison & PS4 / POEM-4:** Clamshell fairing separation revealing the 2U rail dispenser.
3. **550 km SSO Ejection & B-Dot Detumbling:** Spring ejection (`7.589 km/s`) and `6.7 min` planar magnetorquer detumble.
4. **Deterministic Origami Unfolding & EPM Lock:** Damped torsional spring dynamics (`0.83 s` settle) + `45°` bevel EPM capture.
5. **Jetson Nano on Solar PCB & Zero-Wire Cooling Cutaway:** Live solid-state heat flow from Jetson SOM (on solar PCB inner face) → filled Cu vias + Al cold-plate + `60 g` PCM → `45°` Al chamfer pads → **6th White Z93 cooling face** (`28.6 °C` steady vs `154.6 °C` uncooled, zero wires).
6. **X-Class Solar Flare Survival Test:** Triggers CME storm particles, `2.0 mm Al + 0.5 mm Ta + 0.5 mm HDPE` Graded-Z shield (`6.95 krad/yr`), and `<8.5 µs` SEL load-switch Safe Storm Mode.

---

## Verified Space-Grade Engineering Summary

| Subsystem | Verified Metric | Standard / Target |
| :--- | :--- | :--- |
| **Jetson Nano PCB Cooling** | **28.6 °C** sunlit steady / **32.8 °C** 7.5 W burst | Prevents **154.6 °C** uncooled FR4 burnout |
| **Eclipse Battery Survival** | **+7.6 °C** (`2.2 W` Kapton heater) | Inside `0–45 °C` LiFePO4 safe window |
| **Solar Flare & TID Armor** | **6.95 krad(Si)/yr** (**2.59×** margin), **8.5 µs** SEL cut | SPENVIS 550 km SSO (`18.5 krad` unshielded) |
| **Flight Bus Reliability** | **98.96%** 1-yr (`3× STM32H7` TMR + `FM25V10` FRAM) | Isolated from COTS Jetson payload |
| **PSLV Launch Vibration** | **$f_n = 99.0\text{ Hz}$** (`4` corner rods + burn-wire) | NASA GEVS `14.1 Grms` / `>90 Hz` req |
| **Origami & EPM Latching** | **0.83 s** settle, **8.34 N** hold vs **1.18 N** pogo | **7.07×** mechanical latch safety factor |
| **Outgassing, AO & Safety** | `ASTM E595`, `SiO₂-Kapton`, `1 MΩ` ESD, `2×` inhibit | ECSS-Q-ST-70-02C & CubeSat CDS Rev. 14.1 |

---

## Repository Structure

```text
SSGP/
├── index.html                                # Self-contained 3D ISRO Mission Demo (GitHub Pages ready)
├── TESSERACT_2U_SIMATS_Presentation.pptx     # 19-slide SIMATS-format project presentation
├── sim/
│   ├── space_physics_validation.py           # Orbital, origami, vacuum thermal, Graded-Z & GEVS verifier
│   └── validation_results.json               # Verified simulation output
├── docs/
│   ├── Space_Grade_Engineering_and_Validation.md
│   └── TNSCST_Application_Draft.md
├── src/                                      # Modular Three.js + physics source (esbuild -> index.html)
│   ├── main.js
│   ├── physics.js
│   ├── scenes.js
│   └── textures.js
└── scripts/
    ├── inline_html.py
    ├── make_ppt_diagrams.py
    └── build_tesseract_ppt.py
```

## Rebuild & Run Locally

```bash
python sim/space_physics_validation.py
npm install
npm run build
```
Then open `index.html` directly in Chrome/Edge, or serve via `python -m http.server 8080`.
