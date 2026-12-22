(()=>{
'use strict';
const D=globalThis.ANALYTICS_DATA,$=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;};
const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const put=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v));}catch{}};
function eq(a,b){if(typeof a==='number'&&typeof b==='number')return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-7*Math.max(1,Math.abs(a),Math.abs(b));if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>eq(v,b[i]));if(a&&b&&typeof a==='object'&&typeof b==='object')return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&eq(a[k],b[k]));return a===b;}
function table(root,rows,headers){
 root.replaceChildren();if(!rows.length){root.append(el('p','No records to display.','muted'));return;}
 const h=headers||Object.keys(rows[0]),t=el('table'),head=el('thead'),hr=el('tr');h.forEach(k=>{const th=el('th',k);th.scope='col';hr.append(th);});head.append(hr);t.append(head);const b=el('tbody');
 for(const row of rows){const tr=el('tr');h.forEach((key,i)=>{let val=Array.isArray(row)?row[i]:row[key];tr.append(el('td',val===null||val===undefined?'—':String(val)));});b.append(tr);}t.append(b);root.append(t);
}
function csv(rows,headers){if(!rows.length)return '';const cols=headers||Object.keys(rows[0]),safe=v=>{if(v===null||v===undefined)return '';let s=String(v);if(typeof v==='string'&&/^[\s]*[=+\-@]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};return [cols,...rows.map(r=>cols.map((c,i)=>Array.isArray(r)?r[i]:r[c]))].map(r=>r.map(safe).join(',')).join('\r\n');}
function download(data,name,type='text/plain;charset=utf-8'){const url=URL.createObjectURL(new Blob([data],{type})),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}
function bars(root,points){root.replaceChildren();if(!points.length){root.append(el('p','No result yet.','muted'));return;}const max=Math.max(1,...points.map(p=>Math.abs(Number(p.value)||0)));for(const p of points){const r=el('div',undefined,'bar-row');r.append(el('span',String(p.label),'bar-label'));const track=el('div',undefined,'bar-track'),b=el('span',undefined,'bar-fill');b.style.width=100*Math.abs(Number(p.value)||0)/max+'%';if(p.value<0)b.classList.add('negative');track.append(b);r.append(track,el('strong',p.value===null?'—':Number(p.value).toLocaleString(undefined,{maximumFractionDigits:2})));root.append(r);}}
function initTasks(key,q,{select=()=>{},load=()=>{},busy=()=>false}={}){
 const storage='mj-analytics-'+key+'-done',old=get(storage,[]);let done=Array.isArray(old)?old:[],current=null;
 const progress=()=>{$('task-count').textContent=q.filter(x=>done.includes(x.id)).length+' / '+q.length+' solved';$('task-meter').style.width=q.filter(x=>done.includes(x.id)).length/q.length*100+'%';};
 const feedback=(text,ok)=>{const f=$('task-feedback');f.hidden=false;f.textContent=text;f.className='feedback '+(ok?'good':'bad');};
 function render(){const node=$('task-list'),lv=$('task-level').value,s=$('task-search').value.toLowerCase().trim();node.replaceChildren();const filtered=q.filter(x=>(!lv||x.level===lv)&&(!s||(x.title+' '+x.question).toLowerCase().includes(s)));if(!filtered.length)node.append(el('p','No matching exercises.','muted'));for(const x of filtered){const b=el('button',undefined,'challenge-item'+(current?.id===x.id?' active':''));b.type='button';b.setAttribute('aria-pressed',String(current?.id===x.id));const info=el('span');info.append(el('strong',x.title),el('small',x.level));b.append(el('span',done.includes(x.id)?'✓':String(x.id).padStart(2,'0'),done.includes(x.id)?'done':''),info);b.onclick=()=>choose(x.id-1,innerWidth<761);node.append(b);}progress();}
 function choose(i,scroll=false){if(busy())return;const x=q[i];if(!x)return;current=x;$('task-tag').textContent='CHALLENGE '+x.id+' · '+x.level.toUpperCase();$('task-title').textContent=x.title;$('task-question').textContent=x.question;$('task-actions').hidden=false;$('task-next').disabled=i===q.length-1;$('task-hint-text').hidden=true;$('task-hint').textContent='Show hint';$('task-feedback').hidden=true;select(x);render();if(scroll)$('workspace').scrollIntoView({block:'start'});}
 $('task-free').onclick=()=>{if(busy())return;current=null;$('task-tag').textContent='FREE PRACTICE';$('task-title').textContent='Explore freely';$('task-question').textContent='Choose a challenge when you are ready to check your answer.';$('task-actions').hidden=true;$('task-hint-text').hidden=true;$('task-feedback').hidden=true;render();};
 $('task-next').onclick=()=>current&&choose(current.id);$('task-hint').onclick=()=>{if(!current)return;const h=$('task-hint-text');h.hidden=!h.hidden;h.textContent=current.hint;$('task-hint').textContent=h.hidden?'Show hint':'Hide hint';};$('task-solution').onclick=()=>{if(current&&!busy()){load(current);$('task-hint-text').hidden=false;$('task-hint-text').textContent='Reference solution loaded. '+current.hint;}};
 $('task-search').oninput=render;$('task-level').onchange=render;for(const b of document.querySelectorAll('.task-open'))b.onclick=()=>choose(+b.dataset.task,true);
 render();
 return {current:()=>current,feedback,mark:(id)=>{if(!done.includes(id)){done.push(id);put(storage,done);render();}},choose};
}
globalThis.AH={D,$,el,get,put,eq,table,csv,download,bars,initTasks};
})();
