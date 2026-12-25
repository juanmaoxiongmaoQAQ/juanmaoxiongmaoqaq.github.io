// Stored times and external calendar exports stay in Beijing time. Only the view changes.
const westClock=new Intl.DateTimeFormat('en-US',{
 timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit',
 hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'short'
})
const instant=c=>Date.parse(c.day+'T'+c.time+':00+08:00')
function inPacific(c){
 if(!c.time)return {day:c.day}
 const parts=Object.fromEntries(westClock.formatToParts(instant(c)).map(p=>[p.type,p.value]))
 return {day:parts.year+'-'+parts.month+'-'+parts.day,time:parts.hour+':'+parts.minute,zone:parts.timeZoneName}
}
function toBeijing(value,zone){
 const base=Date.parse(value+'Z')
 if(!Number.isFinite(base))return null
 const offsets=zone==='PT'?[15,16]:[({BJ:0,PST:16,PDT:15,UTC:8})[zone]]
 const candidates=[]
 for(const h of offsets){
  if(h===undefined)continue
  const iso=new Date(base+h*3600000).toISOString()
  const c={day:iso.slice(0,10),time:iso.slice(11,16)}
  if(zone==='PT'){
   const local=inPacific(c)
   if(local.day+'T'+local.time!==value)continue
  }
  candidates.push(c)
 }
 // During the autumn fold, require an explicit PST or PDT offset.
 return candidates.length===1?candidates[0]:null
}
function timeView(e,west){
 const shown=west?inPacific(e):{day:e.day,time:e.time}
 return {...e,...shown,actual:e}
}
