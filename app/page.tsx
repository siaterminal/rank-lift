import type {Metadata} from "next";
import {redirect} from "next/navigation";
import DiscoveryScreen from "./discovery-screen";
import {discoveryCatalog} from "../lib/discovery-catalog";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Rank Lift | AI 추천효과 실험실",description:"GenRank 데이터에서 광고에 쓸 근거를 발견하고 고객의 브랜드 선택에 미치는 효과를 실제 온라인 실험으로 측정합니다.",alternates:{canonical:"/demo"}};
export default async function Home({searchParams}:{searchParams:Promise<{start?:string}>}){const s=await searchParams;if(s?.start==="create")redirect("/manage?start=create");return <DiscoveryScreen catalog={await discoveryCatalog()}/>;}
