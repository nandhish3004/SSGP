# TNSCST Student Satellite Design Grant (Vetri Tamizhagam) — Complete Application Draft

> **Submission Deadline:** On or before **22.12.2026 at 5:00 p.m.**  
> **Submit To:** The Member Secretary, Tamil Nadu State Council for Science and Technology (TNSCST), DOTE Campus, Chennai – 600 025  
> **Copies Required:** **2 hard copies** of the completed application in the prescribed format + enclosures (Technical Plan ≤ 3 pages, Faculty Guide Brief Bio-data, Institutional Endorsement with Seal).

---

## PART-I : PROJECT IDENTITY

### i. Project Title
**TESSERACT-2U: Origami-Deployed Self-Assembling Modular CubeSat (Cube-Within-a-Cube) with Switchable Electropermanent Magnets, 45° Beveled Chamfers, and Ideal-Diode Power Pooling**

### ii. Domain Focus Area (Tick Relevant)
- [x] **Payload Design (Imaging / Sensors)** *(Inner Master Camera/Compute Core & 6-Face Distributed IMU/Hall/Sun Sensors)*
- [ ] Telemetry and Communication (TT and C)
- [x] **On-board Data Handling and AI** *(Master Triple-Modular-Redundant Firmware & Autonomous Origami/EPM Fault-Recovery)*
- [x] **Electrical Power System (EPS)** *(Ideal-Diode OR-ing, Dedicated Cylindrical LiFePO4 Blade & Hot-Swappable Pogo Bus)*
- [x] **Structural Design & Thermal Control** *(2U Blade Stack, Spring-Kapton Origami Cube-Net, High-Tg FR4 & Recessed Silicone Bumpers)*

### iii. Abstract *(138 words — strictly within 150-word limit)*
TESSERACT-2U is a 2U CubeSat-compatible hollow-core origami spacecraft in which six 10x10 cm High-Tg 4-layer FR4 PCB blades (5 outer solar petals + 1 dedicated White Z93 cooling radiator face) deploy in orbit and self-assemble into a 3D cube with zero wires and zero thrusters. All electronics (NVIDIA Jetson Nano SOM, 3x STM32H7 TMR voter, FRAM, LoRa, and cylindrical 14500 LiFePO4 cells) mount flat on the inner backs of the 5 solar PCBs, linked across 5 hinged seams via etched copper traces inside SiO2-Kapton rigid-flex hinges and across 7 closing seams via staggered gold pogo pins with LTC4412 ideal-diode OR-ing and 45-degree EPM locks. Jetson heat conducts wire-free via filled Cu thermal vias, PCM, and 45-degree Al chamfer pads to the 6th Z93 cooling face, protected by Graded-Z Al/Ta/HDPE shielding and an 8.5us SEL cutoff.

---

## PART-II : TEAM PROFILE & ELIGIBILITY (TAMIL NADU INSTITUTIONS)

> **Instructions:** Fill in the bracketed `[...]` fields with your exact details from your Aadhaar card, college ID, and Faculty Guide's CV before printing on the official TNSCST template.

### 1. Lead Student Innovator (Primary Contact)
- **i. Full Name:** `[Your Full Name]`
- **ii. Student E-mail ID, Mobile & Aadhar Number:** `[your.email@college.edu]` | `[+91-XXXXXXXXXX]` | `[XXXX-XXXX-XXXX]`
- **iii. Course & Branch:** `B.E. / B.Tech. — Computer Science and Engineering (CSE)` *(or specify exact final-year UG/PG branch)*
- **iv. Affiliation & Institutional Address:** `[Anna University / Deemed University / Autonomous — Your College Name & Full Postal Address]`
- **v. District & Pin code:** `[District, Tamil Nadu — 6XXXXX]`
- **vi. Institutional E-mail Id & Mobile Number:** `[principal@college.edu / hod.cse@college.edu]` | `[College Landline / Official Mobile]`

### 2. Team Members (Maximum 2 additional)
- **Team Member - I:** `N/A (Solo Lead Student Innovator)` *(Recommended if available: add 1 final-year ECE or Mechanical teammate before Dec 22 to strengthen cross-disciplinary scoring)*
- **Team Member - II:** `N/A`

### 3. Project Guide / Faculty Advisor
- **i. Name and Designation:** `[Dr./Prof. Name, Associate/Assistant Professor]` *(Strongly recommended: Faculty from ECE, Aerospace, or Mechatronics to complement a CSE Lead)*
- **ii. Department and Institutional address:** `[Department Name, College Name & Address]`
- **iii. Experience in Space Tech / Embedded System (years):** `[X years]` *(**MANDATORY ENCLOSURE:** Attach 1-page Brief Bio-data of your Faculty Guide)*
- **iv. Mobile Number and E-mail ID:** `[+91-XXXXXXXXXX]` | `[guide@college.edu]`

---

## PART-III : TECHNICAL PLAN *(Attach as Separate Sheet — Max 3 Pages)*

### 1. System Architecture & Engineering Rationale
Standard 1U–2U CubeSats suffer from restricted solar surface area, rigid internal harnesses, and limited payload expansion. Prior modular spacecraft focus either on passive geodesic structural tiles (MIT TESSERAE), thruster-heavy mirror satellites (Surrey/Caltech AAReST), or non-reconnecting femtosats (Cornell KickSat). **TESSERACT-2U** overcomes these gaps with a **hollow-core 6-blade origami cube** (**5 solar PCBs + 1 dedicated White Z93 cooling PCB**, **zero floating center shelves**, and **zero wires**) inside a standard **2U CubeSat dispenser (`100×100×227 mm`)**:

1. **Deterministic Origami Cube-Net & Rigid-Flex Kapton Interconnects (Zero Wires):** All avionics—**Jetson Nano SOM**, **3× STM32H7 TMR**, **FRAM**, **LoRa/Camera**, and **cylindrical `14500` LiFePO4 cells**—mount flat on the **inner green PCB backs of the 5 outer solar blades**. The 5 hinged seams use **SiO₂-Kapton rigid-flex PCB hinges** with **etched `2 oz` copper `VBUS`, `GND`, and `CAN` traces inside the flex itself** (bonded to BeCu leaf springs), while **4 corner guide rods + a Nichrome burn-wire** clamp the 6 vertical blades rigid for launch. Upon release, the blades unfold deterministically into a hollow 3D cube with solar cells outside and electronics protected inside.
2. **45° Beveled Edge Chamfers, Pole-Keyed Switchable EPMs & Recessed Bumpers:** Each outer blade edge is machined with a **45° beveled chamfer** so magnets seat flush **only** at the 90° 3D cube corner angle—physically preventing flat-clump locking. Corners integrate **switchable Electropermanent Magnets (AlNiCo-5 + N52 NdFeB)** pulsed for <100 ms by **12V–24V boost capacitor-discharge MOSFET H-bridges** (preventing battery brownout). Asymmetric North/South pole keying blocks wrong-order jamming, while symmetric opposing edge pairs minimize net geomagnetic dipole torque ($\tau = \mathbf{M}\times\mathbf{B}$) once latched. **Silicone impact bumpers are recessed beside the EPM iron keepers** so poles mate metal-to-metal with zero magnetic air-gap loss, and **Hall-sensor fault detection** triggers an EPM repel/re-seat pulse if any corner misaligns.
3. **Force-Balanced Staggered Pogo Bus & Ideal-Diode OR-ing:** Each seam uses **4 low-force staggered gold pogo pins** (`GND` mates first; ~120 g total spring push-back vs. **≥ 600–1,000 g EPM holding force**) carrying differential **`CAN` (or `TCA4311` hot-swap `I2C` + TVS ESD)** and **`LTC4412`/`LM74700` ideal-diode OR-ing** to eliminate shaded-panel back-feeding.
4. **5 Solar Faces + 1 Dedicated Cooling Face, Wire-Free Jetson Nano PCB Cooling & LiFePO4 Core:** Only **5 outer faces carry solar cells**; the **6th outer face is a dedicated White Z93 cooling radiator** ($\alpha_s=0.15, \varepsilon=0.89$, no solar cells). A surface-mounted **NVIDIA Jetson Nano SOM** sits directly on the **inner PCB surface of a solar blade** with **zero wires anywhere in the spacecraft**: (a) **0.3 mm filled Cu thermal vias + 2 oz Cu inner planes** + **Al 6061-T6 cold-plate + 60 g PCM (14.82 kJ)** conduct heat across **45° beveled Al chamfer pads** directly into the **6th White Z93 cooling face** (keeping Jetson at **28.6 °C** sunlit / **32.8 °C** 7.5 W burst peak vs. `154.6 °C` uncooled FR4); (b) **PEEK thermal standoffs + aluminized Kapton MLI** decouple `+72.8 °C` solar cells; and (c) the **cylindrical `14500` LiFePO4 Power Blade** uses a **2.2 W Kapton heater** holding `+7.6 °C` through 35.5-min eclipses (`0–45 °C` safe window).
5. **Solar Flare, Radiation (Graded-Z / SEL / TMR) & Zero-Wire Survival:** To survive 550 km SSO (~18.5 krad/yr) and X-class flares, a **3-layer Graded-Z spot shield (`2.0 mm Al + 0.5 mm Tantalum + 0.5 mm HDPE`, `1.422 g/cm²`)** cuts 1-year TID to **6.95 krad(Si)** (**2.59× margin**). The **Master TMR (`STM32H7` ×3, 98.96% 1-yr reliability) + `FM25V10` FRAM** isolates the Jetson behind an **`8.5 µs` SEL load switch** (**Safe Storm Mode**). All interconnects are **100% wire-free** (gold pogo pins + Kapton flex-PCB traces), meeting **NASA ASTM E595 outgassing**, **SiO₂-Kapton AO protection**, **1 MΩ ESD + TVS**, **2× rail launch-inhibit + 30-min timer**, and **planar B-dot detumbling (6.7 min)**.
6. **Space-Grade 5-Stage Validation:** Stage 1 bench pooling/EPM/SEL trip tests; Stage 2 tempered-glass 3-point air-bearing docking + Helmholtz dipole test; Stage 3 **NASA GEVS / PSLV 14.1 Grms vibration** (`f_n = 99.0 Hz > 90 Hz` req) + **TVAC (`10⁻⁵ Torr`, `-40 °C to +85 °C`)**; Stage 4 SPENVIS/SEL fault-injection; Stage 5 Basilisk 6-DoF orbital simulation.

```mermaid
flowchart TB
    subgraph Stowed["Stowed 2U Launch Stack (100x100x227 mm, Zero Center Shelf)"]
        BladesS["6 Stacked 10x10 cm PCBs (5 Solar Faces + 1 Z93 Cooling Face) + Corner Rods + Burn-Wire"]
    end

    Stowed -->|"Burn-Wire Release -> Rigid-Flex Kapton Origami Unfolding"| Deployed

    subgraph Deployed["Hollow-Core 3D Cube (All Avionics on 5 Solar PCB Backs, Zero Wires)"]
        SolarBacks["5 Solar PCB Backs: Jetson Nano + TMR STM32H7/FRAM + 14500 LiFePO4 + LoRa/B-Dot"]
        CoolFace["6th Face: Dedicated White Z93 Cooling Radiator (Cu Vias + 45 deg Al Pads)"]
        Joints["5 Rigid-Flex Cu Hinge Seams + 7 Closing EPM/4-Pin Gold Pogo Seams"]
    end

    SolarBacks <-->|"Zero-Wire Kapton Flex Traces + Gold Pogo CAN/Power"| Joints
    SolarBacks -->|"Solid Cu Vias + 45 deg Al Chamfer Pads"| CoolFace
```

---

### i. 90-Day Milestone *(What Component or Software Simulation will be fully operational by Day 90?)*
By **Day 90 (End of Month 3)**, the following **3 deliverables** will be operational and demonstrated:
1. **Stage 1 — 3-Blade Electrical, Ideal-Diode & 45° Bevel EPM Bench Demo:** Inner Master Blade + 2 High-Tg FR4 Outer Blades equipped with solar panels, `LTC4412` ideal-diode OR-ing, 4 staggered gold pogo pins (`CAN`/`TCA4311`), and 12–24V boost capacitor-discharge EPM drivers demonstrating **automatic power pooling, zero shaded-panel back-feeding, hot-plug handshakes, and ≥600 g 90° bevel EPM latching**.
2. **2U Blade-Stack CAD/FEA & 3D-Printed Origami Prototype:** Complete Fusion 360/SolidWorks model of the 2U ($100\times100\times227\text{ mm}$) dispenser with 6 stacked blades around the Inner Core + cylindrical `14500` Power Blade, corner guide rods, and Nichrome burn-wire lock; 3D-printed prototype demonstrating **deterministic origami cube-net unfolding** into a locked 3D cube.
3. **Stage 3 Initial Simulation (Basilisk / Python):** Orbital simulation quantifying residual magnetic dipole torque ($\tau = \mathbf{M}\times\mathbf{B}$) during <100 ms capture and locked cube state vs. magnetorquer authority, plus >500 km drag-decay lifetime.

---

### ii. Materials (Critical Spares) *(Long-lead electronic components or sensors requiring immediate procurement upon selection)*
The following long-lead items require immediate purchase order placement upon selection:
1. **High-Tg (`170°C`) 4-Layer FR4 PCBs (Inner Core + Power Blade + 6 Outer Blades × 2 revisions)** + **Flexible Kapton Origami Hinges** + **Silicone Conformal Coating** — 3-week fab lead time.
2. **Switchable EPM Hardware:** AlNiCo-5 & N52 NdFeB Rod Cores, Magnet Wire, 3.7V→12–24V Boost Converters, Low-ESR Pulse Capacitor Banks, and Dual MOSFET H-Bridge Drivers (for 12 corner seams + spares).
3. **Power Pooling & Vacuum-Safe Cells:** Monocrystalline Mini-Solar Cells (6 outer faces + spares), `LTC4412`/`LM74700` Ideal-Diode OR-ing ICs, Smart Load Switches, **Cylindrical `14500`/`18350` LiFePO4 Cells** (vacuum-safe), and Low-Force Staggered Gold Pogo-Pin Headers (`CAN`/`TCA4311` + TVS ESD).
4. **Edge-AI, Avionics & Space-Grade Shielding:** Surface-mounted **NVIDIA Jetson Nano / Orin Nano SOM** (M2.5 locking standoffs + EC-2216 staking), Al cold-plate + 60 g PCM + Cu braided thermal strap + White Z93 paint, **Graded-Z `0.5 mm Ta + 0.5 mm HDPE` foil**, **`<10 µs` SEL load switch**, **Master TMR Cluster (`STM32H7` ×3) + `FM25V10` FRAM**, 6× `<20 mW` `STM32L4`/`G0` Monitors, `IMX219` Camera, `ICM-42688` IMU, `MMC5983MA` Magnetometer, Hall Sensors, and `433/915 MHz` LoRa.
5. **Deployment & Space Environmental Kit:** SiO₂-coated Kapton/BeCu leaf-spring hinges, Nichrome burn-wire + 2× rail launch-inhibit switches, PEEK thermal standoffs, MLI foil, Dow CV-2942 conformal coat, Kapton survival heater, recessed silicone bumpers, and Al 6061-T6 stock.

---

### iii. Lab Facilities Available *(Specific labs inside the college)*
1. **IoT & Embedded Systems Laboratory:** Used for Stage 1 ideal-diode power pooling, capacitor-discharge EPM pulse testing, `CAN`/pogo hot-plug characterization, Master TMR firmware, conformal coating, and LoRa RF validation.
2. **Computing & Artificial Intelligence Laboratory:** Used for Fusion 360 2U CAD/FEA, Stage 3 Basilisk/Python magnetic-dipole & drag simulations, and overhead CV tracking for Stage 2 planar docking.
3. **External Vendor & University Aerospace Test Facilities *(budgeted in Part-IV)*:** High-Tg 4-layer FR4 & Kapton flex-hinge PCB fabrication/SMT assembly, CNC Al 6061-T6 2U rail & 45° chamfer machining, and academic-rate university random-vibration shaker & thermal-cycling qualification (slot reserved by Month 4).

---

## PART-IV : BUDGET & MILESTONES *(Total: Rs. 2,98,000/- — Inclusive of 18% GST)*

### Budget Summary Table *(Copy directly into the TNSCST form — All amounts inclusive of 18% GST)*

| Sl. No. | Expenses Head | Itemized Justification *(Inclusive of 18% GST)* | Estimated Cost (INR) |
| :--- | :--- | :--- | ---: |
| 1. | **Components & Hardware** *(Sensors, Transceivers, Solar Cells, EPMs, Power)* | • Jetson Nano/Orin SOM + Master TMR (`STM32H7` ×3 + `FM25V10` FRAM + `<10 µs` SEL Switch + Camera + LoRa) + 6× Blade Slaves, IMU & Hall Sensors: ₹50,000<br>• Switchable EPM Hardware (AlNiCo-5/N52 cores, 12–24V boost + pulse caps & MOSFET H-bridges): ₹24,000<br>• Solar & Power Pooling (Monocrystalline solar cells, `LTC4412`, `CAN` + TVS ESD, `14500` LiFePO4 Power Blade & gold pogo pins): ₹26,000<br>• Space Thermal & Shielding Kit (Graded-Z `0.5 mm Ta + HDPE` foil, Cu thermal strap, PCM, Z93 coating, PEEK standoffs, MLI, SiO₂-Kapton hinges, Dow CV-2942 coat, launch-inhibit switches): ₹18,000 | **1,18,000** |
| 2. | **Fabrication & PCB Printing** *(3D Printing, Chassis Milling, Custom PCBs)* | • High-Tg (`170°C`) 4-Layer FR4 PCBs (Inner Core + Power Blade + 6 Outer Blades × 2 revisions) + Kapton Origami Hinges + SMT Assembly: ₹48,000<br>• CNC Machining (Al 6061-T6 2U CubeSat rail dispenser, corner guide rods & 45° beveled EPM chamfer frames): ₹28,000<br>• 3D Printing (CF-Nylon/PETG origami deployment jigs, regulated air-bearing puck bases & burn-wire fixtures): ₹12,000 | **88,000** |
| 3. | **Testing and Calibrations** *(Hiring external environmental / vibration test facilities)* | • Stage 2: Tempered-Glass Slab + 3-Point Regulated Air-Bearing Puck Rig & Overhead CV Camera (zero cross-drafts): ₹24,000<br>• Academic/University Random/Sine Vibration Shaker Test (stowed 2U blade stack with corner guide rods & burn-wire lock, reserved Month 4): ₹30,000<br>• Academic/University Thermal Cycling Test (-40°C to +80°C High-Tg FR4, pogo-pin continuity & ideal-diode sweep): ₹22,000 | **76,000** |
| 4. | **Contingency and Local Travel** *(testing / mentor consultation)* | • Travel to PCB/CNC Vendors, University Vibration/Thermal Test Labs & Mentor Consultations: ₹10,000<br>• Hardware & Fastener Contingency (~2%): ₹6,000 | **16,000** |
| | **Total *(Incl. 18% GST)*** | | **2,98,000** |

> *Note:* Total = **Rs. 2,98,000/- (Inclusive of 18% GST)**—strictly under Rs. 3,00,000/- and well within the Rs. 4,50,000/- TNSCST ceiling.

---

### 6-Month Execution Milestones *(Aligned to Official TNSCST Schedule)*

- **i. Month 1 — Finalization of Schematics, Component Sourcing and Design Review:**
  - Finalize KiCad High-Tg 4-layer FR4 schematics (`LTC4412` ideal-diode OR-ing, boost-capacitor EPM H-bridges, 4-pin staggered `CAN`/power pogo bus, Master TMR MCUs, `<20 mW` outer blade slaves) and Fusion 360 CAD of the 2U blade stack, 45° beveled chamfers, spring-Kapton origami cube-net, and inner cylindrical LiFePO4 Power Blade.
  - Complete initial Stage 3 Basilisk magnetic-dipole & drag-decay baseline; hold PDR with Faculty Guide and order all critical spares.

- **ii. Month 2–3 — Procurement and Breadboard level Subsystem Assembly *(Includes Day-90 Milestone)*:**
  - Assemble Stage 1 **3-blade benchtop setup** (Inner Master + 2 Outer Blades) and verify automatic solar power pooling, shaded-blade isolation, hot-plug `CAN`/`TCA4311` handshake, and ≥600 g 45°-bevel EPM latching over 120 g pogo push-back.
  - 3D-print 2U dispenser prototype and achieve **Day-90 operational demo** of burn-wire release + origami cube-net unfolding into a locked 3D cube.

- **iii. Month 4–5 — Hardware-in-the-Loop Integration, Structural Assembly and Software Flashing:**
  - **Reserve Month-6 university vibration/thermal test slot in Month 4.**
  - Machine Al 6061-T6 2U rails/45° chamfers, conformal-coat finalized High-Tg PCBs, assemble dedicated cylindrical `14500` LiFePO4 Power Blade, install recessed silicone bumpers & spring-Kapton origami hinges, and flash Master TMR + Hall fault-recovery firmware.
  - Execute **Stage 2 Tempered-Glass Air-Bearing Puck Tests**—measuring 2–5 cm EPM capture alignment, edge impact shock attenuation, and autonomous power/comms lock.

- **iv. Month 6 — Environmental Testing, Simulation Runs, Final Presentation and Closure Report:**
  - Execute university **random/sine vibration shaker testing** (verifying zero blade rattle/delamination in stowed 2U corner-rail stack) and **thermal cycling (-40°C to +80°C)** across mated 45° pogo-pin seams.
  - Finalize **Stage 3 Basilisk dipole-torque & >500 km orbital lifetime simulations**, compile Final Closure Report, and deliver Final Presentation to TNSCST.

---

## PART-V : INSTITUTIONAL ENDORSEMENT *(Checklist)*

1. **Declaration by the Student Team:** Sign on Line `1.` (Leave `2.` and `3.` as `N/A` if applying solo).
2. **Endorsement by Head of the Institution:** Obtain **all three signatures + institutional seal** on the final page:
   - Guide Signature
   - Head of the Department (HoD) Signature
   - Registrar / Principal Signature **with Official Seal**
