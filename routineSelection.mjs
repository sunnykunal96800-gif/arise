import {importedSessions,splitKey} from './importRoutines.mjs';
import {routineFromDraft} from './workout.mjs';
import {parseCSV,wallTime} from './hevy.mjs';

// The file is a routine catalogue even if every history row was imported before.
export function routineGroups(preview,history,saved,today){
 const known=new Map(history.filter(w=>w.source==='hevy').map(w=>[w.sourceKey,w]));
 const unique=new Map(preview.workouts.map(w=>[w.key,w]));
 const sources=Array.from(unique,([key,w])=>({...(known.get(key)||w),id:key,source:'hevy'}));
 const ids=new Set(saved.map(r=>r.id));
 const signatures=new Set(saved.map(signature));
 const groups=new Map();
 for(const item of importedSessions(sources,today)){
   const group=splitKey(item);
   const already=ids.has(known.get(item.id)?.id)||signatures.has(signature(item));
   if(!groups.has(group))groups.set(group,{group,title:item.title,versions:[]});
   groups.get(group).versions.push({...item,already});
 }
 return [...groups.values()];
}
function signature(item){
 return JSON.stringify([item.title.trim().toLowerCase(),item.exercises.map(e=>[e.name,e.sets.map(s=>[s.type,s.weight,s.unit,s.reps,s.duration,s.distance])])]);
}
export function selectFile(preview,groups,choice,includeHistory=false){
 const routineKeys=new Set();
 for(const g of groups){
   const key=choice.get(g.group);
   if(key&&g.versions.some(v=>v.id===key&&!v.already))routineKeys.add(key);
 }
 const accepted=preview.accepted.filter(w=>includeHistory||routineKeys.has(w.key));
 return {...preview,accepted,routineKeys,excluded:preview.accepted.length-accepted.length,
   hasNew:accepted.length+preview.acceptedMeasurements.length>0,
   partial:!includeHistory&&preview.workouts.some(w=>!routineKeys.has(w.key))};
}
export function archiveSelection(files,selected){
 if(!selected.excluded&&!selected.partial)return files;
 // In a partial import, archive only selected CSV rows. Preserve custom fields,
 // quotes and multi-line notes. Measurement files are independent of sessions.
 const keep=new Set(selected.accepted.map(w=>w.key));
 const quote=v=>'"'+v.replace(/"/g,'""')+'"';
 return files.flatMap(file=>{
   const {headers,rows}=parseCSV(file.text);
   if(!['title','start_time','exercise_title','set_index'].every(h=>headers.includes(h)))return [file];
   const subset=rows.filter(r=>keep.has(JSON.stringify(['workout',r.title,wallTime(r.start_time)])));
   if(!subset.length)return [];
   const text=[headers.map(quote).join(','),...subset.map(row=>headers.map(h=>quote(row[h])).join(','))].join('\r\n');
   return [{...file,text}];
 });
}
export function findSessions(items,query){
 const needle=query.trim().toLowerCase();
 if(!needle)return items;
 return items.filter(w=>[w.title,w.start,w.originalStart,...w.exercises.map(e=>e.name)].some(s=>s?.toLowerCase().includes(needle)));
}
// A routine is an independent copy. Reuse the server-issued session UUID in
// the routines table for idempotent inserts without changing the schema.
export function copies(items){
 const rows=new Map();
 for(const r of items){
   if(!r.id||!r.exercises.length)throw Error('Select a saved Hevy workout first.');
   rows.set(r.id,{id:r.id,...routineFromDraft(r)});
 }
 return [...rows.values()];
}
export function chosenSessions(workouts,keys,today){
 const list=importedSessions(workouts.filter(w=>keys.has(w.sourceKey)),today);
 if(list.length!==keys.size)throw Error('Some workouts are unavailable. Select your file again to retry.');
 return list;
}
