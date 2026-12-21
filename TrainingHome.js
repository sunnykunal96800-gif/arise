import React from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {restAction} from './system.mjs';

const blue='#b0e2da', ink='#0b1016', white='#edf6ff', muted='#a0b1c6';
const styles=StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
  unitBox:{backgroundColor:'#ffffff0d',borderRadius:14,flexDirection:'row'},
  unit:{minWidth:46,minHeight:44,alignItems:'center',justifyContent:'center'},
  unitText:{fontSize:14,fontWeight:'600',paddingVertical:8,paddingHorizontal:13,borderRadius:11,color:muted},
  selected:{color:blue,backgroundColor:'#ffffff1a'},
  action:{minHeight:54,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:8,borderRadius:20,backgroundColor:blue,padding:12},
  label:{fontSize:16,fontWeight:'600',color:ink},
  group:{marginTop:14,gap:12},
  title:{fontSize:19,fontWeight:'700',color:white},
  card:{padding:17,gap:12,borderRadius:16,borderWidth:1,borderColor:'#ffffff21',backgroundColor:'#1a232e'},
  detail:{fontSize:14,lineHeight:21,color:muted},
  link:{minHeight:44,flexDirection:'row',gap:6,justifyContent:'center',alignItems:'center'},
  linkText:{fontSize:15,fontWeight:'600',color:blue},
  rest:{marginTop:14,paddingTop:10,borderTopWidth:1,borderColor:'#ffffff21',gap:4},
  icon:{width:40,height:40,borderRadius:13,backgroundColor:'#ffffff0d',justifyContent:'center',alignItems:'center'}
});
const s=styles;
export function Units({unit,select}) {
  return <View style={s.unitBox}>
    {['kg','lb'].map(value=><Pressable key={value} accessibilityRole="button"
      accessibilityLabel={value==='kg'?'Kilograms':'Pounds'} accessibilityState={{selected:unit===value}}
      onPress={()=>select(value)} style={s.unit}>
      <Text style={[s.unitText,unit===value&&s.selected]}>{value}</Text>
    </Pressable>)}
  </View>;
}
function CreateRoutine({onPress,empty}) {
  return <Pressable accessibilityRole="button" accessibilityLabel="Create routine" onPress={onPress}
    style={({pressed})=>[s.link,empty&&{backgroundColor:'#ffffff0f',borderRadius:11},pressed&&{opacity:.65}]}>
    <Ionicons name="add" color={blue} size={20}/>
    <Text style={s.linkText}>{empty?'Create routine':'New'}</Text>
  </Pressable>;
}
function Recovery({hunter,onRest,restBusy,restError,retryHunter}) {
  const action=restAction(hunter);
  const disabled=restBusy||(!restError&&!action.enabled);
  const label=restError?'Retry rest status':restBusy?'Registering…':action.enabled?'Log rest day':action.label;
  return <View style={s.rest}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled}
      onPress={restError?retryHunter:onRest} style={({pressed})=>[s.row,{minHeight:56,opacity:pressed ? .65 : 1}]}>
      <View style={s.icon}><Ionicons name="moon-outline" color="#b0e2da" size={21}/></View>
      <Text style={[s.title,{fontSize:16,flex:1}]}>{label}</Text>
      {!disabled&&<Ionicons name={restError?'refresh':'chevron-forward'} size={20} color={muted}/>}
    </Pressable>
    <Text style={s.detail}>{restError?'Couldn’t load your rest status. Tap to try again.':
      hunter?.restToday?'Your streak is protected for today. Training today returns the shield.':
      hunter?.lastTrainingDay===hunter?.day&&hunter?'Today already counts as a training day.':
      hunter&&!hunter.shieldAvailable?'Your shield resets Monday. You can still take a rest day.':
      'One shield per week. Resets Monday.'}</Text>
  </View>;
}
export default function TrainingHome({routines,start,remove,...rest}) {
  const create=()=>start(null,true);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Start empty workout" onPress={()=>start()}
      style={({pressed})=>[s.action,pressed&&{opacity:.78}]}>
      <Ionicons name="add" size={23} color={ink}/>
      <Text style={s.label}>Start empty workout</Text>
    </Pressable>
    <View style={s.group}>
      <View style={s.row}>
        <Text style={s.title}>Saved routines</Text>
        {routines.length>0&&<CreateRoutine onPress={create}/>}
      </View>
      {routines.length===0&&<View dataSet={{surface:'glass'}} style={[s.card,{gap:16}]}>
        <View style={s.row}>
          <Ionicons name="albums-outline" size={25} color={blue}/>
          <Text style={[s.detail,{flex:1}]}>Save a workout to repeat it later.</Text>
        </View>
        <CreateRoutine onPress={create} empty/>
      </View>}
      {routines.map(r=><View dataSet={{surface:'glass'}} style={s.card} key={r.id}>
        <View style={s.row}>
          <Text style={[s.title,{fontSize:17,flex:1}]}>{r.title}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={'Remove '+r.title} style={s.link}
            onPress={()=>remove(r)}><Text style={[s.detail,{color:'#ffb6be'}]}>Remove</Text></Pressable>
        </View>
        <Text style={s.detail} numberOfLines={2}>{r.exercises.length} {r.exercises.length===1?'exercise':'exercises'} · {r.exercises.map(e=>e.name).join(', ')}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={'Start '+r.title} onPress={()=>start(r)}
          style={[s.link,{backgroundColor:'#ffffff0f',borderRadius:11}]}><Text style={s.linkText}>Start routine</Text></Pressable>
      </View>)}
    </View>
    <Recovery {...rest}/>
  </>;
}
