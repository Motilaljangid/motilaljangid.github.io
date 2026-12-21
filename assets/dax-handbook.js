(() => {
  "use strict";
  const cards=Array.from(document.querySelectorAll(".sql-question"));
  if(!cards.length)return;
  const key="mj-dax-123-v1-progress";
  const valid=new Set(cards.map(c=>c.dataset.id));
  let practiced=new Set();
  try{const saved=JSON.parse(localStorage.getItem(key)||"[]"); if(Array.isArray(saved))practiced=new Set(saved.map(String).filter(id=>valid.has(id)));}catch(_){}
  const $=id=>document.getElementById(id);
  const search=$("query-search"),level=$("difficulty"),status=$("progress-filter"),count=$("question-count"),progress=$("practice-progress"),progressText=$("progress-text"),none=$("no-results");
  const kind=$("object-type");
  const groups=[...document.querySelectorAll("[data-group]")];
  const searchable=new Map(cards.map(card=>[card,card.textContent.toLowerCase()]));
  const persist=()=>{try{localStorage.setItem(key,JSON.stringify([...practiced]));}catch(_){}};
  function render(){
    const terms=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let shown=0;
    for(const card of cards){
      const completed=practiced.has(card.dataset.id);
      card.classList.toggle("is-done",completed);
      card.querySelector("[data-complete]").checked=completed;
      const visible=(level.value==="all"||card.dataset.level===level.value)&&(kind.value==="all"||card.dataset.kind===kind.value)&&(status.value==="all"||(status.value==="done"?completed:!completed))&&terms.every(term=>searchable.get(card).includes(term));
      card.hidden=!visible;if(visible)shown++;
    }
    groups.forEach(group=>group.hidden=!group.querySelector(".sql-question:not([hidden])"));
    count.textContent=shown+" of "+cards.length+" formulas";
    none.hidden=shown>0;
    progress.value=practiced.size;progressText.textContent=practiced.size+" / "+cards.length+" practiced";
  }
  [search,level,status,kind].forEach(el=>el.addEventListener(el===search?"input":"change",render));
  $("reset-filter").addEventListener("click",()=>{search.value="";level.value="all";status.value="all";kind.value="all";render();search.focus();});
  $("expand-all").addEventListener("click",()=>cards.filter(c=>!c.hidden).forEach(c=>c.querySelector("details").open=true));
  $("collapse-all").addEventListener("click",()=>cards.forEach(c=>c.querySelector("details").open=false));
  for(const card of cards){
    const check=card.querySelector("[data-complete]");
    check.addEventListener("change",()=>{if(check.checked)practiced.add(card.dataset.id);else practiced.delete(card.dataset.id);persist();render();});
    const copy=card.querySelector("[data-copy]");
    copy.addEventListener("click",async()=>{
      try {if(!navigator.clipboard)throw new Error("Unavailable");await navigator.clipboard.writeText(card.querySelector("pre code").textContent);copy.textContent="Copied!";}
      catch(_){copy.textContent="Select and copy DAX";}
      setTimeout(()=>copy.textContent="Copy DAX",1400);
    });
  }
  render();
})();
