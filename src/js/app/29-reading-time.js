  // Wall time, never planner offsets or page logs. An open span survives app suspension.
  const readingClock=(()=>{
    const data=()=>S.lib?.readTime||{v:1,sessions:[],active:null};
    const current=(h=data())=>h.sessions.find(s=>s.id===h.active);
    const live=s=>{const p=s?.spans.at(-1);return p&&p.to==null?p:null};
    const pauseAt=(s,t)=>{const p=live(s);if(p)p.to=Math.max(t,p.from)};
    function state(){
      const s=current();if(!s)return null;
      return {bookId:s.bookId,since:live(s)?.from??null,elapsed:s.spans.reduce((a,p)=>a+(p.to==null?0:Math.max(0,p.to-p.from)),0)};
    }
    function edit(op,b){
      if(!S.lib||!b)return false;
      const prev=S.lib.readTime,h=JSON.parse(JSON.stringify(data())),t=Date.now();let s=current(h);
      if(op==='start'){
        if(s&&s.bookId!==b.id){pauseAt(s,t);s=null}
        if(!s){s={id:uid(),bookId:b.id,title:b.title,spans:[]};h.sessions.push(s);h.active=s.id}
        if(!live(s))s.spans.push({from:t});
      }else if(s&&s.bookId===b.id){pauseAt(s,t);if(op==='finish')h.active=null}
      else return false;
      S.lib.readTime=h;
      if(save())return true;
      if(prev)S.lib.readTime=prev;else delete S.lib.readTime;
      return false;
    }
    function manual(entry){
      const b=libBooks().find(b=>b.id===entry.bookId);
      if(!S.lib||!b||!Number.isInteger(entry.minutes)||entry.minutes<0)return false;
      const prev=S.lib.readTime,h=JSON.parse(JSON.stringify(data()));
      if(entry.mode==='undated'){
        if(entry.minutes>599999)return false;
        h.undated=(h.undated||[]).filter(r=>r.bookId!==b.id);
        if(entry.minutes)h.undated.push({bookId:b.id,title:b.title,minutes:entry.minutes});
      }else if(entry.mode==='dated'){
        const d=entry.day;
        if(!entry.id||entry.minutes<=0||entry.minutes>1440||!/^\d{4}-\d{2}-\d{2}$/.test(d)||d>dayKey(Date.now())||dayKey(keyToTime(d))!==d)return false;
        h.manual=h.manual||[];
        if(h.manual.some(r=>r.id===entry.id))return true;
        h.manual.push({id:entry.id,bookId:b.id,title:b.title,day:d,minutes:entry.minutes});
      }else return false;
      S.lib.readTime=h;
      if(save())return true;
      if(prev)S.lib.readTime=prev;else delete S.lib.readTime;
      return false;
    }
    function report(id){
      const t=Date.now(),m=new Date(t);m.setHours(0,0,0,0);m.setDate(m.getDate()-((m.getDay()+6)%7));
      const ds=Array.from({length:7},(_,i)=>{const a=new Date(m),z=new Date(m);a.setDate(m.getDate()+i);z.setDate(m.getDate()+i+1);return {from:+a,to:+z,day:dayKey(+a),ms:0}});
      const choices=new Map(libBooks().map(b=>[b.id,b.title]));let total=0,undated=0;const h=data();
      for(const s of data().sessions){
        if(!choices.has(s.bookId))choices.set(s.bookId,s.title||'Книга');
        if(id&&s.bookId!==id)continue;
        for(const p of s.spans){const a=p.from,z=p.to??t;if(!Number.isFinite(a)||!Number.isFinite(z)||z<=a)continue;total+=z-a;
          for(const d of ds)d.ms+=Math.max(0,Math.min(z,d.to)-Math.max(a,d.from))}
      }
      for(const r of h.manual||[]){
        if(!choices.has(r.bookId))choices.set(r.bookId,r.title||'Книга');
        if(id&&r.bookId!==id)continue;
        total+=r.minutes*60000;const d=ds.find(x=>x.day===r.day);if(d)d.ms+=r.minutes*60000;
      }
      for(const r of h.undated||[]){
        if(!choices.has(r.bookId))choices.set(r.bookId,r.title||'Книга');
        if(id&&r.bookId!==id)continue;undated+=r.minutes*60000;
      }
      total+=undated;
      return {days:ds.filter(d=>d.day<=dayKey(t)),undated,week:ds.reduce((a,d)=>a+d.ms,0),today:ds.find(d=>d.day===dayKey(t)).ms,total,choices:[...choices]};
    }
    function recordProgress(b,from,to){
      if(!S.lib||!b||from===to||!Number.isFinite(from)||!Number.isFinite(to))return;
      const h=S.lib.readTime||(S.lib.readTime={v:1,sessions:[],active:null});
      (h.progress||(h.progress=[])).push({id:uid(),bookId:b.id,title:b.title,day:dayKey(Date.now()),unit:b.kind==='paper'?'pages':'percent',delta:to-from});
    }
    function calendar(month){
      const t=Date.now(),today=dayKey(t),m=keyToTime(month+'-01'),n=new Date(m);if(!Number.isFinite(m)||month>today.slice(0,7))return null;
      const next=new Date(m);next.setMonth(next.getMonth()+1);
      const days=[],labels=new Map(libBooks().map((b,i)=>[b.id,{title:b.title,author:b.author||'',color:['#994330','#226861','#835028','#425681','#536035','#873d58','#465b42'][i%7]}]));const h=data();
      for(let d=new Date(m);+d<+next;d.setDate(d.getDate()+1)){
        const end=new Date(d);end.setDate(end.getDate()+1);days.push({day:dayKey(+d),from:+d,to:+end,books:new Map()});
      }
      const item=(d,bookId,title)=>{let v=d.books.get(bookId);if(!v){const b=labels.get(bookId)||{};v={id:bookId,title:b.title||title||'Книга',author:b.author||'',color:b.color||'#835028',ms:0,pages:null,percent:null};d.books.set(bookId,v)}return v};
      const add=(d,bookId,title,ms)=>{if(ms>0&&d.day<=today)item(d,bookId,title).ms+=ms};
      for(const s of h.sessions)for(const p of s.spans){const a=p.from,z=p.to??t;if(!Number.isFinite(a)||!Number.isFinite(z)||z<=a)continue;for(const d of days)add(d,s.bookId,s.title,Math.min(z,d.to)-Math.max(a,d.from))}
      for(const r of h.manual||[]){const d=days.find(x=>x.day===r.day);if(d)add(d,r.bookId,r.title,r.minutes*60000)}
      for(const r of h.progress||[]){const d=days.find(x=>x.day===r.day);if(!d||d.day>today||!['pages','percent'].includes(r.unit))continue;const it=item(d,r.bookId,r.title);it[r.unit]=(it[r.unit]??0)+r.delta}
      return {month,today,offset:(n.getDay()+6)%7,days:days.map(d=>({day:d.day,books:[...d.books.values()],ms:[...d.books.values()].reduce((a,b)=>a+b.ms,0)}))};
    }
    return {state,edit,report,manual,calendar,recordProgress};
  })();
