// Personal estimates, not rank-based strength standards. No writes or XP.
import {numeric} from './hevy.mjs';
const dayMs=86400000;
// Explicit supported lifts: do not combine variants or infer assisted/bodyweight loads.
const supported=new Set(['Bench Press (Barbell)','Incline Bench Press (Barbell)','Decline Bench Press (Barbell)','Overhead Press (Barbell)','Squat (Barbell)','Front Squat (Barbell)','Deadlift (Barbell)','Sumo Deadlift (Barbell)','Romanian Deadlift (Barbell)','Bent Over Row (Barbell)','Hip Thrust (Barbell)','Close Grip Bench Press']);
const epley=(kg,reps)=>reps===1?kg:kg*(1+reps/30);
const dateMs=s=>{const d=String(s||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return NaN;const n=Date.parse(d+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===d?n:NaN;};
function lift(row){
 const type=String(row.set_type||'').trim().toLowerCase();
 if(['warmup','warm-up','warm_up','warm up'].includes(type))return null;
 const eligible=['normal','failure','working',''].includes(type);
 const kg=numeric(row.weight_kg),lb=numeric(row.weight_lbs),reps=numeric(row.reps);
 // Conflicting dual units or nonpositive values are not reliable inputs.
 if(kg!=null&&lb!=null&&Math.abs(kg-lb*.45359237)>.01)return null;
 const weight=kg??(lb==null?null:lb*.45359237);
 if(!(weight>0&&weight<=1000&&Number.isInteger(reps)&&reps>0))return null;
 return {weight,reps,eligible,unit:kg!=null?'kg':'lb',originalWeight:kg??lb};
}
export function potentialRecords(workouts,asOf){
 const today=dateMs(asOf);if(!Number.isFinite(today))return [];
 const groups=new Map();
 for(const w of workouts||[]){const day=dateMs(w.start);if(!Number.isFinite(day)||day>today)continue;
  for(const e of w.exercises||[]){const name=e.mappedName||e.name;if(!supported.has(name))continue;
   if(!groups.has(name))groups.set(name,[]);const rows=groups.get(name);
   for(const r of e.sets||[]){const l=lift(r);if(l)rows.push({...l,day});}
  }
 }
 const result=[];
 for(const [name,rows] of groups){
  const days=new Map();
  for(const r of rows){if(!r.eligible||today-r.day>42*dayMs||r.reps>8)continue;const estimated=epley(r.weight,r.reps);const prev=days.get(r.day);if(!prev||estimated>prev.estimated)days.set(r.day,{...r,estimated});}
  const recent=[...days.values()].sort((a,b)=>b.day-a.day).slice(0,3);if(recent.length<2)continue;
  const bestWeight=Math.max(...rows.map(r=>r.weight));
  const values=recent.map(r=>r.estimated).sort((a,b)=>a-b);const estimate=values.length===2?(values[0]+values[1])/2:values[1];
  const latest=recent[0];
  // Suggest only a same-load rep milestone, never a heavier max attempt.
  const atLoad=rows.filter(r=>Math.abs(r.weight-latest.weight)<.00001);
  const bestReps=Math.max(...atLoad.map(r=>r.reps));
  const repeatedDays=new Set(atLoad.filter(r=>r.eligible&&today-r.day<=42*dayMs&&r.reps===bestReps).map(r=>r.day)).size;
  const goal=bestReps>=2&&bestReps<8&&latest.reps===bestReps&&repeatedDays>=2?{weight:latest.originalWeight,unit:latest.unit,reps:bestReps+1}:null;
  result.push({name,estimateKg:estimate,bestWeightKg:bestWeight,sessions:recent.length,latestDay:new Date(latest.day).toISOString().slice(0,10),potentialWeightPR:estimate>bestWeight+0.00001,goal});
 }
 return result.sort((a,b)=>Number(b.potentialWeightPR)-Number(a.potentialWeightPR)||b.latestDay.localeCompare(a.latestDay)||a.name.localeCompare(b.name));
}
