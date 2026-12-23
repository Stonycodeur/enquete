import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import mysql from 'mysql2/promise';
import seed from '../lib/seed.js';
const local=process.argv.includes('--local');
const root=path.resolve(process.env.DATA_DIR||'donnees');
const file=k=>path.join(root,k);
const files={
 async write(k,v){await fs.mkdir(path.dirname(file(k)),{recursive:true});await fs.writeFile(file(k),JSON.stringify(v))},
 async read(k){try{return JSON.parse(await fs.readFile(file(k),'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw e}},
 async all(prefix){let n=[];try{n=await fs.readdir(file(prefix))}catch(e){if(e.code!=='ENOENT')throw e}return Promise.all(n.sort().map(f=>this.read(prefix+f)))},
 async remove(k){await fs.rm(file(k),{force:true})}
};
let pool,ready;
async function sql(q,params=[]){
 pool??=mysql.createPool({host:process.env.DB_HOST,port:+process.env.DB_PORT||3306,user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME,charset:'utf8mb4',connectionLimit:2,maxIdle:1,idleTimeout:30000,enableKeepAlive:true,connectTimeout:10000});
 ready??=pool.query('CREATE TABLE IF NOT EXISTS stockage (cle VARCHAR(190) PRIMARY KEY, valeur LONGTEXT NOT NULL) CHARACTER SET utf8mb4').catch(e=>{ready=undefined;throw e});
 await ready;return (await pool.query(q,params))[0]}
const db={
 async write(k,v){await sql('REPLACE INTO stockage (cle,valeur) VALUES (?,?)',[k,JSON.stringify(v)])},
 async read(k){const r=await sql('SELECT valeur FROM stockage WHERE cle=?',[k]);return r[0]?JSON.parse(r[0].valeur):null},
 async all(prefix){return (await sql('SELECT valeur FROM stockage WHERE LEFT(cle,?)=? ORDER BY cle',[prefix.length,prefix])).map(r=>JSON.parse(r.valeur))},
 async remove(k){await sql('DELETE FROM stockage WHERE cle=?',[k])}
};
const missing={write(){throw Error('Base de données non configurée')}};
const store=process.env.DB_HOST?db:local?files:{...missing,read:missing.write,all:missing.write,remove:missing.write};
function merge(cfg){
 for(const f of cfg.questionnaires){const out=[];
  for(const q of f.questions){const prev=out.at(-1);
   if(prev?.precision&&q.label.startsWith('Comment ces manquements'))prev.precision2=q.label;
   else if(prev?.type==='single'&&q.type==='multi'&&/^Si oui, les?quel/i.test(q.label))Object.assign(prev,{sublabel:q.label,suboptions:q.options,when:'Oui',precision:'Autres : précisez'});
   else out.push({...q})}
  f.questions=out}
 return cfg}
const config=async()=>merge(structuredClone(await store.read('config.json')||seed));
const safe=s=>/^[\w-]+$/.test(s||'');
const hash=s=>crypto.createHash('sha256').update(String(s)).digest();
export default async function handler(req,res){
 const send=(code,data)=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(data))};
 try{
  const url=new URL(req.url,'http://x'),a=url.searchParams.get('a'),qid=url.searchParams.get('q');
  let body=req.body;
  if(body===undefined&&req.method==='POST'){let s='';for await(const c of req){s+=c;if(s.length>1e6)return send(413,{error:'Envoi trop volumineux'})}body=s?JSON.parse(s):{}}
  if(typeof body==='string')body=JSON.parse(body);
  if(a==='config')return send(200,await config());
  if(a==='submit'&&req.method==='POST'){
   const cfg=await config(),f=cfg.questionnaires.find(x=>x.id===body.qid),s=cfg.settings;
   if(!f||!f.open||(s.deadline&&new Date().toISOString().slice(0,10)>s.deadline))return send(403,{error:'Ce questionnaire est fermé.'});
   const email=String(body.email||'').trim().slice(0,200);
   if((s.emailRequired&&!email)||(email&&!/^\S+@\S+\.\S+$/.test(email)))return send(400,{error:'Adresse e-mail valide requise.'});
   const answers={};
   for(const q of f.questions){
    const x=body.answers?.[q.id]||{};
    const v=Array.isArray(x.v)?x.v.map(String).slice(0,50):String(x.v??'').slice(0,5000),shown=!q.when||[].concat(v).includes(q.when);
    const s2=shown&&q.suboptions?.length&&Array.isArray(x.s)?x.s.map(String).filter(o=>q.suboptions.includes(o)):[];
    if(shown&&v.length&&q.suboptions?.length&&!s2.length)return send(400,{error:'Cochez au moins un choix : '+q.sublabel});
    let p=String(x.p||'').slice(0,5000);const p2=String(x.p2||'').slice(0,5000);
    if(p2)p=(p?q.precision+' '+p+'\n':'')+q.precision2+' '+p2;
    if(q.required&&!v.length)return send(400,{error:'Réponse obligatoire : '+q.label});
    if(v.length||p)answers[q.id]={label:q.label,v,p,...(s2.length?{s:s2}:{})};
   }
   if(!f.questions.some(q=>!q.today&&answers[q.id]))return send(400,{error:'Le questionnaire est vide.'});
   const id=Date.now()+'-'+crypto.randomBytes(4).toString('hex');
   await store.write(`reponses/${f.id}/${id}.json`,{id,date:new Date().toISOString(),email,answers});
   return send(200,{ok:true});
  }
  const pass=process.env.ADMIN_PASSWORD||(local?'admin':'');
  if(!pass)return send(500,{error:'Définissez ADMIN_PASSWORD dans les variables d’environnement.'});
  if(!crypto.timingSafeEqual(hash(pass),hash(decodeURIComponent(req.headers['x-admin']||''))))return send(401,{error:'Mot de passe incorrect'});
  if(a==='save'&&req.method==='POST'){
   if(!body.settings||!Array.isArray(body.questionnaires)||!body.questionnaires.every(f=>safe(f.id)))return send(400,{error:'Configuration invalide'});
   await store.write('config.json',body);return send(200,{ok:true});
  }
  if(!safe(qid))return send(400,{error:'Questionnaire inconnu'});
  if(a==='analyses'){
   const key=`analyses/${qid}.json`;
   if(req.method==='POST'){await store.write(key,body);return send(200,{ok:true})}
   return send(200,await store.read(key)||{});
  }
  if(a==='responses'){
   return send(200,(await store.all(`reponses/${qid}/`)).filter(Boolean));
  }
  const id=url.searchParams.get('id');
  if(a==='delete'&&req.method==='POST'&&safe(id)){await store.remove(`reponses/${qid}/${id}.json`);return send(200,{ok:true})}
  send(404,{error:'Action inconnue'});
 }catch(e){console.error(e);send(500,{error:'Erreur du serveur. Réessayez.'})}
}
