import { strict as assert } from "node:assert";
import { analyze,sampleSize } from "../lib/statistics.ts";
const a={n:180,claims:39,visits:18},b={n:180,claims:66,visits:36};
const x=analyze(a,b);assert(Math.abs(x.diff!-.1)<1e-10);assert(Math.abs(x.lift!-1)<1e-10);assert(x.p!<.05);assert(x.low!>0);assert(x.high!<.2);assert(x.srm!>.999);
const empty={n:0,claims:0,visits:0},one={n:1,claims:1,visits:1};
for(const [a,b] of [[empty,empty],[one,empty],[empty,one]]) {
  const m=analyze(a,b);
  assert.equal(m.has,false);assert.equal(m.diff,null);assert.equal(m.lift,null);
  assert.equal(m.p,null);assert.equal(m.low,null);assert.equal(m.high,null);
  assert.equal(m.method,null);
  assert.equal(m.pa,a.n?1:null);assert.equal(m.pb,b.n?1:null);
}
const zeroControl=analyze({n:20,claims:0,visits:0},{n:20,claims:5,visits:5});
assert.equal(zeroControl.has,true);assert.equal(zeroControl.diff,.25);assert.equal(zeroControl.lift,null);
const zeroTreatment=analyze({n:20,claims:5,visits:5},{n:20,claims:0,visits:0});
assert.equal(zeroTreatment.diff,-.25);assert.equal(zeroTreatment.lift,-1);
const small=analyze({n:5,claims:1,visits:1},{n:5,claims:2,visits:2});assert.equal(small.method,"Fisher 정확검정");assert(small.p!>=0&&small.p!<=1);
assert.equal(analyze({n:20,claims:0,visits:0},{n:20,claims:0,visits:0}).p,1);
assert(analyze({n:90,claims:0,visits:0},{n:10,claims:0,visits:0}).srm!<.01);
assert.equal(sampleSize(.9,.2),null);assert(sampleSize(.05,.05)!>400);
console.log("통계 회귀 테스트 통과", x);
