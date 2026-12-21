// USDA FoodData Central, SR Legacy, April 2018. Grams refer to the edible portion.
// Rows: FDC ID, description, kcal, protein, carbohydrate, fat, aliases, portion weight, label.
// https://fdc.nal.usda.gov/download-datasets/
export const meals=['Breakfast','Lunch','Dinner','Snacks'];
export const fields=['Calories','Protein','Carbs','Fat'];
export function dayKey(d=new Date()){
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
export function shiftDay(key,n){
  const [y,m,d]=key.split('-').map(Number);
  return dayKey(new Date(y,m-1,d+n,12));
}
export const foodPrefix=userId=>'arise:food:v1:'+userId+':';
export const tidy=v=>Number(v.toFixed(1));
export function numberValue(text,positive=false){
  const t=String(text).trim().replace(',','.');
  if(!/^(?:\d+(?:\.\d{0,3})?|\.\d{1,3})$/.test(t)||Number(t)>100000||(positive&&Number(t)<=0))return null;
  return Number(t);
}
export function nutrients(item){
  const {food,amount,unit}=item;
  const factor=food[0]===0?amount:amount*(unit==='g'?1:food[7])/100;
  return food.slice(2,6).map(x=>x*factor);
}
export function totals(rows){
  return rows.reduce((sum,r)=>nutrients(r).map((v,i)=>sum[i]+v),[0,0,0,0]);
}
export function validRow(r){
  return !!r && typeof r.id==='string' && /^\d{4}-\d\d-\d\d$/.test(r.day) && meals.includes(r.meal)
    && Array.isArray(r.food) && r.food.length>=6 && typeof r.food[1]==='string' && !!r.food[1].trim()
    && r.food.slice(2,6).every(n=>Number.isFinite(n)&&n>=0) && Number.isFinite(r.amount) && r.amount>0
    && (r.food[0]===0?r.unit==='serving':r.unit==='g'||(r.unit==='portion'&&r.food[7]>0));
}
const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const indexCache=new WeakMap();
export function searchFoods(foods,query){
  const terms=normalize(query).split(' ').map(t=>['eggs','bananas','apples','rotis','chapatis'].includes(t)?t.slice(0,-1):t);
  if(!terms[0])return foods.slice(0,8);
  const needle=terms.join(' '),hits=[];
  if(!indexCache.has(foods))indexCache.set(foods,foods.map(f=>normalize(f[1]+' '+f[6])));
  const index=indexCache.get(foods);
  foods.forEach((f,i)=>{
    const text=index[i];
    if(!terms.every(t=>text.includes(t)))return;
    const rank=i<32?0:text.startsWith(needle)?1:text.includes(needle)?2:3;
    hits.push({rank,f});
  });
  return hits.sort((a,b)=>a.rank-b.rank).map(h=>h.f);
}
export function recentFoods(rows){
  const seen=new Set();
  return rows.slice().sort((a,b)=>b.updated-a.updated).filter(r=>{
    const k=r.food[0]||JSON.stringify(r.food);
    if(seen.has(k))return false;
    seen.add(k);return true;
  });
}
export async function loadDiary(store,user){
  const prefix=foodPrefix(user);
  const ids=(await store.getAllKeys()).filter(k=>k.startsWith(prefix));
  if(!ids.length)return [];
  const pairs=await store.multiGet(ids);
  return pairs.filter(([,v])=>v!=null).map(([key,v])=>{
    const row=JSON.parse(v);
    if(!validRow(row)||key!==prefix+row.id)throw Error('Unreadable food log');
    return row;
  }).sort((a,b)=>a.created-b.created);
}
export async function writeDiary(store,user,row,remove=false){
  if(!validRow(row))throw Error('Check food details');
  const key=foodPrefix(user)+row.id;
  if(remove)await store.removeItem(key);
  else await store.setItem(key,JSON.stringify(row));
}
