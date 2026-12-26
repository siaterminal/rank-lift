// Two-arm intention-to-treat analysis. Counts are participant-level, not coupon scans.
export type Arm = { n:number; claims:number; visits:number };
export const emptyArm:Arm={n:0,claims:0,visits:0};
export function rate(x:number,n:number){return n?x/n:0;}
export function pct(x:number){return (x*100).toFixed(1)+"%";}
export function sampleSize(baseline:number,delta:number){
  const p1=baseline,p2=p1+delta;
  if(p1<=0||p2>=1||delta<=0) return null;
  const p=(p1+p2)/2;
  return Math.ceil(Math.pow(1.959964*Math.sqrt(2*p*(1-p))+.841621*Math.sqrt(p1*(1-p1)+p2*(1-p2)),2)/(delta*delta));
}
function erf(x:number){const s=x<0?-1:1; x=Math.abs(x);const t=1/(1+.3275911*x);return s*(1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x));}
function normalP(z:number){return Math.max(0,Math.min(1,1-erf(Math.abs(z)/Math.SQRT2)));}
function wilson(x:number,n:number):[number,number]{
  if(!n)return [0,1];const z=1.959964,p=x/n,d=1+z*z/n,c=(p+z*z/(2*n))/d,h=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n)/d;
  return [Math.max(0,c-h),Math.min(1,c+h)];
}
function exactP(a:number,na:number,b:number,nb:number){
  const N=na+nb,K=a+b,lo=Math.max(0,na-(N-K)),hi=Math.min(na,K);
  if(N>200000)return null;
  const logs=new Float64Array(N+1);for(let i=2;i<=N;i++)logs[i]=logs[i-1]+Math.log(i);
  const C=(n:number,k:number)=>logs[n]-logs[k]-logs[n-k];
  const lp=(k:number)=>C(K,k)+C(N-K,na-k)-C(N,na),obs=lp(a);
  let p=0;for(let k=lo;k<=hi;k++){const l=lp(k);if(l<=obs+1e-9)p+=Math.exp(l);}
  return Math.min(1,p);
}
export function analyze(a:Arm,b:Arm){
  const pa=a.n>0?rate(a.visits,a.n):null,pb=b.n>0?rate(b.visits,b.n):null,N=a.n+b.n;
  const srm=N>=20?normalP((a.n-b.n)/Math.sqrt(N)):null;
  // With no assignments in either arm there is no estimable contrast. Zero
  // conversions among enrolled participants, in contrast, is a valid rate.
  if(pa===null||pb===null)return {pa,pb,diff:null,lift:null,low:null,high:null,p:null,srm,method:null,has:false};
  const diff=pb-pa; const [al,au]=wilson(a.visits,a.n),[bl,bu]=wilson(b.visits,b.n);
  const low=Math.max(-1,diff-Math.sqrt((pb-bl)**2+(au-pa)**2)), high=Math.min(1,diff+Math.sqrt((bu-pb)**2+(pa-al)**2));
  const pool=rate(a.visits+b.visits,N), se=Math.sqrt(pool*(1-pool)*(1/a.n+1/b.n));
  const small=Math.min(pool*a.n,(1-pool)*a.n,pool*b.n,(1-pool)*b.n)<5;
  const p=small?exactP(a.visits,a.n,b.visits,b.n):se?normalP(diff/se):1;
  return {pa,pb,diff,lift:pa>0?diff/pa:null,low,high,p,srm,method:small?"Fisher 정확검정":"두 비율 z-검정",has:true};
}
