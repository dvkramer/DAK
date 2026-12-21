#!/usr/bin/env python3
"""Generate DAK's independent terminal/agent mark. Run with Pillow installed.

Usage: python3 dak-release/generate-icons.py .
The generated files are committed, so ordinary release builds need no Pillow.
"""
from pathlib import Path
import argparse
from PIL import Image, ImageDraw


def build_art():
    # Kramer OS blue, with independent DAK geometry rather than the OS K.
    size = 1024
    art = Image.new("RGBA", (size, size))
    draw = ImageDraw.Draw(art)
    draw.rounded_rectangle((38, 38, 986, 986), radius=218, fill="#14202e", outline="#334e67", width=14)
    # An angular D built as a single silhouette with an open terminal counter.
    draw.polygon([(255, 247), (561, 247), (769, 423), (769, 601), (561, 777), (255, 777)], fill="#3da9ff")
    draw.polygon([(363, 355), (521, 355), (661, 472), (661, 552), (521, 669), (363, 669)], fill="#14202e")
    return art


SVG = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <rect x="38" y="38" width="948" height="948" rx="218" fill="#14202e" stroke="#334e67" stroke-width="14"/>
  <path d="M255 247H561L769 423V601L561 777H255Z M363 355V669H521L661 552V472L521 355Z" fill="#3da9ff" fill-rule="evenodd"/>
</svg>\n'''


def generate(root):
    art = build_art()
    base = root / "packages/desktop/apps/desktop/assets"
    identity = root / "packages/identity"
    def png(path, size):
        path.parent.mkdir(parents=True, exist_ok=True)
        art.resize((size,size), Image.Resampling.LANCZOS).save(path, optimize=True)
    for directory in ("icon", "icon-prod", "icon-dev"):
        target = base / directory
        png(target / "art-512.png", 512)
        for size in (16,22,24,32,48,64,128,256):
            png(target / "linux" / f"{size}.png", size)
        if directory != "icon-prod":
            png(target / "icon-1024.png", 1024)
        if directory == "icon":
            continue
        for filename,size in (("32x32.png",32),("64x64.png",64),("128x128.png",128),("128x128@2x.png",256),("icon.png",512)):
            png(target / filename,size)
        art.save(target / "icon.ico", sizes=[(s,s) for s in (16,24,32,48,64,128,256)])
        art.save(target / "icon.icns")
    png(base / "icon-prod/icon.icon/Assets/icon.png", 1024)
    for filename,size in (("mark-96x96.png",96),("mark-192x192.png",192),("mark-512x512.png",512),("mark-512x512-light.png",512)):
        png(identity / filename,size)
    for name in ("mark.svg", "mark-light.svg"):
        (identity / name).write_text(SVG)


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("root", type=Path)
    generate(parser.parse_args().root)
