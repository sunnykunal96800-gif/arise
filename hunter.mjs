// Client presentation rules only. The database decides actual XP and rank.
export const RANKS=[
 {rank:'E',xp:0,workouts:0,bestStreak:0,prs:0,color:'#94a3b8'},
 {rank:'D',xp:1000,workouts:10,bestStreak:0,prs:0,color:'#5fd6a0'},
 {rank:'C',xp:3000,workouts:10,bestStreak:7,prs:5,color:'#55bcff'},
 {rank:'B',xp:7500,workouts:30,bestStreak:14,prs:5,color:'#ae8cff'},
 {rank:'A',xp:15000,workouts:75,bestStreak:30,prs:25,color:'#ffbe55'},
 {rank:'S',xp:30000,workouts:150,bestStreak:60,prs:50,color:'#ff657c'}
];
export function rankFor({xp=0,workouts=0,bestStreak=0,prs=0}){return RANKS.filter(r=>xp>=r.xp&&workouts>=r.workouts&&bestStreak>=r.bestStreak&&prs>=r.prs).at(-1).rank;}
export function levelProgress(xp){const total=Math.max(0,Number(xp)||0),level=Math.min(100,1+Math.floor(total/300));return {level,current:level===100?300:total%300,target:300,fraction:level===100?1:(total%300)/300};}
export function nextRank(h){const i=RANKS.findIndex(r=>r.rank===h.rank);if(i<0||i===RANKS.length-1)return null;const next=RANKS[i+1];return {...next,requirements:[['XP',Number(h.xp),next.xp],['Workouts',h.workouts,next.workouts],['Best streak (training days)',h.bestStreak,next.bestStreak],['Personal records',h.prs,next.prs]].filter(r=>r[2]>0)};}
export function fraction(value,target){return target>0?Math.max(0,Math.min(1,Number(value)/target)):0;}
export function eventLabel(e){return e.kind==='quest'?'Quest completed':e.kind==='pr'?'Personal record':e.kind==='streak'?'Streak bonus':'Workout completed';}
