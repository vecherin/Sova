/* Measure how much of the page frame sits below the screen edge (Claude phone app: status bar + app header above the frame) */
(function(){
  function hostCut(){
    try{
      if(!matchMedia('(pointer:coarse)').matches)return 0;
      if(innerWidth>innerHeight)return 0;
      const sh=Math.max(screen.width,screen.height);if(!sh)return 0;
      const top=sh>=852?99:sh>=812?91:64;
      return Math.max(0,Math.min(140,Math.round(innerHeight-(sh-top))));
    }catch(e){return 0}
  }
  function apply(){document.documentElement.style.setProperty('--cut',hostCut()+'px')}
  apply();addEventListener('resize',apply);addEventListener('orientationchange',()=>setTimeout(apply,300));
  window.__hostCut=hostCut;
})();

