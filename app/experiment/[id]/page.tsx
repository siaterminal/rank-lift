import type { Metadata } from "next";
import Participant from "./participant";
export const metadata:Metadata={title:"쿠폰 참여 | AI 추천효과 실험실",description:"무작위 배정된 한 가지 안내 화면을 보고 쿠폰을 발급받습니다.",robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <Participant id={id}/>;}
