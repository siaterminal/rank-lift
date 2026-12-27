import {ServiceError} from "../../../lib/genrank";
import {db,hashToken} from "../../../lib/db-lab";
import {choiceStats,guardChoiceWrite,makeStudy,participantView,studyById,voteRow,STUDY_LIMIT} from "../../../lib/choice-db";
export const dynamic="force-dynamic";
const out=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const str=(v:unknown,max=100)=>{if(typeof v!=="string"||!v||v.length>max)throw new ServiceError(400,"입력값을 확인해 주세요.");return v;};
const token=(v:unknown)=>{const s=str(v,36);if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(s))throw new ServiceError(400,"브라우저 참여 식별값이 잘못되었습니다.");return s;};
function failure(e:unknown){if(e instanceof ServiceError)return out({error:e.message},e.status);console.error("choice failure",e instanceof Error?e.message:"unknown");return out({error:"선택 실험을 처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요."},500);}
export async function GET(req:Request){
 try{const id=str(new URL(req.url).searchParams.get("id"),40);const s=await studyById(id);return out({study:s,stats:await choiceStats(id)});}catch(e){return failure(e);}
}
export async function POST(req:Request){
 try{
 const origin=req.headers.get("origin");
 if(origin&&origin!==new URL(req.url).origin)throw new ServiceError(403,"허용되지 않은 요청입니다.");
 if(!req.headers.get("content-type")?.includes("application/json"))throw new ServiceError(400,"JSON 요청이 필요합니다.");
 const raw=await req.text();if(raw.length>4096)throw new ServiceError(413,"요청 크기가 너무 큽니다.");
 const p=JSON.parse(raw);
 await guardChoiceWrite();
 if(p.action==="create"){
  const s=await makeStudy(str(p.target),str(p.rival));return out({study:s,stats:await choiceStats(s.id)});
 }
 const id=str(p.id,40),s=await studyById(id),test=p.test===true,hashed=await hashToken(token(p.token));
 let v=await voteRow(id,hashed,test);
 if(p.action==="join"){
  if(!v){
   if(p.consent!==true)throw new ServiceError(400,"참여 안내에 동의해 주세요.");
   if(!test&&Date.now()>=s.endsAt)throw new ServiceError(410,"이번 선택 실험의 참여 기간이 끝났습니다.");
   const random=crypto.getRandomValues(new Uint8Array(2)),arm=random[0]<128?"A":"B",side=random[1]<128?0:1;
   await db().prepare("INSERT OR IGNORE INTO choice_votes(id,study,token_hash,arm,side,joined_at,test) SELECT ?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM choice_votes WHERE study=? AND test=?)<?").bind(crypto.randomUUID(),id,hashed,arm,side,Date.now(),test?1:0,id,test?1:0,STUDY_LIMIT).run();
   v=await voteRow(id,hashed,test);
   if(!v)throw new ServiceError(429,"실험 참여 상한에 도달했습니다.");
  }
  return out(participantView(s,v,test));
 }
 if(p.action==="vote"){
  if(!v)throw new ServiceError(404,"먼저 참여에 동의해 주세요.");
  if(!v.choice){
   if(!test&&Date.now()>=s.endsAt)throw new ServiceError(410,"이번 선택 실험의 참여 기간이 끝났습니다.");
   const choice=p.choice===s.target.id?"target":p.choice===s.rival.id?"rival":p.choice==="neither"?"neither":null;
   if(!choice)throw new ServiceError(400,"두 브랜드 또는 선택 안 함 중 하나를 선택하세요.");
   await db().prepare("UPDATE choice_votes SET choice=?,voted_at=? WHERE study=? AND token_hash=? AND test=? AND choice IS NULL").bind(choice,Date.now(),id,hashed,test?1:0).run();
   v=await voteRow(id,hashed,test);
  }
  if(!v)throw new ServiceError(404,"참여 기록을 찾을 수 없습니다.");
  return out(participantView(s,v,test));
 }
 throw new ServiceError(400,"알 수 없는 요청입니다.");
 }catch(e){return failure(e);}
}
