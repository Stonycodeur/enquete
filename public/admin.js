const app=$('#app');let pass='',cfg,tab='resp',cur=0,rows=[],charts=[];
const call=(a,body,params='')=>api(a,body,params,{'x-admin':encodeURIComponent(pass)});
const types={text:'Texte court',long:'Texte long',single:'Choix unique',multi:'Choix multiples',scale:'Note de 1 à 5',number:'Nombre',date:'Date'};
const uid=()=>'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const numbers=f=>{let n=0;return new Map(f.questions.map(q=>[q.id,q.ident?q.label:`${++n}. ${q.label}`]))};
const val=a=>a?[].concat(a.v).join(' ; ')+(a.s?' : '+a.s.join(' ; '):''):'';
function login(msg=''){app.innerHTML=`<h1>Administration</h1><form class="card"><p>Mot de passe</p><input type="password" required><p class="error">${esc(msg)}</p><button>Se connecter</button></form>`;
 $('form').onsubmit=async e=>{e.preventDefault();pass=$('input').value;
  try{cfg=await api('config');await call('responses',null,'&q=test');render()}catch(x){login(x.message)}}}
async function render(){
 charts.forEach(c=>c.destroy());charts=[];cur=Math.max(0,Math.min(cur,cfg.questionnaires.length-1));
 const f=cfg.questionnaires[cur];
 app.innerHTML=`<div class="noprint"><h1>Administration</h1><div class="row">${[['resp','Réponses'],['stats','Graphiques'],['syn','Résultats et interprétations'],['nr','Non-réponses'],['edit','Questions'],['set','Paramètres']].map(([k,l])=>`<button data-tab="${k}" class="${tab===k?'':'alt'}">${l}</button>`).join('')}</div>
 ${tab!=='set'&&tab!=='nr'?`<div class="row"><select id="sel">${cfg.questionnaires.map((x,i)=>`<option value="${i}" ${i===cur?'selected':''}>${esc(x.name)}</option>`).join('')}</select>${tab==='edit'?'<button class="alt" id="newf">Nouveau questionnaire</button>':''}</div>`:''}</div><div id="view">Chargement…</div>`;
 $$('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});
 if($('#sel'))$('#sel').onchange=e=>{cur=+e.target.value;render()};
 if($('#newf'))$('#newf').onclick=()=>{cfg.questionnaires.push({id:uid(),name:'Nouveau',open:false,questions:[]});cur=cfg.questionnaires.length-1;render()};
 $('#view').oninput=null;
 if(tab==='set')return settings();
 if(tab==='nr')return nonReponses();
 if(!f)return $('#view').textContent='Aucun questionnaire.';
 if(tab==='edit')return editor(f);
 try{rows=await call('responses',null,'&q='+f.id)}catch(e){return $('#view').textContent=e.message}
 tab==='resp'?table(f):tab==='syn'?synthese(f):stats(f)}
function matrix(f){const cols=numbers(f);
 rows.forEach(r=>Object.entries(r.answers).forEach(([k,a])=>cols.has(k)||cols.set(k,a.label+' (ancienne question)')));
 return [['Date','E-mail',...[...cols.values()].flatMap(l=>[l,l+' - précision'])],
  ...rows.map(r=>[new Date(r.date).toLocaleString('fr-FR'),r.email||'Anonyme',...[...cols.keys()].flatMap(k=>[val(r.answers[k]),r.answers[k]?.p||''])])]}
function download(name,data,type){const a=document.createElement('a');a.href=type?URL.createObjectURL(new Blob([data],{type})):data;a.download=name;a.click()}
const csv=m=>'\ufeff'+m.map(r=>r.map(c=>{c=String(c);if(/^[=+\-@]/.test(c))c="'"+c;return `"${c.replace(/"/g,'""')}"`}).join(';')).join('\r\n');
function table(f){
 $('#view').innerHTML=`<p><b>${rows.length}</b> réponse(s)</p><div class="row noprint"><button id="csv">Exporter pour Excel (CSV)</button><button class="alt" id="json">Exporter en JSON</button><button class="alt" id="pdf">Imprimer / PDF</button></div>
 ${rows.map((r,i)=>`<details class="card"><summary>${esc(new Date(r.date).toLocaleString('fr-FR'))} - ${esc(r.email||'Anonyme')}</summary>${Object.values(r.answers).map(a=>`<p><b>${esc(a.label)}</b>\n${esc(val(a))}${a.p?'\nPrécision : '+esc(a.p):''}</p>`).join('')}<button class="danger noprint" data-del="${i}">Supprimer cette réponse</button></details>`).join('')}`;
 $('#csv').onclick=()=>download(`reponses-${f.id}.csv`,csv(matrix(f)),'text/csv');
 $('#json').onclick=()=>download(`reponses-${f.id}.json`,JSON.stringify(rows,null,2),'application/json');
 $('#pdf').onclick=()=>{$$('details').forEach(d=>d.open=true);print()};
 $$('[data-del]').forEach(b=>b.onclick=async()=>{if(!confirm('Supprimer définitivement cette réponse ?'))return;try{await call('delete',{},`&q=${f.id}&id=${rows[b.dataset.del].id}`);render()}catch(e){alert(e.message)}})}
let scope='all';
function stats(f){
 const nums=numbers(f),qs=[];let sec='';
 f.questions.forEach(q=>{if(q.section)sec=q.section;if(!q.ident)qs.push({q,sec})});
 const secs=[...new Set(qs.map(x=>x.sec).filter(Boolean))];
 const opt=(v,l)=>`<option value="${esc(v)}">${esc(l)}</option>`;
 const v=$('#view');v.innerHTML=`<p><b>${rows.length}</b> réponse(s)</p><div class="row noprint"><select id="scope" aria-label="Contenu affiché">${opt('all','Questionnaire complet')}<optgroup label="Par bloc">${secs.map((s,i)=>opt('s'+i,s)).join('')}</optgroup><optgroup label="Par question">${qs.map(x=>opt('q'+x.q.id,nums.get(x.q.id))).join('')}</optgroup></select><button id="png">Télécharger les graphiques affichés</button><button class="alt" id="pdf">Imprimer / PDF</button></div><h2 id="titre"></h2><div id="out"></div>`;
 const out=$('#out'),sel=$('#scope');sel.value=scope;if(!sel.value)sel.value=scope='all';
 sel.onchange=()=>{scope=sel.value;charts.forEach(c=>c.destroy());charts=[];stats(f)};
 $('#titre').textContent=`${f.name} - ${sel.selectedOptions[0].textContent}`;
 $('#pdf').onclick=()=>print();
 const colors=['#0f6b4f','#f2c230','#2a62ad','#b3362c','#7a5aa6','#e07b39','#3aa6a0','#777'];
 function block(title,labels,data,kind){
  const d=document.createElement('div');d.className='card';
  d.innerHTML=`<h3>${esc(title)}</h3><div class="row noprint"><select aria-label="Type de graphique"><option value="bar">Histogramme</option><option value="pie">Circulaire</option><option value="doughnut">Anneau</option><option value="line">Courbe</option></select><button class="alt">Télécharger</button></div><div class="chart"><canvas></canvas></div>
  <div class="scroll"><table><tr><th>Réponse</th><th>Effectif</th><th>% des répondants</th></tr>${labels.map((l,i)=>`<tr><td>${esc(l)}</td><td>${data[i]}</td><td>${pct(data[i],rows.length)}</td></tr>`).join('')}${(()=>{const sum=(l,n,p)=>`<tr class="sum"><td>${l}</td><td>${n}</td><td>${p}</td></tr>`,none=rows.length-data.reduce((t,n)=>t+n,0);
   return kind==='doughnut'?(cfg.settings.rowNone&&none>0?sum('Sans réponse',none,pct(none,rows.length)):'')+(cfg.settings.rowTotal?sum('Total',rows.length,pct(rows.length,rows.length)):''):cfg.settings.rowTotal?sum('Nombre total de répondants',rows.length,''):''})()}</table></div>`;
  out.append(d);let c;const sel=$('select',d);sel.value=kind;
  const draw=()=>{c?.destroy();const round=['pie','doughnut'].includes(sel.value),line=sel.value==='line';
   c=new Chart($('canvas',d),{plugins:[valuesPlugin],type:sel.value,data:{labels:labels.map(l=>l.length>30?l.slice(0,29)+'…':l),datasets:[{label:'Effectif',data,backgroundColor:line?colors[0]:colors,borderColor:line?colors[0]:'#fff'}]},
   options:{maintainAspectRatio:false,animation:false,plugins:{legend:{display:round}},scales:round?{}:{y:{beginAtZero:true,ticks:{precision:0}}}}});charts.push(c)};
  draw();sel.onchange=draw;
  $('button',d).onclick=e=>chooseFormat([d],title,e.currentTarget)}
 function textBlock(title,list){const d=document.createElement('div');d.className='card';d.innerHTML=`<h3>${esc(title)}</h3>${list.length?`<ul>${list.map(t=>`<li><p>${esc(t)}</p></li>`).join('')}</ul>`:'<p>Aucune réponse.</p>'}`;out.append(d)}
 let last;
 qs.filter(x=>scope==='all'||(scope[0]==='s'?x.sec===secs[+scope.slice(1)]:x.q.id===scope.slice(1))).forEach(({q,sec})=>{
  if(sec&&sec!==last){out.insertAdjacentHTML('beforeend',`<h2>${esc(sec)}</h2>`);last=sec}
  const title=nums.get(q.id),answers=rows.map(r=>r.answers[q.id]).filter(Boolean);
  if(['single','multi','scale'].includes(q.type)){
   const labels=q.type==='scale'?['1','2','3','4','5']:q.options;
   block(title,labels,labels.map(o=>answers.filter(a=>[].concat(a.v).includes(o)).length),q.type==='single'?'doughnut':'bar');
   if(q.suboptions?.length)block(`${title} - ${q.sublabel}`,q.suboptions,q.suboptions.map(o=>answers.filter(a=>a.s?.includes(o)).length),'bar');
   const p=answers.map(a=>a.p).filter(Boolean);if(p.length)textBlock(`${title} - précisions`,p);
  }else textBlock(title,answers.map(val).filter(Boolean))});
 $('#png').onclick=e=>{const cards=$$('.card',out).filter(d=>$('canvas',d));
  cards.length?chooseFormat(cards,`graphiques-${f.id}`,e.currentTarget):alert('Aucun graphique dans cette sélection (questions à réponse libre).')};
 if(scope==='all'){const days={};rows.forEach(r=>{const k=r.date.slice(0,10);days[k]=(days[k]||0)+1});
  out.insertAdjacentHTML('beforeend','<h2>Suivi de la collecte</h2>');block('Réponses reçues par jour',Object.keys(days),Object.values(days),'line')}}
async function save(){try{await call('save',cfg);$('.msg').textContent='Modifications enregistrées.'}catch(e){$('.msg').textContent=e.message}}
function bind(obj,el){$$('[data-k]',el).forEach(i=>i.oninput=()=>{const k=i.dataset.k;obj[k]=i.type==='checkbox'?i.checked:['options','suboptions'].includes(k)?i.value.split('\n').map(s=>s.trim()).filter(Boolean):i.value})}
const inp=(o,k,l,type='text')=>type==='checkbox'?`<label><input type="checkbox" data-k="${k}" ${o[k]?'checked':''}>${l}</label>`:`<p>${l}</p><input type="${type}" data-k="${k}" value="${esc(o[k])}">`;
const bar='<div class="row"><button id="save">Enregistrer</button><span class="msg" role="status"></span></div>';
function settings(){const s=cfg.settings;
 $('#view').innerHTML=`<div class="card">${inp(s,'title','Titre')}<p>Texte d’accueil</p><textarea data-k="intro">${esc(s.intro)}</textarea>
 ${inp(s,'emailRequired','Obliger l’adresse e-mail pour répondre (sinon l’anonymat est permis)','checkbox')}<label><input type="checkbox" data-k="pngTitle" ${s.pngTitle!==false?'checked':''}>Inclure le titre de la question dans les images de graphiques téléchargées</label>
 ${inp(s,'chartValues','Afficher les valeurs sur les graphiques (ex. 5 (62,5 %))','checkbox')}${inp(s,'rowNone','Ajouter la ligne « Sans réponse » dans les tableaux des graphiques (choix unique)','checkbox')}${inp(s,'rowTotal','Ajouter la ligne « Total » dans les tableaux des graphiques','checkbox')}
 ${inp(s,'proposeNext','Proposer le questionnaire suivant après l’envoi','checkbox')}
 <p>Parcours</p><select data-k="mode"><option value="choix">Le répondant choisit son profil</option><option value="suite" ${s.mode==='suite'?'selected':''}>Les questionnaires s’enchaînent dans l’ordre</option></select>
 ${inp(s,'deadline','Date limite (vide : aucune)','date')}</div>${bar}`;
 bind(s,$('#view'));$('#save').onclick=save}
function editor(f){const v=$('#view');
 v.innerHTML=`<div class="card" id="meta">${inp(f,'name','Nom du profil')}${inp(f,'open','Questionnaire ouvert aux réponses','checkbox')}<button class="danger" id="delf">Supprimer ce questionnaire</button></div>
 ${f.questions.map((q,i)=>`<details class="card" data-i="${i}" ${q.fresh?'open':''}><summary>${esc(numbers(f).get(q.id))}</summary>${inp(q,'section','Titre de section placé avant (facultatif)')}${inp(q,'label','Question')}
 <p>Type</p><select data-k="type">${Object.entries(types).map(([k,l])=>`<option value="${k}" ${q.type===k?'selected':''}>${l}</option>`).join('')}</select>
 <p>Options des choix (une par ligne)</p><textarea data-k="options">${esc((q.options||[]).join('\n'))}</textarea>
 ${inp(q,'precision','Libellé du champ « Précisez » (vide : aucun)')}${inp(q,'when','Afficher ce champ seulement pour l’option (vide : toute réponse)')}${inp(q,'precision2','Libellé d’un second champ texte (vide : aucun)')}${inp(q,'sublabel','Sous-question à cocher : libellé')}<p>Sous-question : cases à cocher (une par ligne)</p><textarea data-k="suboptions">${esc((q.suboptions||[]).join('\n'))}</textarea>${inp(q,'required','Réponse obligatoire','checkbox')}${inp(q,'ident','Champ d’identité (non numéroté, sans graphique)','checkbox')}${inp(q,'today','Date : préremplir avec la date du jour','checkbox')}
 <div class="row"><button class="alt" data-m="-1">Monter</button><button class="alt" data-m="1">Descendre</button><button class="alt" data-m="copy">Dupliquer</button><button class="danger" data-m="del">Supprimer</button></div></details>`).join('')}
 <button class="alt" id="add">Ajouter une question</button>${bar}`;
 bind(f,$('#meta'));
 $$('details',v).forEach(d=>{const i=+d.dataset.i,q=f.questions[i];delete q.fresh;bind(q,d);
  $$('[data-m]',d).forEach(b=>b.onclick=()=>{const m=b.dataset.m,l=f.questions;
   if(m==='del'){if(!confirm('Supprimer cette question ?'))return;l.splice(i,1)}
   else if(m==='copy')l.splice(i+1,0,{...structuredClone(q),id:uid(),fresh:true});
   else{const j=i+ +m;if(j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]]}
   editor(f)})});
 $('#add').onclick=()=>{f.questions.push({id:uid(),label:'Nouvelle question',type:'text',options:[],required:false,fresh:true});editor(f)};
 $('#delf').onclick=async()=>{if(!confirm('Supprimer ce questionnaire ? Exportez d’abord ses réponses.'))return;cfg.questionnaires.splice(cur,1);await save();render()};
 $('#save').onclick=()=>{if(f.questions.some(q=>['single','multi'].includes(q.type)&&!q.options?.length))return $('.msg').textContent='Chaque question à choix doit avoir des options.';save()}}
login();
