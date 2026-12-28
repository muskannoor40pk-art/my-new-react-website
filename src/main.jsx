import React,{useState,useEffect,useCallback} from 'react'
import {createRoot} from 'react-dom/client'
import {modules,tables} from '../schema.js'
import './style.css'
const api=async(u,method='GET',data)=>{const r=await fetch('/api/'+u,{method,headers:{authorization:sessionStorage.token||''},body:data&&JSON.stringify(data)});const j=await r.json()
 if(r.status===401&&u!=='login'){delete sessionStorage.token;location.reload()}
 if(!r.ok)throw Error(j.error);return j}
const nice=s=>(s[0].toUpperCase()+s.slice(1)).replaceAll('_',' ')
const money=n=>'Rs '+Math.round(n).toLocaleString()
const today=()=>new Date().toLocaleDateString('en-CA')

function Login({done}){
 const [p,setP]=useState(''),[err,setErr]=useState(''),[setup,setS]=useState(false)
 useEffect(()=>{api('status').then(r=>setS(r.setup))},[])
 return <form className="login" onSubmit={async e=>{e.preventDefault();try{sessionStorage.token=(await api('login','POST',{password:p})).token;done()}catch(x){setErr(x.message)}}}>
  <h1>Muskan Noor Operations</h1><label>{setup?'Create a password (8+ characters)':'Password'}<input type="password" value={p} onChange={e=>setP(e.target.value)} autoFocus/></label>
  <button>{setup?'Create password':'Sign in'}</button><p className="err">{err}</p></form>
}

function Table({t}){
 const [rows,setRows]=useState([]),[refs,setRefs]=useState({}),[q,setQ]=useState(''),[status,setSt]=useState(''),[sort,setSort]=useState(['id',-1]),[edit,setEdit]=useState(null),[msg,setMsg]=useState('')
 const load=useCallback(()=>api(t.key).then(setRows),[t])
 useEffect(()=>{load();t.fields.filter(f=>f.ref).forEach(f=>api(f.ref).then(r=>setRefs(o=>({...o,[f.name]:r}))))},[load])
 const show=(r,f)=>f.ref?(()=>{const x=refs[f.name]?.find(x=>x.id===r[f.name]);return x?.name||x?.title||''})():r[f.name]??''
 const sf=t.fields.find(f=>['status','type','payment'].includes(f.name))
 const list=rows.filter(r=>(!status||r[sf.name]===status)&&t.fields.map(f=>show(r,f)).join(' ').toLowerCase().includes(q.toLowerCase()))
  .sort((a,b)=>sort[1]*String(a[sort[0]]??'').localeCompare(String(b[sort[0]]??''),undefined,{numeric:true}))
 const save=async e=>{e.preventDefault();try{await api(t.key+(edit.id?'/'+edit.id:''),edit.id?'PUT':'POST',edit);setEdit(null);setMsg('Saved');load()}catch(x){setMsg(x.message)}}
 const csv=()=>{const cell=v=>`"${String(v).replace(/^[=+\-@]/,"'$&").replaceAll('"','""')}"`
  const text=[t.fields.map(f=>cell(f.name)),...list.map(r=>t.fields.map(f=>cell(show(r,f))))].join('\n')
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv'}));a.download=t.key+'.csv';a.click()}
 const cols=t.fields.filter(f=>f.type!=='long').slice(0,6)
 return <>
  <div className="bar"><input placeholder={'Search '+t.label.toLowerCase()} value={q} onChange={e=>setQ(e.target.value)}/>
   {sf&&<select value={status} onChange={e=>setSt(e.target.value)}><option value="">All</option>{sf.options.map(o=><option key={o}>{o}</option>)}</select>}
   <button onClick={()=>{setMsg('');setEdit(Object.fromEntries(t.fields.filter(f=>f.options).map(f=>[f.name,f.options[0]])))}}>Add record</button>
   <button className="ghost" onClick={csv}>Export CSV</button><button className="ghost" onClick={()=>print()}>Print / PDF</button></div>
  <p role="status">{!edit&&msg}</p>
  <div className="scroll"><table><thead><tr>{cols.map(f=><th key={f.name} onClick={()=>setSort([f.name,sort[0]===f.name?-sort[1]:1])}>{nice(f.name)}</th>)}<th/></tr></thead>
   <tbody>{list.map(r=><tr key={r.id}>{cols.map(f=><td key={f.name}>{show(r,f)}</td>)}<td><button className="ghost" onClick={()=>{setMsg('');setEdit(r)}}>Edit</button> <button className="ghost" onClick={async()=>{if(confirm('Delete this record permanently?')){await api(t.key+'/'+r.id,'DELETE');load()}}}>Delete</button></td></tr>)}</tbody></table>
   {!list.length&&<p>No records to show. Use “Add record” to create one.</p>}</div>
  {edit&&<div className="overlay"><form className="modal" onSubmit={save}><h2>{edit.id?'Edit record':'Add record'}</h2>
   {t.fields.map((f,i)=>{const p={value:edit[f.name]??'',required:i===0,onChange:e=>setEdit({...edit,[f.name]:e.target.value})}
    return <label key={f.name}>{nice(f.name)}{f.options?<select {...p}>{f.options.map(o=><option key={o}>{o}</option>)}</select>:f.ref?<select {...p}><option value="">None</option>{refs[f.name]?.map(x=><option key={x.id} value={x.id}>{x.name||x.title}</option>)}</select>:f.type==='long'?<textarea {...p}/>:<input type={f.type} min="0" step="any" {...p}/>}</label>})}
   <p className="err">{msg}</p><button>Save record</button> <button type="button" className="ghost" onClick={()=>setEdit(null)}>Cancel</button></form></div>}
 </>
}

function Dashboard(){
 const [d,setD]=useState()
 useEffect(()=>{Promise.all(tables.map(t=>api(t.key).then(r=>[t.key,r]))).then(x=>setD(Object.fromEntries(x)))},[])
 if(!d)return <p>Loading…</p>
 const sum=(type,pay,month='')=>d.finance.filter(x=>x.type===type&&x.payment===pay&&(x.date||'').startsWith(month)).reduce((a,x)=>a+x.amount,0)
 const month=today().slice(0,7), inc=sum('Income','Paid',month), exp=sum('Expense','Paid',month)
 const cards=[['Total leads',d.leads.length],['Active clients',d.clients.filter(x=>x.status==='Active').length],['Running projects',d.projects.filter(x=>x.status==='In Progress').length],['Completed projects',d.projects.filter(x=>x.status==='Completed').length],['Pending tasks',d.tasks.filter(x=>x.status!=='Completed').length],['Income this month',money(inc)],['Expenses this month',money(exp)],['Profit this month',money(inc-exp)],['Total profit',money(sum('Income','Paid')-sum('Expense','Paid'))],['Pending receivables',money(sum('Income','Pending'))]]
 const months=[...Array(6)].map((_,i)=>{const x=new Date();x.setDate(1);x.setMonth(x.getMonth()-5+i);return x.toLocaleDateString('en-CA').slice(0,7)})
 const max=Math.max(1,...months.flatMap(m=>[sum('Income','Paid',m),sum('Expense','Paid',m)]))
 const due=[...d.tasks.filter(x=>x.status!=='Completed').map(x=>[x.due_date,'Task',x.title]),...d.projects.filter(x=>!['Completed','Cancelled'].includes(x.status)).map(x=>[x.deadline,'Project',x.title]),...d.leads.filter(x=>!['Converted','Rejected'].includes(x.status)).map(x=>[x.follow_up,'Follow-up',x.name]),...d.subscriptions.map(x=>[x.renewal_date,'Renewal',x.name])].filter(x=>x[0]).sort().slice(0,10)
 return <><section className="profile-card"><div><strong>Muskan Noor</strong><a href="mailto:muskannoor40pk@gmail.com">muskannoor40pk@gmail.com</a></div></section>
  <div className="cards">{cards.map(([k,v])=><div key={k}><span>{k}</span><b>{v}</b></div>)}</div>
  <h2>Income (red) and expenses (black)</h2><div className="chart">{months.map(m=><div key={m}><section><i style={{height:sum('Income','Paid',m)/max*100+'%'}}/><i style={{height:sum('Expense','Paid',m)/max*100+'%'}}/></section>{m}</div>)}</div>
  <h2>Deadlines and reminders</h2><ul>{due.map((x,i)=><li key={i} className={x[0]<today()?'err':''}>{x[0]}, {x[1]}: {x[2]}</li>)}</ul></>
}

function App(){
 const [auth,setAuth]=useState(!!sessionStorage.token),[page,setPage]=useState(0),[tab,setTab]=useState(0),[open,setOpen]=useState(innerWidth>800)
 if(!auth)return <Login done={()=>setAuth(true)}/>
 const m=modules[page-1]
 const go=i=>{setPage(i);setTab(0);if(innerWidth<=800)setOpen(false)}
 return <div className={open?'app open':'app'}>
  <nav>{['Dashboard',...modules.map(x=>x[0])].map((n,i)=><button key={n} className={i===page?'on':''} onClick={()=>go(i)}>{n}</button>)}<button onClick={()=>{delete sessionStorage.token;location.reload()}}>Sign out</button></nav>
  <div className="shade" onClick={()=>setOpen(false)}/>
  <main><header><button onClick={()=>setOpen(!open)} aria-label="Menu">☰</button><h1>{m?m[0]:'Dashboard'}</h1></header>
   {m?.[1].length>1&&<div className="bar">{m[1].map((t,i)=><button key={t.key} className={i===tab?'':'ghost'} onClick={()=>setTab(i)}>{t.label}</button>)}</div>}
   {m?<Table key={m[1][tab].key} t={m[1][tab]}/>:<Dashboard/>}</main></div>
}
createRoot(document.getElementById('root')).render(<App/>)
