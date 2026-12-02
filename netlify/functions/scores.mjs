import {getStore} from '@netlify/blobs';
import {randomBytes,createHmac} from 'node:crypto';
import {BOARDS,validate,mergeBoard} from './lib/score-data.mjs';

const json=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff',...headers}});
/* 原始IP只参与本次计算，不写日志、不写入Blobs。每分钟随机盐使限流令牌不能跨分钟关联。 */
async function rateLimit(store,ip){if(!ip)return false;const minute=Math.floor(Date.now()/60000),prefix='limits/'+minute+'/',saltKey=prefix+'salt';let salt=await store.get(saltKey,{type:'text',consistency:'strong'});if(!salt){await store.set(saltKey,randomBytes(32).toString('hex'),{onlyIfNew:true});salt=await store.get(saltKey,{type:'text',consistency:'strong'});}const token=createHmac('sha256',salt).update(ip).digest('hex');
 for(let i=0;i<3;i++){const result=await store.set(prefix+token+'/'+i,'1',{onlyIfNew:true});if(result.modified)return true;}return false;
}
/* 清理过期的匿名限流槽，避免按访问量无限累积；不读取或存储IP。 */
async function cleanup(store){const cutoff=Math.floor(Date.now()/60000)-2;let count=0;for await(const page of store.list({prefix:'limits/',paginate:true})){for(const item of page.blobs){if(Number(item.key.split('/')[1])<cutoff){await store.delete(item.key);if(++count>=24)return;}}if(++count>=48)return;}}
export default async function handler(request,context){const url=new URL(request.url),board=url.searchParams.get('board');if(!['GET','POST'].includes(request.method))return json({error:'仅支持GET/POST'},405,{Allow:'GET, POST'});
 try{const store=getStore({name:'xsyz-hero-scores',consistency:'strong'});
  if(request.method==='GET'){if(!BOARDS.includes(board))return json({error:'榜单类型无效'},400);const entries=await store.get('boards/'+board,{type:'json'});return json({board,entries:(entries||[]).slice(0,100)},200,{'Cache-Control':'public, max-age=30, s-maxage=60'});}
  if(request.headers.get('origin')&&request.headers.get('origin')!==url.origin)return json({error:'请在游戏站点提交'},403);if(Number(request.headers.get('content-length')||0)>32768)return json({error:'成绩过大'},413);
  const raw=await request.text();if(new TextEncoder().encode(raw).length>32768)return json({error:'成绩过大'},413);let checked;try{checked=validate(JSON.parse(raw));}catch(error){return json({error:error.message||'成绩格式无效'},400);}
  if(!await rateLimit(store,context.ip))return json({error:'每分钟最多提交3次，请稍后重试'},429,{'Retry-After':'60','Cache-Control':'no-store'});
  const key='boards/'+checked.board;for(let attempt=0;attempt<6;attempt++){const current=await store.getWithMetadata(key,{type:'json',consistency:'strong'}),merged=mergeBoard(checked.board,current?.data,checked.entry);if(!merged.changed)return json({ok:true,improved:false});const saved=await store.setJSON(key,merged.entries,current?{onlyIfMatch:current.etag}:{onlyIfNew:true});if(saved.modified){const work=cleanup(store).catch(()=>{});if(context.waitUntil)context.waitUntil(work);else await work;return json({ok:true,improved:true});}}
  return json({error:'榜单更新繁忙，请稍后重试'},503,{'Retry-After':'3'});
 }catch{return json({error:'英雄榜暂时离线，请稍后重试'},503,{'Cache-Control':'no-store'});}
}
