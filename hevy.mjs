// Pure parsing functions: no network, UI or account dependencies.
// Keep raw strings intact; conversion is only for calculated statistics.
export function parseCSV(input) {
  const text = input.replace(/^\uFEFF/, '');
  const first = text.split(/\r?\n/, 1)[0];
  const delim = first.includes('\t') ? '\t' : first.includes(';') && !first.includes(',') ? ';' : ',';
  const rows = []; let row = [], cell = '', quoted = false, closed = false;
  function pushCell() { row.push(cell); cell = ''; closed = false; }
  function pushRow() { pushCell(); if (row.some(x => x !== '')) rows.push(row); row = []; }
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"') { if (text[i+1] === '"') { cell += '"'; i++; } else { quoted = false; closed = true; } } else cell += c; continue; }
    if (c === delim) pushCell();
    else if (c === '\r' || c === '\n') { if (c === '\r' && text[i+1] === '\n') i++; pushRow(); }
    else if (c === '"' && !cell && !closed) quoted = true;
    else { if (closed || c === '"') throw Error('Malformed CSV quoting near character '+i); cell += c; }
  }
  if (quoted) throw Error('Unclosed CSV quote');
  if (cell || row.length || closed) pushRow();
  const headers = (rows.shift() || []).map(h => h.trim().toLowerCase());
  if (!headers.length || headers.some(h => !h) || new Set(headers).size !== headers.length) throw Error('Missing or duplicate column headers');
  return {headers, rows: rows.map((r,i) => { if (r.length !== headers.length) throw Error(`Record ${i+2}: expected ${headers.length} columns, found ${r.length}`); return Object.fromEntries(headers.map((h,j) => [h,r[j]])); })};
}
const months = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
// Hevy's timezone-less wall-clock time is preserved, not silently converted to UTC.
export function wallTime(raw) {
  let m, y, mo, d, h=0, min=0, sec=0, ampm, suffix='';
  const s = raw.trim();
  if ((m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/.exec(s))) {
    [,y,mo,d,h='0',min='0',sec='0',suffix='',ampm='']=m; suffix += ampm; ampm=undefined;
  } else if ((m = /^(\d{1,2}) ([A-Za-z]+) (\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i.exec(s))) {
    [,d,mo,y,h='0',min='0',sec='0',ampm]=m; mo=months.indexOf(mo.slice(0,3).toLowerCase())+1;
  } else if ((m = /^([A-Za-z]+) (\d{1,2}),\s*(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i.exec(s))) {
    [,mo,d,y,h='0',min='0',sec='0',ampm]=m; mo=months.indexOf(mo.slice(0,3).toLowerCase())+1;
  } else throw Error(`Unsupported or ambiguous date: ${raw}`);
  [y,mo,d,h,min,sec]=[y,mo,d,h,min,sec].map(Number);
  if (ampm) { if (h<1 || h>12) throw Error('Invalid 12-hour time: '+raw); h=h%12+(ampm.toUpperCase()==='PM'?12:0); }
  const dt = new Date(Date.UTC(y,mo-1,d,h,min,sec));
  if (y<1900 || mo<1 || mo>12 || d<1 || dt.getUTCDate()!==d || h>23 || min>59 || sec>59) throw Error('Invalid date: '+raw);
  const p=n=>String(n).padStart(2,'0');
  return `${y}-${p(mo)}-${p(d)}T${p(h)}:${p(min)}:${p(sec)}${suffix}`;
}
export const normalName = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function suggestName(name, library) {
  const norm=normalName(name), exact=library.filter(x=>normalName(x)===norm);
  if (exact.length===1) return exact[0];
  const tokens=norm.split(' ');
  const candidates=library.filter(x=>normalName(x).split(' ').sort().join(' ')===tokens.slice().sort().join(' '));
  return candidates.length===1?candidates[0]:null;
}
const workoutKnown = new Set('title start_time end_time description exercise_title superset_id exercise_notes set_index set_type weight_kg weight_lbs reps distance_km distance_miles duration_seconds rpe rest_seconds rest_duration_seconds'.split(' '));
const decimal = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/;
export function makePreview(files, existingKeys=[], library=[]) {
  const workouts=[], measurements=[], warnings=[], names=new Set(), seen=new Map(), measurementSeen=new Map(), duplicates=[], known=new Set(existingKeys);
  let setCount=0;
  for (const file of files) {
    const {headers,rows}=parseCSV(file.text);
    const isWorkout=['title','start_time','exercise_title','set_index'].every(h=>headers.includes(h));
    const isMeasure=!isWorkout && headers.includes('date') && headers.some(h=>h!=='date');
    if (!isWorkout&&!isMeasure) { throw Error(`${file.name}: unsupported export format. Original file has not been imported.`); }
    if (isWorkout) {
      const extra=headers.filter(h=>!workoutKnown.has(h)); if(extra.length) warnings.push(`${file.name}: extra columns retained in original rows: ${extra.join(', ')}`);
      let w=null, e=null;
      for (let i=0;i<rows.length;i++) {
        const r=rows[i]; if (!r.title || !r.exercise_title) throw Error(`${file.name} record ${i+2}: blank workout/exercise title`);
        const start=wallTime(r.start_time), end=r.end_time?wallTime(r.end_time):null;
        const key=JSON.stringify(['workout',r.title,start]);
        if (!w || w.key!==key) { w={key,title:r.title,start,end,originalStart:r.start_time,originalEnd:r.end_time||'',notes:r.description||'',exercises:[],file:file.name}; workouts.push(w); e=null; }
        else if (w.end!==end || w.notes!==(r.description||'')) throw Error(`${file.name} record ${i+2}: conflicting session metadata; review source before importing`);
        const index=Number(r.set_index); if (!/^\d+$/.test(r.set_index)||!Number.isSafeInteger(index)) throw Error(`${file.name} record ${i+2}: invalid set index`);
        if (!e || e.name!==r.exercise_title || index<=e.lastIndex || e.notes!==(r.exercise_notes||'') || e.superset!==(r.superset_id||'')) {
          e={name:r.exercise_title,notes:r.exercise_notes||'',superset:r.superset_id||'',sets:[],lastIndex:-1}; w.exercises.push(e);
        }
        e.lastIndex=index; names.add(e.name); setCount++;
        for(const field of ['weight_kg','weight_lbs','reps','distance_km','distance_miles','duration_seconds','rpe','rest_seconds','rest_duration_seconds']) if(r[field] && !decimal.test(r[field])) warnings.push(`${file.name} record ${i+2}: non-numeric ${field}; raw value retained, excluded from calculations`);
        e.sets.push(r);
      }
    } else {
      for(const r of rows) { const date=wallTime(r.date); const key=JSON.stringify(['measurement',date]); measurements.push({key,date,raw:r,file:file.name}); }
    }
  }
  // Never merge conflicting sessions. An exact re-upload can be skipped; a conflict must be reviewed.
  const accepted=[]; const acceptedMeasurements=[];
  for(const w of workouts) { const old=seen.get(w.key); const signature=JSON.stringify([w.end,w.notes,w.exercises]); if(old){if(old!==signature)throw Error(`Conflicting workouts share title/start time: ${w.title} ${w.start}. Import separately after inspecting source.`);duplicates.push(w.key);continue;} seen.set(w.key,signature);if(known.has(w.key))duplicates.push(w.key);else accepted.push(w); }
  for(const m of measurements) {const signature=JSON.stringify(m.raw);if(measurementSeen.has(m.key)){if(measurementSeen.get(m.key)!==signature)throw Error(`Conflicting measurement rows on ${m.date}`);duplicates.push(m.key);continue;}measurementSeen.set(m.key,signature);if(known.has(m.key))duplicates.push(m.key);else acceptedMeasurements.push(m);}
  const dates=[...workouts.map(w=>w.start.slice(0,10)),...measurements.map(m=>m.date.slice(0,10))].sort();
  const mappings=Object.fromEntries([...names].sort().map(n=>[n,suggestName(n,library)]));
  return {workouts,measurements,accepted,acceptedMeasurements,duplicates,warnings,mappings,setCount,exerciseCount:workouts.reduce((n,w)=>n+w.exercises.length,0),dateRange:dates.length?[dates[0],dates.at(-1)]:null};
}
export function numeric(s) {return typeof s==='string'&&decimal.test(s)&&Number.isFinite(Number(s))?Number(s):null;}
export function weightKg(r) {const k=numeric(r.weight_kg);const l=numeric(r.weight_lbs);return k??(l===null?null:l*0.45359237);}
export function exerciseStats(workouts) {
  const stats=new Map();
  for(const w of [...workouts].sort((a,b)=>a.start.localeCompare(b.start))) for(const e of w.exercises) {
    const name=e.mappedName||e.name; const s=stats.get(name)||{name,maxWeight:null,maxReps:null,max1RM:null,maxVolume:null,volume:0,points:[]}; let volume=0, top=null;
    for(const r of e.sets) {if(r.set_type==='warmup')continue;const kg=weightKg(r),reps=numeric(r.reps);if(reps!==null)s.maxReps=Math.max(s.maxReps??-Infinity,reps);if(kg!==null&&reps!==null){volume+=kg*reps;s.maxVolume=Math.max(s.maxVolume??-Infinity,kg*reps);if(reps>0&&kg>=0){s.maxWeight=Math.max(s.maxWeight??-Infinity,kg);top=Math.max(top??-Infinity,kg);if(reps<=30)s.max1RM=Math.max(s.max1RM??-Infinity,reps===1?kg:kg*(1+reps/30));}}}
    s.volume+=volume;s.points.push({date:w.start.slice(0,10),weight:top,volume});stats.set(name,s);
  }return [...stats.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
