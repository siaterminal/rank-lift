import {EvidencePage,evidenceMeta} from "../../evidence-page";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){return evidenceMeta("c",(await params).slug);}
export default async function Page({params}:{params:Promise<{slug:string}>}){return <EvidencePage kind="c" slug={(await params).slug}/>;}
