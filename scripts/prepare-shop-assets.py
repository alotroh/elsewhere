"""Prepare web copies from the supplied photography and rotation clips."""
from pathlib import Path
import os
import subprocess
import sys
from PIL import Image, ImageDraw, ImageOps

root = Path(__file__).resolve().parents[1]
sources = [
    ("coat", "пальто на белом фоне", "пальто крутится.mp4"),
    ("shirt", "льняная рубашка", "рубашка крутится.mp4"),
    ("trousers", "брюки на белом фоне", "брюки крутятся.mp4"),
    ("sweater", "свитер на белом фоне", "свитер крутится.mp4"),
]
sheet = Image.new("RGB", (960, 760), "#edeae4")
draw = ImageDraw.Draw(sheet)
for row, (slug, folder, clip) in enumerate(sources):
    dest = root / "public" / "assets" / "shop" / slug
    files = sorted((root.parent / folder).glob("*.png"))
    assert files, folder
    if "--sheet" not in sys.argv:
        dest.mkdir(parents=True, exist_ok=True)
    for index, file in enumerate(files):
        image = ImageOps.exif_transpose(Image.open(file)).convert("RGB")
        if "--sheet" in sys.argv:
            image.thumbnail((112, 159))
            sheet.paste(image, (index * 120 + (120 - image.width) // 2, row * 190))
            draw.text((index * 120 + 5, row * 190 + 162), f"{slug}-{index}", fill="#111")
            print(slug, index, file.name)
        else:
            image.thumbnail((1200, 1700), Image.Resampling.LANCZOS)
            image.save(dest / f"{index}.webp", quality=88, method=5)
    if "--sheet" not in sys.argv:
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(Path.home() / "Downloads" / clip),
                        "-an", "-map", "0:v:0", "-c:v", "libx264", "-crf", "22", "-preset", "fast",
                        "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(dest / "turn.mp4")], check=True)
if "--sheet" in sys.argv:
    sheet.save(Path(os.environ["TEMP"]) / "elsewhere-shop-sheet.jpg")
