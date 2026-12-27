import {env} from "cloudflare:workers";
import {genrank} from "./genrank";
import {DISCOVERY_SLUGS,parseQuestions,type DiscoveryCatalog} from "./discovery";
const KEY="ranklift:discovery:v2",LOCK=KEY+":lease",TTL=6*3600000,RETRY=5*60000;
const empty=(error:string):DiscoveryCatalog=>({brands:[],questions:[],updatedAt:0,stale:false,error});
export async function discoveryCatalog():Promise<DiscoveryCatalog>{
 const db=env.DB;if(!db)return empty("GenRank 자료 연결이 준비되지 않았습니다.");
 const now=Date.now(),read=()=>db.prepare("SELECT value,saved_at FROM api_cache WHERE key=?").bind(KEY).first<{value:string;saved_at:number}>();
 let prev=await read();
 if(prev){const stored:DiscoveryCatalog=JSON.parse(prev.value);if(now-prev.saved_at<(stored.questions.length===DISCOVERY_SLUGS.length?TTL:15*60000))return stored;}
 const fallback=(reason:string):DiscoveryCatalog=>prev?{...JSON.parse(prev.value),stale:true,error:reason}:empty(reason);
 const got=await db.prepare("INSERT INTO api_cache(key,value,saved_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,saved_at=excluded.saved_at WHERE api_cache.saved_at<?").bind(LOCK,"refresh",now,now-RETRY).run();
 if(!got.meta.changes){prev=await read();return fallback("최신 자료를 갱신하고 있습니다. 잠시 후 다시 확인해 주세요.");}
 try{
  const raw=await Promise.allSettled(DISCOVERY_SLUGS.map(slug=>genrank("/questions/"+slug+"/results?language=ko")));
  const data=parseQuestions(raw.flatMap(x=>x.status==="fulfilled"?[x.value]:[]),now);
  if(data.questions.length<1||data.brands.length<2)throw new Error("empty");
  if(data.questions.length<DISCOVERY_SLUGS.length)data.error="일부 질문의 측정 주가 다르거나 응답이 없어 동일한 측정 주의 유효 질문만 표시합니다.";
  await db.prepare("INSERT INTO api_cache(key,value,saved_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,saved_at=excluded.saved_at").bind(KEY,JSON.stringify(data),now).run();
  return data;
 }catch{return fallback("GenRank 최신 자료를 준비 중입니다. 잠시 후 다시 확인해 주세요.");}
}
