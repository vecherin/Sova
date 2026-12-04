/* Sofia's build: on iPhone in Safari, first ask to put the owl on the Home Screen (Safari and the Home Screen app keep separate data) */
window.SOVA_KEY='sova-sofia-v1'; // her own storage, apart from the prototype
// before the first run of a new version, keep the data as it was — «Вернуть из копии» → «Как было до обновления»
(function(){try{const K=window.SOVA_KEY,B='__BUILD__',raw=localStorage.getItem(K),was=localStorage.getItem(K+'-build');
  if(was!==B){if(raw)localStorage.setItem(K+'-prev',JSON.stringify({app:'sova',saved:new Date().toISOString(),why:'update',data:JSON.parse(raw)}));localStorage.setItem(K+'-build',B)}
}catch(e){}})();
(function(){
  try{
    const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    const app=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
    if(ios&&!app&&!sessionStorage.getItem('sova-browser')){
      document.addEventListener('DOMContentLoaded',()=>{
        const g=document.getElementById('install');if(!g)return;g.hidden=false;
        g.querySelector('[data-skip]').onclick=()=>{sessionStorage.setItem('sova-browser','1');g.hidden=true};
      });
    }
  }catch(e){}
  if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{}));
})();

