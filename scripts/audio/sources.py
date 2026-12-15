"""七桥之声：仅离线导入清单列出的 CC0 采样，校验解码前的原件。"""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
from urllib.request import Request, urlopen

HERE = Path(__file__).resolve().parent
WORK = HERE.parents[1] / '.material-work/audio'
RAW = WORK / 'raw'
OUTPUT = WORK / 'release'
SOURCES = json.loads((HERE / 'sources.json').read_text())


def verify(item, download=False):
    name, (url, digest) = item
    path = RAW / name
    if download and not path.exists():
        # 原作者站点提供临时下载链接，不保存签名。
        headers = {'User-Agent': 'Mozilla/5.0 SevenBridges-Audio/1.0'}
        if name == 'impact.zip':
            headers['Referer'] = url
            ep = 'https://kenney.nl/download-link/' + b'assets/impact-sounds'.hex()
            with urlopen(Request(ep, headers=headers), timeout=90) as response:
                url = json.load(response)['url']
        with urlopen(Request(url, headers=headers), timeout=180) as response:
            # 三段长录音只使用各自的前 12 MiB，包含原始 WAV 文件头。
            data = response.read(12 * 1024 * 1024 if name.startswith('park_') else -1)
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f'下载版本与清单不符 {name}')
        path.write_bytes(data)
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f'原件校验失败 {name}')


if __name__ == '__main__':
    RAW.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(lambda item: verify(item, True), SOURCES.items()))
    print(f'已核对 {len(SOURCES)} 份采样源')
