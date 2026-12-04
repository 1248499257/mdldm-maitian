"""手动从 Chrome 商店更新，或导入已下载的官方 CRX。"""
import hashlib
import io
import json
import os
from pathlib import Path
import sys
import tempfile
import urllib.request
import zipfile

base = Path.home() / 'maitian-plugin'
base.mkdir(exist_ok=True)
url = 'https://clients2.google.com/service/update2/crx?response=redirect&prodversion=145.0.0.0&acceptformat=crx3&x=id%3Deaaipbilkhibicihiollecmbpneikpnj%26uc'
data = Path(sys.argv[1]).read_bytes() if len(sys.argv) == 2 else urllib.request.urlopen(url, timeout=60).read()
if data[:4] != b'Cr24':
    raise SystemExit('需要官方 CRX 安装包')
with zipfile.ZipFile(io.BytesIO(data)) as archive:
    manifest = json.loads(archive.read('manifest.json'))
    version = manifest['version']
    if not all(s.isascii() and s.isdigit() for s in version.split('.')) or manifest['name'] != '麦田发布助手':
        raise SystemExit('插件名称或版本不符')
    for required in ['lib/cdp.js', 'lib/bundle.js', 'lib/publish.js']:
        archive.getinfo(required)
    with tempfile.TemporaryDirectory(dir=base) as temp:
        stage = Path(temp) / 'extension'
        archive.extractall(stage)
        manifest.pop('update_url', None)
        (stage / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
        # Chrome 的“加载已解压的扩展程序”拒绝保留的 _metadata 目录。
        import shutil
        shutil.rmtree(stage / '_metadata', ignore_errors=True)
        def inventory(folder):
            return {p.relative_to(folder).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
                    for p in sorted(folder.rglob('*')) if p.is_file()}
        files = inventory(stage)
        lock = base / 'pin.json'
        old = json.loads(lock.read_text()) if lock.exists() else {}
        previous = old.get('files', {})
        print(old.get('version', '未安装'), '→', version)
        for name in sorted(previous.keys() | files.keys()):
            if previous.get(name) != files.get(name):
                print('修改' if name in previous and name in files else '新增' if name in files else '移除', name)
        dest = base / version
        if dest.exists() and inventory(dest) != files:
            raise SystemExit('同版本文件不一致，保留原目录')
        if not dest.exists():
            stage.rename(dest)
        tmp = Path(temp) / 'pin.json'
        tmp.write_text(json.dumps(dict(version=version, files=files)))
        os.replace(tmp, lock)
