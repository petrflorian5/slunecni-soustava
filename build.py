"""Bundle all models, textures, fonts and orbital data into a single offline page."""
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
packed = {}
for asset in sorted((root / "assets").iterdir()):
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
if len(payload) >= 10_000_000:
    raise ValueError(f"Velikost překročila 10 MB ({len(payload)} bajtů).")
(root / "Slunecni-soustava.html").write_bytes(payload)
if len(sys.argv) > 1:
    (root / "versions").mkdir(exist_ok=True)
    (root / "versions" / f"{sys.argv[1]}.html").write_bytes(payload)
print(f"{len(payload)} B")
