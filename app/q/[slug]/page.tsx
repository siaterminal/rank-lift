import {EvidencePage,evidenceMeta} from "../../evidence-page";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){return evidenceMeta("q",(await params).slug);}
export default async function Page({params}:{params:Promise<{slug:string}>}){return <EvidencePage kind="q" slug={(await params).slug}/>;}
