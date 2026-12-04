#!/usr/bin/env python3
"""v57: the hall of the old house — a round, hobbit-like rotunda. A short entry, then a half-round back wall (an apse)
with five tall doors rounded at the top: two on the left, two on the right, the door outside in the middle.
One-point perspective: world X left→right, Y down, Z depth; x = VX + F·X/Z, y = VY + F·Y/Z — every depth line meets
the vanishing point on the horizon. Writes the SVG body into src/partials/hall.html between the markers."""
import math, re, pathlib

F, VX, VY = 230, 180, 128
ZC, RR = 3.1, 2.3                  # the apse: centre depth and radius (its far point is at ZC+RR)
FL, TOP = 1.95, -1.6               # floor and the top of the wall (Y is down)
ZNEAR = 1.6                        # where the straight entry walls begin
DW, DH = 0.82, 1.78                # door width and height (the top is a half circle)
DOORS = [  # angle on the apse (0 = straight ahead), colour, act, label, sign
    (-62, '#7A5236', 'library', 'Дверь в библиотеку', 'Библиотека'),
    (-31, '#5E6B8C', 'locked', 'Запертая дверь', ''),
    (0, '#5E7D5A', 'outside', 'Дверь на улицу', ''),
    (31, '#B9822F', 'locked', 'Запертая дверь', ''),
    (62, '#A0533F', 'locked', 'Запертая дверь', ''),
]

def P(X, Y, Z): return (VX + F * X / Z, VY + F * Y / Z)
def f(v): return f'{v:.1f}'
def pts(lst): return ' '.join(f'{f(x)},{f(y)}' for x, y in lst)
def path(lst, close=True): return 'M' + ' L'.join(f'{f(x)} {f(y)}' for x, y in lst) + (' Z' if close else '')
def apse(th, Y, r=RR):
    """A point on the apse wall at angle th (radians) and height Y; r < RR steps out from the wall."""
    return P(r * math.sin(th), Y, ZC + r * math.cos(th))
def arc(Y, a0=-90, a1=90, n=60, r=RR):
    return [apse(math.radians(a0 + (a1 - a0) * i / n), Y, r) for i in range(n + 1)]

svg = []
add = svg.append
add('<rect width="360" height="290" fill="var(--wall2)"/>')
# the half dome above the apse and the flat ceiling above the entry
dome = arc(TOP) + [P(RR, TOP, ZNEAR * .5), P(-RR, TOP, ZNEAR * .5)]
add(f'<path d="{path([P(-RR, TOP, ZNEAR * .5)] + arc(TOP) + [P(RR, TOP, ZNEAR * .5)])}" fill="var(--wall2)"/>')
add('<rect width="360" height="290" fill="#3A2416" opacity=".1"/>')
# dome beams run from the apex over the entry down to the wall top, between the doors
apex = P(0, TOP - 1.1, ZC)
beams = []
for a in (-77, -46, -15.5, 15.5, 46, 77):
    b = apse(math.radians(a), TOP)
    beams.append(f'M{f(apex[0])} {f(apex[1])} Q{f((apex[0] + b[0]) / 2 + (b[0] - VX) * .12)} {f(apex[1] - 6)} {f(b[0])} {f(b[1])}')
add(f'<path d="{" ".join(beams)}" stroke="var(--wood-dark)" stroke-width="5" fill="none" opacity=".75" stroke-linecap="round"/>')
# the entry: two short straight walls
for s in (-1, 1):
    add(f'<polygon points="{pts([P(s * RR, TOP, ZNEAR), P(s * RR, TOP, ZC), P(s * RR, FL, ZC), P(s * RR, FL, ZNEAR)])}" fill="var(--wall)"/>')
    add(f'<polygon points="{pts([P(s * RR, TOP, ZNEAR), P(s * RR, TOP, ZC), P(s * RR, FL, ZC), P(s * RR, FL, ZNEAR)])}" fill="#3A2416" opacity=".12"/>')
    add(f'<polygon points="{pts([P(s * RR, 1.0, ZNEAR), P(s * RR, 1.0, ZC), P(s * RR, FL, ZC), P(s * RR, FL, ZNEAR)])}" fill="var(--wood)" opacity=".5"/>')
# the apse wall in vertical strips: lighter where it faces us, darker where it turns away
N = 36
for i in range(N):
    a0, a1 = -90 + 180 * i / N, -90 + 180 * (i + 1) / N
    q = [apse(math.radians(a0), TOP), apse(math.radians(a1), TOP), apse(math.radians(a1), FL), apse(math.radians(a0), FL)]
    shade = abs((a0 + a1) / 2) / 90
    add(f'<polygon points="{pts(q)}" fill="var(--wall)" stroke="var(--wall)" stroke-width=".6"/>')
    if shade > .05: add(f'<polygon points="{pts(q)}" fill="#3A2416" opacity="{shade * .16:.3f}" stroke="none"/>')
# wainscot round the apse and a rail on top of it
wain = arc(1.0) + list(reversed(arc(FL)))
add(f'<path d="{path(wain)}" fill="var(--wood)" opacity=".5"/>')
add(f'<path d="{path(arc(1.0), False)}" stroke="var(--wood-dark)" stroke-width="2" fill="none" opacity=".55"/>')
add(f'<path d="{path(arc(TOP), False)}" stroke="var(--wood-dark)" stroke-width="4" fill="none"/>')
# the floor: boards towards the vanishing point; a half-round rug before the doors
floor = [P(-RR, FL, ZNEAR * .5), P(RR, FL, ZNEAR * .5)] + arc(FL, 90, -90)
add(f'<path d="{path(floor)}" fill="var(--wood)"/>')
b = []
for i in range(-9, 10):
    X = i * RR / 9
    zfar = ZC + math.sqrt(max(0, RR * RR - X * X))
    p1, p2 = P(X, FL, ZNEAR * .5), P(X, FL, zfar)
    b.append(f'M{f(p1[0])} {f(p1[1])} L{f(p2[0])} {f(p2[1])}')
add(f'<path d="{" ".join(b)}" stroke="var(--wood-dark)" stroke-width="1" opacity=".3" fill="none"/>')
rug = [P(1.55 * math.sin(math.radians(a)), FL, ZC + .2 + 1.55 * math.cos(math.radians(a)) * .75) for a in range(-90, 91, 6)]
add(f'<path d="{path(rug)}" fill="#8C4A3A" opacity=".9"/>')
rug2 = [P(1.35 * math.sin(math.radians(a)), FL, ZC + .2 + 1.35 * math.cos(math.radians(a)) * .75) for a in range(-90, 91, 6)]
add(f'<path d="{path(rug2, False)}" stroke="#E8C9A0" stroke-width="1.4" stroke-dasharray="4 4" fill="none" opacity=".6"/>')

def door_outline(th0, w=DW, h=DH, n=24):
    """A tall door rounded at the top, set into the curved wall: walk the left edge up, the half circle over, the right edge down."""
    out = []
    spring = FL - h + w / 2
    def at(s, Y): return apse(th0 + s / RR, Y)
    out.append(at(-w / 2, FL)); out.append(at(-w / 2, spring))
    for i in range(1, n):
        t = math.pi - math.pi * i / n
        out.append(at(w / 2 * math.cos(t), spring - w / 2 * math.sin(t)))
    out.append(at(w / 2, spring)); out.append(at(w / 2, FL))
    return out

def door(a, col, act, label, sign):
    th = math.radians(a)
    attrs = {'library': 'data-act="go" data-view="library"', 'outside': 'data-act="outside"'}.get(act, 'data-act="lockedDoor"')
    cls = {'library': 'hall-door', 'outside': 'hall-out'}.get(act, 'hall-locked')
    add(f'<g class="{cls}" {attrs} role="button" aria-label="{label}">')
    add(f'<path d="{path(door_outline(th, DW + .16, DH + .08))}" fill="#7A6A5A"/>')
    add(f'<path d="{path(door_outline(th))}" fill="{col}"/>')
    # planks
    pl = []
    for s in (-.2, 0, .2):
        p1, p2 = apse(th + s / RR, FL - DH + DW / 2 - math.sqrt(max(0, (DW / 2) ** 2 - s * s))), apse(th + s / RR, FL)
        pl.append(f'M{f(p1[0])} {f(p1[1])} L{f(p2[0])} {f(p2[1])}')
    add(f'<path d="{" ".join(pl)}" stroke="#000" stroke-opacity=".2" stroke-width="1.2"/>')
    Zd = ZC + RR * math.cos(th); k = F / Zd
    if act == 'outside':
        # the round window in the door, the knob in the middle, as in a hobbit hole
        wc = apse(th, FL - DH + DW / 2)
        add(f'<circle cx="{f(wc[0])}" cy="{f(wc[1])}" r="{f(k * .2)}" fill="var(--wood-dark)"/><circle class="hall-sky" cx="{f(wc[0])}" cy="{f(wc[1])}" r="{f(k * .16)}" fill="#BFD7E1"/><circle class="hall-night" cx="{f(wc[0])}" cy="{f(wc[1])}" r="{f(k * .16)}" fill="#1D2238"/>')
        kn = apse(th, FL - DH * .45)
        add(f'<circle cx="{f(kn[0])}" cy="{f(kn[1])}" r="{f(k * .07)}" fill="#D9B45A"/><circle cx="{f(kn[0])}" cy="{f(kn[1])}" r="{f(k * .03)}" fill="#8C6A2E"/>')
        m = [apse(th + s / RR, FL, RR - d) for s, d in ((-.5, .05), (.5, .05), (.5, .5), (-.5, .5))]
        add(f'<polygon points="{pts(m)}" fill="#B58A5C"/>')
    else:
        kn = apse(th + .26 / RR * (1 if a < 0 else -1), FL - DH * .42)
        add(f'<circle cx="{f(kn[0])}" cy="{f(kn[1])}" r="{f(k * .055)}" fill="#D9B45A"/>')
    if act == 'library':
        add(f'<path class="door-glow" d="{path(door_outline(th))}" fill="#FFD58A" opacity=".2"/>')
        q = [apse(th + s / RR, Y) for s, Y in ((-.42, FL - DH - .36), (.42, FL - DH - .36), (.42, FL - DH - .1), (-.42, FL - DH - .1))]
        add(f'<polygon points="{pts(q)}" fill="var(--paper)" stroke="var(--wood-dark)" stroke-width="1.2"/>')
        c = apse(th, FL - DH - .23)
        add(f'<text x="{f(c[0])}" y="{f(c[1] + 3)}" text-anchor="middle" font-family="Lora,Georgia,serif" font-weight="700" font-size="{f(k * .105)}" fill="#3A2E26">{sign}</text>')
        lt = [apse(th + s / RR, FL, RR - d) for s, d in ((-.36, 0), (.36, 0), (.5, .6), (-.5, .6))]
        add(f'<polygon class="door-light" points="{pts(lt)}" fill="#FFD58A" opacity=".24"/>')
    elif act == 'locked':
        lk = apse(th, FL - DH * .55); s = k * .045
        add(f'<path d="M{f(lk[0] - s)} {f(lk[1])} v{f(-s)} a{f(s)} {f(s)} 0 0 1 {f(2 * s)} 0 v{f(s)}" stroke="#8C6A2E" stroke-width="{f(max(1, s * .45))}" fill="none"/><rect x="{f(lk[0] - s * 1.4)}" y="{f(lk[1])}" width="{f(s * 2.8)}" height="{f(s * 2.2)}" rx="{f(s * .4)}" fill="#C9A24A"/>')
    add('</g>')

# sconces between the doors, a garland under the wall top
for a in (-77, -46.5, -15.5, 15.5, 46.5, 77):
    th = math.radians(a); p = apse(th, -0.55); k = F / (ZC + RR * math.cos(th))
    add(f'<g><circle cx="{f(p[0])}" cy="{f(p[1])}" r="{f(k * .42)}" fill="url(#glowR)"/><path d="M{f(p[0] - k * .06)} {f(p[1] + k * .1)} h{f(k * .12)} l{f(-k * .02)} {f(k * .08)} h{f(-k * .08)}Z" fill="var(--wood-dark)"/><rect x="{f(p[0] - k * .035)}" y="{f(p[1] - k * .02)}" width="{f(k * .07)}" height="{f(k * .12)}" rx="1" fill="var(--paper)"/><path d="M{f(p[0])} {f(p[1] - k * .1)} c{f(k * .03)} {f(k * .04)} {f(k * .03)} {f(k * .06)} 0 {f(k * .08)} c{f(-k * .03)} {f(-k * .02)} {f(-k * .03)} {f(-k * .04)} 0 {f(-k * .08)}Z" fill="var(--flame)"/></g>')
gl = [apse(math.radians(a), TOP + .22 + .12 * math.sin(math.radians(a * 6)) ** 2) for a in range(-88, 89, 4)]
add(f'<polyline points="{pts(gl)}" stroke="var(--wood-dark)" stroke-width="1" fill="none" opacity=".7"/>')
cols = ['#FFD27A', '#FFB98A', '#FFE3A3']
for i, (x, y) in enumerate(gl[1::3]):
    add(f'<circle cx="{f(x)}" cy="{f(y)}" r="6" fill="url(#glowR)" class="gh"/><circle class="bulb" cx="{f(x)}" cy="{f(y)}" r="2" fill="{cols[i % 3]}"/>')
for d in DOORS: door(*d)

# beside the outside door: a coat tree with a coat, hat and scarf, an umbrella stand, boots, a plant
def stand(X, Z): return P(X, FL, Z)
_a = math.radians(15.5); _z = ZC + (RR - .22) * math.cos(_a); cx, cy = stand((RR - .22) * math.sin(_a), _z); k = F / _z * .8
add(f'<g class="hall-wardrobe" data-act="wardrobe" role="button" aria-label="Вешалка у двери">'
    f'<rect x="{f(cx - k * .025)}" y="{f(cy - k * 1.5)}" width="{f(k * .05)}" height="{f(k * 1.5)}" fill="var(--wood-dark)"/>'
    f'<path d="M{f(cx - k * .22)} {f(cy)} h{f(k * .44)}" stroke="var(--wood-dark)" stroke-width="{f(k * .05)}" stroke-linecap="round"/>'
    f'<path d="M{f(cx - k * .2)} {f(cy - k * 1.42)} q{f(-k * .12)} {f(k * .1)} {f(-k * .12)} {f(k * .5)} l{f(-k * .03)} {f(k * .5)} h{f(k * .32)} l{f(k * .02)} {f(-k * .6)}Z" fill="#6E8E9D"/>'
    f'<path d="M{f(cx - k * .12)} {f(cy - k * 1.6)} q{f(k * .14)} {f(-k * .2)} {f(k * .28)} 0Z" fill="#9A3B3B"/><rect x="{f(cx - k * .16)}" y="{f(cy - k * 1.61)}" width="{f(k * .36)}" height="{f(k * .04)}" rx="1" fill="#7A2E2E"/>'
    f'<path d="M{f(cx + k * .05)} {f(cy - k * 1.4)} v{f(k * .55)} h{f(k * .07)} v{f(-k * .5)}Z" fill="#E8B04A"/>'
    f'</g>')
_a = math.radians(-15.5); _z = ZC + (RR - .22) * math.cos(_a); ux, uy = stand((RR - .22) * math.sin(_a), _z); k = F / _z
add(f'<g class="hall-wardrobe" data-act="wardrobe" role="button" aria-label="Зонт и сапоги">'
    f'<rect x="{f(ux - k * .1)}" y="{f(uy - k * .35)}" width="{f(k * .2)}" height="{f(k * .35)}" rx="2" fill="#7A6A5A"/>'
    f'<path d="M{f(ux - k * .02)} {f(uy - k * .35)} l{f(-k * .06)} {f(-k * .5)} q{f(k * .08)} {f(-k * .08)} {f(k * .16)} 0Z" fill="#4F7A6A"/>'
    f'<path d="M{f(ux + k * .14)} {f(uy)} v{f(-k * .26)} h{f(k * .1)} v{f(k * .16)} h{f(k * .08)} v{f(k * .1)}Z M{f(ux + k * .36)} {f(uy)} v{f(-k * .26)} h{f(k * .1)} v{f(k * .16)} h{f(k * .08)} v{f(k * .1)}Z" fill="#5A3C28"/>'
    f'</g>')
# v58: the New Year tree (1 Dec – 14 Jan, shown by data-xmas on the hall): under the dome, between the outside door and the
# left door; drawn in screen space around its base point, scaled by its depth
def xmas_tree(X, Z, H=2.5):
    bx, by = P(X, FL, Z); k = F / Z * 1.3
    o = ['<g class="xmas" data-act="xmasTree" role="button" aria-label="Новогодняя ёлка">']
    o.append(f'<ellipse cx="{f(bx)}" cy="{f(by)}" rx="{f(k * .62)}" ry="{f(k * .13)}" fill="#9A3B3B"/>')
    o.append(f'<ellipse cx="{f(bx)}" cy="{f(by - 1)}" rx="{f(k * .5)}" ry="{f(k * .09)}" fill="#B65A46"/>')
    o.append(f'<rect x="{f(bx - k * .07)}" y="{f(by - k * .32)}" width="{f(k * .14)}" height="{f(k * .3)}" fill="#6B4A32"/>')
    tiers = [(.30, .62, .95), (.85, .5, .78), (1.35, .4, .62), (1.8, .3, .46)]
    greens = ['#2F5E44', '#376B4C', '#3F7854', '#47855C']
    for i, (y0, h, w) in enumerate(tiers):
        yb = by - k * y0; yt = yb - k * (h + .45)
        o.append(f'<path d="M{f(bx - k * w / 2 * 1.25)} {f(yb)} Q{f(bx)} {f(yb + k * .1)} {f(bx + k * w / 2 * 1.25)} {f(yb)} L{f(bx)} {f(yt)}Z" fill="{greens[i]}"/>')
        o.append(f'<path d="M{f(bx - k * w / 2 * 1.25)} {f(yb)} L{f(bx)} {f(yt)} L{f(bx - k * w * .12)} {f(yb + k * .04)}Z" fill="#000" opacity=".1"/>')
    top = by - k * (1.8 + .3 + .45)
    # garland of lights and baubles
    o.append('<g class="xmas-lights">')  # the small lights the tree comes with (Sofia can take them off)
    cols = ['#FFD27A', '#FFB98A', '#FFE3A3', '#F7C6D0']
    import random
    rnd = random.Random(11)
    for j in range(22):
        t = rnd.random(); y = by - k * (.38 + t * 2.0); half = (1 - t) * k * .62
        x = bx + rnd.uniform(-half, half)
        o.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(k * .07)}" fill="url(#glowR)" class="gh"/><circle class="bulb" cx="{f(x)}" cy="{f(y)}" r="{f(k * .022)}" fill="{cols[j % 4]}"/>')
    o.append('</g>')
    # v59 (Sofia): two garlands from Mars's shop — a wire wound round the tree; only the front half of each turn is seen.
    # Each bulb carries --i (its place along the wire) for the running-light mode. The two wires are half a turn apart.
    def garland(name, cols, phase):
        g = [f'<g class="xg xg-{name}">']; turns = 4.6; n = 0
        for turn in range(5):
            pts_ = []; bulbs = []
            for j in range(41):
                th = -math.pi / 2 + math.pi * j / 40 + 2 * math.pi * turn + phase
                t = th / (2 * math.pi * turns)
                if t < .03 or t > .9: continue
                y = by - k * (.38 + t * 2.0); half = (1 - t) * k * .62
                x = bx + half * math.sin(th - phase - 2 * math.pi * turn) * .96
                pts_.append((x, y + k * .05 * math.cos(th - phase - 2 * math.pi * turn)))
                if j % 5 == 2: bulbs.append(pts_[-1])
            if len(pts_) < 2: continue
            g.append(f'<path d="{path(pts_, False)}" stroke="#24342A" stroke-width=".8" fill="none" opacity=".85"/>')
            for x, y in bulbs:
                c = cols[n % len(cols)]
                g.append(f'<circle class="gg" cx="{f(x)}" cy="{f(y + 1.2)}" r="{f(k * .075)}" fill="url(#glowR)"/>'
                         f'<circle class="gb" style="--i:{n}" cx="{f(x)}" cy="{f(y + 1.2)}" r="{f(k * .026)}" fill="{c}"/>')
                n += 1
        g.append('</g>')
        return ''.join(g)
    o.append(garland('warm', ['#FFE3A3', '#FFD27A', '#FFC46B'], 0))
    o.append(garland('multi', ['#FF6B6B', '#7FD17F', '#6FB7FF', '#FFD25A'], math.pi * .5))
    # v58: toys bought from Mars — each kind is its own group, shown by data-orn on the hall (the tree starts with lights only; no presents)
    def spots(seed, n=5):
        r = random.Random(seed); out = []
        for j in range(n):
            t = (j + r.uniform(.15, .85)) / n * .92; y = by - k * (.45 + t * 1.8); half = (1 - t) * k * .48
            out.append((bx + r.uniform(-half, half), y))
        return out
    def ball(c, hi):
        def d(x, y): return f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(k * .06)}" fill="{c}"/><circle cx="{f(x - k * .018)}" cy="{f(y - k * .018)}" r="{f(k * .018)}" fill="{hi}" opacity=".75"/>'
        return d
    kinds = {
        'red': ball('#C0504D', '#fff'),
        'gold': ball('#E2B54A', '#FFF3C4'),
        'tangerine': lambda x, y: f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(k * .065)}" fill="#F08A2E"/><path d="M{f(x)} {f(y - k * .06)} q{f(k * .05)} {f(-k * .04)} {f(k * .08)} 0 q{f(-k * .04)} {f(k * .03)} {f(-k * .08)} 0Z" fill="#5E8C4A"/>',
        'cone': lambda x, y: f'<path d="M{f(x)} {f(y - k * .07)} C{f(x + k * .06)} {f(y - k * .03)} {f(x + k * .05)} {f(y + k * .05)} {f(x)} {f(y + k * .09)} C{f(x - k * .05)} {f(y + k * .05)} {f(x - k * .06)} {f(y - k * .03)} {f(x)} {f(y - k * .07)}Z" fill="#8C5A3A"/><path d="M{f(x - k * .035)} {f(y - k * .045)} h{f(k * .07)}" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>',
        'ginger': lambda x, y: f'<circle cx="{f(x)}" cy="{f(y - k * .05)}" r="{f(k * .03)}" fill="#C0803E"/><path d="M{f(x - k * .05)} {f(y - k * .02)} h{f(k * .1)} l{f(-k * .02)} {f(k * .04)} v{f(k * .03)} l{f(k * .02)} {f(k * .04)} h{f(-k * .03)} l{f(-k * .02)} {f(-k * .03)} l{f(-k * .02)} {f(k * .03)} h{f(-k * .03)} l{f(k * .02)} {f(-k * .04)} v{f(-k * .03)}Z" fill="#C0803E"/><circle cx="{f(x)}" cy="{f(y + k * .01)}" r="{f(k * .008)}" fill="#fff"/>',
        'icicle': lambda x, y: f'<path d="M{f(x - k * .025)} {f(y - k * .04)} h{f(k * .05)} l{f(-k * .025)} {f(k * .16)}Z" fill="#CFE3EE" stroke="#8FA7B2" stroke-width=".8"/>',
    }
    for i, (name, draw) in enumerate(kinds.items()):
        o.append(f'<g class="xo xo-{name}">' + ''.join(draw(x, y) for x, y in spots(100 + i)) + '</g>')
    st = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5; r = k * (.16 if i % 2 == 0 else .07)
        st.append((bx + r * math.cos(a), top + k * .05 - r * math.sin(a)))
    o.append(f'<g class="xo xo-star"><circle cx="{f(bx)}" cy="{f(top)}" r="{f(k * .3)}" fill="url(#glowR)"/><polygon class="xmas-star" points="{pts(st)}" fill="#F2C94C"/></g>')
    o.append('</g>')
    return ''.join(o)
add(xmas_tree(-0.66, 4.35))

# the round lamp hanging from the apex
lp = P(0, TOP - .2, ZC - .6); k = F / (ZC - .6)
add(f'<g><line x1="{f(lp[0])}" y1="0" x2="{f(lp[0])}" y2="{f(lp[1])}" stroke="var(--wood-dark)" stroke-width="1.2"/><circle cx="{f(lp[0])}" cy="{f(lp[1] + k * .12)}" r="{f(k * .5)}" fill="url(#glowR)"/>'
    f'<path d="M{f(lp[0] - k * .14)} {f(lp[1] + k * .12)} a{f(k * .14)} {f(k * .12)} 0 0 1 {f(k * .28)} 0Z" fill="var(--wood-dark)"/><circle cx="{f(lp[0])}" cy="{f(lp[1] + k * .15)}" r="{f(k * .06)}" fill="#FFE3A3"/></g>')

body = '\n        '.join(svg)
p = pathlib.Path(__file__).resolve().parent.parent / 'src/partials/hall.html'
s = p.read_text(encoding='utf8')
s = re.sub(r'(<!-- hall-gen:start -->).*?(<!-- hall-gen:end -->)', lambda m: m.group(1) + '\n        ' + body + '\n        ' + m.group(2), s, flags=re.S)
p.write_text(s, encoding='utf8')
print('hall: %d elements' % len(svg))

