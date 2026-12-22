(()=>{
'use strict';const {D,$,el,get,put,eq,table,bars,csv,download}=AH;
const copy=v=>JSON.parse(JSON.stringify(v));
function source(batch){
 const base=D.rows.map((r,i)=>({...r,EventTime:'2026-04-10T08:'+String(i).padStart(2,'0')+':00Z',Batch:1}));
 if(batch===1)return [...base,{...base[1],EventTime:'2026-04-10T09:00:00Z'},{...base[0],OrderID:'BAD-QTY',Quantity:-1,EventTime:'2026-04-10T09:01:00Z'},{...base[2],OrderID:'UNKNOWN-REGION',Region:'',EventTime:'2026-04-10T09:02:00Z'},{...base[3],OrderID:'',EventTime:'2026-04-10T09:03:00Z'}];
 return [{...base[1],Quantity:base[1].Quantity+2,EventTime:'2026-04-11T08:00:00Z',Batch:2},{...base[5],OrderID:'O2001',Quantity:4,Status:'Completed',EventTime:'2026-04-11T08:01:00Z',Batch:2},{...base[6],OrderID:'O2002',Date:'invalid-date',EventTime:'2026-04-11T08:02:00Z',Batch:2},{...base[7],OrderID:'O2003',Quantity:3,Region:'',EventTime:'2026-04-11T08:03:00Z',Batch:2}];
}
function validDate(s){if(!/^\d{4}-\d\d-\d\d$/.test(s)||isNaN(Date.parse(s)))return false;return new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;}
function silver(raw,policy,missing){
 const groups=new Map,rejects=[];let dup=0;
 for(const original of raw){
  const r={...original};let reason='';
  if(!r.OrderID)reason='Missing order key';else if(!validDate(r.Date))reason='Invalid date';else if(!Number.isInteger(r.Quantity)||r.Quantity<=0)reason='Invalid quantity';else if(!Number.isFinite(r.UnitPrice)||r.UnitPrice<0)reason='Invalid price';else if(!r.Region&&missing==='quarantine')reason='Missing region';
  if(reason){rejects.push({...original,Reason:reason});continue;}
  if(!r.Region)r.Region='Unknown';
  // Unit cost is derived from original data's fixed 67% cost convention; recompute on updated quantities.
  r.Sales=Math.round(r.Quantity*r.UnitPrice*100)/100;r.Cost=Math.round(r.Quantity*r.UnitPrice*.67*100)/100;r.Profit=Math.round((r.Sales-r.Cost)*100)/100;
  if(!groups.has(r.OrderID))groups.set(r.OrderID,[]);groups.get(r.OrderID).push(r);
 }
 const clean=[];
 for(const [key,rs] of groups){rs.sort((a,b)=>a.EventTime.localeCompare(b.EventTime));if(rs.length>1&&policy==='quarantine'){rs.forEach(r=>rejects.push({...r,Reason:'Duplicate business key'}));continue;}dup+=rs.length-1;clean.push(policy==='first'?rs[0]:rs.at(-1));}
 clean.sort((a,b)=>a.OrderID.localeCompare(b.OrderID));return {clean,rejects,dup};
}
function gold(clean,dim,completed){const g=new Map;for(const r of clean){if(completed&&r.Status!=='Completed')continue;const k=r[dim];if(!g.has(k))g.set(k,{[dim]:k,Orders:0,Sales:0,Profit:0,Quantity:0});const a=g.get(k);a.Orders++;a.Sales+=r.Sales;a.Profit+=r.Profit;a.Quantity+=r.Quantity;}
 return [...g.values()].sort((a,b)=>String(a[dim]).localeCompare(String(b[dim]))).map(a=>({...a,Sales:Math.round(a.Sales*100)/100,Profit:Math.round(a.Profit*100)/100}));}
let batches=[],raw=[],clean=[],rejects=[],curated=[],dup=0,log=[],silverReady=false,goldReady=false,lastConfig=null,ingestRepeats=0;
const scenarios=[
 {title:'Replay-safe Bronze',desc:'Ingest batch 1 twice. The second attempt must not create another copy. Run Silver and Gold with default rules.',batches:[1],dedup:'latest',missing:'quarantine',dimension:'Region',completed:true,repeat:true},
 {title:'Reject incomplete data',desc:'Ingest batch 1. Quarantine invalid rows and missing regions; keep latest valid records and group completed sales by Region.',batches:[1],dedup:'latest',missing:'quarantine',dimension:'Region',completed:true},
 {title:'Preserve unknown region',desc:'Ingest batch 1. Map missing regions to Unknown, retain latest valid records, aggregate completed rows by Region.',batches:[1],dedup:'latest',missing:'unknown',dimension:'Region',completed:true},
 {title:'Incremental latest update',desc:'Ingest both batches. Keep latest valid records; map missing regions to Unknown, group completed sales by Region.',batches:[1,2],dedup:'latest',missing:'unknown',dimension:'Region',completed:true},
 {title:'Compare first-record policy',desc:'Ingest both batches. Keep first valid records and quarantine missing regions; group completed sales by Region.',batches:[1,2],dedup:'first',missing:'quarantine',dimension:'Region',completed:true},
 {title:'Duplicate quarantine scorecard',desc:'Ingest both batches. Quarantine all duplicate business keys and missing regions, aggregate every status by Category.',batches:[1,2],dedup:'quarantine',missing:'quarantine',dimension:'Category',completed:false}
];
const key='mj-analytics-fabric-done';let completed=get(key,[]);if(!Array.isArray(completed))completed=[];
function add(t){log.unshift(new Date().toLocaleTimeString()+' · '+t);log=log.slice(0,25);}
function invalidate(){clean=[];rejects=[];curated=[];dup=0;silverReady=false;goldReady=false;lastConfig=null;}
function ingest(n){if(batches.includes(n)){ingestRepeats++;add('Batch '+n+' already ingested — replay skipped.');render();return;}const r=source(n);raw.push(...r);batches.push(n);batches.sort();invalidate();add('Bronze: batch '+n+' ingested ('+r.length+' raw rows).');render();}
function config(){return {dedup:$('fabric-dedup').value,missing:$('fabric-missing').value,dimension:$('fabric-group').value,completed:$('fabric-completed').checked};}
function runSilver(){if(!raw.length){add('Ingest a batch first.');render();return;}const c=config(),x=silver(raw,c.dedup,c.missing);clean=x.clean;rejects=x.rejects;dup=x.dup;curated=[];silverReady=true;goldReady=false;lastConfig=c;add('Silver: '+clean.length+' valid; '+rejects.length+' quarantined; '+dup+' extra duplicates excluded.');render();}
function runGold(){if(!silverReady){add('Run Silver validation first.');render();return;}const c=config();if(c.dedup!==lastConfig.dedup||c.missing!==lastConfig.missing){add('Quality rules changed. Rerun Silver before Gold.');render();return;}curated=gold(clean,c.dimension,c.completed);lastConfig=c;goldReady=true;add('Gold: '+curated.length+' grouped rows.');render();}
const selectedRows=()=>({bronze:raw,silver:clean,gold:curated,rejects})[$('fabric-view').value];
function render(){for(const [id,val] of [['bronze-count',raw.length],['silver-count',clean.length],['gold-count',curated.length],['fabric-rejects',rejects.length],['fabric-duplicates',dup]])$(id).textContent=val;
 $('fabric-revenue').textContent=curated.reduce((s,r)=>s+r.Sales,0).toLocaleString(undefined,{maximumFractionDigits:2});
 $('fabric-batches').textContent=batches.length?'Ingested: '+batches.join(', '):'No ingested batches';
 $('fabric-log').textContent=log.join('\n')||'Awaiting first ingestion.';
 if(silverReady)$('fabric-log').textContent+='\nReconciliation: '+raw.length+' raw = '+clean.length+' silver + '+rejects.length+' quarantined + '+dup+' excluded duplicates.';
 ['bronze','silver','gold'].forEach((k,i)=>$('stage-'+k).classList.toggle('active',[raw.length>0,silverReady,goldReady][i]));table($('fabric-table'),selectedRows());
 const dimension=lastConfig?.dimension||$('fabric-group').value;bars($('fabric-chart'),curated.map(r=>({label:r[dimension],value:r.Sales})));
 $('fabric-export').disabled=!selectedRows().length;$('fabric-progress').textContent=completed.length+' / 6 solved';
}
function reset(){batches=[];raw=[];log=[];ingestRepeats=0;invalidate();$('fabric-batch').value='1';$('fabric-dedup').value='latest';$('fabric-missing').value='quarantine';$('fabric-group').value='Region';$('fabric-completed').checked=true;$('fabric-view').value='bronze';render();}
$('fabric-reset').onclick=reset;$('fabric-ingest').onclick=()=>{ingest(+$('fabric-batch').value);$('fabric-view').value='bronze';render();};$('fabric-silver').onclick=()=>{runSilver();$('fabric-view').value='silver';render();};$('fabric-gold').onclick=()=>{runGold();$('fabric-view').value='gold';render();};$('fabric-all').onclick=()=>{ingest(+$('fabric-batch').value);runSilver();runGold();$('fabric-view').value='gold';render();};
$('fabric-view').onchange=render;$('fabric-export').onclick=()=>{const r=selectedRows();if(r.length)download(csv(r),'pipeline-'+$('fabric-view').value+'.csv','text/csv;charset=utf-8');};
for(const id of ['fabric-dedup','fabric-missing'])$(id).onchange=()=>{if(silverReady){invalidate();add('Validation rules changed. Rerun Silver and Gold.');render();}};
for(const id of ['fabric-group','fabric-completed'])$(id).onchange=()=>{if(goldReady){curated=[];goldReady=false;add('Gold configuration changed. Rerun Gold.');render();}};
function scenarioUI(){const n=$('fabric-scenarios');n.replaceChildren();scenarios.forEach((s,i)=>{const card=el('article',undefined,'panel scenario-card'+(completed.includes(i)?' complete':''));card.append(el('span','SCENARIO '+(i+1)+(completed.includes(i)?' · SOLVED':''),'eyebrow'),el('h3',s.title),el('p',s.desc));const check=el('button','Check pipeline state','btn secondary small');check.type='button';const fb=el('p',undefined,'feedback');fb.hidden=true;check.onclick=()=>{const expectedRaw=s.batches.flatMap(source),expectedSilver=silver(expectedRaw,s.dedup,s.missing),expectedGold=gold(expectedSilver.clean,s.dimension,s.completed);
 const ok=goldReady&&eq(batches,s.batches)&&eq(lastConfig,{dedup:s.dedup,missing:s.missing,dimension:s.dimension,completed:s.completed})&&eq(clean,expectedSilver.clean)&&eq(curated,expectedGold)&&(!s.repeat||ingestRepeats>0);
 fb.hidden=false;fb.className='feedback '+(ok?'good':'bad');fb.textContent=ok?'Correct! Your pipeline state matches this scenario.':'Not yet. Check the required batches, settings and rerun both processing stages.';if(ok){if(!completed.includes(i)){completed.push(i);put(key,completed);card.classList.add('complete');render();}}};card.append(check,fb);n.append(card);});}
 reset();scenarioUI();
})();
