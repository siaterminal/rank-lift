export function GET(){
 return new Response("User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /experiment/\nSitemap: https://ai-recommendation-effect-lab.goingjapanfromkorea.chatgpt.site/sitemap.xml\n",{headers:{"Content-Type":"text/plain; charset=utf-8"}});
}
