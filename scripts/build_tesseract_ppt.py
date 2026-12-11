"""
Build the 19-slide TESSERACT-2U presentation matching the exact SIMATS Engineering
template format, fonts, pill boxes, and logos, with real space/hardware photos
and verified physics charts.
"""

from pathlib import Path
import shutil
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches

from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

ROOT = Path(r"C:\Users\Nandheesaprasad\.gemini\antigravity\scratch\SSGP")
TPL_ASSETS = ROOT / "assets" / "ppt_template"
IMG_DIR = ROOT / "assets" / "ppt_images"
OUT_PPT = ROOT / "TESSERACT_2U_SIMATS_Presentation.pptx"
GRANT_PPT = Path(r"C:\Users\Nandheesaprasad\.gemini\antigravity\scratch\nataraja-sat-tnscst-grant\TESSERACT_2U_SIMATS_Presentation.pptx")

FONT_NAME = "Times New Roman"
NAVY = RGBColor(0x0F, 0x17, 0x2A)
BLUE_TITLE = RGBColor(0x1E, 0x4E, 0x79)
DARK_SLATE = RGBColor(0x1E, 0x29, 0x3B)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
TABLE_HDR = RGBColor(0x1B, 0x5E, 0x91)
TABLE_ALT = RGBColor(0xF1, 0xF5, 0xF9)

PILL_BLUE = RGBColor(0xBA, 0xE6, 0xFD)
PILL_YELLOW = RGBColor(0xFE, 0xF0, 0x8A)
PILL_PEACH = RGBColor(0xFE, 0xD7, 0xAA)
PILL_PINK = RGBColor(0xFE, 0xE2, 0xE2)
PILL_GREY = RGBColor(0xE2, 0xE8, 0xF0)
PILL_MINT = RGBColor(0xBB, 0xF7, 0xD0)
PILL_SLATE = RGBColor(0xCB, 0xD5, 0xE1)


def generate_extra_icons():
    """Create clean TESSERACT-2U emblem + Slide 7 tech badges."""
    # Tesseract emblem
    fig, ax = plt.subplots(figsize=(3.2, 3.2), dpi=220)
    ax.set_xlim(-1.4, 1.4)
    ax.set_ylim(-1.4, 1.4)
    ax.axis("off")
    bg = mpatches.FancyBboxPatch((-1.25, -1.25), 2.5, 2.5, boxstyle="round,pad=0.05,rounding_size=0.45",
                                 facecolor="#0b3c5d", edgecolor="#f59e0b", linewidth=4)
    ax.add_patch(bg)
    outer = mpatches.Rectangle((-0.82, -0.82), 1.64, 1.64, fill=False, edgecolor="#38bdf8", linewidth=4)
    inner = mpatches.Rectangle((-0.42, -0.42), 0.84, 0.84, facecolor="#1e3a8a", edgecolor="#facc15", linewidth=3.5)
    ax.add_patch(outer)
    ax.add_patch(inner)
    for (x1, y1), (x2, y2) in [((-0.82, -0.82), (-0.42, -0.42)), ((0.82, -0.82), (0.42, -0.42)),
                                 ((-0.82, 0.82), (-0.42, 0.42)), ((0.82, 0.82), (0.42, 0.42))]:
        ax.plot([x1, x2], [y1, y2], color="#38bdf8", lw=2.5)
    ax.text(0, 0, "T-2U", ha="center", va="center", color="#ffffff", fontsize=17, fontweight="bold")
    fig.tight_layout(pad=0.1)
    fig.savefig(IMG_DIR / "tesseract_logo.png", transparent=True)
    plt.close(fig)

    # 8 tech badges for Slide 7
    badges = [
        ("badge_jetson.png", "NV", "NVIDIA Jetson", "#76b900", "#0f172a"),
        ("badge_stm32.png", "TMR", "3x STM32H7", "#0369a1", "#ffffff"),
        ("badge_pcb.png", "FR4", "High-Tg 170°C", "#15803d", "#ffffff"),
        ("badge_isro.png", "PSLV", "ISRO POEM-4", "#ea580c", "#ffffff"),
        ("badge_three.png", "3D", "Three.js Physics", "#1e293b", "#38bdf8"),
        ("badge_python.png", "Py", "SciPy / Basilisk", "#2563eb", "#fde047"),
        ("badge_epm.png", "EPM", "AlNiCo-5 / N52", "#b45309", "#ffffff"),
        ("badge_rad.png", "Al/Ta", "Graded-Z Shield", "#7c3aed", "#ffffff"),
    ]
    for fname, code, sub, bg_col, fg_col in badges:
        fig, ax = plt.subplots(figsize=(2.0, 1.3), dpi=180)
        ax.set_xlim(0, 10)
        ax.set_ylim(0, 6.5)
        ax.axis("off")
        box = mpatches.FancyBboxPatch((0.3, 0.3), 9.4, 5.9, boxstyle="round,pad=0.1,rounding_size=0.8",
                                      facecolor=bg_col, edgecolor="#0f172a", linewidth=1.6)
        ax.add_patch(box)
        ax.text(5.0, 4.0, code, ha="center", va="center", color=fg_col, fontsize=18, fontweight="bold")
        ax.text(5.0, 1.4, sub, ha="center", va="center", color=fg_col, fontsize=8.5, fontweight="bold")
        fig.tight_layout(pad=0.05)
        fig.savefig(IMG_DIR / fname, transparent=True)
        plt.close(fig)


def add_header(slide, title_text):
    """Exact SIMATS top-left + top-right logos and centered 26pt bold serif title."""
    slide.shapes.add_picture(str(TPL_ASSETS / "slide2_img0.png"), Inches(0.25), Inches(0.15), Inches(1.15), Inches(1.10))
    slide.shapes.add_picture(str(TPL_ASSETS / "slide2_img1.png"), Inches(11.99), Inches(0.15), Inches(1.08), Inches(1.10))
    tb = slide.shapes.add_textbox(Inches(1.60), Inches(0.28), Inches(10.10), Inches(0.85))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = title_text
    r.font.name = FONT_NAME
    r.font.size = Pt(24 if len(title_text) > 36 else 26)
    r.font.bold = True
    r.font.color.rgb = NAVY


def add_pill(slide, left, top, width, height, text, fill_rgb):
    sh = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
    sh.adjustments[0] = 0.22
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill_rgb
    sh.line.color.rgb = DARK_SLATE
    sh.line.width = Pt(1.2)
    tf = sh.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = text
    r.font.name = FONT_NAME
    r.font.size = Pt(14)
    r.font.bold = True
    r.font.color.rgb = NAVY


def add_bullets(slide, left, top, width, height, lines, font_pt=14.5, space_after=6, bold_prefix=False):
    tb = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    tf = tb.text_frame
    tf.word_wrap = True
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(space_after)
        p.line_spacing = 1.15
        if bold_prefix and ":" in line:
            head, rest = line.split(":", 1)
            r1 = p.add_run()
            r1.text = head + ":"
            r1.font.name = FONT_NAME
            r1.font.size = Pt(font_pt)
            r1.font.bold = True
            r1.font.color.rgb = NAVY
            r2 = p.add_run()
            r2.text = rest
            r2.font.name = FONT_NAME
            r2.font.size = Pt(font_pt)
            r2.font.color.rgb = NAVY
        else:
            r = p.add_run()
            r.text = line
            r.font.name = FONT_NAME
            r.font.size = Pt(font_pt)
            r.font.color.rgb = NAVY


def add_caption(slide, left, top, width, text):
    tb = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(0.32))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = text
    r.font.name = FONT_NAME
    r.font.size = Pt(11)
    r.font.bold = True
    r.font.color.rgb = DARK_SLATE


def add_pic_fit(slide, img_path, left, top, max_w, max_h):
    """Add picture centered inside (left, top, max_w, max_h) preserving aspect ratio."""
    from PIL import Image
    with Image.open(img_path) as im:
        iw, ih = im.size
    ratio = iw / ih
    box_ratio = max_w / max_h
    if ratio > box_ratio:
        w = max_w
        h = max_w / ratio
    else:
        h = max_h
        w = max_h * ratio
    x = left + (max_w - w) / 2
    y = top + (max_h - h) / 2
    slide.shapes.add_picture(str(img_path), Inches(x), Inches(y), Inches(w), Inches(h))


def build_ppt():
    generate_extra_icons()
    prs = Presentation()
    prs.slide_width = Inches(13.333333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    # -------------------------------------------------------------------------
    # SLIDE 1: TITLE SLIDE
    # -------------------------------------------------------------------------
    s1 = prs.slides.add_slide(blank)
    s1.shapes.add_picture(str(TPL_ASSETS / "slide1_img0.png"), Inches(1.45), Inches(0.25), Inches(10.39), Inches(1.35))
    tb = s1.shapes.add_textbox(Inches(0.65), Inches(1.85), Inches(12.0), Inches(3.2))
    tf = tb.text_frame
    tf.word_wrap = True
    lines_s1 = [
        ("TNSCST STUDENT SATELLITE DESIGN GRANT (SSGP)", 21, NAVY, 12),
        ("TESSERACT-2U: ORIGAMI SELF-ASSEMBLING MODULAR CUBESAT", 26, BLUE_TITLE, 8),
        ("WITH SPACE-GRADE JETSON NANO COOLING & RADIATION SHIELDING", 24, BLUE_TITLE, 14),
        ("ISRO PSLV-XL / POEM-4 · 550 km SUN-SYNCHRONOUS ORBIT MISSION", 18, NAVY, 0),
    ]
    for idx, (txt, sz, col, sa) in enumerate(lines_s1):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.alignment = PP_ALIGN.CENTER
        p.space_after = Pt(sa)
        r = p.add_run()
        r.text = txt
        r.font.name = FONT_NAME
        r.font.size = Pt(sz)
        r.font.bold = True
        r.font.color.rgb = col

    add_pic_fit(s1, IMG_DIR / "tesseract_logo.png", 6.06, 5.10, 1.22, 1.22)
    add_bullets(s1, 0.55, 5.35, 5.2, 1.5, [
        "UNDER THE SUPERVISION OF:",
        "      [Faculty Guide Name, Dept. of ECE / Aero]"
    ], font_pt=17, space_after=4, bold_prefix=False)
    for p in s1.shapes[-1].text_frame.paragraphs:
        for r in p.runs:
            r.font.bold = True
    add_bullets(s1, 7.45, 5.35, 5.4, 1.5, [
        "PRESENTED BY:",
        "      NANDHEESA PRASAD K - 192511181"
    ], font_pt=17, space_after=4)
    for p in s1.shapes[-1].text_frame.paragraphs:
        for r in p.runs:
            r.font.bold = True

    # -------------------------------------------------------------------------
    # SLIDE 2: OBJECTIVE
    # -------------------------------------------------------------------------
    s2 = prs.slides.add_slide(blank)
    add_header(s2, "OBJECTIVE")
    add_pill(s2, 0.65, 1.50, 2.85, 0.45, "Primary Objectives", PILL_BLUE)
    add_bullets(s2, 0.65, 2.08, 6.85, 2.15, [
        "• Pack 6 PCB petals (5 solar + 1 cooling face) in a 2U stack with ZERO center shelves and ZERO wires.",
        "• Mount all avionics (Jetson Nano, TMR, LiFePO4, LoRa) flat on the inner backs of the 5 solar PCBs.",
        "• Connect all PCBs wire-free via Kapton rigid-flex copper traces + gold pogo pins, cooled to 28.6°C."
    ], font_pt=15, space_after=8)
    add_pill(s2, 0.65, 4.35, 2.85, 0.45, "Secondary Objectives", PILL_YELLOW)
    add_bullets(s2, 0.65, 4.92, 6.85, 2.25, [
        "• Replace messy wire harnesses with 4 staggered gold pogo pins + LTC4412 ideal-diode power pooling.",
        "• Protect flight electronics with Triple-Modular-Redundant (TMR) STM32H7 voters and FRAM memory.",
        "• Detumble post-ejection in 6.7 min using planar PCB magnetorquers and pass 14.1 Grms PSLV vibration.",
        "• Demonstrate the full launch, unfolding, cooling & flare survival in an interactive 3D physics sim."
    ], font_pt=14.5, space_after=6)
    add_pic_fit(s2, IMG_DIR / "tesseract_origami_sequence.jpg", 7.70, 1.55, 5.25, 2.55)
    add_caption(s2, 7.70, 4.12, 5.25, "Stowed 2U Stack → Origami Unfolding → Locked 3D Tesseract")
    add_pic_fit(s2, IMG_DIR / "tesseract_3d_cutaway.jpg", 7.85, 4.50, 4.95, 2.45)
    add_caption(s2, 7.70, 7.00, 5.25, "Cutaway: Protected Inner Core, Jetson & 45° EPM Seams")

    # -------------------------------------------------------------------------
    # SLIDE 3: PROBLEM STATEMENT
    # -------------------------------------------------------------------------
    s3 = prs.slides.add_slide(blank)
    add_header(s3, "PROBLEM STATEMENT")
    add_pill(s3, 0.65, 1.48, 2.75, 0.45, "Existing Problems", PILL_PEACH)
    add_bullets(s3, 0.65, 2.02, 6.75, 2.45, [
        "• Normal CubeSats have tiny solar area and rigid, hard-to-upgrade internal wire harnesses.",
        "• Free-floating magnetic tiles clump flat in space because magnetic force fades fast (1/r³).",
        "• Air does not exist in space — a Jetson Nano on bare FR4 overheats to 154.6°C and burns out.",
        "• Solar flares & cosmic rays cause memory bit-flips (SEU) and fatal chip latch-up (SEL).",
        "• Standard plastics, PVC wires, and LiPo pouches outgas or swell in LEO vacuum."
    ], font_pt=14.5, space_after=6)
    add_pill(s3, 0.65, 4.62, 2.75, 0.45, "Problem Definition", PILL_PINK)
    add_bullets(s3, 0.65, 5.20, 6.75, 1.75, [
        "Design and validate a low-cost, ISRO POEM-compatible 2U origami CubeSat that self-assembles cleanly in zero-g, cools a surface-mounted Jetson Nano to 28.6°C without fans, and survives X-class solar flares and 14.1 Grms launch shock."
    ], font_pt=15.5, space_after=4)
    add_pic_fit(s3, IMG_DIR / "cubesat_orbit.jpg", 7.75, 1.55, 5.05, 2.50)
    add_caption(s3, 7.75, 4.10, 5.05, "Real CubeSat Deployment in Vacuum (NASA ISS)")
    add_pic_fit(s3, IMG_DIR / "solar_flare.jpg", 7.75, 4.52, 5.05, 2.42)
    add_caption(s3, 7.75, 6.98, 5.05, "X-Class Solar Flare & Proton Hazard (NASA SDO)")

    # -------------------------------------------------------------------------
    # SLIDE 4: INTRODUCTION
    # -------------------------------------------------------------------------
    s4 = prs.slides.add_slide(blank)
    add_header(s4, "INTRODUCTION")
    add_pill(s4, 0.65, 1.45, 2.45, 0.42, "Background", PILL_GREY)
    add_bullets(s4, 0.65, 1.95, 6.75, 1.20, [
        "India's ISRO PSLV-POEM platform lets student satellites test orbital AI and modular structures in 550 km orbit, but commercial space hardware costs crores."
    ], font_pt=14.5, space_after=4)
    add_pill(s4, 0.65, 3.15, 2.45, 0.42, "Need for the System", PILL_MINT)
    add_bullets(s4, 0.65, 3.65, 6.75, 1.45, [
        "• Students need a launch-safe 2U design that expands solar area without heavy motors.",
        "• On-board Edge AI (Jetson Nano) needs passive vacuum cooling + radiation survival.",
        "• Every part must meet NASA/ISRO outgassing, vibration, and thermal standards."
    ], font_pt=14.5, space_after=5)
    add_pill(s4, 0.65, 5.15, 2.65, 0.42, "Proposed Technology", PILL_MINT)
    add_bullets(s4, 0.65, 5.65, 6.75, 1.45, [
        "• Origami Cube-Within-a-Cube: 6 High-Tg FR4 petals lock with 45° chamfers & EPMs.",
        "• Space-Grade Survival: Copper thermal strap + White Z93 radiator + Graded-Z Al/Ta/HDPE shield + TMR voter."
    ], font_pt=14.5, space_after=5)
    add_pic_fit(s4, IMG_DIR / "isro_pslv.jpg", 7.65, 1.48, 2.60, 2.45)
    add_caption(s4, 7.65, 3.96, 2.60, "ISRO PSLV-XL Vehicle")
    add_pic_fit(s4, IMG_DIR / "jetson_board.jpg", 10.40, 1.48, 2.55, 2.45)
    add_caption(s4, 10.40, 3.96, 2.55, "NVIDIA Jetson Nano SOM")
    add_pic_fit(s4, IMG_DIR / "mli_space.jpg", 8.20, 4.45, 4.20, 2.45)
    add_caption(s4, 8.20, 6.95, 4.20, "Spacecraft Gold MLI Thermal Insulation")

    # -------------------------------------------------------------------------
    # SLIDE 5: LITERATURE REVIEW
    # -------------------------------------------------------------------------
    s5 = prs.slides.add_slide(blank)
    add_header(s5, "LITERATURE REVIEW")
    rows_lit = [
        ["1.", "MIT / Aurelia TESSERAE (2022)", "Self-assembling flat tiles with switchable EPMs", "Passive habitat tiles only; no hinged origami net or power bus"],
        ["2.", "Surrey / Caltech AAReST (2021)", "Autonomous mirror CubeSats docking in LEO", "Relies on heavy thrusters & complex propulsion valves"],
        ["3.", "Cornell KickSat (2019)", "Dispersed 100+ PCB Sprites in low Earth orbit", "One-way scatter; boards never reconnect into a 3D satellite"],
        ["4.", "ISRO POEM-3 / POEM-4 (2024)", "Hosted payload orbital platform on PS4 upper stage", "Provides platform power, needs plug-and-play student payloads"],
        ["5.", "COTS Jetson in LEO (2024)", "Tested commercial AI SoCs under proton radiation", "Lacked Graded-Z spot shield & <10µs SEL storm cutoff"],
        ["6.", "Origami CubeSat Arrays (2023)", "Foldable Kapton solar blankets for 3U–6U craft", "Exposed outer wiring & no 45° self-locking EPM cube frame"],
    ]
    tbl_shape = s5.shapes.add_table(7, 4, Inches(0.55), Inches(1.45), Inches(12.23), Inches(5.45))
    tbl = tbl_shape.table
    col_w = [Inches(0.85), Inches(2.95), Inches(4.05), Inches(4.38)]
    for ci, w in enumerate(col_w):
        tbl.columns[ci].width = w
    headers = ["S.No.", "System / Study", "What They Built", "What Was Missing (Our Fix)"]
    for ci, htxt in enumerate(headers):
        cell = tbl.cell(0, ci)
        cell.fill.solid()
        cell.fill.fore_color.rgb = TABLE_HDR
        cell.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = cell.text_frame.paragraphs[0]
        p.alignment = PP_ALIGN.CENTER
        r = p.add_run()
        r.text = htxt
        r.font.name = FONT_NAME
        r.font.size = Pt(14)
        r.font.bold = True
        r.font.color.rgb = WHITE

    for ri, row in enumerate(rows_lit, start=1):
        for ci, val in enumerate(row):
            cell = tbl.cell(ri, ci)
            cell.fill.solid()
            cell.fill.fore_color.rgb = TABLE_ALT if ri % 2 == 1 else WHITE
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            p = cell.text_frame.paragraphs[0]
            p.alignment = PP_ALIGN.CENTER if ci == 0 else PP_ALIGN.LEFT
            r = p.add_run()
            r.text = val
            r.font.name = FONT_NAME
            r.font.size = Pt(13.5)
            r.font.color.rgb = NAVY

    # -------------------------------------------------------------------------
    # SLIDE 6: PROPOSED SYSTEM
    # -------------------------------------------------------------------------
    s6 = prs.slides.add_slide(blank)
    add_header(s6, "PROPOSED SYSTEM")
    add_pill(s6, 0.60, 1.45, 2.45, 0.45, "System Overview", PILL_YELLOW)
    add_bullets(s6, 0.60, 2.02, 5.95, 1.35, [
        "TESSERACT-2U is a hollow-core 6-blade origami cube (5 solar faces + 1 cooling face): every component mounts flat on the 5 solar PCB backs with zero center shelves and zero wires."
    ], font_pt=14.5, space_after=4)
    add_pill(s6, 0.60, 3.45, 2.45, 0.45, "Key Features", PILL_SLATE)
    add_bullets(s6, 0.60, 4.02, 5.95, 3.15, [
        "• Zero-Wire Origami: SiO₂-Kapton hinges + gold pogo pins eliminate every wire harness.",
        "• Flush 45° Chamfer Lock: Pole-keyed EPMs (8.34 N) overpower 4 gold pogo pins (1.18 N) cleanly.",
        "• Jetson on Solar PCB: Cu thermal vias, 60g PCM & 45° Al pads conduct heat to the 6th Z93 cooling face.",
        "• Solar Flare Armor: 2mm Al + 0.5mm Tantalum + 0.5mm HDPE shield + 8.5 µs SEL auto-cutoff.",
        "• Flight-Safe Core: TMR STM32H7 voter (98.96%), FRAM, B-dot coils & dual launch-inhibit switches."
    ], font_pt=14, space_after=6)
    add_pic_fit(s6, IMG_DIR / "workflow_diagram.png", 6.75, 1.65, 6.20, 4.95)
    add_caption(s6, 6.75, 6.70, 6.20, "End-to-End Orbital Mission & Space-Grade Qualification Flow")

    # -------------------------------------------------------------------------
    # SLIDE 7: TOOLS & TECHNOLOGIES USED
    # -------------------------------------------------------------------------
    s7 = prs.slides.add_slide(blank)
    add_header(s7, "TOOLS & TECHNOLOGIES USED")
    add_pill(s7, 0.55, 1.45, 2.40, 0.45, "Hardware & Avionics", PILL_YELLOW)
    add_bullets(s7, 0.55, 1.98, 3.55, 2.35, [
        "• NVIDIA Jetson Nano SOM",
        "• 3× STM32H7 TMR Voter + FM25V10 FRAM",
        "• AlNiCo-5 / N52 Switchable EPMs",
        "• LTC4412 Ideal-Diode + Gold Pogo Pins",
        "• Cylindrical 14500 LiFePO4 Power Blade"
    ], font_pt=13.5, space_after=5)
    add_pill(s7, 4.30, 1.45, 2.55, 0.45, "Thermal & Radiation", PILL_BLUE)
    add_bullets(s7, 4.30, 1.98, 3.55, 2.35, [
        "• Al Cold-Plate + 60g Paraffin PCM",
        "• Filled Cu Vias + 45° Al Thermal Pads",
        "• 6th Face White Z93 Cooling Radiator",
        "• Graded-Z (2mm Al + 0.5mm Ta + HDPE)",
        "• <8.5 µs SEL Switch + Zero Wires"
    ], font_pt=13.5, space_after=5)
    add_pill(s7, 0.55, 4.60, 2.65, 0.45, "Simulation & CAD Tools", PILL_MINT)
    add_bullets(s7, 0.55, 5.15, 7.20, 1.95, [
        "• Python Physics Suite (Orbital B-Dot, Origami ODE, Stefan-Boltzmann Thermal, Graded-Z TID)",
        "• Three.js WebGL Real-Physics 3D Mission Simulator (ISRO PSLV-XL + Origami + Flare Test)",
        "• KiCad 4-Layer High-Tg PCB + Fusion 360 FEA + SPENVIS / Basilisk Orbital Propagation"
    ], font_pt=14, space_after=6)

    badge_files = [
        ("badge_jetson.png", "NVIDIA Jetson Nano"),
        ("badge_stm32.png", "3× STM32H7 TMR"),
        ("badge_pcb.png", "High-Tg 170°C FR4"),
        ("badge_isro.png", "ISRO PSLV / POEM"),
        ("badge_three.png", "Three.js 3D Physics"),
        ("badge_python.png", "Python / Basilisk"),
        ("badge_epm.png", "Switchable EPMs"),
        ("badge_rad.png", "Graded-Z Shield"),
    ]
    for bi, (bfn, bcap) in enumerate(badge_files):
        col = bi % 2
        row = bi // 2
        bx = 8.20 + col * 2.40
        by = 1.40 + row * 1.45
        add_pic_fit(s7, IMG_DIR / bfn, bx, by, 2.15, 1.05)
        add_caption(s7, bx, by + 1.06, 2.15, bcap)

    # -------------------------------------------------------------------------
    # SLIDE 8: SPACE & ENGINEERING STANDARDS
    # -------------------------------------------------------------------------
    s8 = prs.slides.add_slide(blank)
    add_header(s8, "SPACE & ENGINEERING STANDARDS")
    add_bullets(s8, 0.60, 1.55, 7.15, 5.45, [
        "• NASA GEVS (GSFC-STD-7000): 14.1 Grms random vibration qualification; 4-rod stack achieves fn = 99.0 Hz (>90 Hz limit).",
        "• NASA ASTM E595 / ECSS-Q-ST-70-02C: Low-outgassing (<1% TML, <0.1% CVCM) using PTFE wires, CV-2942 coat & vent ports.",
        "• CubeSat CDS Rev. 14.1 & ISRO POEM: 2U rail envelope (100×100×227 mm), 2× rail launch-inhibit switches & 30-min deploy timer.",
        "• ECSS Thermal-Vacuum (TVAC): 8 cycles (-40°C to +85°C) at 10⁻⁵ Torr validating Jetson cooling & LiFePO4 heaters.",
        "• SPENVIS AP-8/AE-8 Radiation: 550 km SSO TID & X-class flare modeling verifying 2.59× Graded-Z margin.",
        "• MIL-STD-883 / SEL Latch-Up Safety: Hardware <8.5 µs current-limit trip protecting COTS Jetson silicon.",
        "• IADC 5-Year Deorbit & ESD Control: 1 MΩ bleed grounding, TVS diodes & 550 km orbital decay compliance."
    ], font_pt=14, space_after=8, bold_prefix=True)
    add_pic_fit(s8, IMG_DIR / "validation_scorecard.png", 8.05, 1.45, 4.70, 5.40)
    add_caption(s8, 8.05, 6.92, 4.70, "Space-Grade Verification & Pass Scorecard")

    # -------------------------------------------------------------------------
    # SLIDE 9: SYSTEM ARCHITECTURE
    # -------------------------------------------------------------------------
    s9 = prs.slides.add_slide(blank)
    add_header(s9, "SYSTEM ARCHITECTURE")
    add_pic_fit(s9, IMG_DIR / "architecture_diagram.png", 0.55, 1.38, 7.65, 3.85)
    add_caption(s9, 0.55, 5.25, 7.65, "TESSERACT-2U Space-Grade Hardware & Thermal-Radiation Architecture")
    add_pic_fit(s9, IMG_DIR / "pcb_board.jpg", 8.55, 1.65, 4.20, 3.15)
    add_caption(s9, 8.55, 4.88, 4.20, "High-Tg 4-Layer FR4 Avionics & Thermal Via Carrier")
    add_bullets(s9, 0.55, 5.60, 12.20, 1.75, [
        "• Layer 1 (Hollow-Core 5 Solar + 1 Cooling Face): 5 solar petals carry all electronics on their inner backs; 6th face is White Z93 cooling.",
        "• Layer 2 (Zero-Wire PCB Interconnects): Rigid-flex Kapton hinges carry etched 2oz Cu VBUS/CAN traces; 4 gold pogo pins bridge closing edges.",
        "• Layer 3 (Jetson Cooling & Armor): Jetson on North solar PCB conducts via Cu vias + 45° Al pads to Top Z93 face; Graded-Z + 8.5µs SEL shield it."
    ], font_pt=14, space_after=5, bold_prefix=True)

    # -------------------------------------------------------------------------
    # SLIDE 10: MODULE 1 – LAUNCH CLAMP & ORIGAMI DEPLOYMENT
    # -------------------------------------------------------------------------
    s10 = prs.slides.add_slide(blank)
    add_header(s10, "MODULE 1 – LAUNCH CLAMP & ORIGAMI DEPLOYMENT")
    add_bullets(s10, 0.55, 1.55, 6.45, 5.35, [
        "Objective: Survive 14.1 Grms PSLV launch vibration and unfold deterministically into a 3D cube in 0 g.",
        "How It Works:",
        "• Inside the 2U dispenser, 4 corner guide rods + Nichrome burn-wire lock all 6 PCB blades rigid (fn = 99.0 Hz).",
        "• Dual rail inhibit switches keep power off until 30 minutes after ISRO POEM-4 spring ejection.",
        "• Once detumbled, the Nichrome wire cuts; laminated BeCu + SiO₂-Kapton hinges fold all 6 petals to 90° in 0.83 s.",
        "• Atomic-oxygen-resistant SiO₂-Kapton prevents hinge erosion over 1–2 years in 550 km LEO.",
        "Output: Zero floppy-tether tangling; every petal reaches the 2.5 cm EPM capture zone cleanly."
    ], font_pt=14.5, space_after=8, bold_prefix=True)
    add_pic_fit(s10, IMG_DIR / "isro_pslv.jpg", 7.35, 1.50, 5.40, 2.45)
    add_caption(s10, 7.35, 3.98, 5.40, "ISRO PSLV-XL / POEM-4 Launch Environment (14.1 Grms)")
    add_pic_fit(s10, IMG_DIR / "tesseract_origami_sequence.jpg", 7.35, 4.38, 5.40, 2.52)
    add_caption(s10, 7.35, 6.95, 5.40, "Deterministic 3-Stage Origami Cube-Net Unfolding")

    # -------------------------------------------------------------------------
    # SLIDE 11: MODULE 2 – 45° BEVEL EPM & POGO POWER BUS
    # -------------------------------------------------------------------------
    s11 = prs.slides.add_slide(blank)
    add_header(s11, "MODULE 2 – 45° BEVEL EPM & POGO POWER BUS")
    add_bullets(s11, 0.55, 1.55, 6.45, 5.35, [
        "Objective: Connect all 6 PCB blades electrically and mechanically with ZERO wires and zero back-feeding.",
        "How It Works:",
        "• 5 hinged seams use Rigid-Flex Kapton hinges with etched 2oz Cu power (VBUS/GND) & CAN traces inside the flex.",
        "• 7 closing seams lock via 45° beveled chamfers & pole-keyed EPMs (8.34 N hold) that prevent flat clumping.",
        "• 4 staggered gold pogo pins (GND first, 1.18 N push-back) press onto gold ENIG pads across every closed edge.",
        "• LTC4412 ideal-diode OR-ing pools power from all 5 solar faces automatically and isolates shaded panels.",
        "Output: 100% wire-free cube bus with 7.07× magnetic lock margin and zero loose-cable tangling."
    ], font_pt=14.5, space_after=8, bold_prefix=True)
    add_pic_fit(s11, IMG_DIR / "tesseract_3d_cutaway.jpg", 7.35, 1.50, 5.40, 2.55)
    add_caption(s11, 7.35, 4.08, 5.40, "45° Bevel Chamfers, Recessed Bumpers & EPM Corner Lock")
    add_pic_fit(s11, IMG_DIR / "pcb_board.jpg", 7.35, 4.45, 5.40, 2.45)
    add_caption(s11, 7.35, 6.95, 5.40, "LTC4412 Ideal-Diode OR-ing & Gold Pogo CAN Bus")

    # -------------------------------------------------------------------------
    # SLIDE 12: MODULE 3 – JETSON NANO PCB COOLING & THERMAL CONTROL
    # -------------------------------------------------------------------------
    s12 = prs.slides.add_slide(blank)
    add_header(s12, "MODULE 3 – JETSON NANO PCB COOLING & THERMAL")
    add_bullets(s12, 0.55, 1.55, 6.45, 5.35, [
        "Objective: Cool a Jetson Nano mounted on a solar PCB surface with ZERO wires and 1 dedicated cooling face.",
        "How It Works:",
        "• Only 5 outer faces have solar cells; the 6th outer face is a dedicated White Z93 cooling radiator (ε=0.89).",
        "• Jetson SOM sits on a solar PCB inner surface with filled Cu thermal vias, Al cold-plate & 60g PCM (14.82 kJ).",
        "• Heat flows wire-free via 2 oz Cu inner planes & 45° Al chamfer pads to the 6th Z93 face (28.6°C / 32.8°C burst).",
        "• PEEK standoffs & gold MLI block +72.8°C solar heat; a 2.2 W Kapton heater keeps eclipse core at +7.6°C.",
        "Output: Zero wires, prevents 154.6°C FR4 burnout, and keeps LiFePO4 cells safely inside 0–45°C."
    ], font_pt=14, space_after=7, bold_prefix=True)
    add_pic_fit(s12, IMG_DIR / "thermal_validation_chart.png", 7.25, 1.48, 5.55, 2.85)
    add_caption(s12, 7.25, 4.35, 5.55, "Vacuum Thermal Equilibrium: 28.6°C Steady vs 154.6°C Uncooled")
    add_pic_fit(s12, IMG_DIR / "mli_space.jpg", 7.65, 4.72, 4.75, 2.20)
    add_caption(s12, 7.65, 6.95, 4.75, "Gold MLI + PEEK Standoff Solar Decoupling")

    # -------------------------------------------------------------------------
    # SLIDE 13: MODULE 4 – SOLAR FLARE & GRADED-Z RADIATION SHIELD
    # -------------------------------------------------------------------------
    s13 = prs.slides.add_slide(blank)
    add_header(s13, "MODULE 4 – SOLAR FLARE & RADIATION PROTECTION")
    add_bullets(s13, 0.55, 1.55, 6.45, 5.35, [
        "Objective: Protect COTS Jetson AI silicon and flight memory from 550 km SSO radiation & solar flares.",
        "How It Works:",
        "• A 3-layer Graded-Z spot shield (2.0 mm Al + 0.5 mm Tantalum + 0.5 mm HDPE) wraps the Jetson & core.",
        "• Cuts 1-year 550 km SSO ionizing dose from 18.5 krad down to 6.95 krad(Si) — a 2.59× safety margin.",
        "• Master TMR voter (3× STM32H7, 98.96% reliability) + rad-immune FM25V10 FRAM run the flight bus alone.",
        "• During X-class solar flares or SAA passes, an 8.5 µs SEL switch cuts Jetson power cleanly (Safe Storm Mode).",
        "Output: Zero latch-up silicon burnout and continuous spacecraft beacon survival during solar storms."
    ], font_pt=14, space_after=7, bold_prefix=True)
    add_pic_fit(s13, IMG_DIR / "radiation_validation_chart.png", 7.20, 1.48, 5.65, 2.75)
    add_caption(s13, 7.20, 4.28, 5.65, "Graded-Z Dose Reduction (6.95 krad) & 8.5 µs SEL Cutoff")
    add_pic_fit(s13, IMG_DIR / "solar_flare.jpg", 7.65, 4.65, 4.75, 2.25)
    add_caption(s13, 7.65, 6.95, 4.75, "Safe Storm Mode Triggers Automatically During CME Flares")

    # -------------------------------------------------------------------------
    # SLIDE 14: MODULE 5 – B-DOT ADCS, SURVIVAL & 3D MISSION SIM
    # -------------------------------------------------------------------------
    s14 = prs.slides.add_slide(blank)
    add_header(s14, "MODULE 5 – B-DOT ADCS & 3D PHYSICS DEMO")
    add_bullets(s14, 0.55, 1.55, 6.45, 5.35, [
        "Objective: Stabilize orbital tumble after POEM ejection and visualize every real-physics stage in 3D.",
        "How It Works:",
        "• Embedded 3-axis planar PCB magnetorquer coils (0.12 A·m²) + IMU detumble 10°/s tip-off in 6.7 minutes.",
        "• 1 MΩ ESD bleed resistors, TVS diodes, and core vent holes prevent plasma arcing and pressure burst.",
        "• Deployable Nitinol UHF/LoRa tape antenna downlinks telemetry to ISTRAC / student ground stations.",
        "• Interactive Three.js 3D film simulates SDSC SHAR PSLV-XL ascent, fairing split, origami & live flare tests.",
        "Output: Full spacecraft orbital autonomy paired with a browser-ready 3D engineering demonstrator."
    ], font_pt=14, space_after=7, bold_prefix=True)
    add_pic_fit(s14, IMG_DIR / "cubesat_orbit.jpg", 7.35, 1.50, 5.40, 2.45)
    add_caption(s14, 7.35, 3.98, 5.40, "550 km SSO Ejection (7.589 km/s) & 6.7-Min B-Dot Detumble")
    add_pic_fit(s14, IMG_DIR / "jetson_board.jpg", 7.35, 4.38, 5.40, 2.52)
    add_caption(s14, 7.35, 6.95, 5.40, "Jetson Nano Edge-AI Payload Duty-Cycled for Thermal Safety")

    # -------------------------------------------------------------------------
    # SLIDE 15: RESULTS AND ANALYSIS (ZERO OVERLAP!)
    # -------------------------------------------------------------------------
    s15 = prs.slides.add_slide(blank)
    add_header(s15, "RESULTS AND ANALYSIS")
    add_pill(s15, 0.55, 1.42, 2.65, 0.44, "Results Obtained", PILL_PEACH)
    add_bullets(s15, 0.55, 1.95, 6.50, 2.25, [
        "• Thermal Cooling: Jetson stays at 28.6°C steady / 32.8°C burst (vs 154.6°C uncooled); eclipse core stays +7.6°C.",
        "• Radiation Armor: Graded-Z cuts 1-yr dose to 6.95 krad (2.59× margin); SEL switch trips in 8.5 µs.",
        "• Origami & Lock: Petals settle in 0.83 s; EPM hold is 8.34 N vs 1.18 N pogo push-back (7.07× margin).",
        "• Launch Clearance: Stowed 4-rod PCB natural frequency is 99.0 Hz (>90 Hz PSLV minimum)."
    ], font_pt=13.5, space_after=5, bold_prefix=True)
    add_pill(s15, 0.55, 4.35, 2.85, 0.44, "Performance Analysis", PILL_SLATE)
    add_bullets(s15, 0.55, 4.88, 6.50, 2.15, [
        "• Duty-cycling 7.5 W AI bursts with 60g PCM solves vacuum heat without bulky deployable heat pipes.",
        "• Separating the TMR flight bus from the COTS Jetson enables low-cost AI without risking mission death.",
        "• Total prototype + vibration + TVAC qualification fits cleanly within Rs. 2,98,000/- (TNSCST limit)."
    ], font_pt=13.5, space_after=6)
    add_pic_fit(s15, IMG_DIR / "thermal_validation_chart.png", 7.25, 1.45, 5.55, 2.60)
    add_caption(s15, 7.25, 4.08, 5.55, "Verified Thermal Profile Across Sunlit, Burst & Eclipse")
    add_pic_fit(s15, IMG_DIR / "radiation_validation_chart.png", 7.25, 4.42, 5.55, 2.48)
    add_caption(s15, 7.25, 6.95, 5.55, "Verified Graded-Z TID Margin & 8.5 µs SEL Cutoff")

    # -------------------------------------------------------------------------
    # SLIDE 16: ADVANTAGES, LIMITATIONS & FUTURE SCOPE
    # -------------------------------------------------------------------------
    s16 = prs.slides.add_slide(blank)
    add_header(s16, "ADVANTAGES, LIMITATIONS & FUTURE SCOPE")
    add_pill(s16, 0.55, 1.48, 2.65, 0.44, "Key Advantages", PILL_YELLOW)
    add_bullets(s16, 0.55, 2.02, 5.85, 2.15, [
        "• Thruster-free 0.83 s origami assembly fits standard 2U dispensers.",
        "• Plug-and-play pogo blades make assembly & swap fast in lab.",
        "• Space-grade thermal + Graded-Z protection lets Jetson fly safely.",
        "• Budget-friendly Rs. 2.98 Lakh build ready for ISRO POEM / TNSCST."
    ], font_pt=14, space_after=5)
    add_pill(s16, 0.55, 4.35, 2.65, 0.44, "Current Challenges", PILL_BLUE)
    add_bullets(s16, 0.55, 4.90, 5.85, 1.95, [
        "• Jetson AI bursts must be duty-cycled (~3 min) in sunlit LEO.",
        "• Ground 3D air-bearing tests only verify 2D planar docking.",
        "• Final flight readiness requires physical TVAC & shaker tests."
    ], font_pt=14, space_after=5)
    add_pill(s16, 6.80, 1.48, 2.65, 0.44, "Future Scope", PILL_GREY)
    add_bullets(s16, 6.80, 2.02, 5.95, 2.25, [
        "• Manifest hardware flight validation on ISRO PSLV POEM-5.",
        "• Upgrade to multi-cube swarm docking (2×2 Tesseract array).",
        "• Add dual-band S-Band high-rate image downlink for AI Earth obs.",
        "• Open-source KiCad, Python validation & 3D WebGL sim on GitHub."
    ], font_pt=14, space_after=5)
    add_pic_fit(s16, IMG_DIR / "tesseract_logo.png", 8.55, 4.55, 2.15, 2.15)
    add_caption(s16, 8.20, 6.75, 2.85, "TESSERACT-2U · SSGP")

    # -------------------------------------------------------------------------
    # SLIDE 17: CONCLUSION
    # -------------------------------------------------------------------------
    s17 = prs.slides.add_slide(blank)
    add_header(s17, "CONCLUSION")
    add_bullets(s17, 0.55, 1.50, 6.65, 1.65, [
        "Summary:",
        "TESSERACT-2U transforms a fragile benchtop modular CubeSat idea into a launch-viable, thermally balanced, radiation-shielded 2U spacecraft built for ISRO PSLV / POEM."
    ], font_pt=15, space_after=6, bold_prefix=True)
    add_bullets(s17, 0.55, 3.15, 6.65, 3.85, [
        "Key Achievements:",
        "• Engineered zero-wire Kapton/BeCu origami (5 solar + 1 cooling face) & 45° EPM locks (7.07×).",
        "• Cooled solar-PCB-mounted Jetson Nano (28.6°C) wire-free via Cu vias, PCM & 6th Z93 face.",
        "• Added Graded-Z Al/Ta/HDPE shielding (6.95 krad), 8.5 µs SEL switch & 98.96% TMR bus.",
        "• Verified outgassing (ASTM E595), B-dot detumbling (6.7 min) & 99.0 Hz PSLV clearance.",
        "• Delivered an interactive 3D real-physics ISRO mission & unfolding web demonstrator."
    ], font_pt=14, space_after=7, bold_prefix=True)
    add_pic_fit(s17, IMG_DIR / "tesseract_3d_cutaway.jpg", 7.45, 1.55, 2.70, 4.55)
    add_caption(s17, 7.45, 6.22, 2.70, "3D Tesseract Cutaway")
    add_pic_fit(s17, IMG_DIR / "validation_scorecard.png", 10.25, 1.55, 2.65, 4.55)
    add_caption(s17, 10.25, 6.22, 2.65, "Space-Grade Scorecard")

    # -------------------------------------------------------------------------
    # SLIDE 18: REFERENCES
    # -------------------------------------------------------------------------
    s18 = prs.slides.add_slide(blank)
    add_header(s18, "REFERENCES")
    refs = [
        "[1] NASA Goddard Space Flight Center, \"General Environmental Verification Standard (GEVS) GSFC-STD-7000B,\" 2021.",
        "[2] ASTM International, \"ASTM E595: Total Mass Loss and Collected Volatile Condensable Materials from Outgassing,\" 2022.",
        "[3] European Cooperation for Space Standardization, \"ECSS-Q-ST-70-02C: Thermal Vacuum Outgassing Test,\" ESA.",
        "[4] Cal Poly / CubeSat Design Specification (CDS) Rev. 14.1, \"2U CubeSat Mechanical & Launch Inhibit Standards,\" 2022.",
        "[5] ISRO, \"PSLV Orbital Experimental Module (POEM) User Guide & Payload Interface Document,\" VSSC / IN-SPACe, 2024.",
        "[6] A. Ekblaw et al., \"TESSERAE: Self-Assembling Modular Space Architecture with Electropermanent Magnets,\" MIT Media Lab, 2022.",
        "[7] C. Underwood et al., \"Autonomous Assembly of a Reconfigurable Space Telescope (AAReST),\" Surrey / Caltech, 2021.",
        "[8] ESA / BIRA-IASB, \"SPENVIS: Space Environment Information System (AP-8/AE-8 LEO Radiation & Solar Flare Models),\" 2025.",
    ]
    add_bullets(s18, 0.70, 1.55, 11.95, 5.55, refs, font_pt=14, space_after=10)

    # -------------------------------------------------------------------------
    # SLIDE 19: THANK YOU
    # -------------------------------------------------------------------------
    s19 = prs.slides.add_slide(blank)
    tb19 = s19.shapes.add_textbox(Inches(1.0), Inches(3.0), Inches(11.33), Inches(1.4))
    p19 = tb19.text_frame.paragraphs[0]
    p19.alignment = PP_ALIGN.CENTER
    r19 = p19.add_run()
    r19.text = "THANK YOU"
    r19.font.name = FONT_NAME
    r19.font.size = Pt(46)
    r19.font.bold = True
    r19.font.color.rgb = NAVY

    prs.save(str(OUT_PPT))
    shutil.copy2(OUT_PPT, GRANT_PPT)
    print(f"Saved 19-slide SIMATS PPT to:\n  {OUT_PPT}\n  {GRANT_PPT}")


if __name__ == "__main__":
    build_ppt()
