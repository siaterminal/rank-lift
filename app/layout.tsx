import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={metadataBase:new URL("https://ai-recommendation-effect-lab.goingjapanfromkorea.chatgpt.site"),alternates:{canonical:"/"},title:"AI 추천효과 실험실 | 추천이 방문을 만드는지 실험하세요",description:"GenRank.com AI 답변 데이터를 이용해 추천 정보가 고객의 실제 방문과 쿠폰 사용에 미치는 영향을 무작위 A/B 실험으로 측정합니다.",openGraph:{title:"AI 추천효과 실험실",description:"AI 언급 정보의 실제 전환 효과를 검증하는 도구",type:"website",images:["/og.png"]},icons:{icon:"/favicon.svg"}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ko"><body>{children}</body></html>;}
