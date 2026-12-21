import {ReviewSessions} from './FromHevy';
import {routineGroups,selectFile,chosenSessions,archiveSelection,copies} from './routineSelection.mjs';
import {dayKey} from './food.mjs';
import FoodScreen from './FoodScreen';
import Ionicons from '@expo/vector-icons/Ionicons';
import WebStatus from './WebStatus';
import {Alert} from './platform';
import React,{useState,useEffect,useMemo,useCallback,useRef} from 'react';
import {ActivityIndicator,AppState,Image,KeyboardAvoidingView,Platform,Pressable,ScrollView,StatusBar,StyleSheet,Switch,Text,TextInput,View} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {configured,supabase,callback,check,listenAuthLinks,googleLogin,getProfile,saveProfile,signedAvatar,chooseAvatar,selectExports,readRoutines,readHistory,listImports,rollbackImport,commitImport,insertHevyRoutines,getHunterDashboard,logRestDay,readSystemInbox,readUnreadSystem,acknowledgeSystem} from './backend';
import {makePreview,exerciseStats,weightKg,numeric} from './hevy.mjs';
import {library} from './library';
import WorkoutScreen from './WorkoutScreen';
import AnalyticsScreen from './AnalyticsScreen';
import HunterScreen from './HunterScreen';
import MediaScreen from './MediaScreen';
import SocialScreen from './SocialScreen';
import {levelProgress} from './hunter.mjs';
import {SystemCelebration,SystemInbox,AnimatedXP} from './SystemUI';
import {nextCelebration} from './system.mjs';
import {potentialRecords} from './potential.mjs';
const C={bg:'#0b1016',panel:'#1a232e',line:'#ffffff21',blue:'#b0e2da',text:'#edf6ff',muted:'#adb9c4',purple:'#b6b8d8',danger:'#ff9ea6'};
const S=StyleSheet.create({safe:{flex:1,backgroundColor:C.bg},scroll:{padding:20,paddingBottom:35,gap:16},logo:{color:C.blue,fontSize:30,fontWeight:'700',letterSpacing:7},eyebrow:{color:C.blue,fontSize:11,letterSpacing:1,fontWeight:'600'},heading:{color:C.text,fontSize:30,letterSpacing:-.8,fontWeight:'600'},sub:{color:C.text,fontSize:18,fontWeight:'700'},body:{color:C.text,fontSize:15,lineHeight:22},muted:{color:C.muted,fontSize:13,lineHeight:19},panel:{backgroundColor:C.panel,borderColor:C.line,borderWidth:1,borderRadius:20,padding:16,gap:12},input:{borderColor:C.line,borderWidth:1,borderRadius:10,padding:12,color:C.text,backgroundColor:C.bg,fontSize:16},button:{minHeight:46,borderRadius:10,backgroundColor:C.blue,alignItems:'center',justifyContent:'center',padding:12},buttonAlt:{backgroundColor:C.panel,borderWidth:1,borderColor:C.line},buttonText:{fontSize:14,fontWeight:'600',color:C.bg},row:{flexDirection:'row',alignItems:'center',gap:10},spread:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},tabs:{flexDirection:'row',marginHorizontal:12,marginBottom:8,marginTop:4,borderWidth:1,borderRadius:32,borderColor:C.line,backgroundColor:'#1c252e',padding:5},tab:{flex:1,alignItems:'center',justifyContent:'center',borderRadius:26,gap:3,minHeight:51,paddingVertical:5},error:{color:C.danger,lineHeight:20},notice:{borderLeftWidth:3,borderLeftColor:C.blue,padding:12,backgroundColor:'#10243a',borderRadius:8},rank:{fontSize:54,color:C.blue,fontWeight:'700'},metric:{color:C.text,fontSize:23,fontWeight:'600',fontVariant:['tabular-nums']},calendar:{flexDirection:'row',flexWrap:'wrap'},day:{width:'14.2857%',height:42,alignItems:'center',justifyContent:'center'},dayText:{color:C.text,fontWeight:'600'}});
const T=({children,style})=><Text style={[S.body,style]}>{children}</Text>;
const Muted=({children})=><Text style={S.muted}>{children}</Text>;
const Head=({tag,title,description})=><View style={{gap:5}}><Text style={S.eyebrow}>{tag}</Text><Text style={S.heading}>{title}</Text>{description&&<Muted>{description}</Muted>}</View>;
const Panel=({children,style})=><View dataSet={{surface:'glass'}} style={[S.panel,style]}>{children}</View>;
function Btn({title,onPress,alt=false,disabled=false}){return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({pressed})=>[S.button,alt&&S.buttonAlt,(disabled||pressed)&&{opacity:.55}]}><Text style={[S.buttonText,alt&&{color:C.text}]}>{title}</Text></Pressable>;}
function Field({label,value,onChangeText,...rest}){return <View style={{gap:6}}><Muted>{label}</Muted><TextInput style={S.input} placeholderTextColor={C.muted} value={value} onChangeText={onChangeText} {...rest}/></View>;}
const ErrorText=({error})=>error?<Text accessibilityRole="alert" style={S.error}>{error}</Text>:null;
const Screen=({children})=><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={S.scroll}>{children}</ScrollView>;
const formatNum=n=>n===null||n===undefined?'—':Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
function Auth(){const [mode,setMode]=useState('login'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');async function action(google=false){setError('');setNotice('');setBusy(true);try{if(google)await googleLogin();else if(mode==='signup'){const d=check(await supabase.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:callback}}));if(!d.session)setNotice('Check your email to confirm your account, then return here and sign in. If the link opens another browser, sign in here manually after confirming.');}else check(await supabase.auth.signInWithPassword({email:email.trim(),password}));}catch(e){setError(e.message);}finally{setBusy(false);}}
return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><Screen><View style={{paddingTop:48,paddingBottom:25,gap:15}}><Text style={S.logo}>ARISE</Text><Text style={S.eyebrow}>ARISE / 001</Text><Text style={[S.heading,{fontSize:36}]}>Your training.{'\n'}Your evolution.</Text><Muted>Real work. Real progress. No fabricated history.</Muted></View><Panel><Text style={S.sub}>{mode==='login'?'Enter the system':'Register a hunter'}</Text><Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email"/><Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode==='login'?'current-password':'new-password'}/><Btn title={busy?'Connecting…':mode==='login'?'Sign in':'Create account'} disabled={busy||!email.trim()||password.length<6} onPress={()=>action()}/><Btn title="Continue with Google" alt disabled={busy} onPress={()=>action(true)}/><ErrorText error={error}/>{notice?<View style={S.notice}><T>{notice}</T></View>:null}<Btn alt title={mode==='login'?'New hunter? Create account':'Already registered? Sign in'} disabled={busy} onPress={()=>{setMode(mode==='login'?'signup':'login');setError('');}}/></Panel></Screen></KeyboardAvoidingView>}
function Profile({session,go,hunter}){const [p,setP]=useState(null),[form,setForm]=useState({}),[avatar,setAvatar]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');const [edit,setEdit]=useState(false);const id=session.user.id;function set(k,v){setForm(f=>({...f,[k]:v}));}async function load(){try{const data=await getProfile(id);setP(data);setForm({username:data.username||'',bio:data.bio||'',body_weight_kg:data.body_weight_kg?.toString()||'',height_cm:data.height_cm?.toString()||'',is_public:data.is_public});setAvatar(await signedAvatar(data.avatar_path));}catch(e){setError(e.message);}}useEffect(()=>{load();},[id]);async function save(){setBusy(true);setError('');setNotice('');try{if(!/^[A-Za-z0-9_]{3,24}$/.test(form.username))throw Error('Username: 3–24 letters, numbers or underscores.');const parse=(v,label)=>{if(!v.trim())return null;if(!/^\d+(\.\d+)?$/.test(v)||Number(v)<=0)throw Error('Invalid '+label);return v;};const updated=await saveProfile(id,{...form,body_weight_kg:parse(form.body_weight_kg,'body weight'),height_cm:parse(form.height_cm,'height')});setP(updated);setNotice('Profile saved.');}catch(e){setError(e.message);}finally{setBusy(false);}}async function photo(){setBusy(true);setError('');try{const path=await chooseAvatar(id);if(path){const updated=await saveProfile(id,{avatar_path:path});setP(updated);setAvatar(await signedAvatar(path));}}catch(e){setError(e.message);}finally{setBusy(false);}}
return <Screen><Text style={S.heading}>Profile</Text><ErrorText error={error}/>{!p?<Btn title="Load profile" onPress={load}/>:<><Panel><View style={S.spread}><View style={[S.row,{flex:1}]}>{avatar?<Image source={{uri:avatar}} style={{width:60,height:60,borderRadius:30}}/>:<View style={{width:60,height:60,borderRadius:30,borderWidth:1,borderColor:C.blue,alignItems:'center',justifyContent:'center'}}><Text style={S.sub}>{(p.username||'A').slice(0,1).toUpperCase()}</Text></View>}<View style={{flex:1}}><Text style={S.sub}>{p.username||'Unregistered'}</Text><Muted>Level {hunter?.level??p.level} • {hunter?.xp??p.total_xp} XP</Muted></View></View><View><Text style={S.eyebrow}>RANK</Text><Text style={S.rank}>{hunter?.rank??p.rank}</Text></View></View><AnimatedXP fraction={levelProgress(hunter?.xp??p.total_xp).fraction}/>
{hunter?.hevyXP>0&&<Muted>Includes {hunter.hevyXP.toLocaleString('en-US')} XP from {hunter.hevyDays} Hevy days</Muted>}<View style={S.spread}><Muted>Current streak: {hunter?.streak??p.current_streak??'—'}</Muted><Muted>Best: {hunter?.bestStreak??p.best_streak??'—'}</Muted></View></Panel></>}
 <Panel style={{gap:0}}>
   {[
     ['people-outline','Community feed',()=>go('Feed')],
     ['shield-outline','Hunter rank & quests',()=>go('Hunter')],
     ['images-outline','Training gallery',()=>go('Gallery')],
     ['cloud-upload-outline','Import from Hevy',()=>go('Import')],
     ...(p?[['person-outline','Edit profile',()=>setEdit(!edit)]]:[])
   ].map(([icon,label,act],i)=><Pressable key={label} accessibilityRole="button" accessibilityLabel={label} onPress={act}
     style={[S.row,{minHeight:51,borderTopWidth:i?1:0,borderColor:C.line}]}>
      <Ionicons name={icon} size={21} color={C.blue}/>
      <Text style={[S.body,{flex:1}]}>{label}</Text>
      <Ionicons name={label==='Edit profile'?(edit?'chevron-up':'chevron-down'):'chevron-forward'} size={17} color={C.muted}/>
   </Pressable>)}
 </Panel>
 {p&&edit&&<Panel><Btn alt title="Change profile photo" disabled={busy} onPress={photo}/>
 <Field label="Username" value={form.username} onChangeText={v=>set('username',v)} autoCapitalize="none" maxLength={24}/><Field label="Bio" value={form.bio} onChangeText={v=>set('bio',v)} multiline maxLength={500}/><Field label="Body weight (kg)" value={form.body_weight_kg} onChangeText={v=>set('body_weight_kg',v)} keyboardType="decimal-pad"/><Field label="Height (cm)" value={form.height_cm} onChangeText={v=>set('height_cm',v)} keyboardType="decimal-pad"/><View style={S.spread}><View style={{flex:1}}><T>Public profile</T><Muted>Public posts are visible to all signed-in hunters. Private profiles require approved followers.</Muted></View><Switch value={form.is_public} onValueChange={v=>set('is_public',v)} trackColor={{true:C.blue}}/></View><Btn title={busy?'Saving…':'Save profile'} disabled={busy} onPress={save}/>{notice?<Muted>{notice}</Muted>:null}</Panel>}<Btn alt title="Sign out" onPress={()=>supabase.auth.signOut().then(check).catch(e=>setError(e.message))}/></Screen>}
function SetDetails({r}){return <View style={{paddingVertical:7,borderTopWidth:1,borderColor:C.line}}><T>{r.set_index!==undefined?`Set ${Number(r.set_index)+1} · `:''}{r.set_type||'Unspecified'}{r.weight_kg?` · ${r.weight_kg} kg`:''}{r.weight_lbs?` · ${r.weight_lbs} lb`:''}{r.reps?` × ${r.reps} reps`:''}{r.duration_seconds?` · ${r.duration_seconds}s`:''}{r.distance_km?` · ${r.distance_km} km`:''}{r.distance_miles?` · ${r.distance_miles} mi`:''}</T>{Object.entries(r).filter(([k,v])=>v!==''&&!['title','start_time','end_time','description','exercise_title','exercise_notes','superset_id','set_index','set_type','weight_kg','weight_lbs','reps','duration_seconds','distance_km','distance_miles'].includes(k)).map(([k,v])=><Muted key={k}>{k}: {v}</Muted>)}</View>}
function WorkoutCard({w,onMedia,onShare,children}){const [open,setOpen]=useState(false);const sets=w.exercises.reduce((n,e)=>n+e.sets.length,0);const vol=w.exercises.reduce((n,e)=>n+e.sets.reduce((v,r)=>v+(weightKg(r)??0)*(numeric(r.reps)??0),0),0);return <Panel><Pressable onPress={()=>setOpen(!open)} accessibilityRole="button"><View style={S.spread}><View style={{flex:1,gap:4}}><Text style={S.sub}>{w.title}</Text><Muted>{w.originalStart||w.start} • {w.exercises.length} {w.exercises.length===1?'exercise':'exercises'} • {sets} {sets===1?'set':'sets'}</Muted><Muted>{formatNum(vol)} kg total logged volume</Muted></View><T>{open?'−':'⌄'}</T></View></Pressable>{children}{open&&<><Muted>End: {w.originalEnd||w.end||'Not exported'}</Muted>{w.durationSeconds!=null&&<Muted>Duration: {Math.floor(w.durationSeconds/60)} min {w.durationSeconds%60} sec</Muted>}{w.notes?<T>{w.notes}</T>:null}{onShare&&w.id?<Btn title="Share workout to community" onPress={()=>onShare({workoutId:w.id,label:w.title})}/>:null}{onMedia&&w.id?<Btn alt title="Workout photos & videos" onPress={()=>onMedia({workoutId:w.id,label:w.title})}/>:null}{w.exercises.map((e,i)=><View key={i} style={{gap:5}}><Text style={[S.sub,{color:C.blue,fontSize:16}]}>{i+1}. {e.name}</Text>{e.mappedName&&e.mappedName!==e.name?<Muted>Mapped to {e.mappedName}</Muted>:null}{e.notes?<Muted>{e.notes}</Muted>:null}{e.superset?<Muted>Superset: {e.superset}</Muted>:null}{e.sets.map((r,j)=><View key={j}><SetDetails r={r}/>{onMedia&&e.setIds?.[j]?<Btn alt title="Set media / form check" onPress={()=>onMedia({workoutId:w.id,setId:e.setIds[j],label:`${w.title} · ${e.name} · Set ${j+1}`})}/>:null}</View>)}</View>)}</>}</Panel>}
function Pager({page,setPage,total,size=10}){const pages=Math.max(1,Math.ceil(total/size));return <View style={S.spread}><Btn alt title="Previous" disabled={page===0} onPress={()=>setPage(page-1)}/><Muted>{page+1} / {pages}</Muted><Btn alt title="Next" disabled={page+1>=pages} onPress={()=>setPage(page+1)}/></View>}
function ImportScreen({go,refresh,hunter,onRoutines}){
 const [files,setFiles]=useState([]),[preview,setPreview]=useState(null),[maps,setMaps]=useState({});
 const [choice,setChoice]=useState(new Map()),[allHistory,keepAll]=useState(false);
 const [mappingOpen,showMapping]=useState(false),[mp,setMp]=useState(0),[mappingPage,setMappingPage]=useState(0),[warningPage,setWarningPage]=useState(0);
 const [batches,setBatches]=useState([]),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState(''),[report,setReport]=useState(null);
 const saving=useRef(false),today=hunter?.day||dayKey();
 const updateBatches=()=>listImports().then(setBatches).catch(e=>setError(e.message));
 useEffect(()=>{updateBatches()},[]);
 async function pick(){
   setBusy(true);setError('');setStatus('Opening files…');
   try{
     const next=await selectExports();if(!next.length)return;
     setFiles([]);setPreview(null);setReport(null);setStatus('Checking saved routines…');
     const [data,saved]=await Promise.all([readHistory(),readRoutines()]);
     const known=[...data.workouts,...data.measurements].filter(w=>w.source==='hevy').map(w=>w.sourceKey);
     const p=makePreview(next,known,library);
     p.groups=routineGroups(p,data.workouts,saved,today);
     setChoice(new Map());keepAll(false);setMaps(p.mappings);showMapping(false);
     setMp(0);setMappingPage(0);setWarningPage(0);setFiles(next);setPreview(p);
   }catch(e){setError(e.message)}
   finally{setBusy(false);setStatus('')}
 }
 const chosen=useMemo(()=>preview?selectFile(preview,preview.groups,choice,allHistory):null,[preview,choice,allHistory]);
 const count=chosen?.routineKeys.size||0;
 const action=count?'Save '+count+' routine'+(count===1?'':'s'):chosen?.hasNew?'Import history':'Select routines';
 async function commit(){
   if(saving.current||!chosen||(!chosen.hasNew&&!count))return;
   saving.current=true;setBusy(true);setError('');setStatus('Saving…');
   try{
     const r=chosen.hasNew?await commitImport(archiveSelection(files,chosen),chosen,maps,setStatus):{workouts:0,measurements:0};
     setStatus('Refreshing history…');
     const data=await refresh();
     let saved=0,problem='';
     if(count){
       try{
         if(!data)throw Error('History could not be refreshed.');
         const rows=copies(chosenSessions(data.workouts,chosen.routineKeys,today));
         await insertHevyRoutines(rows);saved=rows.length;
       }catch(e){problem='Select the same CSV again to retry saving your routines. Previously imported workouts will be skipped. '+e.message}
       onRoutines();
     }
     setPreview(null);setFiles([]);setReport({...r,saved,problem});await updateBatches();
   }catch(e){setError(e.message);await updateBatches()}
   finally{saving.current=false;setBusy(false);setStatus('')}
 }
function undo(batch){Alert.alert(batch.status==='staging'?'Remove unfinished import?':'Reverse this import?', 'Reversing removes this batch and recalculates Hevy XP, level and rank. Routines saved separately will stay. Attached photos and videos remain in your private gallery, unlinked from deleted workouts. Keep your original Hevy CSV files.',[{text:'Cancel',style:'cancel'},{text:'Remove',style:'destructive',onPress:async()=>{setBusy(true);try{await rollbackImport(batch.id);refresh();await updateBatches();}catch(e){setError(e.message);}finally{setBusy(false);}}}]);}
 const names=preview?Object.keys(preview.mappings):[];
 return <Screen>
  <Head tag="Training data" title="Import from Hevy"/>
  <ErrorText error={error}/>
  {!preview&&!report&&<Muted>Select your Hevy workouts CSV. You can reuse a previous file without repeating workouts or XP.</Muted>}
  {!preview?<Btn title="Select CSV files" onPress={pick} disabled={busy}/>:<View style={S.spread}>
    <View style={{flex:1}}><Muted>{files.map(f=>f.name).join(', ')}</Muted></View>
    <Pressable accessibilityRole="button" disabled={busy} onPress={pick} style={{padding:10}}><Text style={{color:C.blue,fontWeight:'600'}}>Change file</Text></Pressable>
  </View>}
  {busy&&<View style={S.row}><ActivityIndicator color={C.blue}/><Muted>{status}</Muted></View>}
  {preview&&<>
    {preview.workouts.length>0&&<ReviewSessions key={files.map(f=>f.name).join(',')} groups={preview.groups} choice={choice} change={setChoice} busy={busy}/>}
    {preview.accepted.length>0&&<Panel>
      <View style={S.spread}>
       <View style={{flex:1,gap:5}}>
        <T>Include other workouts in History</T>
        <Muted>Optional. Adds eligible XP without saving extra routines.</Muted>
       </View>
       <Switch accessibilityLabel="Include other workouts in History" disabled={busy} value={allHistory} onValueChange={keepAll}/>
      </View>
    </Panel>}
    {preview.warnings.length>0&&<Panel><Text style={S.sub}>Warnings ({preview.warnings.length})</Text>{preview.warnings.slice(warningPage*10,warningPage*10+10).map((w,i)=><Muted key={i}>{w}</Muted>)}<Pager page={warningPage} setPage={setWarningPage} total={preview.warnings.length}/></Panel>}
    {chosen.accepted.length>0&&<Panel>
     <Pressable accessibilityRole="button" accessibilityLabel="Exercise mapping" accessibilityState={{expanded:mappingOpen}} style={[S.spread,{minHeight:44}]} onPress={()=>showMapping(!mappingOpen)}>
      <Text style={S.sub}>Exercise mapping</Text>
      <Ionicons name={mappingOpen?'chevron-up':'chevron-down'} size={20} color={C.muted}/>
     </Pressable>
     {mappingOpen&&<><Muted>Blank fields keep original names. Changes apply to new workouts.</Muted>
     {names.slice(mappingPage*10,mappingPage*10+10).map(n=><Field key={n} label={n} value={maps[n]||''} onChangeText={v=>setMaps(m=>({...m,[n]:v}))} placeholder="Keep original name"/>)}
     <Pager page={mappingPage} setPage={setMappingPage} total={names.length}/></>}
    </Panel>}
    {preview.acceptedMeasurements.length>0&&<>
      <Text style={S.sub}>Review measurements</Text>
      {preview.acceptedMeasurements.slice(mp*10,mp*10+10).map((m,i)=><Panel key={i}><T>{m.raw.date}</T>{Object.entries(m.raw).filter(([k,v])=>k!=='date'&&v!=='').map(([k,v])=><Muted key={k}>{k} {v}</Muted>)}</Panel>)}
      <Pager page={mp} setPage={setMp} total={preview.acceptedMeasurements.length}/>
    </>}
    <Muted>{chosen.hasNew?chosen.accepted.length+' new workouts · '+chosen.acceptedMeasurements.length+' new measurements':'Existing history and XP stay the same.'}</Muted>
    <Btn title={action} disabled={busy||(!count&&!chosen.hasNew)} onPress={()=>Alert.alert('Save your choices?',
       [count+' selected for Saved routines.',chosen.hasNew?chosen.accepted.length+' new workouts and '+chosen.acceptedMeasurements.length+' new measurements will enter History.':'No new history or XP.',chosen.excluded?chosen.excluded+' unselected workouts will be skipped.':''].filter(Boolean).join('\n'),
       [{text:'Cancel',style:'cancel'},{text:'Save',onPress:commit}])}/>
  </>}
  {report&&<Panel>
   <Text style={S.heading}>{report.saved} {report.saved===1?'routine':'routines'} saved</Text>
   <Muted>{report.workouts} new workouts · {report.measurements} new measurements</Muted>
   <ErrorText error={report.problem}/>
   <Btn title="View saved routines" onPress={()=>go('Train')}/>
   <Btn alt title="Open workout history" onPress={()=>go('History')}/>
  </Panel>}
  {!preview&&<Panel><Text style={S.sub}>Import history</Text>
{hunter?.hevyXP!=null?<Muted>{hunter.hevyDays} credited days · {hunter.hevyXP} XP from Hevy</Muted>:batches.length>0?<Muted>Apply database update 008 to count historical XP.</Muted>:null}{!batches.length?<Muted>No imports yet.</Muted>:batches.map(b=><View key={b.id} style={{gap:8,borderTopWidth:1,borderColor:C.line,paddingTop:12}}><Muted>{new Date(b.created_at).toLocaleString()} · {b.status}</Muted>{b.report?<T>{b.report.workouts} workouts · {b.report.sets} sets · {b.report.measurements} measurements</T>:null}<Btn alt title={b.status==='staging'?'Remove unfinished import':'Reverse import'} disabled={busy} onPress={()=>undo(b)}/></View>)}</Panel>}</Screen>}
function History({data,loading,error,reload,go,onMedia,onShare}){const [month,setMonth]=useState(()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),1);}),[selected,setSelected]=useState(null),[page,setPage]=useState(0);const workouts=data.workouts;const days=new Set(workouts.map(w=>w.start.slice(0,10)));const restDays=new Set((data.restDays||[]).map(r=>r.protected_day));const prefix=`${month.getFullYear()}-${String(month.getMonth()+1).padStart(2,'0')}`;const shown=selected?workouts.filter(w=>w.start.startsWith(selected)):workouts;const count=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();function move(n){setMonth(new Date(month.getFullYear(),month.getMonth()+n,1));setSelected(null);setPage(0);}return <Screen><Text style={S.heading}>Workout history</Text><ErrorText error={error}/><Btn alt title={loading?'Loading…':'Refresh history'} disabled={loading} onPress={reload}/><Panel><View style={S.spread}><Btn alt title="‹" onPress={()=>move(-1)}/><Text style={S.sub}>{month.toLocaleDateString('en-US',{month:'long',year:'numeric'})}</Text><Btn alt title="›" onPress={()=>move(1)}/></View><View style={S.calendar}>{['S','M','T','W','T','F','S'].map((d,i)=><View key={i} style={S.day}><Muted>{d}</Muted></View>)}{Array.from({length:month.getDay()},(_,i)=><View key={'blank'+i} style={S.day}/>)}{Array.from({length:count},(_,i)=>{const day=`${prefix}-${String(i+1).padStart(2,'0')}`,hit=days.has(day),rest=restDays.has(day);return <Pressable key={day} accessibilityLabel={`${day}${hit?', workout logged':''}${rest?', protected rest day':''}`} onPress={()=>{setSelected(day);setPage(0);}} style={S.day}><View style={{backgroundColor:selected===day?C.text:hit?C.blue:rest?C.purple:'transparent',width:32,height:32,borderRadius:9,alignItems:'center',justifyContent:'center'}}><Text style={[S.dayText,(hit||rest||selected===day)&&{color:C.bg}]}>{i+1}</Text></View></Pressable>;})}</View><Muted>Blue = workout · Purple = protected rest · White = selected. Select a day to filter.</Muted>{workouts.length>0&&<Btn alt title="Jump to latest workout" onPress={()=>{const [y,m]=workouts[0].start.split('-').map(Number);setMonth(new Date(y,m-1,1));setSelected(null);setPage(0);}}/>}</Panel>{selected&&<Btn alt title={`Clear ${selected} filter`} onPress={()=>{setSelected(null);setPage(0);}}/>}{!shown.length&&!loading?<Panel><T>{selected&&restDays.has(selected)?'Protected rest day. No workout or XP added.':selected?'No workouts on this date.':'No workouts yet.'}</T>{!workouts.length&&<Btn title="Import actual Hevy history" onPress={()=>go('Import')}/>}</Panel>:shown.slice(page*10,page*10+10).map(w=><WorkoutCard key={w.id} w={w} onMedia={onMedia} onShare={onShare}/>)}{shown.length>10&&<Pager page={page} setPage={setPage} total={shown.length}/>}</Screen>}
const destinations = {
  Train:'barbell', Food:'restaurant', Progress:'stats-chart', Profile:'person'
};
function Navigation({tab, select}) {
  return <View nativeID="arise-dock" style={S.tabs}>
    {Object.entries(destinations).map(([name, icon])=>{
      const active=(destinations[tab]?tab:tab==='History'?'Progress':'Profile')===name, color=active?'#d1faf3':C.muted;
      return <Pressable key={name} accessibilityRole="tab" accessibilityLabel={name}
        accessibilityState={{selected:active}} style={[S.tab,active&&{backgroundColor:'#d7fffa1a'}]} onPress={()=>select(name)}>
        <Ionicons name={active?icon:icon+'-outline'} size={21} color={color}/>
        <Text style={{color,fontWeight:active?'700':'500',fontSize:11,textAlign:'center'}}>{name}</Text>
      </Pressable>;
    })}
  </View>;
}
function TopBar({hunter, count, openHunter, openInbox,back}) {
  return <View style={{flexDirection:'row',alignItems:'center',gap:8,paddingLeft:20,paddingRight:10,minHeight:56}}>
    {back?<Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={back} style={[S.row,{flex:1,minHeight:44,gap:4}]}>
      <Ionicons name="chevron-back" color={C.blue} size={19}/><Text style={{fontSize:16,color:C.blue}}>Back</Text>
    </Pressable>:<Text style={[S.logo,{fontSize:18,letterSpacing:3,flex:1,color:C.text}]}>ARISE</Text>}
    <Pressable accessibilityRole="button" accessibilityLabel={hunter?`Hunter rank ${hunter.rank}, level ${hunter.level}`:'Hunter'}
      onPress={openHunter} style={{minHeight:44,justifyContent:'center'}}>
      <Text style={{fontSize:13,fontWeight:'600',color:C.muted}}>{hunter?`${hunter.rank}-Rank  ·  Lv ${hunter.level}`:'Hunter'}</Text>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={`Notifications, ${count} unread`} onPress={openInbox}
      style={{width:44,height:44,justifyContent:'center',alignItems:'center'}}>
      <Ionicons name="notifications-outline" size={22} color={C.text}/>
      {count>0&&<View style={{position:'absolute',top:5,right:1,backgroundColor:C.blue,borderRadius:10,minWidth:17,paddingHorizontal:3}}>
        <Text style={{fontWeight:'600',color:C.bg,fontSize:10,lineHeight:16,textAlign:'center'}}>{count>=100?'99+':count}</Text>
      </View>}
    </Pressable>
  </View>;
}
function Home({session}){
 const [shareTarget,setShareTarget]=useState(null); const openShare=target=>{setShareTarget(target);setTab('Feed');};
 const [mediaTarget,setMediaTarget]=useState(null);
 const openMedia=target=>{setMediaTarget(target);setTab('Media');};
 const navigate=t=>{if(t==='Gallery')openMedia(null);else setTab(t);};
 const [tab,changeTab]=useState('Train'),[data,setData]=useState({workouts:[],measurements:[]}),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const [foodOpened,setFoodOpened]=useState(false);
 const [routineVersion,bumpRoutines]=useState(0);
 const trail=useRef([]);
 function setTab(t){
   if(t==='Food')setFoodOpened(true);
   if(destinations[t])trail.current=[];
   else if(tab!==t)trail.current.push(tab);
   changeTab(t);
 }
 function back(){
   if(tab==='Feed')setShareTarget(null);
   changeTab(trail.current.pop()||'Profile');
 }
 const [hunter,setHunter]=useState(null),[hunterLoading,setHunterLoading]=useState(false),[hunterError,setHunterError]=useState('');const hunterRequest=useRef(0);
 const [inbox,setInbox]=useState([]),[unread,setUnread]=useState([]),[inboxError,setInboxError]=useState(''),[inboxLoading,setInboxLoading]=useState(false),[restBusy,setRestBusy]=useState(false),[ackBusy,setAckBusy]=useState(false),[ackError,setAckError]=useState('');
 const inboxRequest=useRef(0),seen=useRef(new Set()),ackLock=useRef(false),restLock=useRef(false);
 const refreshInbox=useCallback(async()=>{const seq=++inboxRequest.current;setInboxLoading(true);setInboxError('');try{const [all,pending]=await Promise.all([readSystemInbox(),readUnreadSystem()]);if(seq===inboxRequest.current){setInbox(all);setUnread(pending);}}catch(e){if(seq===inboxRequest.current)setInboxError(e.message);}finally{if(seq===inboxRequest.current)setInboxLoading(false);}},[]);
 const celebration=useMemo(()=>nextCelebration(unread,seen.current),[unread]);
 const potential=useMemo(()=>potentialRecords(data.workouts,hunter?.day),[data.workouts,hunter?.day]);
 const markRead=useCallback(async ids=>{if(ackLock.current)return;ackLock.current=true;setAckBusy(true);setAckError('');try{await acknowledgeSystem(ids);ids.forEach(id=>seen.current.add(String(id)));setUnread(old=>old.filter(e=>!seen.current.has(String(e.id))));setInbox(old=>old.map(e=>ids.includes(e.id)?{...e,read_at:e.read_at||new Date().toISOString()}:e));await refreshInbox();}catch(e){setAckError(e.message);setInboxError(e.message);}finally{ackLock.current=false;setAckBusy(false);}},[refreshInbox]);
 const reload=useCallback(async()=>{setLoading(true);setError('');try{const fresh=await readHistory();setData(fresh);return fresh;}catch(e){setError(e.message);}finally{setLoading(false);}},[]);
 const refreshHunter=useCallback(async()=>{const seq=++hunterRequest.current;setHunterLoading(true);setHunterError('');try{const h=await getHunterDashboard();if(seq===hunterRequest.current){setHunter(h);await refreshInbox();}}catch(e){if(seq===hunterRequest.current)setHunterError(e.message);}finally{if(seq===hunterRequest.current)setHunterLoading(false);}},[refreshInbox]);
 useEffect(()=>{reload();refreshHunter();const sub=AppState.addEventListener('change',s=>{if(s==='active')refreshHunter();});return()=>sub.remove();},[reload,refreshHunter]);
 useEffect(()=>{if(tab==='Hunter'||tab==='Profile'||tab==='Train'||tab==='System'){refreshHunter();const timer=setInterval(()=>{if(AppState.currentState==='active')refreshHunter();},60000);return()=>clearInterval(timer);}},[tab,refreshHunter]);
 const reserveRest=useCallback(()=>{if(restLock.current)return;Alert.alert('Register a rest day?','Use this week’s shield for today. No XP or training day is added. Training today returns the shield.',[{text:'Cancel',style:'cancel'},{text:'Register rest day',onPress:async()=>{if(restLock.current)return;restLock.current=true;setRestBusy(true);setHunterError('');try{const h=await logRestDay();setHunter(h);await Promise.all([refreshHunter(),reload()]);}catch(e){setHunterError(e.message);Alert.alert('Rest day not registered',e.message);}finally{restLock.current=false;setRestBusy(false);}}}]);},[refreshHunter,reload]);
 const afterSave=useCallback(async()=>{const [fresh]=await Promise.all([reload(),refreshHunter()]);return fresh;},[reload,refreshHunter]);
 return <View style={{flex:1}}><TopBar back={!destinations[tab]?back:null} hunter={hunter} count={unread.length} openHunter={()=>setTab('Hunter')} openInbox={()=>{setTab('System');refreshInbox();}}/><View style={{flex:1}}><View style={{flex:1,display:tab==='Train'?'flex':'none'}}><WorkoutScreen routineVersion={routineVersion} userId={session.user.id} history={data.workouts} onSaved={afterSave} go={navigate} onMedia={target=>openMedia(target)} onShare={openShare} hunter={hunter} onRest={reserveRest} restBusy={restBusy} restError={hunterError} retryHunter={refreshHunter}/></View>
 {foodOpened&&<View style={{flex:1,display:tab==='Food'?'flex':'none'}}><FoodScreen userId={session.user.id} visible={tab==='Food'}/></View>}
 {tab==='Train'||tab==='Food'?null:tab==='Profile'?<Profile session={session} go={navigate} hunter={hunter}/>:tab==='Import'?<ImportScreen onRoutines={()=>bumpRoutines(v=>v+1)} go={setTab} refresh={afterSave} hunter={hunter}/>:tab==='History'?<History data={data} loading={loading} error={error} reload={reload} go={setTab} onMedia={openMedia} onShare={openShare}/>:tab==='Hunter'?<HunterScreen data={hunter} loading={hunterLoading} error={hunterError} refresh={refreshHunter} go={setTab} onRest={reserveRest} restBusy={restBusy} potential={potential} potentialLoading={loading} potentialError={error}/>:tab==='Feed'?<SocialScreen userId={session.user.id} history={data.workouts} target={shareTarget} onCloseTarget={()=>setShareTarget(null)}/>:tab==='Media'?<MediaScreen target={mediaTarget} history={data.workouts} onBack={back} onTarget={setMediaTarget}/>:tab==='System'?<SystemInbox events={inbox} loading={inboxLoading} error={inboxError||ackError} onRead={markRead} onRefresh={refreshInbox} onBack={back} unreadCount={unread.length}/>:<AnalyticsScreen openHistory={()=>setTab('History')} data={data} loading={loading} error={error} reload={reload}/>}</View><Navigation tab={tab} select={t=>{setShareTarget(null);setTab(t);}}/><SystemCelebration potential={potential} potentialLoading={loading||!hunter} potentialError={error} event={celebration} onDismiss={()=>celebration&&markRead(celebration.ids)} busy={ackBusy} error={ackError}/></View>
}
function Root(){const [session,setSession]=useState(null),[ready,setReady]=useState(false),[error,setError]=useState('');useEffect(()=>{if(!configured)return;let active=true;supabase.auth.getSession().then(r=>{if(active){if(r.error)setError(r.error.message);setSession(r.data?.session||null);setReady(true);}}).catch(e=>{if(active){setError(e.message);setReady(true);}});const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>{setSession(s);setReady(true);});const stop=listenAuthLinks(e=>setError(e.message));return()=>{active=false;subscription.unsubscribe();stop();};},[]);return <SafeAreaView nativeID="arise-shell" style={S.safe}><StatusBar barStyle="light-content"/><WebStatus/>{!configured?<Screen><Head tag="Setup" title="Connect ARISE" description="Create your Supabase project, run the included SQL migration and copy .env.example to .env with your project's public credentials. Restart Expo or rebuild the website."/></Screen>:!ready?<View style={{flex:1,justifyContent:'center'}}><ActivityIndicator color={C.blue}/></View>:<>{error?<Text style={[S.error,{padding:12}]}>{error}</Text>:null}{session?<Home key={session.user.id} session={session}/>:<Auth/>}</>}</SafeAreaView>}
export default function App(){return <SafeAreaProvider><Root/></SafeAreaProvider>}
