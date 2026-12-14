"""
Generate the 1-to-1 exact Word (.docx) replica of the 5-page TNSCST Student
Satellite Design Grant (Vetri Tamizhagam) PDF for SPARC-3 (ISRO-Grade
Student-Accessible LEO COTS-Plus Orbit-Level Edition):
  - 3 Flat-Packed Origami 1U CubeSats (1x CM5 8GB + Hailo-8 26 TOPS Leader &
    2x CM5 4GB + Hailo-8L 13 TOPS Swarm Nodes) inside ONE 2U POEM-4 Slot (<=138 mm)
  - 100% Student-Accessible COTS-Plus Parts (Robu.in, Robocraze, DigiKey IN — ZERO ITAR):
    OV9281 + 16mm Narrow-FOV Global-Shutter Cams, SX1268 TCXO (436.5 MHz), Anysolar SM141K10LVS 2S Solar,
    TI BQ24650 MPPT, NCR18650GA (<0 C Inhibit), Panasonic PGS Graphite, DGH105Q2R7 +85 C Supercaps, & TI TPS25982 eFuse
  - B-Cross 3-Axis Torque + tetra3 Plate-Solving + Self-Healing FRAM/LoRa Failover
"""

from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.opc.constants import RELATIONSHIP_TYPE
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

ROOT = Path(r"C:\Users\Nandheesaprasad\.gemini\antigravity\scratch\SSGP")
TNSCST_LOGO = ROOT / "assets" / "tnscst_logo_cropped.png"
DIAGRAM_IMG = ROOT / "assets" / "sparc3_kaggle_flowchart.jpg"
OUT_DOCX = ROOT / "TNSCST_Vetri_Tamizhagam_SPARC3_Final.docx"

FONT_FAMILY = "Arial"
COLOR_BLACK = RGBColor(0x00, 0x00, 0x00)
COLOR_LINK = RGBColor(0x05, 0x63, 0xC1)
COLOR_MUTED = RGBColor(0x47, 0x55, 0x69)
COLOR_FILL_ALERT = RGBColor(0x99, 0x1B, 0x1B)


def add_page_border(section) -> None:
    """Add the thin black rectangular border around every page matching the PDF."""
    sectPr = section._sectPr
    pgBorders = parse_xml(
        f'<w:pgBorders {nsdecls("w")} w:offsetFrom="page">'
        f'<w:top w:val="single" w:sz="8" w:space="18" w:color="000000"/>'
        f'<w:left w:val="single" w:sz="8" w:space="22" w:color="000000"/>'
        f'<w:bottom w:val="single" w:sz="8" w:space="18" w:color="000000"/>'
        f'<w:right w:val="single" w:sz="8" w:space="22" w:color="000000"/>'
        f"</w:pgBorders>"
    )
    sectPr.append(pgBorders)


def set_fixed_col_widths(table, widths_inches) -> None:
    """Force Word to honor exact column widths (prevents auto-fit wrapping)."""
    table.autofit = False
    tblPr = table._tbl.tblPr
    tblLayout = parse_xml(f'<w:tblLayout {nsdecls("w")} w:type="fixed"/>')
    tblPr.append(tblLayout)
    total_w = sum(widths_inches)
    tblW = parse_xml(f'<w:tblW {nsdecls("w")} w:w="{int(total_w * 1440)}" w:type="dxa"/>')
    tblPr.append(tblW)
    tblGrid = table._tbl.tblGrid
    for gridCol in list(tblGrid):
        tblGrid.remove(gridCol)
    for idx, w_in in enumerate(widths_inches):
        gridCol = OxmlElement("w:gridCol")
        gridCol.set(qn("w:w"), str(int(w_in * 1440)))
        tblGrid.append(gridCol)
        table.columns[idx].width = Inches(w_in)
    for row in table.rows:
        if len({id(c._tc) for c in row.cells}) == len(widths_inches):
            for idx, w_in in enumerate(widths_inches):
                row.cells[idx].width = Inches(w_in)


def set_cell_margins(cell, top=50, bottom=50, left=80, right=80) -> None:
    """Set table cell internal padding in dxa (1/20 pt)."""
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for side, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = OxmlElement(f"w:{side}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def set_cell_shading(cell, hex_color: str) -> None:
    """Apply background shading to a table cell."""
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    cell._tc.get_or_add_tcPr().append(shading)


def set_table_borders(table, color="000000", sz="6") -> None:
    """Apply clean single-line black borders matching the official PDF table."""
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:left w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:right w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideH w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f"</w:tblBorders>"
    )
    tblPr.append(borders)


def remove_table_borders(table) -> None:
    """Remove all borders on a layout table."""
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f'<w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/>'
        f"</w:tblBorders>"
    )
    tblPr.append(borders)


def add_bottom_border(paragraph, color="000000", sz="10") -> None:
    """Add a horizontal divider line below a paragraph."""
    pPr = paragraph._p.get_or_add_pPr()
    pBdr = parse_xml(
        f'<w:pBdr {nsdecls("w")}>'
        f'<w:bottom w:val="single" w:sz="{sz}" w:space="3" w:color="{color}"/>'
        f"</w:pBdr>"
    )
    pPr.append(pBdr)


def add_run(p, text: str, size=10.0, bold=False, italic=False, underline=False,
            color=COLOR_BLACK, highlight=False):
    """Append a consistently styled Arial run to a paragraph."""
    r = p.add_run(text)
    r.font.name = FONT_FAMILY
    r.font.size = Pt(size)
    r.font.bold = bold
    r.font.italic = italic
    r.font.underline = underline
    r.font.color.rgb = color
    if highlight:
        rPr = r._r.get_or_add_rPr()
        hl = parse_xml(f'<w:highlight {nsdecls("w")} w:val="yellow"/>')
        rPr.append(hl)
    return r


def add_hyperlink(paragraph, url: str, label: str, size=7.8) -> None:
    """Insert a clickable hyperlink into a Word paragraph."""
    part = paragraph.part
    r_id = part.relate_to(url, RELATIONSHIP_TYPE.HYPERLINK, is_external=True)
    hyperlink = OxmlElement("w:hyperlink")
    hyperlink.set(qn("r:id"), r_id)

    new_run = OxmlElement("w:r")
    rPr = OxmlElement("w:rPr")
    rFonts = OxmlElement("w:rFonts")
    rFonts.set(qn("r:ascii"), FONT_FAMILY)
    rFonts.set(qn("r:hAnsi"), FONT_FAMILY)
    sz = OxmlElement("w:sz")
    sz.set(qn("w:val"), str(int(size * 2)))
    color = OxmlElement("w:color")
    color.set(qn("r:val"), "0563C1")
    u = OxmlElement("w:u")
    u.set(qn("w:val"), "single")
    rPr.extend([rFonts, sz, color, u])

    t = OxmlElement("w:t")
    t.text = label
    new_run.extend([rPr, t])
    hyperlink.append(new_run)
    paragraph._p.append(hyperlink)


def add_para(container, text="", size=10.0, bold=False, italic=False, align=WD_ALIGN_PARAGRAPH.LEFT,
             space_before=0, space_after=3, line_spacing=1.12, left_indent=0.0,
             hanging_indent=0.0, first_line_indent=0.0, color=COLOR_BLACK):
    """Add a formatted paragraph matching the PDF's indentation and spacing."""
    p = container.add_paragraph()
    p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line_spacing
    if left_indent:
        pf.left_indent = Inches(left_indent)
    if hanging_indent:
        pf.first_line_indent = Inches(-hanging_indent)
    elif first_line_indent:
        pf.first_line_indent = Inches(first_line_indent)
    if text:
        add_run(p, text, size=size, bold=bold, italic=italic, color=color)
    return p


def add_official_header(doc: Document) -> None:
    """Render the exact TNSCST header block (logo aligned straight with TAMIL)."""
    top_tbl = doc.add_table(rows=1, cols=3)
    top_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(top_tbl)
    set_fixed_col_widths(top_tbl, [0.95, 4.97, 0.95])

    c_logo = top_tbl.cell(0, 0)
    c_title = top_tbl.cell(0, 1)
    c_pad = top_tbl.cell(0, 2)
    c_logo.vertical_anchor = WD_ALIGN_VERTICAL.TOP
    c_title.vertical_anchor = WD_ALIGN_VERTICAL.TOP
    c_pad.vertical_anchor = WD_ALIGN_VERTICAL.TOP
    set_cell_margins(c_logo, top=0, bottom=0, left=0, right=40)
    set_cell_margins(c_title, top=50, bottom=0, left=10, right=10)
    set_cell_margins(c_pad, top=0, bottom=0, left=0, right=0)

    p_logo = c_logo.paragraphs[0]
    p_logo.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_logo.paragraph_format.space_before = Pt(0)
    p_logo.paragraph_format.space_after = Pt(0)
    p_logo.paragraph_format.line_spacing = 1.0
    if TNSCST_LOGO.exists():
        p_logo.add_run().add_picture(str(TNSCST_LOGO), width=Inches(0.60))

    p_h1 = c_title.paragraphs[0]
    p_h1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_h1.paragraph_format.space_before = Pt(0)
    p_h1.paragraph_format.space_after = Pt(1)
    p_h1.paragraph_format.line_spacing = 1.08
    add_run(p_h1, "TAMIL NADU STATE COUNCIL FOR SCIENCE AND TECHNOLOGY", size=10.5, bold=True)

    p_h2 = c_title.add_paragraph()
    p_h2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_h2.paragraph_format.space_before = Pt(0)
    p_h2.paragraph_format.space_after = Pt(1)
    p_h2.paragraph_format.line_spacing = 1.08
    add_run(p_h2, "(Department of Higher Education, Govt. of Tamil Nadu)", size=10.5)

    p_h3 = c_title.add_paragraph()
    p_h3.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_h3.paragraph_format.space_before = Pt(0)
    p_h3.paragraph_format.space_after = Pt(1)
    p_h3.paragraph_format.line_spacing = 1.08
    add_run(p_h3, "DOTE Campus, Chennai – 600 025.", size=10.5)

    p_pad = c_pad.paragraphs[0]
    p_pad.paragraph_format.space_before = Pt(0)
    p_pad.paragraph_format.space_after = Pt(0)

    hdr_tbl = doc.add_table(rows=2, cols=5)
    hdr_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(hdr_tbl)
    set_fixed_col_widths(hdr_tbl, [0.95, 0.45, 1.85, 0.65, 2.97])
    rows_data = [
        ("", "Ph", ": 044 – 2230 1428", "Web", ": www.tanscst.tn.gov.in"),
        ("", "", ": 044 – 2230 1552", "E-mail", ": ms.tanscst@nic.in / tncouncil18@gmail.com"),
    ]
    for r_idx, row_vals in enumerate(rows_data):
        for c_idx, val in enumerate(row_vals):
            cell = hdr_tbl.cell(r_idx, c_idx)
            set_cell_margins(cell, top=4, bottom=4, left=10, right=10)
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(1)
            is_link = c_idx == 4
            add_run(p, val, size=9.0, underline=is_link, color=COLOR_LINK if is_link else COLOR_BLACK)

    div = add_para(doc, "", space_before=0, space_after=5)
    add_bottom_border(div, color="000000", sz="10")

    p_t1 = add_para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=1, space_after=1)
    add_run(p_t1, "APPLICATIONS INVITED FOR", size=10.5, bold=True, underline=True)
    p_t2 = add_para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=0, space_after=6)
    add_run(p_t2, "STUDENT SATELLITE DESIGN GRANT (VETRI TAMIZHAGAM)", size=10.5, bold=True, underline=True)


def add_part_row(doc: Document, part_label: str, title: str, space_before=5) -> None:
    """Render 'Part-I   :   TITLE' using the exact hanging-column alignment of the PDF."""
    p = add_para(doc, space_before=space_before, space_after=3, left_indent=1.45, hanging_indent=1.45)
    add_run(p, f"{part_label}\t:\t", size=10.0, bold=True)
    add_run(p, title, size=10.0, bold=False)
    p.paragraph_format.tab_stops.add_tab_stop(Inches(1.05))
    p.paragraph_format.tab_stops.add_tab_stop(Inches(1.45))


def add_filled_field(doc: Document, prefix: str, label: str, value_parts,
                     indent=2.20, hang=0.35, space_after=3, underline_val=True) -> None:
    """Render an official numbered field with underlined filled answer matching the PDF."""
    p = add_para(doc, left_indent=indent, hanging_indent=hang, space_before=0, space_after=space_after, line_spacing=1.12)
    if prefix:
        add_run(p, f"{prefix}\t", size=10.0)
        p.paragraph_format.tab_stops.add_tab_stop(Inches(indent))
    add_run(p, label + " ", size=10.0)
    if value_parts:
        for part in value_parts:
            text, opts = part if isinstance(part, tuple) else (part, {})
            add_run(
                p,
                text,
                size=opts.get("size", 10.0),
                bold=opts.get("bold", False),
                italic=opts.get("italic", False),
                underline=opts.get("underline", underline_val),
                color=opts.get("color", COLOR_BLACK),
                highlight=opts.get("highlight", False),
            )


def fmt_inr(amount: int) -> str:
    """Format an integer in Indian numbering style (e.g., 2,37,837)."""
    s = str(amount)
    if len(s) <= 3:
        return s
    last3 = s[-3:]
    rest = s[:-3]
    parts = []
    while len(rest) > 2:
        parts.append(rest[-2:])
        rest = rest[:-2]
    if rest:
        parts.append(rest)
    return ",".join(reversed(parts)) + "," + last3


# Head 1 strictly itemized down to every connector, resistor, capacitor, IC, eFuse, and fastener (Orbit COTS-Plus Tier, Incl. GST)
BOM_GROUPS = [
    (
        "Head 1: Electronics, Compute, Solar & RF Hardware",
        [
            ("Raspberry Pi Compute Module 5 (CM5 — 8 GB RAM, 32 GB eMMC — SAT-1 Leader)", "1", "₹23,706", 23706,
             "Robu.in", "https://robu.in/product/raspberry-pi-compute-module-5-8gb-32gb/"),
            ("Raspberry Pi Compute Module 5 (CM5 — 4 GB RAM, 32 GB eMMC — SAT-2 & SAT-3)", "2", "₹16,190", 32380,
             "Robu.in", "https://robu.in/product/raspberry-pi-compute-module-5-4gb-32gb/"),
            ("Hailo-8 M.2 2242 Key-M AI Accelerator (26 TOPS NPU — SAT-1 Leader)", "1", "₹24,779", 24779,
             "Hubtronics", "https://hubtronics.in/hailo-8-m.2-ai-accelerator-module"),
            ("Hailo-8L 13 TOPS AI Accelerator HAT+ Kit (SC1785 — SAT-2 & SAT-3)", "2", "₹8,800", 17600,
             "DigiKey India", "https://www.digikey.in/en/products/detail/raspberry-pi/SC1785/25807415"),
            ("Hirose DF40C-100DS 100-Pin Mezzanine Receptacles (CM5 Mounting + Spares)", "8", "₹228", 1824,
             "DigiKey India", "https://www.digikey.in/en/products/detail/hirose-electric-co-ltd/DF40C-100DS-0-4V-51/1969476"),
            ("Amphenol MDT420 67-Pin M.2 Key-M Sockets (Hailo Mounting + Spare)", "4", "₹145", 580,
             "DigiKey India", "https://www.digikey.in/en/products/detail/amphenol-cs-fci/MDT420M01002/10232902"),
            ("Arducam OV9281 1MP Global-Shutter Mono M12 Cameras (SAT-1, SAT-2 & SAT-3)", "3", "₹5,819", 17457,
             "Robu.in", "https://robu.in/product/arducam-ov9281-1mp-global-shutter-monochrome-noir-camera-module-with-m12-mount-lens-for-raspberry-pi-4-3b-3/"),
            ("Arducam LN001 16mm Narrow-FOV M12 Lenses (13.7° HFOV, 50m–5km Tracking)", "3", "₹950", 2850,
             "Robu.in", "https://robu.in/product/arducam-ln001-m2016zh01-camera-lens/"),
            ("Raspberry Pi 5 / CM5 200mm 22-Pin to 15-Pin CSI Camera Cables", "3", "₹134", 402,
             "Robu.in", "https://robu.in/product/official-raspberry-pi-5-camera-fpc-cable-200mm/"),
            ("ST-Link V2 SWD Programmers (Flashes STM32F401 / STM32G030 MCUs)", "2", "₹149", 298,
             "Robu.in", "https://robu.in/product/st-link-v2-programmer-for-stm8-and-stm32/"),
            ("STM32F401CCU6 Cortex-M4 Supervisor MCUs (3 TMR + 2 Nodes + 1 Spare)", "6", "₹429", 2574,
             "Robu.in", "https://robu.in/product/stm32f401ccu6-minimum-system-board-microcomputer-stm32-arm-core-board/"),
            ("STM32G030C6T6 Wall Sensor & Hinge Monitor MCUs (3 Cubes)", "12", "₹157", 1884,
             "Robu.in", "https://robu.in/product/stm32g030c6t6-stmicroelectronics-arm-mcu-stm32-family-stm32g0-series-microcontrollers-arm-cortex-m0-32-bit-64-mhz-32-kb/"),
            ("Infineon FM24C04B-G Non-Volatile FRAM Checkpointing ICs", "4", "₹160", 640,
             "Robu.in", "https://robu.in/product/fm24c04b-g-infenion-nvram-fram-4-kbit-512-x-8bit-i2c-soic/"),
            ("7Semi / SmartElex BNO085 9-DOF Sensor-Fusion IMU (1 per CubeSat)", "3", "₹2,392", 7176,
             "Robu.in", "https://robu.in/product/smartelex-9-dof-orientation-imu-fusion-breakout-bno085/"),
            ("SmartElex MMC5983MA 18-Bit 3-Axis Magnetometer (1 per CubeSat)", "3", "₹487", 1461,
             "Robocraze", "https://robocraze.com/products/smartelex-micro-magnetometer-mmc5983ma-3-axis-magnetic-field-sensor-module"),
            ("Vishay BPW34 PIN Photodiodes (Sun-Angle & Glare Sensing)", "16", "₹137", 2192,
             "Robu.in", "https://robu.in/product/bpw34-vishay-bpw34-photodiode-65-2-na-900-nm-dip-2/"),
            ("SmartElex TMP117 ±0.1°C Digital Temperature Sensors (-55°C to +150°C)", "6", "₹162", 972,
             "Robu.in", "https://robu.in/product/smartelex-high-precision-temperature-sensor-tmp117/"),
            ("SmartElex SX1268 E22-400 TCXO 433/436.5 MHz LoRa Transceivers", "4", "₹1,179", 4716,
             "Robu.in", "https://robu.in/product/smartelex-sx1268-e22-400t22s-lora-hat-433mhz/"),
            ("RG316 PTFE 50 Ω Coaxial Pigtail Cables (+200°C RF Feedline)", "4", "₹99", 396,
             "Robu.in", "https://robu.in/product/rg316-coaxial-cable-10cm-pigtail-wlan-network-rf-antenna/"),
            ("RTL-SDR Blog V4 (1 ppm TCXO Ground Station Receiver + Dipole)", "1", "₹7,359", 7359,
             "Robu.in", "https://robu.in/product/rtl-sdr-blog-v4l-lite-r828s-rtl2832u-1ppm-tcxo-sma-software-defined-radio-dongle-antenna/"),
            ("Eteily 433 MHz 16 dBi Directional Yagi Antenna + 3 m RG58 SMA Cable", "1", "₹3,500", 3500,
             "Eteily RF", "https://eteily.com/rf-antenna/284-433mhz-16dbi-yagi-antenna-with-rg58-l-3mtr-cable-sma-m-st-connector.html"),
            ("TI TPS25982 15A Electronic Fuse ICs (<1 µs Latch-Up Cutoff)", "6", "₹420", 2520,
             "DigiKey India", "https://www.digikey.in/en/products/detail/texas-instruments/TPS259827ONRGER/10273233"),
            ("7Semi INA219 Current & Voltage Power Monitors (3 Cubes)", "6", "₹240", 1440,
             "Robocraze", "https://robocraze.com/products/ina219-i2c-voltage-current-power-monitor-sensor-breakout-board-7semi"),
            ("MINI560 / TPS565201 5V 5A Synchronous Buck Regulators (Compute Rail)", "3", "₹149", 447,
             "Robu.in", "https://robu.in/product/mini560-dc-5v-5a-step-down-stabilized-module/"),
            ("TI BQ24650RVAR 2S (8.4V) MPPT Solar Charger ICs (5–28V In + <0°C Inhibit)", "4", "₹520", 2080,
             "DigiKey India", "https://www.digikey.in/en/products/detail/texas-instruments/BQ24650RVAR/2596772"),
            ("SmartElex TPS61040 12V Boost Regulators (Burn-Wire & Latch Bias)", "4", "₹201", 804,
             "Robocraze", "https://robocraze.com/products/smartelex-tps61040-12v-boost-converter-module"),
            ("Anysolar SM141K10LVS Monocrystalline Solar Cells (2S Series Strings, 11.2V)", "20", "₹976", 19520,
             "DigiKey India", "https://www.digikey.in/en/products/detail/anysolar-ltd/SM141K10LVS/22256826"),
            ("Panasonic NCR18650GA 3300mAh Li-Ion Cells (2S1P/Cube + 2 Spares)", "8", "₹636", 5088,
             "Robu.in", "https://robu.in/product/panasonic-ncr18650ga-3300mah-3c-li-ion-battery/"),
            ("SPDT Launch-Inhibit Microswitches (Dual Rail Safety Inhibit)", "6", "₹16", 96,
             "Robu.in", "https://robu.in/product/spdt-micro-switch-pack-of-3/"),
            ("7Semi DRV8871 45V 3.6A H-Bridge Drivers (Corner Latch Capture)", "6", "₹498", 2988,
             "Robocraze", "https://robocraze.com/products/7semi-vikram-453r6-45v-3-6a-drv8871-single-channel-motor-driver-breakout"),
            ("Gold-Plated Spring Pogo Pin Sets (Seam Power & Data Bus)", "6 sets", "₹809", 4854,
             "Robu.in", "https://robu.in/product/2-54mm-pogo-pin-clip-clamp-fixture-gold-plated/"),
            ("EasyMech SS 304 3×10mm Dowel Pins (10 pcs/pack — Frame Alignment)", "2 packs", "₹99", 198,
             "Robu.in", "https://robu.in/product/easymech-ss-304-3x10-dowel-pin/"),
            ("A3144 Hall Effect Corner Lock Sensors (6 per CubeSat)", "18", "₹29", 522,
             "Robu.in", "https://robu.in/product/hall-magnetic-sensor-module/"),
            ("SMAJ24A TVS ESD Protection Diodes (Bus Surge Suppression)", "20", "₹25", 500,
             "Robu.in", "https://robu.in/product/smaj24a-multicomp-pro-smaj24a-tvs-diode-smaj-unidirectional-24-v-43-v-do-214ac-sma-2-pins/"),
            ("Cornell Dubilier DGH105Q2R7 1F 2.7V Supercapacitors (-40°C to +85°C Rated)", "8", "₹120", 960,
             "DigiKey India", "https://www.digikey.in/en/products/detail/cornell-dubilier-knowles/DGH105Q2R7/7387508"),
            ("TAJB226M020RNJ 22µF Solid Tantalum Capacitors (Bus Decoupling)", "25", "₹14", 350,
             "Robu.in", "https://robu.in/product/22uf-35v-tantalum-capacitor-dip-pack-of-2/"),
            ("100µF 16V 2917 SMD Tantalum Capacitors (5V Rail Surge Hold-Up)", "6", "₹117", 702,
             "Robu.in", "https://robu.in/product/100uf-16v-2917-smd-tantalum-capacitor/"),
            ("Pro-Range 1500-Pc 1/4W 1% Metal Film Resistor Pack", "1 pack", "₹489", 489,
             "Robu.in", "https://robu.in/product/pro-range-new-1500pcs-75-kinds-specifications-x-20pcs-1-4w-metal-film-resistor-pack-error-1-common-component-package/"),
            ("0805 SMD Precision Resistors & Current-Sense Shunts", "2 packs", "₹240", 480,
             "Robu.in", "https://robu.in/product/1k-ohm-1-4w-0805-surface-mount-chip-resistor-pack-of-10/"),
            ("SMD 0805 X7R/C0G Ceramic Capacitor Sample Book (105 Values, 2,625 Pcs)", "1 kit", "₹4,144", 4144,
             "Fab.to.Lab", "https://www.fabtolab.com/smd-0805-capacitor-book-105-different-values-capacitors"),
            ("20AWG Single-Core PTFE (Teflon) Wire (30m — Flight Harness)", "30 m", "₹16", 480,
             "Robu.in", "https://robu.in/product/20awg-single-core-teflon-wire-black/"),
            ("2.54mm 1×40 Pin Gold Header Strips (Bench Debug Probes)", "10", "₹14", 140,
             "Robu.in", "https://robu.in/product/pcb-male-header-40-pin-kit-6-colours-5pcs-each/"),
            ("M2.5 / M3 Hex Standoffs & Screw Kits (3 Cubes)", "2 kits", "₹289", 578,
             "Robu.in", "https://robu.in/product/m2-5-x-6-mm-l-female-to-female-standoff-4-5mm-hex/"),
            ("Loctite 243 Medium Threadlocker (50 ml — Vibration Locking)", "1", "₹650", 650,
             "Moglix", "https://www.moglix.com/loctite-243-50ml-threadlocker-retaining-compounds/mp/msnvk13yw2y891"),
            ("Enamelled Copper Winding Wire Reels (3-Axis Torque Coils)", "4", "₹110", 440,
             "Robu.in", "https://robu.in/product/01mm-copper-soldering-wire-ppa-enamelled-repair-reel-durable/"),
            ("HumiSeal 1A33 Conformal Coating Spray (340 ml, Low Outgassing)", "1", "₹3,600", 3600,
             "DigiKey", "https://www.digikey.com/en/products/detail/ellsworth-adhesives/1A33-SPRAY-340ML/11494960"),
            ("Panasonic PGS Pyrolytic Graphite Sheets (EYG-S121810DP, 180×115mm)", "2", "₹3,100", 6200,
             "DigiKey", "https://www.digikey.com/en/products/detail/panasonic-industry/EYG-S121810DP/3088409"),
            ("50 mm × 33 m High-Temp Polyimide Kapton Wrap (Battery Insulation)", "1", "₹419", 419,
             "Robu.in", "https://robu.in/product/kapton-50mm-x-33m-high-temperature-resistant-tape-for-3d-printers/"),
            ("10 mm × 33 m Polyimide Kapton Insulating Tape Rolls", "3", "₹98", 294,
             "Robu.in", "https://robu.in/product/10mm-33m-100ft-high-temperature-heat-resistant-polyimide-kapton-tape-hot/"),
            ("0.5mm 50g Solder Wire + Soldering Flux Set", "1 set", "₹345", 345,
             "Robu.in", "https://robu.in/product/solder-wire-0-5mm-50g-b-type-35-tin-content/"),
            ("530-Pc Heat Shrink Tubing Kit (Harness Strain Relief)", "1 kit", "₹299", 299,
             "Robu.in", "https://robu.in/product/heat-shrink-tube-kit-combo-heat-shrink-tubes/"),
        ],
    ),
    (
        "Head 2: PCB, SMT Assembly & CNC Fabrication",
        [
            ("6-Layer High-Tg (170°C) ENIG PCBs + Turnkey SMT & Stencils (2 Batches)",
             "2 batches", "₹16,000", 32000,
             "Lion Circuits", "https://www.lioncircuits.com/pcb-assembly/"),
            ("Pocket-Milled CNC Al 6061-T6 2U Dispenser, Rails & 45° Miters",
             "1 set", "₹14,000", 14000,
             "Karkhana.io", "https://karkhana.io/"),
            ("N52/AlNiCo-5 Magnets, Graded-Z Al/Cu/HDPE Plates & 32 AWG Nichrome Wire",
             "1 set", "₹8,000", 8000,
             "Kushal Metal", "https://www.kushalmetal.com/"),
            ("3D-Printed Bench Alignment Jigs & Air-Bearing Cradles (Ground Use Only)",
             "1 batch", "₹4,000", 4000,
             "Robu.in 3D Print", "https://robu.in/robu-launched-3d-printing-service-instant-quotation-multicolor-printing/"),
        ],
    ),
    (
        "Head 3: Testing and Calibrations",
        [
            ("Air-Bearing Docking Test Rig (8mm Toughened Glass Slab + 3-Point Pucks)",
             "1 rig", "₹14,000", 14000,
             "Anna Univ / CCM", "https://www.annauniv.edu/CCM/test.html"),
            ("Random & Sine Vibration Test Slot (Stowed 2U, 14.1 Grms Profile)",
             "1 slot", "₹18,000", 18000,
             "IIT Madras CEC", "https://cec.iitm.ac.in/environmental-testing/"),
            ("Thermal-Vacuum (TVAC) Test Slot (-20°C..+80°C Powered / -40°C Survival)",
             "1 slot", "₹20,000", 20000,
             "IN-SPACe / ETDC", "https://www.inspace.gov.in/inspace?id=inspace_standard_test_facilities_page"),
        ],
    ),
    (
        "Head 4: Local Travel & Contingency Reserve",
        [
            ("Local Travel (Chennai Fabrication Vendors, IITM, ETDC & Mentor Reviews)",
             "LS", "₹8,000", 8000,
             "TNSCST Norms", "https://www.stqc.gov.in/en/etdc-chennai"),
            ("Import Customs/IGST Buffer (DigiKey), Hardware Spares & Contingency Reserve",
             "LS", "₹15,627", 15627,
             "TNSCST Contingency", ""),
        ],
    ),
]


def build_document() -> None:
    """Create the exact 5-page TNSCST PDF replica in Word + ISRO-optimized enclosures."""
    head_totals = [sum(item[3] for item in items) for _, items in BOM_GROUPS]
    grand_total = sum(head_totals)

    doc = Document()

    for sec in doc.sections:
        sec.page_width = Inches(8.27)
        sec.page_height = Inches(11.69)
        sec.top_margin = Inches(0.48)
        sec.bottom_margin = Inches(0.55)
        sec.left_margin = Inches(0.70)
        sec.right_margin = Inches(0.70)
        add_page_border(sec)

    # =========================================================================
    # PAGE 1 : EXACT CIRCULAR / INTRODUCTION (1-TO-1 REPLICA OF PDF PAGE 1)
    # =========================================================================
    add_official_header(doc)

    add_para(doc, "Introduction", size=10.5, bold=True, space_before=6, space_after=6)
    add_para(
        doc,
        "Hon’ble Chief Minister of Tamil Nadu envisaged prosperous and developed Tamil Nadu in the first cabinet "
        "meeting conducted on 05.06.2026. The cabinet meeting approved a Vision Document captioned “VETRI TAMILZHAGAM” "
        "wherein it was mentioned that “Government Funding will be provided for 10 Satellite Design projects carried "
        "out by Engineering Students”. Accordingly, the Government have issued a G.O.(Ms)No.170 of Higher Education (B2) "
        "Department, dated 18.11.2026 for implementation of Student Research Programme on Satellite Design by Tamil Nadu "
        "State Council for Science and Technology, DOTE Campus, Chennai – 25.",
        size=10.5, align=WD_ALIGN_PARAGRAPH.JUSTIFY, first_line_indent=0.45, space_after=8, line_spacing=1.22,
    )

    add_para(doc, "Objective", size=10.5, bold=True, space_before=4, space_after=6)
    add_para(
        doc,
        "To accelerate space tech research by funding final year Engineering Students (UG / PG) in Tamil Nadu "
        "to build functional satellite sub systems, payloads or Cubesat Models within the timeline of 6 months.",
        size=10.5, align=WD_ALIGN_PARAGRAPH.JUSTIFY, first_line_indent=0.45, space_after=8, line_spacing=1.22,
    )

    add_para(doc, "Summary", size=10.5, bold=True, space_before=4, space_after=6)
    add_para(
        doc,
        "This Scheme will provide financial support for 10 projects to be carried out by Engineering Students from "
        "Tamil Nadu to design a student satellite project. The initiative aims to provide hands-on experience in space "
        "technology, satellite systems engineering, electronics, communication systems, software development and mission planning.",
        size=10.5, align=WD_ALIGN_PARAGRAPH.JUSTIFY, first_line_indent=0.45, space_after=8, line_spacing=1.22,
    )
    add_para(
        doc,
        "The project will foster innovation, research capabilities and practical aerospace skills among young engineers "
        "while contributing to India's growing space ecosystem. Through mentorship from industry experts and academic "
        "institutions, the students will gain valuable exposure to real-world satellite development processes.",
        size=10.5, align=WD_ALIGN_PARAGRAPH.JUSTIFY, first_line_indent=0.45, space_after=10, line_spacing=1.22,
    )

    add_para(doc, "Submission of Application :", size=10.5, bold=True, space_before=4, space_after=6)
    p_sub_p1 = add_para(doc, align=WD_ALIGN_PARAGRAPH.JUSTIFY, first_line_indent=0.45, space_after=36, line_spacing=1.22)
    add_run(
        p_sub_p1,
        "Two Copies of Completed Applications in the specified format attached herewith should be submitted to "
        "“The Member Secretary, Tamil Nadu State Council for Science and Technology, DOTE Campus, Chennai – 600 025” "
        "along with relevant enclosures ",
        size=10.5,
    )
    add_run(p_sub_p1, "on or before 22.12.2026 at 5.00 p.m.", size=10.5, bold=True)

    add_para(doc, "MEMBER SECRETARY", size=10.5, bold=True, align=WD_ALIGN_PARAGRAPH.RIGHT, space_before=18, space_after=0)

    # =========================================================================
    # PAGE 2 : EXACT REPLICA OF PDF PAGE 2
    # =========================================================================
    doc.add_page_break()
    add_official_header(doc)

    p_obj = add_para(doc, left_indent=1.45, hanging_indent=1.45, space_before=1, space_after=5, line_spacing=1.12)
    p_obj.paragraph_format.tab_stops.add_tab_stop(Inches(1.05))
    p_obj.paragraph_format.tab_stops.add_tab_stop(Inches(1.45))
    add_run(p_obj, "Objective\t:\t", size=10.0, bold=True)
    add_run(
        p_obj,
        "To accelerate space tech research by funding final year Engineering Students (UG / PG) "
        "in Tamil Nadu to build functional satellite sub systems, payloads or Cubesat Models within "
        "the timeline of 6 months.",
        size=10.0,
    )

    add_part_row(doc, "Part-I", "PROJECT IDENTITY")

    add_filled_field(
        doc, "i.", "Project Title",
        [(
            "SPARC-3 (Stowed PCB Autonomous Reconfigurable CubeSat-3): Fault-Tolerant 52 TOPS Distributed Compute & "
            "Autonomous Space-Debris Tracking 3-CubeSat Cluster in One 2U Slot",
            {"bold": True},
        )],
        indent=1.80, hang=0.35, space_after=4,
    )

    p_df = add_para(doc, "ii.\tDomain Focus Area (Tick Relevant)", size=10.0, left_indent=1.80, hanging_indent=0.35, space_after=2)
    p_df.paragraph_format.tab_stops.add_tab_stop(Inches(1.80))

    for checked, label in [
        (False, "Payload Design (Imaging / Sensors)"),
        (False, "Telemetry and Communication (TT and C)"),
        (True, "On-board Data Handling and AI"),
        (False, "Electrical Power System (EPS)"),
        (True, "Structural Design & Thermal Control"),
    ]:
        pd = add_para(doc, left_indent=2.15, hanging_indent=0.25, space_after=1.5)
        pd.paragraph_format.tab_stops.add_tab_stop(Inches(2.15))
        add_run(pd, "☑\t" if checked else "o\t", size=10.0, bold=checked)
        add_run(pd, label, size=10.0, bold=checked)

    p_abs_h = add_para(doc, left_indent=1.80, hanging_indent=0.35, space_before=3, space_after=2)
    p_abs_h.paragraph_format.tab_stops.add_tab_stop(Inches(1.80))
    add_run(p_abs_h, "iii.\tAbstract (Max 150 words)\n", size=10.0)
    add_run(p_abs_h, "(Briefly summarize the technical objective and what will be ready by 6 months)", size=9.8)

    abstract_text = (
        "Standard CubeSats allocate a full dispenser volume to a single rigid chassis, operate on sub-0.1 TOPS microcontrollers without "
        "fault recovery, and remain optically blind to co-orbiting debris immediately after launch separation. SPARC-3 resolves these three "
        "constraints by stowing three flat-packed origami satellites—combining Raspberry Pi CM5 (eMMC) computers and 52 TOPS Hailo-8/8L M.2 "
        "accelerators—within one 2U POEM-4 slot (<= 2.28 kg). Upon deployment, BeCu spring hinges, SS 304 alignment dowels, and magnetic "
        "latches assemble three rigid 1U buses without actuators. Duty-cycled 60 s bursts via 0 W TI TPS25982 eFuses and dry Panasonic PGS "
        "graphite sinks hold thermal rise below 0.7°C, powering OV9281 global-shutter debris tracking (50 m–5 km) and <1 s FRAM/LoRa task "
        "migration over 436.5 MHz to an RTL-SDR V4/Yagi receiver. Three prototypes undergo 14.1 Grms vibration and TVAC testing in six months."
    )
    assert len(abstract_text.split()) <= 150, f"Abstract too long: {len(abstract_text.split())}"
    add_para(doc, abstract_text, size=9.2, left_indent=1.80, space_after=4, line_spacing=1.08)

    add_part_row(doc, "Part-II", "TEAM PROFILE & ELIGIBILITY (TAMIL NADU INSTITUTIONS)")
    add_para(
        doc,
        "(Cross Disciplinary Teams example Aeronautical, Aerospace, ECE, Mechanical & CSE together are highly encouraged)",
        size=9.5, left_indent=1.45, space_after=3,
    )

    p_l = add_para(doc, left_indent=1.80, hanging_indent=0.35, space_after=2)
    p_l.paragraph_format.tab_stops.add_tab_stop(Inches(1.80))
    add_run(p_l, "1.\tLead Student Innovator (Primary Contact)", size=10.0)

    add_filled_field(doc, "i.", "Full Name", [("Nandheesa Prasad K (Reg. No.: 192511181)", {"bold": True})], indent=2.15, hang=0.35, space_after=2.5)
    add_filled_field(
        doc, "ii.", "Student E-mail ID, Mobile & Aadhar Number",
        [
            ("192511181.simats@saveetha.com | +91-9087237559 | 9048-6897-7089", {}),
        ],
        indent=2.15, hang=0.35, space_after=2.5,
    )
    add_filled_field(
        doc, "iii.", "Course & Branch (B.E. / B.Tech. / M.E. / M.Tech)",
        [
            ("\nB.E. — Computer Science and Engineering (CSE), Final Year", {}),
            ("  (Specify)", {"underline": False}),
        ],
        indent=2.15, hang=0.35, space_after=2,
    )

    # =========================================================================
    # PAGE 3 : EXACT REPLICA OF PDF PAGE 3
    # =========================================================================
    doc.add_page_break()

    add_filled_field(
        doc, "iv.", "Affiliation (Anna University / Deemed University / Autonomous) & Institutional Address",
        [
            ("Deemed University — Saveetha Institute of Medical and Technical Sciences (SIMATS Engineering), "
             "Saveetha Nagar, Thandalam, Chennai – 602 105, Tamil Nadu", {}),
        ],
        indent=2.15, hang=0.35, space_after=5,
    )
    add_filled_field(
        doc, "v.", "District & Pin code",
        [("Kancheepuram District — 602 105", {})],
        indent=2.15, hang=0.35, space_after=5,
    )
    add_filled_field(
        doc, "vi.", "Institutional E-mail Id & Mobile Number",
        [("[FILL: Official Institutional E-mail Id & Mobile / Landline Number]", {"bold": True, "color": COLOR_FILL_ALERT, "highlight": True})],
        indent=2.15, hang=0.35, space_after=8,
    )

    p_tm = add_para(doc, left_indent=1.80, hanging_indent=0.35, space_after=3)
    p_tm.paragraph_format.tab_stops.add_tab_stop(Inches(1.80))
    add_run(p_tm, "2.\tTeam Members (Maximum 2 additional)", size=10.0)

    team_members = [
        (
            "Team Member -I",
            "Prithvi Raaj Kumar L (Reg. No.: 192512275)",
            "B.E. — Electronics and Communication Engineering (ECE)",
            "192512275.simats@saveetha.com | +91-7418599407 | 6595-0219-6667",
        ),
        (
            "Team Member -II",
            "Abishek J (Reg. No.: 192524131)",
            "B.Tech. — Artificial Intelligence and Data Science",
            "192524131.simats@saveetha.com | +91-9345378733 | 3733-8823-0295",
        ),
    ]
    for tm_label, tm_name, tm_branch, tm_contact in team_members:
        ptm = add_para(doc, left_indent=1.80, space_before=2, space_after=2)
        add_run(ptm, tm_label, size=10.0, underline=True)
        add_filled_field(doc, "i.", "Full Name", [(tm_name, {"bold": True})], indent=2.15, hang=0.35, space_after=2)
        add_filled_field(
            doc, "ii.", "Course & Branch (B.E. / B.Tech. / M.E./ M.Tech)",
            [(tm_branch, {}), ("  (Specify)", {"underline": False})],
            indent=2.15, hang=0.35, space_after=2,
        )
        add_filled_field(
            doc, "iii.", "Student E-mail ID, Mobile & Aadhar Number",
            [(tm_contact, {})],
            indent=2.15, hang=0.35, space_after=4,
        )

    p_pg = add_para(doc, left_indent=1.80, hanging_indent=0.35, space_before=4, space_after=4)
    p_pg.paragraph_format.tab_stops.add_tab_stop(Inches(1.80))
    add_run(p_pg, "3.\tProject Guide / Faculty Advisor", size=10.0)

    add_filled_field(
        doc, "i.", "Name and Designation",
        [("[FILL: Dr. / Prof. Name, Designation]", {"bold": True, "color": COLOR_FILL_ALERT, "highlight": True})],
        indent=2.15, hang=0.35, space_after=4,
    )

    # =========================================================================
    # PAGE 4 : EXACT REPLICA OF PDF PAGE 4
    # =========================================================================
    doc.add_page_break()

    add_filled_field(
        doc, "ii.", "Department and Institutional address",
        [
            ("Department of CSE / ECE, SIMATS Engineering, Saveetha Nagar, Thandalam, Chennai – 602 105", {}),
        ],
        indent=2.15, hang=0.35, space_after=4,
    )
    add_filled_field(
        doc, "iii.", "Experience in Space Tech / Embedded System (years)",
        [
            ("[FILL: X years]", {"bold": True, "color": COLOR_FILL_ALERT, "highlight": True}),
            (" (enclose Brief Bio-data)", {"underline": False}),
        ],
        indent=2.15, hang=0.35, space_after=4,
    )
    add_filled_field(
        doc, "iv.", "Mobile Number and E-mail ID",
        [("[FILL: +91-XXXXXXXXXX | guide@college.edu]", {"bold": True, "color": COLOR_FILL_ALERT, "highlight": True})],
        indent=2.15, hang=0.35, space_after=6,
    )

    add_part_row(doc, "Part-III", "TECHNICAL PLAN (Attach Separate Sheet if required, Max 3 pages)", space_before=4)

    add_filled_field(
        doc, "i.", "90 day Milestone : What Component or software simulation will be fully operational by day 90 ?",
        [(
            "\n(1) 2U flat-packed stack of 3 satellites (~138 mm, <= 2.28 kg) proving actuator-free spring deployment on an air-bearing rig; "
            "(2) Functional bench demonstration of <1 s FRAM/LoRa AI task failover under injected overcurrent faults plus 436.5 MHz ground telemetry; "
            "(3) Quantized Hailo-8/8L optical streak-detection pipeline tracking moving targets on global-shutter OV9281 sensors.",
            {"size": 9.1, "underline": False},
        )],
        indent=1.80, hang=0.35, space_after=3, underline_val=False,
    )
    add_filled_field(
        doc, "ii.", "Materials (Critical Spares) : List long lead electronic components or sensors that required immediate procurement upon selection.",
        [(
            "\n1× RPi CM5 (8GB/32GB eMMC) + 2× CM5 (4GB/32GB eMMC), 1× Hailo-8 (26 TOPS) + 2× Hailo-8L (13 TOPS) NPU modules, Hirose DF40C & M.2 sockets, "
            "3× Arducam OV9281 cameras + 16mm narrow-FOV lenses, 20× Anysolar SM141K10LVS cells, BQ24650 MPPT ICs, 8× NCR18650GA cells, 6× TPS25982 eFuses, "
            "4× SX1268 LoRa transceivers, RTL-SDR V4 + Yagi antenna, Panasonic PGS graphite sheets, HumiSeal coating & 6-layer ENIG PCBs.",
            {"size": 9.1, "underline": False},
        )],
        indent=1.80, hang=0.35, space_after=3, underline_val=False,
    )
    add_filled_field(
        doc, "iii.", "Lab Facilities Available : Details of Specific Labs inside your college (example RF Lab, Clean Room, CNC Machine Shop, IoT Lab) that will be used for this project.",
        [(
            "\nIn-house IoT & Embedded Systems Lab (PCB bring-up, solar/thermal testing, STM32 TMR, LoRa RF link tests) "
            "and Computing & AI Lab (CAD/FEA, Hailo Dataflow Compiler .hef quantization, star-field RSO/failover sims); external CNC/PCB vendors "
            "and IIT Madras CEC / ETDC Chennai / Anna University vibration and thermal-vacuum test facilities.",
            {"size": 9.1, "underline": False},
        )],
        indent=1.80, hang=0.35, space_after=5, underline_val=False,
    )

    add_part_row(doc, "Part-IV", "BUDGET & MILESTONES (Max. Rs.4,50,000/-)", space_before=4)

    b_tbl = doc.add_table(rows=1, cols=3)
    b_tbl.alignment = WD_TABLE_ALIGNMENT.RIGHT
    set_table_borders(b_tbl, color="000000", sz="6")

    b_widths_in = [0.55, 3.60, 1.15]
    b_widths = [Inches(w) for w in b_widths_in]
    for idx, text in enumerate(["Sl.\nNo.", "Expenses Head", "Estimated\nCost\n(INR)"]):
        c = b_tbl.cell(0, idx)
        c.width = b_widths[idx]
        c.vertical_anchor = WD_ALIGN_VERTICAL.TOP
        set_cell_margins(c, top=45, bottom=45, left=75, right=75)
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if idx == 2 else WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        add_run(p, text, size=9.5)

    for sl, head_txt, amt in [
        ("1.", "Components & Hardware\n(eg.,Sensors, Transceivers, Solar Cells etc.,)", head_totals[0]),
        ("2.", "Fabrication & PCB Printing (eg.,3D\nPrinting, Chassis Milling, Custom PCB’s etc.,)", head_totals[1]),
        ("3.", "Testing and Calibrations (eg.,Hiring\nexternal environmental / vibration test facilities)", head_totals[2]),
        ("4.", "Contingency and Local Travel (eg.,for\ntesting / mentor consultation)", head_totals[3]),
    ]:
        row = b_tbl.add_row()
        c0, c1, c2 = row.cells[0], row.cells[1], row.cells[2]
        for idx, c in enumerate([c0, c1, c2]):
            c.width = b_widths[idx]
            c.vertical_anchor = WD_ALIGN_VERTICAL.TOP
            set_cell_margins(c, top=40, bottom=40, left=75, right=75)
        p0 = c0.paragraphs[0]
        p0.paragraph_format.space_after = Pt(0)
        add_run(p0, sl, size=9.5)
        p1 = c1.paragraphs[0]
        p1.paragraph_format.space_after = Pt(0)
        p1.paragraph_format.line_spacing = 1.10
        add_run(p1, head_txt, size=9.5)
        p2 = c2.paragraphs[0]
        p2.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        p2.paragraph_format.space_after = Pt(0)
        add_run(p2, fmt_inr(amt), size=9.5, bold=True)

    tot_row = b_tbl.add_row()
    c_lbl = tot_row.cells[0].merge(tot_row.cells[1])
    c_tot = tot_row.cells[2]
    set_cell_margins(c_lbl, top=40, bottom=40, left=75, right=75)
    set_cell_margins(c_tot, top=40, bottom=40, left=75, right=75)
    p_tl = c_lbl.paragraphs[0]
    p_tl.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_tl.paragraph_format.space_after = Pt(0)
    add_run(p_tl, "Total", size=10.0)
    p_tv = c_tot.paragraphs[0]
    p_tv.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_tv.paragraph_format.space_after = Pt(0)
    add_run(p_tv, fmt_inr(grand_total), size=10.0, bold=True)
    set_fixed_col_widths(b_tbl, b_widths_in)

    # =========================================================================
    # PAGE 5 : EXACT REPLICA OF PDF PAGE 5
    # =========================================================================
    doc.add_page_break()

    add_para(doc, "MILESTONE", size=10.5, left_indent=1.60, space_before=6, space_after=8)
    for code, m_time, official_txt in [
        ("i.", "Month 1", "Finalization of Schematics, Component Sourcing and Design Review"),
        ("ii.", "Month 2-3", "Procurement and Breadboard level Subsystem Assembly"),
        ("iii.", "Month 4-5", "Hardware–in–the– Loop integration, Structural Assembly and Software Flashing"),
        ("iv.", "Month 6", "Environmental Testing, Simulation Runs, Final Presentation and Closure report"),
    ]:
        pm = add_para(doc, left_indent=3.05, hanging_indent=1.05, space_before=0, space_after=8, line_spacing=1.18)
        pm.paragraph_format.tab_stops.add_tab_stop(Inches(2.25))
        pm.paragraph_format.tab_stops.add_tab_stop(Inches(2.95))
        pm.paragraph_format.tab_stops.add_tab_stop(Inches(3.05))
        add_run(pm, f"{code}\t{m_time}\t:\t{official_txt}", size=10.5)

    add_part_row(doc, "Part-V", "INSTITUTIONAL ENDORSEMENT", space_before=10)

    p_dec = add_para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=10, space_after=10)
    add_run(p_dec, "Declaration by the Student Team", size=10.5, bold=True, underline=True)
    add_para(
        doc,
        "We commit to complete the proposed Satellite Design Project within 6 Months period.",
        size=10.5, space_after=14,
    )
    add_para(doc, "Signature of Team", size=10.5, space_after=22)

    p_tsig = add_para(doc, space_after=24)
    add_run(p_tsig, "1.______________                   2. _____________                   3._____________", size=10.5)

    p_end = add_para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=6, space_after=10)
    add_run(p_end, "Endorsement by Head of the Institution", size=10.5, bold=True, underline=True)
    add_para(
        doc,
        "It is certified that the applicants are final year students of (UG / PG) this Institution. "
        "It is also certified that the Institution guarantees uninterrupted access to laboratory infrastructure "
        "and will ensure expedited administrative clearance for purchasing components for the above project.",
        size=10.5, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_after=48, line_spacing=1.22,
    )

    sig_tbl = doc.add_table(rows=1, cols=3)
    sig_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    remove_table_borders(sig_tbl)
    set_fixed_col_widths(sig_tbl, [2.28, 2.28, 2.28])
    for idx, lbl in enumerate([
        "Guide\nSignature",
        "Head of the Department\nSignature",
        "Registrar / Principal\nSignature with Seal",
    ]):
        c = sig_tbl.cell(0, idx)
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(12)
        p.paragraph_format.space_after = Pt(2)
        add_run(p, lbl, size=10.5)

    p_note = add_para(doc, space_before=28, space_after=2, line_spacing=1.18, align=WD_ALIGN_PARAGRAPH.JUSTIFY)
    add_run(p_note, "Note: ", size=10.5, bold=True, underline=True)
    add_run(
        p_note,
        "Two Copies of Completed Applications in the above specified format should be submitted to "
        "“The Member Secretary, Tamil Nadu State Council for Science and Technology, DOTE Campus, "
        "Chennai – 600 025” along with relevant enclosures ",
        size=10.5,
    )
    add_run(p_note, "on or before 22.12.2026 at 5.00 p.m.", size=10.5, bold=True)

    # =========================================================================
    # ENCLOSURE 1 : SEPARATE SHEET FOR PART-III TECHNICAL PLAN (MAX 3 PAGES)
    # =========================================================================
    doc.add_page_break()

    p_ann = add_para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=0, space_after=2)
    add_run(p_ann, "SEPARATE SHEET FOR PART-III : TECHNICAL PLAN (MAX 3 PAGES)", size=11, bold=True, underline=True)
    p_sub = add_para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=6)
    add_run(
        p_sub,
        "Project: SPARC-3 (Stowed PCB Autonomous Reconfigurable CubeSat-3) — 3 Flat-Packed Origami Cubes in One 2U POEM-4 Slot",
        size=9.5, italic=True, color=COLOR_MUTED,
    )
    add_bottom_border(p_sub, color="000000", sz="6")

    add_para(doc, "1. Mission Problem Statement & System Architecture", size=10.5, bold=True, space_before=4, space_after=3)
    add_para(
        doc,
        "While INSAT-3DS and Oceansat-3 address operational Earth and meteorological observation, small CubeSats still face three core engineering "
        "constraints: low volumetric packing efficiency inside launch dispensers, radiation susceptibility of single-node onboard processors, and "
        "optical unawareness of nearby objects immediately following separation. SPARC-3 addresses all three within a single 2U POEM-4 envelope:",
        size=9.1, space_after=4, line_spacing=1.12,
    )

    cmp_tbl = doc.add_table(rows=5, cols=3)
    cmp_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(cmp_tbl, color="CBD5E1", sz="4")
    cmp_widths = [1.45, 2.55, 2.85]
    cmp_rows = [
        ("Subsystem", "Conventional 1U / 2U CubeSat", "SPARC-3 Architecture"),
        ("Launch Volume", "Allocates one rigid 2U structure to a single spacecraft.", "Stows 3 flat-packed satellites (~46 mm each, <= 138 mm stack) inside one 2U dispenser."),
        ("Deployment Mechanism", "Motorized actuators add mass and cold-welding jam risk.", "Actuator-free: dual burn-wires + BeCu hinges lock onto SS 304 dowels & corner magnets."),
        ("Compute & Redundancy", "<0.1 TOPS MCU; single radiation latch-up halts payload.", "52 TOPS cluster (CM5 + Hailo-8/8L); FRAM + LoRa migrate tasks to sibling cubes in <1 s."),
        ("Conjunction Awareness", "Relies solely on delayed ground radar passes (NETRA gap).", "Global-shutter OV9281 sensors track sunlit objects (50 m–5 km) during Days 1–14 post-release."),
    ]
    for r_idx, row_vals in enumerate(cmp_rows):
        for c_idx, txt in enumerate(row_vals):
            cell = cmp_tbl.cell(r_idx, c_idx)
            set_cell_margins(cell, top=32, bottom=32, left=60, right=60)
            if r_idx == 0:
                set_cell_shading(cell, "E2E8F0")
            elif c_idx == 2:
                set_cell_shading(cell, "F0FDF4")
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.08
            add_run(p, txt, size=8.4, bold=(r_idx == 0 or c_idx == 0))
    set_fixed_col_widths(cmp_tbl, cmp_widths)

    add_para(doc, "2. Subsystem Design & Operational Principles", size=10.5, bold=True, space_before=6, space_after=3)
    for head, body in [
        ("1. Two-Stage Origami Deployment Kinematics: ",
         "Each spacecraft launches stowed flat (<= 46 mm thickness). Following rail ejection, Burn-Wire #1 releases the 4 side walls (±X, ±Y) to rotate 90° "
         "onto SS 304 dowel-pinned 45° aluminum stops; Burn-Wire #2 subsequently closes the top lid (+Z) without edge interference. Corner magnets suppress "
         "rebound, dual-redundant gold pogo pins mate bus lines, and a continuous BeCu flex spine maintains wired RF continuity to the top lid."),
        ("2. Duty-Cycled Thermal & Eclipse Power Budget: ",
         "To prevent vacuum overheating on a ~0.45 W orbit-average solar bus (2-cell series Anysolar SM141K10LVS feeding TI BQ24650 2S MPPT), TI TPS25982 eFuses power-gate CM5 + Hailo-8/8L at 0.00 W idle and enable "
         "60 s operational bursts (0.097 Wh). Dry Panasonic PGS graphite sheets conduct heat into the aluminum structure (<0.7°C rise); TMP117 sensors enforce battery charge-inhibit below 0°C on 2S1P NCR18650GA packs (23.8 Wh)."),
        ("3. Latch-Up Protection & Distributed Task Migration: ",
         "Upon detecting a single-event overcurrent transient, TPS25982 interrupts rail power within <1 µs. The voting STM32F401 supervisor preserves "
         "execution state in non-volatile FM24C04B FRAM and dispatches queued .hef inference workloads over 436.5 MHz SX1268 LoRa to healthy sibling nodes."),
        ("4. On-Board Edge Filtering & Telemetry Downlink: ",
         "Arducam OV9281 sensors paired with 16mm M12 lenses (13.7° HFOV, 0.188 mrad/px) avoid rolling-shutter distortion under 3-axis B-Cross + tetra3 attitude estimation, while BPW34 photodiodes "
         "inhibit captures toward direct solar glare. Onboard inference transmits <2 KB detection coordinates to an RTL-SDR V4 + 16 dBi Yagi ground station."),
    ]:
        pa = add_para(doc, space_before=0, space_after=3.0, line_spacing=1.10, left_indent=0.12)
        add_run(pa, head, size=8.8, bold=True)
        add_run(pa, body, size=8.8)

    add_para(doc, "3. Implementation Schedule (Day 90 & Month 6 Milestones)", size=10.5, bold=True, space_before=4, space_after=2)
    for h, b in [
        ("Day 90 — Structural Deployment & Fault-Failover Validation: ",
         "Fabricate the 2U stack (<= 2.28 kg), verify 90° origami locking on an 8 mm glass air-bearing table, validate <1 s LoRa task migration under injected current faults, and benchmark OV9281 streak detection."),
        ("Month 6 — Environmental Qualification & Closure: ",
         f"Execute random vibration (14.1 Grms at IIT Madras CEC) and thermal-vacuum (-20°C to +80°C powered, -40°C unpowered survival via IN-SPACe / ETDC) qualification on the complete Rs. {fmt_inr(grand_total)}/- engineering assembly."),
    ]:
        p = add_para(doc, left_indent=0.15, space_after=2.0, line_spacing=1.09)
        add_run(p, "• " + h, size=8.8, bold=True)
        add_run(p, b, size=8.8)

    add_para(doc, "4. Mechanical Packaging & Wall Allocation (96 × 96 mm Faces)", size=10.5, bold=True, space_before=4, space_after=2)
    for h, b in [
        ("Wall 1 (Base Plate): ",
         "CM5 + Hailo-8/8L (~7 mm stacked), Panasonic PGS graphite heat spreader, Kapton-insulated 2S1P NCR18650GA cells, TPS25982 eFuse, and baffled OV9281 optical head."),
        ("Walls 2–5 (Folding Side Panels): ",
         "External Anysolar monocrystalline solar arrays + BPW34 Sun sensors; internal 3-axis torque windings, STM32G030 monitors, SS 304 dowels, and magnetic latches."),
        ("Wall 6 (Top Lid): ",
         "External solar cells + deployable 436.5 MHz monopole whip; internal SX1268 TCXO radio, STM32F401 OBC, BNO085 IMU, and MMC5983MA magnetometer."),
    ]:
        p = add_para(doc, left_indent=0.15, space_after=1.8, line_spacing=1.09)
        add_run(p, "• " + h, size=8.7, bold=True)
        add_run(p, b, size=8.7)

    if DIAGRAM_IMG.exists():
        p_img = add_para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=5, space_after=2)
        p_img.add_run().add_picture(str(DIAGRAM_IMG), width=Inches(6.05))
        p_cap = add_para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=2)
        add_run(
            p_cap,
            "Fig. 1 — SPARC-3 Operational Architecture: 2U Stowed Configuration, Origami Deployment, Fault-Tolerant Processing & Ground Downlink.",
            size=8.0, italic=True, color=COLOR_MUTED,
        )

    # =========================================================================
    # ENCLOSURE 2 : ITEMIZED BUDGET & COMPONENT LINKS
    # =========================================================================
    doc.add_page_break()

    p_bann = add_para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, space_before=0, space_after=2)
    add_run(p_bann, "ENCLOSURE 2 : ITEMIZED BUDGET & COMPONENT LINKS (PART-IV)",
            size=10.5, bold=True, underline=True)
    p_bsub = add_para(doc, align=WD_ALIGN_PARAGRAPH.CENTER, space_after=6)
    add_run(
        p_bsub,
        f"Bill of Materials — SPARC-3 (Total: ₹{fmt_inr(grand_total)}/- Incl. GST)",
        size=8.8, italic=True, color=COLOR_MUTED,
    )
    add_bottom_border(p_bsub, color="000000", sz="6")

    bom_tbl = doc.add_table(rows=1, cols=6)
    bom_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(bom_tbl, color="000000", sz="4")

    bom_widths = [Inches(0.35), Inches(2.20), Inches(0.55), Inches(0.72), Inches(0.80), Inches(2.25)]
    for idx, text in enumerate(["Sl.", "Component / Item Description", "Qty", "Unit\n(INR)", "Total\n(INR)", "Supplier & Product Link"]):
        c = bom_tbl.cell(0, idx)
        c.width = bom_widths[idx]
        c.vertical_anchor = WD_ALIGN_VERTICAL.CENTER
        set_cell_shading(c, "E2E8F0")
        set_cell_margins(c, top=35, bottom=35, left=45, right=45)
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if idx in (0, 2, 3, 4) else WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        add_run(p, text, size=8.2, bold=True)

    sl_counter = 1
    for group_idx, (group_name, items) in enumerate(BOM_GROUPS):
        grp_row = bom_tbl.add_row()
        gc = grp_row.cells[0].merge(grp_row.cells[5])
        set_cell_shading(gc, "F8FAFC")
        set_cell_margins(gc, top=28, bottom=28, left=50, right=50)
        gp = gc.paragraphs[0]
        gp.paragraph_format.space_before = Pt(0)
        gp.paragraph_format.space_after = Pt(0)
        add_run(gp, f"{group_name}  (Subtotal: ₹{fmt_inr(head_totals[group_idx])})", size=8.2, bold=True)

        for desc, qty, unit_str, line_amt, vendor, url in items:
            row = bom_tbl.add_row()
            vals = [str(sl_counter), desc, qty, unit_str, f"₹{fmt_inr(line_amt)}", vendor]
            for c_idx, val in enumerate(vals):
                c = row.cells[c_idx]
                c.width = bom_widths[c_idx]
                c.vertical_anchor = WD_ALIGN_VERTICAL.TOP
                set_cell_margins(c, top=22, bottom=22, left=45, right=45)
                p = c.paragraphs[0]
                p.paragraph_format.space_before = Pt(0)
                p.paragraph_format.space_after = Pt(0)
                p.paragraph_format.line_spacing = 1.04
                if c_idx == 0:
                    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    add_run(p, val, size=7.4)
                elif c_idx in (2, 3, 4):
                    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT if c_idx in (3, 4) else WD_ALIGN_PARAGRAPH.CENTER
                    add_run(p, val, size=7.4, bold=(c_idx == 4))
                elif c_idx == 5:
                    if url:
                        add_run(p, vendor + "\n", size=7.3, bold=True)
                        add_hyperlink(p, url, url, size=6.2)
                    else:
                        add_run(p, vendor, size=7.3, bold=True)
                else:
                    add_run(p, val, size=7.4)
            sl_counter += 1

    gt_row = bom_tbl.add_row()
    c_gt_lbl = gt_row.cells[0].merge(gt_row.cells[3])
    c_gt_val = gt_row.cells[4]
    c_gt_note = gt_row.cells[5]
    for cell in (c_gt_lbl, c_gt_val, c_gt_note):
        set_cell_shading(cell, "E2E8F0")
        set_cell_margins(cell, top=35, bottom=35, left=45, right=45)
    p_gl = c_gt_lbl.paragraphs[0]
    p_gl.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_gl.paragraph_format.space_after = Pt(0)
    add_run(p_gl, "GRAND TOTAL (Incl. 18% GST)", size=8.4, bold=True)
    p_gv = c_gt_val.paragraphs[0]
    p_gv.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_gv.paragraph_format.space_after = Pt(0)
    add_run(p_gv, f"₹{fmt_inr(grand_total)}", size=8.6, bold=True)
    p_gn = c_gt_note.paragraphs[0]
    p_gn.paragraph_format.space_after = Pt(0)
    add_run(p_gn, "Part-IV Verified Total", size=7.6, bold=True)
    set_fixed_col_widths(bom_tbl, [0.35, 2.20, 0.55, 0.72, 0.80, 2.25])

    doc.save(str(OUT_DOCX))
    print(f"Saved ISRO-Optimized TNSCST Word copy to: {OUT_DOCX}")
    print(f"Head totals: {[fmt_inr(x) for x in head_totals]} | Grand total: {fmt_inr(grand_total)}")


if __name__ == "__main__":
    build_document()
