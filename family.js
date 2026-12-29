const copy=v=>JSON.parse(JSON.stringify(v))
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const uid=()=>crypto.randomUUID().replaceAll('-','')
let family=temporary?null:JSON.parse(localStorage.getItem('family8')||'null')
let busy=false, conflict=null, action='', revoked=false
const familyButton=$('#family')
const statusText=s=>{
 familyButton.textContent='Nuestro hogar · '+s
 document.getElementById('tools').classList.toggle('alert',/Revisar|revocado|Reintentar|Recarga/.test(s))
}
function identify(){
 const seen=new Set()
 for(const x of data){
  if(!x.id||seen.has(x.id))x.id=uid()
  seen.add(x.id)
 }
}
function storeFamily(){localStorage.setItem('family8',JSON.stringify(family))}
async function request(op,params={},token=family?.token){
 const controller=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),14000)
 try{
  const res=await fetch('/family',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({op,token,...params}),signal:controller.signal})
  if(res.status===409)return null
  if(!res.ok)throw Error(String(res.status))
  return await res.json()
 }finally{clearTimeout(timeout)}
}
function connected(){
 const time=new Date(family.time).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})
 statusText(!navigator.onLine?'Sin conexión':conflict?'Revisar cambios':!equal(data,family.base)?'Pendiente':'Sincronizado · '+time)
}
function changed(message){
 if(!family)return
 conflict=null
 identify()
 persist()
 action=message
 statusText('Pendiente')
 setTimeout(sync,120)
}
function reconcile(remote){
 const index=rows=>new Map(rows.map(x=>[x.id,x]))
 const old=index(family.base), local=index(data), next=index(remote)
 for(const id of new Set([...old.keys(),...local.keys()])){
  const b=old.get(id),l=local.get(id),r=next.get(id)
  if(equal(l,b)||equal(l,r))continue
  if(!equal(b,r))return {conflict:{id,l,r}}
  if(l)next.set(id,l);else next.delete(id)
 }
 return {rows:[...next.values()]}
}
function describe(rows){
 const base=new Map(family.base.map(x=>[x.id,x]))
 const details=[]
 for(const x of rows){
  const old=base.get(x.id)
  if(!equal(old,x)){
   let verb=!old?'Agregó':x.k===0&&old.q>x.q?'Consumió':'Actualizó'
   if(x.k===0&&action.includes('Compra incorporada'))verb='Compró'
   if(x.k===3)verb='Completó'
   details.push(verb+' '+x.name+(x.k<2?' ('+quantity(x)+')':''))
  }
  base.delete(x.id)
 }
 for(const x of base.values())details.push('Retiró '+x.name)
 return details.join(' · ').slice(0,200)||action||'Actualización'
}
async function sync(){
 if(!family||temporary||busy||revoked||conflict||document.hidden||dlg.open||deleted)return
 if(!navigator.onLine)return connected()
 if(localStorage.hogar!==JSON.stringify(data)){statusText('Recarga para ver cambios de otra pestaña');return}
 busy=true
 try{
  const current=family
  const server=await request('get',{rev:family.rev})
  if(family!==current||dlg.open||deleted||localStorage.hogar!==JSON.stringify(data))return
  if(server.rows){
   const merged=reconcile(server.rows)
   if(merged.conflict){conflict={...merged.conflict,remote:server};connected();return}
   data=merged.rows
   family.base=copy(server.rows)
   family.log=server.log
   family.rev=server.rev
   family.partner=server.partner
   persist();storeFamily();render()
  }
  if(!equal(data,family.base)){
   const rows=copy(data)
   const result=await request('put',{rows,rev:family.rev,what:describe(rows)})
   if(!result){setTimeout(sync,350);return}
   family.base=rows;family.rev=result.rev;family.log=result.log
  }
  family.time=Date.now();storeFamily();connected()
 }catch(e){
  if(e.message==='403'){revoked=true;statusText('Acceso revocado')}
  else statusText('Sin sincronizar · Reintentar')
 }finally{busy=false}
}
function closeFamily(){dlg.close();sync()}
function familyView(){
 const label=x=>x?esc(x.name)+' · '+(x.k<2?quantity(x):esc(x.d))+' · '+esc(x.place||x.group||'')+(x.off?' · Inactivo':''):'Eliminado'
 dlg.innerHTML=`<div class=head><h2>Nuestro hogar</h2><button onclick="closeFamily()">✕</button></div>
 ${!family?`<p>Usen un nombre distinto en cada teléfono. Al crear el hogar, se guardarán las listas, mantenimientos e historial en la nube privada del sitio.</p>
 <label>Tu nombre<input id=person maxlength=36 autocomplete=given-name></label>
 <button class="link primary" onclick="linkHome('create')">Crear hogar con mis datos</button>
 <hr><label>Código de invitación<input id=code autocomplete=off autocapitalize=none></label>
 <small>Al unirte verás los datos del hogar compartido. Se guarda una copia local de tus listas actuales.</small>
 <button class=link onclick="linkHome('join')">Unirme al hogar</button>`:
 `<p>${esc(family.host)} · ${esc(family.partner||'1 plaza libre')}</p>
 <small>${esc(familyButton.textContent)}</small>
 ${conflict?`<h3>¿Qué cambio conservamos?</h3><p>Ambos editaron el mismo registro.</p>
 <button class=link onclick="resolveChange(true)">Este celular · ${label(conflict.l)}</button>
 <button class=link onclick="resolveChange(false)">Compartido · ${label(conflict.r)}</button>`:''}
 ${family.owner?`<button class=link onclick="manage('${family.partner?'revoke':'invite'}')">${family.partner?'Desvincular segundo celular':'Generar código para invitar'}</button>
 <div id=invitation></div>`:''}
 <button class=link onclick="revoked=false;closeFamily()">Sincronizar ahora</button>
 <h3>Actividad reciente</h3>
 ${family.log.slice(0,80).map(x=>`<p style="overflow-wrap:anywhere"><b>${esc(x.by)}</b> · ${esc(x.what)}<small>${new Date(x.at).toLocaleString('es-MX')}</small></p>`).join('')||'<small>Aquí aparecerán los próximos cambios.</small>'}
 <button class=link onclick="disconnect()">${family.owner?'Cerrar hogar compartido':'Salir del hogar'}</button>`}
 <p id=familyError role=alert></p>`
 dlg.showModal()
}
async function linkHome(op){
 const name=$('#person').value.trim(),code=$('#code').value.trim().toLowerCase().replace(/[ -]/g,'')
 if(!name||op==='join'&&!code)return $('#familyError').textContent='Completa el nombre y, para unirte, el código.'
 if(busy||temporary||family)return
 busy=true
 const token=uid()
 try{
  identify();persist()
  localStorage.setItem('beforeFamily',JSON.stringify(data))
  const r=await request(op,op==='create'?{name,rows:data}:{name,code},token)
  family={token,base:copy(r.rows),owner:r.owner,rev:r.rev,log:r.log,host:r.host,partner:r.partner,time:Date.now()}
  storeFamily();data=r.rows;deleted=null;persist();render();connected();familyView()
 }catch(e){alert(e.message==='403'?'Código inválido, usado o vencido.':'No se pudo conectar. Comprueba tu conexión y el almacenamiento.')}
 finally{busy=false}
}
async function manage(op){
 if(busy){$('#familyError').textContent='Sincronizando… vuelve a pulsar en un momento.';return}
 if(op==='revoke'&&!confirm('¿Retirar el acceso del segundo celular? Conservará su copia local.'))return
 busy=true
 try{
  const r=await request(op)
  if(!r){dlg.close();return}
  if(op==='invite'){
   $('#invitation').innerHTML='<small>Un solo uso, válido 24 horas. Compártelo en privado. Generar otro invalida el anterior.</small><input id=pin readonly><button class=link id=copyPin>Copiar código</button>'
   $('#pin').value=r.code
   $('#copyPin').onclick=async()=>{try{await navigator.clipboard.writeText(r.code);$('#copyPin').textContent='Copiado'}catch{$('#pin').select()}}
  }else dlg.close()
 }catch{alert('No se pudo completar. Revisa tu conexión.')}
 finally{busy=false;sync()}
}
function resolveChange(mine){
 const {id,r}=conflict
 if(!mine){
  data=data.filter(x=>x.id!==id)
  if(r)data.push(r)
 }else{
  family.base=family.base.filter(x=>x.id!==id)
  if(r)family.base.push(r)
 }
 conflict=null;storeFamily();persist();render();closeFamily()
}
async function disconnect(){
 if(busy||!confirm(family.owner?'¿Eliminar el hogar de la nube para ambos? Tus datos actuales quedarán en este celular.':'¿Dejar de sincronizar este celular?'))return
 try{
  if(family.owner)await request('delete')
  else if(!revoked)await request('leave')
 }catch{alert('Vuelve a intentarlo con conexión.');return}
 if(!family.owner&&localStorage.beforeFamily&&confirm('¿Recuperar las listas que tenías antes de unirte?')){
  data=JSON.parse(localStorage.beforeFamily);persist()
 }
 family=null;revoked=false;conflict=null;deleted=null
 localStorage.removeItem('family8');dlg.close();render();familyButton.textContent='Nuestro hogar'
}
if(location.hostname.endsWith('.github.io')){
 familyButton.onclick=()=>location.href='https://mi-hogar-mazatlan-7k3.simplepony512.chatgpt.site/'
 familyButton.textContent='Abrir el sitio familiar'
}else{
 familyButton.onclick=()=>temporary?alert('Necesitas almacenamiento local disponible.'):familyView()
 if(family){statusText('Conectando…');sync()}
 setInterval(sync,5000)
 addEventListener('online',sync)
 addEventListener('offline',()=>family&&connected())
 document.addEventListener('visibilitychange',sync)
}
