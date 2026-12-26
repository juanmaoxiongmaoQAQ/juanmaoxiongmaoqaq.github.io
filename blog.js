const $=s=>document.querySelector(s)
const get=k=>{try{const a=JSON.parse(localStorage.getItem(k));return Array.isArray(a)?a:[]}catch{return []}}
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
const here=location.pathname
const channels={following:'我的关注',usage:'额度自查',home:'首页',briefs:'快讯',morning:'早报',analysis:'技术解读',weekly:'周刊',models:'模型库',releases:'模型发布',guides:'使用指南',compare:'模型对比',topics:'专题',archive:'文章归档',limits:'重置日历',calendar:'按日期查找',tools:'费用估算',about:'关于本站',search:'搜索结果',saved:'我的收藏'}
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
const codingRoute=p=>/^\/models\/coding\/[a-z0-9-]+\/$/.test(p)
const toolFrom=(to,from)=>codingRoute(to)&&(modelRoute(from)||newsRoute(from)||/^\/(?:following|search|usage)\/$/.test(from))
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
 /^\/(?:[a-z0-9-]+\/){0,3}$/.test(incoming.from)&&(sourceTab(incoming.from)||newsRoute(incoming.from))&&
 (newsRoute(here)||(modelRoute(here)&&library(incoming.from))||toolFrom(here,incoming.from))&&history.length>1){
 view.via=incoming.from
 view.section=sourceTab(view.via)||(Object.hasOwn(channels,incoming.section)?incoming.section:'')
 view.region=area(view.via)||(['china','global'].includes(incoming.region)?incoming.region:'')
 remember()
}
const via=view.via
if(via){
 const src=view.section||sourceTab(via)
 const tab=({following:'home',usage:'limits',briefs:'home',releases:'home',compare:'analysis',guides:'analysis'})[src]||src
 const label=newsRoute(via)?(codingRoute(here)?'原文':'上一篇'):via.startsWith('/models/coding/')?'编程工具':modelRoute(via)?'模型动态':channels[src]
 for(const back of document.querySelectorAll('[data-return]')){
  back.href=via+(/^\/(briefs|releases)\/$/.test(via)&&view.region?'?region='+view.region:'')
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
 if(!(sourceTab(here)||newsRoute(here))||!(newsRoute(to)||(modelRoute(to)&&library(here))||toolFrom(to,here)))return
 try{sessionStorage.setItem('journal:next:'+to,JSON.stringify({
  from:here,to,at:Date.now(),region:area(here)||view.region,
  section:view.section||$('.masthead a[aria-current]')?.dataset.tab
 }))}catch{}
})
addEventListener('pagehide',remember)
$('#theme').onclick=()=>{const d=document.documentElement.classList.toggle('dark');try{localStorage.theme=d?'dark':'light'}catch{}}
for(const button of document.querySelectorAll('[data-copy-code]')){
 const code=button.closest('.sample').querySelector('code')
 button.hidden=false
 let timer
 button.onclick=async()=>{
  clearTimeout(timer)
  try{
   await navigator.clipboard.writeText(code.textContent)
   button.textContent='已复制'
  }catch{
   const range=document.createRange(),selection=getSelection()
   range.selectNodeContents(code)
   selection.removeAllRanges()
   selection.addRange(range)
   button.textContent='已选中，请复制'
  }
  timer=setTimeout(()=>button.textContent='复制代码',2500)
 }
}
let saved=get('bookmarks')
const save=$('#save')
if(save){
 const id=save.dataset.id
 put('recent',[id,...get('recent').filter(i=>i!==id)].slice(0,12))
 function label(){
  save.textContent=saved.includes(id)?'已收藏':'收藏'
  save.setAttribute('aria-pressed',String(saved.includes(id)))
 }
 function sync(){saved=get('bookmarks');label()}
 label()
 save.onclick=()=>{
  // A second tab may have changed another bookmark after this page loaded.
  const adding=save.getAttribute('aria-pressed')!=='true'
  const rest=get('bookmarks').filter(other=>other!==id)
  saved=adding?[id,...rest]:rest
  if(put('bookmarks',saved))label()
  else {sync();save.textContent='无法保存'}
 }
 addEventListener('storage',e=>{if(!e.key||e.key==='bookmarks')sync()})
 addEventListener('pageshow',e=>{if(e.persisted)sync()})
 $('#copy').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(location.href);b.textContent='已复制'}catch{b.textContent=location.href}}
}
function normalizeSearch(value){
 return value.normalize('NFKC').toLowerCase().replace(/[\s‐‑–—-]+/gu,'')
}
// Join multi-word product names first. The joined name must occur in ONE field.
const synonyms=[
 ['费用','价格','计费','单价','定价','调用成本','收费','花多少','资费'],
 ['免费额度','免费配额'],['额度','配额','用量'],['重置','reset'],['调价','涨价','价格调整','调整价格','价格变动','价格变化'],['到期','过期'],['领取','获赠'],['搜图','图片搜索','以图搜图'],['命令行','cli'],['反重力','antigravity']
]
const intents=[...synonyms.slice(0,-1).flat(),'重置卡','重置时间','更新','版本','pdf','api'].sort((a,b)=>b.length-a.length)
const brandWords=/^(?:claudecode|kimicode|qwencode|grokbuild|githubcopilot|codex|antigravity|deepseek|openai|chatgpt|gpt|claude|gemini|grok|kimi|qwen|minimax|glm|copilot|cursor|sonnet|opus|google|anthropic|千问|通义千问|豆包|深度求索|智谱|混元|谷歌|字节跳动|阿里云|百炼|腾讯|月之暗面|克劳德)/u
function splitIntent(term){
 if(!brandWords.test(term)||intents.includes(term))return [term]
 const tail=intents.find(word=>term.endsWith(word))
 if(!tail)return [term]
 const start=term.slice(0,-tail.length)
 return start&&brandWords.test(start)?[...splitIntent(start),tail]:[term]
}
function queryParts(raw){
 const pad=n=>String(n).padStart(2,'0')
 const phrase=raw.normalize('NFKC').trim().toLowerCase()
  .replace(/[‐‑–—]/gu,'-').replace(/[?？。！!]+$/u,'').trim()
  .replace(/^(?:请问|帮我查一下|查一下)\s*/u,'')
  .replace(/(?:的\s*)?(?:下(?:一)?次\s*)?(?:额度\s*)?(?:到底\s*)?(?:什么时候|何时|啥时候|几点|哪天|多久后)\s*(?:会\s*)?(?:重置|reset)(?!卡)/gu,' 重置 ')
  .replace(/(?:的\s*)?(?:下(?:一)?次\s*)?(?:额度\s*)?(?:重置|reset)\s*(?:时间|日期|安排|计划|是在几点|是几点|是什么时候|在什么时候)/gu,' 重置 ')
  .replace(/(claude|kimi|qwen)[\s-]+code\b|grok[\s-]+build\b|github[\s-]+copilot\b|deep[\s-]+seek\b|open[\s-]+ai\b|mini[\s-]+max\b/g,v=>normalizeSearch(v))
  .replace(/(20\d{2})\s*[-./年]\s*(\d{1,2})\s*[-./月]\s*(\d{1,2})(?!\d)(?:\s*[日号])?/gu,(_,y,m,d)=>' '+y+pad(m)+pad(d)+' ')
  .replace(/(\d{1,2})\s*月\s*(\d{1,2})(?!\d)(?:\s*[日号])?/gu,(_,m,d)=>' '+pad(m)+pad(d)+' ')
 const words=phrase.split(/[\s,，、]+/u).map(normalizeSearch).filter(Boolean).flatMap(splitIntent)
 return [...new Set(words)].map(t=>synonyms.find(group=>group.includes(t))||[t])
}
function termMatch(fields,parts){
 return parts.every(group=>fields.some(value=>group.some(word=>{
  if(['cli','api','pdf','hy','ai'].includes(word))return new RegExp('(?:^|[^a-z])'+word+'(?:[^a-z]|$)').test(value)||word==='cli'&&/(?:^|kimi|code)cli\b/u.test(value)||word==='api'&&value.includes('api')
  return value.includes(word)
 })))
}
// Only show the price shortcut for a price request or a specific model version.
function matchesRate(name,parts){
 if(parts.some(g=>g.includes('费用')))return true
 const query=parts.map(group=>group[0]).join('')
 const plain=normalizeSearch(name.split('·')[0])
 return query===normalizeSearch(name)||query===plain||query===plain.replace(/^claude(?=opus|sonnet)/,'')
}
function destinationDay(day,end,today){
 return end&&day<today&&today<=end?today:day
}
function searchAddress(origin,path,query,model){
 const link=new URL(path,origin)
 if(query.trim())link.searchParams.set('q',query.trim())
 if(model)link.searchParams.set('model',model)
 return link.href
}
function accent(el,parts,raw){
 const s=raw??el.textContent
 el.textContent=s
 if(!parts.length)return
 const indexes=[],tail=[]
 let folded='',i=0
 for(const char of s){
  const unit=normalizeSearch(char)
  for(let j=0;j<unit.length;j++){indexes.push(i);tail.push(i+char.length)}
  folded+=unit;i+=char.length
 }
 const spans=[]
 for(const w of parts.flat()){
  let at=0
  while((at=folded.indexOf(w,at))>=0){spans.push([indexes[at],tail[at+w.length-1]]);at+=w.length}
 }
 if(!spans.length)return
 let end=0
 el.replaceChildren()
 for(const [a,b] of spans.sort((a,b)=>a[0]-b[0]||b[1]-a[1])){
  if(a<end)continue
  el.append(s.slice(end,a))
  const mark=document.createElement('mark');mark.textContent=s.slice(a,b);el.append(mark);end=b
 }
 el.append(s.slice(end))
}
function paintRow(row,parts){
 const desc=row.querySelector('.row p'),title=row.querySelector('h3')
 if(!desc.dataset.original)desc.dataset.original=desc.textContent
 const initial=desc.dataset.original,fields=JSON.parse(row.dataset.search)
 const shown=[title.textContent,initial,...fields.slice(0,fields.indexOf(title.textContent))].map(normalizeSearch)
 const missing=parts.find(g=>!termMatch(shown,[g]))
 let line=initial
 if(missing){
  const hit=fields.find(v=>termMatch([normalizeSearch(v)],[missing]))
  if(hit){
   const word=missing.find(w=>normalizeSearch(hit).includes(w))
   const index=hit.toLowerCase().indexOf(word)
   const start=Math.max(0,index-22)
   line=(start?'…':'')+hit.slice(start,start+104)+(start+104<hit.length?'…':'')
  }
 }
 accent(title,parts);accent(desc,parts,line)
 for(const node of row.querySelectorAll('.meta b'))accent(node,parts)
}
function extras(parts,model){
 let n=0
 const now=new Date(Date.now()+28800000).toISOString().slice(0,16)
 const today=now.slice(0,10)
 for(const group of document.querySelectorAll('.find-extra')){
  let hits=0
  const scope=group.hasAttribute('data-fees')?'fees':group.hasAttribute('data-software')?'tools':group.hasAttribute('data-notices')?'notices':'calendar'
  const open=view.expanded?.includes(scope)
  const more=group.querySelector('button'),links=[...group.querySelectorAll('[data-find]')]
  const matching=[]
  // Nearby plans and the latest results come before distant deadlines.
  if(links.some(a=>a.dataset.calKind)){
   const week=new Date(Date.parse(today)+6*86400000).toISOString().slice(0,10)
   const rank=d=>d.day>week?2:d.day>today||d.calKind==='plan'?0:1
   links.sort((a,b)=>rank(a.dataset)-rank(b.dataset)||(rank(a.dataset)===1?-1:1)*a.dataset.day.localeCompare(b.dataset.day))
   links.forEach(a=>group.insertBefore(a,more))
  }
  for(const a of links){
   const {before,day,end,rateName,family,find}=a.dataset
   const fields=JSON.parse(find).map(normalizeSearch)
   if(end&&day){
    fields.push(normalizeSearch(end))
    const url=new URL(a.href)
    url.searchParams.set('day',destinationDay(day,end,today))
    a.href=url.href
   }
   const ok=parts.length&&(!group.hasAttribute('data-fees')||matchesRate(rateName||'',parts))&&(!model||family===model)&&(!before||before>now)&&termMatch(fields,parts)
   if(ok)hits++
   a.hidden=!ok||!open&&hits>3
   if(ok){
    matching.push(a)
    for(const el of a.children)accent(el,parts)
   }
  }
  // For broad pricing searches show a different family in each initial slot.
  if(!open&&group.hasAttribute('data-fees')&&hits>3){
   const families=new Map()
   for(const a of matching)if(!families.has(a.dataset.family))families.set(a.dataset.family,a)
   const visible=new Set([...families.values(),...matching])
   const first=[...visible].slice(0,3)
   for(const a of matching)a.hidden=!first.includes(a)
  }
  if(more){
   more.hidden=!!open||hits<=3
   more.textContent='查看其余 '+Math.max(0,hits-3)+(group.hasAttribute('data-fees')?' 个方案':group.hasAttribute('data-software')?' 款工具':scope==='notices'?' 个日期':' 条日历记录')
   more.onclick=()=>{
    const clock=new Date(Date.now()+28800000).toISOString().slice(0,16)
    for(const a of matching)a.hidden=!!a.dataset.before&&a.dataset.before<=clock
    more.hidden=true
    view.expanded=[...new Set([...(view.expanded||[]),scope])]
    remember()
   }
  }
  group.hidden=!hits;n+=hits
 }
 $('#shortcuts').hidden=!!parts.length
 return n
}


if($('#pool')){
 const pool=$('#pool'),rows=[...pool.children],more=$('#more'),sel=$('.filters select'),search=$('#search')
 const params=new URLSearchParams(location.search)
 const digest=['/briefs/','/releases/'].includes(here)
 const fields=search?rows.map(r=>[...JSON.parse(r.dataset.search),r.querySelector('.meta time')?.textContent.replaceAll('.','')||''].map(normalizeSearch)):[]
 let limit=view.limit||+pool.dataset.count
 let region='',feedback=()=>{}
 if(sel){
  const selected=view.model??(search||digest?params.get('model'):null)
  if(selected&&[...sel.options].some(o=>o.value===selected))sel.value=selected
 }
 let syncDigest=()=>{}
 if(digest){
  const input=document.createElement('select'),area=document.createElement('div')
  input.setAttribute('aria-label','按地区筛选')
  for(const [id,name] of [['','全部地区'],['china','国内'],['global','海外']])input.add(new Option(name,id))
  input.value=['china','global'].includes(params.get('region'))?params.get('region'):''
  area.className='filters'
  area.style.marginInlineStart='auto'
  area.append(input)
  $('.section-tabs').append(area)
  syncDigest=()=>{
   const q=new URLSearchParams()
   if(region)q.set('region',region)
   if(sel.value)q.set('model',sel.value)
   const suffix=q.size?'?'+q:''
   for(const a of document.querySelectorAll('.section-tabs a'))a.href=a.pathname+suffix
   if(location.search!==suffix)history.replaceState(history.state,'',here+suffix)
  }
  function setRegion(){
   view.region=region=input.value
   const label=({china:'国内',global:'海外'}[region]||'')
   for(const o of sel.options){
    // Keep valid families even if this channel has no release yet.
    const allowed=!label||!o.value||o.closest('optgroup')?.label===label||rows.some(r=>inRegion(r)&&r.dataset.model.split('|').includes(o.value))
    o.hidden=o.disabled=!allowed
   }
   for(const group of sel.querySelectorAll('optgroup'))group.hidden=[...group.children].every(o=>o.hidden)
   if(sel.selectedOptions[0]?.disabled||!sel.value)sel.value=''
   $('main h1').textContent=label+'快讯'
  }
  setRegion()
  input.onchange=()=>{setRegion();reset()}
 }
 function inRegion(row){return !region||row.dataset.region?.split('|').includes(region)}
 if(search){
  $('.search-row').hidden=false
  search.value=(view.query??params.get('q')??'').slice(0,140)
  const title=$('main .title'),share=document.createElement('button'),manual=document.createElement('input')
  title.classList.add('channel-top')
  share.type='button'
  share.className='seen'
  share.setAttribute('aria-live','polite')
  manual.type='text'
  manual.readOnly=manual.hidden=true
  manual.setAttribute('aria-label','手动复制搜索链接')
  feedback=()=>{
   share.hidden=!search.value.trim()&&!sel.value
   share.textContent='复制搜索链接'
   manual.hidden=true
   manual.value=''
   if(location.search&&((params.get('q')||'')!==search.value||(params.get('model')||'')!==sel.value))history.replaceState(history.state,'',here)
  }
  title.append(share)
  title.after(manual)
  share.onclick=async()=>{
   const link=searchAddress(location.origin,here,search.value,sel.value)
   try{
    await navigator.clipboard.writeText(link)
    if(link===searchAddress(location.origin,here,search.value,sel.value))share.textContent='已复制'
   }catch{
    if(link!==searchAddress(location.origin,here,search.value,sel.value))return
    manual.value=link;manual.hidden=false;manual.select()
   }
  }
  for(const b of document.querySelectorAll('#shortcuts button'))b.onclick=()=>{search.value=b.textContent;if(sel)sel.value='';reset();search.focus()}
 }
 function render(){
  syncDigest()
  Object.assign(view,{limit,model:sel?.value,query:search?.value})
  const parts=search?queryParts(search.value):[]
  const extra=search?extras(parts,sel?.value):0
  const date=parts.find(g=>g.length===1&&/^20\d{6}$/.test(g[0]))?.[0]
  let count=0
  for(const [i,r] of rows.entries()){
   const show=inRegion(r)&&(!date||fields[i].at(-1)===date)&&(!$('#saved')||saved.includes(r.dataset.id))&&(!sel||!sel.value||r.dataset.model.split('|').includes(sel.value))&&(!parts.length||termMatch(fields[i],parts))
   r.hidden=!show||++count>limit
   if(search&&(!r.hidden||!parts.length&&r.querySelector('mark')))paintRow(r,parts)
  }
  if(search){
   const counter=$('[data-hit-count]')
   counter.hidden=!parts.length||!count
   counter.textContent=count+' 篇文章'
   $('#empty').textContent='没找到匹配项，可以减少关键词或切换模型。'
   feedback()
  }
  if(digest&&!count){
   const empty=$('#empty')
   const clear=document.createElement('button')
   clear.type='button'
   clear.textContent='清除筛选'
   clear.onclick=()=>{
    sel.value=''
    const regions=$('.section-tabs select')
    regions.value=''
    regions.dispatchEvent(new Event('change'))
    sel.focus()
   }
   empty.replaceChildren((sel.value||'当前地区')+(here==='/releases/'?' 暂无模型发布':' 暂无快讯'),clear)
  }
  $('#empty').hidden=count+extra>0
  more.hidden=count<=limit
  pool.hidden=false
 }
 function reset(){view.expanded=[];limit=+pool.dataset.count;render()}
 if(sel)sel.onchange=reset
 if(search){
  search.oninput=reset
  const deadlines=[...document.querySelectorAll('[data-find][data-before]')].map(a=>a.dataset.before).filter(Boolean)
  const clock=()=>new Date(Date.now()+28800000).toISOString().slice(0,16)
  let previous=clock()
  const rerank=()=>{
   const now=clock()
   if(now.slice(0,10)!==previous.slice(0,10)||deadlines.some(t=>previous<t&&t<=now))render()
   previous=now
  }
  const nextMinute=()=>setTimeout(()=>{rerank();nextMinute()},60005-Date.now()%60000)
  nextMinute()
  addEventListener('focus',rerank)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)rerank()})
 }
 function updatePersonal(){
  saved=get('bookmarks')
  try{localStorage.getItem('bookmarks');$('#empty').textContent='还没有收藏。打开一篇文章，点击「收藏」即可。'}
  catch{$('#empty').textContent='当前浏览器无法读取本地收藏。'}
  const recent=$('#recent')
  recent.replaceChildren()
  for(const id of get('recent')){
   const r=rows.find(x=>x.dataset.id===id)
   if(r)recent.append(r.firstElementChild.cloneNode(true))
  }
  $('#clear').hidden=!recent.childElementCount
  $('#clear').textContent='清除最近阅读'
 }
 if($('#saved')){
  updatePersonal()
  $('#clear').onclick=()=>{
   if(put('recent',[]))updatePersonal()
   else $('#clear').textContent='未能清除'
  }
  addEventListener('storage',e=>{
   if(!e.key||['recent','bookmarks'].includes(e.key)){updatePersonal();render()}
  })
 }
 more.onclick=()=>{limit+=6;render()}
 render()
 addEventListener('pageshow',e=>{
  if(!e.persisted)return
  if($('#saved'))updatePersonal()
  render()
 })
}
const family=$('#family')
if(family){
 const cards=[...document.querySelectorAll('.card[data-family]')],load=$('#load')
 const title=$('.bar h2'),total=document.createElement('span')
 total.className='filter-total'
 total.setAttribute('aria-live','polite')
 title?.append(total)
 if(view.model)family.value=view.model
 let visible=view.visible||6
 function refresh(){
   Object.assign(view,{visible,model:family.value})
   let count=0
   for(const card of cards){
     const matches=!family.value||card.dataset.family.split('|').includes(family.value)
     card.hidden=!matches||++count>visible
   }
   total.textContent=family.value?count+' 篇':''
   total.hidden=!family.value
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
 try{document.documentElement.classList.toggle('dark',(localStorage.theme||(localStorage.getItem('panda-style')==='night'?'dark':'light'))==='dark')}catch{}
 if(!e.persisted&&view.y>0)requestAnimationFrame(()=>scrollTo(0,view.y))
})

if($('.topic-browser')){
 const links=Array.from(document.querySelectorAll('.topic-index a'))
 const panels=Array.from(document.querySelectorAll('.topic-panel'))
 const heading=panel=>panel.querySelector('h2')
 function selectedTopic(){
  const key=location.hash.slice(1)
  if(key==='main')return panels.find(panel=>!panel.hidden)||panels[0]
  return panels.find(panel=>key===panel.id||key===heading(panel).id)||panels[0]
 }
 function showTopic(){
  const active=selectedTopic()
  for(const panel of panels)panel.hidden=panel!==active
  for(const a of links){
   if(a.hash==='#'+active.id)a.setAttribute('aria-current','location')
   else a.removeAttribute('aria-current')
  }
 }
 for(const link of links)link.addEventListener('click',e=>{
  if(!follow(e)||e.defaultPrevented)return
  e.preventDefault()
  if(link.hash!==location.hash){
   remember()
   view.y=0
   history.pushState({...history.state,reading:{...view}},'',link.hash)
   showTopic()
  }
  scrollTo(0,0)
  if(e.detail===0)heading(selectedTopic()).focus({preventScroll:true})
 })
 addEventListener('popstate',()=>{
  showTopic()
  view.y=history.state?.reading?.y||0
 })
 addEventListener('hashchange',showTopic)
 showTopic()
}
