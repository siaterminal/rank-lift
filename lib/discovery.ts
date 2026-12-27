// Rank Lift 2.0: paired answer context contrasts, not a search-volume or sales index.
export type Brand={id:string;name:string;slug:string};
export type Answer={model:string;name:string;entities:string[]};
export type Question={slug:string;text:string;week:string;version:string;answers:Answer[]};
export type DiscoveryCatalog={brands:Brand[];questions:Question[];updatedAt:number;stale:boolean;error?:string};
export type ContrastRow={question:Question;total:number;target:number;rival:number;onlyTarget:number;onlyRival:number;both:number;neither:number;gap:number;answers:Answer[]};
export type Discovery={target:Brand;rival:Brand;rows:ContrastRow[];best:ContrastRow;weak:ContrastRow|null;contrast:number|null;matched:boolean;models:string[]};
export const curated=["투썸","컴포즈커피","스타벅스","이디야","빽다방","더벤티","메가커피","메가엠지씨커피","폴바셋","할리스","블루보틀","탐앤탐스","디저트39","노티드"];
export const DISCOVERY_SLUGS=["cafes-best-general","cafes-transactional-general","cafes-best-general-3","cafes-best-general-2"] as const;
export const sourceFor=(slug:string)=>"https://www.genrank.com/ko-kr/q/"+encodeURIComponent(slug);
export const brandFor=(slug:string)=>"https://www.genrank.com/ko-kr/e/"+encodeURIComponent(slug);
export const categoryFor="https://www.genrank.com/ko-kr/c/places-cafes";
export const pp=(v:number)=>(v>0?"+":"")+(v*100).toFixed(1)+"%p";
export const decimal=(v:number)=>(v*100).toFixed(1)+"%";
export const validWeek=(v:unknown):v is string=>typeof v==="string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
export function parseQuestions(raw:unknown[],now:number):DiscoveryCatalog{
 const brands=new Map<string,Brand>(),qs:Question[]=[];
 for(const d of raw){
  const x=d as any;if(!x?.question?.slug||!x.question.text||!validWeek(x.week_start)||!DISCOVERY_SLUGS.includes(x.question.slug))continue;
  const byModel=new Map<string,any>();
  for(const r of x.responses??[]){
   if(r.status!=="ok"||typeof r.model_id!=="string"||(r.week_start&&r.week_start!==x.week_start))continue;
   const prev=byModel.get(r.model_id);if(!prev||String(r.measured_at??"")>=String(prev.measured_at??""))byModel.set(r.model_id,r);
  }
  const answers:Answer[]=[];
  for(const r of byModel.values()){
   const ids=new Set<string>();
   for(const e of r.entities??[]){
    if(!e.id||!e.slug||!e.name||typeof e.name!=="string"||(e.role&&e.role!=="answer"))continue;
    ids.add(e.id);brands.set(e.id,{id:e.id,name:e.name,slug:e.slug});
   }
   answers.push({model:r.model_id,name:x.models?.find((m:any)=>m.model_id===r.model_id)?.name??r.model_id,entities:[...ids]});
  }
  if(answers.length>=2)qs.push({slug:x.question.slug,text:x.question.text,week:x.week_start,version:String(x.methodology_version??""),answers});
 }
 // Select the largest same-edition/methodology cohort. Never silently compare different weeks.
 const cohorts=new Map<string,Question[]>();
 for(const q of qs){const key=q.week+"|"+q.version;cohorts.set(key,[...(cohorts.get(key)??[]),q]);}
 const selected=[...cohorts.values()].sort((a,b)=>b.length-a.length||b[0].week.localeCompare(a[0].week))[0]??[];
 const ids=new Set(selected.flatMap(q=>q.answers.flatMap(a=>a.entities)));
 const picked=[...brands.values()].filter(b=>ids.has(b.id)&&curated.includes(b.name)).sort((a,b)=>curated.indexOf(a.name)-curated.indexOf(b.name)||a.id.localeCompare(b.id));
 // Keep distinct entity IDs and exclude exact duplicate display names from the selector.
 const distinct=picked.filter((b,i)=>picked.findIndex(c=>c.name===b.name)===i);
 return {brands:distinct,questions:selected,updatedAt:now,stale:false};
}
export function crossRows(questions:Question[],target:string,rival:string):{rows:ContrastRow[];models:string[];matched:boolean}{
 // Across all questions use the exact same responding model IDs. Within a question count each model once.
 const first=questions[0];if(!first)return {rows:[],models:[],matched:false};
 const compatible=questions.filter(q=>q.week===first.week&&q.version===first.version);
 const common=first.answers.map(a=>a.model).filter(id=>compatible.every(q=>q.answers.some(a=>a.model===id)));
 const matched=compatible.length>=2&&common.length>=3;
 const rows=compatible.flatMap(q=>{
  const answers=matched?q.answers.filter(a=>common.includes(a.model)):q.answers;
  if(!answers.length)return [];
  let onlyTarget=0,onlyRival=0,both=0,neither=0;
  for(const a of answers){const t=a.entities.includes(target),r=a.entities.includes(rival);if(t&&r)both++;else if(t)onlyTarget++;else if(r)onlyRival++;else neither++;}
  const total=answers.length;
  return [{question:q,total,target:onlyTarget+both,rival:onlyRival+both,onlyTarget,onlyRival,both,neither,gap:(onlyTarget-onlyRival)/total,answers}];
 });
 return {rows,models:matched?common:[],matched};
}
export function discover(catalog:DiscoveryCatalog,targetId:string,rivalId:string):Discovery|null{
 const target=catalog.brands.find(b=>b.id===targetId),rival=catalog.brands.find(b=>b.id===rivalId);
 if(!target||!rival||target.id===rival.id)return null;
 const {rows,models,matched}=crossRows(catalog.questions,target.id,rival.id);
 const eligible=rows.filter(r=>r.target>0).sort((a,b)=>b.gap-a.gap||b.target/b.total-a.target/a.total||a.question.slug.localeCompare(b.question.slug));
 const best=eligible[0];if(!best)return null;
 const weak=matched?[...rows].filter(r=>r.question.slug!==best.question.slug).sort((a,b)=>a.gap-b.gap||a.question.slug.localeCompare(b.question.slug))[0]??null:null;
 return {target,rival,rows,best,weak,contrast:weak?best.gap-weak.gap:null,matched,models};
}
export function preferredPair(catalog:DiscoveryCatalog):[string,string]{
 // Start with a pair familiar to the cafe marketing use case, then select a real
 // high-contrast pair only when that pair has no usable result.
 const a=catalog.brands.find(b=>b.name==="투썸"),b=catalog.brands.find(b=>b.name==="컴포즈커피");
 if(a&&b&&discover(catalog,a.id,b.id))return [a.id,b.id];
 let best:Discovery|null=null;
 for(const t of catalog.brands)for(const r of catalog.brands)if(t.id!==r.id){const d=discover(catalog,t.id,r.id);if(d&&(!best||(d.contrast??d.best.gap)>(best.contrast??best.best.gap)))best=d;}
 return best?[best.target.id,best.rival.id]:[catalog.brands[0]?.id??"",catalog.brands[1]?.id??""];
}
export function claimFor(d:Discovery){
 const r=d.best;
 return "‘"+r.question.text+"’ 질문에서 "+d.target.name+"은 "+r.total+"개 유효 AI 답변 중 "+r.target+"개에 언급되었습니다. ("+r.question.week+" 측정 주 · 출처: GenRank.com)";
}
export type ChoiceStudy={id:string;target:Brand;rival:Brand;question:{slug:string;text:string;week:string;version:string};targetMentions:number;total:number;models:string[];createdAt:number;endsAt:number;targetN:number};
export type ChoiceArm={assigned:number;responded:number;target:number;rival:number;neither:number};
export type ChoiceStats={A:ChoiceArm;B:ChoiceArm};
export const blankChoice=():ChoiceStats=>({A:{assigned:0,responded:0,target:0,rival:0,neither:0},B:{assigned:0,responded:0,target:0,rival:0,neither:0}});
export function studyClaim(s:ChoiceStudy){return "AI 답변 "+s.total+"개 중 "+s.targetMentions+"개에서 언급";}
