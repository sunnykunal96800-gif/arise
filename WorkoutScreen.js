import {Alert} from './platform';
import TrainingHome,{Units} from './TrainingHome';
import React,{useEffect,useState,useRef,useMemo} from 'react';
import {Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {catalog} from './catalog';
import {previousSets,rawSetLabel,metrics} from './analytics.mjs';
import {readRoutines,addRoutine,deleteRoutine,saveWorkout,readRecordEvents,readWorkoutXP} from './backend';
import {newDraft,newId,blankSet,validSet,finishDraft,summary,routineFromDraft,types} from './workout.mjs';
const c={bg:'#0b1016',panel:'#1a232e',line:'#ffffff21',blue:'#b0e2da',text:'#edf6ff',muted:'#adb9c4',purple:'#b6b8d8'};
const s=StyleSheet.create({screen:{paddingHorizontal:20,paddingTop:16,gap:18,paddingBottom:36},panel:{backgroundColor:c.panel,borderColor:c.line,borderWidth:1,borderRadius:20,padding:14,gap:14},row:{flexDirection:'row',alignItems:'center',gap:8,flexWrap:'wrap'},heading:{color:c.text,fontSize:30,letterSpacing:-.8,fontWeight:'600'},sub:{color:c.text,fontSize:17,fontWeight:'600'},text:{color:c.text,fontSize:14},muted:{color:c.muted,fontSize:12},input:{color:c.text,backgroundColor:c.bg,borderColor:c.line,borderWidth:1,borderRadius:8,padding:10,minHeight:44,fontSize:16},button:{padding:11,minHeight:44,borderRadius:8,backgroundColor:c.blue,justifyContent:'center',alignItems:'center'},alt:{backgroundColor:c.panel,borderWidth:1,borderColor:c.line}});
const Txt=({children,style})=><Text style={[s.text,style]}>{children}</Text>;
const Small=({children})=><Text style={s.muted}>{children}</Text>;
const Button=({title,onPress,alt=false,disabled=false})=><Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.button,alt&&s.alt,disabled&&{opacity:.45}]}><Text style={{color:alt?c.text:c.bg,fontWeight:'600',fontSize:13}}>{title}</Text></Pressable>;
const Input=({style,...p})=><TextInput placeholderTextColor={c.muted} style={[s.input,style]} {...p}/>;
const clock=seconds=>`${Math.floor(Math.max(0,seconds)/60)}:${String(Math.floor(Math.max(0,seconds)%60)).padStart(2,'0')}`;
const confirm=(title,message,fn)=>Alert.alert(title,message,[{text:'Cancel',style:'cancel'},{text:'Confirm',onPress:fn}]);
export default function WorkoutScreen({userId,routineVersion,history,onSaved,go,hunter,onRest,restBusy,restError,retryHunter,onMedia,onShare}){
 const storageKey=`arise:draft:v2:${userId}`;
 const [draft,setDraft]=useState(null),[ready,setReady]=useState(false),[routines,setRoutines]=useState([]),[unit,setUnit]=useState('kg'),[now,setNow]=useState(Date.now()),[picker,setPicker]=useState(false),[query,setQuery]=useState(''),[muscle,setMuscle]=useState('All'),[equipment,setEquipment]=useState('All'),[error,setError]=useState(''),[busy,setBusy]=useState(false),[result,setResult]=useState(null),[routineMode,setRoutineMode]=useState(false);
 const [settings,setSettings]=useState(false);
 const busyRef=useRef(false), writes=useRef(Promise.resolve());
 const readSeq=useRef(0);
 async function reloadRoutines(){
   const seq=++readSeq.current;
   const next=await readRoutines();
   if(seq===readSeq.current)setRoutines(next);
 }
 async function loadRoutines(){try{await reloadRoutines()}catch(e){setError(e.message)}}
 useEffect(()=>{loadRoutines()},[storageKey,routineVersion]);
 useEffect(()=>{let active=true;AsyncStorage.getItem(storageKey).then(v=>{if(active&&v){const x=JSON.parse(v);setDraft(x.draft);setRoutineMode(!!x.routineMode);setUnit(x.draft?.unit||'kg');}}).catch(e=>{if(active)setError('Could not restore draft: '+e.message);}).finally(()=>{if(active)setReady(true);});return()=>{active=false;};},[storageKey]);
 // Serial writes prevent older keystrokes from overwriting newer draft state.
 useEffect(()=>{if(!ready)return;const value=draft?JSON.stringify({draft,routineMode}):null;writes.current=writes.current.catch(()=>{}).then(()=>value?AsyncStorage.setItem(storageKey,value):AsyncStorage.removeItem(storageKey)).catch(e=>setError('Draft not saved on device: '+e.message));},[draft,ready,routineMode,storageKey]);
 useEffect(()=>{if(!draft)return;const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t);},[!!draft]);
 function start(r=null,mode=false){setSettings(false);setError('');setResult(null);setPicker(false);setRoutineMode(mode);setNow(Date.now());setDraft(newDraft(r,unit));}
 function patch(p){setDraft(d=>({...d,...p}));}
 function changeExercise(id,fn){setDraft(d=>({...d,exercises:d.exercises.map(e=>e.id===id?fn(e):e)}));}
 function changeSet(id,i,p){changeExercise(id,e=>({...e,sets:e.sets.map((a,j)=>j===i?{...a,...p}:a)}));}
 function addExercise(name){if(draft.exercises.length>=100){setError('Maximum 100 exercises per workout.');return;}patch({exercises:[...draft.exercises,{id:newId(),name,notes:'',sets:[blankSet(draft.unit)]}]});setPicker(false);setQuery('');}
 function complete(e,i){const a=e.sets[i];if(a.done){changeSet(e.id,i,{done:false});return;}if(!validSet(a)){setError('Enter valid numbers and positive reps, duration or distance.');return;}setError('');const t=Date.now();setNow(t);setDraft(d=>({...d,restUntil:t+d.restSeconds*1000,exercises:d.exercises.map(x=>x.id===e.id?{...x,sets:x.sets.map((v,j)=>j===i?{...v,done:true,restSeconds:d.restSeconds}:v)}:x)}));}
 async function persistRoutine(){if(busyRef.current)return;busyRef.current=true;setBusy(true);setError('');try{const r=routineFromDraft(draft);if(!r.title||!r.exercises.length||r.exercises.some(e=>!e.sets.length))throw Error('Give your routine a name and add at least one set slot per exercise.');if(r.exercises.some(e=>e.sets.some(a=>[a.weight,a.reps,a.duration,a.distance].some(v=>v!=='')&&!validSet(a))))throw Error('Routine targets must form a valid set, or leave the set blank.');await addRoutine(r);await loadRoutines();if(routineMode){setDraft(null);setRoutineMode(false);}else Alert.alert('Routine saved');}catch(e){setError(e.message);}finally{busyRef.current=false;setBusy(false);}}
 async function finish(){if(busyRef.current)return;busyRef.current=true;setBusy(true);setError('');try{const w=draft.pending||finishDraft(draft);const report=summary(w,history.filter(x=>x.sourceKey!==w.key)); // freeze payload before sending, so retries cannot change a saved session
 setDraft(d=>({...d,pending:w}));writes.current=writes.current.catch(()=>{}).then(()=>AsyncStorage.setItem(storageKey,JSON.stringify({draft:{...draft,pending:w},routineMode:false})));await writes.current;const savedId=await saveWorkout(w);setDraft(null);setResult({...report,title:w.title,workoutId:savedId,records:null});try{const records=await readRecordEvents(savedId);setResult({...report,title:w.title,workoutId:savedId,records:records.map(r=>({name:r.exercise_name,label:metrics[r.metric],value:Number(r.value)}))});}catch(e){setError("Workout saved; record summary unavailable: "+e.message);}try{const rewards=await readWorkoutXP(savedId);setResult(r=>({...r,rewards}));}catch(e){setError("Workout saved; XP summary unavailable: "+e.message);}setPicker(false);await onSaved();}catch(e){setError(e.message+' — if a save was interrupted, retry the same workout.');}finally{busyRef.current=false;setBusy(false);}}
 const filtered=catalog.filter(x=>x.name.toLowerCase().includes(query.toLowerCase())&&(muscle==='All'||x.muscle===muscle)&&(equipment==='All'||x.equipment===equipment));
 const muscles=['All',...new Set(catalog.map(x=>x.muscle))],equipmentList=['All',...new Set(catalog.map(x=>x.equipment))];
 const previous=useMemo(()=>new Map((draft?.exercises||[]).map(e=>[e.name,previousSets(history,e.name,draft.start)])),[history,draft?.start,draft?.exercises]);
 const completed=draft?.exercises.reduce((n,e)=>n+e.sets.filter(x=>x.done).length,0)||0;
 return <ScrollView key={draft?.key||'home'} keyboardShouldPersistTaps="handled" contentContainerStyle={s.screen}>
 <View style={[s.row,{justifyContent:'space-between'}]}>
   <Text accessibilityRole="header" style={s.heading}>{draft?routineMode?'Build routine':'Active workout':'Train'}</Text>
   {ready&&!draft&&<Units unit={unit} select={setUnit}/>}
 </View>
 {error?<Txt style={{color:'#ff9ea6'}}>{error}</Txt>:null}
 {!ready?<Small>Restoring your draft…</Small>:!draft?<>
 {result&&<View dataSet={{surface:'glass'}} style={s.panel}><Txt style={{color:c.blue}}>WORKOUT COMPLETE</Txt><Text style={s.sub}>{result.title}</Text><Txt>{clock(result.durationSeconds)} duration · {result.sets} sets</Txt><Txt>{result.volume.toLocaleString('en-US',{maximumFractionDigits:2})} kg total working volume</Txt><Small>{result.records===null?"Record summary unavailable":`${result.records.length} improvements over previous records`}</Small>{(result.records||[]).map((r,i)=><Txt key={i}>{r.name} · {r.label}</Txt>)}{result.rewards?<><Txt style={{color:c.blue,fontWeight:'600'}}>SYSTEM / +{result.rewards.reduce((n,e)=>n+e.xp,0)} XP</Txt>{result.rewards.map(e=><Small key={e.id}>{e.detail} · +{e.xp} XP</Small>)}<Button title="View Hunter status" alt onPress={()=>go('Hunter')}/></>:null}{result.workoutId&&onShare?<Button title="Share workout to community" onPress={()=>onShare({workoutId:result.workoutId,label:result.title})}/>:null}{result.workoutId&&onMedia?<Button title="Attach workout photo / PR video" alt onPress={()=>onMedia({workoutId:result.workoutId,label:result.title})}/>:null}<Button title="View history" alt onPress={()=>go('History')}/></View>}
 <TrainingHome routines={routines} start={start} hunter={hunter} onRest={onRest} restBusy={restBusy}
    restError={restError} retryHunter={retryHunter}
    remove={r=>confirm('Remove routine?',r.title+' will be removed from Train. Your workout history and XP will stay the same.',async()=>{try{await deleteRoutine(r.id);await loadRoutines();}catch(e){setError(e.message);}})}/>
 </>:draft.pending?<View dataSet={{surface:'glass'}} style={s.panel}><Text style={s.sub}>Workout ready to save</Text><Small>A previous save may have been interrupted. Retry the same session safely. Editing is locked to avoid conflicting copies.</Small><Button title={busy?'Saving…':'Retry save'} disabled={busy} onPress={finish}/></View>:<>
 <View dataSet={{surface:'glass'}} style={s.panel}><Input accessibilityLabel="Workout name" placeholder="Workout name" maxLength={120} value={draft.title} onChangeText={title=>patch({title})}/>{!routineMode&&<><View style={[s.row,{justifyContent:'space-between'}]}>
  <Text style={s.sub}>{clock((now-draft.startedAt)/1000)}</Text><Small>{completed} {completed===1?'set':'sets'} completed</Small>
 </View>
 {draft.restUntil>now&&<View style={s.row}><Text style={s.sub}>Rest {clock((draft.restUntil-now)/1000)}</Text>
  <Button title="Skip" alt onPress={()=>patch({restUntil:null})}/>
  <Button title="+30s" alt onPress={()=>patch({restUntil:Math.max(Date.now(),draft.restUntil||0)+30000})}/>
 </View>}</>}
 <Pressable accessibilityRole="button" accessibilityState={{expanded:settings}} onPress={()=>setSettings(v=>!v)}
    style={[s.row,{minHeight:44,justifyContent:'space-between'}]}>
   <Text style={{color:c.blue,fontWeight:'600'}}>{settings?'Hide settings':'Settings & notes'}</Text>
   <Small>{draft.unit}{routineMode?'':' · '+draft.restSeconds+'s rest'} {settings?'−':'+'}</Small>
 </Pressable>
 {settings&&<>
   {!routineMode&&<><Small>Rest target</Small><View style={s.row}>
     {[60,90,120,180].map(x=><Button key={x} title={x+'s'} alt={draft.restSeconds!==x} onPress={()=>patch({restSeconds:x})}/>)}
     <Button title="Add 30s rest" alt onPress={()=>patch({restUntil:Math.max(Date.now(),draft.restUntil||0)+30000})}/>
   </View></>}
   <View style={[s.row,{justifyContent:'space-between'}]}><Small>Unit for new sets</Small><Units unit={draft.unit} select={unit=>patch({unit})}/></View>
   <Input accessibilityLabel="Workout notes" placeholder="Workout notes" multiline maxLength={10000} value={draft.notes} onChangeText={notes=>patch({notes})}/>
 </>}
 </View>
 {draft.exercises.map((e,ei)=><View key={e.id} style={s.panel}><Text style={[s.sub,{color:c.blue}]}>{e.name}</Text><View style={s.row}><Button title="↑" alt disabled={ei===0} onPress={()=>{const a=[...draft.exercises];[a[ei-1],a[ei]]=[a[ei],a[ei-1]];patch({exercises:a});}}/><Button title="Remove exercise" alt onPress={()=>confirm('Remove exercise?',e.name,()=>patch({exercises:draft.exercises.filter(x=>x.id!==e.id)}))}/></View><Input placeholder="Exercise notes" multiline maxLength={10000} value={e.notes} onChangeText={notes=>changeExercise(e.id,x=>({...x,notes}))}/>
 {e.sets.map((a,i)=><View key={i} style={{borderTopWidth:1,borderColor:c.line,paddingTop:10,gap:8,opacity:a.done ? .72 : 1}}><View style={s.row}><Txt>SET {i+1}</Txt><Button alt title={`${a.type} ›`} disabled={a.done} onPress={()=>changeSet(e.id,i,{type:types[(types.indexOf(a.type)+1)%types.length]})}/><Button alt title={a.unit} disabled={a.done||!!a.weight||!!a.distance} onPress={()=>changeSet(e.id,i,{unit:a.unit==='kg'?'lb':'kg'})}/></View>{!routineMode&&<Small>Previous {previous.get(e.name)?.date||'session'}: {rawSetLabel(previous.get(e.name)?.sets[i])}</Small>}<View style={s.row}>{[['weight',`Weight (${a.unit})`],['reps','Reps']].map(([k,label])=><View key={k} style={{flex:1,minWidth:90}}><Small>{label}</Small><Input editable={!a.done} keyboardType="decimal-pad" value={a[k]} onChangeText={v=>changeSet(e.id,i,{[k]:v})}/></View>)}</View><View style={s.row}>{[['duration','Time (sec)'],['distance',a.unit==='kg'?'Distance (km)':'Distance (mi)']].map(([k,label])=><View key={k} style={{flex:1,minWidth:90}}><Small>{label}</Small><Input editable={!a.done} keyboardType="decimal-pad" value={a[k]} onChangeText={v=>changeSet(e.id,i,{[k]:v})}/></View>)}</View><View style={s.row}>{!routineMode&&<Button title={a.done?'✓ Completed (undo)':'Complete set'} alt={a.done} onPress={()=>complete(e,i)}/>}<Button title="Remove set" alt onPress={()=>confirm('Remove set?',`Set ${i+1}`,()=>changeExercise(e.id,x=>({...x,sets:x.sets.filter((_,j)=>i!==j)})))}/></View></View>)}
 <Button title="+ Add set" alt disabled={e.sets.length>=200} onPress={()=>changeExercise(e.id,x=>({...x,sets:[...x.sets,blankSet(draft.unit)]}))}/></View>)}
 <Button title={picker?'Close exercise library':'+ Add exercise'} alt onPress={()=>setPicker(!picker)}/>{picker&&<View dataSet={{surface:'glass'}} style={s.panel}><Text style={s.sub}>Exercise library · {catalog.length}</Text><Input placeholder="Search exercises" value={query} onChangeText={setQuery}/><Small>Muscle group</Small><ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:6}}>{muscles.map(x=><Button key={x} title={x} alt={muscle!==x} onPress={()=>setMuscle(x)}/>)}</ScrollView><Small>Equipment</Small><ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:6}}>{equipmentList.map(x=><Button key={x} title={x} alt={equipment!==x} onPress={()=>setEquipment(x)}/>)}</ScrollView>{filtered.map(x=><Pressable key={x.name} onPress={()=>addExercise(x.name)} style={{paddingVertical:10,borderTopWidth:1,borderColor:c.line}}><Txt>{x.name}</Txt><Small>{x.muscle} · {x.equipment}</Small></Pressable>)}{query.trim()&&!catalog.some(x=>x.name.toLowerCase()===query.trim().toLowerCase())&&<Button title={`Add custom: ${query.trim().slice(0,160)}`} onPress={()=>addExercise(query.trim().slice(0,160))}/>}</View>}
 <Button title={busy?'Saving…':routineMode?'Save routine':'Save as routine'} alt disabled={busy} onPress={persistRoutine}/>{!routineMode&&<Button title={busy?'Saving…':'Finish workout'} disabled={busy||!completed} onPress={()=>confirm('Finish workout?',`Save ${completed} completed sets? Unchecked sets will not be saved.`,finish)}/>}<Button title="Discard draft" alt disabled={busy} onPress={()=>confirm('Discard draft?','Unsaved data will be removed.',()=>{setDraft(null);setPicker(false);setRoutineMode(false);})}/></>}
 </ScrollView>;
}
