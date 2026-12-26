import type {Evidence} from "./models";
// ASCII-safe routes avoid inconsistent URI decoding in hosted routers.
export function brandKey(slug:string){return "b-"+Array.from(new TextEncoder().encode(slug),v=>v.toString(16).padStart(2,"0")).join("");}
export function brandSlug(value:string){
 if(/^b-(?:[0-9a-f]{2})+$/i.test(value)){
  try{return new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(value.slice(2).match(/../g)!,x=>parseInt(x,16)));}catch{return value;}
 }
 try{return decodeURIComponent(value);}catch{return value;}
}
export const brandPath=(e:Evidence)=>"/e/"+brandKey(e.slug);
