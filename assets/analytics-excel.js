(()=>{
'use strict';const {D,$,el,get,put,eq,csv,download,initTasks}=AH;
const R=23,C=11,initial=[D.headers.concat('Practice'),...D.rows.map(r=>D.headers.map(k=>r[k]).concat(''))];while(initial.length<R)initial.push(Array(C).fill(''));
const clone=v=>JSON.parse(JSON.stringify(v));const key='mj-analytics-excel-sheet';let sheet=get(key,clone(initial));if(!Array.isArray(sheet)||sheet.length!==R||sheet.some(r=>!Array.isArray(r)||r.length!==C))sheet=clone(initial);
let selected=[1,10],engine=typeof FormulaParser==='function',computed=[];
const ALLOWED=new Set('SUM AVERAGE MIN MAX COUNTA COUNT COUNTIF SUMIF IF IFERROR ROUND VLOOKUP SUMPRODUCT CONCATENATE LEFT RIGHT ABS AND OR NOT LEN LOWER UPPER TRIM INDEX'.split(' '));
function validateFormula(s){if(s.length>4000)throw Error('Formula too long.');const masked=s.replace(/"(?:[^"]|"")*"/g,'""');if(/[\[\]!{}]/.test(masked))throw Error('Only this sheet and scalar results are supported.');for(const m of masked.matchAll(/([A-Z][A-Z0-9_.]*)\s*\(/gi))if(!ALLOWED.has(m[1].toUpperCase()))throw Error('Unsupported function: '+m[1]);}
function calculator(matrix){
 const memo=new Map,active=new Set;
 const out=(r,c)=>{if(r<1||c<1||r>R||c>C)return null;let id=r+':'+c;if(memo.has(id))return memo.get(id);if(active.has(id))throw Error('Circular reference');let v=matrix[r-1][c-1];if(typeof v!=='string'||!v.startsWith('='))return v===''?null:v;
 active.add(id);try{const ans=formula(v,r,c);memo.set(id,ans);return ans;}finally{active.delete(id);}};
 function formula(s,r,c){validateFormula(s);const extreme=(name)=>(...args)=>{const values=[];FormulaParser.FormulaHelpers.flattenParams(args,FormulaParser.Types.NUMBER,true,v=>{if(typeof v==='number')values.push(v);});return values.length?Math[name](...values):0;};const p=new FormulaParser({functions:{MAX:extreme('max'),MIN:extreme('min'),COUNTA:(...args)=>{let n=0;FormulaParser.FormulaHelpers.flattenParams(args,null,true,v=>{if(v!==null&&v!==undefined&&v!=='')n++;});return n;}},onCell:ref=>out(ref.row,ref.col),onRange:ref=>{if(ref.to.row>R||ref.to.col>C||ref.from.row<1||ref.from.col<1)throw Error('Range outside the practice worksheet');const a=[];for(let row=ref.from.row;row<=ref.to.row;row++){let cols=[];for(let col=ref.from.col;col<=ref.to.col;col++)cols.push(out(row,col));a.push(cols);}return a;}});const v=p.parse(s.slice(1),{row:r,col:c,sheet:'Retail'});if(v&&typeof v==='object'){if(Array.isArray(v))throw Error('Array results are not supported in this worksheet.');if(v._error)throw Error(String(v._error));if(v.error)throw Error(String(v.error));throw Error(String(v));}return v;}
 return {out,formula};
}
const cell=r=>String.fromCharCode(65+r);
function format(v){if(v===null||v===undefined)return '';if(typeof v==='number')return Number.isSafeInteger(v)?String(v):Number(v.toFixed(6)).toString();return String(v);}
function calculateAll(){const calc=calculator(sheet);computed=sheet.map((row,i)=>row.map((_,j)=>{try{return calc.out(i+1,j+1);}catch(e){return '#ERROR '+e.message;}}));}
function render(){
 calculateAll();const root=$('excel-grid'),t=el('table',undefined,'sheet-table'),head=el('thead'),h=el('tr');h.append(el('th',''));for(let j=0;j<C;j++)h.append(el('th',cell(j)));head.append(h);t.append(head);const b=el('tbody');
 for(let i=0;i<R;i++){const tr=el('tr');tr.append(el('td',String(i+1)));for(let j=0;j<C;j++){const td=el('td'),v=computed[i][j],isFormula=typeof sheet[i][j]==='string'&&sheet[i][j].startsWith('='),a=el('button',format(v),'sheet-cell'+(i===0?' heading':'')+(i===selected[0]&&j===selected[1]?' selected':'')+(isFormula?' formula':'')+(typeof v==='string'&&v.startsWith('#ERROR')?' error':''));a.type='button';a.dataset.r=i;a.dataset.c=j;a.title=cell(j)+(i+1)+': '+format(v);a.setAttribute('aria-label',a.title);a.onclick=()=>choose(i,j);td.append(a);tr.append(td);}b.append(tr);}t.append(b);
 const sl=root.scrollLeft,st=root.scrollTop;root.replaceChildren(t);root.scrollLeft=sl;root.scrollTop=st;sync();
}
function sync(){const [r,c]=selected;$('cell-address').textContent=cell(c)+(r+1);$('formula-input').value=sheet[r][c]??'';$('excel-feedback').textContent='Selected '+cell(c)+(r+1)+' · '+(format(computed[r]?.[c])||'Empty cell');}
function choose(r,c){selected=[r,c];document.querySelectorAll('.sheet-cell.selected').forEach(x=>x.classList.remove('selected'));document.querySelector('.sheet-cell[data-r="'+r+'"][data-c="'+c+'"]')?.classList.add('selected');sync();}
function applyValue(){const [r,c]=selected,raw=$('formula-input').value.trim();sheet[r][c]=raw!==''&&/^-?\d+(?:\.\d+)?$/.test(raw)?Number(raw):raw;put(key,sheet);render();}
const tasks=initTasks('excel',D.excel,{select:()=>{choose(1,10);$('formula-input').value='';$('formula-input').focus();},load:q=>{choose(1,10);$('formula-input').value=q.solution;applyValue();}});
$('excel-apply').onclick=applyValue;$('formula-input').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();applyValue();}});
$('excel-check').onclick=()=>{const q=tasks.current();if(!q){tasks.feedback('Choose a challenge first.',false);return;}
 if(selected[0]===1&&selected[1]===10&&$('formula-input').value.trim()!==String(sheet[1][10]??''))applyValue();
 try{const actual=calculator(sheet).out(2,11),expected=calculator(sheet).formula(q.solution,2,11);if(typeof sheet[1][10]!=='string'||!sheet[1][10].startsWith('=')){tasks.feedback('Enter a formula in K2, not just a typed result.',false);return;}const ok=eq(actual,expected);tasks.feedback(ok?'Correct! The formula result matches the reference calculation.':'Not quite. Your K2 result: '+format(actual)+'. Check the references and criteria.',ok);if(ok)tasks.mark(q.id);}catch(e){tasks.feedback('Formula error: '+e.message,false);}
};
$('excel-reset').onclick=()=>{if(confirm('Reset all worksheet cells to the original sample? Solved challenges will be kept.')){sheet=clone(initial);put(key,sheet);selected=[1,10];render();}};
$('excel-export').onclick=()=>download(csv(computed.slice(1),computed[0].map(v=>String(v||''))),'retail-worksheet-values.csv','text/csv;charset=utf-8');
for(const b of document.querySelectorAll('.formula-demo'))b.onclick=()=>{choose(1,10);$('formula-input').value=b.dataset.example;applyValue();};
$('excel-status').textContent=engine?'Formula engine ready · editable worksheet':'Engine unavailable';if(engine)render();else{$('excel-apply').disabled=$('excel-check').disabled=true;}
})();
