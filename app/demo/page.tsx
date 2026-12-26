import type {Metadata} from "next";
import {publicDemoCatalog} from "../../lib/public-demo";
import DemoExperience from "./experience";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"1분 실험 체험 | AI 추천효과 실험실",description:"실제 GenRank API 데이터로 고객 안내 A/B 화면을 만들고 가상 쿠폰의 발급, 사용, 통계 결과를 체험합니다. 로그인 없이 가능합니다.",alternates:{canonical:"/demo"},openGraph:{title:"AI 추천이 고객의 선택을 바꿀까?",description:"실제 GenRank 데이터로 쿠폰 A/B 실험을 직접 체험하세요.",images:["/og-demo.png"]}};
export default async function Page(){
 const catalog=await publicDemoCatalog();
 return <DemoExperience catalog={catalog}/>;
}
