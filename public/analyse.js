const COLORS=['#0f6b4f','#f2c230','#2a62ad','#b3362c','#7a5aa6','#e07b39','#3aa6a0','#777777'];
/* Image complète : titre, graphique avec légende, tableau */
function figure(card){
 const W=1000,o=document.createElement('canvas'),x=o.getContext('2d'),src=$('canvas',card);
 const font=(b,s=17)=>x.font=`${b?'bold ':''}${s}px sans-serif`;
 const wrap=(t,w)=>{const l=[''];t.split(' ').forEach(m=>{const s=(l.at(-1)+' '+m).trim();x.measureText(s).width>w&&l.at(-1)?l.push(m):l[l.length-1]=s});return l};
 font(true,20);const title=cfg.settings.pngTitle===false?[]:wrap($('h3',card).textContent,W-40);
 const cols=[20,640,800,980],line=$('select',card).value==='line';
 const trs=$$('tr',card).map((tr,i)=>{const c=[...tr.cells].map(t=>t.textContent),bold=!i||tr.className==='sum';font(bold);const l=wrap(c[0],570);return{c,l,bold,head:!i,sum:tr.className==='sum',h:l.length*22+16}});
 const w=Math.min(W-40,src.clientWidth),h=w*src.clientHeight/src.clientWidth;
 let y=title.length?title.length*26+20:10;
 o.width=W;o.height=y+h+24+trs.reduce((s,r)=>s+r.h,0)+16;
 x.fillStyle='#fff';x.fillRect(0,0,W,o.height);
 x.fillStyle='#14251f';font(true,20);title.forEach((t,i)=>x.fillText(t,20,30+i*26));
 x.drawImage(src,(W-w)/2,y,w,h);y+=h+24;
 x.strokeStyle='#9fb0a9';x.lineWidth=1;
 trs.forEach((r,i)=>{
  if(r.head||r.sum){x.fillStyle=r.head?'#dce8e3':'#f3f6f4';x.fillRect(20,y,960,r.h)}
  [0,1,2].forEach(k=>x.strokeRect(cols[k],y,cols[k+1]-cols[k],r.h));
  x.fillStyle='#14251f';font(r.bold);x.textAlign='left';r.l.forEach((t,j)=>x.fillText(t,58,y+25+j*22));
  x.textAlign='center';x.fillText(r.c[1],720,y+r.h/2+6);x.fillText(r.c[2],890,y+r.h/2+6);x.textAlign='left';
  if(!r.head&&!r.sum){x.fillStyle=COLORS[line?0:(i-1)%COLORS.length];x.fillRect(32,y+r.h/2-8,16,16)}
  y+=r.h});
 return o}
function savePng(cards,name){
 const figs=cards.map(figure),o=document.createElement('canvas');
 o.width=1000;o.height=figs.reduce((s,f)=>s+f.height+20,0);
 const x=o.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,o.width,o.height);
 let y=0;figs.forEach(f=>{x.drawImage(f,0,y);y+=f.height+20});
 download(name.replace(/[\\/:*?"<>|]/g,'').slice(0,60)+'.png',o.toDataURL())}

/* Propositions de recommandations : [mot clé de la question, texte] */
const RECOS=[
 [/effectifs/,'Évaluer les besoins en personnel par service, puis planifier les affectations, les recrutements et le renforcement des compétences.'],
 [/moyens matériels/,'Recenser les besoins matériels et établir un plan d’équipement avec des priorités et un calendrier.'],
 [/ordre de mission/,'Délivrer systématiquement l’ordre de mission avant le démarrage des travaux de contrôle.'],
 [/objectifs annuels/,'Fixer chaque année des objectifs écrits et mesurables, communiqués aux agents.'],
 [/tableau de suivi/,'Mettre en place un tableau de suivi actualisé à une fréquence définie.'],
 [/dispositif d’évaluation/,'Formaliser un dispositif d’évaluation avec des critères et un calendrier connus de tous.'],
 [/outils de gestion/,'Doter les responsables d’outils communs d’évaluation (fiches, grilles, tableaux de bord).'],
 [/formations professionnelles/,'Établir un plan de formation annuel fondé sur les besoins des agents.'],
 [/pris en compte/,'Préciser comment les résultats de l’évaluation comptent dans les décisions de carrière.'],
 [/récompense/,'Définir des mécanismes de reconnaissance fondés sur des critères transparents.'],
 [/accompagnement ou de sanction/,'Prévoir un accompagnement gradué (entretien, formation) avant toute mesure disciplinaire.'],
 [/véritable levier/,'Réviser le système d’évaluation en associant les évaluateurs et les évalués.'],
 [/niveau de réalisation/,'Analyser les causes des écarts et réviser les objectifs ou les moyens en conséquence.']];
const pct=(n,d)=>d?(n*100/d).toFixed(1).replace('.',',')+' %':'0 %';
const filled=a=>a&&[].concat(a.v).join('').trim()!=='';
function analyse(q){
 const ans=rows.map(r=>r.answers[q.id]).filter(filled),n=ans.length,none=rows.length-n;
 if(!n)return{dist:[],text:'Aucune réponse à cette question : aucune interprétation possible.',reco:''};
 const miss=none?` ${none} répondant(s) (${pct(none,rows.length)}) n’ont pas répondu.`:'';
 const small=n<10?' Le nombre de réponses étant faible, ces résultats sont à interpréter avec prudence.':'';
 if(!['single','multi','scale'].includes(q.type))return{dist:[],text:`${n} réponse(s) libre(s). À analyser à partir des textes (onglet Graphiques).${miss}`,reco:''};
 const labels=q.type==='scale'?['1','2','3','4','5']:q.options;
 const dist=labels.map(l=>[l,ans.filter(a=>[].concat(a.v).includes(l)).length]);
 const top=[...dist].sort((a,b)=>b[1]-a[1]),show=([l,c])=>`« ${l} » (${c} sur ${n}, soit ${pct(c,n)})`;
 let text=q.type==='multi'?`Réponses les plus citées : ${top.filter(d=>d[1]).slice(0,3).map(show).join(', ')}.`
  :top[0][1]===top[1]?.[1]?`Les avis sont partagés à égalité entre ${top.filter(d=>d[1]===top[0][1]).map(show).join(' et ')}.`
  :`${top[0][1]*2>n?'La majorité des répondants':'La réponse la plus fréquente est'} ${top[0][1]*2>n?'a choisi ':''}${show(top[0])}.${top[1]?.[1]?` Vient ensuite ${show(top[1])}.`:''}`;
 if(q.suboptions?.length){const s=q.suboptions.map(o=>[o,ans.filter(a=>a.s?.includes(o)).length]).filter(d=>d[1]).sort((a,b)=>b[1]-a[1]).slice(0,3);if(s.length)text+=` Précisions les plus citées : ${s.map(d=>`« ${d[0]} » (${d[1]})`).join(', ')}.`}
 const weak=ans.filter(a=>/^(Non|Partiellement|Occasionnellement|Objectifs (non|partiellement))/.test(a.v)).length;
 const reco=weak/n>=.3&&RECOS.find(r=>r[0].test(q.label))?.[1]||'';
 return{dist,n,text:text+miss+small,reco}}

async function synthese(f){
 const v=$('#view');let saved;
 try{saved=await call('analyses',null,'&q='+f.id)}catch(e){return v.textContent=e.message}
 const nums=numbers(f),list=f.questions.filter(q=>!q.ident).map(q=>{const a=analyse(q);return{q,a,t:saved[q.id]?.text??a.text,r:saved[q.id]?.reco??a.reco}});
 v.innerHTML=`<p><b>${rows.length}</b> réponse(s). Les textes proposés sont générés automatiquement à partir des chiffres : relisez-les et complétez-les.</p>
 <div class="row noprint"><button id="keep">Enregistrer mes textes</button><button class="alt" id="pdf">Imprimer / PDF</button><span class="msg" role="status"></span></div><h2>Résultats et interprétations – ${esc(f.name)}</h2>
 ${list.map(({q,a,t,r},i)=>`<div class="card" data-i="${i}"><h3>${esc(nums.get(q.id))}</h3>${a.dist.length?`<div class="scroll"><table><tr><th>Réponse</th><th>Effectif</th><th>%</th></tr>${a.dist.map(([l,c])=>`<tr><td>${esc(l)}</td><td>${c}</td><td>${pct(c,a.n)}</td></tr>`).join('')}</table></div>`:''}
  <p><b>Interprétation</b></p><textarea data-f="text">${esc(t)}</textarea><p><b>Recommandation / perspective d’amélioration</b></p><textarea data-f="reco" placeholder="À compléter si nécessaire">${esc(r)}</textarea></div>`).join('')}
 <div class="card"><h2>Perspectives et recommandations</h2><ul id="all"></ul></div>`;
 const read=(i,k)=>$(`[data-i="${i}"] [data-f="${k}"]`,v).value.trim();
 const summary=()=>$('#all').innerHTML=list.map((x,i)=>read(i,'reco')?`<li>${esc(read(i,'reco'))} <i>(question ${esc(nums.get(x.q.id).split('.')[0])})</i></li>`:'').join('')||'<li>Aucune recommandation pour le moment.</li>';
 summary();v.oninput=summary;
 $('#keep').onclick=async()=>{const data={...saved};
  list.forEach((x,i)=>{const e={};for(const k of['text','reco']){const val=read(i,k);if(val!==(k==='text'?x.a.text:x.a.reco))e[k]=val}
   if(Object.keys(e).length)data[x.q.id]=e;else delete data[x.q.id]});
  try{await call('analyses',data,'&q='+f.id);saved=data;$('.msg').textContent='Textes enregistrés.'}catch(e){$('.msg').textContent=e.message}};
 $('#pdf').onclick=()=>{$$('textarea',v).forEach(t=>{t.style.height='auto';t.style.height=t.scrollHeight+4+'px'});print()}}

async function nonReponses(){
 const v=$('#view'),fs=cfg.questionnaires;let all;
 try{all=await Promise.all(fs.map(f=>call('responses',null,'&q='+f.id)))}catch(e){return v.textContent=e.message}
 const qs=new Map();fs.forEach(f=>{let n=0;f.questions.filter(q=>!q.ident).forEach(q=>{n++;if(!qs.has(q.id))qs.set(q.id,`${n}. ${q.label}`)})});
 const count=(i,id)=>all[i].filter(r=>!filled(r.answers[id])).length;
 const cell=(i,id)=>!fs[i].questions.some(q=>q.id===id)||!all[i].length?'–':`${count(i,id)} (${pct(count(i,id),all[i].length)})`;
 const total=fs.map((f,i)=>{const q=f.questions.filter(q=>!q.ident),miss=q.reduce((s,x)=>s+count(i,x.id),0),max=q.length*all[i].length;return max?`${miss} sur ${max} (${pct(miss,max)})`:'–'});
 const data=[['Question',...fs.map((f,i)=>`${f.name} (${all[i].length} répondant(s))`)],...[...qs].map(([id,l])=>[l,...fs.map((f,i)=>cell(i,id))]),['Total des questions sans réponse',...total]];
 v.innerHTML=`<h2>Questions sans réponse</h2><p>Nombre de répondants n’ayant pas répondu, et pourcentage, pour chaque questionnaire.</p><div class="row noprint"><button id="csv">Exporter pour Excel (CSV)</button><button class="alt" id="pdf">Imprimer / PDF</button></div>
 <div class="scroll"><table>${data.map((r,i)=>`<tr>${r.map(c=>i?`<td>${esc(c)}</td>`:`<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table></div>`;
 $('#csv').onclick=()=>download('non-reponses.csv',csv(data),'text/csv');$('#pdf').onclick=()=>print()}
