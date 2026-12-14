"""
Generate a crisp, vector-clean, zero-illustration SPARC-3 Mission Flowchart
matching the minimalist 3D-pill step-card style and save to
assets/sparc3_kaggle_flowchart.jpg (rendered at 2x resolution & LANCZOS-downsampled).
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Users\Nandheesaprasad\.gemini\antigravity\scratch\SSGP")
OUT_IMG = ROOT / "assets" / "sparc3_kaggle_flowchart.jpg"

W, H = 1200, 900
S = 2  # 2x supersampling for crisp anti-aliased strokes & curves

BG_CREAM = (250, 249, 247)
PEACH_FOOTER = (247, 207, 195)
PEACH_CARD = (250, 218, 208)
PEACH_SHADOW = (246, 204, 192)
WHITE = (255, 255, 255)
COBALT_BADGE = (74, 103, 214)
CORAL_SHADOW = (224, 108, 98)
CORAL_TEXT = (196, 78, 70)
MINT_SHADOW = (182, 224, 198)
MINT_TEXT = (56, 125, 86)
INK = (20, 22, 26)
MUTED = (71, 85, 105)


def load_font(name: str, size: int) -> ImageFont.FreeTypeFont:
    candidates = [
        f"C:/Windows/Fonts/{name}",
        "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arial.ttf",
    ]
    for path in candidates:
        p = Path(path)
        if p.exists():
            return ImageFont.truetype(str(p), size * S)
    return ImageFont.load_default()


def sc(v: float) -> int:
    return int(round(v * S))


def draw_rounded_polyline(draw: ImageDraw.ImageDraw, pts: list[tuple[float, float]], radius: float = 16.0, width: float = 2.4) -> None:
    """Draw a polyline with smooth circular quarter-turn corners and end arrowhead."""
    import math

    if len(pts) < 2:
        return

    expanded: list[tuple[float, float]] = [pts[0]]
    for i in range(1, len(pts) - 1):
        p0, p1, p2 = pts[i - 1], pts[i], pts[i + 1]
        v1 = (p1[0] - p0[0], p1[1] - p0[1])
        v2 = (p2[0] - p1[0], p2[1] - p1[1])
        l1 = math.hypot(*v1)
        l2 = math.hypot(*v2)
        r = min(radius, l1 * 0.45, l2 * 0.45)
        if r < 1.0 or l1 == 0 or l2 == 0:
            expanded.append(p1)
            continue
        u1 = (v1[0] / l1, v1[1] / l1)
        u2 = (v2[0] / l2, v2[1] / l2)
        a = (p1[0] - u1[0] * r, p1[1] - u1[1] * r)
        b = (p1[0] + u2[0] * r, p1[1] + u2[1] * r)
        # Quadratic Bezier sampling between a -> p1 -> b
        steps = 14
        for t_i in range(steps + 1):
            t = t_i / steps
            mt = 1.0 - t
            qx = mt * mt * a[0] + 2 * mt * t * p1[0] + t * t * b[0]
            qy = mt * mt * a[1] + 2 * mt * t * p1[1] + t * t * b[1]
            expanded.append((qx, qy))
    expanded.append(pts[-1])

    scaled_pts = [(p[0] * S, p[1] * S) for p in expanded]
    draw.line(scaled_pts, fill=INK, width=sc(width), joint="curve")

    # Arrowhead at pts[-1] pointing in direction pts[-2] -> pts[-1]
    px1, py1 = pts[-2]
    px2, py2 = pts[-1]
    dx, dy = px2 - px1, py2 - py1
    ln = math.hypot(dx, dy) or 1.0
    ux, uy = dx / ln, dy / ln
    nx, ny = -uy, ux
    ah_len = 10.0
    ah_wid = 5.5
    tip = (px2 * S, py2 * S)
    left = ((px2 - ux * ah_len + nx * ah_wid) * S, (py2 - uy * ah_len + ny * ah_wid) * S)
    right = ((px2 - ux * ah_len - nx * ah_wid) * S, (py2 - uy * ah_len - ny * ah_wid) * S)
    draw.polygon([tip, left, right], fill=INK)


def draw_step_card(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    w: float,
    h: float,
    num: str | None,
    title: str,
    subtitle: str | None = None,
    card_fill=WHITE,
    shadow_fill=PEACH_SHADOW,
    title_color=INK,
    badge_fill=COBALT_BADGE,
    title_size: int = 18,
    sub_size: int = 13,
) -> None:
    x0, y0 = cx - w / 2, cy - h / 2
    x1, y1 = cx + w / 2, cy + h / 2
    rad = 18

    # 3D offset bottom-left shadow slab
    sx0, sy0 = x0 - 9, y0 + 7
    sx1, sy1 = x1 - 4, y1 + 7
    draw.rounded_rectangle([sc(sx0), sc(sy0), sc(sx1), sc(sy1)], radius=sc(rad), fill=shadow_fill, outline=INK, width=sc(2.3))

    # Main rounded card
    draw.rounded_rectangle([sc(x0), sc(y0), sc(x1), sc(y1)], radius=sc(rad), fill=card_fill, outline=INK, width=sc(2.3))

    # Optional numbered badge overlapping top-left corner
    text_left = x0 + 14
    if num is not None:
        bw, bh = 40, 42
        bx0, by0 = x0 - 12, y0 + 8
        draw.rounded_rectangle(
            [sc(bx0), sc(by0), sc(bx0 + bw), sc(by0 + bh)],
            radius=sc(12),
            fill=badge_fill,
            outline=INK,
            width=sc(2.3),
        )
        f_num = load_font("segoeuib.ttf", 20)
        draw.text((sc(bx0 + bw / 2), sc(by0 + bh / 2)), num, fill=WHITE, font=f_num, anchor="mm")
        text_left = x0 + 36

    tx = (text_left + x1 - 10) / 2
    f_title = load_font("segoeuib.ttf", title_size)
    f_sub = load_font("segoeui.ttf", sub_size)

    if subtitle:
        lines = title.count("\n") + 1
        ty = cy - (17 if lines > 1 else 11)
        sy = cy + (26 if lines > 1 else 21)
        draw.multiline_text((sc(tx), sc(ty)), title, fill=title_color, font=f_title, anchor="mm", align="center", spacing=sc(3))
        draw.text((sc(tx), sc(sy)), subtitle, fill=MUTED, font=f_sub, anchor="mm")
    else:
        draw.multiline_text((sc(tx), sc(cy)), title, fill=title_color, font=f_title, anchor="mm", align="center", spacing=sc(4))


def generate() -> None:
    img = Image.new("RGB", (W * S, H * S), PEACH_FOOTER)
    draw = ImageDraw.Draw(img)

    # Cream rounded upper container matching reference silhouette
    draw.rounded_rectangle([sc(-15), sc(-60), sc(W + 15), sc(846)], radius=sc(52), fill=BG_CREAM, outline=INK, width=sc(2.6))

    # Header Title & Subtitle
    f_h1 = load_font("segoeuib.ttf", 48)
    f_h2 = load_font("segoeui.ttf", 24)
    draw.text((sc(W / 2), sc(66)), "SPARC-3 Mission Flow", fill=INK, font=f_h1, anchor="mm")
    sub_txt = "Fault-Tolerant Distributed AI & Orbital Debris Tracking (NETRA Gap)"
    bbox = draw.textbbox((0, 0), sub_txt, font=f_h2)
    tw = (bbox[2] - bbox[0]) / S
    draw.text((sc(W / 2 - 14), sc(118)), sub_txt, fill=INK, font=f_h2, anchor="mm")

    # Crisp vector down-left arrow dynamically spaced 18px right of subtitle
    ax, ay = W / 2 - 14 + tw / 2 + 18, 118
    draw.line([(sc(ax + 8), sc(ay - 8)), (sc(ax - 7), sc(ay + 7))], fill=INK, width=sc(2.4))
    draw.line([(sc(ax - 7), sc(ay - 3)), (sc(ax - 7), sc(ay + 7)), (sc(ax + 3), sc(ay + 7))], fill=INK, width=sc(2.4))

    # Draw connector lines BEFORE cards (so lines tuck cleanly under borders/badges)
    # 1 -> 2
    draw_rounded_polyline(draw, [(600, 286), (600, 326), (52, 326), (52, 434), (103, 434)], radius=20)
    # 2 -> 3
    draw_rounded_polyline(draw, [(345, 434), (433, 434)], radius=8)
    # 3 -> 4
    draw_rounded_polyline(draw, [(675, 434), (763, 434)], radius=8)
    # 4 -> 5
    draw_rounded_polyline(draw, [(1005, 424), (1148, 424), (1148, 598), (1107, 598)], radius=22)
    # 5 -> 6
    draw_rounded_polyline(draw, [(865, 598), (787, 598)], radius=8)
    # 6 -> 7
    draw_rounded_polyline(draw, [(545, 598), (467, 598)], radius=8)
    # 7 -> NO -> Discard
    draw_rounded_polyline(draw, [(225, 598), (164, 598)], radius=8)
    draw_rounded_polyline(draw, [(125, 622), (125, 709)], radius=8)
    # 7 -> YES -> 8 -> 9
    draw_rounded_polyline(draw, [(332, 636), (332, 672), (408, 672), (408, 727)], radius=14)
    draw_rounded_polyline(draw, [(448, 772), (518, 772)], radius=8)
    draw_rounded_polyline(draw, [(758, 772), (836, 772)], radius=8)

    # Row 1: Step 1
    draw_step_card(draw, 600, 236, 252, 94, "1", "2U POEM-4 Stack", "3 Cubes <=138mm / <=2.28kg", card_fill=PEACH_CARD)

    # Row 2: Steps 2, 3, 4
    draw_step_card(draw, 225, 418, 240, 92, "2", "Spring Ejection", "Staggered 1.5s LEO Exit")
    draw_step_card(draw, 555, 418, 240, 92, "3", "2-Stage Burn-Wire", "BeCu 90° + Flex Spine")
    draw_step_card(draw, 885, 418, 240, 92, "4", "Dowel & Pogo Lock", "SS304 Dowels + 45° Stops")

    # Row 3: Steps 5, 6, 7 (Right to Left)
    draw_step_card(draw, 985, 588, 240, 92, "5", "B-Cross + Plate-Solve", "3-Axis Coils & BPW34 Gate")
    draw_step_card(draw, 665, 588, 240, 92, "6", "OV9281 Global Shutter", "Zero-Skew RSO (Days 1–14)")
    draw_step_card(draw, 345, 588, 240, 92, "7", "Hailo RSO & SEL AI", "0W Gate / TPS25982 Guard")

    # Decision Pills & Row 4: NO -> Sleep & FRAM Log, YES -> 8 -> 9
    draw_step_card(draw, 125, 588, 74, 54, None, "NO", None, card_fill=WHITE, shadow_fill=CORAL_SHADOW, title_color=CORAL_TEXT, title_size=18)
    draw_step_card(draw, 165, 756, 224, 90, None, "0W Gate & FRAM\nLog", "Save Energy (Kapton MLI)", card_fill=WHITE, shadow_fill=CORAL_SHADOW, title_color=CORAL_TEXT, title_size=17, sub_size=12)

    draw_step_card(draw, 408, 756, 74, 54, None, "YES", None, card_fill=WHITE, shadow_fill=MINT_SHADOW, title_color=MINT_TEXT, title_size=18)
    draw_step_card(draw, 638, 756, 236, 90, "8", "Crosslink & Failover", "3-Angle Vector / .hef Swap")
    draw_step_card(draw, 962, 756, 248, 90, "9", "NETRA Ground Alert", "436.5 MHz -> RTL-SDR + Yagi", card_fill=PEACH_CARD)

    out = img.resize((1600, 1200), Image.Resampling.LANCZOS)
    OUT_IMG.parent.mkdir(parents=True, exist_ok=True)
    out.save(str(OUT_IMG), quality=95)
    print(f"Saved crisp SPARC-3 flowchart to: {OUT_IMG} ({out.size[0]}x{out.size[1]})")


if __name__ == "__main__":
    generate()
