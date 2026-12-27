import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {studyById,choiceStats} from "../../../../lib/choice-db";
import {RankHeader,RankFooter,ResultsChart} from "../../../discovery-screen";
import {sourceFor} from "../../../../lib/discovery";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"온라인 브랜드 선택 결과 | Rank Lift",description:"실제 참여자의 온라인 브랜드 선택 결과입니다. 판매 실적과 구분합니다.",robots:{index:false,follow:true}};
export default async function Page({params}:{params:Promise<{id:string}>}){
 const {id}=await params;let s;try{s=await studyById(id)}catch{notFound()}
 const stats=await choiceStats(id);
 return <div className="rl-app"><RankHeader short/><main className="rl-result-page"><p className="rl-kicker">선택 실험 리포트</p><h1>{s.target.name} vs. {s.rival.name}</h1><p>{s.question.text} · {s.question.week} 측정 주 · <a href={sourceFor(s.question.slug)}>출처: GenRank.com</a></p><div className="rl-result-source"><b>실험에 사용한 고정 근거</b><p>{s.target.name}: {s.total}개 유효 AI 답변 중 {s.targetMentions}개 언급. 종료: {new Intl.DateTimeFormat("ko-KR",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Seoul"}).format(s.endsAt)} (KST)</p></div><ResultsChart payload={{study:s,stats}}/><div className="rl-share-actions"><a className="rl-primary" href={"/choice/"+id+"/results"}>최신 결과 다시 읽기</a><a className="rl-outline" href={"/choice/"+id}>참가자 링크 열기</a><a href="/demo">다른 브랜드 찾기</a></div></main><RankFooter/></div>
}
