import { env } from "cloudflare:workers";
import type { Evidence } from "./models";
import {evidenceFromResult} from "./demo-data";
export class ServiceError extends Error { constructor(public status:number,message:string){super(message);} }
const root="https://www.genrank.com/api/v2";
// Shared, fixed-window ceilings on live upstream calls (cache hits are free).
// Reserve before fetch to keep even authenticated public usage below quota.
async function reserveUpstream(key:string,windowStart:number,limit:number){
 const result=await env.DB!.prepare("INSERT INTO api_cache(key,value,saved_at) VALUES(?, '1', ?) ON CONFLICT(key) DO UPDATE SET value=CASE WHEN api_cache.saved_at=excluded.saved_at THEN CAST(CAST(api_cache.value AS INTEGER)+1 AS TEXT) ELSE '1' END,saved_at=excluded.saved_at WHERE api_cache.saved_at<excluded.saved_at OR (api_cache.saved_at=excluded.saved_at AND CAST(api_cache.value AS INTEGER)<?)").bind(key,windowStart,limit).run();
 if(!result.meta.changes)throw new ServiceError(429,"공유 API 요청 한도 보호를 위해 잠시 후 다시 시도해 주세요.");
}
async function guardUpstream(){
 const now=Date.now();
 await reserveUpstream("limit:genrank:minute",Math.floor(now/60000)*60000,6);
 const kst=now+9*3600000,regular=new Date(kst).getUTCDay()===0||now>=Date.UTC(2027,0,19,15);
 await reserveUpstream("limit:genrank:day",Math.floor(kst/86400000)*86400000,regular?80:300);
}
export async function genrank(path:string){
  if(!env.GENRANK_API_KEY) throw new ServiceError(503,"GenRank API 키가 아직 설정되지 않았습니다. 시연 모드를 이용하거나 서버 Secret에 GENRANK_API_KEY를 등록해 주세요.");
  const db=env.DB!;
  const cache=await db.prepare("SELECT value,saved_at FROM api_cache WHERE key=?").bind(path).first<{value:string;saved_at:number}>();
  if(cache&&Date.now()-cache.saved_at<6*3600e3)return JSON.parse(cache.value);
  await guardUpstream();
  let r:Response;
  try{r=await fetch(root+path,{headers:{Authorization:"Bearer "+env.GENRANK_API_KEY,Accept:"application/json"},signal:AbortSignal.timeout(10000)});}catch{throw new ServiceError(503,"GenRank 응답이 느리거나 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.");}
  if(!r.ok){if(r.status===429)throw new ServiceError(429,"API 요청 한도를 초과했습니다. 잠시 후 또는 다음 측정일에 다시 시도하세요.");
    throw new ServiceError(r.status===401||r.status===403?503:502,r.status===401||r.status===403?"GenRank API 키 인증을 확인해 주세요.":"GenRank 데이터를 읽지 못했습니다 ("+r.status+").");}
  const data=await r.json();
  await db.prepare("INSERT INTO api_cache(key,value,saved_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,saved_at=excluded.saved_at").bind(path,JSON.stringify(data),Date.now()).run();
  return data as any;
}
const seg=(s:string)=>encodeURIComponent(s);
export async function search(q:string,region:string){
 const x=await genrank("/entities/search?language=ko&limit=10&q="+seg(q)+(region?"&region_id="+seg(region):""));
 return (x.entities??[]).map((e:any)=>({id:e.id,slug:e.slug,name:e.name,region:e.region_id,category:e.categories?.[0]?.name_ko,match:e.match?.kind}));
}
export async function questions(id:string,region:string){
 const x=await genrank("/entities/"+seg(id)+"/overview?language=ko"+(region?"&region_id="+seg(region):""));
 return {name:x.entity?.name,slug:x.entity?.slug,questions:(x.questions??[]).filter((q:any)=>q.status==="active").map((q:any)=>({slug:q.slug,text:q.text,from:q.from_week,to:q.to_week})),regions:x.regions??[]};
}
export async function evidence(id:string,question:string,region:string):Promise<Evidence>{
 const x=await genrank("/entities/"+seg(id)+"/overview?language=ko"+(region?"&region_id="+seg(region):""));
 const e=x.entity;
 if(!e?.id||!e.name||!e.slug)throw new ServiceError(404,"브랜드 또는 가게를 찾지 못했습니다.");
 const data=await genrank("/questions/"+seg(question)+"/results?language=ko"+(region?"&region_id="+seg(region):""));
 const result=evidenceFromResult(data,e);
 if(!result)throw new ServiceError(422,"이 측정 주의 해당 질문에서 선택한 브랜드가 언급된 유효 답변이 없습니다. 다른 질문을 골라주세요.");
 return result;
}
