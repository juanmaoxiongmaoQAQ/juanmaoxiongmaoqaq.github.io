const visibleTypes = ['reset','gift','change','expiry']
function confirmedEvents(events, asOf) {
 const confirmed = events.filter(e => e.confirmed === true && !e.estimate && !e.personal &&
   visibleTypes.includes(e.kind) && e.refs?.length && (e.kind === 'expiry' || e.day+'T'+(e.time||'00:00') <= asOf))
 const grants = new Map(confirmed.filter(e=>e.kind==='gift').map(e=>[e.id,e]))
 return confirmed.filter(e=>e.kind!=='expiry'||grants.get(e.related)?.key===e.key)
}
