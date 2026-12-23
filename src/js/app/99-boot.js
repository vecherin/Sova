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
;(()=>{
const scene=document.querySelector('#scene'),room=document.querySelector('#homeRoom'),tasks=document.querySelector('#todayBody'),dock=document.querySelector('#dock');
function fit(){
 if(room.classList.contains("libraryOpen")||room.hidden||!room.clientHeight||!dock.clientHeight)return;
 const rows=tasks.querySelectorAll('.swipe');
 const space=dock.getBoundingClientRect().top-window.scrollY-rows[1]?.getBoundingClientRect().bottom-8;
 const height=Math.max(242,Math.floor(Math.min(scene.clientWidth*1.17,500,rows.length>=2?room.clientHeight+space:innerHeight-394)));
 if(height!==room.clientHeight)scene.style.setProperty('--frame',height+'px')
}
const ro=new ResizeObserver(fit);[tasks,dock,document.querySelector('#bubble'),room].forEach(el=>ro.observe(el));window.addEventListener('resize',fit);fit()
})();
