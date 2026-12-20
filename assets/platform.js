(()=>{"use strict";
const key='mj-learning-progress-v2',qaKey='mj-quiz-history-v2';
function read(k,fallback){try{return JSON.parse(localStorage.getItem(k)||'null')||fallback}catch{return fallback}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
let progress=read(key,{});if(!progress||typeof progress!=='object'||Array.isArray(progress))progress={};
let history=read(qaKey,{});
const checks=[...document.querySelectorAll('[data-complete]')];
function renderProgress(){
 const lessons=Object.keys(progress).filter(k=>k.startsWith('lesson:')&&progress[k]).length;
 const tasks=Object.keys(progress).filter(k=>k.startsWith('task:')&&progress[k]).length;
 document.querySelectorAll('[data-progress-count]').forEach(el=>{el.textContent=el.dataset.progressCount==='lesson'?lessons:tasks});
 document.querySelectorAll('[data-progress-bar]').forEach(el=>{let prefix=el.dataset.progressBar;let total=Number(el.dataset.total)||40;let n=Object.keys(progress).filter(k=>k.startsWith(prefix)&&progress[k]).length;el.style.width=Math.min(100,n/total*100)+'%';el.parentElement?.setAttribute('aria-valuenow',String(Math.min(100,Math.round(n/total*100))))});
 document.querySelectorAll('[data-track-progress]').forEach(el=>{let prefix='lesson:'+el.dataset.trackProgress+':';let n=Object.keys(progress).filter(k=>k.startsWith(prefix)&&progress[k]).length;el.textContent=n+' / 4 completed'});
}
checks.forEach(c=>{c.checked=!!progress[c.dataset.complete];c.addEventListener('change',()=>{if(c.checked)progress[c.dataset.complete]=true;else delete progress[c.dataset.complete];let ok=save(key,progress);renderProgress();const status=document.querySelector('[data-storage-status]');if(status)status.textContent=ok?'Progress saved on this device.':'Progress available for this session only.'})});
renderProgress();
if(location.hash){try{let target=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(target?.tagName==='DETAILS')target.open=true}catch{}}
document.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{let pre=b.parentElement.querySelector('pre');if(!pre)return;try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(pre.textContent)}else{let range=document.createRange();range.selectNodeContents(pre);let sel=getSelection();sel.removeAllRanges();sel.addRange(range);if(!document.execCommand('copy'))throw Error('copy failed');sel.removeAllRanges()}b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1300)}catch{b.textContent='Select text to copy'}}));
document.querySelectorAll('[data-catalog]').forEach(scope=>{
 const q=scope.querySelector('[data-platform-search]'),category=scope.querySelector('[data-platform-category]'),level=scope.querySelector('[data-platform-level]'),count=scope.querySelector('[data-platform-count]'),empty=scope.querySelector('[data-platform-empty]'),items=[...scope.querySelectorAll('[data-platform-item]')];
 function apply(){let text=(q?.value||'').trim().toLowerCase(),cat=category?.value||'all',lvl=level?.value||'all',n=0;items.forEach(item=>{let ok=(cat==='all'||item.dataset.topic===cat)&&(lvl==='all'||item.dataset.level===lvl)&&(!text||item.textContent.toLowerCase().includes(text));item.hidden=!ok;if(ok)n++});if(count)count.textContent=n+' '+(n===1?'result':'results');if(empty)empty.hidden=n!==0}
 q?.addEventListener('input',apply);category?.addEventListener('change',apply);level?.addEventListener('change',apply);scope.querySelector('[data-reset]')?.addEventListener('click',()=>{if(q)q.value='';if(category)category.value='all';if(level)level.value='all';apply()});scope.querySelector('[data-expand-all]')?.addEventListener('click',()=>{scope.querySelectorAll('details[data-platform-item]:not([hidden])').forEach(d=>d.open=true)});scope.querySelector('[data-close-all]')?.addEventListener('click',()=>{scope.querySelectorAll('details[data-platform-item]').forEach(d=>d.open=false)});apply();
});
const questionData=document.getElementById('platform-quiz-data');
const quiz=document.getElementById('platform-quiz');
if(questionData&&quiz){const all=JSON.parse(questionData.textContent),topic=quiz.querySelector('select'),qbox=quiz.querySelector('[data-question]'),feedback=quiz.querySelector('[data-feedback]'),score=quiz.querySelector('[data-quiz-score]'),submit=quiz.querySelector('[data-check]'),next=quiz.querySelector('[data-next]'),restart=quiz.querySelector('[data-restart]'),progressEl=quiz.querySelector('[data-quiz-current]');
 let pool=[],index=0,correct=0,answered=false,finished=false;const last=quiz.querySelector('[data-quiz-history]');function lastScore(){if(last){let h=history[topic.value];last.textContent=h?'Previous score for this selection: '+h.correct+' / '+h.total:''}}
 function start(){pool=all.filter(q=>topic.value==='all'||q.topic===topic.value).map(q=>{let options=q.options.map((v,i)=>({v,i}));for(let i=options.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[options[i],options[j]]=[options[j],options[i]]}return {...q,options:options.map(o=>o.v),correct:options.findIndex(o=>o.i===q.correct)}});index=0;correct=0;answered=false;finished=false;lastScore();show()}
 function show(){qbox.replaceChildren();feedback.hidden=true;feedback.className='platform-feedback';submit.hidden=false;submit.disabled=false;next.hidden=true;answered=false;score.textContent='Score: '+correct+' / '+pool.length;progressEl.textContent='Question '+(index+1)+' of '+pool.length;
 const q=pool[index],h=document.createElement('h2');h.textContent=q.question;qbox.append(h);q.options.forEach((v,i)=>{let label=document.createElement('label');label.className='platform-choice';let input=document.createElement('input');input.type='radio';input.name='answer';input.value=i;let span=document.createElement('span');span.textContent=v;label.append(input,span);qbox.append(label)})}
 function check(){if(answered||finished)return;let selected=qbox.querySelector('input:checked');if(!selected){feedback.hidden=false;feedback.textContent='Select an answer first.';return}answered=true;let q=pool[index],ok=Number(selected.value)===q.correct;if(ok)correct++;feedback.hidden=false;feedback.className='platform-feedback '+(ok?'good':'bad');feedback.textContent=(ok?'Correct. ':'Not quite. Correct answer: '+q.options[q.correct]+'. ')+q.explanation;qbox.querySelectorAll('input').forEach(i=>i.disabled=true);score.textContent='Score: '+correct+' / '+pool.length;submit.hidden=true;next.hidden=false;next.textContent=index===pool.length-1?'Finish quiz':'Next question'}
 function advance(){if(!answered)return;if(index+1<pool.length){index++;show();return}finished=true;qbox.replaceChildren();let h=document.createElement('h2');h.textContent='Quiz complete';let p=document.createElement('p');p.textContent=correct+' of '+pool.length+' correct — '+Math.round(100*correct/pool.length)+'%. Review the related learning track and try again.';qbox.append(h,p);feedback.hidden=true;submit.hidden=true;next.hidden=true;progressEl.textContent='Completed';history[topic.value]={correct,total:pool.length};save(qaKey,history);lastScore()}
 topic.addEventListener('change',start);submit.addEventListener('click',check);next.addEventListener('click',advance);restart.addEventListener('click',start);start()
}
})();
;(()=>{
 const dash=document.getElementById('platform-dashboard'),data=document.getElementById('platform-dash-data');if(!dash||!data)return;
 const records=JSON.parse(data.textContent),route=dash.querySelector('[data-route]'),month=dash.querySelector('[data-month]'),fmt=new Intl.NumberFormat('en-IN'),dec=new Intl.NumberFormat('en-IN',{maximumFractionDigits:1,minimumFractionDigits:1});let filtered=[];
 const sum=(rows,k)=>rows.reduce((n,r)=>n+Number(r[k]||0),0);
 const group=(rows,key)=>{let map=new Map();for(const r of rows){let k=key(r);if(!map.has(k))map.set(k,[]);map.get(k).push(r)}return [...map].map(([label,rr])=>({label,trip:rr.length,booked:sum(rr,'booked_seats'),capacity:sum(rr,'capacity'),revenue:sum(rr,'revenue'),idle:sum(rr,'idle_minutes')}))};
 const rate=x=>x.capacity?100*x.booked/x.capacity:0;
 function bars(target,groups,value,label,max){target.replaceChildren();if(!groups.length){target.textContent='No trips match these filters.';return}for(const g of groups){const row=document.createElement('div');row.className='lr-bar-row';const name=document.createElement('b');name.textContent=g.label;const track=document.createElement('div');track.className='lr-track';const fill=document.createElement('div');fill.className='lr-fill';fill.style.width=(max?Math.min(100,value(g)/max*100):0)+'%';track.append(fill);const val=document.createElement('b');val.textContent=label(g);row.append(name,track,val);target.append(row)}}
 function render(){filtered=records.filter(r=>(route.value==='all'||r.route===route.value)&&(month.value==='all'||r.trip_date.startsWith(month.value)));
 const capacity=sum(filtered,'capacity'),booked=sum(filtered,'booked_seats'),revenue=sum(filtered,'revenue'),idle=sum(filtered,'idle_minutes');
 const vals={trips:fmt.format(filtered.length),booked:fmt.format(booked),capacity:fmt.format(capacity),occupancy:capacity?dec.format(100*booked/capacity)+'%':'—',revenue:'₹'+fmt.format(revenue),idle:dec.format(idle/60)};
 for(const [k,v] of Object.entries(vals))dash.querySelector('[data-dash="'+k+'"]').textContent=v;
 dash.querySelector('[data-dash-summary]').textContent=filtered.length+' of '+records.length+' sample trips shown.';
 const rg=group(filtered,r=>r.route).sort((a,b)=>rate(b)-rate(a)),mg=group(filtered,r=>r.trip_date.slice(0,7)).sort((a,b)=>a.label.localeCompare(b.label));
 bars(dash.querySelector('[data-route-bars]'),rg,rate,g=>dec.format(rate(g))+'%',100);
 bars(dash.querySelector('[data-month-bars]'),mg,g=>g.revenue,g=>'₹'+fmt.format(g.revenue),Math.max(1,...mg.map(g=>g.revenue)));
 const table=dash.querySelector('[data-route-table]');table.replaceChildren();
 for(const g of rg){const tr=document.createElement('tr');for(const v of [g.label,fmt.format(g.trip),fmt.format(g.booked),fmt.format(g.capacity),dec.format(rate(g))+'%','₹'+fmt.format(g.revenue)]){const td=document.createElement('td');td.textContent=v;tr.append(td)}table.append(tr)}
 dash.querySelector('[data-dash-insight]').textContent=rg.length?'Sample insight: '+rg[0].label+' has the highest selected occupancy ('+dec.format(rate(rg[0]))+'%). This is illustrative synthetic data, not company performance.':'No sample records match the current route and month selection.';
 dash.querySelector('[data-dash-download]').disabled=!filtered.length;
 }
 route.addEventListener('change',render);month.addEventListener('change',render);dash.querySelector('[data-dash-reset]').addEventListener('click',()=>{route.value='all';month.value='all';render()});
 dash.querySelector('[data-dash-download]').addEventListener('click',()=>{if(!filtered.length)return;const keys=Object.keys(records[0]),escape=v=>'"'+String(v??'').replace(/"/g,'""')+'"',csv=keys.join(',')+'\n'+filtered.map(r=>keys.map(k=>escape(r[k])).join(',')).join('\n');let url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));let a=document.createElement('a');a.href=url;a.download='motilal-sample-trips-filtered.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 render()
})();
