// Split the merged stylesheet into area files (src/css/NN-area.css), keeping the order of rules inside each area.
// node css-split.js styles.css outdir [--dry]
const fs = require('fs'), path = require('path');
const postcss = require('postcss');
const [,, input, outdir, dry] = process.argv;
const root = postcss.parse(fs.readFileSync(input, 'utf8'));

const AREAS = [
  ['00-base', 'Tokens, base elements, shared controls'],
  ['10-layout', 'Page column, headers, back buttons, notes'],
  ['20-scene', 'The owl’s room: scene, HUD, care panel, speech bubble, peeking owl, feathers'],
  ['30-owl', 'The owl itself and how each mood looks (swap this file together with partials/owl.html)'],
  ['40-today', 'Today card and task rows, swipes'],
  ['50-dock', 'Bottom shelf'],
  ['60-rooms', 'Calendar, mail, lists'],
  ['70-outside', 'The glade, garden beds, sky, shop, goal sheet'],
  ['80-sheets', 'Bottom sheets: task editor, feeding'],
  ['85-chat', 'Conversations with the owl'],
  ['90-tour', 'Onboarding tour on the main screen'],
  ['95-gone', 'The owl flew away / did not recover'],
  ['99-demo', 'Demo panel (dev build only)'],
];
const RULES = [
  ['99-demo', /\.demo\b|\.ghost\b|#moodDemo|\.clock\b/],
  ['90-tour', /\.coach/],
  ['95-gone', /\.gone\b|#gone/],
  ['85-chat', /\.chat\b|\.chat-|\.msgs?\b|\.answers|\.opts?\b|\.picks?\b|\.scale\b|\.inline\b|\.av\b|\.src\b/],
  ['30-owl', /\.owl-svg|\.owl\b|\.bob\b|\.lid\b|\.pupil|\.tuft|\.wing|\.puff|\.brow|\.anger|\.ruffle|\.sleep-eye|\.zzz|\.beg\b|\.beak|\.happy-eye|\.blush|\.tear\b|\.cloud\b|\.confetti|\.scarf|\.fever|\.sick-gear|\.fume|\.eyes-open|\.stars\b|\.rain\b|\.room \.bowl|\.room \.think|\.scene\.cheer|\.scene\[data-(mood|all|night|scarf)/],
  ['70-outside', /\.glade|\.bed\b|\.plant|\.sky|\.star\b|\.garden|\.shop|\.wallet|\.goal|\.gsheet|\.g-|\.stage|#v-outside|#v-shop|\.pan\b|\.sell|\.crop|\.door-btn|\.item\b|\.price/],
  ['80-sheets', /\.veil|\.sheet|\.ed\b|\.ed-|\.edt|\.feed-sheet|\.foods?\b|\.field|\.when|\.opt-row|\.steps?\b|\.stepf|\.bar-row|\.edbar|\.tools?\b/],
  ['50-dock', /\.dock|\.dk\b|\.dk-|\.shelf|\.rack|\.badge/],
  ['60-rooms', /\.letter|\.group\b|\.lgroup|\.lrow|\.lhead|\.list-|\.more\b|\.danger|\.menu|\.inbox|#v-(mail|lists|list|calendar)|\.cal\b|\.cal-|\.pop\b|\.rename/],
  ['40-today', /\.today|\.row\b|\.rbody|\.rtitle|\.rmeta|\.check|\.swipe|\.list\b|\.done|\.plus\b|\.celebrate|\.empty|\.count\b|\.leaving|\.muted-past|\.sec-head/],
  ['20-scene', /\.scene|\.room|\.hud|\.care|\.bubble|\.who\b|\.peek|\.feather|\.gain\b|\.push\b|\.mood-dot|\.hi\b|\.feed\b|\.bar\b|\.st\b|#say|#owlName|\.sr\b/],
  ['10-layout', /\.app\b|\.top\b|\.date\b|\.page\b|\.back\b|\.note\b|h2|h3|\.muted|\.fea\b/],
  ['80-sheets', /\.stepr|\.toggle\b|\.attrs?\b|\.listrow|\.ldot|\.po\b|\.tb\b/],
  ['70-outside', /\.buy\b|\.soon-tag|\.gmeta|\.gstep|\.gtoday|\.gtag/],
  ['95-gone', /\.promise/],
  ['60-rooms', /\.actions\b/],
  ['20-scene', /\.flame|\.steam|#walletChip|\.munch|\.status\b/],
  ['00-base', /^:root|^\*|^body|^html|^button|^:focus|^\[hidden\]|\.primary|\.secondary|\.link\b|\.del\b|^input|^ul|^svg/],
];
const assign = sel => { for (const [a, re] of RULES) if (re.test(sel)) return a; return null; };

const buckets = Object.fromEntries(AREAS.map(([a]) => [a, []])); buckets.__kf = [];
const unassigned = [];
const kfUse = {};
const put = (area, node) => buckets[area].push(node);

root.each(node => {
  if (node.type === 'comment') return;
  if (node.type === 'atrule' && /keyframes$/.test(node.name)) { put('__kf', node); return; }
  if (node.type === 'atrule' && node.name === 'media') {
    // split media blocks by area, keeping the media wrapper
    const per = {};
    node.each(ch => {
      if (ch.type === 'comment') return;
      const sel = ch.selector || '';
      const area = /^:root/.test(sel) ? '00-base' : assign(sel);
      if (!area) { unassigned.push('@media ' + sel); return; }
      (per[area] = per[area] || []).push(ch.clone());
    });
    for (const [a, list] of Object.entries(per)) { const m = node.clone({ nodes: [] }); list.forEach(c => m.append(c)); put(a, m); }
    return;
  }
  const area = assign(node.selector);
  if (!area) { unassigned.push(node.selector); return; }
  put(area, node.clone());
});
buckets.__kf = buckets.__kf || [];
// keyframes go to the area of the first rule that uses them
const kf = (buckets.__kf || []);
delete buckets.__kf;
for (const k of kf) {
  let home = null;
  for (const [a] of AREAS) {
    for (const n of buckets[a]) { let hit = false; n.walkDecls && n.walkDecls(/^animation/, d => { if (new RegExp('(^|[\\s,])' + k.params + '($|[\\s,])').test(d.value)) hit = true; }); if (n.type === 'rule' && hit) { home = a; break; } if (hit) { home = a; break; } }
    if (home) break;
  }
  put(home || '00-base', k.clone());
}
if (unassigned.length) { console.error('UNASSIGNED:\n' + unassigned.join('\n')); }
if (dry) { for (const [a] of AREAS) console.error(a, buckets[a].length); process.exit(0); }
fs.mkdirSync(outdir, { recursive: true });
for (const [a, title] of AREAS) {
  if (!buckets[a].length) continue;
  const r = postcss.root();
  buckets[a].forEach(n => r.append(n));
  r.walk(n => { n.raws.before = n.parent && n.parent.type === 'root' ? '\n' : n.raws.before; });
  fs.writeFileSync(path.join(outdir, a + '.css'), `/* ${title} */\n` + r.toString().trim() + '\n');
}

