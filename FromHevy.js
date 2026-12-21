import React,{useMemo,useState,useEffect} from 'react';
import {Pressable,Text,View,StyleSheet,TextInput} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {findSessions} from './routineSelection.mjs';

const mint='#b0e2da',white='#edf6ff',muted='#b5c1cc',line='#ffffff21';
const s=StyleSheet.create({
 group:{gap:12},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
 small:{fontSize:14,lineHeight:20,color:muted},title:{fontSize:17,fontWeight:'600',color:white},
 action:{minHeight:44,alignItems:'center',justifyContent:'center',paddingHorizontal:10,borderRadius:14,backgroundColor:'#ffffff0d',flexDirection:'row',gap:6},
 link:{fontSize:14,fontWeight:'600',color:mint,textAlign:'center'},
 search:{minHeight:46,borderRadius:14,paddingHorizontal:14,fontSize:16,color:white,borderColor:line,borderWidth:1,backgroundColor:'#ffffff08'},
 card:{padding:14,gap:10,borderWidth:1,borderColor:line,borderRadius:20,backgroundColor:'#ffffff09'},
 icon:{height:44,width:44,justifyContent:'center',alignItems:'center'},
 picked:{backgroundColor:'#b0e2da20',borderColor:mint},
});
function Action({label,title=label,onPress,disabled=false,accent=false,wide=false}){
 return <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={disabled} onPress={onPress}
  style={[s.action,accent&&{backgroundColor:mint},wide&&{flex:1},disabled&&{opacity:.48}]}>
  <Text style={[s.link,accent&&{color:'#102421'}]}>{label}</Text>
 </Pressable>;
}
export function sessionDate(r){
 return new Date(r.start.slice(0,10)+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})+' · '+r.start.slice(11,16);
}
function PickRow({group:g,selected,setChoice,busy}){
 const [more,expand]=useState(false);
 const n=Math.max(0,g.versions.findIndex(v=>v.id===selected));
 const [pos,move]=useState(n);
 useEffect(()=>{if(selected)move(n)},[selected,n]);
 const i=Math.min(pos,g.versions.length-1),r=g.versions[i];
 const picked=selected===r.id;
 function choose(id){
   setChoice(old=>{const next=new Map(old);if(id)next.set(g.group,id);else next.delete(g.group);return next});
 }
 function cycle(to){
   move(to);
   if(selected)choose(g.versions[to].already?null:g.versions[to].id);
 }
 return <View style={[s.card,picked&&s.picked]} dataSet={{surface:'glass'}}>
  <View style={s.row}>
   <Pressable accessibilityRole="checkbox" accessibilityLabel={r.title+' '+r.start.slice(0,16)}
    accessibilityState={{checked:r.already||picked,disabled:busy||r.already}} disabled={busy||r.already}
    style={[s.row,{flex:1,minHeight:52,gap:12}]} onPress={()=>choose(picked?null:r.id)}>
    <Ionicons name={picked||r.already?'checkmark-circle':'ellipse-outline'} size={24} color={picked?mint:muted}/>
    <View style={{flex:1,gap:4}}>
      <Text style={s.title}>{r.title}</Text>
      <Text style={s.small}>{sessionDate(r)}</Text>
      {r.already&&<Text style={{color:mint}}>Already saved</Text>}
    </View>
   </Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel={'Details '+r.title} accessibilityState={{expanded:more}} style={s.icon} onPress={()=>expand(!more)}>
    <Ionicons name={more?'chevron-up':'chevron-down'} size={19} color={muted}/>
   </Pressable>
  </View>
  {more?<>{g.versions.length>1&&<View style={s.row}>
   <Action label="Newer" title={'Newer '+r.title} disabled={busy||!i} onPress={()=>cycle(i-1)}/>
   <Text style={s.small}>{i+1} / {g.versions.length}</Text>
   <Action label="Older" title={'Older '+r.title} disabled={busy||i+1===g.versions.length} onPress={()=>cycle(i+1)}/>
  </View>}
  {r.exercises.map((e,j)=><View key={j} style={{gap:4}}>
    <Text style={[s.title,{fontSize:15}]}>{e.name}</Text>
    <Text style={s.small}>{e.sets.map(x=>[x.weight&&x.weight+' '+x.unit,x.reps&&x.reps+' reps',x.duration&&x.duration+' s',x.distance&&x.distance+(x.unit==='kg'?' km':' mi')].filter(Boolean).join(' × ')).join('  ·  ')}</Text>
  </View>)}</>:<Text style={s.small} numberOfLines={2}>{r.exercises.map(e=>e.name).join(' · ')}</Text>}
  {r.missed>0&&<Text style={s.small}>Unsupported sets stay in History only.</Text>}
 </View>;
}
export function ReviewSessions({groups,choice,change,busy}){
 const [query,search]=useState(''),[page,move]=useState(0);
 const found=useMemo(()=>query.trim()?groups.filter(g=>findSessions(g.versions,query).length):groups,[groups,query]);
 const pages=Math.max(1,Math.ceil(found.length/6)),at=Math.min(page,pages-1);
 if(!groups.length)return <Text style={s.small}>No routines with usable working sets were found. You can still import new history.</Text>;
 return <View style={s.group}>
  <View style={s.row}>
   <Text style={[s.title,{fontSize:21,flex:1}]}>Choose routines</Text>
   <Text style={s.link}>{choice.size} selected</Text>
  </View>
  <Text style={s.small}>Only ticked routines go to Train. Tap the arrow to see sets or pick an older date.</Text>
  <TextInput accessibilityLabel="Search routines" placeholder="Search workouts or exercises" placeholderTextColor={muted}
    style={s.search} value={query} onChangeText={v=>{search(v);move(0)}}/>
  {pages>1&&<View style={s.row}>
   <Action label="Previous" disabled={!at} onPress={()=>move(at-1)}/>
   <Text style={s.small}>{at+1} / {pages}</Text>
   <Action label="Next" disabled={at+1>=pages} onPress={()=>move(at+1)}/>
  </View>}
  {found.length?found.slice(at*6,at*6+6).map(g=><PickRow key={g.group} group={g} selected={choice.get(g.group)} setChoice={change} busy={busy}/>):<Text style={s.small}>No matching routines.</Text>}
 </View>;
}
