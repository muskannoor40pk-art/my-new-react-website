import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {tables} from './schema.js'
const db=new DatabaseSync('data.db')
db.exec('PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS auth(id INTEGER PRIMARY KEY,salt TEXT,hash TEXT)')
for(const t of tables){
 db.exec(`CREATE TABLE IF NOT EXISTS ${t.key}(id INTEGER PRIMARY KEY,created_at TEXT DEFAULT CURRENT_TIMESTAMP)`)
 const have=db.prepare(`PRAGMA table_info(${t.key})`).all().map(c=>c.name)
 for(const f of t.fields) if(!have.includes(f.name))
  db.exec(`ALTER TABLE ${t.key} ADD COLUMN "${f.name}" ${f.type==='ref'?`INTEGER REFERENCES ${f.ref}(id) ON DELETE SET NULL`:f.type==='number'?'REAL':'TEXT'}`)
}
const sessions=new Set()
const hash=(p,s)=>crypto.scryptSync(p,s,64).toString('hex')
const fail=(msg,code=400)=>{throw Object.assign(Error(msg),{code})}
async function body(req){let s='';for await(const c of req){s+=c;if(s.length>1e6)fail('Too large',413)}return JSON.parse(s||'{}')}
async function api(req,url){
 const [,,name,id]=url.split('/'), user=db.prepare('SELECT * FROM auth').get()
 if(name==='status')return{setup:!user}
 if(name==='login'){
  const {password=''}=await body(req)
  if(!user){if(password.length<8)fail('Use at least 8 characters');const s=crypto.randomBytes(16).toString('hex');db.prepare('INSERT INTO auth(salt,hash) VALUES(?,?)').run(s,hash(password,s))}
  else if(hash(password,user.salt)!==user.hash){await new Promise(r=>setTimeout(r,800));fail('Wrong password',401)}
  const token=crypto.randomUUID();sessions.add(token);return{token}
 }
 if(!sessions.has(req.headers.authorization))fail('Please sign in',401)
 const t=tables.find(x=>x.key===name)||fail('Not found',404)
 if(req.method==='GET')return db.prepare(`SELECT * FROM ${t.key} ORDER BY id DESC`).all()
 if(req.method==='DELETE'){db.prepare(`DELETE FROM ${t.key} WHERE id=?`).run(+id);return{}}
 const d=await body(req)
 const vals=t.fields.map(f=>{const v=d[f.name]??'';if(v==='')return null
  if(f.type==='number'||f.type==='ref'){if(!Number.isFinite(+v)||+v<0)fail(f.name+' must be a positive number');return +v}
  if(f.options&&!f.options.includes(v))fail('Invalid '+f.name);return String(v)})
 if(vals[0]===null)fail(t.fields[0].name+' is required')
 if(t.key==='leads'&&(d.email||d.phone)&&db.prepare('SELECT 1 FROM leads WHERE id!=? AND ((email!=\'\' AND lower(email)=lower(?)) OR phone=?)').get(+id||0,d.email||null,d.phone||null))fail('Duplicate lead: this email or phone already exists')
 const cols=t.fields.map(f=>`"${f.name}"`)
 if(req.method==='PUT')db.prepare(`UPDATE ${t.key} SET ${cols.map(c=>c+'=?')} WHERE id=?`).run(...vals,+id)
 else db.prepare(`INSERT INTO ${t.key}(${cols}) VALUES(${cols.map(()=>'?')})`).run(...vals)
 return{}
}
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html'}
http.createServer(async(req,res)=>{
 const url=req.url.split('?')[0]
 if(url.startsWith('/api/')){
  try{const out=await api(req,url);res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(out))}
  catch(e){res.writeHead(e.code>=400?e.code:400,{'content-type':'application/json'});res.end(JSON.stringify({error:e.message}))}
  return
 }
 const root=path.resolve('dist');let file=path.join(root,url)
 if(!file.startsWith(root)||!fs.existsSync(file)||fs.statSync(file).isDirectory())file=path.join(root,'index.html')
 if(!fs.existsSync(file))return res.end('Run: npm run build')
 res.writeHead(200,{'content-type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res)
}).listen(4000,'127.0.0.1',()=>console.log('Open http://localhost:4000'))
