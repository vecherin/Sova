"""Compare two regression runs: state JSON, visible text, screenshots (pixel diff)."""
import sys, os, json, difflib
from PIL import Image, ImageChops
A, B = sys.argv[1], sys.argv[2]
tol = float(sys.argv[3]) if len(sys.argv) > 3 else 0.002
fa, fb = set(os.listdir(A)), set(os.listdir(B))
bad = 0
for f in sorted(fa | fb):
    if f.startswith('_'): continue
    if f not in fa or f not in fb:
        print('ONLY IN', 'A' if f in fa else 'B', f); bad += 1; continue
    pa, pb = os.path.join(A, f), os.path.join(B, f)
    if f.endswith('.png'):
        ia, ib = Image.open(pa).convert('RGB'), Image.open(pb).convert('RGB')
        if ia.size != ib.size:
            print('SIZE', f, ia.size, ib.size); bad += 1; continue
        d = ImageChops.difference(ia, ib).convert('L').point(lambda v: 255 if v > 24 else 0)
        share = sum(d.histogram()[255:]) / (ia.size[0] * ia.size[1])
        if share > tol: print(f'PIXELS {f} {share:.4f}'); bad += 1
    else:
        ta, tb = open(pa).read(), open(pb).read()
        if ta != tb:
            bad += 1; print('DIFF', f)
            for l in list(difflib.unified_diff(ta.splitlines(), tb.splitlines(), lineterm='', n=0))[2:14]: print('   ', l[:160])
print('differences:', bad)

