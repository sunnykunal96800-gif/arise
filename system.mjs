// UI grouping only: server rows are never altered or turned into extra XP.
export function nextCelebration(events,seen=new Set()){
 const pending=events.filter(e=>!e.read_at&&!seen.has(String(e.id)));
 const rank=pending.find(e=>e.kind==='rank');
 if(rank)return {kind:'rank',title:rank.title,body:rank.body,rank:rank.rank,ids:[rank.id],xp:0};
 const xp=pending.filter(e=>['workout','pr','quest','streak'].includes(e.kind));
 if(xp.length){const pr=xp.filter(e=>e.kind==='pr'),quest=xp.filter(e=>e.kind==='quest');return {kind:pr.length?'pr':quest.length?'quest':'workout',title:pr.length?'New record detected':quest.length?'Quest complete':'Training rewards',body:xp.map(e=>`${e.body} · +${e.xp} XP`).join('\n'),ids:xp.map(e=>e.id),xp:xp.reduce((n,e)=>n+Number(e.xp||0),0)};}
 const e=pending[0];return e?{...e,ids:[e.id]}:null;
}
export function restAction(h){if(!h)return {enabled:false,label:'Loading rest shield…'};if(h.restToday)return {enabled:false,label:'Rest day registered'};if(h.lastTrainingDay===h.day)return {enabled:false,label:'Training already logged today'};if(!h.shieldAvailable)return {enabled:false,label:'Weekly shield used'};if(h.pendingShield)return {enabled:false,label:'Earlier missed day awaiting protection'};return {enabled:true,label:'Log rest day today'};}
