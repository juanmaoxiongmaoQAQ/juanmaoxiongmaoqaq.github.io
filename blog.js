const $=s=>document.querySelector(s)
const get=k=>{try{const a=JSON.parse(localStorage.getItem(k));return Array.isArray(a)?a:[]}catch{return []}}
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
const here=location.pathname
const channels={home:'首页',briefs:'快讯',morning:'早报',analysis:'技术解读',weekly:'周刊',models:'模型库',releases:'模型发布',guides:'使用指南',compare:'模型对比',topics:'专题',archive:'文章归档',limits:'重置日历',calendar:'按日期查找',tools:'费用估算',about:'关于本站',search:'搜索结果',saved:'我的收藏'}
if(here==='/'&&location.hash){
 const key=location.hash.slice(1).replace(/^\//,'').replace(/\/$/,'')
 if(key==='home')history.replaceState(history.state,'','/')
 else if(key.startsWith('topic/'))location.replace('/topics/')
 else if(Object.hasOwn(channels,key)||['china','global','archive/global','archive/china','models/global','models/china'].includes(key))location.replace('/'+key+'/')
 else if(/^[a-z0-9-]+$/.test(key)&&[...document.links].some(a=>a.pathname==='/news/'+key+'/'))location.replace('/news/'+key+'/')
}

// Keep list state in its own history entry so a new visit starts clean.
const view=history.state?.reading||{}
const remember=()=>{try{history.replaceState({...history.state,reading:{...view,y:scrollY}},'')}catch{}}
const modelRoute=p=>/^\/models\/(?!global\/|china\/)[a-z0-9-]+\/$/.test(p)
const library=p=>/^\/models\/(?:global\/|china\/)?$/.test(p)
const area=p=>p.match(/^\/(?:models\/|archive\/|calendar\/)?(global|china)\/$/)?.[1]||''
const newsRoute=p=>/^\/news\/[a-z0-9-]+\/$/.test(p)
const follow=e=>e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey
const sourceTab=p=>{
 const tab=p.split('/')[1]
 if(!tab||['china','global'].includes(tab))return 'home'
 return Object.hasOwn(channels,tab)?tab:''
}
let incoming
try{
 const pointer='journal:next:'+here
 incoming=JSON.parse(sessionStorage.getItem(pointer))
 sessionStorage.removeItem(pointer)
}catch{}
if(!view.via&&incoming&&incoming.to===here&&Date.now()-incoming.at<60000&&
 /^\/(?:[a-z0-9-]+\/){0,2}$/.test(incoming.from)&&(sourceTab(incoming.from)||newsRoute(incoming.from))&&
 (newsRoute(here)||(modelRoute(here)&&library(incoming.from)))&&history.length>1){
 view.via=incoming.from
 view.section=sourceTab(view.via)||(Object.hasOwn(channels,incoming.section)?incoming.section:'')
 view.region=area(view.via)||(['china','global'].includes(incoming.region)?incoming.region:'')
 remember()
}
const via=view.via
if(via){
 const src=view.section||sourceTab(via)
 const tab=({briefs:'home',releases:'home',compare:'analysis',guides:'analysis'})[src]||src
 const label=newsRoute(via)?'上一篇':modelRoute(via)?'模型动态':channels[src]
 for(const back of document.querySelectorAll('[data-return]')){
  back.href=via
  back.querySelector('span').textContent='返回'+label
  back.addEventListener('click',e=>{if(follow(e)){e.preventDefault();history.back()}})
 }
 const selected=src&&($('.masthead [data-tab="'+tab+'"]')||$('.quick-actions a[href="/'+tab+'/"]'))
 if(src&&!selected)$('.masthead [aria-current]')?.removeAttribute('aria-current')
 if(selected){
  $('.masthead [aria-current]')?.removeAttribute('aria-current')
  selected.setAttribute('aria-current','location')
 }
 if(view.region){
  const foot=$('footer a[href="/archive/"]')
  if(foot)foot.href='/archive/'+view.region+'/'
  for(const key of ['home','models'])$('.masthead [data-tab="'+key+'"]').href='/'+(key==='home'?'':key+'/')+view.region+'/'
 }
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]')
 if(!a||e.defaultPrevented||!follow(e)||a.target||a.origin!==location.origin)return
 remember()
 const to=a.pathname
 if(!(sourceTab(here)||newsRoute(here))||!(newsRoute(to)||(modelRoute(to)&&library(here))))return
 try{sessionStorage.setItem('journal:next:'+to,JSON.stringify({
  from:here,to,at:Date.now(),region:area(here)||view.region,
  section:view.section||$('.masthead a[aria-current]')?.dataset.tab
 }))}catch{}
})
addEventListener('pagehide',remember)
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
function normalizeSearch(value){
 return value.normalize('NFKC').toLowerCase().replace(/[\s‐‑–—-]+/gu,'')
}
if($('#pool')){
 const pool=$('#pool'),rows=[...pool.children],more=$('#more'),sel=$('.filters select'),search=$('#search')
 const fields=search?rows.map(r=>JSON.parse(r.dataset.search).map(normalizeSearch)):[]
 let limit=view.limit||+pool.dataset.count
 if(sel&&view.model)sel.value=view.model
 if(search&&view.query)search.value=view.query
 function render(){
 Object.assign(view,{limit,model:sel?.value,query:search?.value})
 const query=normalizeSearch(search?.value||'')
 let count=0
 for(const [i,r] of rows.entries()){
 const show=(!$('#saved')||saved.includes(r.dataset.id))&&(!sel||!sel.value||r.dataset.model.split('|').includes(sel.value))&&(!query||fields[i].some(v=>v.includes(query)))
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
 addEventListener('pageshow',e=>{if(!e.persisted)return
  if($('#saved')){
   saved=get('bookmarks')
   $('#recent').replaceChildren()
   for(const id of get('recent')){const r=rows.find(x=>x.dataset.id===id);if(r)$('#recent').append(r.firstElementChild.cloneNode(true))}
  }
  render()})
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
 if(view.model)family.value=view.model
 let visible=view.visible||6
 function refresh(){
   Object.assign(view,{visible,model:family.value})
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

for(const menu of document.querySelectorAll('.issue-picker')){
 const outside=e=>{if(menu.open&&!menu.contains(e.target))menu.open=false}
 document.addEventListener('click',outside)
 document.addEventListener('focusin',outside)
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&menu.open){
   menu.open=false
   menu.querySelector('summary').focus()
  }
 })
 addEventListener('pageshow',()=>{menu.open=false})
}
addEventListener('pageshow',e=>{
 if(save&&e.persisted){
  saved=get('bookmarks')
  const checked=saved.includes(save.dataset.id)
  save.textContent=checked?'已收藏':'收藏'
  save.setAttribute('aria-pressed',checked)
 }
 try{document.documentElement.classList.toggle('dark',(localStorage.theme||(localStorage.getItem('panda-style')==='night'?'dark':'light'))==='dark')}catch{}
 if(!e.persisted&&view.y>0)requestAnimationFrame(()=>scrollTo(0,view.y))
})
