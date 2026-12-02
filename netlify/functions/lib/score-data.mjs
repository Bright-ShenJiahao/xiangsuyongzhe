import {cleanName} from './profanity.mjs';
export const BOARDS=['clear','endless','kills'];
const text=(v,max=48)=>{if(typeof v!=='string'||[...v].length>max||/[<>\p{Cc}\p{Cf}]/u.test(v))throw new Error('构筑格式无效');return v.trim();};
const number=(v,min,max,integer=false)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max||integer&&!Number.isInteger(v))throw new Error('成绩数值超出范围');return v;};
const items=(list,limit,book=false)=>{if(!Array.isArray(list)||list.length>limit)throw new Error('构筑列表无效');return list.map(o=>({id:text(o?.id,64),name:text(o?.name),level:number(o?.level,1,book?7:5,true)}));};
export function validate(body){if(!body||!BOARDS.includes(body.board)||body.eligible!==true||body.debug!==false)throw new Error('调试成绩或榜单类型无效');if(typeof body.playerId!=='string'||!/^\w{8}-\w{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.playerId)||!/^[0-9a-f-]+$/i.test(body.playerId))throw new Error('玩家标识无效');
 const b=body.board,s=body.score||{},score={value:number(s.value,b==='clear'?480:1,b==='clear'?86400:b==='endless'?500:50000,b!=='clear'),hp:number(s.hp??0,0,1000000),kills:number(s.kills??0,0,50000,true)},p=body.snapshot;
 if(!p||!['m','f','e','v','s','r','w','j','q','c','k','p'].includes(p.hero)||!['sword','spear','bow','staff','gun','tome','scythe','common'].includes(p.weapon))throw new Error('勇者或武器无效');
 const snapshot={hero:p.hero,weapon:p.weapon,main:text(p.main),ultimates:(Array.isArray(p.ultimates)?p.ultimates:[]).slice(0,6).map(v=>text(v)),books:items(p.books,24,true),items:items(p.items,16)};
 return {board:b,entry:{nickname:cleanName(body.nickname),playerId:body.playerId.toLowerCase(),score,snapshot,date:new Date().toISOString()}};
}
export function compare(board,a,b){return board==='clear'?a.score.value-b.score.value||b.score.hp-a.score.hp:board==='endless'?b.score.value-a.score.value||b.score.kills-a.score.kills:b.score.value-a.score.value;}
export function mergeBoard(board,old,entry){const list=Array.isArray(old)?old:[],previous=list.find(o=>o.playerId===entry.playerId);if(previous&&compare(board,entry,previous)>=0){if(previous.nickname===entry.nickname)return {entries:list,changed:false};return {entries:list.map(o=>o===previous?{...o,nickname:entry.nickname}:o),changed:true};}const entries=list.filter(o=>o.playerId!==entry.playerId).concat(entry).sort((a,b)=>compare(board,a,b)||a.date.localeCompare(b.date)).slice(0,100);return {entries,changed:entries.includes(entry)};}
