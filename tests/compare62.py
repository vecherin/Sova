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
groups=['tour,rooms,morning,tasks','evening,days,hunger,week','goals,extras,dark,rest,closex','coach,duemove,inbox,tree','pause,trip,pauseread,library,moods']
def check(i):
    for folder in ('base','dev'):
        out='/tmp/'+folder+str(i)
        run(sys.executable,'/tmp/reg.py','http://127.0.0.1:8765/'+folder+'/index.html',out,groups[i],stdout=sp.DEVNULL)
        report=json.loads(Path(out,'_report.json').read_text())
        for k,r in report.items():
            errors=r['errors']+[x for x in r['log'] if 'CRASH' in str(x)]
            print('SCENARIO',folder,k,errors or 'OK',flush=True)
    run(sys.executable,'tests/compare.py','/tmp/base'+str(i),'/tmp/dev'+str(i))
with concurrent.futures.ThreadPoolExecutor(5) as pool:
    list(pool.map(check,range(len(groups))))
