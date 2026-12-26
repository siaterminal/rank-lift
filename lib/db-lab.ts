import { env } from "cloudflare:workers";
import type { Campaign } from "./models";
import { emptyArm } from "./statistics";
import { ServiceError } from "./genrank";
export function db(){if(!env.DB)throw new ServiceError(503,"실험 데이터베이스가 아직 준비되지 않았습니다.");return env.DB;}
export function campaign(row:any):Campaign{return {id:row.id,name:row.name,description:row.description,offer:row.offer,evidence:JSON.parse(row.evidence),demo:!!row.demo,createdAt:row.created_at,endsAt:row.ends_at,target:row.target,baseline:row.baseline,mde:row.mde};}
export async function getCampaign(id:string){
 const r=await db().prepare("SELECT * FROM campaigns WHERE id=?").bind(id).first<any>();
 if(!r)throw new ServiceError(404,"해당 실험을 찾을 수 없습니다.");
 return r;
}
export async function stats(id:string){
 const {results}=await db().prepare("SELECT arm, COUNT(*) n, SUM(CASE WHEN claimed_at IS NOT NULL THEN 1 ELSE 0 END) claims, SUM(CASE WHEN redeemed_at IS NOT NULL THEN 1 ELSE 0 END) visits FROM participants WHERE campaign=? GROUP BY arm").bind(id).all<any>();
 const s={A:{...emptyArm},B:{...emptyArm}};
 for(const r of results??[]){if(r.arm==="A"||r.arm==="B")s[r.arm as "A"|"B"]={n:Number(r.n),claims:Number(r.claims),visits:Number(r.visits)};}
 return s;
}
export async function hashToken(s:string){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return Array.from(new Uint8Array(bytes)).map(x=>x.toString(16).padStart(2,"0")).join("");}
