import React from 'react';
import {useVideoPlayer,VideoView} from 'expo-video';
export default function Video({url}){const player=useVideoPlayer(url,p=>{p.loop=false;});return <VideoView player={player} nativeControls contentFit="contain" style={{width:'100%',height:260,backgroundColor:'#080b12'}}/>;}
