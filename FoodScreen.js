import {GoalSetup,GoalTotals} from './GoalSetup';
import {targetKey,setPlan,forDay} from './targets.mjs';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {AppState,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from '@expo/vector-icons/Ionicons';
import {Alert} from './platform';
import {newId} from './workout.mjs';
import foods from './foods.json';
import {dayKey,shiftDay,meals,fields,numberValue,tidy,totals,searchFoods,recentFoods,loadDiary,writeDiary} from './food.mjs';

const blue='#b0e2da',text='#edf6ff',muted='#b4c1cb',line='#ffffff21',panel='#1a232e';
const accent=[blue,'#d9c5a5','#b6b8d8'];
const mealIcons=['cafe-outline','sunny-outline','moon-outline','nutrition-outline'];
const s=StyleSheet.create({
 screen:{paddingHorizontal:20,paddingTop:16,paddingBottom:36,gap:18},
 row:{flexDirection:'row',alignItems:'center',gap:10},
 split:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6},
 title:{color:text,fontSize:30,letterSpacing:-.8,fontWeight:'600'},
 name:{color:text,fontWeight:'600',fontSize:16},
 note:{fontSize:13,color:muted,lineHeight:19},
 icon:{width:44,minHeight:44,alignItems:'center',justifyContent:'center'},
 card:{padding:18,borderRadius:23,backgroundColor:panel,borderWidth:1,borderColor:line,gap:16},
 btn:{minHeight:48,justifyContent:'center',alignItems:'center',backgroundColor:blue,borderRadius:12,padding:10},
 input:{borderWidth:1,borderColor:line,backgroundColor:panel,borderRadius:12,fontSize:16,color:text,minHeight:48,paddingHorizontal:12},
 item:{minHeight:60,flexDirection:'row',gap:10,alignItems:'center',paddingVertical:9},
 top:{borderTopWidth:1,borderColor:line},
 link:{color:blue,fontSize:15,fontWeight:'600'},
 error:{color:'#ffacb3',fontSize:14,lineHeight:20}
});
const Note=({children})=><Text style={s.note}>{children}</Text>;
function Icon({label,name,action,disabled,color=blue}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={action}
   style={({pressed})=>[s.icon,{opacity:disabled ? .25 : pressed ? .55 : 1}]}>
   <Ionicons name={name} size={22} color={color}/>
 </Pressable>;
}
function Action({label,action,disabled=false,secondary=false,color=blue}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={action} disabled={disabled}
   style={({pressed})=>[s.btn,secondary&&{backgroundColor:'transparent'},(pressed||disabled)&&{opacity:.55}]}>
   <Text style={[s.name,{color:secondary?color:'#07121b'}]}>{label}</Text>
 </Pressable>;
}
function Summary({values,small=false,goal,edit}){
 return <View dataSet={{surface:'glass'}} style={s.card}>
  {!small?<GoalTotals goal={goal} consumed={values[0]} edit={edit}/>:<View style={[s.row,{alignItems:'baseline',flexWrap:'wrap',gap:6}]}>
    <Text style={{color:text,fontSize:small?28:36,fontWeight:'700',fontVariant:['tabular-nums']}}>{Math.round(values[0]).toLocaleString('en-US')}</Text>
    <Text style={{color:muted,fontSize:16}}>{small?'kcal':'kcal logged'}</Text>
  </View>}
  <View style={s.split}>
    {accent.map((color,i)=><View key={i} style={{flex:1,gap:5}}>
      <View style={[s.row,{gap:5}]}><View style={{backgroundColor:color,width:7,height:7,borderRadius:4}}/><Note>{fields[i+1]}</Note></View>
      <Text style={[s.name,{fontVariant:['tabular-nums']}]}>{tidy(values[i+1])} g</Text>
    </View>)}
  </View>
 </View>;
}
function quantity(row){
 if(row.unit==='g')return row.amount+' g';
 if(row.unit==='serving')return row.amount+(row.amount===1?' serving':' servings');
 return row.amount+' × '+row.food[8]+' · '+tidy(row.amount*row.food[7])+' g';
}
function niceDate(key){
 return new Date(key+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',...(dayKey().slice(0,4)!==key.slice(0,4)?{year:'numeric'}:{})});
}
function Picker({rows,choose,custom}){
 const [query,setQuery]=useState(''),[limit,setLimit]=useState(12);
 const recent=useMemo(()=>recentFoods(rows),[rows]);
 const found=useMemo(()=>searchFoods(foods,query),[query]);
 const previous=recent.filter(r=>r.food[1].toLowerCase().includes(query.toLowerCase().trim())).slice(0,4);
 return <>
  <TextInput style={s.input} value={query} onChangeText={q=>{setQuery(q);setLimit(12);}}
    accessibilityLabel="Search foods" placeholder="Search foods" placeholderTextColor={muted} autoCapitalize="none" maxLength={80}/>
  <Pressable accessibilityRole="button" accessibilityLabel="Create custom food" onPress={()=>custom(query.trim())} style={[s.row,{minHeight:44}]}>
    <Ionicons name="add-circle-outline" size={22} color={blue}/><Text style={s.link}>Create custom food</Text>
  </Pressable>
  {!!previous.length&&<View><Text style={s.name}>Recent foods</Text>
    {previous.map(r=><Pressable accessibilityRole="button" accessibilityLabel={'Reuse '+r.food[1]} key={r.id} onPress={()=>choose(r.food,r)} style={s.item}>
      <View style={{flex:1,gap:3}}><Text style={{fontSize:15,color:text}}>{r.food[1]}</Text><Note>{quantity(r)} · {Math.round(totals([r])[0])} kcal</Note></View>
      <Ionicons name="arrow-forward" size={18} color={muted}/>
    </Pressable>)}
  </View>}
  <View style={{gap:6}}>
   <Text style={s.name}>{query.trim()?'Search results':'Common foods'}</Text>
   <Note>USDA estimates per 100 g. Choose the correct raw or cooked entry.</Note>
   {!found.length&&<Note>Try a shorter name or add the values from a label.</Note>}
   {found.slice(0,limit).map(f=><Pressable accessibilityRole="button" accessibilityLabel={f[1]} key={f[0]} onPress={()=>choose(f)} style={[s.item,s.top]}>
     <Text style={{color:text,fontSize:15,lineHeight:21,flex:1}}>{f[1]}</Text>
     <Note>{f[2]} kcal</Note><Ionicons name="chevron-forward" color={muted} size={16}/>
   </Pressable>)}
   {limit<found.length&&<Action label="Show more foods" secondary action={()=>setLimit(limit+20)}/>}
   <Note>USDA FoodData Central · SR Legacy, April 2018</Note>
  </View>
 </>;
}
function Field({label,value,set,numeric=true}){
 return <View style={{gap:6,flex:1}}>
   <Note>{label}</Note>
   <TextInput style={s.input} accessibilityLabel={label} keyboardType={numeric?'decimal-pad':'default'}
    maxLength={numeric?10:100} value={value} onChangeText={set} selectTextOnFocus={numeric}/>
 </View>;
}
function Editor({draft,save,busy,edit,error}){
 const [amount,setAmount]=useState(String(draft.amount)),[unit,setUnit]=useState(draft.unit);
 const custom=draft.food[0]===0;
 const [name,setName]=useState(draft.food[1]),[values,setValues]=useState(draft.food.slice(2,6).map(String));
 const [warning,warn]=useState('');
 const macros=values.map(v=>numberValue(v));
 const row={...draft,amount:numberValue(amount,true),unit,food:custom?[0,name.trim(),...macros]:draft.food};
 const valid=row.amount!==null&&!!name.trim()&&!macros.includes(null);
 const submit=()=>{
   if(!valid){warn('Enter a name, a positive quantity and all four nutrition values. Use 0 for a known zero.');return;}
   save(row);
 };
 function switchUnit(next){
   if(unit===next)return;
   const grams=draft.food[7];
   const n=numberValue(amount,true);
   setAmount(n===null?'':String(Number((next==='g'?n*grams:n/grams).toFixed(3))));
   setUnit(next);
 }
 return <>
  {custom?<>
   <Field numeric={false} label="Food name" value={name} set={setName}/>
   <View style={{gap:12}}>
     <Text style={s.name}>Nutrition per serving</Text>
     {[[0,1],[2,3]].map(pair=><View key={pair[0]} style={s.row}>{pair.map(i=>
       <Field key={i} label={fields[i]+(i===0?' (kcal)':' (g)')} value={values[i]} set={v=>setValues(old=>old.map((a,k)=>k===i?v:a))}/>)}</View>)}
   </View>
  </>:<View style={{gap:6}}>
    <Text style={[s.name,{fontSize:20}]}>{name}</Text>
    <Note>USDA #{draft.food[0]} · {draft.food[2]} kcal per 100 g</Note>
  </View>}
  {!!draft.food[7]&&<View style={s.row}>{['portion','g'].map(option=>
   <Pressable key={option} accessibilityRole="button" accessibilityState={{selected:unit===option}} onPress={()=>switchUnit(option)}
      style={[s.btn,{flex:1,backgroundColor:option===unit?'#ffffff0f':panel}]}>
     <Text style={[s.name,{color:option===unit?blue:muted,fontSize:14}]}>{option==='g'?'Grams':draft.food[8]}</Text>
   </Pressable>)}</View>}
  <View style={s.row}><Field label={unit==='g'?'Weight (g)':unit==='portion'?'Portions':'Servings'} value={amount} set={setAmount}/></View>
  {unit==='portion'&&<Note>1 {draft.food[8]} = {draft.food[7]} g</Note>}
  {valid&&<Summary values={totals([row])} small/>}
  {!!(error||(!valid&&warning))&&<Text accessibilityRole="alert" style={s.error}>{error||warning}</Text>}
  <Action label={busy?'Saving…':edit?'Save changes':'Add to '+draft.meal.toLowerCase()} disabled={busy} action={submit}/>
  {edit&&<Action label="Delete entry" secondary color="#ffa5ae" disabled={busy} action={()=>Alert.alert('Delete entry?',draft.food[1],[{text:'Cancel',style:'cancel'},{text:'Delete',style:'destructive',onPress:()=>save(draft,true)}])}/>}
 </>;
}
export default function FoodScreen({userId,visible}){
 const [plan,configure]=useState(null),[setup,openSetup]=useState(false);
 const [rows,setRows]=useState(null),[fail,setFail]=useState(false),[attempt,retry]=useState(0);
 const [today,setToday]=useState(()=>dayKey()),[date,setDate]=useState(null),[meal,setMeal]=useState(null);
 const [draft,setDraft]=useState(null),[edit,setEdit]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const lock=useRef(false);
 const day=date||today;
 useEffect(()=>{
   let live=true;
   setFail(false);
   Promise.all([loadDiary(AsyncStorage,userId),AsyncStorage.getItem(targetKey(userId))]).then(([v,raw])=>{
     if(!live)return;
     const saved=raw?JSON.parse(raw):null;
     configure(saved);openSetup(!saved);setRows(v);
   }).catch(()=>{if(live)setFail(true)});
   return ()=>{live=false};
 },[userId,attempt]);
 useEffect(()=>{
   if(!visible)return;
   const tick=()=>setToday(dayKey());
   tick();const t=setInterval(tick,30000),sub=AppState.addEventListener('change',tick);
   return ()=>{clearInterval(t);sub.remove()};
 },[visible]);
 const entries=useMemo(()=>rows?.filter(r=>r.day===day)||[],[rows,day]);
 function close(){setError('');setDraft(null);setMeal(null);setEdit(false)}
 function choose(food,previous){
   const now=Date.now();
   setDraft({id:newId(),created:now,day,meal,food,unit:previous?.unit||(food[0]===0?'serving':food[7]?'portion':'g'),amount:previous?.amount??(food[0]===0||food[7]?1:100)});
 }
 async function save(item,remove=false){
   if(lock.current)return;
   lock.current=true;setBusy(true);setError('');
   try{
     const row={...item,updated:Date.now()};
     await writeDiary(AsyncStorage,userId,row,remove);
     setRows(old=>remove?old.filter(r=>r.id!==row.id):edit?old.map(r=>r.id===row.id?row:r):[...old,row]);
     if(row.day!==dayKey())setDate(row.day);
     close();
   }catch{setError('Could not save on this device. Check available storage and try again.')}
   finally{lock.current=false;setBusy(false)}
 }
 if(!rows)return <View style={s.screen}>{fail?<><Note>Could not read the food diary on this device.</Note><Action label="Retry" action={()=>retry(x=>x+1)}/></>:<Note>Opening diary…</Note>}</View>;
 async function saveGoal(form){
   if(lock.current)return;
   lock.current=true;setBusy(true);setError('');
   try{
     const next=setPlan(plan,dayKey(),form);
     await AsyncStorage.setItem(targetKey(userId),JSON.stringify(next));
     configure(next);setDate(null);openSetup(false);
   }catch{setError('Could not save this goal. Please check device storage and retry.')}
   finally{lock.current=false;setBusy(false)}
 }
 if(setup)return <GoalSetup plan={plan} commit={saveGoal} cancel={()=>{openSetup(false);setError('')}} busy={busy} error={error}/>;
 if(meal)return <ScrollView key={draft?'edit':'choose'} keyboardShouldPersistTaps="handled" contentContainerStyle={s.screen}>
   <View style={s.split}>
    <View style={{flex:1}}><Text style={[s.title,{fontSize:23}]}>{edit?'Edit entry':meal}</Text><Note>{niceDate(draft?.day||day)}</Note></View>
    <Icon label={draft&&!edit?'Back to search':'Close'} name={draft&&!edit?'arrow-back':'close'} disabled={busy}
      action={()=>{if(draft&&!edit){setDraft(null);setError('')}else close()}}/>
   </View>
   {draft?<Editor draft={draft} edit={edit} error={error} busy={busy} save={save}/>:<Picker rows={rows} choose={choose} custom={name=>choose([0,name,'','','',''])}/>}
 </ScrollView>;
 const move=n=>{const next=shiftDay(day,n);setDate(next>=today?null:next)};
 return <ScrollView key="diary" contentContainerStyle={s.screen}>
  <View style={[s.split,{flexWrap:'wrap'}]}>
    <Text style={s.title}>Food</Text>
    <View style={[s.row,{gap:0}]}>
     <Icon label="Previous day" action={()=>move(-1)} name="chevron-back"/>
     <Pressable accessibilityRole="button" accessibilityLabel="Go to today" onPress={()=>setDate(null)} style={[s.icon,{width:'auto',minWidth:62}]}>
       <Text style={[s.name,{fontSize:15}]}>{day===today?'Today':niceDate(day)}</Text>
     </Pressable>
     <Icon label="Next day" disabled={day>=today} action={()=>move(1)} name="chevron-forward"/>
    </View>
  </View>
  <Summary values={totals(entries)} goal={forDay(plan,day)} edit={()=>openSetup(true)}/>
  <View style={{gap:4}}>
    <View style={s.split}><Text style={[s.name,{fontSize:19}]}>Meals</Text>
      {day!==today&&<Action label="Back to today" secondary action={()=>setDate(null)}/>}
    </View>
    {meals.map((name,i)=>{
      const items=entries.filter(r=>r.meal===name);
      return <View key={name} style={[i>0&&s.top,{paddingVertical:4}]}>
       <Pressable accessibilityRole="button" accessibilityLabel={'Add to '+name}
         onPress={()=>setMeal(name)} style={[s.item,{minHeight:58}]}>
         <Ionicons name={mealIcons[i]} size={22} color={muted}/>
         <Text style={[s.name,{flex:1}]}>{name}</Text>
         {!!items.length&&<Note>{Math.round(totals(items)[0])} kcal</Note>}
         <View style={{backgroundColor:'#ffffff10',borderRadius:18,padding:6}}><Ionicons name="add" size={21} color={blue}/></View>
       </Pressable>
       {items.map(r=><Pressable key={r.id} accessibilityRole="button" accessibilityLabel={'Edit '+r.food[1]}
          onPress={()=>{setEdit(true);setDraft(r);setMeal(name)}} style={[s.item,{paddingLeft:32,minHeight:48}]}>
         <View style={{flex:1,gap:3}}><Text style={{fontSize:15,color:text}}>{r.food[1]}</Text>
           <Note>{quantity(r)} · {Math.round(totals([r])[0])} kcal</Note></View>
         <Ionicons name="chevron-forward" size={16} color={muted}/>
       </Pressable>)}
      </View>;
    })}
  </View>
  <Note>Saved on this device only. Clearing app data removes these entries.</Note>
 </ScrollView>;
}
