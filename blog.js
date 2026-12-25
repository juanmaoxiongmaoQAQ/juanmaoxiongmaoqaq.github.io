const $=s=>document.querySelector(s)
const get=k=>{try{const a=JSON.parse(localStorage.getItem(k));return Array.isArray(a)?a:[]}catch{return []}}
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
if(location.pathname==='/'&&location.hash){
 const key=location.hash.slice(1)
 if(key==='home')history.replaceState(null,'','/')
 else if(key.startsWith('topic/'))location.replace('/topics/')
 else if(/^[a-z0-9-]+$/.test(key))location.replace((['topics','archive','weekly','compare','briefs','analysis','guides','releases','saved','search','about'].includes(key)?'/':'/news/')+key+'/')
}
$('#theme').onclick=()=>{const d=document.documentElement.classList.toggle('dark');try{localStorage.theme=d?'dark':'light'}catch{}}
let saved=get('bookmarks'),recent=get('recent')
const save=$('#save')
if(save){
 const id=save.dataset.id
 put('recent',[id,...recent.filter(i=>i!==id)].slice(0,12))
 const label=()=>{save.textContent=saved.includes(id)?'已收藏':'收藏';save.setAttribute('aria-pressed',saved.includes(id))}
 label()
 save.onclick=()=>{saved=saved.includes(id)?saved.filter(i=>i!==id):[id,...saved];label();if(!put('bookmarks',saved))save.textContent='仅本次有效'}
 $('#copy').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(location.href);b.textContent='已复制'}catch{b.textContent=location.href}}
}
if($('#pool')){
 const pool=$('#pool'),rows=[...pool.children],more=$('#more'),sel=$('select'),search=$('#search')
 let limit=+pool.dataset.count
 function render(){
 let count=0
 for(const r of rows){
 const show=(!$('#saved')||saved.includes(r.dataset.id))&&(!sel||!sel.value||r.dataset.model.split('|').includes(sel.value))&&(!search||(r.textContent+r.dataset.names).toLowerCase().includes(search.value.trim().toLowerCase()))
 r.hidden=!show||++count>limit
 }
 $('#empty').hidden=count>0;more.hidden=count<=limit
 }
 function reset(){limit=+pool.dataset.count;render()}
 if(sel)sel.onchange=reset
 if(search)search.oninput=reset
 if($('#saved')){
 $('#empty').textContent='还没有收藏。打开一篇文章，点击「收藏」即可。'
 for(const id of recent){const r=rows.find(x=>x.dataset.id===id);if(r)$('#recent').append(r.firstElementChild.cloneNode(true))}
 $('#clear').onclick=()=>{put('recent',[]);$('#recent').replaceChildren();$('#clear').textContent='已清除'}
 }
 more.onclick=()=>{limit+=6;render()};render()
 addEventListener('pageshow',e=>{if(e.persisted&&$('#saved'))location.reload()})
}
if($('#rate')){
 const inputs=[...document.querySelectorAll('input')],rate=$('#rate')
 function calc(){const [a,b,c,d]=inputs.map(x=>+x.value),sum=(a*c+b*d)/1e6
 $('output').textContent=inputs.every(x=>x.validity.valid)&&Number.isFinite(sum)?'预计费用　$'+sum.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:8}):'请填写有效的非负数'}
 rate.onchange=()=>{if(rate.value)[inputs[2].value,inputs[3].value]=rate.value.split(',');calc()}
 inputs.forEach((x,i)=>x.oninput=()=>{if(i>1)rate.value='';calc()});calc()
}
const family=$('#family')
if(family){
 const cards=[...document.querySelectorAll('.card[data-family]')],load=$('#load')
 let visible=6
 function refresh(){
   let count=0
   for(const card of cards){
     const matches=!family.value||card.dataset.family.split('|').includes(family.value)
     card.hidden=!matches||++count>visible
   }
   load.hidden=count<=visible
   $('#lead-only').hidden=count!==0
 }
 family.onchange=()=>{visible=6;refresh()}
 load.onclick=()=>{visible+=6;refresh()}
 addEventListener('pageshow',refresh)
 refresh()
}

const moreNav=document.querySelector('.nav-more')
if(moreNav){
 const closeIfOutside=ev=>{if(moreNav.open&&!moreNav.contains(ev.target))moreNav.open=false}
 document.addEventListener('click',closeIfOutside)
 document.addEventListener('focusin',closeIfOutside)
 document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&moreNav.open){
   moreNav.open=false
   moreNav.querySelector('summary').focus()
  }
 })
 window.addEventListener('pageshow',()=>{moreNav.open=false})
}
