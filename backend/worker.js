const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,'0')).join('')
const random=()=>crypto.randomUUID().replaceAll('-','')
export default {async fetch(req,env){
 const url=new URL(req.url)
 if(url.pathname!='/family'){
  const file=url.pathname.slice(1)||'index.html'
  if(!Object.hasOwn(files,file))return new Response('404',{status:404})
  const type={html:'text/html; charset=utf-8',js:'application/javascript',png:'image/png',webmanifest:'application/manifest+json'}[file.split('.').pop()]
  return new Response(Uint8Array.from(atob(files[file]),c=>c.charCodeAt(0)),{headers:{'Content-Type':type,'Cache-Control':'no-cache'}})
 }
 if(req.method!=='POST'||req.headers.get('Origin')!==url.origin||!req.headers.get('Content-Type')?.includes('application/json'))return reply({},403)
 const raw=await req.text()
 if(raw.length>350000)return reply({},413)
 let p
 try{p=JSON.parse(raw)}catch{return reply({},400)}
 if(!p||typeof p.token!=="string"||!/^\w{32}$/.test(p.token||''))return reply({},400)
 const key=await hash(p.token),db=env.DB
 const sql=(q,...args)=>db.prepare(q).bind(...args)
 const name=String(p.name||'').trim().slice(0,36)
 const op=p.op
 if(op==='create'||op==='put'){
  if(!Array.isArray(p.rows)||!p.rows.every(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&[0,1,2,3,4].includes(x.k)&&typeof x.d==='string'&&(!x.d||/^\d{4}-\d\d-\d\d$/.test(x.d))&&[x.min,x.freq,x.q].every(v=>v==null||Number.isFinite(v))&&(!x.unit||/^[a-zA-Záéíóúñ]+$/.test(x.unit))))return reply({},400)
 }
 if(op==='create'&&name){
  const doc=JSON.stringify({rows:p.rows,log:[]})
  await sql('INSERT OR IGNORE INTO homes(owner,rev,doc,host) VALUES(?,1,?,?)',key,doc,name).run()
 }
 if(op==='join'&&name&&p.code){
  await sql('UPDATE homes SET guest=?,partner=?,invite=NULL,rev=rev+1 WHERE invite=? AND expires>? AND guest IS NULL',key,name,await hash(String(p.code)),Date.now()).run()
 }
 if(op==='invite'){
  const code=random().slice(0,24)
  const r=await sql('UPDATE homes SET invite=?,expires=? WHERE owner=? AND guest IS NULL',await hash(code),Date.now()+86400000,key).run()
  return r.meta.changes?reply({code}):reply({},409)
 }
 if(op==='revoke')await sql('UPDATE homes SET guest=NULL,partner=NULL,invite=NULL,rev=rev+1 WHERE owner=?',key).run()
 if(op==='leave')return reply({removed:(await sql('UPDATE homes SET guest=NULL,partner=NULL,rev=rev+1 WHERE guest=?',key).run()).meta.changes})
 if(op==='delete')return reply({removed:(await sql('DELETE FROM homes WHERE owner=?',key).run()).meta.changes})
 const h=await sql('SELECT * FROM homes WHERE owner=? OR guest=?',key,key).first()
 if(!h)return reply({},403)
 const owner=h.owner===key
 const info={owner,host:h.host,partner:h.partner,rev:h.rev}
 if(op==='get'&&p.rev===h.rev)return reply(info)
 const doc=JSON.parse(h.doc)
 if(op==='put'){
  if(p.rev!==h.rev)return reply({...info,...doc},409)
  const entry={by:owner?h.host:h.partner,at:Date.now(),what:String(p.what||'Actualización').slice(0,200)}
  const log=[entry,...doc.log].slice(0,80)
  const result=await sql('UPDATE homes SET doc=?,rev=rev+1 WHERE owner=? AND rev=?',JSON.stringify({rows:p.rows,log}),h.owner,h.rev).run()
  return result.meta.changes?reply({...info,rev:h.rev+1,log}):reply({},409)
 }
 return reply({...info,...doc})
}}
