const visibleTypes = ['reset','plan','gift','expiry']
function confirmedEvents(events, asOf) {
 const confirmed = events.filter(e => e.confirmed === true && !e.estimate && !e.personal &&
   ['reset','gift','expiry'].includes(e.kind) && e.refs?.length && (e.kind === 'expiry' || e.day+'T'+(e.time||'00:00') <= asOf))
 const grants = new Map(confirmed.filter(e=>e.kind==='gift').map(e=>[e.id,e]))
 return confirmed.filter(e=>e.kind!=='expiry'||grants.get(e.related)?.key===e.key)
}

// Explicit historical publication scope. Dates are Beijing posting days, not execution times.
function archivedResets(entries,live,asOf){
 const dates={'2026-12-02':'02','2026-12-03':'03','2026-12-12':'12','2026-12-20':'19'}
 const seen=new Set(live.filter(e=>e.key==='codex'&&e.kind==='reset').map(e=>e.day))
 const archive=[]
 for(const row of entries){
  if(!row||typeof row.day!=='string'||!Object.hasOwn(dates,row.day)||Object.keys(row).sort().join(',')!=='day,source')continue
  const {day,source}=row
  if(source!=='https://retroaitracker.com/codex-resets/2026-12-'+dates[day]+'-reset-completed')continue
  if(day>=asOf.slice(0,10)||seen.has(day))continue
  seen.add(day)
  archive.push({id:'codex-dec-'+day.slice(-2),day,key:'codex',kind:'reset',archiveSource:source})
 }
 return archive
}

// An announcement is never evidence of completion, even when its time has passed.
function planRows(plans,live,asOf){
 const today=asOf.slice(0,10),seen=new Set(),rows=[]
 for(const p of plans){
  if(!p||p.announced!==true||p.confirmed||p.personal||p.estimate||p.cancelled||!p.refs?.length)continue
  if(p.by&&asOf>=p.day+'T'+p.by)continue
  const days=[p.day,...(p.endDay?[p.endDay]:[])]
  if(days.some(d=>seen.has(p.key+'|'+d)||live.some(e=>e.key===p.key&&e.kind==='reset'&&e.day===d)))continue
  for(const day of days){
   seen.add(p.key+'|'+day)
   if(day<today)continue
   rows.push({id:p.id,key:p.key,day,kind:'plan',time:p.time,by:p.by,viaReports:p.viaReports,refs:p.refs,startDay:p.day,endDay:p.endDay})
  }
 }
 return rows
}
