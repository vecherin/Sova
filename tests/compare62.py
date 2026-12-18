# Compare both dev builds in fresh browser contexts. Production files are untouched.
from pathlib import Path
import subprocess as sp, sys, json, concurrent.futures, shutil
def run(*a,**kw):
    sp.run(a,check=True,**kw)
base=Path('/tmp/base61')
base.mkdir(exist_ok=True)
run('git','archive','--format=tar','-o','/tmp/base61.tar','e1cb33e583befd305cb8a856cc5354160597bb33')
run('tar','xf','/tmp/base61.tar','-C',str(base))
run(sys.executable,'build.py',cwd=base)
shutil.copytree(base/'dist/dev','dist/base',dirs_exist_ok=True)
run(sys.executable,'build.py')
run(sys.executable,'-m','pip','install','Pillow')
test=Path('tests/regress.py').read_text().replace("executable_path='/usr/bin/google-chrome'","")
Path('/tmp/reg.py').write_text(test)
def check(folder):
    out='/tmp/'+folder
    run(sys.executable,'/tmp/reg.py','http://127.0.0.1:8765/'+folder+'/index.html',out,'goals')
    report=json.loads(Path(out,'_report.json').read_text())['goals']
    assert not report['errors'] and not any('CRASH' in str(x) for x in report['log']),report
    assert list(Path(out).glob('*gathered.png'))
with concurrent.futures.ThreadPoolExecutor(2) as pool:
    list(pool.map(check,['base','dev']))
run(sys.executable,'tests/compare.py','/tmp/base','/tmp/dev')
