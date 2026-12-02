"""Replace magenta fringe only in the two-pixel alpha boundary of hero atlases.
Run from any directory. Existing backups are never overwritten.
Optional --compare-dir stores local 4x, navy-background before/after previews.
"""
import argparse
import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
SETS = [*(f'hero{w}Gemini2Cal' for w in ('Sword', 'Spear', 'Bow', 'Staff', 'Gun', 'Tome', 'Scythe')),
        'heroFNew', 'heroENew', 'heroV', 'heroS', 'heroK', 'heroCat',
        'heroMech', 'heroWitch', 'heroMiko', 'heroMoon', 'heroP']


def fix_fringe(image):
    before = np.array(image.convert('RGBA'))
    rgba = before.copy()
    solid = before[..., 3] > 0
    # Same four-neighbour, two-iteration boundary as build_loadrun.py.
    edge = solid & ~ndimage.binary_erosion(solid, iterations=2)
    r, g, b = before[..., :3].astype(np.int16).transpose(2, 0, 1)
    mask = edge & (r > g + 18) & (b > g + 6)
    rgba[mask, :3] = (34, 26, 30)
    assert np.array_equal(before[..., 3], rgba[..., 3])
    assert np.array_equal(before[~edge], rgba[~edge])
    assert np.array_equal(before[~mask], rgba[~mask])
    return Image.fromarray(rgba), int(mask.sum())


def comparison(before, after, metadata, dest, name):
    frames = metadata['f']
    key = next((k for k in ('hero:sword.idle', 'hero:idle') if k in frames), next(iter(frames)))
    x, y, w, h, *_ = frames[key][0]
    panel = Image.new('RGB', (w * 8 + 24, h * 4 + 42), '#101d38')
    draw = ImageDraw.Draw(panel)
    draw.text((4, 4), name, fill='white')
    for i, image in enumerate((before, after)):
        crop = image.crop((x, y, x + w, y + h)).resize((w * 4, h * 4), Image.Resampling.NEAREST)
        panel.paste(crop, (8 + i * (w * 4 + 8), 34), crop)
        draw.text((8 + i * (w * 4 + 8), 19), ('BEFORE', 'AFTER')[i], fill='white')
    panel.save(dest / (name + '.png'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--compare-dir', type=Path)
    args = parser.parse_args()
    backup = ROOT / 'art/src/fringe_backup'
    # Check all inputs before changing anything.
    for name in SETS:
        for file in ('atlas.png', 'atlas.json'):
            if not (ROOT / 'art' / name / file).is_file():
                raise FileNotFoundError(f'{name}/{file}')
    backup.mkdir(parents=True, exist_ok=True)
    if args.compare_dir:
        args.compare_dir.mkdir(parents=True, exist_ok=True)
    for name in SETS:
        path = ROOT / 'art' / name / 'atlas.png'
        meta = path.with_suffix('.json')
        json_before = meta.read_bytes()
        saved = backup / (name + '.png')
        if not saved.exists():
            shutil.copy2(path, saved)
        before = Image.open(path).convert('RGBA')
        after, count = fix_fringe(before)
        if count:
            after.save(path)
        if args.compare_dir:
            comparison(before, after, json.loads(json_before), args.compare_dir, name)
        assert meta.read_bytes() == json_before
        print(f'{name}: {count} pixels')


if __name__ == '__main__':
    main()
