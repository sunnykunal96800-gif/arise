import {blankSet,validSet} from './workout.mjs';
import {normalName,numeric} from './hevy.mjs';
const number=(v)=>{
 const n=numeric(String(v??'').trim());
 if(n===null||n<0||n>1000000)return '';
 return String(Number(n.toFixed(6)));
};
export function hevySet(raw){
 const kg=number(raw.weight_kg),lbs=number(raw.weight_lbs),km=number(raw.distance_km),mi=number(raw.distance_miles);
 const unit=kg!==''?'kg':lbs!==''?'lb':km!==''?'kg':mi!==''?'lb':'kg';
 const distance=unit==='kg'?km!==''?km:mi!==''?number(Number(mi)*1.609344):'':mi!==''?mi:km!==''?number(Number(km)/1.609344):'';
 const type=String(raw.set_type||'normal').trim().toLowerCase().replace(/[ _-]/g,'');
 const set={...blankSet(unit),type:['warmup','failure','dropset'].includes(type)?type:'normal',
   weight:unit==='kg'?kg:lbs,reps:number(raw.reps),duration:number(raw.duration_seconds),distance};
 if(Number(set.reps)===0)set.reps='';
 if(!validSet(set))return null;
 return set;
}
export function importedSessions(history,today){
 const rows=[];
 for(const w of history){
   if(w.source!=='hevy'||!w.start||w.start.slice(0,10)>today)continue;
   const title=(w.title||'').trim().slice(0,120)||'Hevy workout';
   const exercises=[];
   let missed=0;
   for(const e of w.exercises){
     const name=(e.mappedName||e.name||'').trim().slice(0,160);
     const sets=e.sets.map(hevySet).filter(Boolean).slice(0,200);
     if(!name||!sets.length||exercises.length>=100){missed+=e.sets.length;continue}
     missed+=e.sets.length-sets.length;
     exercises.push({name,notes:(e.notes||'').slice(0,10000),sets});
   }
   if(!exercises.some(e=>e.sets.some(s=>s.type!=='warmup')))continue;
   rows.push({id:w.id,title,start:w.start,exercises,missed});
 }
 return rows.sort((a,b)=>b.start.localeCompare(a.start));
}
// Keep each named split's most recent usable session. Generic titles are grouped
// by their exercise list so identical titles do not erase different training days.
export function importedRoutines(history,today){
 const grouped=new Map();
 for(const w of importedSessions(history,today)){
   const key=splitKey(w);
   const prior=grouped.get(key);
   if(!prior||prior.start<w.start)grouped.set(key,w);
 }
 return Array.from(grouped.values()).sort((a,b)=>b.start.localeCompare(a.start));
}

export function splitKey(w){
   const {title,exercises}=w;
   const normalized=normalName(title);
   const generic=/^((morning|afternoon|evening|night|lunch|hevy) )?(workout|training|session)$/.test(normalized);
   return generic||!normalized?JSON.stringify(exercises.map(e=>normalName(e.name))):normalized;
}
