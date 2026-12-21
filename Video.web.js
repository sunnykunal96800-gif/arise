import React from 'react';
// Signed URL remains short-lived; browser may reject unsupported codecs.
export default function Video({url}){return <video src={url} controls playsInline preload="metadata" style={{width:'100%',height:260,objectFit:'contain',background:'#080b12'}}/>;}
