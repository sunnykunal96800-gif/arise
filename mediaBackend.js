import {pickMediaFile} from './platform';
import {supabase,check} from './backend';
import {validateMedia} from './media.mjs';
const bucket=()=>supabase.storage.from('training-media');
export async function pickTrainingMedia(){
 const picked=await pickMediaFile();if(!picked)return null;
 return {...picked,...validateMedia(picked.asset,picked.file.size)};
}
export async function uploadTrainingMedia(target,picked,purpose,caption,onPhase){
 const file=picked.file;const m=validateMedia(picked.asset,file.size);
 onPhase?.('Reserving private upload…');
 const row=check(await supabase.rpc('reserve_training_media',{p_workout:target.workoutId,p_set:target.setId||null,p_kind:m.kind,p_purpose:purpose,p_caption:caption,p_mime:m.mime,p_bytes:m.bytes,p_duration:m.duration}));
 try{
  onPhase?.('Uploading media…');
  const body=await file.arrayBuffer();
  if(body.byteLength!==m.bytes)throw Error('Local file changed; select it again.');
  check(await bucket().upload(row.storage_path,body,{contentType:m.mime,upsert:false,cacheControl:'0'}));
  onPhase?.('Verifying upload…');
  return await finalizeMedia(row.id);
 }catch(e){throw Error(`${e.message}. Pending item retained in Gallery; verify or remove it before retrying.`);}
}
export async function listTrainingMedia(target){
 const rows=[];for(let from=0;;from+=100){let q=supabase.from('media').select('*').order('created_at',{ascending:false}).order('id').range(from,from+99);if(target?.workoutId)q=q.eq('workout_id',target.workoutId);if(target?.setId)q=q.eq('set_id',target.setId);const page=check(await q);rows.push(...page);if(page.length<100)return rows;}
}
export async function finalizeMedia(id){return check(await supabase.rpc('finalize_training_media',{p_id:id}));}
export async function mediaURL(row){if(row.status!=='ready')throw Error('Upload not verified.');return check(await bucket().createSignedUrl(row.storage_path,300)).signedUrl;}
export async function removeMedia(row){check(await bucket().remove([row.storage_path]));check(await supabase.rpc('remove_training_media',{p_id:row.id}));}
