import React,{useState} from 'react';
import {Pressable,ScrollView,Text,TextInput,View,StyleSheet} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {activity,goals,detailsError,estimate} from './targets.mjs';
const white='#f5f7fb',dim='#b9c2cf',aqua='#b0e2da',edge='#ffffff23';
const s=StyleSheet.create({
 page:{padding:20,gap:21,paddingBottom:40},row:{flexDirection:'row',alignItems:'center',gap:10},
 label:{fontSize:15,fontWeight:'600',color:white},hint:{fontSize:14,lineHeight:20,color:dim},
 title:{fontSize:28,fontWeight:'600',color:white,letterSpacing:-.8},
 field:{flex:1,minWidth:112,gap:8},input:{fontSize:17,color:white,minHeight:50,borderRadius:15,borderWidth:1,borderColor:edge,backgroundColor:'#10181f85',paddingHorizontal:14},
 card:{borderWidth:1,borderColor:edge,borderRadius:22,backgroundColor:'#ffffff0c',padding:17,gap:14},
 option:{minHeight:46,borderRadius:15,justifyContent:'center',alignItems:'center',flex:1,paddingHorizontal:4,backgroundColor:'#ffffff0d',borderWidth:1,borderColor:edge},
 solid:{minHeight:51,borderRadius:18,backgroundColor:aqua,justifyContent:'center',alignItems:'center'},
 link:{minHeight:44,justifyContent:'center',alignItems:'center'}
});
const descriptions=['Mostly seated, little walking','Some walking and light exercise','Regular training and plenty of movement','Demanding work or long, intense training'];
function Choice({title,options,value,onChange}){
 return <View style={{gap:10}}>
  <Text style={s.label}>{title}</Text>
  <View style={[s.row,{gap:6}]}>{options.map(x=><Pressable key={x} accessibilityRole="button" accessibilityLabel={x}
     accessibilityState={{selected:x===value}} onPress={()=>onChange(x)}
     style={[s.option,value===x&&{backgroundColor:'#b0e2da24',borderColor:aqua}]}>
    <Text style={[s.label,{fontWeight:'500',color:x===value?aqua:dim}]}>{x}</Text>
  </Pressable>)}</View>
 </View>;
}
export function GoalSetup({plan,commit,cancel,busy,error}){
 const [p,update]=useState(plan?.form||{height:'',weight:'',age:'',sex:'',activity:'',goal:''});
 const [step,next]=useState(0),[warn,show]=useState('');
 const change=(key,v)=>{update(prev=>({...prev,[key]:v}));show('')};
 const result=estimate(p);
 function submit(){
   if(!step){
     const issue=detailsError(p);
     if(issue)return show(issue);
     show('');next(1);return;
   }
   if(result.issue)return show(result.issue);
   commit(p);
 }
 return <ScrollView key={step} keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
   <View style={[s.row,{justifyContent:'space-between'}]}>
    <Text style={s.hint}>Daily calories · {step+1} of 2</Text>
    {(!!plan||step===1)&&<Pressable style={s.link} accessibilityRole="button" onPress={()=>step?(show(''),next(0)):cancel()}><Text style={[s.label,{color:aqua}]}>{step?'Back':'Cancel'}</Text></Pressable>}
   </View>
   <Text style={s.title}>{step?'Your goal':'Your details'}</Text>
   {!step?<><View dataSet={{surface:'glass'}} style={s.card}>
     <View style={[s.row,{flexWrap:'wrap'}]}>{[['height','Height (cm)'],['weight','Weight (kg)'],['age','Age (years)']].map(([key,title])=>
       <View key={key} style={s.field}><Text style={s.label}>{title}</Text>
       <TextInput accessibilityLabel={title} value={p[key]} keyboardType={key==='age'?'number-pad':'decimal-pad'} maxLength={key==='age'?3:6} onChangeText={v=>change(key,v)} style={s.input}/>
       </View>)}</View>
     <Choice title="Sex used for the estimate" options={['Male','Female']} value={p.sex} onChange={v=>change('sex',v)}/>
   </View>
   <Text style={s.hint}>For adults 19 and over. If pregnant, breastfeeding, recovering from disordered eating or following a medical diet, skip this estimate.</Text>
   <Text style={s.hint}>Your details and goal stay on this device.</Text></>:<>
   <Choice title="What’s your focus?" options={goals} value={p.goal} onChange={v=>change('goal',v)}/>
   <View style={{gap:10}}>
     <Text style={s.label}>Typical daily activity</Text>
     <View dataSet={{surface:'glass'}} style={[s.card,{paddingVertical:4,gap:0}]}>
      {activity.map((x,i)=><Pressable key={x} accessibilityRole="button" accessibilityLabel={x} accessibilityState={{selected:x===p.activity}}
        onPress={()=>change('activity',x)} style={[s.row,{paddingVertical:12,borderTopWidth:i?1:0,borderColor:edge}]}>
        <View style={{flex:1,gap:3}}><Text style={s.label}>{x}</Text><Text style={[s.hint,{fontSize:13}]}>{descriptions[i]}</Text></View>
        <Ionicons name={p.activity===x?'checkmark-circle':'ellipse-outline'} color={p.activity===x?aqua:dim} size={21}/>
      </Pressable>)}
     </View>
   </View>
   {result.kcal?<View style={{gap:6}}>
     <Text style={s.title}>{result.kcal.toLocaleString('en-US')} kcal/day</Text>
     <Text style={s.hint}>Estimated maintenance {result.maintenance.toLocaleString('en-US')} kcal{result.offset?' '+(result.offset>0?'+':'−')+' '+Math.abs(result.offset)+' kcal':''}. Based on the adult DRI energy equation. Your new goal starts today.</Text>
   </View>:null}
   </>}
   {!!(warn||error)&&<Text accessibilityRole="alert" style={[s.hint,{color:'#ffbfb9'}]}>{warn||error}</Text>}
   <View style={{gap:4}}>
    <Pressable accessibilityRole="button" disabled={busy} style={s.solid} onPress={submit}>
      <Text style={[s.label,{color:'#102321'}]}>{step?'Save daily goal':'Continue'}</Text>
    </Pressable>
    <Pressable accessibilityRole="button" disabled={busy} style={s.link} onPress={()=>commit(null)}>
      <Text style={[s.label,{color:dim}]}>{plan?.form?'Turn off goal':'Log without a goal'}</Text>
    </Pressable>
   </View>
 </ScrollView>;
}
export function GoalTotals({goal,consumed,edit}){
 const logged=Math.round(consumed);
 return <View style={{gap:14}}>
   <View style={[s.row,{gap:14}]}>
    <Pressable accessibilityRole="button" accessibilityLabel="Edit calorie goal" style={{flex:1,gap:6,minHeight:52}} onPress={edit}>
     <View style={[s.row,{gap:6}]}><Text style={s.hint}>Goal</Text><Ionicons name="pencil" size={14} color={aqua}/></View>
     <Text style={[s.title,{color:aqua,fontVariant:['tabular-nums'],fontSize:goal?27:18}]}>{goal?goal.toLocaleString('en-US'):'Set goal'}</Text>
     <Text style={s.hint}>kcal</Text>
    </Pressable>
    <View style={{height:52,width:1,backgroundColor:edge}}/>
    <View style={{flex:1,gap:6,alignItems:'flex-end'}}>
     <Text style={s.hint}>Consumed</Text>
     <Text style={[s.title,{fontSize:27,fontVariant:['tabular-nums']}]}>{logged.toLocaleString('en-US')}</Text>
     <Text style={s.hint}>kcal</Text>
    </View>
   </View>
   {!!goal&&<View style={{height:5,backgroundColor:'#ffffff19',borderRadius:4}}><View style={{width:Math.min(100,100*logged/goal)+'%',height:5,backgroundColor:aqua,borderRadius:4}}/></View>}
 </View>;
}
