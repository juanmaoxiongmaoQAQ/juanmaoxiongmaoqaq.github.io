(()=>{
 const $=s=>document.querySelector(s), many=(s,root=document)=>Array.from(root.querySelectorAll(s))
 const now=()=>new Date(Date.now()+28800000).toISOString().slice(0,16)
 // Only show a shareable feed on the public site. Never copy an owner-only URL.
 const subscription=$('[data-subscription]')
 if(subscription&&!$('meta[name="robots"]')){
  const feed=$('link[rel="alternate"][type="application/rss+xml"]')
  const canonical=$('link[rel="canonical"]')
  if(feed&&canonical&&location.protocol==='https:'&&new URL(canonical.href).origin===location.origin&&new URL(feed.href).origin===location.origin){
   const address=$('#feed-address'),status=$('[data-subscription] [role="status"]')
   address.value=feed.href
   address.onclick=()=>address.select()
   $('#copy-feed').onclick=async()=>{
    try{await navigator.clipboard.writeText(address.value);status.textContent='已复制订阅地址'}
    catch{address.focus();address.select();status.textContent='已选中地址，请手动复制。'}
   }
   subscription.hidden=false
  }
 }
 const key='journal:watch:v1'
 let watching=new Set(get(key)),limit=view.watchLimit||14,localOnly=false
 function loadWatch(){
  if(!localOnly)watching=new Set(get(key))
 }
 const match=node=>node.dataset.keys.split('|').some(k=>watching.has(k))
 const weekEnd=clock=>new Date(Date.parse(clock.slice(0,10))+6*86400000).toISOString().slice(0,10)
 function timing(r,clock){
  if(r.before&&clock>=r.before)return 'gone'
  const today=clock.slice(0,10)
  if(r.day>weekEnd(clock))return 'later'
  if(r.kind==='plan'||r.day>today)return 'upcoming'
  if((r.kind==='price'||r.kind==='expiry')&&clock<=r.until)return 'upcoming'
  return 'past'
 }
 function alignDays(clock){
  const today=clock.slice(0,10)
  for(const r of many('[data-plan],.quick-row[data-end],[data-due][data-end]')){
   if(r.hasAttribute('data-plan'))r.hidden=clock>=r.dataset.before
   if(!r.dataset.end)continue
   const a=r.tagName==='A'?r:r.querySelector('a')
   if(!a)continue
   const url=new URL(a.href)
   const d=r.dataset.day<=today&&today<=r.dataset.end?today:r.dataset.day
   if(url.searchParams.get('day')!==d){url.searchParams.set('day',d);a.href=url.href}
  }
 }
 function update(){
  for(const button of many('[data-watch]')){
   const active=watching.has(button.dataset.watch)
   button.setAttribute('aria-pressed',String(active))
   button.setAttribute('aria-label',(active?'取消关注 ':'关注 ')+button.dataset.label)
   button.textContent=active?'已关注':'关注'
  }
  const clock=now(),scope=$('[data-scope]'),only=scope?.getAttribute('aria-pressed')==='true'
  alignDays(clock)
  if(scope){
   scope.hidden=false
   const items=many('[data-edition] [data-keys]')
   let shown=0
   for(const item of items){item.hidden=only&&!match(item);if(!item.hidden)shown++}
   const other=$('[data-more-picks]')
   if(other){
    const rest=many('[data-extra-id]',other)
    for(const row of rest){
     row.hidden=!only||!match(row)
     if(!row.hidden){row.querySelector('a').href='/news/'+row.dataset.extraId+'/';shown++}
    }
    other.hidden=rest.every(r=>r.hidden)
   }
   $('[data-no-picks]').hidden=!!shown
   const empty=$('[data-no-picks]')
   empty.textContent=watching.size?empty.dataset.when+' 没有你关注的新闻':'还没有关注模型或工具'
   $('.issue-view a').hidden=!only
   if($('.browse-day'))$('.browse-day').hidden=false
  }
  if($('.due')){
   const due=many('[data-due]')
   for(const item of due)item.hidden=timing(item.dataset,clock)!=='upcoming'||only&&!match(item)
   $('.due').hidden=due.every(item=>item.hidden)
  }
  if($('#watch-list')){
   const list=$('#watch-list'),soon=$('#watch-soon'),recent=$('#watch-recent')
   const rows=many('[data-event]',list)
   const pending=[],past=[]
   for(const row of rows){
    const when=timing(row.dataset,clock)
    row.hidden=!match(row)||when==='gone'||when==='later'
    if(!row.hidden)(when==='upcoming'?pending:past).push(row)
   }
   const n=past.length
   past.sort((a,b)=>b.dataset.day.localeCompare(a.dataset.day)).forEach((r,i)=>{
    r.hidden=i>=limit
    if(r.parentNode!==list)list.insertBefore(r,recent.nextSibling)
   })
   pending.sort((a,b)=>a.dataset.until.localeCompare(b.dataset.until)).forEach((r,i)=>{
    if(soon.children[i+1]!==r)soon.insertBefore(r,soon.children[i+1]||null)
   })
   if(list.firstElementChild!==soon){list.prepend(recent);list.prepend(soon)}
   soon.hidden=!pending.length
   recent.hidden=!n||!pending.length
   list.hidden=false
   const tools=many('#follow-tools a')
   for(const a of tools)a.hidden=!match(a)
   $('#follow-tools').hidden=tools.every(a=>a.hidden)
   $('#watch-more').hidden=n<=limit
   $('#follow-hint').textContent=!watching.size?'先选几个你常用的模型或工具。':n||pending.length?'已关注 '+watching.size+' 项 · '+(n+pending.length)+' 条动态':'关注的内容还没有新动态。'
   $('#manage summary').textContent=watching.size?'管理关注（'+watching.size+'）':'选择关注'
  }
 }
 if($('#manage')){
  const manage=$('#manage')
  manage.open=view.managing??(!watching.size||location.hash==='#manage')
  manage.addEventListener('toggle',()=>{view.managing=manage.open})
 }
 if($('#watch-more'))$('#watch-more').onclick=()=>{
  view.watchLimit=limit+=14
  update()
  remember()
 }
 if($('[data-scope]')){
  const scope=$('[data-scope]')
  if(view.only)scope.setAttribute('aria-pressed','true')
  scope.onclick=()=>{view.only=scope.getAttribute('aria-pressed')!=='true';scope.setAttribute('aria-pressed',String(view.only));update()}
 }
 for(const button of many('[data-watch]'))button.onclick=()=>{
  loadWatch()
  const id=button.dataset.watch
  watching.has(id)?watching.delete(id):watching.add(id)
  const kept=put(key,[...watching])
  localOnly=!kept
  update()
  if(!kept)button.textContent='仅本页有效'
 }
 const since=$('.since')
 if(since)for(const a of many('a[data-recap]',since))a.href=a.dataset.recap
 const signature=r=>r.dataset.event+'#'+r.dataset.stamp
 const seenKey='journal:seen:v1',newKey='journal:fresh:v1'
 function recentChanges(first){
  if(!since)return
  const rows=many('[data-event]',since)
  const seen=get(seenKey),fresh=new Set(get(newKey))
  const clock=now()
  let count=0
  for(const r of rows){
   const id=signature(r),old=r.dataset.event
   if(fresh.delete(old))fresh.add(id)
   if(seen.length&&!seen.includes(id)&&!seen.includes(old))fresh.add(id)
   r.hidden=!fresh.has(id)||['later','gone'].includes(timing(r.dataset,clock))
   if(!r.hidden)count++
  }
  since.hidden=!count
  since.querySelector('summary').textContent='未读动态 · '+count+' 条'
  if(first){
   const ids=rows.map(signature)
   put(seenKey,ids)
   const live=[...fresh].filter(id=>ids.includes(id))
   if(JSON.stringify(live)!==JSON.stringify(get(newKey)))put(newKey,live)
  }
  since.querySelector('button').onclick=()=>{put(newKey,[]);since.hidden=true;since.open=false}
 }
 function refresh(){loadWatch();update();recentChanges(true)}
 addEventListener('storage',e=>{if(!e.key||e.key===key||e.key===newKey){loadWatch();update();recentChanges(false)}})
 addEventListener('pageshow',e=>{if(e.persisted)refresh()})
 if(since||$('#watch-list')||$('.due')||$('[data-plan]')){
  const tick=()=>{update();recentChanges(false)}
  const nextMinute=()=>setTimeout(()=>{tick();nextMinute()},60005-Date.now()%60000)
  nextMinute()
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()})
  addEventListener('focus',tick)
 }
 refresh()
})()
