  load();
  S.goals=S.goals||[];S.pantry=S.pantry||{};S.evenings=S.evenings||[];if(!S.lastFed)S.lastFed=Date.now()+(S.offset||0);if(S.sick===undefined)S.sick=null;
  // v23: garden beds became a pot on the windowsill — old plants turn into indoor ones, unsold harvest into feathers
  S.goals.forEach(g=>{if(PLANT_OLD[g.plant])g.plant=PLANT_OLD[g.plant]});
  if(typeof S.books==='number')delete S.books; // v55: the shop's book catalogue is gone; her own books live in the library
  [['geranium','mandarin'],['amaryllis','mango']].forEach(([a,b])=>{const q=S.pantry['seed_'+a];if(q){S.pantry['seed_'+b]=(S.pantry['seed_'+b]||0)+q;delete S.pantry['seed_'+a]}});
  if(S.pantry.crop){S.feathers+=5*S.pantry.crop;delete S.pantry.crop}
  migrateGoals(S); // v27: a goal's stages became real tasks, every goal has a deadline
  if(DEMO.boot)DEMO.boot();
  migrateGoals(S);
  render();
  showPane(0); // the owl is the middle screen: without this the room would open on the shop
  if(!S.toured)setTimeout(startTour,700);
  setInterval(()=>{if(!T&&!E)render()},20e3);
  // v51: back from the background — catch up at once (time moved on: evening, letters, sleep), not in up to 20 seconds
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(!T&&!E)render();else{tick();save()}}});

