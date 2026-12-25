"""Build the Sova app from src/.

python3 build.py            -> dist/dev   (with the demo panel and demo actions)
python3 build.py sofia      -> dist/sofia (no demo code at all)

Each build has:
  page.html   — page content for the Claude artifact (the artifact adds doctype/head itself)
  index.html  — the same page wrapped in a full HTML document, for local runs and hosting
  styles.css, app.js
JS files in src/js are concatenated in name order inside one closure, so they share scope
exactly like the old single-file prototype. Files whose name contains "demo" or "claude" go only into dev
(the Claude artifact); files whose name contains "sofia" go only into Sofia's build.

Sofia's build is an installable app (PWA): its index.html has a real <head> with the manifest and icons,
fonts come from static-sofia/fonts (no Google Fonts), sw.js caches everything for offline use.
"""
import os, sys, glob, re, json, shutil, hashlib

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
flavor = sys.argv[1] if len(sys.argv) > 1 else 'dev'
dev = flavor == 'dev'
OUT = os.path.join(ROOT, 'dist', os.environ.get('OUTNAME', flavor))
os.makedirs(OUT, exist_ok=True)
shutil.copy(os.path.join(ROOT, 'static-sofia', 'Sova-kamin.mp3'), OUT)

def read(p):
    with open(p, encoding='utf8') as f: return f.read()

def wanted(name):
    if 'demo' in name or 'claude' in name: return dev
    if 'sofia' in name: return not dev
    return True

def parts(pattern):
    files = sorted(glob.glob(os.path.join(SRC, pattern)))
    return [f for f in files if wanted(os.path.basename(f))]

# styles: concatenated in name order
css = '\n'.join(read(f).rstrip() + '\n' for f in parts('css/*.css'))
open(os.path.join(OUT, 'styles.css'), 'w', encoding='utf8').write(css)

VERSION = os.environ.get('VERSION', 'v62.10')
# scripts: early scripts run on their own, the app shares one closure
early = '\n'.join(read(f) for f in parts('js/early/*.js'))
app = '\n'.join(read(f).rstrip() + '\n' for f in parts('js/app/*.js'))
js = early + '\n(function(){\n' + app + '})();\n'
js = js.replace('__VERSION__',VERSION)
js = js.replace('__BUILD__', hashlib.sha1(js.encode()).hexdigest()[:8])  # build id: the owl keeps a copy before a new version runs
open(os.path.join(OUT, 'app.js'), 'w', encoding='utf8').write(js)

# page: markup with partials; the demo panel only in dev
page = read(os.path.join(SRC, 'page.html'))
def include(m):
    name = m.group(1)
    if not wanted(name): return ''
    if name == 'owl.html' and os.environ.get('OWL'): return read(os.environ['OWL']).rstrip()  # try another owl drawing
    return read(os.path.join(SRC, 'partials', name)).rstrip()
for _ in range(3): page = re.sub(r'<!--\s*include:\s*([\w.-]+)\s*-->', include, page)  # partials may include partials
open(os.path.join(OUT, 'page.html'), 'w', encoding='utf8').write(page)

skeleton = ('<!doctype html><html lang="ru"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            '<style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);'
            'padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}'
            'body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}'
            'img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>\n')
if dev:
    open(os.path.join(OUT, 'index.html'), 'w', encoding='utf8').write(skeleton + page + '\n</body></html>\n')
print(f'{flavor}: styles {len(css.encode())//1024} KB, app {len(js.encode())//1024} KB, page {len(page.encode())//1024} KB')

# single-file copy (styles and script inline) — for the project archive and quick sharing
single = page.replace('<link rel="stylesheet" href="styles.css">', '<style>\n' + css + '</style>')
single = single.replace('<script src="app.js"></script>', '<script>\n' + js + '</script>')
open(os.path.join(OUT, 'single.html'), 'w', encoding='utf8').write(single)


# ---------- Sofia's build: a real app page, manifest, fonts, icons, offline cache
if not dev:
    # VERSION is shared with the release notes.
    for f in ['single.html']:
        if os.path.exists(os.path.join(OUT, f)): os.remove(os.path.join(OUT, f))
    body = page
    for pat in [r'<title>.*?</title>\n', r'<meta name="claude:[^\n]*\n', r'<link rel="preconnect"[^\n]*\n',
                r'<link rel="stylesheet" href="https://fonts.googleapis.com[^\n]*\n', r'<link rel="stylesheet" href="styles.css">\n']:
        body = re.sub(pat, '', body)
    assert 'googleapis' not in body and 'class="demo' not in body
    head = """<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Сова</title>
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Сова">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="theme-color" content="#EFE6D8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1E1814" media="(prefers-color-scheme: dark)">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="icon" href="icon-192.png">
<link rel="stylesheet" href="fonts.css">
<link rel="stylesheet" href="styles.css">
</head>
<body>
"""
    open(os.path.join(OUT, 'index.html'), 'w', encoding='utf8').write(head + body.lstrip('\n') + '\n</body>\n</html>\n')
    os.remove(os.path.join(OUT, 'page.html'))
    st = os.path.join(ROOT, 'static-sofia')
    if os.path.exists(os.path.join(OUT, 'fonts')): shutil.rmtree(os.path.join(OUT, 'fonts'))
    shutil.copytree(os.path.join(st, 'fonts'), os.path.join(OUT, 'fonts'))
    for f in ['fonts.css', 'icon-180.png', 'icon-192.png', 'icon-512.png']: shutil.copy(os.path.join(st, f), OUT)
    json.dump({'name': 'Сова', 'short_name': 'Сова', 'lang': 'ru', 'start_url': './', 'scope': './',
               'display': 'standalone', 'orientation': 'portrait', 'background_color': '#EFE6D8', 'theme_color': '#EFE6D8',
               'icons': [{'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
                         {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any maskable'}]},
              open(os.path.join(OUT, 'manifest.webmanifest'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    files = ['./', 'index.html', 'styles.css', 'app.js', 'fonts.css', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'Sova-kamin.mp3'] \
            + sorted('fonts/' + f for f in os.listdir(os.path.join(OUT, 'fonts')))
    h = hashlib.sha1(b''.join(open(os.path.join(OUT, f), 'rb').read() for f in ['index.html', 'styles.css', 'app.js'])).hexdigest()[:8]
    sw = read(os.path.join(st, 'sw.template.js')).replace('__CACHE__', f'sova-{VERSION}-{h}').replace('__FILES__', json.dumps(files, ensure_ascii=False))
    open(os.path.join(OUT, 'sw.js'), 'w', encoding='utf8').write(sw)
    print(f'sofia app: cache sova-{VERSION}-{h}, {len(files)} files')

