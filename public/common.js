const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
async function api(a,body,params='',headers={}){
 const r=await fetch(`/api?a=${a}${params}`,body?{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)}:{headers});
 const d=await r.json().catch(()=>({error:'Serveur indisponible'}));
 if(!r.ok)throw Error(d.error);return d}
