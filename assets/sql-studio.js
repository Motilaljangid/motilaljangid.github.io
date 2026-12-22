(()=>{
'use strict';
const D=window.SQL_STUDIO_DATA, Q=D.questions, schema=D.schema, lessons=window.SQL_STUDIO_LESSONS;
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{let e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const START="SELECT status, COUNT(*) AS order_count\nFROM orders\nGROUP BY status\nORDER BY order_count DESC;";
const storeKey='mj-sql-studio-v1';
let saved={done:[],learned:[],queries:[],history:[]};
try{const v=JSON.parse(localStorage.getItem(storeKey)||'null');if(v&&typeof v==='object')for(const k of Object.keys(saved))if(Array.isArray(v[k]))saved[k]=v[k];}catch{}
const persist=()=>{try{localStorage.setItem(storeKey,JSON.stringify(saved));}catch{}};
let current=null, result=null, page=0, worker, ready=false, busy=false, pending=null, seq=0, timer=null, startupTimer=null, chartCanvas=null;
function setStatus(text,mode=''){const dot=el('span',undefined,'live-dot '+mode);$('engine-status').replaceChildren(dot,document.createTextNode(text));}
function updateButtons(){$('run').disabled=!ready||busy;$('check').disabled=!ready||busy||!current;$('run').textContent=busy?'Running…':'▶ Run query';}
function startEngine(){
 clearTimeout(timer);clearTimeout(startupTimer);if(worker)worker.terminate();ready=false;busy=false;pending=null;updateButtons();setStatus('Loading SQLite…','loading');
 try{
 worker=new Worker('/assets/sql-studio-worker.js');
 const instance=worker;
 worker.onmessage=e=>{
 if(worker!==instance)return;
 const m=e.data;
 if(m.type==='ready'){clearTimeout(startupTimer);ready=true;setStatus('SQLite ready · local execution');updateButtons();return;}
 if(m.type==='fatal'){clearTimeout(startupTimer);fatal(m.error);return;}
 if(!pending||m.id!==pending.id)return;
 clearTimeout(timer);const job=pending;pending=null;busy=false;updateButtons();
 if(m.type==='error'){showError(m.error);return;}
 result=m;page=0;renderResults();syncChart();
 $('result-msg').textContent=m.rows.length.toLocaleString()+(m.truncated?'+ (display capped at 10,000)':'')+' rows · '+m.columns.length+' columns · '+m.elapsed+' ms (local execution)';
 if(m.validation){
 const v=$('validation');v.hidden=false;v.textContent=m.validation.note;v.className=m.validation.ok?'good':'';
 if(m.validation.ok&&job.challenge){if(!saved.done.includes(job.challenge.id))saved.done.push(job.challenge.id);persist();updateProgress();renderChallenges();}
 }
 saved.history=[{sql:job.sql,date:new Date().toISOString(),name:job.challenge?'Challenge '+job.challenge.id:'Query'},...saved.history.filter(x=>x.sql!==job.sql)].slice(0,20);persist();renderSaved();
 };
 worker.onerror=e=>{if(worker!==instance)return;clearTimeout(startupTimer);fatal(e.message||'Worker could not start. Check that JavaScript and the WASM file were uploaded.');};
 startupTimer=setTimeout(()=>{if(!ready&&worker===instance)fatal('SQLite took too long to load. Check your connection and retry.');},20000);
 }catch(e){fatal(e.message);}
}
function fatal(message){if(worker)worker.terminate();clearTimeout(timer);clearTimeout(startupTimer);ready=false;busy=false;pending=null;updateButtons();setStatus('Engine unavailable','error');showError(message);const b=el('button','Retry engine','btn secondary small');b.type='button';b.onclick=startEngine;$('result-msg').append(' ',b);}
function invalidate(){result=null;page=0;$('results').replaceChildren();$('pagination').hidden=true;$('export').disabled=true;$('to-chart').disabled=true;syncChart();}
function showError(message){invalidate();$('result-msg').textContent='SQL error: '+message;$('result-msg').style.color='#ffb3b8';$('validation').hidden=true;}
function run(check=false){
 if(!ready||busy)return;
 const sql=$('query').value.trim();if(!sql){showError('Enter a SQL statement.');return;}
 if(check&&!current)return;
 const job={id:++seq,sql,challenge:check?current:null};pending=job;busy=true;updateButtons();invalidate();$('validation').hidden=true;$('result-msg').style.color='';$('result-msg').textContent='Executing on the sample database…';
 worker.postMessage({id:job.id,sql,reference:job.challenge?.sql,ordered:job.challenge?.ordered});
 timer=setTimeout(()=>{if(pending?.id===job.id){showError('Query exceeded the 8-second limit. The database is being restarted; simplify the query and try again.');startEngine();}},8000);
}
function renderResults(){
 const wrap=$('results');wrap.replaceChildren();if(!result)return;
 const table=el('table'); const head=el('thead'),hr=el('tr');result.columns.forEach(c=>{const th=el('th',c);th.scope='col';hr.append(th);});head.append(hr);table.append(head);
 const body=el('tbody');const size=25;const rows=result.rows.slice(page*size,(page+1)*size);
 for(const row of rows){const tr=el('tr');for(const v of row){const td=el('td',v===null?'NULL':String(v),v===null?'null':'');td.title=v===null?'NULL':String(v);tr.append(td);}body.append(tr);}
 table.append(body);wrap.append(table);const pages=Math.max(1,Math.ceil(result.rows.length/size));$('pagination').hidden=pages<=1;$('page-info').textContent='Page '+(page+1)+' of '+pages;$('prev-page').disabled=page===0;$('next-page').disabled=page>=pages-1;$('export').disabled=false;$('to-chart').disabled=result.rows.length===0;
}
function escapeCsv(v){if(v===null)return '';let s=String(v);if(typeof v==='string'&&/^[\s]*[=+\-@]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
function download(blob,name){const u=URL.createObjectURL(blob);const a=el('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500);}
$('export').onclick=()=>{if(result)download(new Blob([[result.columns,...result.rows].map(r=>r.map(escapeCsv).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),'sql-result.csv');};
$('prev-page').onclick=()=>{if(page>0){page--;renderResults();}};$('next-page').onclick=()=>{if(result&&(page+1)*25<result.rows.length){page++;renderResults();}};
const views=['editor','learn','data','chart','saved'];
function tab(name,scroll=false){if(!views.includes(name))return;views.forEach(t=>{$('view-'+t).hidden=t!==name;});document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===name)));if(name==='chart')syncChart();if(name==='saved')renderSaved();if(scroll)$('workspace').scrollIntoView({behavior:'smooth',block:'start'});}
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>tab(b.dataset.tab);
for(const b of document.querySelectorAll('[data-open]'))b.addEventListener('click',e=>{e.preventDefault();tab(b.dataset.open,true);});
function updateProgress(){
 const done=Q.filter(q=>saved.done.includes(q.id)).length;
 $('done-count').textContent=done+'/100 solved';$('hero-progress').textContent=done+' / 100';$('progress-meter').style.width=done+'%';$('hero-meter').style.width=done+'%';$('lesson-progress').textContent=Object.keys(lessons).filter(n=>saved.learned.includes(n)).length+' / 8 learned';
 for(const b of document.querySelectorAll('.lesson-done')){const yes=saved.learned.includes(b.dataset.lesson);b.textContent=yes?'✓ Learned':'Mark learned';b.classList.toggle('complete',yes);b.setAttribute('aria-pressed',String(yes));}
}
function renderChallenges(){
 const list=$('challenge-list');list.replaceChildren();const term=$('challenge-search').value.trim().toLowerCase(),lvl=$('challenge-level').value,un=$('unsolved').checked;
 const filtered=Q.filter(q=>(!lvl||q.level===lvl)&&(!un||!saved.done.includes(q.id))&&(!term||('#'+q.id+' '+q.topic+' '+q.question+' '+q.level).toLowerCase().includes(term)));
 if(!filtered.length)list.append(el('p','No matching exercises. Try another filter.','muted'));
 for(const q of filtered){
 const b=el('button',undefined,'challenge-item'+(current?.id===q.id?' active':''));b.type='button';b.title=q.question;b.setAttribute('aria-pressed',String(current?.id===q.id));const n=el('span',saved.done.includes(q.id)?'✓':String(q.id).padStart(2,'0'),saved.done.includes(q.id)?'done':'');const info=el('span');info.append(el('strong',q.question),el('small',q.level+' · '+q.topic));b.append(n,info);b.onclick=()=>selectChallenge(q.id,window.innerWidth<761);list.append(b);
 }
}
function setQuery(s,focus=false){$('query').value=s;lineNumbers();if(focus)$('query').focus();}
function selectChallenge(id,scroll=false){
 if(busy){$('result-msg').textContent='Wait for the current query to finish before choosing another challenge.';return;}
 const q=Q.find(x=>x.id===id);if(!q)return;current=q;
 $('challenge-tag').textContent='CHALLENGE '+String(id).padStart(3,'0')+' · '+q.level.toUpperCase()+' · '+q.topic.toUpperCase();
 $('challenge-title').textContent=q.topic+' practice';$('challenge-question').textContent=q.question;
 $('challenge-actions').hidden=false;$('hint-text').hidden=true;$('hint').textContent='Show hint';$('validation').hidden=true;invalidate();$('result-msg').style.color='';$('result-msg').textContent='Write your solution and choose Check answer.';
 $('next').disabled=id===Q.length;setQuery('-- '+q.question+'\n\n');renderChallenges();updateButtons();tab('editor',scroll);
 try{history.replaceState(null,'','#challenge-'+id);}catch{}
}
function freeMode(sql=START,scroll=false){
 if(busy)return;current=null;$('challenge-tag').textContent='FREE QUERY MODE';$('challenge-title').textContent='Explore the sample database';$('challenge-question').textContent='Run any read-only SQLite query. Choose a challenge for automatic answer validation.';$('challenge-actions').hidden=true;$('hint-text').hidden=true;$('validation').hidden=true;invalidate();$('result-msg').style.color='';$('result-msg').textContent='Run a query to see real results here.';setQuery(sql);renderChallenges();updateButtons();tab('editor',scroll);
 try{history.replaceState(null,'','#workspace');}catch{}
}
$('free-mode').onclick=()=>freeMode();$('next').onclick=()=>{if(current&&current.id<Q.length)selectChallenge(current.id+1);};
$('hint').onclick=()=>{if(!current)return;const hint=$('hint-text');hint.hidden=!hint.hidden;hint.textContent=current.explanation+ (current.ordered?' Preserve the reference sort order.':'');$('hint').textContent=hint.hidden?'Show hint':'Hide hint';};
$('solution').onclick=()=>{if(current){setQuery(current.sql,true);$('hint-text').hidden=false;$('hint-text').textContent='Reference solution loaded. '+current.explanation+' Try explaining the query, then rewrite it yourself.';}};
$('daily').onclick=()=>{const day=Math.floor(Date.now()/86400000),q=Q[day%Q.length];$('challenge-search').value='';$('challenge-level').value='';$('unsolved').checked=false;selectChallenge(q.id,true);};
for(const id of ['challenge-search','challenge-level','unsolved'])$(id).addEventListener(id==='challenge-search'?'input':'change',renderChallenges);
function lineNumbers(){const t=$('query'),ln=$('line-numbers');ln.textContent=Array.from({length:t.value.split('\n').length},(_,i)=>i+1).join('\n');ln.scrollTop=t.scrollTop;ln.style.height=t.clientHeight+'px';}
$('query').addEventListener('input',lineNumbers);$('query').addEventListener('scroll',()=>{$('line-numbers').scrollTop=$('query').scrollTop;});if(window.ResizeObserver)new ResizeObserver(lineNumbers).observe($('query'));
$('query').addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run(false);}else if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();const t=$('query');t.setRangeText('  ',t.selectionStart,t.selectionEnd,'end');lineNumbers();}});
$('run').onclick=()=>run(false);$('check').onclick=()=>run(true);
$('format').onclick=()=>{setQuery(current?'-- '+current.question+'\n\n':START,true);};
for(const b of document.querySelectorAll('.lesson-load'))b.onclick=()=>freeMode(lessons[b.dataset.lesson],true);
for(const b of document.querySelectorAll('.lesson-done'))b.onclick=()=>{const n=b.dataset.lesson;saved.learned=saved.learned.includes(n)?saved.learned.filter(s=>s!==n):[...saved.learned,n];persist();updateProgress();};
function schemaUI(){
 const list=$('schema-list'),grid=$('data-grid');list.replaceChildren();grid.replaceChildren();
 for(const [name,t] of Object.entries(schema)){
  const d=el('details',undefined,'schema-table');d.open=name==='orders';const summary=el('summary');summary.append(document.createTextNode(name),el('small',t.rows+' rows'));d.append(summary);const fields=el('div',undefined,'schema-fields');
  for(const f of t.fields){const row=el('div',undefined,'schema-field');row.append(document.createTextNode(f.name),el('b',(f.pk?'PK ': '')+f.type));fields.append(row);}
  const preview=el('button','Preview 25 rows →','btn ghost small');preview.type='button';preview.onclick=()=>{freeMode('SELECT * FROM '+name+' LIMIT 25;',true);if(ready)run(false);};fields.append(preview);d.append(fields);list.append(d);
  const card=el('article',undefined,'panel data-card');card.append(el('h3',name),el('p',t.description+' · '+t.rows+' rows'));const fs=el('div',undefined,'field-list');for(const f of t.fields)fs.append(el('span',f.name+(f.pk?' (PK)':'')+' · '+f.type,'field-code'));card.append(fs);if(t.relations.length)card.append(el('p','Foreign keys: '+t.relations.map(r=>r.from+' → '+r.table+'.'+r.to).join('; ')));const c=el('button','Query this table →','btn secondary small');c.type='button';c.onclick=preview.onclick;card.append(c);grid.append(card);
 }
}
$('save').onclick=()=>{
 const sql=$('query').value.trim();if(!sql){$('result-msg').textContent='Enter a query before saving.';return;}
 const name=prompt('Give this query a short name:',current?'Challenge '+current.id:'My SQL query');if(name===null)return;saved.queries.unshift({name:name.trim().slice(0,80)||'My SQL query',sql,date:new Date().toISOString(),id:Date.now()});saved.queries=saved.queries.slice(0,40);persist();renderSaved();$('result-msg').style.color='';$('result-msg').textContent='Saved locally: '+(name.trim()||'My SQL query');
};
function renderSaved(){
 const groups=[['saved-list',saved.queries,true],['history-list',saved.history,false]];
 for(const [id,items,isSaved] of groups){const root=$(id);root.replaceChildren();if(!items.length)root.append(el('p',isSaved?'No saved queries yet. Save one from the editor.':'No successful runs yet.','muted'));
 items.forEach((q,i)=>{const row=el('div',undefined,'saved-row');row.append(el('strong',q.name||'Query'),el('pre',q.sql.length>220?q.sql.slice(0,220)+'…':q.sql));const b=el('button','Load query','btn secondary small');b.type='button';b.onclick=()=>freeMode(q.sql,true);row.append(b);if(isSaved){const del=el('button','Delete','btn ghost small');del.type='button';del.onclick=()=>{saved.queries.splice(i,1);persist();renderSaved();};row.append(del);}root.append(row);});}
}
$('clear-history').onclick=()=>{if(confirm('Clear recent runs on this device? Saved queries and solved challenges are kept.')){saved.history=[];persist();renderSaved();}};
function syncChart(){
 const x=$('chart-x'),y=$('chart-y');x.replaceChildren();y.replaceChildren();$('chart-output').replaceChildren();chartCanvas=null;$('chart-download').disabled=true;$('chart-build').disabled=true;
 if(!result||!result.rows.length){$('chart-msg').textContent='Execute a query with a category and a numeric column first.';return;}
 result.columns.forEach((c,i)=>{const o=el('option',c);o.value=i;x.append(o);if(result.rows.some(r=>typeof r[i]==='number'&&Number.isFinite(r[i]))){const p=el('option',c);p.value=i;y.append(p);}});
 const numeric=y.options.length;if(!numeric){$('chart-msg').textContent='No numeric columns found. Select an aggregate such as COUNT(*) or SUM(quantity).';return;}
 if(x.options.length>1&&x.value===y.value)x.value=x.value==='0'?'1':'0';
 $('chart-build').disabled=false;$('chart-msg').textContent='Up to 20 result rows are charted, in query order. Aggregate in SQL for one value per category.';
}
$('chart-build').onclick=()=>{
 if(!result)return;const xi=Number($('chart-x').value),yi=Number($('chart-y').value),type=$('chart-type').value;
 const points=result.rows.filter(r=>typeof r[yi]==='number'&&Number.isFinite(r[yi])).slice(0,20).map(r=>({x:String(r[xi]??'NULL'),y:r[yi]}));
 if(!points.length){$('chart-msg').textContent='No numeric values to plot.';return;}
 const canvas=el('canvas');canvas.width=1000;canvas.height=540;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',type+' chart of '+result.columns[yi]+' by '+result.columns[xi]+'. '+points.map(p=>p.x+': '+p.y).join('; '));const ctx=canvas.getContext('2d');
 const W=1000,H=540,left=95,right=35,top=74,bottom=155,w=W-left-right,h=H-top-bottom;const min=Math.min(0,...points.map(p=>p.y)),max=Math.max(0,...points.map(p=>p.y)),span=max-min||1,Y=v=>top+h-(v-min)/span*h,X=i=>left+(i+.5)*(w/points.length);
 ctx.fillStyle='#0b1728';ctx.fillRect(0,0,W,H);ctx.fillStyle='#e4f1ff';ctx.font='bold 23px system-ui';ctx.fillText(result.columns[yi]+' by '+result.columns[xi],24,35,W-48);
 ctx.font='13px system-ui';ctx.fillStyle='#9db5cc';ctx.fillText('SQL result · '+points.length+' rows · Motilal Jangid SQL Studio',24,56);
 for(let i=0;i<=4;i++){const v=min+span*i/4,yy=Y(v);ctx.strokeStyle='#2a3e54';ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(W-right,yy);ctx.stroke();ctx.fillStyle='#9db3cc';ctx.textAlign='right';ctx.fillText(new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2}).format(v),left-8,yy+4);}
 ctx.fillStyle='#63dcc4';ctx.strokeStyle='#63dcc4';ctx.lineWidth=3;
 if(type==='bar'){const bw=Math.min(48,w/points.length*.66);points.forEach((p,i)=>{const y=Math.min(Y(0),Y(p.y)),height=Math.max(1,Math.abs(Y(p.y)-Y(0)));ctx.fillRect(X(i)-bw/2,y,bw,height);});}
 else {ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(X(i),Y(p.y)):ctx.moveTo(X(i),Y(p.y)));ctx.stroke();points.forEach((p,i)=>{ctx.beginPath();ctx.arc(X(i),Y(p.y),5,0,Math.PI*2);ctx.fill();});}
 points.forEach((p,i)=>{ctx.save();ctx.translate(X(i),top+h+12);ctx.rotate(-Math.PI/3);ctx.textAlign='right';ctx.font='13px system-ui';ctx.fillStyle='#b6c9df';ctx.fillText(p.x.length>24?p.x.slice(0,23)+'…':p.x,0,0,120);ctx.restore();});
 $('chart-output').replaceChildren(canvas);chartCanvas=canvas;$('chart-download').disabled=false;$('chart-msg').textContent=points.length+' rows displayed in SQL result order. For full data, download CSV from the editor.';
};
$('chart-download').onclick=()=>{if(chartCanvas)chartCanvas.toBlob(b=>{if(b)download(b,'sql-result-chart.png');},'image/png');};
$('to-chart').onclick=()=>tab('chart',true);
updateProgress();renderChallenges();schemaUI();renderSaved();tab('editor');lineNumbers();startEngine();
const hash=location.hash;const qmatch=hash.match(/^#challenge-(\d+)$/);const lmatch=hash.match(/^#lesson-(\d\d)$/);if(qmatch)selectChallenge(Number(qmatch[1]));else if(lmatch&&lessons[lmatch[1]]){tab('learn');requestAnimationFrame(()=>document.getElementById('lesson-'+lmatch[1])?.scrollIntoView());}else if(hash==='#learn')tab('learn');
})();
