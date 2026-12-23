"""Build small, palette-stable GIFs from browser screenshots of synthetic previews.

Usage: python scripts/build_demo_gifs.py INPUT_DIRECTORY public/media/demos
Requires Pillow==13.0.0. Capture source frames through the normal browser UI.
"""
from pathlib import Path
import argparse
from PIL import Image

FILMS = {"setup": 3, "borrower": 4, "review": 3}
SIZE = (864, 608)


def build(source: Path, target: Path) -> None:
    target.mkdir(parents=True, exist_ok=True)
    for name, count in FILMS.items():
        states = [Image.open(source / f"{name}-{index}.jpg").convert("RGB").resize(SIZE, Image.Resampling.LANCZOS) for index in range(1, count + 1)]
        atlas = Image.new("RGB", (SIZE[0], SIZE[1] * count))
        for index, frame in enumerate(states):
            atlas.paste(frame, (0, SIZE[1] * index))
        palette = atlas.quantize(colors=160, method=Image.Quantize.MEDIANCUT)
        frames, durations = [], []
        for index, frame in enumerate(states):
            frames.append(frame.quantize(palette=palette, dither=Image.Dither.NONE))
            durations.append(1600)
            next_frame = states[(index + 1) % len(states)]
            for step in range(1, 9):
                frames.append(Image.blend(frame, next_frame, step / 8).quantize(palette=palette, dither=Image.Dither.NONE))
                durations.append(40)
        frames[0].save(target / f"{name}.gif", save_all=True, append_images=frames[1:], duration=durations, loop=0, optimize=True, disposal=1)
        poster = states[0 if name == "setup" else -1]
        poster.save(target / f"{name}-poster.jpg", quality=90, optimize=True)
        print(f"{name}: {len(frames)} frames, {(target / f'{name}.gif').stat().st_size // 1024} KiB")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    args = parser.parse_args()
    build(args.source, args.target)
