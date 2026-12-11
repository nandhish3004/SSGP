"""Generate high-DPI space-grade engineering diagrams & charts for the 19-slide PPT."""

from pathlib import Path
import shutil
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches

OUT = Path(r"C:\Users\Nandheesaprasad\.gemini\antigravity\scratch\SSGP\assets\ppt_images")
OUT.mkdir(parents=True, exist_ok=True)

# Copy existing crisp 3D TESSERACT-2U renders
GRANT_DIR = Path(r"C:\Users\Nandheesaprasad\.gemini\antigravity\scratch\nataraja-sat-tnscst-grant")
for fn in ["tesseract_origami_sequence.jpg", "tesseract_3d_cutaway.jpg"]:
    src = GRANT_DIR / fn
    if src.exists():
        shutil.copy2(src, OUT / fn)


def make_thermal_chart():
    fig, ax = plt.subplots(figsize=(6.4, 3.6), dpi=220)
    labels = [
        "Uncooled FR4\n(Fails in Space)",
        "Solar Outer Blade\n(Sunlit LEO)",
        "Jetson 7.5W Burst\n(Cu Strap + PCM)",
        "Jetson Steady\n(Z93 Radiator)",
        "Eclipse Core\n(2.2W Heater)",
    ]
    temps = [154.6, 72.8, 32.8, 28.6, 7.6]
    colors = ["#dc2626", "#f59e0b", "#0ea5e9", "#16a34a", "#38bdf8"]

    bars = ax.bar(labels, temps, color=colors, width=0.55, edgecolor="#0f172a", linewidth=0.8)
    ax.axhspan(0, 45, color="#dcfce7", alpha=0.55, label="LiFePO4 Safe Window (0–45 °C)")
    ax.axhline(80, color="#b91c1c", linestyle="--", linewidth=1.2, label="Jetson Max Limit (80 °C)")
    ax.set_ylabel("Temperature (°C)", fontweight="bold")
    ax.set_title("TESSERACT-2U Vacuum Thermal Validation (550 km SSO)", fontweight="bold", fontsize=11)
    ax.set_ylim(0, 175)
    ax.grid(axis="y", linestyle=":", alpha=0.5)
    ax.legend(loc="upper right", fontsize=8)
    for b, t in zip(bars, temps):
        ax.text(b.get_x() + b.get_width() / 2, t + 3, f"{t:.1f}°C", ha="center", va="bottom", fontweight="bold", fontsize=8.5)
    ax.tick_params(axis="x", labelsize=8)
    fig.tight_layout()
    fig.savefig(OUT / "thermal_validation_chart.png")
    plt.close(fig)


def make_radiation_chart():
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(6.6, 3.2), dpi=220)
    # Panel 1: TID Attenuation
    cats = ["Unshielded\n(1mm Al)", "Graded-Z\n(Al+Ta+HDPE)", "Jetson\nTolerance"]
    vals = [18.5, 6.95, 18.0]
    cols = ["#ef4444", "#16a34a", "#0284c7"]
    b1 = ax1.bar(cats, vals, color=cols, width=0.55, edgecolor="#0f172a")
    ax1.set_title("1-Year 550 km SSO Dose (krad)", fontweight="bold", fontsize=9.5)
    ax1.set_ylabel("TID krad(Si)", fontsize=8.5, fontweight="bold")
    ax1.set_ylim(0, 23)
    ax1.grid(axis="y", linestyle=":", alpha=0.5)
    for b, v in zip(b1, vals):
        ax1.text(b.get_x() + b.get_width() / 2, v + 0.5, f"{v}", ha="center", fontweight="bold", fontsize=8.5)
    ax1.tick_params(axis="x", labelsize=7.5)

    # Panel 2: <8.5 us SEL Latch-Up Protection
    t_us = [0, 2, 4, 4.1, 12.0, 12.6, 20, 25]
    i_ma = [480, 485, 490, 1450, 1480, 0, 0, 480]
    ax2.plot(t_us, i_ma, color="#dc2626", linewidth=2.2, label="Jetson Rail (mA)")
    ax2.axhline(1000, color="#f59e0b", linestyle="--", linewidth=1.2, label="SEL Trip (1.0 A)")
    ax2.axvspan(4.1, 12.6, color="#fee2e2", alpha=0.6)
    ax2.annotate("8.5 us Cut!", xy=(12.6, 150), xytext=(13.5, 900),
                 arrowprops=dict(arrowstyle="->", color="#0f172a"), fontsize=8, fontweight="bold")
    ax2.set_title("Solar Flare SEL <10 us Cutoff", fontweight="bold", fontsize=9.5)
    ax2.set_xlabel("Time (microseconds)", fontsize=8)
    ax2.set_ylabel("Current (mA)", fontsize=8, fontweight="bold")
    ax2.set_ylim(-50, 1750)
    ax2.grid(True, linestyle=":", alpha=0.5)
    ax2.legend(fontsize=7.5, loc="upper right")

    fig.tight_layout()
    fig.savefig(OUT / "radiation_validation_chart.png")
    plt.close(fig)


def draw_box(ax, x, y, w, h, title, body, fc, ec):
    rect = mpatches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.02,rounding_size=0.04",
                                   facecolor=fc, edgecolor=ec, linewidth=1.6)
    ax.add_patch(rect)
    ax.text(x + w / 2, y + h * 0.68, title, ha="center", va="center", fontsize=8.2, fontweight="bold", color="#0f172a")
    ax.text(x + w / 2, y + h * 0.30, body, ha="center", va="center", fontsize=6.6, color="#334155")


def make_architecture_diagram():
    fig, ax = plt.subplots(figsize=(6.8, 3.6), dpi=220)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5.6)
    ax.axis("off")
    ax.set_title("TESSERACT-2U Space-Grade Hybrid Architecture", fontweight="bold", fontsize=11)

    draw_box(ax, 0.3, 3.6, 2.7, 1.35, "5x Outer Solar Petals", "SiO2-Kapton Origami + 45° EPM\nPEEK/MLI Thermal Decoupling", "#fef3c7", "#d97706")
    draw_box(ax, 3.65, 3.6, 2.7, 1.35, "Zero-Wire Pogo Bus", "LTC4412 Ideal-Diode + Gold Pogos\n14500 LiFePO4 + 2.2W Heater", "#dbeafe", "#0284c7")
    draw_box(ax, 7.0, 3.6, 2.7, 1.35, "6th Cooling Face (Z93)", "Dedicated Radiator (No Solar Cells)\n0.014 m² White Z93 (28.6°C)", "#dcfce7", "#16a34a")

    draw_box(ax, 0.8, 1.5, 3.8, 1.45, "Inner Master TMR Core (Zero Wires)", "3x STM32H7 Voter (98.96%) + FRAM\nB-Dot Magnetorquers + 8.5µs SEL Switch", "#e0e7ff", "#4338ca")
    draw_box(ax, 5.4, 1.5, 3.8, 1.45, "Jetson on Solar PCB + Graded-Z", "Filled Cu Vias + Al Plate + 60g PCM\n45° Al Pads -> Z93 | Al/Ta/HDPE Shield", "#fce7f3", "#be185d")

    draw_box(ax, 2.5, 0.15, 5.0, 0.9, "ISRO POEM-4 / ISTRAC UHF-LoRa Link", "Dual Launch-Inhibit Switches + 30-Min Timer + Safe Storm Mode", "#f1f5f9", "#475569")

    for (x1, y1, x2, y2) in [(3.05, 4.28, 3.6, 4.28), (6.4, 4.28, 6.95, 4.28),
                             (4.9, 3.55, 2.9, 3.0), (5.2, 3.55, 7.1, 3.0),
                             (4.65, 2.22, 5.35, 2.22), (2.7, 1.45, 4.2, 1.1), (7.3, 1.45, 5.8, 1.1)]:
        ax.annotate("", xy=(x2, y2), xytext=(x1, y1), arrowprops=dict(arrowstyle="->", color="#334155", lw=1.4))

    fig.tight_layout()
    fig.savefig(OUT / "architecture_diagram.png")
    plt.close(fig)


def make_workflow_diagram():
    fig, ax = plt.subplots(figsize=(6.4, 3.2), dpi=220)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 4.8)
    ax.axis("off")
    ax.set_title("TESSERACT-2U Mission & Space-Grade Qualification Pipeline", fontweight="bold", fontsize=10)

    steps = [
        ("01. PSLV Launch", "14.1 Grms Lock", "#dbeafe", "#0284c7"),
        ("02. POEM Eject", "30-Min Inhibit", "#e0e7ff", "#4338ca"),
        ("03. B-Dot Detumble", "6.7 min Planar", "#dcfce7", "#16a34a"),
        ("04. Origami Unfold", "BeCu + Burn-Wire", "#fef3c7", "#d97706"),
        ("05. EPM 90° Lock", "8.34N + Pogo Bus", "#ffedd5", "#ea580c"),
        ("06. Jetson Burst", "Cu Strap + Z93", "#ecfeff", "#0891b2"),
        ("07. Flare Guard", "Graded-Z + SEL", "#fce7f3", "#be185d"),
        ("08. LoRa Link", "ISTRAC Ground", "#f1f5f9", "#475569"),
    ]
    for i, (t, b, fc, ec) in enumerate(steps):
        row = 0 if i < 4 else 1
        col = i % 4 if row == 0 else 3 - (i % 4)
        x = 0.25 + col * 2.45
        y = 2.7 if row == 0 else 0.7
        draw_box(ax, x, y, 2.15, 1.25, t, b, fc, ec)

    # Arrows
    for c in range(3):
        ax.annotate("", xy=(0.25 + (c + 1) * 2.45 - 0.04, 3.32), xytext=(0.25 + c * 2.45 + 2.19, 3.32),
                    arrowprops=dict(arrowstyle="->", color="#475569", lw=1.3))
        ax.annotate("", xy=(0.25 + (2 - c) * 2.45 + 2.19, 1.32), xytext=(0.25 + (3 - c) * 2.45 - 0.04, 1.32),
                    arrowprops=dict(arrowstyle="->", color="#475569", lw=1.3))
    ax.annotate("", xy=(0.25 + 3 * 2.45 + 1.07, 2.0), xytext=(0.25 + 3 * 2.45 + 1.07, 2.65),
                arrowprops=dict(arrowstyle="->", color="#475569", lw=1.3))

    fig.tight_layout()
    fig.savefig(OUT / "workflow_diagram.png")
    plt.close(fig)


def make_scorecard():
    fig, ax = plt.subplots(figsize=(4.4, 5.2), dpi=220)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 12)
    ax.axis("off")

    bg = mpatches.FancyBboxPatch((0.2, 0.2), 9.6, 11.6, boxstyle="round,pad=0.1,rounding_size=0.4",
                                 facecolor="#f8fafc", edgecolor="#cbd5e1", linewidth=1.8)
    ax.add_patch(bg)
    hdr = mpatches.FancyBboxPatch((0.5, 9.8), 9.0, 1.6, boxstyle="round,pad=0.05,rounding_size=0.3",
                                  facecolor="#dcfce7", edgecolor="#16a34a", linewidth=1.5)
    ax.add_patch(hdr)
    ax.text(5.0, 10.85, "SPACE-GRADE VERDICT: PASS", ha="center", fontweight="bold", fontsize=11.5, color="#14532d")
    ax.text(5.0, 10.18, "550 km SSO · NASA GEVS & ECSS Ready", ha="center", fontsize=8.5, color="#166534")

    items = [
        ("1. Jetson on Solar PCB (Zero Wires)", "28.6°C Steady / 32.8°C Burst (vs 154.6°C)"),
        ("2. 5 Solar + 1 Z93 Cooling Face", "Cu Vias + 45° Al Pads -> Dedicated Radiator"),
        ("3. Solar Flare & TID (Graded-Z)", "6.95 krad/yr (2.59x Margin) · 8.5µs SEL"),
        ("4. PSLV Vibration (14.1 Grms)", "fn = 99.0 Hz (>90 Hz Spec) · 4-Rod Lock"),
        ("5. Origami & EPM Latching", "0.83s Settle · 8.34 N Hold (7.07x Pogo)"),
    ]
    for idx, (k, v) in enumerate(items):
        y = 8.1 - idx * 1.65
        card = mpatches.FancyBboxPatch((0.55, y), 8.9, 1.35, boxstyle="round,pad=0.05,rounding_size=0.25",
                                       facecolor="#ffffff", edgecolor="#e2e8f0", linewidth=1.2)
        ax.add_patch(card)
        ax.text(0.85, y + 0.88, k, fontsize=8.8, fontweight="bold", color="#0f172a")
        ax.text(0.85, y + 0.35, v, fontsize=8.0, fontweight="bold", color="#0284c7")

    fig.tight_layout()
    fig.savefig(OUT / "validation_scorecard.png")
    plt.close(fig)


if __name__ == "__main__":
    make_thermal_chart()
    make_radiation_chart()
    make_architecture_diagram()
    make_workflow_diagram()
    make_scorecard()
    print("Generated all PPT charts & diagrams in", OUT)
