let cfg;const app=$('#app');
const done=()=>{try{return JSON.parse(sessionStorage.done||'[]')}catch{return[]}};
const closed=f=>!f.open||!f.questions.length||(cfg.settings.deadline&&new Date().toISOString().slice(0,10)>cfg.settings.deadline);
const show=h=>{app.innerHTML=h;scrollTo(0,0)};
function home(){const s=cfg.settings;
 show(`<p><b>Cour des comptes · République gabonaise</b></p><h1>${esc(s.title)}</h1><p>${esc(s.intro)}</p>
 ${s.deadline?`<p>Date limite : ${new Date(s.deadline).toLocaleDateString('fr-FR')}</p>`:''}<button id="go">Répondre au questionnaire</button>`);
 $('#go').onclick=()=>{const open=cfg.questionnaires.filter(f=>!closed(f));
  if(!open.length)return show('<h2>La collecte est terminée.</h2>');
  s.mode==='suite'?form(open.find(f=>!done().includes(f.id))||open[0]):choose(open,'Vous répondez en tant que')}}
function choose(list,title){
 show(`<h2>${title}</h2><div class="roles">${list.map(f=>`<button class="alt" data-id="${f.id}">${esc(f.name)}${done().includes(f.id)?' (déjà envoyé)':''}</button>`).join('')}</div>`);
 $$('[data-id]').forEach(b=>b.onclick=()=>form(list.find(f=>f.id===b.dataset.id)))}
function field(q){
 if(q.type==='single'||q.type==='multi')return q.options.map(o=>`<label><input type="${q.type==='multi'?'checkbox':'radio'}" name="${q.id}" value="${esc(o)}">${esc(o)}</label>`).join('');
 if(q.type==='scale')return `<div class="row">${[1,2,3,4,5].map(n=>`<label><input type="radio" name="${q.id}" value="${n}">${n}</label>`).join('')}</div>`;
 if(q.type==='date'&&q.today)return `<input type="date" name="${q.id}" value="${new Date().toLocaleDateString('en-CA')}" aria-label="${esc(q.label)}">`;
 return q.type==='long'?`<textarea name="${q.id}" aria-label="${esc(q.label)}"></textarea>`:`<input type="${q.type}" name="${q.id}" aria-label="${esc(q.label)}">`}
function form(f){const req=cfg.settings.emailRequired;let n=0;
 show(`<progress value="0" max="${f.questions.length}"></progress><h2>Questionnaire ${esc(f.name)}</h2><form>
 <div class="card"><b>${req?'Adresse e-mail (obligatoire)':'Adresse e-mail (laissez vide pour rester anonyme)'}</b><input type="email" name="email" ${req?'required':''}></div>
 ${f.questions.map(q=>`${q.section?`<h3>${esc(q.section)}</h3>`:''}<div class="card q" data-q="${q.id}"><b>${q.ident?'':++n+'. '}${esc(q.label)}${q.required?' *':''}</b>${field(q)}
  ${q.precision||q.suboptions?.length?`<div class="prec" hidden>${q.suboptions?.length?`<p>${esc(q.sublabel)}</p>${q.suboptions.map(o=>`<label><input type="checkbox" name="${q.id}_s" value="${esc(o)}">${esc(o)}</label>`).join('')}`:''}
  ${[['p',q.precision],['p2',q.precision2]].map(([k,l])=>l?`<div class="${k}"><p>${esc(l)}</p><textarea data-k="${k}" aria-label="${esc(l)}"></textarea></div>`:'').join('')}</div>`:''}</div>`).join('')}
 <p class="error" role="alert"></p><button>Envoyer mes réponses</button> <button type="button" class="alt" id="back">Retour à l’accueil</button></form>`);
 const el=$('form'),read=q=>{const i=$$(`[name="${q.id}"]`,el);return q.type==='multi'?i.filter(x=>x.checked).map(x=>x.value):['single','scale'].includes(q.type)?i.find(x=>x.checked)?.value||'':i[0].value.trim()};
 const subs=q=>$$(`[name="${q.id}_s"]:checked`,el).map(x=>x.value);
 const refresh=()=>{let k=0;f.questions.forEach(q=>{const v=read(q);if(v.length)k++;const p=$(`[data-q="${q.id}"] .prec`,el);if(p){p.hidden=q.when?![].concat(v).includes(q.when):!v.length;if(q.suboptions?.length&&$('.p',p))$('.p',p).hidden=!subs(q).includes('Autres')}});$('progress').value=k};
 el.oninput=refresh;refresh();$('#back').onclick=home;
 el.onsubmit=async e=>{e.preventDefault();const err=$('.error'),btn=$('button',el);err.textContent='';
  const answers={};
  for(const q of f.questions){const v=read(q),card=$(`[data-q="${q.id}"]`,el),p=$('.prec',card);
   if(q.required&&!v.length){err.textContent='Répondez aux questions marquées d’un *.';card.scrollIntoView();return}
   const open=p&&!p.hidden,text=k=>{const t=open&&$(`[data-k="${k}"]`,p);return t&&!t.closest('.'+k).hidden?t.value:''};
   if(open&&q.suboptions?.length&&!subs(q).length){err.textContent='Cochez au moins un choix : '+q.sublabel;card.scrollIntoView();return}
   answers[q.id]={v,s:open?subs(q):[],p:text('p'),p2:text('p2')}}
  btn.disabled=true;
  try{await api('submit',{qid:f.id,email:el.elements.email.value,answers});
   try{sessionStorage.done=JSON.stringify([...new Set([...done(),f.id])])}catch{}
   thanks()}catch(x){err.textContent=x.message;btn.disabled=false}}}
function thanks(){const rest=cfg.questionnaires.filter(f=>!closed(f)&&!done().includes(f.id));
 if(cfg.settings.proposeNext&&rest.length){choose(rest,'Merci, vos réponses sont enregistrées. Voulez-vous remplir un autre questionnaire ?');
  app.insertAdjacentHTML('beforeend','<p><button id="end">Non, terminer</button></p>');$('#end').onclick=home}
 else show('<h2>Merci pour votre collaboration.</h2><p>Vos réponses sont enregistrées.</p>')}
api('config').then(c=>{cfg=c;home()}).catch(e=>app.textContent=e.message);
