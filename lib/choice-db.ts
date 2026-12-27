import {db,hashToken} from "./db-lab";
import {ServiceError} from "./genrank";
import {blankChoice,discover,type ChoiceStudy,type ChoiceStats} from "./discovery";
import {discoveryCatalog} from "./discovery-catalog";
import {sampleSize} from "./statistics";
export const STUDY_LIMIT=10000;
const hash=async(s:string)=>(await hashToken(s)).slice(0,40);
export async function studyById(id:string):Promise<ChoiceStudy>{
 if(!/^[a-f0-9]{40}$/.test(id))throw new ServiceError(404,"선택 실험을 찾을 수 없습니다.");
 const row=await db().prepare("SELECT snapshot FROM choice_studies WHERE id=?").bind(id).first<{snapshot:string}>();
 if(!row)throw new ServiceError(404,"선택 실험을 찾을 수 없습니다.");
 return JSON.parse(row.snapshot);
}
export async function makeStudy(target:string,rival:string){
 const catalog=await discoveryCatalog(),d=discover(catalog,target,rival);
 if(!d)throw new ServiceError(400,"동일한 측정 주에 언급 근거가 있는 두 브랜드를 선택하세요.");
 if(!d.matched||d.best.total<3)throw new ServiceError(422,"공통 유효 AI 답변이 충분하지 않습니다. 최신 자료를 확인해 주세요.");
 const q=d.best.question;
 const id=await hash(JSON.stringify(["rank-lift-choice-v2",target,rival,q.slug,q.week,q.version,d.best.target,d.best.total,d.best.answers.map(a=>a.model).sort()]));
 const now=Date.now();
 const s:ChoiceStudy={id,target:d.target,rival:d.rival,question:{slug:q.slug,text:q.text,week:q.week,version:q.version},targetMentions:d.best.target,total:d.best.total,models:d.best.answers.filter(a=>a.entities.includes(target)).map(a=>a.name),createdAt:now,endsAt:now+7*86400000,targetN:sampleSize(.5,.1)??400};
 // Study ID is server-derived from trusted catalogue evidence. A pair shares one
 // frozen study per evidence snapshot; visitors cannot create arbitrary campaigns.
 await db().prepare("INSERT OR IGNORE INTO choice_studies(id,snapshot,created_at,ends_at) VALUES(?,?,?,?)").bind(id,JSON.stringify(s),s.createdAt,s.endsAt).run();
 return studyById(id);
}
export async function choiceStats(id:string):Promise<ChoiceStats>{
 const {results}=await db().prepare("SELECT arm,COUNT(*) AS assigned,SUM(CASE WHEN choice IS NOT NULL THEN 1 ELSE 0 END) AS responded,SUM(CASE WHEN choice='target' THEN 1 ELSE 0 END) AS target,SUM(CASE WHEN choice='rival' THEN 1 ELSE 0 END) AS rival,SUM(CASE WHEN choice='neither' THEN 1 ELSE 0 END) AS neither FROM choice_votes WHERE study=? AND test=0 GROUP BY arm").bind(id).all<any>();
 const out=blankChoice();for(const r of results){if(r.arm==="A"||r.arm==="B")out[r.arm as "A"|"B"]={assigned:Number(r.assigned),responded:Number(r.responded),target:Number(r.target),rival:Number(r.rival),neither:Number(r.neither)};}
 return out;
}
export type VoteRow={arm:"A"|"B";side:number;choice:"target"|"rival"|"neither"|null};
export function participantView(s:ChoiceStudy,r:VoteRow,test:boolean){
 const b=[{...s.target,proof:r.arm==="B"?{count:s.targetMentions,total:s.total,question:s.question.text,week:s.question.week,source:"https://www.genrank.com/ko-kr/q/"+encodeURIComponent(s.question.slug)}:null},{...s.rival,proof:null}];
 if(r.side===1)b.reverse();
 return {brands:b,done:r.choice!==null,test,endsAt:s.endsAt,selected:r.choice==="target"?s.target.id:r.choice==="rival"?s.rival.id:r.choice==="neither"?"neither":null};
}
export async function voteRow(id:string,tokenHash:string,test:boolean){
 return db().prepare("SELECT arm,side,choice FROM choice_votes WHERE study=? AND token_hash=? AND test=?").bind(id,tokenHash,test?1:0).first<VoteRow>();
}
// Shared ceiling for public mutation requests, independent of GenRank API quota.
export async function guardChoiceWrite(){
 const t=Math.floor(Date.now()/60000)*60000;
 const r=await db().prepare("INSERT INTO api_cache(key,value,saved_at) VALUES('limit:choice:minute','1',?) ON CONFLICT(key) DO UPDATE SET value=CASE WHEN api_cache.saved_at=excluded.saved_at THEN CAST(CAST(api_cache.value AS INTEGER)+1 AS TEXT) ELSE '1' END,saved_at=excluded.saved_at WHERE api_cache.saved_at<excluded.saved_at OR (api_cache.saved_at=excluded.saved_at AND CAST(api_cache.value AS INTEGER)<180)").bind(t).run();
 if(!r.meta.changes)throw new ServiceError(429,"참여 요청이 많습니다. 잠시 뒤 다시 시도해 주세요.");
}
