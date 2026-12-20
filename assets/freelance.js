(()=>{
 "use strict";
 const tools=Array.from(document.querySelectorAll('[data-skill-title]')),panel=document.getElementById('skill-detail');
 if(tools.length&&panel){
  const title=panel.querySelector('[data-skill-name]'),detail=panel.querySelector('[data-skill-description]'),link=panel.querySelector('[data-skill-learn]'),closeButton=panel.querySelector('[data-skill-close]');
  let active=null;
  function open(button){active=button;tools.forEach(b=>b.setAttribute('aria-expanded',String(b===button)));title.textContent=button.dataset.skillTitle;detail.textContent=button.dataset.skillDetail;link.href=button.dataset.skillPath||'/learn/';panel.hidden=false}
  function close(restoreFocus=false){const previous=active;active=null;panel.hidden=true;tools.forEach(b=>b.setAttribute('aria-expanded','false'));if(restoreFocus&&previous)previous.focus()}
  tools.forEach(b=>{b.addEventListener('click',()=>open(b));b.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')open(b)})})
  closeButton.addEventListener('click',()=>close(true));
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&active){event.preventDefault();close(true)}})
  document.addEventListener('pointerdown',event=>{if(active&&!panel.contains(event.target)&&!tools.some(b=>b.contains(event.target)))close()})
 }
 const services={bi:'Power BI & Qlik Sense dashboards',fabric:'Microsoft Fabric & data engineering',research:'Data research & authorized web data extraction',automation:'SQL, Python & reporting automation',excel:'Excel & MIS reporting',review:'Data analysis & dashboard review',other:'Other / let’s discuss'};
 const receiver='motilalj817@gmail.com';
 function buildBrief(form){
  const f=new FormData(form),name=String(f.get('name')||'').trim(),email=String(f.get('email')||'').trim(),category=services[String(f.get('service'))]||'Other / let’s discuss',timeline=String(f.get('timeline')||'').trim()||'Not specified',budget=String(f.get('budget')||'').trim()||'Not specified',message=String(f.get('message')||'').trim();
  const subject='Freelance project enquiry — '+category;
  const body=['Hi Motilal,','','I would like to discuss a freelance project.','','Name: '+name,'Email: '+email,'Service: '+category,'Timeline: '+timeline,'Budget: '+budget,'','Project brief:',message,'','Regards,',name].join('\n');
  return {subject,body};
 }
 document.querySelectorAll('[data-inquiry]').forEach(form=>{
  const status=form.querySelector('[data-inquiry-status]'),select=form.querySelector('select[name="service"]'),pref=new URLSearchParams(location.search).get('service');
  if(pref&&Object.prototype.hasOwnProperty.call(services,pref))select.value=pref;
  form.addEventListener('submit',event=>{event.preventDefault();if(!form.reportValidity())return;const {subject,body}=buildBrief(form);const uri='mailto:'+receiver+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);if(uri.length>7000){status.textContent='This brief is long. Copy it and paste it into a new email to '+receiver+'.';return}
   status.textContent='Your email draft is ready to open. Review and send it in your own email app. If nothing opens, copy the brief and email me directly.';
   window.location.href=uri;
  });
  form.querySelector('[data-copy-brief]').addEventListener('click',async()=>{if(!form.reportValidity())return;const {subject,body}=buildBrief(form),text='To: '+receiver+'\nSubject: '+subject+'\n\n'+body;try{if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');await navigator.clipboard.writeText(text);status.textContent='Project brief copied. Paste it into your email or LinkedIn message.'}catch{status.textContent='Clipboard is unavailable. Use “Open email draft” or copy your project description manually.'}});
 });
})();
