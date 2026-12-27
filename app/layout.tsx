import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={metadataBase:new URL("https://ai-recommendation-effect-lab.goingjapanfromkorea.chatgpt.site"),alternates:{canonical:"/"},title:"Rank Lift | AI 추천효과 실험실",description:"GenRank.com 데이터에서 브랜드의 마케팅 단서를 찾아내고 실제 온라인 선택 및 매장 쿠폰 실험으로 검증합니다.",openGraph:{title:"AI 추천효과 실험실",description:"AI 언급 정보의 실제 전환 효과를 검증하는 도구",type:"website",images:["/og.png"]},icons:{icon:"/favicon.svg"}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ko"><body>{children}</body></html>;}
