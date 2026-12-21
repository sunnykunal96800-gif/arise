import {supabase,check} from './backend';
export async function social(name,args={}){return check(await supabase.rpc('social_'+name,args));}
export async function sharedURL(media){return check(await supabase.storage.from('training-media').createSignedUrl(media.storage_path,120)).signedUrl;}
