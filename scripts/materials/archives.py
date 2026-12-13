"""Extract only data needed by standalone 3D files. Never execute project code."""
from collections import Counter
from pathlib import Path, PurePosixPath
import json
import shutil
import stat
import sys
import zipfile

source, output = map(Path, sys.argv[1:])
allowed = {'.gltf', '.glb', '.bin', '.obj', '.mtl', '.fbx', '.blend', '.png', '.jpg', '.jpeg', '.webp'}
ignored = Counter()
seen = set()
with zipfile.ZipFile(source) as archive:
    total = 0
    for info in archive.infolist():
        if info.is_dir():
            continue
        item = PurePosixPath(info.filename.replace('\\', '/'))
        if item.is_absolute() or '..' in item.parts or stat.S_ISLNK(info.external_attr >> 16):
            raise ValueError(f"Invalid archive entry {item}")
        if (item.suffix.lower() not in allowed or any(s.startswith('.') for s in item.parts)
                or any(s in {'node_modules', '__MACOSX', 'Library', 'Temp'} for s in item.parts)):
            ignored[item.suffix.lower() or '(other)'] += 1
            continue
        total += info.file_size
        if total > 16 * 1024**3 or item in seen:
            raise ValueError(f"Unexpected archive size or duplicate entry {item}")
        seen.add(item)
        dest = output.joinpath(*item.parts)
        dest.parent.mkdir(parents=True, exist_ok=True)
        with archive.open(info) as src, dest.open('xb') as dst:
            shutil.copyfileobj(src, dst)
print(json.dumps(dict(ignored)))
