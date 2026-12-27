import {publicDemoCatalog} from "../../lib/public-demo";
import {discoveryCatalog} from "../../lib/discovery-catalog";
import {brandKey,brandPath} from "../../lib/evidence-path";
export const dynamic="force-dynamic";
export async function GET(){
 const origin="https://ai-recommendation-effect-lab.goingjapanfromkorea.chatgpt.site",catalog=await publicDemoCatalog();
 const paths=new Set(["/","/demo","/coupon-demo","/manage","/method"]);
 for(const e of catalog.items){
  paths.add(brandPath(e));paths.add("/q/"+encodeURIComponent(e.questionSlug));if(e.category)paths.add("/c/"+encodeURIComponent(e.category));
 }
 const discovery=await discoveryCatalog();
 for(const q of discovery.questions)paths.add("/q/"+encodeURIComponent(q.slug));
 for(const b of discovery.brands)paths.add("/e/"+brandKey(b.slug));
 if(discovery.questions.length)paths.add("/c/places-cafes");
 const xml='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...paths].map(path=>"<url><loc>"+origin+path.replace(/&/g,"&amp;")+"</loc></url>").join("")+"</urlset>";
 return new Response(xml,{headers:{"Content-Type":"application/xml; charset=utf-8","Cache-Control":"public, max-age=3600"}});
}
