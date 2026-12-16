"""按已校验的清单生成可复现的扩展包，只在制作机运行。"""
from hashlib import sha256
from pathlib import Path
import json
import sys
from tempfile import NamedTemporaryFile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root, output = map(Path, sys.argv[1:])
manifest = (root / 'manifest.json').read_bytes()
with NamedTemporaryFile(dir=output.parent, delete=False) as temp:
    archive = Path(temp.name)
try:
    with ZipFile(archive, 'w') as package:
        def add(name, data):
            entry = ZipInfo(root.name + '/' + name)
            entry.external_attr = 0o100644 << 16
            package.writestr(entry, data, compress_type=ZIP_DEFLATED)

        add('manifest.json', manifest)
        for name, record in sorted(json.loads(manifest)['files'].items()):
            file = root / name
            if file.resolve() != file or file.parent.parent != root:
                raise ValueError(name)
            data = file.read_bytes()
            if len(data) != record['bytes'] or sha256(data).hexdigest() != record['sha256']:
                raise ValueError(name)
            add(name, data)
    with ZipFile(archive) as package:
        if package.testzip() is not None:
            raise ValueError('压缩包校验失败')
    archive.replace(output)
finally:
    archive.unlink(missing_ok=True)
