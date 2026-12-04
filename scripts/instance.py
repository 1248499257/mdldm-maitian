"""为一个账号创建独立本地配置及可选的 launchd 描述文件。"""
import argparse
import json
import os
from pathlib import Path
import plistlib
import re
import secrets
import shutil

parser = argparse.ArgumentParser()
parser.add_argument('account')
parser.add_argument('name')
parser.add_argument('--chrome-port', type=int, required=True)
parser.add_argument('--web-port', type=int, required=True)
args = parser.parse_args()
if not re.fullmatch(r'[a-z0-9][a-z0-9-]*', args.account):
    parser.error('账号 ID 只允许小写字母、数字和连字符')
ports = {args.chrome_port, args.web_port}
if len(ports) != 2 or any(not 1024 <= p <= 65535 for p in ports):
    parser.error('请选择两个不同的非特权端口')
root = Path(__file__).resolve().parents[1]
home = Path(os.environ.get('MAITIAN_HOME', Path.home() / 'maitian-accounts' / args.account)).resolve()
for file in home.parent.glob('*/config.json'):
    if file.parent == home:
        continue
    other = json.loads(file.read_text())
    if ports.intersection([other.get('chromePort'), other.get('web', {}).get('port')]):
        parser.error('端口与已有实例重复')
home.mkdir(mode=0o700, parents=True, exist_ok=True)
cfg = json.loads((root / 'config.example.json').read_text())
cfg.update(accountId=args.account, name=args.name, accountNames=dict(xhs=args.name, douyin=args.name),
           accountSelectors={}, chromeProfile=str(home / 'chrome-profile'), chromePort=args.chrome_port,
           rootPath=str(home / 'projects'))
cfg['web'].update(port=args.web_port, key=secrets.token_urlsafe(32))
os.umask(0o077)
with (home / 'config.json').open('x') as f:
    json.dump(cfg, f, ensure_ascii=False, indent=2)
(home / 'projects').mkdir(exist_ok=True)
(home / 'data').mkdir(exist_ok=True)
label = 'com.maitian.' + args.account + '.daemon'
node = shutil.which('node')
with (home / (label + '.plist')).open('wb') as f:
    plistlib.dump(dict(Label=label, ProgramArguments=[node,str(root/'src/hub.mjs'),'daemon'],
        WorkingDirectory=str(home), EnvironmentVariables=dict(MAITIAN_HOME=str(home),PATH=os.environ['PATH']),
        RunAtLoad=True, KeepAlive=True, StandardOutPath=str(home/'data/daemon.log'),
        StandardErrorPath=str(home/'data/daemon.log')), f)
print('实例已创建：', home)
