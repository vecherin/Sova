"""Pack the source tree into one text file for the Claude project, or unpack it.
python3 pack.py pack  sova-src.txt     # writes all text files under src/, tests/, tools/, static-sofia/, build.py, pack.py, README.md
python3 pack.py unpack sova-src.txt    # recreates them in the current folder
"""
import os, sys
MARK = '=' * 5 + 'FILE: '  # built from parts so this file does not contain the marker itself
FILES = ['README.md', 'build.py', 'pack.py']
DIRS = ['src', 'tests', 'tools', 'static-sofia']  # static-sofia: only its text files; fonts and icons live beside the bundle
mode, bundle = sys.argv[1], sys.argv[2]
if mode == 'pack':
    out = []
    paths = list(FILES)
    for d in DIRS:
        for r, ds, fs in os.walk(d):
            ds[:] = [x for x in ds if x not in ('node_modules','__pycache__')]
            for f in sorted(fs):
                if f.endswith(('.json', '.png')) and d == 'tools': continue
                if f.endswith(('.png', '.woff2', '.mp3', '.pyc')): continue
                if 'package' in f: continue
                paths.append(os.path.join(r, f))
    for p in sorted(set(paths)):
        if os.path.isfile(p):
            out.append(MARK + p + '\n' + open(p, encoding='utf8').read())
    open(bundle, 'w', encoding='utf8').write('\n'.join(out))
    print(len(out), 'files')
else:
    data = open(bundle, encoding='utf8').read().split(MARK)[1:]
    for chunk in data:
        p, body = chunk.split('\n', 1)
        os.makedirs(os.path.dirname(p) or '.', exist_ok=True)
        open(p, 'w', encoding='utf8').write(body.rstrip('\n') + '\n')
    print(len(data), 'files')

