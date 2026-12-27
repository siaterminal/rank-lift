import type {Metadata} from "next";
import {publicDemoCatalog} from "../../lib/public-demo";
import DemoExperience from "../demo/experience";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"쿠폰 A/B 기능 체험 | Rank Lift",description:"실제 GenRank 데이터와 브라우저 내 가상 쿠폰으로 매장 실험 흐름을 연습하는 페이지.",alternates:{canonical:"/coupon-demo"}};
export default async function Page(){return <DemoExperience catalog={await publicDemoCatalog()}/>;}
