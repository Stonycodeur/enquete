import http from 'node:http';
import fs from 'node:fs/promises';
const {default:handler}=await import('./api/index.js');
const local=process.argv.includes('--local'),port=process.env.PORT||3000;
const types={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml'};
const pages={'/':'index.html','/admin':'admin.html','/admin/':'admin.html'};
const files=['index.html','admin.html','style.css','common.js','app.js','admin.js','export.js','analyse.js','favicon.svg'];
const server=http.createServer(async(req,res)=>{
 const p=req.url.split('?')[0];
 if(p==='/api')return handler(req,res);
 const name=pages[p]||p.slice(1);
 if(!files.includes(name)){res.statusCode=404;return res.end('Page introuvable')}
 res.setHeader('Content-Type',types[name.split('.').pop()]+';charset=utf-8');
 res.end(await fs.readFile(new URL('./public/'+name,import.meta.url)));
});
server.listen(port,local?'127.0.0.1':undefined,()=>console.log(local?`http://localhost:${port}  (admin : /admin, mot de passe : ${process.env.ADMIN_PASSWORD||'admin'})`:'Serveur démarré'));
