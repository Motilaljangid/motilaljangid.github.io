(()=>{
'use strict';
const {D,$,eq,table,bars,csv,download,initTasks}=AH;
const fieldMap=Object.fromEntries(D.headers.map(k=>[k.toLowerCase(),k]));
const aggs=new Set(['sum','avg','min','max','count']),selFields=new Set(['Region','Category','Status']);
function parse(source){
 const src=source.trim().replace(/^=/,'');if(src.length>2500)throw Error('Expression too long');
 const toks=[];const re=/\s*(\d+(?:\.\d+)?|'(?:''|[^'])*'|[A-Za-z_][A-Za-z_0-9]*|[+*/(),{}<>=\-])/gy;let pos=0;
 while(pos<src.length){re.lastIndex=pos;const m=re.exec(src);if(!m)throw Error('Unsupported syntax near '+src.slice(pos,pos+25));toks.push(m[1]);pos=re.lastIndex;}
 let i=0;const peek=()=>toks[i],take=()=>toks[i++],expect=t=>{if(take()!==t)throw Error('Expected '+t);};
 function field(t){const f=fieldMap[(t||'').toLowerCase()];if(!f)throw Error('Unknown field '+t);return f;}
 function set(){const x={};expect('{');expect('<');while(true){const key=field(take());if(!selFields.has(key))throw Error('Set modifiers support Region, Category and Status');expect('=');expect('{');const values=[];while(true){const v=take();if(!v?.startsWith("'"))throw Error('Use quoted literal values in the set modifier');values.push(v.slice(1,-1).replace(/''/g,"'"));if(peek()!==',')break;take();}expect('}');x[key]=values;if(peek()!==',')break;take();}expect('>');expect('}');return x;}
 function atom(inRow){let t=take();if(t===undefined)throw Error('Incomplete expression');if(t==='('){const a=expr(inRow);expect(')');return a;}if(t==='-')return {op:'neg',a:atom(inRow)};if(/^\d/.test(t))return {op:'num',v:Number(t)};if(/^[A-Za-z_]/.test(t)){if(peek()==='('){if(inRow)throw Error('Nested aggregations/functions are not supported');const fn=t.toLowerCase();if(!aggs.has(fn))throw Error('Unsupported function '+t);take();const mods=peek()==='{'?set():{};const distinct=peek()?.toLowerCase()==='distinct';if(distinct)take();const a=expr(true);expect(')');return {op:'agg',fn,mods,distinct,a};}if(!inRow)throw Error('Use a field inside an aggregation');return {op:'field',k:field(t)};}throw Error('Unexpected token '+t);}
 function term(inRow){let a=atom(inRow);while(['*','/'].includes(peek())){const op=take();a={op,a,b:atom(inRow)};}return a;}
 function expr(inRow){let a=term(inRow);while(['+','-'].includes(peek())){const op=take();a={op,a,b:term(inRow)};}return a;}
 const tree=expr(false);if(i!==toks.length)throw Error('Unexpected token '+peek());return tree;
}
function filterRows(selections,mods={},dimension=null){
 const filters={};for(const [k,v] of Object.entries(selections))if(v)filters[k]=[v];for(const [k,v] of Object.entries(mods))filters[k]=v;
 return D.rows.filter(r=>Object.entries(filters).every(([k,v])=>v.includes(String(r[k])))&&(!dimension||r[dimension.key]===dimension.value));
}
function evaluate(ast,sel,dim=null,row=null){
 const ev=x=>evaluate(x,sel,dim,row);
 if(ast.op==='num')return ast.v;
 if(ast.op==='field')return row?.[ast.k]??null;
 if(ast.op==='neg'){const a=ev(ast.a);return typeof a==='number'?-a:null;}
 if(ast.op==='agg'){
  let values=filterRows(sel,ast.mods,dim).map(r=>evaluate(ast.a,sel,dim,r)).filter(v=>v!==null&&v!==undefined);
  if(ast.distinct)values=[...new Set(values)];if(ast.fn==='count')return values.length;
  values=values.filter(v=>typeof v==='number'&&Number.isFinite(v));if(ast.fn==='sum')return values.reduce((a,b)=>a+b,0);
  if(!values.length)return null;if(ast.fn==='avg')return values.reduce((a,b)=>a+b,0)/values.length;if(ast.fn==='min')return Math.min(...values);if(ast.fn==='max')return Math.max(...values);
 }
 const a=ev(ast.a),b=ev(ast.b);if(typeof a!=='number'||typeof b!=='number')return null;
 if(ast.op==='+')return a+b;if(ast.op==='-')return a-b;if(ast.op==='*')return a*b;if(ast.op==='/')return b===0?null:a/b;throw Error('Unsupported operation');
}
const sel=()=>({Region:$('qlik-region').value,Category:$('qlik-category').value,Status:$('qlik-status').value});
let latest=[];
const tasks=initTasks('qlik',D.qlik,{select:q=>{$('qlik-expression').value='';$('qlik-expression').focus();},load:q=>{$('qlik-expression').value=q.solution;run();}});
function run(){const err=$('qlik-error');err.hidden=true;try{
 const tree=parse($('qlik-expression').value),s=sel(),v=evaluate(tree,s),dim=$('qlik-dimension').value;
 $('qlik-result').textContent=v===null?'— (null)':Number(v).toLocaleString(undefined,{maximumFractionDigits:4});
 $('qlik-selection-count').textContent=filterRows(s).length+' selected rows before set modifiers';
 latest=[...new Set(D.rows.map(r=>r[dim]))].map(value=>({[dim]:value,Result:evaluate(tree,s,{key:dim,value})}));bars($('qlik-chart'),latest.map(x=>({label:x[dim],value:x.Result})));table($('qlik-data'),filterRows(s),D.headers);
 }catch(e){err.hidden=false;err.className='feedback bad';err.textContent=e.message;$('qlik-result').textContent='—';latest=[];bars($('qlik-chart'),[]);table($('qlik-data'),filterRows(sel()),D.headers);}}
$('qlik-run').onclick=run;$('qlik-check').onclick=()=>{const q=tasks.current();if(!q){tasks.feedback('Choose a challenge first.',false);return;}try{
 const a=parse($('qlik-expression').value),b=parse(q.solution);
 const contexts=[{}, {Region:'North'}, {Category:'Office'}, {Status:'Returned'},{Region:'South',Category:'Home'}];
 const ok=contexts.every(s=>eq(evaluate(a,s),evaluate(b,s)));
 tasks.feedback(ok?'Correct! Values match the reference across five different selection contexts.':'Result differs under at least one selection context. Check aggregation, DISTINCT and set modifiers.',ok);if(ok)tasks.mark(q.id);run();
 }catch(e){tasks.feedback(e.message,false);}};
['qlik-region','qlik-category','qlik-status','qlik-dimension'].forEach(id=>$(id).onchange=run);
$('qlik-reset').onclick=()=>{['qlik-region','qlik-category','qlik-status'].forEach(id=>$(id).value='');run();};
$('qlik-export').onclick=()=>{if(latest.length)download(csv(latest),'qlik-style-chart.csv','text/csv;charset=utf-8');};
run();
})();
