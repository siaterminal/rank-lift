import {env} from "cloudflare:workers";
import {genrank} from "./genrank";
import {catalogFromResult,type DemoCatalog} from "./demo-data";

const key="public:demo-catalog:v1", lock="public:demo-catalog:refresh:v1", ttl=6*3600e3, retry=5*60e3;
export const demoQuestionSlugs=["cafes-best-general","cafes-transactional-general"] as const;

// Public visitors can only read this small, fixed set. A shared persistent
// lease prevents anonymous traffic, crawlers, or parallel requests from
// multiplying billable API calls. No campaign data is included.
export async function publicDemoCatalog():Promise<DemoCatalog>{
 const db=env.DB;
 if(!db)return {items:[],updatedAt:0,stale:false,error:"체험 데이터를 불러올 수 없습니다."};
 const now=Date.now();
 let saved=await db.prepare("SELECT value,saved_at FROM api_cache WHERE key=?").bind(key).first<{value:string;saved_at:number}>();
 const previous=saved?JSON.parse(saved.value) as DemoCatalog:null;
 if(previous&&saved&&now-saved.saved_at<ttl)return previous;
 const acquired=await db.prepare("INSERT INTO api_cache(key,value,saved_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,saved_at=excluded.saved_at WHERE api_cache.saved_at<?").bind(lock,"refresh",now,now-retry).run();
 if(!acquired.meta.changes){
  saved=await db.prepare("SELECT value,saved_at FROM api_cache WHERE key=?").bind(key).first<{value:string;saved_at:number}>();
  return saved?{...JSON.parse(saved.value),stale:now-saved.saved_at>=ttl}:{items:[],updatedAt:0,stale:false,error:"GenRank API 자료를 준비하고 있습니다. 잠시 후 새로고침해 주세요."};
 }
 try{
  const responses=await Promise.allSettled(demoQuestionSlugs.map(slug=>genrank("/questions/"+slug+"/results?language=ko")));
  const items=responses.flatMap(r=>r.status==="fulfilled"?catalogFromResult(r.value):[]);
  if(!items.length)throw new Error("empty catalog");
  const result:DemoCatalog={items,updatedAt:now,stale:false};
  await db.prepare("INSERT INTO api_cache(key,value,saved_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,saved_at=excluded.saved_at").bind(key,JSON.stringify(result),now).run();
  return result;
 }catch{
  return previous?{...previous,stale:true,error:"최신 주 갱신이 지연되어 저장된 측정 자료를 표시합니다."}:{items:[],updatedAt:0,stale:false,error:"GenRank 체험 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."};
 }
}
