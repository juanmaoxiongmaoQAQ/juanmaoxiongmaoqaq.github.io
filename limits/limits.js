const $=s=>document.querySelector(s)
const el=(tag,cls='',txt='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=txt;return n}
const btn=(str,action,cls='')=>{const b=el('button',cls,str);b.type='button';b.onclick=action;return b}
const paths={
 plan:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2',
 calendar:'M4 5h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM7 3v4m10-4v4M3 10h18m-9 3v5m-2.5-2.5h5',
 lock:'M7 10V7a5 5 0 0 1 10 0v3M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm6 4v3',
 gift:'M4 5h16a1 1 0 0 1 1 1v3a3 3 0 0 0 0 6v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a3 3 0 0 0 0-6V6a1 1 0 0 1 1-1Zm10 0v2m0 4v2m0 4v2M7 12h4M9 10v4',
 expiry:'M5 3h14M5 21h14M7 3v2.8c0 3.1 2.7 4.6 5 6.2 2.3-1.6 5-3.1 5-6.2V3M7 21v-2.8c0-3.1 2.7-4.6 5-6.2 2.3 1.6 5 3.1 5 6.2V21M9 7h6m-4 10h2',
 reset:'M3.7 10A8.5 8.5 0 1 1 5 17M3.5 4.5V10H9m-.8 2.6 2.6 2.7 5-5.4',

 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15.2 15.2 21 21',
 right:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',down:'m6 9 6 6 6-6',plus:'M12 5v14M5 12h14',
 close:'M5 5l14 14M5 19 19 5',tick:'m4 12 5 5 11-11',external:'M6 18 18 6M7 6h11v11'
}
function icon(k){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path')
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');path.setAttribute('d',paths[k]);svg.append(path);return svg
}
function brand(k){
 const node=el('span','brandname'),logo=el('img','mark '+k)
 logo.src='marks/'+products[k].mark+'.svg';logo.alt=''
 node.append(logo,el('span','',products[k].name))
 return node
}
function source(ref){
 const [name,url]=links[ref],a=el('a','ref',name)
 a.append(icon('external'));a.href=url;a.target='_blank';a.rel='noreferrer';return a
}
const stamp=d=>d.replaceAll('-','.')
const md=d=>Number(d.slice(5,7))+' 月 '+Number(d.slice(-2))+' 日'
const month=d=>d.slice(0,7)
const datePlus=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+86400000*n).toISOString().slice(0,10)
const keys=Object.keys(products),defaults=['codex','claude','ag']
const now=()=>new Date(Date.now()+8*3600000).toISOString().slice(0,16)
const today=()=>now().slice(0,10)
const validDate=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&datePlus(d,0)===d&&d>='2020-01-01'&&d<='2099-12-31'
const monday=d=>datePlus(d,-((new Date(d).getUTCDay()+6)%7))
let cursor=month(today()),linkedDay=''
const localKey='panda-card-dates-v1'
const validCard=c=>c&&keys.includes(c.key)&&validDate(c.day)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(c.time)
const cardID=c=>c.key+'-'+c.day+'-'+c.time
function savedCards(){
 const items=JSON.parse(localStorage.getItem(localKey)??'[]')
 if(!Array.isArray(items))throw new TypeError('无法读取本机记录')
 return items.filter(validCard).map(({key,day,time})=>({key,day,time}))
}
let mine=[],shared=null,linkedCard=null
try{mine=savedCards()}catch{}
function readFragment(){
 const f=/^#([a-z]+)=(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(PST|PDT|BJ)?$/.exec(location.hash)
 if(!f)return
 const day=f[2]+'-'+f[3]+'-'+f[4],time=f[5]+':'+f[6],key=f[1]
 if(!validCard({key,day,time}))return
 const c={key,...toBeijing(day+'T'+time,f[7]||'BJ')}
 if(!validCard(c))return
 const saved=mine.some(x=>cardID(x)===cardID(c))
 if(f[7]){
  // A dated link is a temporary, personal overlay, never an official event.
  linkedCard=saved?null:c
 }else if(!saved)shared=c
 linkedDay=c.day
 history.replaceState(null,'',location.pathname+location.search)
}
function saveCard(card,remove=false){
 try{
  const next=savedCards().filter(x=>cardID(x)!==cardID(card))
  if(!remove)next.push({key:card.key,day:card.day,time:card.time})
  localStorage.setItem(localKey,JSON.stringify(next))
  mine=next
  return true
 }catch{window.alert('当前浏览器无法更新本机记录。');return false}
}
function refreshCards(){
 let next
 try{next=savedCards()}catch{return}
 if(JSON.stringify(next)===JSON.stringify(mine))return
 mine=next
 if(linkedCard&&mine.some(x=>cardID(x)===cardID(linkedCard)))linkedCard=null
 render()
 if(modal.open&&modal.classList.contains('day-sheet'))showDay(modal.dataset.day)
}
window.addEventListener('storage',e=>{if(e.key===localKey||e.key===null)refreshCards()})
window.addEventListener('pageshow',refreshCards)
const goodMonth=v=>!!v&&validDate(v+'-01')
const mm=d=>Number(d.slice(5,7))+'月'
const weekName=d=>'周'+'日一二三四五六'[new Date(d).getUTCDay()]
const namedMonth=v=>v.slice(0,4)+'年'+mm(v)
const adjacent=(v,n)=>{
 const date=new Date(v+'-01T00:00:00Z')
 date.setUTCMonth(date.getUTCMonth()+n)
 return month(date.toISOString())
}
let pins=[...defaults],tool='',period='',kind=''
try{
 const saved=JSON.parse(localStorage.getItem('panda-favorites-v2'))
 if(Array.isArray(saved)&&saved.length>0&&saved.length<=3&&new Set(saved).size===saved.length&&saved.every(k=>keys.includes(k)))pins=saved
}catch{}
const modal=$('#modal'),content=$('#content'),actions=$('#actions')
function openModal(title,variant){
 modal.className=variant;modal.scrollTop=0;$('#heading').textContent=title;content.replaceChildren();actions.replaceChildren()
 if(!modal.open)modal.showModal()
 $('#heading').focus({preventScroll:true})
}
$('#close').append(icon('close'))
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}}
$('#theme').onclick=()=>{const dark=document.documentElement.classList.toggle('dark');try{localStorage.theme=dark?'dark':'light';localStorage.setItem('panda-style',dark?'night':'day')}catch{}}

const tones={codex:'blue',claude:'orange',ag:'green',copilot:'violet',grok:'ink',devin:'violet',kiro:'violet',qwen:'violet',zcode:'green',replit:'orange',jetbrains:'blue',warp:'ink'}
function ruleRow(k,force=false){
 const p=products[k],d=el('details','entry rule')
 const s=el('summary')
 s.append(brand(k),el('span','plan',p.plan),el('span','cycle',p.cycle),icon('down'))
 const extra=el('div','story'),refs=el('div','refs')
 extra.append(el('p','',p.rule))
 for(const ref of p.refs)refs.append(source(ref))
 extra.append(refs)
 if(['codex','ag','claude'].includes(k)){
  const credit=el('p','reset-source')
  const link=(text,url)=>{
   const a=el('a','',text)
   a.href=url;a.rel='noreferrer';a.target='_blank'
   return a
  }
  const sources={
   ag:[['ResetGemini.com','https://resetgemini.com/resets/'],['ResetWhen','https://resetwhen.com/history']],
   claude:[['Retro AI Tracker','https://retroaitracker.com/claude-resets'],['Claude Reset','https://claude-reset.org/']],
   codex:[['Retro AI Tracker','https://retroaitracker.com/codex-resets'],['Claude Reset','https://claude-reset.org/'],['LimitDigest','https://limitdigest.com/resets/codex/log/']]
  }
  credit.append('重置线索来自 ')
  sources[k].forEach(([name,url],i)=>{if(i)credit.append('、');credit.append(link(name,url))})
  credit.append('。',k==='ag'?'ResetGemini.com':'Retro AI Tracker',' 数据依 ',link('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'),' 许可筛选、去重并换算为北京时间。')
  extra.append(credit)
 }
 d.append(s,extra)
 d.open=force||k===tool
 return d
}
function toolsDialog(edit=false){
 openModal(edit?'置顶工具':'查找编程工具','tools')
 let next=[...pins]
 const finder=el('label','finder'),input=el('input')
 input.type='search';input.placeholder='搜索工具、公司或曾用名';input.setAttribute('aria-label',input.placeholder);input.autocomplete='off'
 finder.append(icon('search'),input)
 const helper=el('p','helper')
 const box=el('div','options')
 content.append(finder,helper,box)
 const save=btn('保存',()=>{
  try{localStorage.setItem('panda-favorites-v2',JSON.stringify(next))}
  catch{helper.textContent='无法保存，请检查浏览器的本地存储权限。';return}
  pins=[...next];modal.close();render()
 },'primary')
 if(!edit)actions.append(btn('置顶工具',()=>toolsDialog(true),'plain'),btn('查看刷新规则',rulesDialog,'plain'))
 const apply=k=>{
  const next=kind==='plan'&&activePlan(k)
  change(next?{tool:k,cursor:month(next.day)}:{tool:k})
 }
 const sync=()=>{
  helper.textContent=edit?'最多选 3 款，取消勾选即可替换。已选 '+next.length+' 款':'置顶只改变这里的顺序。'
  save.disabled=!next.length
  for(const b of box.children){
   const k=b.dataset.k
   if(!k)continue
   b.setAttribute('aria-pressed',edit?next.includes(k):k===tool)
   b.disabled=edit&&next.length===3&&!next.includes(k)
  }
 }
 const list=()=>{
  const text=input.value.toLowerCase().replaceAll(' ','')
  box.replaceChildren()
  if(!edit&&!text)box.append(btn('全部工具',()=>apply(''),'alltools'))
  for(const k of [...pins,...keys.filter(k=>!pins.includes(k))]){
   const p=products[k]
   if(![p.name,p.alias,p.plan].some(v=>v.toLowerCase().replaceAll(' ','').includes(text)))continue
   const b=btn('',()=>{
    if(!edit)return apply(k)
    next=next.includes(k)?next.filter(z=>z!==k):[...next,k]
    sync()
   },'option')
   b.dataset.k=k
   b.append(brand(k),el('span','alias',p.plan),icon('tick'))
   box.append(b)
  }
  if(!box.children.length)box.append(el('p','muted','没有匹配的工具，试试其他名称。'))
  sync()
 }
 input.oninput=list
 if(edit)actions.append(btn('恢复默认',()=>{next=[...defaults];input.value='';list()},'plain'),save)
 list()
 if(!edit&&window.innerWidth>700)input.focus()
}
function alarmLead(seconds){
 if(seconds<=0)return null
 if(seconds>3600)return '-PT1H'
 if(seconds>600)return '-PT10M'
 if(seconds>60)return '-PT1M'
 return 'PT0M'
}
function calendarFile(e){
 const time=instant(e)
 const lead=alarmLead((time-Date.now())/1000)
 if(!lead){window.alert('到期时间已过，无法添加提醒。');return}

 const format=t=>new Date(t).toISOString().slice(0,19).replace(/[-:]/g,'')+'Z'
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Panda//Deadline//ZH','BEGIN:VEVENT','UID:'+cardID(e)+'@panda.local','DTSTAMP:'+format(Date.now()),'DTSTART:'+format(time),'DTEND:'+format(time+60000),'SUMMARY:'+products[e.key].name+' 重置卡到期','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:重置卡即将到期','TRIGGER:'+lead,'END:VALARM','END:VEVENT','END:VCALENDAR','']
 const link=el('a');link.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}))
 link.download=e.key+'-'+e.day+'.ics';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
function cardForm(initial){
 openModal('记下到期日','editor')
 const f=el('form'),choice=el('select'),date=el('input')
 for(const k of keys)choice.add(new Option(products[k].name,k))
 choice.value=initial?.key||tool||'codex'
 date.type='datetime-local';date.max='2099-12-31T23:59';date.required=true
 const updateMin=()=>{date.min=new Date(Date.now()+8*3600000+60000).toISOString().slice(0,16)}
 updateMin()
 // Blank from the toolbar. Only prefill dates explicitly picked by the reader.
 if(initial?.day&&initial.day>today())date.value=initial.day+'T'+(initial.time||'12:00')
 else if(initial?.time&&initial.day===today()&&initial.time>now().slice(11))date.value=initial.day+'T'+initial.time
 date.oninput=()=>date.setCustomValidity('')

 const get=()=>{
  const [day,time]=date.value.split('T')
  const c={key:choice.value,day,time}
  return validCard(c)?c:null
 }
 for(const [title,n] of [['编程工具',choice],['到期时间（北京时间）',date]]){
  const l=el('label','',title);l.append(n);f.append(l)
 }
 content.append(f,el('p','helper','保存到本机不会发送提醒。如需提醒，请导入系统日历。'))
 function act(save){
  updateMin()
  date.setCustomValidity(date.value&&date.value<date.min?'请选择未来的北京时间。':'')
  if(!f.reportValidity())return
  const c=get();if(!c)return
  if(!save)return calendarFile(c)
  if(!saveCard(c))return

  if(linkedCard&&cardID(linkedCard)===cardID(c))linkedCard=null
  const target=c.day
  change({tool:tool&&tool!==c.key?'':tool,kind:'',cursor:month(target)});showDay(target)
 }
 f.onsubmit=e=>{e.preventDefault();act(true)}
 actions.append(btn('加入系统日历',()=>act(false),'plain'),btn('保存到本机',()=>act(true),'primary'))
}
function privateDetail(e){
 const refs=el('div','refs'),future=instant(e)>Date.now()
 if(e.temporary&&future)refs.append(btn('保存到本机',()=>{
  if(instant(e)<=Date.now()){showDay(e.day);return}
  if(!saveCard(e))return
  linkedCard=null;render();showDay(e.day)
 },'plain'))
 if(future)refs.append(btn('加入系统日历',()=>calendarFile(e),'plain'))
 refs.append(btn(e.temporary?'隐藏此条':'移除记录',()=>{
  if(e.temporary)linkedCard=null
  else if(!saveCard(e,true))return
  modal.close();render()
 },'plain'))
 return refs
}
function chooseMonth(){
 openModal('跳转月份','month-picker')
 let year=Number(cursor.slice(0,4))
 const all=rows().filter(match)
 function choose(y){
  year=y
  const bar=el('div','datebar'),months=el('div','month-choices')
  const move=(n,title)=>{const b=btn('',()=>choose(y+n));b.append(icon(n<0?'left':'right'));b.disabled=n<0?y<=2020:y>=2099;b.setAttribute('aria-label',title);return b}
  bar.append(move(-1,'上一年'),el('strong','',year+' 年'),move(1,'下一年'))
  for(let n=1;n<=12;n++){
   const v=year+'-'+String(n).padStart(2,'0')
   const b=btn(n+' 月',()=>change({cursor:v}))
   b.setAttribute('aria-pressed',v===cursor)
   if(all.some(e=>month(e.day)===v))b.classList.add('has-data')
   months.append(b)
  }
  content.replaceChildren(bar,months)
 }
 choose(year)
 actions.append(btn('回到本月',()=>change({cursor:month(today())}),'plain'))
}
function monthCells(v){
 const first=v+'-01',start=monday(first)
 const stop=monday(datePlus(adjacent(v,1)+'-01',6))
 const days=[]
 for(let d=start;d<stop;d=datePlus(d,1))days.push(d)
 return days
}
window.addEventListener('keydown',e=>{
 if(modal.open||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return
 const delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:7,ArrowUp:-7}
 if(e.target.matches('.cal-day')&&delta[e.key]){
  e.preventDefault()
  const day=datePlus(e.target.dataset.day,delta[e.key])
  if(!validDate(day))return
  if(month(day)!==cursor)change({cursor:month(day)})
  document.querySelector('[data-day="'+day+'"]')?.focus()
 }else if(!e.target.closest('#monthgrid')&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
  e.preventDefault();moveMonth(e.key==='ArrowLeft'?-1:1)
 }
})
let origin
const calendar=$('#calendar')
calendar.addEventListener('touchstart',e=>{origin=e.touches.length===1?e.touches[0]:null},{passive:true})
calendar.addEventListener('touchend',e=>{
 if(!origin||modal.open)return
 const touch=e.changedTouches[0],dx=touch.clientX-origin.clientX,dy=touch.clientY-origin.clientY
 if(Math.abs(dx)>64&&Math.abs(dx)>2*Math.abs(dy))moveMonth(dx<0?1:-1)
 origin=null
},{passive:true})

function rows(){
 const cards=linkedCard?[...mine,linkedCard]:mine
 const locals=cards.map(c=>({...c,personal:true,temporary:c===linkedCard,kind:'expiry',title:'我的重置卡到期',refs:[],id:cardID(c)}))
 const instant=now(),live=confirmedEvents(events,instant)
 const history=typeof resetHistory!=='undefined'&&typeof archivedResets==='function'?archivedResets(resetHistory,live,instant):[]
 const plans=typeof scheduledResets!=='undefined'&&typeof planRows==='function'?planRows(scheduledResets,live,instant):[]
 return live.concat(plans,history,locals).sort((a,b)=>(a.day+(a.time||a.by||'23:59')).localeCompare(b.day+(b.time||b.by||'23:59')))
}
function match(e){return (!tool||e.key===tool)&&(!kind||(!e.archiveSource&&e.kind===kind))}
function change(opts){
 if(modal.open)modal.close()
 if('tool'in opts)tool=opts.tool
 if('kind'in opts)kind=opts.kind
 if(goodMonth(opts.cursor))cursor=opts.cursor
 period=''
 const q=new URLSearchParams()
 if(cursor!==month(today()))q.set('m',cursor)
 if(tool)q.set('product',tool)
 if(kind)q.set('type',kind)
 const url=location.pathname+(q.size?'?'+q:'')
 if(url!==location.pathname+location.search)history.pushState(null,'',url)
 render()
}
function rulesDialog(){
 openModal('刷新规则','rules')
 const sorted=tool?[tool,...keys.filter(k=>k!==tool)]:keys
 content.append(...sorted.map(k=>ruleRow(k)))
}
function filters(){
 openModal('事件类型','bykind')
 for(const k of ['',...visibleTypes]){
  const b=btn(k?types[k]:'全部类型',()=>{
   const next=k==='plan'&&activePlan(tool)
   change(next?{kind:k,cursor:month(next.day)}:{kind:k})
  },'filterline')
  if(k===kind)b.append(icon('tick'))
  content.append(b)
 }
}
// Keep long source notes separate from the day view, including for new records.
const shortLabels={
   "ag-reset-2027-01-02": "Gemini 额度已重置",
  "ag-reset-2026-12-29": "Gemini 额度已重置",
  "ag-holiday-dec": "Gemini 额度已重置",
  "ag-dec-01": "Gemini 模型额度已重置",
  "ag-reset-2026-11-26": "Gemini 额度已重置",
  "ag-reset-2026-11-24": "Gemini 额度已重置",
  "ag-reset-2026-11-21": "Gemini 额度已重置",
  "ag-reset-2026-11-18": "全部模型额度已重置",
  "ag-reset-2026-11-14": "Gemini 额度已重置",
  "ag-reset-2026-11-07": "Gemini 和 Argon 额度已重置",
  "ag-reset-2026-09-04": "Gemini 额度已重置",
  "ag-reset-2026-07-22": "Gemini 周额度已重置",
  "ag-reset-2026-06-20": "Gemini 周额度已重置",
  "ag-reset-2026-06-03": "Gemini 额度已重置",
  "ag-reset-2026-05-22": "Gemini 周额度已重置",
  "ag-reset-2026-05-21": "Gemini 周额度已重置",
  "claude-reset-2026-09-05": "Max 周额度已重置",
  "claude-reset-2026-06-19": "受影响用户额度已重置",
  "claude-reset-2026-06-02": "Pro 和 Max 额度已重置",
  "ag-reset-2026-05-25": "Gemini 额度已重置",
  "ag-reset-2026-06-12": "Gemini 周额度已重置",
 'claude-holiday':'获赠重置卡',
 'ag-gemini-dec':'Gemini 额度已重置',
 'ag-oct':'Argon 和 Gemini 额度已重置',
 'codex-business':'部分 Business 用户获赠重置卡',
 'fable-reset':'获赠 Fable 重置卡',
 'fable-max-due':'Fable 重置卡到期',
 'fable-pro-due':'Fable 重置卡到期',
 'opus-reset':'获赠重置卡',
 'codex-aug':'付费用户额度已重置',
 'codex-apr':'付费用户额度已重置',
 'claude-apr':'订阅用户额度已重置',
 'windsurf-april':'受影响用户额度已重置'
}
const deadlinePlans={'fable-pro-due':'Pro、Team 标准席位','fable-max-due':'Max、Ultra 等高级席位'}
function shortLabel(e){
 if(e.kind==='plan')return e.endDay?'预计重置 · '+md(e.startDay)+' 至 '+md(e.endDay)+' 之间一次':'预计重置'
 if(e.archiveSource)return '日期为发帖日，实际重置情况未确认'
 if(e.personal)return '我的重置卡到期'
 return shortLabels[e.id]||({reset:'额度已重置',gift:'获赠重置卡',expiry:'重置卡到期'})[e.kind]
}
function endLabel(e,end){
 const year=end.day.slice(0,4)!==e.day.slice(0,4)?end.day.slice(0,4)+' 年 ':''
 const when=year+md(end.day)+(end.time?' '+end.time:'')
 return e.kind==='gift'?when+' 到期':'至 '+when
}
function timing(e,all){
 if(e.personal)return []
 if(e.kind==='expiry')return deadlinePlans[e.id]?[['',deadlinePlans[e.id]]]:[]
 if(e.kind==='gift'){
  const due=all.filter(x=>x.kind==='expiry'&&x.related===e.id).sort((a,b)=>a.day.localeCompare(b.day))
  if(due.length)return due.map(x=>[deadlinePlans[x.id]||'',endLabel(e,x)])
  if(e.id==='codex-business')return [['','到账后 7 天到期']]
 }
 if(e.until){
  const end=new Date(Date.parse(e.until)+8*3600000).toISOString()
  return [['',endLabel(e,{day:end.slice(0,10),time:end.slice(11,16)})]]
 }
 return []
}
function dayEntry(group,all){
 const e=group[0],row=el('div','moment '+tones[e.key]),copy=el('div','moment-copy')
 const name=brand(e.key)
 const head=el('div','moment-head')
 head.append(name)
 if(!e.personal){
  const key=e.refs?.[0]
  const ref=e.archiveSource?el('a'):source(key)
  if(e.archiveSource){
   ref.href=e.archiveSource
   ref.target='_blank'
   ref.rel='noreferrer'
   ref.title='Retro AI Tracker'
  }else ref.title=links[key][0]
  ref.className='origin'
  ref.replaceChildren('来源',icon('external'))
  ref.setAttribute('aria-label',products[e.key].name+'，查看来源'+(e.archiveSource?' Retro AI Tracker':''))
  head.append(ref)
 }
 copy.append(head)
 row.append(copy)
 if(e.time||e.by){
  const t=el('time','moment-time',e.by?e.by+' 前':e.time)
  t.dateTime=e.day+'T'+(e.by||e.time)+':00+08:00'
  row.append(t)
 }
 for(const item of group){
  const label=el('div','moment-label',shortLabel(item))
  if(!item.personal&&item.kind==='expiry'&&item.time&&item.day+'T'+item.time>now()){
   const add=btn('',()=>calendarFile(item),'save-time')
   add.title='加入系统日历';add.setAttribute('aria-label',add.title)
   add.append(icon('calendar'));label.append(add)
  }
  const lineGroup=group.length>1?el('div','moment-line'):row
  if(group.length>1){row.append(lineGroup);lineGroup.append(label)}
  else copy.append(label)
  for(const [plan,text] of timing(item,all)){
   const line=el('div','moment-end')
   if(plan)line.append(el('span','plan-name',plan))
   line.append(el('span','end-date',text))
   lineGroup.append(line)
  }
  if(item.kind==='plan'&&(item.time||item.by))row.append(el('div','moment-end','各账号的刷新时间可能略有不同。'))
  if(item.viaReports)row.append(el('div','moment-end','据公开报道'))
  if(item.archiveSource)row.append(el('div','moment-end','第三方来源 · Retro AI Tracker'))
  if(item.personal){
   if(!item.temporary&&instant(item)>Date.now())row.append(el('div','moment-end','已存到本机。需要提醒可加入系统日历。'))
   row.append(privateDetail(item))
  }
 }
 return row
}
function showDay(day){
 const all=rows(),list=all.filter(e=>match(e)&&e.day===day)
 openModal((day.slice(0,4)!==today().slice(0,4)?day.slice(0,4)+' 年 ':'')+md(day)+' · '+weekName(day),'day-sheet')
 modal.dataset.day=day
 if(!list.length){
  if(kind==='plan'){
   content.append(el('p','helper','当天没有有效的重置安排。日历核对至 '+stamp(snapshot)+'。'))
   actions.append(btn('查看当月全部记录',()=>change({kind:'',tool:'',cursor:month(day)}),'plain'))
  }else{
   content.append(el('p','helper',kind||tool?'当天没有符合筛选条件的记录。':'当天暂无记录。'))
   if(day>=today())actions.append(btn('记下到期日',()=>cardForm({day,key:tool||'codex'}),'plain'))
  }
  return
 }
 const groups=[]
 for(const e of list){
  const group=groups.find(([a])=>!e.personal&&!a.personal&&e.time&&a.key===e.key&&a.time===e.time&&a.refs[0]===e.refs[0])
  if(group)group.push(e)
  else groups.push([e])
 }
 for(const group of groups)content.append(dayEntry(group,all))
}
function moveMonth(n){
 const v=adjacent(cursor,n)
 if(goodMonth(v))change({cursor:v})
}
function state(e,short=false){
 if(e.archiveSource)return short?'未确认':'重置未确认'
 return short?{reset:'重置',plan:'预计',gift:'赠卡',expiry:'到期'}[e.kind]:types[e.kind]
}
function marker(group){
 const lead=group[0],mark=el('span','event '+tones[lead.key])
 mark.dataset.id=lead.id
 mark.dataset.product=lead.key
 const name=brand(lead.key)
 if(lead.key==='claude'&&products[lead.key].name==='Claude Code')name.lastChild.replaceChildren('Claude ',el('i','','Code'))
 if(lead.personal){
  const lock=icon('lock');lock.classList.add('pin');name.append(lock)
 }
 const sameTime=group.length>1&&lead.time&&group.every(e=>e.time===lead.time)
 const anchor=group.find(e=>e.kind==='expiry')||lead
 mark.append(name)
 for(const e of group){
  const line=el('span','event-line'+(e.kind==='plan'?' scheduled':''))
  if(e.kind==='plan'&&e.endDay)line.title=shortLabel(e)
  const glyph=icon(e.archiveSource?'external':e.kind)
  if(e.archiveSource){line.classList.add('reported');line.title='日期为发帖日，实际重置情况未确认'}
  glyph.classList.add('sign')
  const compact=state(e)
  line.append(glyph,el('span','long',state(e)),el('span','compact',compact),el('span','short',state(e,true)))
  if((e.time||e.by)&&(!sameTime||e===anchor)){
   const t=el('time','event-time'+(e.kind==='expiry'?' until-time':''),e.by?e.by+' 前':e.time)
   t.dateTime=e.day+'T'+(e.by||e.time)+':00+08:00'
   line.append(t)
  }
  line.dataset.id=e.id
  mark.append(line)
 }
 return mark
}
function drawMonth(all){
 const grid=$('#monthgrid'),days=monthCells(cursor),current=today()
 const dates=new Map()
 for(const e of all){
  if(!dates.has(e.day))dates.set(e.day,[])
  dates.get(e.day).push(e)
 }
 grid.replaceChildren()
 grid.style.setProperty('--weeks',days.length/7)
 for(const day of days){
  const found=dates.get(day)||[]
  const cls='cal-day'+(month(day)!==cursor?' outside':'')+(day===current?' is-today':'')
  const b=btn('',()=>{
   if(!validDate(day))return
   if(month(day)!==cursor){
    change({cursor:month(day)})
    document.querySelector('[data-day="'+day+'"]')?.focus({preventScroll:true})
   }
   showDay(day)
  },cls)
  b.dataset.day=day
  b.disabled=!validDate(day)
  b.setAttribute('aria-haspopup','dialog')
  if(day===current)b.setAttribute('aria-current','date')
  const desc=found.map(e=>products[e.key].name+' '+(e.by?e.by+' 前':e.time||'')+' '+shortLabel(e)).join('，')
  b.setAttribute('aria-label',md(day)+' '+weekName(day)+'，'+(desc||'无记录'))
  const num=el('span','date-number',Number(day.slice(-2)))
  b.append(num)
  const groups=[]
  for(const e of found){
   const last=groups.at(-1)
   if(last&&last.length<2&&last[0].key===e.key&&last[0].personal===e.personal)last.push(e)
   else groups.push([e])
  }
  for(const group of groups.slice(0,2))b.append(marker(group))
  if(groups.length>2)b.append(el('span','overflow','+'+groups.slice(2).flat().length))
  grid.append(b)
 }
}
function render(){
 const all=rows().filter(match)
 const empty=kind==='plan'&&!all.some(e=>month(e.day)===cursor)
 $('#edition').textContent=(empty?'本月暂无重置安排 · ':'')+'北京时间 · 核对至 '+stamp(snapshot)
 $('#when').replaceChildren(el('span','year',cursor.slice(0,4)+'年'),el('span','month',mm(cursor)),icon('down'))
 $('#prev').disabled=!goodMonth(adjacent(cursor,-1))
 $('#next').disabled=!goodMonth(adjacent(cursor,1))
 $('#search').replaceChildren(el('span','',tool?products[tool].name:'全部工具'),icon('down'))
 $('#kind').replaceChildren(el('span','',kind?types[kind]:'全部类型'),icon('down'))
 $('#search').setAttribute('aria-label','选择工具，'+(tool?products[tool].name:'全部工具'))
 $('#kind').setAttribute('aria-label','事件类型，'+(kind?types[kind]:'全部类型'))
 $('#search').classList.toggle('active',!!tool)
 $('#kind').classList.toggle('active',!!kind)
 $('#result').textContent=namedMonth(cursor)+'，共 '+new Set(all.filter(e=>month(e.day)===cursor).map(e=>e.id)).size+' 条记录'
 drawMonth(all)
}
$('#add').append(icon('plus'),'记到期日')
$('#prev').append(icon('left'));$('#next').append(icon('right'))
for(const w of '一二三四五六日')$('#weekday').append(el('span','',w))
$('#search').onclick=()=>toolsDialog(false)
$('#rules').onclick=rulesDialog
$('#when').onclick=chooseMonth
$('#kind').onclick=filters
$('#add').onclick=()=>cardForm()
$('#prev').onclick=()=>moveMonth(-1)
$('#next').onclick=()=>moveMonth(1)
$('#today').onclick=()=>change({cursor:month(today())})
function activePlan(product,day=''){
 return rows().find(e=>e.kind==='plan'&&(!product||product===e.key)&&
  (!day||e.day===day||e.startDay===day))
}
function enter(){
 if(modal.open)modal.close()
 readFragment()
 const q=new URLSearchParams(location.search)
 tool=keys.includes(q.get('product'))?q.get('product'):''
 kind=visibleTypes.includes(q.get('type'))?q.get('type'):q.get('reset')==='1'?'reset':''
 period=validDate(q.get('day'))?q.get('day'):''
 if(linkedDay){kind='';tool=''}
 const next=kind==='plan'&&activePlan(tool,period)
 if(kind==='plan'&&period){
  // Continue still-active date ranges. Only verified resets may replace plans.
  if(next&&next.day!==period){
   period=next.day
   q.set('day',period)
   history.replaceState(null,'',location.pathname+'?'+q)
  }else if(!next&&tool&&rows().some(e=>e.day===period&&e.key===tool&&e.kind==='reset'&&e.confirmed===true)){
   kind='reset'
   q.set('type',kind)
   history.replaceState(null,'',location.pathname+'?'+q)
  }
 }
 const day=linkedDay||period||(validDate(q.get('week'))?q.get('week'):'')
 cursor=day?month(day):goodMonth(q.get('m'))?q.get('m'):month(next?.day||today())
 render()
 if(shared){
  const c=shared;shared=null;cardForm(c)
 }else if(!linkedDay&&period)showDay(day)
 else if(q.get('view')==='rules')rulesDialog()
 linkedDay=''
}
window.onpopstate=()=>{if(!location.hash)enter()}
window.onhashchange=()=>{if(location.hash)enter()}
let lastMinute=now()
function updateClock(){
 const minute=now()
 if(minute===lastMinute)return
 const before=lastMinute
 lastMinute=minute
 const rollover=before.slice(0,10)!==today()
 const crossed=v=>v>before&&v<=minute
 const pastBound=scheduledResets.some(p=>p.by&&crossed(p.day+'T'+p.by))
 const changed=events.some(e=>e.confirmed===true&&crossed(e.day+'T'+(e.time||'00:00')))
 const personal=[...mine,linkedCard].some(e=>e&&crossed(e.day+'T'+e.time))
 if(!(rollover||pastBound||changed||personal))return
 if(rollover&&!period&&cursor===month(before.slice(0,10)))cursor=month(today())
 const openDay=modal.open&&modal.classList.contains('day-sheet')&&modal.dataset.day
 if(rollover&&kind==='plan'&&period&&activePlan(tool,period)?.day>period&&(!modal.open||openDay===period)){
  enter()
  if(!openDay)modal.close()
  return
 }
 render()
 if(openDay)showDay(openDay)
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateClock()})
modal.addEventListener('close',updateClock)
window.addEventListener('pageshow',updateClock)
setInterval(updateClock,15000)
enter()

// Sync appearance on history restore
window.addEventListener('pageshow',()=>{try{document.documentElement.classList.toggle('dark',(localStorage.theme||(localStorage.getItem('panda-style')==='night'?'dark':'light'))==='dark')}catch{}})
