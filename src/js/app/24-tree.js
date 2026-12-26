  /* ---------- v59 (Sofia): the tree sheet — tick what hangs on the tree, choose how the garlands shine ---------- */
  function openTree(){
    S.xmas=S.xmas||{orn:[]};S.xmas.hide=S.xmas.hide||[];
    const items=treeOwned().map(k=>[k,k==='lights'?TREE_LIGHTS:ORN[k]]).filter(x=>x[1]);
    const on=k=>!S.xmas.hide.includes(k),mode=S.xmas.mode||'blink',lit=treeOn().some(k=>k==='lights'||k.startsWith('gar_'));
    const rows=items.map(([k,o])=>`<li><button class="tree-row${on(k)?' on':''}" type="button" data-tr="${k}" aria-pressed="${on(k)}">
      <span class="check" aria-hidden="true">${ic('i-check')}</span>${k==='lights'?'<span class="tree-ico lights" aria-hidden="true"></span>':`<svg class="tree-ico" aria-hidden="true"><use href="#f-${k}"/></svg>`}<span>${esc(o.name)}</span></button></li>`).join('');
    const more=Object.keys(ORN).filter(k=>!S.xmas.orn.includes(k)).length;
    $('treeSheet').innerHTML=`<div class="sheet tree-sheet" role="dialog" aria-modal="true" aria-label="Ёлка"><div class="ed-top"><span></span><span class="grab"></span><button class="primary ed-save" type="button" data-tr="close">Готово</button></div>
      <h3>Ёлка</h3><p class="gmeta">Отметь, что висит на ёлке. Снятое лежит в коробке — повесишь, когда захочешь.</p>
      <ul class="tree-list">${rows}</ul>
      ${lit?`<p class="gmeta tree-h">Огоньки</p><div class="seg" role="group" aria-label="Как горят огоньки">${GMODES.map(([m,l])=>`<button class="segb${m===mode?' on':''}" type="button" data-gm="${m}" aria-pressed="${m===mode}">${l}</button>`).join('')}</div>`:''}
      ${more?`<button class="secondary" type="button" data-tr="shop">Ещё игрушки — у Марса</button>`:''}</div>`;
    sheetShow($('treeSheet'));document.body.style.overflow='hidden';
  }
  function closeTree(){sheetHide($('treeSheet'));document.body.style.overflow=''}
  $('treeSheet').addEventListener('click',e=>{
    if(e.target===$('treeSheet'))return closeTree();
    const m=e.target.closest('[data-gm]');
    if(m){S.xmas.mode=m.dataset.gm;save();render();if(view==='home'&&pane===0)$('say').textContent=m.dataset.gm==='off'?'Отдохните, огоньки.':pick(['Красота!','Ух-ху, как сверкает!','Так уютнее.']);return openTree()}
    const b=e.target.closest('[data-tr]');if(!b)return;const k=b.dataset.tr;
    if(k==='close')return closeTree();
    if(k==='shop'){closeTree();return go('shop')}
    const h=S.xmas.hide,i=h.indexOf(k);if(i<0)h.push(k);else h.splice(i,1);save();render();openTree();
  });
