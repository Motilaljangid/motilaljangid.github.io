/* Independent educational DAX-subset evaluator. No eval, code generation or remote execution. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PBILabEngine=api;})(typeof window==='undefined'?globalThis:window,function(){
'use strict';
const norm=s=>String(s).toLowerCase(), error=m=>{throw Error(m)};
function tokenize(s){
 if(typeof s!=='string'||s.length>8000)error('Formula must be at most 8,000 characters.');
 const tokens=[];let i=0;
 while(i<s.length){
  const rest=s.slice(i),c=s[i];
  let m;
  if((m=rest.match(/^\s+/))){i+=m[0].length;continue}
  if((m=rest.match(/^(?:\/\/|--)[^\n]*/))){i+=m[0].length;continue}
  if((m=rest.match(/^\/\*[\s\S]*?\*\//))){i+=m[0].length;continue}
  if(c==='"'||c==="'"){
   let j=i+1,v='',closed=false;
   while(j<s.length){if(s[j]===c){if(s[j+1]===c){v+=c;j+=2;continue}closed=true;j++;break}v+=s[j++]}
   if(!closed)error('Unclosed '+(c==='"'?'text string':'table name')+'.');
   tokens.push({t:c==='"'?'str':'id',v});i=j;continue
  }
  if(c==='['){let j=s.indexOf(']',i+1);if(j<0)error('Missing closing ]');tokens.push({t:'br',v:s.slice(i+1,j)});i=j+1;continue}
  if((m=rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/))){tokens.push({t:'num',v:Number(m[0])});i+=m[0].length;continue}
  if((m=rest.match(/^[A-Za-z_][A-Za-z0-9_]*/))){tokens.push({t:'id',v:m[0]});i+=m[0].length;continue}
  if((m=rest.match(/^(?:<=|>=|<>|==|&&|\|\||[()+\-*/^,&=<>!])/))){tokens.push({t:'op',v:m[0]});i+=m[0].length;continue}
  error('Unexpected character '+JSON.stringify(c)+' at position '+(i+1)+'. Use commas between arguments.');
 }
 if(tokens.length>1500)error('Formula too complex for this lab.');
 tokens.push({t:'end',v:''});return tokens;
}
function parse(source){
 let s=String(source).trim(),name=null,query=false;
 if(/^EVALUATE\b/i.test(s)){query=true;s=s.replace(/^EVALUATE\b/i,'').trim()}
 else if(!/^VAR\b/i.test(s)) {const m=s.match(/^([A-Za-z_][A-Za-z0-9_ ]{0,79})\s*=(?!=)\s*/);if(m){name=m[1].trim();s=s.slice(m[0].length)}}
 const ts=tokenize(s);let p=0,depth=0,curr=()=>ts[p],next=()=>ts[p++],is=v=>norm(curr().v)===norm(v),eat=v=>is(v)?(next(),true):false,need=v=>{if(!eat(v))error('Expected "'+v+'", found "'+(curr().v||'end of formula')+'".')};
 const prec={'||':1,'&&':2,'=':3,'==':3,'<>':3,'<':3,'>':3,'<=':3,'>=':3,'&':4,'+':5,'-':5,'*':6,'/':6,'^':7};
 function expression(min=0){
  if(++depth>60)error('Formula nesting is too deep.');
  let n;
  if(eat('VAR')){
   const vars=[];
   do{const id=next();if(id.t!=='id')error('VAR requires a variable name.');need('=');vars.push([id.v,expression()]);}while(eat('VAR'));
   need('RETURN');n={k:'vars',vars,body:expression()};
  }else if(eat('(')){n=expression();need(')')}
  else if(is('-')||is('+')||is('!')||is('NOT')){const op=next().v;n={k:'unary',op:norm(op),a:expression(8)}}
  else {
   const a=next();
   if(a.t==='num'||a.t==='str')n={k:'literal',v:a.v};
   else if(a.t==='br')n={k:'ref',v:a.v};
   else if(a.t==='id'){
    if(curr().t==='br'){n={k:'col',table:a.v,col:next().v}}
    else if(eat('(')){const args=[];if(!eat(')')){do{args.push(expression())}while(eat(','));need(')')}n={k:'call',fn:a.v.toUpperCase(),args}}
    else if(/^TRUE$|^FALSE$/i.test(a.v))n={k:'literal',v:/^TRUE$/i.test(a.v)};
    else if(/^ASC$|^DESC$/i.test(a.v))n={k:'literal',v:a.v.toUpperCase()};
    else n={k:'id',v:a.v};
   }else error('Expected a value, column, function or measure; found '+(a.v||'end of formula')+'.');
  }
  while(curr().t==='op'&&Object.hasOwn(prec,curr().v)&&prec[curr().v]>=min){const op=next().v;n={k:'bin',op,a:n,b:expression(prec[op]+(op==='^'?0:1))}}
  depth--;return n;
 }
 const ast=expression();
 const order=[];
 if(query&&eat('ORDER')){need('BY');do{const by=expression();let dir=eat('DESC')?-1:1;if(dir===1)eat('ASC');order.push({by,dir});}while(eat(','))}
 if(curr().t!=='end')error('Unexpected token "'+curr().v+'".');
 return {name,query,ast,order};
}
const builtins={
 'Gross Sales':'SUMX(Sales, Sales[Quantity] * Sales[UnitPrice])',
 'Discount Amount':'SUMX(Sales, Sales[Quantity] * Sales[UnitPrice] * Sales[DiscountPct])',
 'Refund Amount':'SUMX(Sales, Sales[ReturnedQty] * Sales[UnitPrice] * (1 - Sales[DiscountPct]))',
 'Net Sales':'[Gross Sales] - [Discount Amount] - [Refund Amount]',
 'Net Cost':'SUMX(Sales, (Sales[Quantity] - Sales[ReturnedQty]) * Sales[UnitCost])',
 'Gross Profit':'[Net Sales] - [Net Cost]',
 'Gross Margin %':'DIVIDE([Gross Profit], [Net Sales])',
 'Orders':'DISTINCTCOUNT(Sales[OrderID])',
 'Gross Units':'SUM(Sales[Quantity])',
 'Returned Units':'SUM(Sales[ReturnedQty])',
 'Net Units':'[Gross Units] - [Returned Units]',
 'Return Rate %':'DIVIDE([Returned Units], [Gross Units])',
 'Average Order Value':'DIVIDE([Net Sales], [Orders])',
 'Active Customers':'DISTINCTCOUNT(Sales[CustomerID])',
 'Sales Lines':'COUNTROWS(Sales)'
};
const isTable=x=>x&&typeof x==='object'&&x.kind==='table';
const T=(rows,columns)=>({kind:'table',rows,columns:columns||Object.keys(rows[0]||{})});
const num=v=>{if(v===null)return 0;if(typeof v==='number'||typeof v==='boolean')return Number(v);error('Expected a numeric value, received '+JSON.stringify(v)+'.')};
const scalar=v=>{if(isTable(v))error('Expected a scalar value, received a table.');return v};
const compare=(a,b)=>{a=scalar(a);b=scalar(b);if(a===null)a=typeof b==='string'?'':0;if(b===null)b=typeof a==='string'?'':0;if(typeof a==='string'&&typeof b==='string'){a=norm(a);b=norm(b)}return a===b?0:a>b?1:-1};
const bool=v=>{scalar(v);return Boolean(v)};
function createModel(input){
 const tables={}, columns={};
 for(const [name,rows] of Object.entries(input)){const t=norm(name);const cols=Object.keys(rows[0]||{});columns[t]=Object.fromEntries(cols.map(c=>[norm(c),c]));tables[t]={name,rows:rows.map(r=>Object.fromEntries(cols.map(c=>[name+'['+c+']',r[c]]))),cols:cols.map(c=>name+'['+c+']')}}
 const tableName=t=>{const k=norm(t);if(!tables[k])error('Unknown table "'+t+'".');return k};
 const colKey=(t,c)=>{const k=tableName(t);const col=columns[k][norm(c)];if(!col)error('Unknown column '+t+'['+c+'].');return tables[k].name+'['+col+']'};
 const keyInfo=key=>{const m=key.match(/^(.+)\[([^\]]+)\]$/);return m&&tables[norm(m[1])]?{table:norm(m[1]),key:colKey(m[1],m[2])}:null};
 const relationships=[['products','ProductID','ProductID'],['customers','CustomerID','CustomerID'],['calendar','Date','OrderDate']];
 const maps={};for(const [t,d] of relationships){maps[t]=new Map(tables[t].rows.map(r=>[r[colKey(t,d)],r]))}
 let budget=0;
 const tick=()=>{if(++budget>1800000)error('This query is too expensive for the browser lab. Try a smaller grouping or filter.')};
 function rows(t,ctx){
  const k=tableName(t), data=tables[k].rows, fs=ctx.filters;
  const own=fs.filter(f=>f.table===k);
  const test=(r,filters)=>filters.every(f=>f.values.has(r[f.key]));
  if(k!=='sales')return data.filter(r=>test(r,own));
  const dims=relationships.map(([d,pk,fk])=>[d,colKey(k,fk),fs.filter(f=>f.table===d)]).filter(item=>item[2].length);
  return data.filter(r=>test(r,own)&&dims.every(([d,key,filters])=>{const dr=maps[d].get(r[key]);return dr&&test(dr,filters)}));
 }
 const copyCtx=(ctx,extra={})=>({...ctx,...extra});
 function changeFilter(ctx,key,values,keep=false){const info=keyInfo(key);if(!info)error('Invalid filter column '+key);return copyCtx(ctx,{filters:[...ctx.filters.filter(f=>keep||f.key!==key),{...info,values:new Set(values)}]})}
 function rowTransition(ctx){let c=ctx;if(ctx.row){for(const [key,v] of Object.entries(ctx.row)){if(keyInfo(key))c=changeFilter(c,key,[v],true)}}return copyCtx(c,{row:null})}
 function getCol(n){if(n.k!=='col')error('Use a qualified column such as Sales[Quantity].');return colKey(n.table,n.col)}
 function measure(n,ctx,stack){
  const id=norm(n),entry=ctx.measures[id];if(!entry)error('Unknown measure ['+n+']. Create it in the builder or use a built-in measure.');
  if(stack.includes(id))error('Circular measure reference: '+n);
  return ev(entry.ast,rowTransition(ctx),[...stack,id])
 }
 function arity(n,min,max=min){if(n.args.length<min||n.args.length>max)error(n.fn+' expects '+(min===max?min:min+'–'+max)+' argument(s).')}
 function numericAgg(list,fn){const nums=list.filter(v=>v!==null).map(num);if(!nums.length)return null;if(fn==='SUM'||fn==='SUMX')return nums.reduce((a,b)=>a+b,0);if(fn==='AVERAGE'||fn==='AVERAGEX')return nums.reduce((a,b)=>a+b,0)/nums.length;if(fn==='MIN'||fn==='MINX')return Math.min(...nums);return Math.max(...nums)}
 function removeTarget(ctx,n){
  if(n.k==='col'){let k=getCol(n);return copyCtx(ctx,{filters:ctx.filters.filter(f=>f.key!==k)})}
  if(n.k==='id'){let t=tableName(n.v);return copyCtx(ctx,{filters:ctx.filters.filter(f=>f.table!==t)})}
  error('This lab supports ALL/REMOVEFILTERS with one table or qualified column.');
 }
 function evalFilter(ctx,n,stack,seen){
  let keep=false;
  if(n.k==='call'&&(n.fn==='REMOVEFILTERS'||n.fn==='ALL')){arity(n,1);return removeTarget(ctx,n.args[0])}
  if(n.k==='call'&&n.fn==='KEEPFILTERS'){arity(n,1);keep=true;n=n.args[0]}
  if(n.k!=='bin'||!['=','==','<>','>','<','>=','<='].includes(n.op)||n.a.k!=='col')error('CALCULATE supports simple column comparisons, KEEPFILTERS and REMOVEFILTERS/ALL. Use e.g. Sales[Channel] = "Online".')
  const key=getCol(n.a), info=keyInfo(key), v=scalar(ev(n.b,ctx,stack));
  const allowed=tables[info.table].rows.map(r=>r[key]).filter(x=>{let d=compare(x,v);return {'=':d===0,'==':d===0,'<>':d!==0,'>':d>0,'<':d<0,'>=':d>=0,'<=':d<=0}[n.op]});
  let res=changeFilter(ctx,key,allowed,keep||seen.has(key));seen.add(key);return res;
 }
 function ev(n,ctx,stack=[]){
  tick();
  if(n.k==='literal')return n.v;
  if(n.k==='id'){if(Object.hasOwn(ctx.vars,norm(n.v)))return ctx.vars[norm(n.v)];const t=tableName(n.v);return T(rows(t,ctx),tables[t].cols)}
  if(n.k==='col'){const k=getCol(n);if(ctx.row&&Object.hasOwn(ctx.row,k))return ctx.row[k];error('Column '+k+' needs a row context or an aggregation such as SUM or SUMX.')}
  if(n.k==='ref'){if(ctx.row&&Object.hasOwn(ctx.row,n.v))return ctx.row[n.v];return measure(n.v,ctx,stack)}
  if(n.k==='vars'){let c=copyCtx(ctx,{vars:{...ctx.vars}});for(const [id,v] of n.vars)c.vars[norm(id)]=ev(v,c,stack);return ev(n.body,c,stack)}
  if(n.k==='unary'){const a=ev(n.a,ctx,stack);if(n.op==='!'||n.op==='not')return !bool(a);return n.op==='-'?-num(a):num(a)}
  if(n.k==='bin'){
   if(n.op==='&&')return bool(ev(n.a,ctx,stack))&&bool(ev(n.b,ctx,stack));
   if(n.op==='||')return bool(ev(n.a,ctx,stack))||bool(ev(n.b,ctx,stack));
   const a=scalar(ev(n.a,ctx,stack)),b=scalar(ev(n.b,ctx,stack));
   if(['=','==','<>','<','>','<=','>='].includes(n.op)){const d=compare(a,b);return {'=':d===0,'==':a===b,'<>':d!==0,'<':d<0,'>':d>0,'<=':d<=0,'>=':d>=0}[n.op]}
   if(n.op==='&')return String(a??'')+String(b??'');
   if((n.op==='+'||n.op==='-')&&a===null&&b===null)return null;
   if(n.op==='*'&&(a===null||b===null))return null;
   if(n.op==='/'&&num(b)===0)error('Division by zero. Use DIVIDE(numerator, denominator, alternate).');
   return {'+':()=>num(a)+num(b),'-':()=>num(a)-num(b),'*':()=>num(a)*num(b),'/':()=>num(a)/num(b),'^':()=>num(a)**num(b)}[n.op]();
  }
  const a=n.args,fn=n.fn,arg=i=>ev(a[i],ctx,stack),tab=i=>{const t=arg(i);if(!isTable(t))error(fn+' needs a table expression.');return t};
  if(['SUM','AVERAGE','MIN','MAX','COUNT','DISTINCTCOUNT'].includes(fn)){
   arity(n,1);const key=getCol(a[0]),info=keyInfo(key),v=rows(info.table,ctx).map(r=>r[key]).filter(x=>x!==null);
   if(fn==='COUNT')return v.length||null;if(fn==='DISTINCTCOUNT')return new Set(v).size||null;
   if((fn==='MIN'||fn==='MAX')&&typeof v[0]==='string')return v.reduce((x,y)=>compare(x,y)*(fn==='MIN'?1:-1)>0?y:x);
   return numericAgg(v,fn);
  }
  if(['SUMX','AVERAGEX','MINX','MAXX'].includes(fn)){arity(n,2);return numericAgg(tab(0).rows.map(r=>scalar(ev(a[1],copyCtx(ctx,{row:r}),stack))),fn)}
  if(fn==='COUNTROWS'){arity(n,1);return tab(0).rows.length||null}
  if(fn==='DIVIDE'){arity(n,2,3);let x=scalar(arg(0)),y=scalar(arg(1));return y===null||num(y)===0?(a.length===3?scalar(arg(2)):null):x===null?null:num(x)/num(y)}
  if(fn==='IF'){arity(n,2,3);return bool(arg(0))?arg(1):a.length===3?arg(2):null}
  if(fn==='COALESCE'){arity(n,2,20);for(let i=0;i<a.length;i++){let v=scalar(arg(i));if(v!==null)return v}return null}
  if(fn==='BLANK'){arity(n,0);return null}
  if(fn==='ISBLANK'){arity(n,1);return arg(0)===null}
  if(fn==='TRUE'||fn==='FALSE'){arity(n,0);return fn==='TRUE'}
  if(fn==='NOT'){arity(n,1);return !bool(arg(0))}
  if(fn==='AND'||fn==='OR'){arity(n,2);return fn==='AND'?bool(arg(0))&&bool(arg(1)):bool(arg(0))||bool(arg(1))}
  if(fn==='SWITCH'){arity(n,3,30);const value=arg(0);for(let i=1;i+1<a.length;i+=2)if(compare(value,arg(i))===0)return arg(i+1);return a.length%2===0?arg(a.length-1):null}
  if(['ABS','ROUND','INT'].includes(fn)){arity(n,fn==='ROUND'?2:1);let x=num(arg(0));if(fn==='ABS')return Math.abs(x);if(fn==='INT')return Math.floor(x);let p=num(arg(1));if(!Number.isInteger(p)||Math.abs(p)>12)error('ROUND precision must be an integer from -12 to 12.');let f=10**p;return Math.sign(x)*Math.round(Math.abs(x)*f)/f}
  if(fn==='YEAR'||fn==='MONTH'||fn==='DAY'){arity(n,1);let v=String(arg(0));if(!/^\d{4}-\d{2}-\d{2}$/.test(v))error('Date must be YYYY-MM-DD.');return Number(v.slice(fn==='YEAR'?0:fn==='MONTH'?5:8,fn==='YEAR'?4:fn==='MONTH'?7:10))}
  if(fn==='DATE'){arity(n,3);let dt=new Date(Date.UTC(num(arg(0)),num(arg(1))-1,num(arg(2))));return dt.toISOString().slice(0,10)}
  if(fn==='RELATED'){
   arity(n,1);const key=getCol(a[0]), info=keyInfo(key),rel=relationships.find(([d])=>d===info.table);
   if(!rel||!ctx.row||!Object.hasOwn(ctx.row,colKey('sales',rel[2])))error('RELATED requires a Sales row and an active many-to-one dimension.');
   return maps[rel[0]].get(ctx.row[colKey('sales',rel[2])])?.[key]??null;
  }
  if(fn==='CALCULATE'||fn==='CALCULATETABLE'){
   arity(n,1,12);let c=rowTransition(ctx);const seen=new Set();for(let i=1;i<a.length;i++)c=evalFilter(c,a[i],stack,seen);
   const v=ev(a[0],c,stack);if(fn==='CALCULATE')return scalar(v);if(!isTable(v))error('CALCULATETABLE needs a table expression.');return v;
  }
  if(fn==='VALUES'||fn==='DISTINCT'){arity(n,1);const key=getCol(a[0]),info=keyInfo(key);return T([...new Set(rows(info.table,ctx).map(r=>r[key]))].map(v=>({[key]:v})),[key])}
  if(fn==='SELECTEDVALUE'){arity(n,1,2);const key=getCol(a[0]),info=keyInfo(key);let set=new Set(rows(info.table,ctx).map(r=>r[key]));return set.size===1?[...set][0]:a.length===2?arg(1):null}
  if(fn==='ALL'){arity(n,1);const c=removeTarget(ctx,a[0]);if(a[0].k==='id'){let t=tableName(a[0].v);return T(rows(t,c),tables[t].cols)}const key=getCol(a[0]),info=keyInfo(key);return T([...new Set(rows(info.table,c).map(r=>r[key]))].map(v=>({[key]:v})),[key])}
  if(fn==='FILTER'){arity(n,2);const t=tab(0);return T(t.rows.filter(r=>bool(ev(a[1],copyCtx(ctx,{row:r}),stack))),t.columns)}
  if(fn==='TOPN'){
   arity(n,3,4);const count=Math.floor(num(arg(0))),t=tab(1);if(count<=0)return T([],t.columns);const dir=a.length===4?arg(3):'DESC', mult=dir==='ASC'||dir===1?1:-1;
   const pairs=t.rows.map(r=>({r,v:scalar(ev(a[2],copyCtx(ctx,{row:r}),stack))})).sort((x,y)=>compare(x.v,y.v)*mult);
   const kth=pairs[Math.min(count,pairs.length)-1]?.v;return T(pairs.filter((p,i)=>i<count||compare(p.v,kth)===0).map(x=>x.r),t.columns);
  }
  if(fn==='ROW'){if(a.length<2||a.length%2)error('ROW requires name/expression pairs.');let r=Object.create(null);for(let i=0;i<a.length;i+=2){let k=arg(i);if(typeof k!=='string'||Object.hasOwn(r,k))error('ROW aliases must be unique text strings.');r[k]=scalar(arg(i+1))}return T([r],Object.keys(r))}
  if(fn==='SELECTCOLUMNS'){
   if(a.length<3||a.length%2===0)error('SELECTCOLUMNS requires a table followed by name/expression pairs.');
   const t=tab(0),names=[];for(let i=1;i<a.length;i+=2){let name=arg(i);if(typeof name!=='string'||names.includes(name))error('Use unique text column aliases.');names.push(name)}
   return T(t.rows.map(r=>Object.fromEntries(names.map((k,i)=>[k,scalar(ev(a[2+i*2],copyCtx(ctx,{row:r}),stack))]))),names);
  }
  if(fn==='SUMMARIZECOLUMNS'){
   let groups=[];let i=0;while(i<a.length&&a[i].k==='col')groups.push(getCol(a[i++]));
   if(groups.length<1||groups.length>2||(a.length-i)<2||(a.length-i)%2)error('Use one or two grouping columns, followed by name/expression pairs in SUMMARIZECOLUMNS.');
   const aliases=[], exprs=[];for(;i<a.length;i+=2){let name=arg(i);if(typeof name!=='string'||aliases.includes(name)||groups.includes(name))error('Use unique string output names.');aliases.push(name);exprs.push(a[i+1])}
   let combinations=[{}];for(const key of groups){const info=keyInfo(key),newComb=[];for(const r of combinations){let c=ctx;for(const [k,v] of Object.entries(r))c=changeFilter(c,k,[v],true);for(const v of new Set(rows(info.table,c).map(row=>row[key])))newComb.push({...r,[key]:v});if(newComb.length>1000)error('Group result exceeds 1,000 combinations; choose lower-cardinality fields.')}combinations=newComb}
   const result=[];for(const r of combinations){let c=ctx;for(const [k,v] of Object.entries(r))c=changeFilter(c,k,[v],true);const values=exprs.map(x=>scalar(ev(x,c,stack)));if(values.some(v=>v!==null))result.push({...r,...Object.fromEntries(aliases.map((k,i)=>[k,values[i]]))})}
   return T(result,[...groups,...aliases]);
  }
  error('Function '+fn+' is not supported in this browser lab. See Supported DAX for the available subset.');
 }
 function run(source,{filters=[],custom={}}={}){
  budget=0;const parsed=typeof source==='string'?parse(source):source,measures=Object.create(null);
  for(const [name,code] of Object.entries({...builtins,...custom})){if(typeof code!=='string')error('Invalid saved measure.');measures[norm(name)]=parse(code)}
  let ctx={filters:[],row:null,vars:Object.create(null),measures};
  for(const f of filters){const key=colKey(f.table,f.column);ctx=changeFilter(ctx,key,Array.isArray(f.values)?f.values:[f.value],true)}
  let result=ev(parsed.ast,ctx);
  if(parsed.query&&!isTable(result))error('EVALUATE requires a table. Use EVALUATE ROW("Result", your measure).');
  if(parsed.order.length){if(!isTable(result))error('ORDER BY requires EVALUATE table.');const pairs=result.rows.map(r=>({r,vals:parsed.order.map(x=>scalar(ev(x.by,copyCtx(ctx,{row:r}))))}));pairs.sort((a,b)=>{for(let i=0;i<parsed.order.length;i++){let d=compare(a.vals[i],b.vals[i]);if(d)return d*parsed.order[i].dir}return 0});result=T(pairs.map(x=>x.r),result.columns)}
  if(!isTable(result)&&typeof result==='number'&&!Number.isFinite(result))error('Result is not finite.');return {name:parsed.name,result};
 }
 function getRows(table,filters=[]){return run(table,{filters}).result}
 return {run,getRows,columns:Object.fromEntries(Object.entries(tables).map(([k,v])=>[v.name,v.cols])),builtins};
}
return {parse,createModel,builtins};
});
