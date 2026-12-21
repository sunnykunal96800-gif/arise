// The picker returns milliseconds. Never infer missing durations or silently trim a clip.
export const MAX_MEDIA_BYTES=25*1024*1024;
export const MAX_VIDEO_MS=60000;
export const PURPOSES=[['training','Training'],['form_check','Form check'],['pr','PR recording']];
const types={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',heic:'image/heic',heif:'image/heif',mp4:'video/mp4',mov:'video/quicktime'};
export function validateMedia(asset,bytes){
 if(!asset||!['image','video'].includes(asset.type))throw Error('Select a photo or video.');
 const ext=(asset.fileName||asset.uri||'').split('?')[0].split('.').pop().toLowerCase();
 const mime=asset.mimeType||types[ext];
 const kind=asset.type==='image'?'photo':'video';
 if(!Object.values(types).includes(mime)||!mime.startsWith(kind==='photo'?'image/':'video/'))throw Error('Unsupported file format. Select JPEG, PNG, WebP, HEIC, MP4 or MOV.');
 if(!Number.isSafeInteger(bytes)||bytes<1||bytes>MAX_MEDIA_BYTES)throw Error('Choose a file no larger than 25 MB.');
 let duration=null;
 if(kind==='video'){
  if(!Number.isFinite(asset.duration)||asset.duration<=0)throw Error('Video duration unavailable. Export a local MP4/MOV and try again.');
  if(asset.duration>MAX_VIDEO_MS)throw Error('Video must be 60 seconds or shorter. Trim it in your photo library first.');
  duration=Math.ceil(asset.duration);
 }
 return {kind,mime,bytes,duration};
}
export function mediaContext(row){return [row.workout_title,row.exercise_name,row.set_position!=null?`Set ${row.set_position+1}`:null].filter(Boolean).join(' · ');}
export function filterMedia(rows,{workoutId=null,setId=null,kind='all',purpose='all'}={}){return rows.filter(r=>(!workoutId||r.workout_id===workoutId)&&(!setId||r.set_id===setId)&&(kind==='all'||r.kind===kind)&&(purpose==='all'||r.purpose===purpose));}
