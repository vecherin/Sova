from pathlib import Path
import re,base64
d=Path('dist/sofia')
h=(d/'index.html').read_text()
css=(d/'fonts.css').read_text()+(d/'styles.css').read_text()
css=re.sub(r'url\((fonts/[^)]+)\)',lambda m:'url(data:font/woff2;base64,'+base64.b64encode((d/m[1]).read_bytes()).decode()+')',css)
h=re.sub('<link [^>]+>','',h).replace('</head>','<style>'+css+'</style></head>').replace('<title>Сова</title>','<title>Сова · проба урожая v61</title>')
js=(d/'app.js').read_text()
js=js[js.index('(function(){\n  // Hunger'):]
js=js.replace('  load();\n  S.goals=',"""  S=fresh();S.onboarded=S.toured=true;S.owlName='Сова';S.feathers=45;
  S.pantry={fruit_mandarin:1,bug:2};
  ['mango','lemon','avocado'].forEach((plant,i)=>{
    const id='g'+i;
    S.goals.push({plant,id,title:['Прочитать книгу','Закончить курс','Посадить сад'][i],due:today(),created:now(),planted:now()});
    S.tasks.push({id:'t'+i,goal:id,title:['Дочитать главу','Пройти урок','Посадить яблоню'][i],list:'inbox',steps:[],done:true,doneAt:now(),created:now()});
  });
  S.goals=""")
js=js.replace('  showPane(0); // the owl','  showPane(1); // the owl')
assert 'Прочитать книгу' in js
js="""(function(){const localStorage={getItem(){return null},setItem(){},removeItem(){}};
document.getElementById('lightTest').onclick=()=>document.documentElement.dataset.theme='light';
document.getElementById('darkTest').onclick=()=>document.documentElement.dataset.theme='dark';
"""+js+'\n})();'
bar='<aside style="position:relative;z-index:2;text-align:center;padding:8px 0;background:var(--surface);color:var(--ink);font:700 14px var(--body)">Проба урожая · <button id="lightTest">День</button> · <button id="darkTest">Ночь</button></aside>'
h=h.replace('<body>','<body>'+bar).replace('<script src="app.js"></script>','<script>'+js.replace('</script','<\\/script')+'</script>')
assert 'id="lightTest"' in h and 'sova-sofia-v1' not in h
Path('Sova-v61-preview.html').write_text(h)
