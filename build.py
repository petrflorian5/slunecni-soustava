"""Build GitHub Pages by default, or use --offline to embed every asset."""
from pathlib import Path
import base64
import json
import subprocess
import sys
import zlib

root = Path(__file__).resolve().parent
scratch = root / "scratch"
scratch.mkdir(exist_ok=True)
subprocess.run(
    ["node_modules/.bin/esbuild", "src/main.js", "--bundle", "--minify",
     "--outfile=scratch/out.js", "--legal-comments=none"],
    check=True,
    cwd=root,
)
offline = "--offline" in sys.argv
packed = {}
for asset in sorted((root / "assets").iterdir()):
    name = asset.name
    if name in {"astro.glb", "saturnv.glb"}:
        # Legacy assets retained for the historical versions.
        continue
    deferred = (
        asset.suffix in {".glb", ".wasm", ".js", ".dem", ".jpg"}
        or name in {"wac.webp", "regolith.webp", "lift.webp", "sls.webp"}
        or (name.endswith(".webp") and not name[:-5].isdigit() and name != "mw.webp")
    )
    if deferred and not offline:
        packed[name] = asset.stat().st_size
        continue
    # Raw DEFLATE streams are unpacked by fflate only when requested.
    stream = zlib.compress(asset.read_bytes(), 9)[2:-4]
    packed[asset.name] = base64.b64encode(stream).decode("ascii")

source = root / "src"
page = (source / "base.html").read_text(encoding="utf-8")
page = page.replace("/*STYLE*/", (source / "styles.css").read_text(encoding="utf-8"))
page = page.replace("/*DATA*/", "const PACK=" + json.dumps(packed) + ";")
js = (scratch / "out.js").read_text(encoding="utf-8").replace("</script", r"<\/script")
page = page.replace("/*CODE*/", js)
payload = page.encode("utf-8")
payload = payload.replace(b"0xEEEEEEEE", f"0x{len(payload):08x}".encode("ascii"))
output = root / ("Slunecni-soustava.html" if offline else "index.html")
output.write_bytes(payload)
print(f"{output.name} · {len(payload):,} B")
