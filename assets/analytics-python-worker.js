importScripts('/assets/py-runtime/pyodide.js','/assets/analytics-data.js');
let runtime;
const ready=(async()=>{runtime=await loadPyodide({indexURL:'/assets/py-runtime/'});return true;})();
ready.then(()=>postMessage({type:'ready'})).catch(e=>postMessage({type:'fatal',error:String(e)}));
function toCSV(rows){const keys=Object.keys(rows[0]);const esc=v=>'"'+String(v??'').replace(/"/g,'""')+'"';return [keys.map(esc).join(','),...rows.map(r=>keys.map(k=>esc(r[k])).join(','))].join('\n');}
const dataset=JSON.stringify(ANALYTICS_DATA.rows), content=toCSV(ANALYTICS_DATA.rows);
function normalize(v){if(v===undefined)return null;return v;}
async function execute(code){
 if(typeof code!=='string'||code.length>40000)throw Error('Code is too long (40,000 character limit).');
 runtime.FS.writeFile('/home/pyodide/sales.csv',content);runtime.FS.chdir('/home/pyodide');
 let stdout='',stderr='';
 runtime.setStdout({batched:s=>{if(stdout.length<16000)stdout+=(s+'\n').slice(0,16000-stdout.length);}});runtime.setStderr({batched:s=>{if(stderr.length<4000)stderr+=(s+'\n').slice(0,4000-stderr.length);}});
 const env=runtime.toPy({__name__:'__main__'});env.set('_dataset_json',dataset);
 try{
  runtime.runPython('import json as _json\nrows = _json.loads(_dataset_json)',{globals:env});
  const v=await runtime.runPythonAsync(code,{globals:env});if(v&&typeof v.destroy==='function')v.destroy();
  let value=null,hasResult=env.has('result');
  if(hasResult){let js=runtime.runPython('_json.dumps(result, ensure_ascii=False, allow_nan=False, sort_keys=True)',{globals:env});if(js.length>20000)throw Error('result is too large to display (20,000 character limit).');value=JSON.parse(js);}
  return {stdout,stderr,value:normalize(value),hasResult};
 } finally{env.destroy();}
}
function same(a,b){
 if(typeof a==='number'&&typeof b==='number')return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-7*Math.max(1,Math.abs(a),Math.abs(b));
 if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((x,i)=>same(x,b[i]));
 if(a&&b&&typeof a==='object'&&typeof b==='object')return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
 return a===b;
}
onmessage=async e=>{
 const {id,code,reference}=e.data;
 try{await ready;const actual=await execute(code);let validation=null;
  if(reference){const answer=await execute(reference);validation={ok:actual.hasResult&&same(actual.value,answer.value),message:actual.hasResult?'Compare the value assigned to result with the reference.':'Assign an answer to the variable result.'};}
  postMessage({type:'result',id,...actual,validation});
 }catch(e){postMessage({type:'error',id,error:String(e).slice(0,12000)});}
};
