// No implicit sharing: visibility and attachment IDs are selected by the author.
export function publishPayload(workout,caption,visibility,media,publicProfile){
 if(!workout)throw Error('Choose a saved workout.');
 if(!['public','followers','private'].includes(visibility))throw Error('Choose visibility.');
 if(visibility==='public'&&!publicProfile)throw Error('Enable a public profile first.');
 if(caption.length>1000)throw Error('Caption exceeds 1,000 characters.');
 const ids=[...new Set(media)];if(ids.length>6)throw Error('Select up to six attachments.');
 return {p_workout:workout,p_caption:caption.trim(),p_visibility:visibility,p_media:ids};
}
export function setLabel(s){const fields=[];if(s.weight_kg!=null&&s.weight_kg!=='')fields.push(`${s.weight_kg} kg`);if(s.weight_lbs!=null&&s.weight_lbs!=='')fields.push(`${s.weight_lbs} lb`);if(s.reps!=null&&s.reps!=='')fields.push(`${s.reps} reps`);if(s.duration_seconds)fields.push(`${s.duration_seconds} sec`);if(s.distance_km)fields.push(`${s.distance_km} km`);if(s.distance_miles)fields.push(`${s.distance_miles} mi`);return [s.set_type,fields.join(' × ')].filter(Boolean).join(' · ')||'Logged set';}
export function notificationLabel(n){return `${n.username||'Hunter'} ${({like:'liked your workout',comment:'commented on your workout',follow:'followed you',request:'requested to follow you',accepted:'accepted your follow request',rank:`reached ${n.detail}-Rank`})[n.kind]||'sent a notification'}`;}
