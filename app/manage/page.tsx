import type {Metadata} from "next";
import Dashboard from "../dashboard";
export const metadata:Metadata={title:"매장 쿠폰 실험 관리 | Rank Lift",description:"실제 매장 실험, 쿠폰 발급과 사용 기록 및 통계 분석.",alternates:{canonical:"/manage"}};
export default function Page(){return <Dashboard/>;}
