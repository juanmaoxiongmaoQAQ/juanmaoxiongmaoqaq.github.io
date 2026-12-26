(()=>{
 const box=document.querySelector('.api-estimator')
 if(!box)return
 const records=JSON.parse(box.dataset.prices)
 const get=name=>box.querySelector('[name="'+name+'"]')
 const parts=[...box.querySelectorAll('[data-estimate]')]
 const error=box.querySelector('[data-quote-error]')
 const exchange=box.querySelector('[data-fx]')
 const origin=box.querySelector('[data-rate-origin]')
 const sourceLinks=box.querySelector('[data-price-links]')
 const reference=doc=>JSON.parse(doc.getElementById('daily-reference').textContent)
 const day=()=>new Date(Date.now()+28800000).toISOString().slice(0,10)
 let quote=reference(document),linksKey='',inFlight=false,attemptAfter=0
 const dateOK=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
 const valid=q=>q&&dateOK(q.date)&&dateOK(q.asOf)&&q.date<q.asOf&&q.asOf<=day()&&Number.isFinite(q.usd)&&Number.isFinite(q.cny)&&q.usd>0&&q.usd<1000&&q.cny<1000&&q.cny/q.usd>1&&q.cny/q.usd<20
 function readRate(needed){
  exchange.hidden=origin.hidden=!needed
  if(!needed)return null
  if(!valid(quote)){
   exchange.textContent='暂时无法获取参考汇率'
   return null
  }
  const fx=quote.cny/quote.usd
  const stamp=document.createElement('time')
  stamp.dateTime=quote.date
  stamp.textContent=quote.date.replaceAll('-','.')+(quote.asOf===day()?' 参考价':' 上次参考价')
  exchange.replaceChildren('1 美元 ≈ '+fx.toFixed(4)+' 元 · ',stamp)
  return fx
 }
 function listedSources(){
  const selectedRates=parts.map((part,i)=>part.hidden?null:selected(i+1)).filter(Boolean)
  const key=selectedRates.map(x=>x.id).join('/')
  if(linksKey===key)return
  linksKey=key
  const links=new Map()
  for(const r of selectedRates){
   for(const [url,label] of [[r.url,'价格'],[r.specUrl,'规格']]){
    if(links.has(url))continue
    const shared=selectedRates.filter(x=>x.url===url||x.specUrl===url).length>1
    const a=document.createElement('a')
    a.href=url;a.target='_blank';a.rel='noopener noreferrer'
    a.textContent=(shared?r.model:r.name)+' '+label+' ↗'
    links.set(url,a)
   }
  }
  sourceLinks.replaceChildren(...links.values())
 }
 function parseDailyCSV(csv,asOf){
  if(csv.length>80000||!csv.startsWith('KEY,FREQ,CURRENCY,CURRENCY_DENOM,EXR_TYPE,EXR_SUFFIX,TIME_PERIOD,OBS_VALUE,OBS_STATUS,'))return null
  const pairs=new Map()
  const row=/^EXR\.D\.(USD|CNY)\.EUR\.SP00\.A,D,\1,EUR,SP00,A,(\d{4}-\d\d-\d\d),(\d+(?:\.\d+)?),A,/gm
  for(const [,currency,date,value] of csv.matchAll(row)){
   if(!dateOK(date)||date>=asOf||Date.parse(asOf)-Date.parse(date)>604800000)continue
   if(!pairs.has(date))pairs.set(date,{date,asOf})
   const pair=pairs.get(date),key=currency.toLowerCase()
   if(key in pair)return null
   pair[key]=Number(value)
  }
  return [...pairs.values()].filter(valid).sort((a,b)=>b.date.localeCompare(a.date))[0]||null
 }
 async function readDailyQuote(asOf){
  const route=box.dataset.liveFx
  const opts={redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(13000)}
  if(route){
   const res=await fetch(route,{...opts,mode:'same-origin',headers:{Accept:'application/json'}})
   if(!res.ok||!res.headers.get('content-type')?.includes('application/json'))return null
   return res.json()
  }
  const res=await fetch('https://data-api.ecb.europa.eu/service/data/EXR/D.USD+CNY.EUR.SP00.A?format=csvdata&lastNObservations=5',
   {...opts,credentials:'omit',mode:'cors',headers:{Accept:'text/csv'}})
  if(!res.ok||Number(res.headers.get('content-length'))>80000)return null
  return parseDailyCSV(await res.text(),asOf)
 }
 async function refresh(){
  const today=day()
  if(inFlight||quote?.asOf===today&&valid(quote)||Date.now()<attemptAfter)return
  inFlight=true
  update()
  try{
   const r=await readDailyQuote(today)
   if(valid(r)&&(!valid(quote)||r.date>=quote.date&&r.asOf>=quote.asOf))quote=r
  }catch{}finally{
   inFlight=false
   attemptAfter=quote?.asOf===day()?0:Date.now()+15*60000
   update()
  }
 }
 function schedule(){
  const now=Date.now()
  const midnight=86400000-(now+28800000)%86400000
  const retry=quote?.asOf===day()?midnight:Math.max(60000,attemptAfter-now)
  setTimeout(()=>{refresh();schedule()},Math.min(midnight,retry)+80)
 }
 const compare=box.querySelector('[data-compare]')
 const batch=box.querySelector('.quote-batch')
 const preset=box.querySelector('.quote-preset')
 const params=new URLSearchParams(location.search)
 const query=params.get('model')
 const sonnet='claude-sonnet-5-6',opus='claude-opus-5-6'
 const selected=i=>records.find(r=>r.id===get('model'+i).value)
 const currency=i=>selected(i)?.currency||get('currency'+i).value
 if(records.some(r=>r.id===query)||query==='custom')get('model1').value=query
 function read(name,whole=false,min=0){
  const input=get(name),n=input.valueAsNumber
  const valid=Number.isFinite(n)&&n>=min&&n<=Number.MAX_SAFE_INTEGER&&(!whole||Number.isSafeInteger(n))
  input.setAttribute('aria-invalid',String(!valid))
  return valid?n:NaN
 }
 function money(n,unit){
  const symbol=unit==='USD'?'$':'¥'
  if(n>0&&n<1e-8)return '< '+symbol+'0.00000001'
  return symbol+n.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:8})
 }
 const converted=(amount,fx)=>{
  if(!fx)return ''
  const yuan=amount*fx
  return '约 '+(yuan>0&&yuan<.01?money(yuan,'CNY'):'¥'+yuan.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2}))
 }
 const count=n=>n.toLocaleString('zh-CN')
 const cost=(price,prompt,hit,reply)=>((prompt-hit)*price[0]+hit*price[1]+reply*price[2])/1e6
 function check(r,prompt,reply){
  if(!r)return ''
  const cap=r.nominal?'超出本页估算范围':'超过上限'
  const suffix=' token）。分次请求可能改变费用。'
  if(r.maxInput&&prompt>r.maxInput)return '单次输入'+cap+'（'+count(r.maxInput)+suffix
  if(r.maxOutput&&reply>r.maxOutput)return '单次输出'+cap+'（'+count(r.maxOutput)+suffix
  if(prompt+reply>r.context)return '输入与输出合计'+cap+'（共享窗口 '+count(r.context)+suffix
  return ''
 }
 function specification(el,r,i){
  const panel=el.querySelector('.quote-spec')
  panel.hidden=!r
  if(!r)return r
  const mode=get('mode'+i)
  mode.parentElement.hidden=!r.modes
  if(mode.dataset.for!==r.id){
   mode.replaceChildren(...(r.modes||[]).map((m,j)=>new Option(m.label,String(j))))
   mode.dataset.for=r.id
  }
  const active={...r,...r.modes?.[mode.value]}
  const fields=['共享窗口 '+count(active.context)]
  if(active.maxInput)fields.push('最多输入 '+count(active.maxInput))
  if(active.maxOutput)fields.push('最多输出 '+count(active.maxOutput))
  panel.querySelector('span').textContent=fields.join(' · ')+' token'+(r.nominal?'（标称 '+r.nominal+'，按十进制保守估算）':'')
  return active
 }
 function choosePeer(){
  const first=selected(1),unit=currency(1)
  const others=records.filter(r=>r!==first&&r.currency===unit)
  const peer=others.find(r=>r.model===first?.model&&r.offPeak===first.offPeak)||others[0]||records.find(r=>r!==first)
  if(peer)get('model2').value=peer.id
 }
 function compareWithSecond(show){
  box.querySelector('[data-shared]').hidden=parts[1].hidden=!show
  compare.setAttribute('aria-expanded',String(show))
  compare.textContent=show?'移除对比':'＋ 对比另一款模型'
 }
 function review(first,fx){
  const p=read('reviewPrompt',true),h=read('reviewHit',true),o=read('reviewReply',true)
  const r=selected(2)
  const warning=![p,h,o].every(Number.isFinite)?'复核用量请填写非负整数。':h>p?'复核命中不能超过复核总输入。':check(r,p,o)
  if(h>p)get('reviewHit').setAttribute('aria-invalid','true')
  const drafts=first*100,reviews=cost(r.price,p,h,o)*10,total=drafts+reviews
  const subtotal=n=>money(n,'USD')+(fx?'（'+converted(n,fx)+'）':'')
  batch.querySelector('strong').textContent=warning?'—':money(total,'USD')
  batch.querySelector('[data-review-cny]').textContent=warning?'':converted(total,fx)
  batch.querySelector('[data-review-usage]').textContent=warning?'请检查复核用量':'每次复核输入 '+count(p)+(h?'（含缓存 '+count(h)+'）':'')+'，输出 '+count(o)+' token'
  batch.querySelector('[role=status]').textContent=warning||('初稿 '+subtotal(drafts)+'，复核 '+subtotal(reviews)+'。')
 }
 function update(){
  const prompt=read('prompt',true),hit=read('hit',true),reply=read('reply',true),runs=read('runs',true,1)
  const fx=readRate(parts.some((el,i)=>!el.hidden&&currency(i+1)==='USD'))
  listedSources()
  let problem=''
  if(![prompt,hit,reply,runs].every(Number.isFinite))problem='请填写非负整数，请求次数至少为 1。'
  else if(hit>prompt){
   problem='缓存命中不能超过总输入。'
   get('hit').setAttribute('aria-invalid','true')
  }
  error.textContent=problem
  let first
  parts.forEach((el,j)=>{
   if(el.hidden)return
   const i=j+1,r=specification(el,selected(i),i)
   const long=r?.longAt!==undefined&&prompt>=r.longAt
   const custom=el.querySelector('.quote-custom')
   custom.hidden=!!r
   const unit=currency(i)
   const price=r?(long?r.long:r.price):[read('a'+i),hit?read('b'+i):0,read('c'+i)]
   if(!r&&!hit)get('b'+i).removeAttribute('aria-invalid')
   const tags=['输入','缓存','输出']
   el.querySelector('.quote-info span').textContent=r?
    (r.long?(long?'长上下文 · ':'短上下文 · '):'')+price.map((x,n)=>x==null?'':tags[n]+' '+x).filter(Boolean).join(' / ')+(unit==='USD'?' 美元':' 元')+'，每百万 token':''
   const total=el.querySelector('output'),each=el.querySelector('.quote-each'),note=el.querySelector('.quote-note')
   let warning=problem?'':check(r,prompt,reply)
   if(!problem&&!warning){
    if(hit&&price[1]==null)warning='该型号未列缓存读取单价，请将命中量设为 0 或选择自定义单价。'
    else if(price.some(Number.isNaN))warning='请填写非负单价。没有命中时可留空缓存价格。'
   }
   note.textContent=warning||r?.note||''
   note.classList.toggle('quote-warning',!!warning)
   if(problem||warning){total.textContent='—';each.textContent='';return}
   const single=cost(price,prompt,hit,reply)
   if(i===1)first=single
   total.textContent=money(single*runs,unit)
   const details=[]
   if(runs>1)details.push('每次 '+money(single,unit)+(unit==='USD'&&fx?'（'+converted(single,fx)+'）':''))
   if(unit==='USD'&&fx)details.push(converted(single*runs,fx))
   each.textContent=details.join(' · ')
  })
  batch.hidden=preset.hidden||parts[1].hidden||runs!==1||!Number.isFinite(first)||selected(1)?.id!==sonnet||selected(2)?.id!==opus
  if(!batch.hidden)review(first,fx)
 }
 function restore(){
  for(const [name,value] of Object.entries({model1:sonnet,model2:opus,prompt:100000,hit:0,reply:10000,runs:1,reviewPrompt:100000,reviewHit:0,reviewReply:10000}))get(name).value=value
  compareWithSecond(true)
  batch.open=false
  update()
 }
 let previousPrimary
 compare.addEventListener('click',()=>{
  const show=parts[1].hidden,primary=get('model1').value
  // Preserve a deliberate comparison when reopening the same model.
  if(show&&(previousPrimary!==primary||get('model2').value===primary))choosePeer()
  previousPrimary=primary
  compareWithSecond(show)
  update()
 })
 box.addEventListener('input',update)
 box.addEventListener('change',e=>{
  if(e.target===get('model1')&&!parts[1].hidden&&selected(1)&&selected(1)===selected(2))choosePeer()
  if(e.target===get('model1')&&preset.hidden){
   const u=new URL(location.href)
   u.searchParams.set('model',e.target.value)
   history.replaceState(history.state,'',u)
  }
  update()
 })
 if(params.get('preset')==='claude-56'&&[sonnet,opus].every(id=>records.some(r=>r.id===id))){
  preset.hidden=false
  preset.querySelector('[data-restore]').addEventListener('click',restore)
  restore()
 }else update()
 refresh()
 schedule()
 addEventListener('pageshow',refresh)
 addEventListener('online',()=>{attemptAfter=0;refresh()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
})()
