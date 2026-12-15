"""在只有离线成品的目录里校验音频并导出试听包，不移动制作机的原始录音。"""
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest


class AudioVerification(unittest.TestCase):
    def test_without_raw_samples(self):
        root = Path(__file__).resolve().parents[1]
        audio = root / '.material-work/audio'
        with TemporaryDirectory(dir=audio) as work:
            scripts = Path(work) / 'scripts/audio'
            shutil.copytree(root / 'scripts/audio', scripts, ignore=shutil.ignore_patterns('__pycache__'))
            output = Path(work) / '.material-work/audio'
            output.mkdir(parents=True)
            (output / 'release').symlink_to(audio / 'release', target_is_directory=True)
            for track in audio.glob('*.mp3'):
                # 导出器会重新生成 highlights.mp3，不能链接到制作机上的文件。
                if track.name != 'highlights.mp3':
                    (output / track.name).symlink_to(track)
            subprocess.run([sys.executable, '-B', scripts / 'verify.py'], check=True, cwd=work)
            subprocess.run([sys.executable, '-B', scripts / 'preview.py'], check=True, cwd=work)
            listen = output / 'listen'
            tracks = json.loads((listen / 'catalog.json').read_text(encoding='utf-8'))['tracks']
            by_id = {t['id']: t for t in tracks}
            self.assertEqual(len(by_id['stepGrass']['variants']), 3)
            self.assertNotIn('slash', by_id)
            self.assertTrue(all((listen / t['file']).is_file() for t in tracks))
            self.assertTrue((listen / 'index.html').is_file())
            self.assertTrue((output / 'seven-bridges.zip').is_file())
            self.assertFalse((output / 'raw').exists())


if __name__ == '__main__':
    unittest.main()
