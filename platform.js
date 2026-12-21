// Native platform services. Metro resolves platform.web.js in a web build.
import { Alert, AccessibilityInfo, AppState, Linking } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
export { Alert, Haptics };
export const accessibility=AccessibilityInfo;
export const authCallback='arise://auth/callback';
WebBrowser.maybeCompleteAuthSession();
let lastCode=null,exchangePromise=null;
async function handleLink(client,check,link){if(!link||!link.startsWith(authCallback))return;const u=new URL(link);const error=u.searchParams.get('error_description')||u.searchParams.get('error');if(error)throw Error(error);const code=u.searchParams.get('code');if(code){if(code===lastCode&&exchangePromise)return exchangePromise;lastCode=code;exchangePromise=client.auth.exchangeCodeForSession(code).then(check).catch(e=>{lastCode=null;exchangePromise=null;throw e;});return exchangePromise;}}
export function listenPlatformAuth(client,check,onError){const sub=Linking.addEventListener('url',({url})=>handleLink(client,check,url).catch(onError));Linking.getInitialURL().then(u=>handleLink(client,check,u)).catch(onError);const app=AppState.addEventListener('change',s=>s==='active'?client.auth.startAutoRefresh():client.auth.stopAutoRefresh());if(AppState.currentState==='active')client.auth.startAutoRefresh();return()=>{sub.remove();app.remove();client.auth.stopAutoRefresh();};}
export async function signInGoogle(client,check){const data=check(await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:authCallback,skipBrowserRedirect:true}}));const res=await WebBrowser.openAuthSessionAsync(data.url,authCallback);if(res.type==='success')await handleLink(client,check,res.url);}
export async function pickAvatarFile(){const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:.8});if(r.canceled)return null;const a=r.assets[0];return {file:new File(a.uri),mime:a.mimeType||'image/jpeg'};}
export async function pickMediaFile(){const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images','videos'],allowsEditing:false,quality:1});if(r.canceled)return null;const asset=r.assets[0];return {asset,file:new File(asset.uri)};}
export async function pickCSVFiles(){const p=await DocumentPicker.getDocumentAsync({type:'*/*',multiple:true,copyToCacheDirectory:true});if(p.canceled)return [];const out=[];for(const a of p.assets){if(!/\.csv$/i.test(a.name))throw Error('Select CSV exports only: '+a.name);if(a.size>50*1024*1024)throw Error('File exceeds the 50 MB safety limit. Split at session boundaries.');out.push({name:a.name,text:await new File(a.uri).text()});}return out;}
