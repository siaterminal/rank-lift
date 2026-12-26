import { env } from "cloudflare:workers";
import { search,questions,evidence,ServiceError } from "../../../lib/genrank";
import { campaign,db,getCampaign,stats,hashToken } from "../../../lib/db-lab";
import { demoEvidence } from "../../../lib/models";
import { sampleSize } from "../../../lib/statistics";
export const dynamic="force-dynamic";
function out(data:unknown,status=200){return Response.json(data,{status,headers:{"Cache-Control":"no-store"}});}
function owner(req:Request){const v=req.headers.get("oai-authenticated-user-id");if(!v)throw new ServiceError(401,"실험 만들기와 결과 관리는 ChatGPT 로그인 후 이용할 수 있습니다.");return v;}
function text(v:unknown,max=100){if(typeof v!=="string"||v.trim().length>max||!v.trim())throw new ServiceError(400,"입력 내용을 확인해 주세요.");return v.trim();}
const optional=(v:unknown,max=100)=>typeof v==="string"?v.trim().slice(0,max):"";
function uuid(v:unknown){const s=text(v,50);if(!/^[0-9a-f-]{36}$/i.test(s))throw new ServiceError(400,"올바르지 않은 참여 식별자입니다.");return s;}
function integer(v:unknown,min:number,max:number){const n=Number(v);if(!Number.isInteger(n)||n<min||n>max)throw new ServiceError(400,"실험 수치가 허용 범위를 벗어났습니다.");return n;}
function fail(e:unknown){if(e instanceof ServiceError)return out({error:e.message},e.status);console.error("lab error",e instanceof Error?e.message:"unknown");return out({error:"처리 중 오류가 발생했습니다. 다시 시도해 주세요."},500);}
function sameOrigin(req:Request){const o=req.headers.get("origin");if(o&&o!==new URL(req.url).origin)throw new ServiceError(403,"허용되지 않은 요청입니다.");}
export async function GET(req:Request){
 try{
 const q=new URL(req.url).searchParams,action=q.get("action");
 if(action==="status")return out({connected:!!env.GENRANK_API_KEY,signedIn:!!req.headers.get("oai-authenticated-user-id")});
 if(action==="list"){const user=owner(req);const rows=await db().prepare("SELECT * FROM campaigns WHERE owner=? ORDER BY created_at DESC LIMIT 50").bind(user).all<any>();return out(await Promise.all(rows.results.map(async r=>({...campaign(r),stats:await stats(r.id)}))));}
 if(action==="search"){owner(req);return out(await search(text(q.get("q"),100),optional(q.get("region"))));}
 if(action==="questions"){owner(req);return out(await questions(text(q.get("entity")),optional(q.get("region"))));}
 if(action==="evidence"){owner(req);return out(await evidence(text(q.get("entity")),text(q.get("question"),180),optional(q.get("region"))));}
 if(action==="public"){const r=await getCampaign(text(q.get("id"))); const c=campaign(r);return out({id:c.id,name:c.name,description:c.description,offer:c.offer,demo:c.demo,endsAt:c.endsAt});}
 if(action==="results"){const user=owner(req);const r=await getCampaign(text(q.get("id")));if(r.owner!==user)throw new ServiceError(403,"실험 관리 권한이 없습니다.");return out({...campaign(r),stats:await stats(r.id)});}
 throw new ServiceError(400,"알 수 없는 요청입니다.");
 }catch(e){return fail(e);}
}
export async function POST(req:Request){
 try{
 sameOrigin(req);const input=await req.json() as any;
 if(input.action==="create"){
  const user=owner(req),demo=input.demo===true;
  const name=demo?text(input.name,60):"";
  const ev=demo?{...demoEvidence,name}:await evidence(text(input.entity),text(input.question,180),optional(input.region));
  const description=text(input.description,200),offer=text(input.offer,100);
  const baseline=integer(input.baseline,1,90),mde=integer(input.mde,1,60),target=sampleSize(baseline/100,mde/100);
  if(!target||target>100000)throw new ServiceError(400,"기존 전환율과 기대 차이를 조정해 주세요.");
  const days=integer(input.days,1,30),id=crypto.randomUUID(),now=Date.now(),ends=now+days*86400000;
  await db().prepare("INSERT INTO campaigns(id,owner,name,description,offer,evidence,demo,created_at,ends_at,target,baseline,mde) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").bind(id,user,ev.name,description,offer,JSON.stringify(ev),demo?1:0,now,ends,target,baseline,mde).run();
  return out({id});
 }
 if(input.action==="join"||input.action==="claim"){
  const id=uuid(input.id),raw=uuid(input.token),hashed=await hashToken(raw),r=await getCampaign(id),c=campaign(r);
  let p=await db().prepare("SELECT * FROM participants WHERE campaign=? AND token_hash=?").bind(id,hashed).first<any>();
  if(input.action==="join"&&!p){
   if(Date.now()>=c.endsAt)throw new ServiceError(410,"실험 참여 기간이 종료되었습니다.");
   if(input.consent!==true)throw new ServiceError(400,"실험 참여 안내에 동의해 주세요.");
   const arm=crypto.getRandomValues(new Uint8Array(1))[0]<128?"A":"B";
   const code=crypto.randomUUID().replace(/-/g,"").slice(0,12).toUpperCase();
   await db().prepare("INSERT OR IGNORE INTO participants(id,campaign,token_hash,arm,code,joined_at) VALUES(?,?,?,?,?,?)").bind(crypto.randomUUID(),id,hashed,arm,code,Date.now()).run();
   p=await db().prepare("SELECT * FROM participants WHERE campaign=? AND token_hash=?").bind(id,hashed).first<any>();
  }
  if(!p)throw new ServiceError(404,"먼저 참여에 동의해 주세요.");
  if(input.action==="claim"&&!p.claimed_at){
   if(Date.now()>=c.endsAt)throw new ServiceError(410,"쿠폰 발급 기간이 종료되었습니다.");
   await db().prepare("UPDATE participants SET claimed_at=? WHERE campaign=? AND token_hash=? AND claimed_at IS NULL").bind(Date.now(),id,hashed).run();
   p=await db().prepare("SELECT * FROM participants WHERE campaign=? AND token_hash=?").bind(id,hashed).first<any>();
  }
  return out({name:c.name,description:c.description,offer:c.offer,demo:c.demo,endsAt:c.endsAt,evidence:p.arm==="B"?c.evidence:null,claimed:!!p.claimed_at,redeemed:!!p.redeemed_at,code:p.claimed_at?p.code:null});
 }
 if(input.action==="redeem"){
  const user=owner(req),id=uuid(input.id),r=await getCampaign(id);if(r.owner!==user)throw new ServiceError(403,"실험 관리 권한이 없습니다.");
  if(Date.now()>=r.ends_at)throw new ServiceError(410,"실험이 종료되어 사용 처리를 할 수 없습니다.");
  const code=text(input.code,20).toUpperCase().replace(/\s/g,"");
  const p=await db().prepare("SELECT * FROM participants WHERE campaign=? AND code=?").bind(id,code).first<any>();
  if(!p||!p.claimed_at)throw new ServiceError(404,"발급된 쿠폰을 찾지 못했습니다.");
  if(p.redeemed_at)throw new ServiceError(409,"이미 사용된 쿠폰입니다.");
  const result=await db().prepare("UPDATE participants SET redeemed_at=? WHERE campaign=? AND code=? AND redeemed_at IS NULL").bind(Date.now(),id,code).run();
  if(!result.meta.changes)throw new ServiceError(409,"이미 사용된 쿠폰입니다.");
  return out({ok:true});
 }
 throw new ServiceError(400,"알 수 없는 요청입니다.");
 }catch(e){return fail(e);}
}
