/* sql.js 1.13.0, MIT; local database only. Worker is terminated for timeouts. */
importScripts('/assets/sql-engine/sql-wasm.js');
let db;
const ready=(async()=>{
  const SQL=await initSqlJs({locateFile:f=>'/assets/sql-engine/'+f});
  const res=await fetch('/downloads/sql-practice/sql_practice.sqlite');
  if(!res.ok) throw Error('Sample database could not be loaded (HTTP '+res.status+').');
  db=new SQL.Database(new Uint8Array(await res.arrayBuffer()));
  db.run('PRAGMA query_only=ON;');
  return true;
})();
ready.then(()=>postMessage({type:'ready'})).catch(e=>postMessage({type:'fatal',error:e.message}));
const MAX=10000;
function execute(sql) {
  if(typeof sql!=='string'||!sql.trim()) throw Error('Write a SQL query to get started.');
  if(sql.length>40000) throw Error('Query is too long (40,000 character limit).');
  const clean=sql.replace(/^\s*(?:(?:--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)\s*)*/,'');
  if(!/^(SELECT\b|WITH\b|EXPLAIN\s+QUERY\s+PLAN\b)/i.test(clean)) throw Error('This practice studio accepts SELECT, WITH and EXPLAIN QUERY PLAN only. The sample database is read-only.');
  let columns=[], rows=[], truncated=false, statements=0;
  for(const statement of db.iterateStatements(sql)){
    statements++;
    if(statements>1){statement.free();throw Error('Run one SQL statement at a time.');}
    try {
      columns=statement.getColumnNames();
      if(!columns.length) throw Error('Use a SELECT query that returns a result table.');
      while(statement.step()){
        if(rows.length===MAX){truncated=true;break;}
        rows.push(statement.get().map(v=>v instanceof Uint8Array?'[binary data]':v));
      }
    } finally {statement.free();}
  }
  if(!statements) throw Error('No SQL statement found.');
  return {columns,rows,truncated};
}
function equal(a,b) {
 if(a===b)return true;
 if(typeof a==='number'&&typeof b==='number')return Math.abs(a-b)<=1e-7*Math.max(1,Math.abs(a),Math.abs(b));
 return false;
}
function sameRow(a,b){return a.length===b.length&&a.every((x,i)=>equal(x,b[i]));}
function check(actual,expected,ordered){
 if(actual.truncated||expected.truncated)return {ok:false,note:'Too many rows to compare. Refine your query.'};
 if(actual.columns.length!==expected.columns.length)return {ok:false,note:'Expected '+expected.columns.length+' columns, received '+actual.columns.length+'.'};
 if(actual.rows.length!==expected.rows.length)return {ok:false,note:'Expected '+expected.rows.length+' rows, received '+actual.rows.length+'. Check filters, joins and grouping.'};
 let ok;
 if(ordered) ok=actual.rows.every((row,i)=>sameRow(row,expected.rows[i]));
 else {
   const remaining=expected.rows.slice();
   ok=actual.rows.every(row=>{const i=remaining.findIndex(r=>sameRow(r,row));if(i<0)return false;remaining.splice(i,1);return true;});
 }
 return {ok,note:ok?'Correct! Your result matches the reference query.':ordered?'Row values or sort order differ. Check calculation, filters and ORDER BY.':'Row values differ. Check calculations, filters and grouping.'};
}
onmessage=async e=>{
 const {id,sql,reference,ordered}=e.data; 
 try{
  await ready;
  const t=performance.now();
  const result=execute(sql);
  const elapsed=Math.round((performance.now()-t)*100)/100;
  const validation=reference?check(result,execute(reference),ordered):null;
  postMessage({type:'result',id,...result,elapsed,validation});
 }catch(err){postMessage({type:'error',id,error:err.message||String(err)});}
};
