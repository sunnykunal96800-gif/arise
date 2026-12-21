import React from 'react';
import {View,Text} from 'react-native';
const fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:1});
export default function PotentialPanel({records=[],loading=false,error='',compact=false}){
 const color='#b6b8d8',muted='#adb9c4';
 return <View style={{gap:9,padding:12,borderRadius:10,borderColor:'#544478',borderWidth:1,backgroundColor:'#17192b'}}>
 <Text style={{color,fontWeight:'600',letterSpacing:1}}>Strength potential</Text>
 <Text style={{color:'#edf6ff',fontSize:15,fontWeight:'700'}}>Potential personal records</Text>
 {loading?<Text style={{color:muted}}>Calculating from workout history…</Text>:error?<Text style={{color:muted}}>History unavailable. Refresh history and try again.</Text>:!records.length?<Text style={{color:muted}}>Not enough recent data. Record at least two training days of the same supported barbell lift with 1–8 working reps within 42 days, or import your actual history.</Text>:<>
 {(compact?records.slice(0,3):records).map(r=><View key={r.name} style={{borderTopWidth:1,borderColor:'#34334a',paddingTop:9,gap:4}}>
 <Text style={{color:'#edf6ff',fontWeight:'700'}}>{r.name}</Text>
 <Text style={{color,fontSize:20,fontWeight:'600'}}>~{fmt(r.estimateKg)} kg <Text style={{fontSize:12}}>estimated 1RM</Text></Text>
 <Text style={{color:muted}}>Heaviest logged: {fmt(r.bestWeightKg)} kg · {r.sessions} recent training days</Text>
 <Text style={{color:muted}}>{r.potentialWeightPR?'Estimated capacity is above your logged weight record.':'No higher weight record predicted from recent evidence.'}</Text>
 {r.goal&&<Text style={{color:'#edf6ff'}}>Optional rep-PR goal: {fmt(r.goal.weight)} {r.goal.unit} × {r.goal.reps} reps, only if ready.</Text>}
 </View>)}
 {compact&&records.length>3&&<Text style={{color:muted}}>See Hunter for all supported lifts.</Text>}
 </>}
 <Text style={{color:muted,fontSize:12,lineHeight:17}}>Current history estimate, not a rank bonus or guaranteed lift. No need to test a max. Use controlled form, gradual progression and appropriate safety equipment; stop if pain or form breakdown occurs.</Text>
 </View>;
}
