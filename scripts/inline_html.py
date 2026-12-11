from pathlib import Path

root = Path(__file__).resolve().parent.parent
tpl = (root / "template.html").read_text(encoding="utf-8")
bundle = (root / "dist" / "bundle.js").read_text(encoding="utf-8")
out = tpl.replace("<!-- INLINE_BUNDLE -->", f"<script>\n{bundle}\n</script>")
(root / "index.html").write_text(out, encoding="utf-8")
print(f"Built self-contained {root / 'index.html'} ({len(out):,} bytes)")
