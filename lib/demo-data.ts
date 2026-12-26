import type {Evidence} from "./models";
export type DemoCatalog={items:Evidence[];updatedAt:number;stale:boolean;error?:string};
type Entity={id:string;slug:string;name:string};
type Answer={status:string;model_id:string;week_start?:string;entities?:Entity[]};
type Result={week_start?:string;question?:{text?:string;slug?:string;categories?:string[]};responses?:Answer[];models?:{model_id:string;name:string}[]};
const wanted=["스타벅스","컴포즈커피","이디야","투썸","빽다방","메가엠지씨커피","메가커피","더벤티"];
const enc=encodeURIComponent;

// Count answers returned by the API for this measurement week only.
// Each response is counted once, even if the entity occurs more than once.
// Do not confuse this with GenRank's full ranking or 4-week score.
export function evidenceFromResult(data:Result,e:Entity):Evidence|null {
 const question=data.question;
 if(!data.week_start||!question?.text||!question.slug||!e.id||!e.slug||!e.name)return null;
 const responses=(data.responses??[]).filter(r=>r.status==="ok"&&(!r.week_start||r.week_start===data.week_start));
 const named=responses.filter(r=>(r.entities??[]).some(v=>v.id===e.id||v.slug===e.slug));
 if(!responses.length||!named.length)return null;
 const category=question.categories?.[0],qslug=question.slug;
 return {name:e.name,entity:e.id,slug:e.slug,category,question:question.text,questionSlug:qslug,week:data.week_start,count:named.length,total:responses.length,models:[...new Set(named.map(r=>data.models?.find(m=>m.model_id===r.model_id)?.name??r.model_id))],source:"https://www.genrank.com/ko-kr/q/"+enc(qslug),brandSource:"https://www.genrank.com/ko-kr/e/"+enc(e.slug),categorySource:category?"https://www.genrank.com/ko-kr/c/"+enc(category):undefined,mode:"api"};
}
export function catalogFromResult(data:Result):Evidence[]{
 const unique=new Map<string,Entity>();
 for(const r of data.responses??[])if(r.status==="ok"&&(!r.week_start||r.week_start===data.week_start))for(const e of r.entities??[])if(e.id&&wanted.includes(e.name))unique.set(e.id,e);
 return wanted.flatMap(name=>[...unique.values()].filter(e=>e.name===name).map(e=>evidenceFromResult(data,e)).filter((e):e is Evidence=>e!==null)).slice(0,4);
}
