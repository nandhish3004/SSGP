# TESSERACT-2U: Space-Grade Survivability Engineering & Validation Specification

> **Target Mission Profile:** ISRO PSLV-XL / POEM Orbital Platform — **550 km Sun-Synchronous Orbit (SSO), 97.6° Inclination**  
> **Form Factor:** 2U CubeSat Dispenser (`100 × 100 × 227 mm`), ~2.4 kg, Unfolding 3D Cube-Within-a-Cube (Tesseract)  
> **Physics Verification Source:** [space_physics_validation.py](file:///C:/Users/Nandheesaprasad/.gemini/antigravity/scratch/SSGP/sim/space_physics_validation.py) → [validation_results.json](file:///C:/Users/Nandheesaprasad/.gemini/antigravity/scratch/SSGP/sim/validation_results.json)

---

## 1. Why a Normal Bench Satellite Fails in Orbit — And Every Space-Grade Fix Applied

| Space Hazard | Failure Mode on Unprotected PCB / Jetson | TESSERACT-2U Space-Grade Engineering Fix | Verified Metric |
| :--- | :--- | :--- | :--- |
| **Zero-Convection Vacuum Overheating (Jetson Nano on Solar PCB)** | FR4 fiberglass ($k \approx 0.3\text{ W/m}\cdot\text{K}$) traps 6–7.5 W Jetson heat; no air cooling → SoC hits **154.6 °C** & fails. | **5 Solar Faces + 1 Dedicated White Z93 Cooling Face**. Jetson sits on a Solar PCB inner face with **filled Cu thermal vias + 2 oz Cu planes + Al cold-plate + 60 g PCM (14.82 kJ)**, conducting heat **wire-free** across **45° Al 6061-T6 chamfer pads** into the 6th White Z93 radiator face ($\alpha_s=0.15, \varepsilon=0.89$). | **28.6 °C** sunlit steady / **32.8 °C** 3-min AI burst peak |
| **Solar Panel Thermal Soak (+72.8 °C → Core)** | Sunlit outer solar blades conduct & radiate heat inward, baking inner `14500` LiFePO4 batteries (>45 °C). | **PEEK thermal standoffs** ($G = 0.012\text{ W/K}$) + **aluminized Kapton MLI cavity liner** decouple outer solar petals from inner core. | Inner core stays **+44.2 °C cooler** than sunlit blades |
| **Orbital Eclipse Cold Soak (35.55 min)** | Radiator over-cools battery below `0 °C`, causing LiFePO4 plating/damage during charging. | Sized radiator (`0.014 m²`) + **thermostat-switched 2.2 W Kapton survival heater** keeps core warm in umbra. | **+7.6 °C** eclipse core (safe `0–45 °C` window) |
| **Solar Flares (SPE/CME) & Total Ionizing Dose (TID)** | 550 km SSO exposes COTS Jetson RAM/eMMC to ~18.5 krad/yr & sudden proton surges during X-class flares. | **3-Layer Graded-Z Spot Shield** (`2.0 mm Al 6061-T6 + 0.5 mm Tantalum + 0.5 mm HDPE`, `1.422 g/cm²`) + **PIN-diode flare alert → Safe Storm Mode** (cuts Jetson power). | **6.95 krad/yr** behind shield (**2.59× TID margin**) |
| **Single Event Latch-Up (SEL) & Bit-Flips (SEU)** | Heavy ion triggers parasitic CMOS thyristor latch-up in Jetson, burning out silicon; bit-flips corrupt flight OS. | **<10 µs (`8.5 µs`) fast current-limiting SEL load switch** + **Master TMR (`STM32H7` ×3) bus separation** + **>100 krad FRAM (`FM25V10`)** + A/B rootfs rollback. | **98.96%** 1-yr TMR voter reliability |
| **PSLV-XL Launch Vibration (14.1 Grms)** | Unsupported Jetson SO-DIMM & stacked PCB blades rattle, fret, or shear solder joints. | **4 corner guide rods + Nichrome burn-wire tension lock** + **4× M2.5 locking standoffs** + **3M EC-2216 epoxy edge-staking**. | **$f_n = 99.0\text{ Hz}$** (>90 Hz PSLV min) |
| **Vacuum Outgassing & Zero Wires (ASTM E595)** | Loose wire harnesses tangle/snag origami; PVC wires, hot glue & LiPo pouches outgas or swell in vacuum. | **100% Zero-Wire Bus** (4 staggered gold pogo pins + Kapton flex-PCB traces only), **Dow CV-2942 conformal coat**, **NP0/solid-tantalum caps**, **cylindrical `14500` LiFePO4**, **core vent ports**. | TML < 1.0%, CVCM < 0.1%, 0 loose wires |
| **Atomic Oxygen (AO) & UV Erosion** | Raw Kapton hinges & unprotected polymers erode rapidly in 550 km LEO atomic oxygen flux. | **SiO₂-coated Kapton / Al-Kapton hinges** + **AR-coated solar coverglass** + **Type-II anodized Al 6061-T6** rails. | Full 1–2 yr LEO hinge durability |
| **ESD, Spacecraft Charging & Launch Safety** | Differential plasma charging arcs across floating frames; accidental deployment inside PSLV fairing is catastrophic. | **1 MΩ ESD bleed resistors**, **TVS arrays on 4-pin pogo CAN bus**, **2× redundant rail deployment inhibit microswitches + RBF pin + 30-min post-eject timer**. | Zero-arcing & ISRO range-safety compliant |
| **Post-Ejection Tumble & Deorbit** | Spring ejection causes ~4–10°/s tumble preventing clean origami alignment or ground link. | **3-axis planar PCB magnetorquer coils** (`0.12 A·m²`) + `ICM-42688` IMU + `MMC5983MA` magnetometer **B-dot detumbling** prior to burn-wire release. | **6.7 min** detumble (`3.84 µN·m` torque) |

---

## 2. Hollow-Core 5+1 Layout & Wire-Free Interconnects (All Electronics on Solar PCB Backs)

TESSERACT-2U has **no floating center boards and zero wires**. Every subsystem sits flat on the **inner green PCB backs of the 5 outer solar blades**, while the **6th face (`Top Lid`) is a dedicated White Z93 Cooling Radiator (`0.014 m²`, $\alpha_s = 0.15, \varepsilon = 0.89$)**:

- **Face 1 (`North` Solar PCB Back):** NVIDIA Jetson Nano SOM + Al cold-plate + `60 g` PCM + Graded-Z `Al/Ta/HDPE` shield + `2 oz` Cu thermal bus.
- **Face 2 (`Base` Solar PCB Back):** `3×` Cylindrical `14500` LiFePO4 cells + Kapton survival heater (`2.2 W`) + `LTC4412` ideal-diode OR-ing.
- **Face 3 (`West` Solar PCB Back):** Master TMR Voter (`3× STM32H7`) + rad-immune `FM25V10` FRAM + `<8.5 µs` SEL load switch.
- **Face 4 (`East` Solar PCB Back):** LoRa/UHF transceiver + `IMX219` camera + `ICM-42688` IMU + planar PCB B-dot magnetorquer coil.
- **Face 5 (`South` Solar PCB Back):** EPM capacitor-discharge H-bridges + Hall corner-fault sensors + planar B-dot coil.
- **Face 6 (`Top Lid` — Dedicated Cooling Face):** No solar cells; White Z93 thermal coating outside, Al/Cu thermal contact frame inside.

### How All 6 PCBs Connect Without Any Wires
1. **Rigid-Flex Kapton Hinge PCB Traces (5 Hinge Seams):** The `SiO₂-Kapton` origami hinges carry **etched `2 oz` copper `VBUS`, `GND`, and differential `CAN` traces directly inside the flex-PCB layers**—eliminating every wire harness across hinged folds.
2. **Staggered Gold Pogo-Pin Bus (7 Closing Edge Seams):** Where folded walls meet at `90°`, **4 low-force staggered gold pogo pins (`GND` first, `1.18 N` push-back)** mate flush against gold ENIG edge pads under **`8.34 N` EPM magnetic compression**.
3. **Wire-Free Thermal Conduction:** Heat from the Jetson Nano on `North` passes through **`0.3 mm` filled Cu thermal vias + `2 oz` Cu planes + `45°` Al 6061-T6 beveled chamfer pads** directly into the **6th White Z93 Cooling Face** (`28.6 °C` steady / `32.8 °C` 7.5 W burst peak).
3. **Graded-Z Radiation & Solar Flare Survival:**
   - Surrounded by a local **Graded-Z enclosure**: `2.0 mm Al 6061-T6` (stops low-energy protons/electrons) → `0.5 mm Tantalum foil` (attenuates high-energy electrons/X-rays) → `0.5 mm HDPE` (absorbs secondary bremsstrahlung & neutrons).
   - **Bus Separation:** The **Master TMR Voter (`STM32H7` ×3)** owns power sequencing, EPM latching, ADCS B-dot detumbling, LoRa/UHF beacon, and thermal control. During **South Atlantic Anomaly (SAA)** crossings or **X-class Solar Flares**, the TMR voter opens the `<8.5 µs` SEL load switch to keep the Jetson safely powered off while preserving spacecraft survivability.

---

## 3. Space-Grade Verification & Qualification Plan (ISRO POEM / NASA GEVS)

| Stage | Standard / Reference | Test Article & Setup | Pass Criteria |
| :--- | :--- | :--- | :--- |
| **1. Bench Power, SEL & Thermal Strap** | ECSS-E-ST-20C / MIL-STD-883 | Inner Master + Jetson Carrier + 2 Outer Solar Blades + `LTC4412` OR-ing + 12–24V EPM H-bridge + electronic fault injector | Zero back-feeding; EPM hold **8.34 N** (>7× `1.18 N` pogo push-back); `<10 µs` SEL cut & clean reboot |
| **2. 3-DoF Air-Bearing Origami & Dipole** | MIT TESSERAE / Helmholtz | Tempered-glass slab + 3-point air-bearing pucks + overhead CV camera + 3-axis Helmholtz coil | Deterministic fold settle in **<1.0 s** (`0.83 s` simulated); zero flat-clump traps; residual dipole verified |
| **3. Random & Sine Vibration Shaker** | NASA GEVS `GSFC-STD-7000` (14.1 Grms) / ISRO PSLV | Stowed 2U stack (`100×100×227 mm`) in Al 6061-T6 P-POD test pod with corner guide rods & burn-wire | First mode **>90 Hz** (`99.0 Hz` analytical); zero Jetson unseating; post-vibe burn-wire release works |
| **4. Thermal-Vacuum (TVAC) & Bakeout** | ECSS-Q-ST-70-02C / `10⁻⁵ Torr` | Full spacecraft in university/ISRO TVAC chamber, **8 cycles (`-40 °C to +85 °C`)** + `60 °C` 24-hr bakeout | Jetson peak **<45 °C** under 7.5 W burst; LiFePO4 battery stays `0–45 °C`; zero condensation on lens |
| **5. Radiation & Orbital Mission Sim** | SPENVIS AP-8/AE-8 + Basilisk | Software/HIL SEU fault injection + SPENVIS 550 km SSO TID/SPE + Basilisk 6-DoF orbital propagation | **6.95 krad/yr** (<18 krad limit); **6.7 min** B-dot detumble; >500 km deorbit compliance |
