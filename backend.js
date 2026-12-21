import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, processLock } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { authCallback, listenPlatformAuth, signInGoogle, pickAvatarFile, pickCSVFiles } from './platform';
const url=process.env.EXPO_PUBLIC_SUPABASE_URL, key=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const configured=Boolean(url&&key&&!url.includes('YOUR_PROJECT')&&!key.includes('YOUR_PUBLIC'));
const web=Platform.OS==='web';
// Browser uses Supabase's own localStorage and automatic PKCE callback handling.
// Native keeps the existing AsyncStorage and deep-link handler.
export const supabase=configured?createClient(url,key,{auth:{...(web?{}:{storage:AsyncStorage,lock:processLock}),autoRefreshToken:true,persistSession:true,detectSessionInUrl:web,flowType:'pkce'}}):null;
export const callback=authCallback;
export function check(result){if(result.error)throw Error(result.error.message);return result.data;}
export function listenAuthLinks(onError){return listenPlatformAuth(supabase,check,onError);}
export async function googleLogin(){return signInGoogle(supabase,check);}
export async function getProfile(id){return check(await supabase.from('users').select('*').eq('id',id).single());}
export async function saveProfile(id,patch){return check(await supabase.from('users').update(patch).eq('id',id).select().single());}
export async function signedAvatar(path){if(!path)return null;return check(await supabase.storage.from('avatars').createSignedUrl(path,3600)).signedUrl;}
export async function chooseAvatar(id){const picked=await pickAvatarFile();if(!picked)return null;const {mime,file}=picked;if(!['image/jpeg','image/png','image/webp'].includes(mime))throw Error('Choose a JPEG, PNG or WebP image.');if(!file.size||file.size>5242880)throw Error('Choose a photo under 5 MB.');const ext=mime.split('/')[1],path=`${id}/avatar-${Date.now()}.${ext}`;check(await supabase.storage.from('avatars').upload(path,await file.arrayBuffer(),{contentType:mime}));return path;}
export async function selectExports(){return pickCSVFiles();}
// Page every table, rather than accepting Supabase's default 1,000-row cap.
async function allRows(table,columns,order='id',onPage){const out=[];for(let from=0;;from+=500){const page=check(await supabase.from(table).select(columns).order(order,{ascending:true}).range(from,from+499));out.push(...page);onPage?.(out.length);if(page.length<500)break;}return out;}
export async function existingKeys(){const [w,m]=await Promise.all([allRows('workouts','id,source,source_key'),allRows('measurements','id,source,source_key')]);return [...w,...m].filter(r=>r.source==='hevy').map(r=>r.source_key);}
export async function readHistory(){const [w,e,s,m,restDays]=await Promise.all([allRows('workouts','*'),allRows('workout_exercises','*'),allRows('sets','*'),allRows('measurements','*'),allRows('hunter_rest_shields','protected_day,source','protected_day')]);const exercises=new Map(),sets=new Map();for(const row of s){const a=sets.get(row.workout_exercise_id)||[];a.push(row);sets.set(row.workout_exercise_id,a);}for(const row of e){const a=exercises.get(row.workout_id)||[];a.push(row);exercises.set(row.workout_id,a);}return {workouts:w.map(row=>({id:row.id,source:row.source,sourceKey:row.source_key,durationSeconds:row.duration_seconds,title:row.title,start:row.start_local,end:row.end_local,originalStart:row.original_start,originalEnd:row.original_end,notes:row.notes,exercises:(exercises.get(row.id)||[]).sort((a,b)=>a.position-b.position).map(x=>({name:x.original_name,mappedName:x.mapped_name,notes:x.notes,superset:x.superset_id,setIds:(sets.get(x.id)||[]).sort((a,b)=>a.position-b.position).map(r=>r.id),sets:(sets.get(x.id)||[]).sort((a,b)=>a.position-b.position).map(r=>r.original_row)}))})).sort((a,b)=>b.start.localeCompare(a.start)),measurements:m.sort((a,b)=>b.date_local.localeCompare(a.date_local)),restDays};}
export async function listImports(){return check(await supabase.from('import_batches').select('*').order('created_at',{ascending:false}));}
export async function rollbackImport(id){check(await supabase.rpc('rollback_hevy_import',{p_batch:id}));}
// Send small chunks, archive the complete original CSV text and only publish
// after the database verifies all chunks arrived. Migration 008 calculates XP on the server.
export async function commitImport(files,preview,mappings,onProgress){const batch=check(await supabase.rpc('begin_hevy_import'));let seq=0;try{const send=async(payload)=>{check(await supabase.rpc('stage_hevy_chunk',{p_batch:batch,p_seq:seq++,p_payload:payload}));onProgress?.(`Uploaded ${seq} chunks`);};for(let i=0;i<files.length;i++){const f=files[i];for(let offset=0;offset<f.text.length||offset===0;){let end=Math.min(offset+100000,f.text.length);if(end<f.text.length&&/[\uD800-\uDBFF]/.test(f.text[end-1]))end--;await send({archive:{fileIndex:i,name:f.name,offset,text:f.text.slice(offset,end)}});if(end===f.text.length)break;offset=end;}}
let chunk=[],size=0;for(const w of preview.accepted){const workout={...w,exercises:w.exercises.map(e=>({...e,mappedName:mappings[e.name]||e.name}))};const len=JSON.stringify(workout).length;if(len>500000)throw Error('One workout exceeds the safe chunk size. Original export remains unchanged.');if(chunk.length&&size+len>300000){await send({workouts:chunk});chunk=[];size=0;}chunk.push(workout);size+=len;}if(chunk.length)await send({workouts:chunk});for(let i=0;i<preview.acceptedMeasurements.length;i+=100)await send({measurements:preview.acceptedMeasurements.slice(i,i+100)});
const report=check(await supabase.rpc('finish_hevy_import',{p_batch:batch,p_expected_chunks:seq}));return {...report,batch,preview_duplicates:preview.duplicates.length};}catch(e){throw Error(`${e.message}. Import ID ${batch}. Check Import history: if staging, remove it and retry; if complete, review the recorded report.`);}}
export async function readRoutines(){return allRows('routines','*');}
export async function addRoutine(routine){return check(await supabase.from('routines').insert(routine).select().single());}
export async function deleteRoutine(id){check(await supabase.from('routines').delete().eq('id',id));}
export async function getHunterDashboard(){let zone='UTC';try{zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';}catch{}return check(await supabase.rpc('get_hunter_dashboard',{p_timezone:zone}));}
export async function readWorkoutXP(workoutId){return check(await supabase.from('xp_events').select('id,kind,xp,detail').eq('workout_id',workoutId).order('id'));}
export async function saveWorkout(workout){await getHunterDashboard();return check(await supabase.rpc('save_native_workout',{p_workout:workout}));}
export async function logBodyweight(value,unit,date,key){return check(await supabase.rpc('log_bodyweight',{p_value:value,p_unit:unit,p_date:date,p_key:key}));}
export async function readRecordEvents(workoutId){return check(await supabase.from('personal_records').select('*').eq('workout_id',workoutId).eq('is_baseline',false));}

// Stage 5: the server owns all notification and rest-shield changes.
export async function logRestDay(){return check(await supabase.rpc('log_hunter_rest_day'));}
export async function readSystemInbox(){return check(await supabase.from('system_notifications').select('id,kind,title,body,xp,rank,created_at,read_at').order('id',{ascending:false}).limit(100));}
export async function readUnreadSystem(){return check(await supabase.from('system_notifications').select('id,kind,title,body,xp,rank,created_at,read_at').is('read_at',null).order('id',{ascending:true}).limit(100));}
export async function acknowledgeSystem(ids){if(ids.length)check(await supabase.rpc('read_system_notifications',{p_ids:ids}));}

export async function insertHevyRoutines(rows){
 if(!rows.length)return;
 check(await supabase.from('routines').upsert(rows,{onConflict:'id',ignoreDuplicates:true}));
}
