(()=>{
'use strict';const {D,$,el,table,download,initTasks}=AH;
let worker=null,loaded=false,busy=false,pending=null,timer=null,seq=0;
function setButtons(){ $('py-run').disabled=busy;$('py-check').disabled=busy;$('py-stop').disabled=!worker; }
const tasks=initTasks('python',D.python,{busy:()=>busy,select:q=>{$('py-code').value='# '+q.question+'\n# Assign your answer to result\n';$('py-code').focus();},load:q=>{$('py-code').value=q.solution;$('py-code').focus();}});
function stop(msg='Runtime stopped. Click Run to restart.'){clearTimeout(timer);if(worker)worker.terminate();worker=null;loaded=false;busy=false;pending=null;$('py-engine').textContent='Runtime not loaded';$('py-output').textContent=msg;setButtons();}
function start(job){
 busy=true;pending=job;setButtons();$('py-engine').textContent='Loading real Python…';$('py-output').textContent='Loading local runtime. First startup may take a few seconds.';
 try{
 worker=new Worker('/assets/analytics-python-worker.js');const active=worker;
 worker.onmessage=e=>{
  if(active!==worker)return;const m=e.data;
  if(m.type==='fatal'){stop('Runtime load failed: '+m.error);return;}
  if(m.type==='ready'){clearTimeout(timer);loaded=true;$('py-engine').textContent='Python ready · browser worker';if(pending)send(pending);return;}
  if(!pending||m.id!==pending.id)return;
  clearTimeout(timer);const j=pending;pending=null;busy=false;setButtons();
  if(m.type==='error'){$('py-output').textContent=m.error;if(j.challenge)tasks.feedback('Python raised an error. Review the console.',false);return;}
  $('py-output').textContent=(m.stdout||'')+(m.stderr?'\n'+m.stderr:'')+(m.hasResult?'\nresult = '+JSON.stringify(m.value,null,2):'')||'Execution completed (no printed output).';
  if(m.validation){tasks.feedback(m.validation.ok?'Correct! The result matches the reference Python calculation.':m.validation.message,false===m.validation.ok?false:true);if(m.validation.ok)tasks.mark(j.challenge.id);}
 };
 worker.onerror=e=>stop('Python worker error: '+e.message);
 timer=setTimeout(()=>stop('Runtime startup timed out. Retry on a stable connection.'),45000);
 }catch(e){stop(e.message);}
}
function send(job){busy=true;pending=job;setButtons();$('py-output').textContent='Executing Python…';worker.postMessage({id:job.id,code:job.code,reference:job.challenge?.solution});timer=setTimeout(()=>stop('Execution exceeded 10 seconds. Worker terminated. Simplify the code and rerun.'),10000);}
function run(check){if(busy)return;const q=check?tasks.current():null;if(check&&!q){tasks.feedback('Choose a challenge first.',false);return;}const code=$('py-code').value.trim();if(!code){$('py-output').textContent='Enter some Python code.';return;}const job={id:++seq,code,challenge:q};if(loaded&&worker)send(job);else start(job);}
$('py-run').onclick=()=>run(false);$('py-check').onclick=()=>run(true);$('py-stop').onclick=()=>stop();$('py-download').onclick=()=>download($('py-code').value,'analytics-practice.py');$('py-clear').onclick=()=>{$('py-output').textContent='Console cleared.';};
$('py-code').addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run(false);}else if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();const t=$('py-code');t.setRangeText('    ',t.selectionStart,t.selectionEnd,'end');}});
table($('py-data'),D.rows,D.headers);setButtons();
})();
