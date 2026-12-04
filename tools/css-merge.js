// Clean the stylesheet without changing what it renders:
//  - drop version comments ("v8: …")
//  - drop selectors whose classes/ids appear nowhere in the page or the script
//  - drop unused @keyframes
//  - merge rules with the same selector (same @media) when no rule in between touches the same property
//  - inside a rule, keep only the winning declaration of each property
// node css-clean.js in.css corpus-file... > out.css
const fs = require('fs');
const postcss = require('postcss');
const [,, input, ...corpusFiles] = process.argv;
const css = fs.readFileSync(input, 'utf8');
const corpus = corpusFiles.map(f => fs.readFileSync(f, 'utf8')).join('\n');
const root = postcss.parse(css);
const report = { droppedSelectors: [], droppedKeyframes: [], merged: 0, droppedDecls: 0 };

const present = name => new RegExp('(^|[^\\w-])' + name.replace(/[-]/g, '\\-') + '($|[^\\w-])').test(corpus);

// 1. version comments
root.walkComments(c => { if (/^\s*v\d+\b/.test(c.text)) c.remove(); });

// 2. dead selectors
root.walkRules(rule => {
  if (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
  const sels = rule.selectors.filter(sel => {
    const names = [...sel.matchAll(/[.#]([a-zA-Z][\w-]*)/g)].map(m => m[1]);
    const dead = names.find(n => !present(n));
    if (dead) report.droppedSelectors.push(sel + '   (' + dead + ')');
    return !dead;
  });
  if (!sels.length) rule.remove(); else rule.selectors = sels;
});

// 3. unused keyframes
const used = new Set();
root.walkDecls(/^animation(-name)?$/, d => d.value.split(/[\s,]+/).forEach(w => used.add(w)));
root.walkAtRules(/keyframes$/, a => { if (!used.has(a.params)) { report.droppedKeyframes.push(a.params); a.remove(); } });

// helpers
const family = p => {
  if (p.startsWith('--')) return p;
  p = p.replace(/^-(webkit|moz|ms)-/, '');
  if (/^(inset|top|right|bottom|left)$/.test(p)) return 'inset';
  if (/^(place|align|justify)-/.test(p)) return 'align';
  if (/^(gap|row-gap|column-gap)$/.test(p)) return 'gap';
  return p.split('-')[0];
};
const ctx = node => { const a = []; for (let p = node.parent; p && p.type !== 'root'; p = p.parent) a.push(p.type === 'atrule' ? '@' + p.name + ' ' + p.params : p.type); return a.join('|'); };

// 4. merge rules with the same selector
let rules = [];
root.walkRules(r => { if (!(r.parent.type === 'atrule' && /keyframes$/.test(r.parent.name))) rules.push(r); });
const key = r => ctx(r) + '::' + r.selectors.map(s => s.replace(/\s+/g, ' ').trim()).join(',');
for (let i = 0; i < rules.length; i++) {
  const a = rules[i];
  if (!a.parent) continue;
  const k = key(a);
  let j = -1;
  for (let q = i + 1; q < rules.length; q++) if (rules[q].parent && key(rules[q]) === k) { j = q; break; }
  if (j < 0) continue;
  const b = rules[j];
  const between = new Set(); if (process.env.AGGR) { } 
  for (let q = i + 1; q < j; q++) if (!process.env.AGGR && rules[q].parent) rules[q].walkDecls(d => between.add(family(d.prop)));
  const moved = [];
  a.each(n => { if (n.type === 'decl' && !between.has(family(n.prop))) moved.push(n); });
  if (!moved.length) continue;
  const first = b.first;
  moved.forEach(d => { d.remove(); if (first) b.insertBefore(first, d); else b.append(d); });
  report.merged++;
  if (!a.nodes.some(n => n.type === 'decl')) a.remove();
}

// 5. keep only the winning declaration per property inside a rule
root.walkRules(r => {
  const seen = new Map();
  r.each(d => {
    if (d.type !== 'decl') return;
    const prev = seen.get(d.prop);
    if (prev) {
      if (prev.important && !d.important) { d.remove(); report.droppedDecls++; return; }
      prev.remove(); report.droppedDecls++;
    }
    seen.set(d.prop, d);
  });
});

// tidy: one rule per line block, no empty media
root.walkAtRules(a => { if (a.nodes && !a.nodes.length) a.remove(); });
process.stdout.write(root.toString());
fs.writeFileSync('/tmp/claude-0/-home-claude/a4c20a38-3693-51a0-a5a9-aa95707a15a1/scratchpad/css-report.json', JSON.stringify(report, null, 1));
console.error(`dropped selectors ${report.droppedSelectors.length}, keyframes ${report.droppedKeyframes.length}, merged ${report.merged}, dropped decls ${report.droppedDecls}`);

