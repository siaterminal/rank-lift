import type {Metadata} from "next";
import {discoveryCatalog} from "../../lib/discovery-catalog";
import DiscoveryScreen from "../discovery-screen";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Rank Lift | 브랜드 선택을 바꾸는 AI 근거 찾기",description:"GenRank.com 같은 측정 주의 질문별 경쟁 격차에서 마케팅 단서를 발견하고 실제 온라인 소비자 선택 실험을 생성하세요.",alternates:{canonical:"/demo"},openGraph:{title:"어떤 AI 근거가 고객 선택을 바꿀까요? | Rank Lift",description:"GenRank 실제 답변에서 브랜드의 강점을 발견하고, 무작위 온라인 선택 실험으로 확인하세요.",images:["/og-demo.png"]}};
export default async function Page(){return <DiscoveryScreen catalog={await discoveryCatalog()}/>;}
