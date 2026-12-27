import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {studyById} from "../../../lib/choice-db";
import Participant from "./participant";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"브랜드 선택 실험 | Rank Lift",description:"익명으로 참여하는 온라인 브랜드 선택 연구. 실제 구매 및 매장 행사와 무관합니다.",robots:{index:false,follow:true}};
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{test?:string}>}){
 const {id}=await params;const {test}=await searchParams;
 let s;try{s=await studyById(id)}catch{notFound()}
 return <Participant id={id} question={s.question.text} names={[s.target.name,s.rival.name].sort()} test={test==="1"} endsAt={s.endsAt}/>;
}
