import type {Metadata} from "next";
import {env} from "cloudflare:workers";
import {notFound} from "next/navigation";
import type {Evidence} from "../lib/models";
import {publicDemoCatalog} from "../lib/public-demo";
import {discoveryCatalog} from "../lib/discovery-catalog";
import {brandFor,sourceFor,categoryFor} from "../lib/discovery";
import {brandSlug,brandPath} from "../lib/evidence-path";
const categoryName=(key?:string)=>key==="places-cafes"?"카페 및 베이커리":key??"카테고리";
const brandNames=["스타벅스","컴포즈커피","이디야","투썸","빽다방","메가엠지씨커피","메가커피","더벤티"];
function shareImage(kind:"e"|"q"|"c",e:Evidence){if(kind==="e"){const i=brandNames.indexOf(e.name);return i>=0?"/og-brand-"+i+".png":"/og.png";}if(kind==="q"&&["cafes-best-general","cafes-transactional-general"].includes(e.questionSlug))return "/og-"+e.questionSlug+".png";if(kind==="c"&&e.category==="places-cafes")return "/og-cafes.png";return "/og.png";}
export async function lookup(kind:"e"|"q"|"c",slug:string){
 if(!env.DB)return null;
 if(kind==="e")slug=brandSlug(slug);
 const field={e:"slug",q:"questionSlug",c:"category"}[kind] as "slug"|"questionSlug"|"category";
 const discovery=await discoveryCatalog();
 const qs=kind==="q"?discovery.questions.filter(q=>q.slug===slug):kind==="c"&&slug!=="places-cafes"?[]:discovery.questions;
 for(const q of qs){
  const b=discovery.brands.find(b=>(kind!=="e"||b.slug===slug)&&q.answers.some(a=>a.entities.includes(b.id)));
  if(b){const models=q.answers.filter(a=>a.entities.includes(b.id)).map(a=>a.name);return {name:b.name,entity:b.id,slug:b.slug,category:"places-cafes",question:q.text,questionSlug:q.slug,week:q.week,count:models.length,total:q.answers.length,models,source:sourceFor(q.slug),brandSource:brandFor(b.slug),categorySource:categoryFor,mode:"api"} satisfies Evidence;}
 }
 const catalog=await publicDemoCatalog();
 const curated=catalog.items.find(item=>item[field]===slug);
 if(curated)return curated;
 const data=await env.DB.prepare("SELECT evidence FROM campaigns WHERE demo=0 AND json_extract(evidence,?)=? ORDER BY created_at DESC LIMIT 1").bind("$."+field,slug).first<{evidence:string}>();
 return data?JSON.parse(data.evidence) as Evidence:null;
}
export async function evidenceMeta(kind:"e"|"q"|"c",slug:string):Promise<Metadata>{const e=await lookup(kind,slug);if(!e)return {title:"데이터 없음 | AI 추천효과 실험실",robots:{index:false,follow:true}};const title=(kind==="e"?e.name:kind==="q"?e.question:categoryName(e.category))+" · GenRank 근거 | AI 추천효과 실험실";return {title,alternates:{canonical:kind==="e"?brandPath(e):"/"+kind+"/"+encodeURIComponent(slug)},description:e.name+"의 "+e.week+" 측정 주 "+e.count+"/"+e.total+"개 유효 답변 언급 정보 및 출처.",openGraph:{title,description:"측정 주 "+e.week+" · 출처: GenRank.com",images:[shareImage(kind,e)]}};}
export async function EvidencePage({kind,slug}:{kind:"e"|"q"|"c";slug:string}){
 const e=await lookup(kind,slug);if(!e)notFound();
 return <main className="method-page"><a className="brand" href="/"><span className="brand-mark">R</span><span>AI 추천효과 <b>실험실</b></span></a><h1>{kind==="e"?e.name:kind==="q"?e.question:categoryName(e.category)}</h1><p className="lead">GenRank API에서 확인한 측정 근거입니다. 해당 측정 주의 API 제공 유효 답변을 사용하며, GenRank 전체 순위 또는 여러 주의 누적 지수와 다릅니다.</p><section className="panel"><h2>“{e.question}”</h2><p><b>{e.name}</b>: {e.week} 측정 주에 API 제공 유효 답변 {e.total}개 중 {e.count}개에서 이름이 확인되었습니다.</p><p>측정 주 시작 {e.week} · 출처: <a href={e.source}>GenRank.com 질문 원문</a></p><p>AI별 이름: {e.models.join(", ")}</p><ul><li><a href={e.brandSource}>GenRank 브랜드 원문</a></li>{e.categorySource&&<li><a href={e.categorySource}>GenRank 카테고리 원문</a></li>}</ul><p>품질·판매 순위가 아니며 본 사이트는 GenRank.com의 인증을 제공하지 않습니다.</p></section><section className="panel"><h2>관련 근거</h2><ul><li><a href={brandPath(e)}>브랜드: {e.name}</a></li><li><a href={"/q/"+encodeURIComponent(e.questionSlug)}>질문: {e.question}</a></li>{e.category&&<li><a href={"/c/"+encodeURIComponent(e.category)}>카테고리</a></li>}</ul></section><a className="button primary" href="/demo">이 데이터로 실험 체험하기</a></main>;
}
