import {strict as assert} from "node:assert";
import {catalogFromResult,evidenceFromResult} from "../lib/demo-data.ts";
const s={id:"1",slug:"coffee-a",name:"스타벅스"},b={id:"2",slug:"coffee-b",name:"컴포즈커피"};
const result={week_start:"2026-12-20",question:{text:"카페 프랜차이즈 순위 알려줘",slug:"cafes-best-general",categories:["places-cafes"]},models:[{model_id:"m1",name:"Example Model"}],responses:[
 {status:"ok",week_start:"2026-12-20",model_id:"m1",entities:[s,s,b]},
 {status:"ok",week_start:"2026-12-20",model_id:"m2",entities:[b]},
 {status:"failed",week_start:"2026-12-20",model_id:"m3",entities:[s]},
 {status:"ok",week_start:"2026-12-13",model_id:"m4",entities:[s]},
]};
const e=evidenceFromResult(result,s)!;
assert.equal(e.count,1);assert.equal(e.total,2);assert.equal(e.week,"2026-12-20");assert.equal(e.models[0],"Example Model");assert.equal(e.source,"https://www.genrank.com/ko-kr/q/cafes-best-general");
const catalog=catalogFromResult(result);assert.equal(catalog.length,2);assert.equal(catalog[1].count,2);
assert.equal(evidenceFromResult(result,{id:"unknown",name:"unknown",slug:"unknown"}),null);
assert.deepEqual(catalogFromResult({}),[]);
console.log("실측 답변 중복·실패·측정 주 필터와 출처 테스트 통과");
import {brandKey,brandSlug} from "../lib/evidence-path.ts";
const encoded=brandKey("스타벅스");assert.match(encoded,/^b-[0-9a-f]+$/);assert.equal(brandSlug(encoded),"스타벅스");assert.equal(brandSlug(encodeURIComponent("스타벅스")),"스타벅스");assert.equal(brandSlug("ascii-slug"),"ascii-slug");
console.log("한글 브랜드 URL 왕복 테스트 통과");
