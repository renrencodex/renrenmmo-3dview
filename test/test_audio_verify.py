"""在只有离线成品的目录里执行音频校验，不移动制作机的原始录音。"""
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
                (output / track.name).symlink_to(track)
            subprocess.run([sys.executable, '-B', scripts / 'verify.py'], check=True, cwd=work)
            self.assertFalse((output / 'raw').exists())


if __name__ == '__main__':
    unittest.main()
