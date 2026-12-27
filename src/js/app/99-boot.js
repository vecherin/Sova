  load();
  S.goals=S.goals||[];S.pantry=S.pantry||{};S.evenings=S.evenings||[];if(!S.lastFed)S.lastFed=Date.now()+(S.offset||0);if(S.sick===undefined)S.sick=null;
  if(typeof S.books==='number')delete S.books; // v55: the shop's book catalogue is gone; her own books live in the library
  if(DEMO.boot)DEMO.boot();
  S.goals.forEach(g=>{if(!g.due)g.due=dayKey((g.created||Date.now())+84*D)}); // every goal has a deadline (also in a restored copy)
  render();
  showPane(0);
  if(DEMO.news)DEMO.news(); // the owl is the middle screen: without this the room would open on the shop
  if(!S.toured)setTimeout(startTour,700);
  setInterval(()=>{if(!T&&!E)render()},20e3);
  // v51: back from the background — catch up at once (time moved on: evening, letters, sleep), not in up to 20 seconds
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(!T&&!E)render();else{tick();save()}}});
// Keep ordinary speech natural and readable. Unbounded text (e.g. a goal title)
// has a separate full-text reader instead of a second tiny scroll region.
;(()=>{const copy=$('bubbleCopy'),more=$('speechMore');let pending=0;
function fit(){pending=0;if(!copy.getClientRects().length){more.hidden=true;return}
 copy.removeAttribute('data-long');for(const size of [16,15,14]){copy.style.fontSize=size+'px';if(copy.scrollHeight<=Math.ceil(2*parseFloat(getComputedStyle(copy).lineHeight))+1){more.hidden=true;return}}
 copy.dataset.long='';more.hidden=false}
function schedule(){if(!pending)pending=requestAnimationFrame(fit)}
new MutationObserver(schedule).observe(copy,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']});
new ResizeObserver(schedule).observe($('bubble'));document.fonts.ready.then(schedule);schedule();
more.onclick=()=>{const title=$('owlName').textContent,msg=($('marsSay').hidden?$('say'):$('marsSay')).textContent;
 const el=owlDialog(esc(title),'<p>'+esc(msg)+'</p><button type="button" class="primary">Понятно</button>');el.querySelector('button').onclick=()=>el.close()};
})();
