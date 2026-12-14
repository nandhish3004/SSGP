# SPARC-3 — Flat-Packed Origami Modular CubeSat Swarm

**SPARC-3** (*Stowed PCB Autonomous Reconfigurable CubeSat-3*) packs **three flat-packed origami 1U satellites (`<= 46 mm` stowed height each, `<= 138 mm` stack, `<= 2.28 kg` total)** inside a single **ISRO PSLV-XL / POEM-4 `2U` rail dispenser (`550 km` SSO, `97.6°` inclination)** for the **TNSCST Student Research Programme on Satellite Design**.

---

## Live 3D Physics Demo (`index.html`)

The repository root contains a **100% self-contained Three.js WebGL interactive 3D mission simulation** (`index.html`, GitHub Pages / offline `file://` ready):

1. **1. Launch (ISRO PSLV-XL):** Multi-stage ascent physics, gravity turn, Max-Q, and strap-on separations.
2. **2. Fairing (PS4 / POEM-4):** Fairing jettison revealing the `2U` rail dispenser (`<= 227 mm` envelope).
3. **3. Eject (550 km SSO):** Sequential spring ejection of all 3 flat-packed spacecraft (`7.589 km/s`) and `B-Cross` detumbling.
4. **4. Origami (Two-Stage Passive Deployment):** Dual burn-wires (`Burn-Wire #1` 4 side walls -> `Burn-Wire #2` top lid) + BeCu torsion hinges locking onto `SS 304` dowel-pinned `45°` Al stops, `A3144` Hall lock sensors, gold pogo pins, and continuous `BeCu` flex spine; `Burn-Wire #3` deploys the `436.5 MHz` tape-spring whip.
5. **5. Payload (`CM5 + 52 TOPS Hailo-8/8L` & `OV9281 16mm` RSO Tracking):** Cutaway showing `RPi CM5 8GB + Hailo-8 (26 TOPS)` (`SAT-1 Leader`), dry `Panasonic PGS` pyrolytic graphite thermal sheets (`<0.7°C` rise), `2S1P NCR18650GA` (`23.8 Wh`) with `TMP117` `<0°C` charge-inhibit & `TI BQ24650` `2S` (`8.4 V`) MPPT fed by `2`-cell series strings of `Anysolar SM141K10LVS`, and narrow-FOV (`13.7° HFOV`) `16 mm` `Arducam OV9281` debris tracking (`50 m – 5 km`) with `BPW34` solar-glare inhibit.
6. **6. Flare / Fault Failover:** Simulates single-event current transients with **`<1 µs` `TI TPS25982` eFuse cutoff** (`0.00 W` gated idle), non-volatile **`FM24C04B` FRAM** checkpointing, and **`<1 s` `.hef` task migration** over `436.5 MHz SX1268 LoRa` to `SAT-2` and `SAT-3` (`CM5 4GB + Hailo-8L 13 TOPS`).

---

## Verified SPARC-3 Hardware & Qualification Specs

| Subsystem | Configuration / Metric | Standard / Rationale |
| :--- | :--- | :--- |
| **Compute Swarm** | `1× CM5 (8GB/32GB) + Hailo-8 (26 TOPS)`, `2× CM5 (4GB/32GB) + Hailo-8L (13 TOPS)` | `52 TOPS` total; `60 s` burst (`0.097 Wh`), `0.00 W` gated idle |
| **Solar & 2S MPPT** | `20× Anysolar SM141K10LVS` (`2S` series strings -> `11.16 V` Vmpp) + `TI BQ24650RVAR` | Matches `2S NCR18650GA` (`8.4 V` max) inside `5–28 V` MPPT window |
| **Cold Battery Guard** | `SmartElex TMP117` (`±0.1°C`) -> `BQ24650` charge-inhibit `< 0°C` | Prevents lithium plating in orbital eclipse |
| **Thermal & High-Temp Caps** | Dry `Panasonic PGS` graphite (`<0.7°C` rise); `CDE DGH105Q2R7` (`+85°C`); SMD `0805 X7R/C0G` | Zero electrolytic caps; supercaps exceed `+80°C` powered TVAC |
| **Narrow-FOV Optics** | `3× Arducam OV9281 M12` + `16 mm` lenses (`13.7° HFOV`, `0.188 mrad/px`) + `BPW34` | Resolves sunlit resident objects (`50 m – 5 km`, NETRA gap) |
| **Qualification Envelope** | `14.1 Grms` random vibration (IITM CEC); TVAC `-20°C..+80°C` powered (`-40°C` unpowered survival) | Aligned with CM5 `-20°C..+85°C` rating & `TNSCST` `₹3,50,000` budget |

---

## Rebuild Locally

```bash
npm install
npm run build
```
Then open `index.html` directly in any browser or deploy on GitHub Pages.
