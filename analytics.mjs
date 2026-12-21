// All analytics are derived from immutable source rows. Never write converted values back.
import {numeric,weightKg} from './hevy.mjs';
export const metrics={weight:'Heaviest weight',oneRM:'Estimated 1RM',reps:'Most reps (any load)',volume:'Best set volume',sessionVolume:'Session volume'};
export const recordMetrics=['weight','oneRM','reps','volume'];
const safeNumeric=s=>typeof s==='string'&&s.length<=100&&(!/[eE]/.test(s)||/[eE][+-]?\d{1,3}$/.test(s))&&Math.abs(numeric(s)??Infinity)<=1e12?numeric(s):null;
const safeWeight=r=>safeNumeric(r.weight_kg)??(safeNumeric(r.weight_lbs)==null?null:safeNumeric(r.weight_lbs)*.45359237);
const max=(a,b)=>a==null?b:b==null?a:Math.max(a,b);
export const working=r=>!['warmup','warm-up','warm_up','warm up'].includes((r.set_type||'').trim().toLowerCase());
export function setMetrics(r){const kg=safeWeight(r),reps=safeNumeric(r.reps);if(!working(r)||reps==null||reps<=0)return {};return {reps, ...(kg!=null&&kg>=0?{weight:kg,volume:kg*reps,...(reps<=30?{oneRM:reps===1?kg:kg*(1+reps/30)}:{})}:{})};}
export function analytics(workouts,catalog=[]){
 const groups=new Map(catalog.map(e=>[e.name,e.muscle])), exercises=new Map(), sessions=[], events=[];
 const ordered=[...workouts].sort((a,b)=>a.start.localeCompare(b.start)||String(a.id||a.key||'').localeCompare(String(b.id||b.key||'')));
 for(const w of ordered){const byName=new Map(),muscles={},session={date:w.start.slice(0,10),start:w.start,id:w.id||w.key,title:w.title,volume:0,workingSets:0,muscles};
  for(const e of w.exercises){const name=e.mappedName||e.name;let p=byName.get(name);if(!p){p={date:session.date,start:w.start,id:session.id,title:w.title,weight:null,oneRM:null,reps:null,volume:null,sessionVolume:null,sets:[]};byName.set(name,p);}
   for(const r of e.sets){p.sets.push(r);if(!working(r))continue;session.workingSets++;const m=setMetrics(r);for(const k of recordMetrics)p[k]=max(p[k],m[k]??null);if(m.volume!=null){p.sessionVolume=(p.sessionVolume??0)+m.volume;session.volume+=m.volume;const group=groups.get(name)||'Unclassified';muscles[group]=(muscles[group]||0)+m.volume;}}
  }
  for(const [name,p] of byName){let e=exercises.get(name);if(!e){e={name,points:[],best:{},records:[]};exercises.set(name,e);}
   for(const k of recordMetrics){const value=p[k],prior=e.best[k];if(value==null)continue;if(!prior||value>prior.value+1e-8){const rec={name,metric:k,value,date:p.date,start:p.start,workoutId:p.id,title:p.title,previous:prior?.value??null};e.best[k]=rec;if(prior){e.records.push(rec);events.push(rec);}}}e.points.push(p);
  }sessions.push(session);
 }
 return {exercises:[...exercises.values()].sort((a,b)=>a.name.localeCompare(b.name)),sessions,events};
}
export function previousSets(workouts,name,before){const ordered=[...workouts].filter(w=>!before||w.start<before).sort((a,b)=>b.start.localeCompare(a.start)||String(b.id||'').localeCompare(String(a.id||'')));for(const w of ordered){const entries=w.exercises.filter(e=>(e.mappedName||e.name)===name);if(entries.length)return {date:w.start.slice(0,10),title:w.title,sets:entries.flatMap(e=>e.sets)};}return null;}
export function bodyweights(measurements){return measurements.map(m=>({date:m.date_local.slice(0,10),start:m.date_local,value:weightKg(m.original_row),raw:m.original_row,id:m.id})).filter(m=>m.value!=null&&m.value>0).sort((a,b)=>a.start.localeCompare(b.start)||String(a.id).localeCompare(String(b.id)));}
export function withinRange(points,days,now=new Date()){if(!days)return points;const d=new Date(now);d.setHours(0,0,0,0);d.setDate(d.getDate()-days+1);const cutoff=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;return points.filter(p=>p.date>=cutoff);}
export function weeklyVolume(sessions){const groups=new Map();for(const p of sessions){const d=new Date(p.date+'T00:00:00Z');if(!Number.isFinite(+d))continue;d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));const date=d.toISOString().slice(0,10);groups.set(date,(groups.get(date)||0)+p.volume);}return [...groups].sort(([a],[b])=>a.localeCompare(b)).map(([date,value])=>({date,value}));}
export function rawSetLabel(r){if(!r)return '—';return [r.set_type,r.weight_kg!==undefined&&r.weight_kg!==''?`${r.weight_kg} kg`:r.weight_lbs!==undefined&&r.weight_lbs!==''?`${r.weight_lbs} lb`:null,r.reps!==undefined&&r.reps!==''?`${r.reps} reps`:null,r.duration_seconds?`${r.duration_seconds}s`:null,r.distance_km?`${r.distance_km} km`:r.distance_miles?`${r.distance_miles} mi`:null].filter(Boolean).join(' · ')||'—';}
