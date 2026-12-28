'use strict';
// Inspect generated studio JSON locally. Never send image URLs, bytes or prose to a service.
const fs=require('node:fs');
const [file,expected]=process.argv.slice(2);
if(!file)throw Error('node check-post.cjs 파일.writing.json [기대사진수]');
const {format,title,html}=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\ufeff/,''));
if(format!=='writing-studio/1'||typeof title!=='string'||typeof html!=='string')throw Error('작업실 원고 파일이 필요합니다');
const count=re=>(html.match(re)||[]).length;
const images=count(/<img\b/gi),web=count(/<img\b[^>]*\ssrc="https:\/\//gi);
const text=html.replace(/<[^>]+>/g,' ').replace(/[\s\u200b]+/g,' ').trim();
const fields=(title+' '+text).match(/\[[^\]\n]{1,160}\]/g)||[];
const slots=count(/<div\b[^>]*\bdata-slot="[^"]*"[^>]*>\s*<\/div>/gi);
// Saved HTML can contain a local backup that exportHtml replaces with a web URL.
// Count UTF-8 bytes before the browser normalizes markup and creates plain text.
const htmlBytes=Buffer.byteLength(html);
let embeddedImageBytes=0,linkedBackupBytes=0;
for(const [tag] of html.matchAll(/<img\b[^>]*>/gi)){
 const src=tag.match(/\ssrc=["'](data:image\/[^"']+)["']/i)?.[1];
 if(!src)continue;
 const bytes=Buffer.byteLength(src);
 embeddedImageBytes+=bytes;
 const webSrc=tag.match(/\sdata-web-src=["'](https:\/\/[^"']+)["']/i)?.[1];
 const upload=tag.match(/\sdata-upload=["'](https:\/\/[^"']+)["']/i)?.[1];
 for(const link of [upload,webSrc]){
  if(!link)continue;
  try{
   const url=new URL(link);
   if(url.username||url.password||link===upload&&!/(^|\.)pstatic\.net$/i.test(url.hostname))continue;
   linkedBackupBytes+=Math.max(0,bytes-Buffer.byteLength(link));
   break
  }catch{}
 }
}
const estimatedHtmlBytes=htmlBytes-linkedBackupBytes;
const estimatedCopyBytes=estimatedHtmlBytes+Buffer.byteLength(text);
const size={estimatedCopyBytes,htmlBytes,embeddedImageBytes,otherHtmlBytes:htmlBytes-embeddedImageBytes,estimatedHtmlBytes};
const warnings=[];
if(estimatedCopyBytes>4500000)warnings.push('네이버 5MB 제한 주의 · 작업실 점검에서 복사 용량 확인 후 사진 축소 또는 분할');
if(!title.trim()||(!text&&!images))warnings.push('제목 또는 본문 누락');
if(expected!=null&&Number(expected)!==images)warnings.push('사진 수 불일치');
if(fields.length)warnings.push('대괄호 문구 검토');
if(/<p>@style\s/.test(html))warnings.push('변환되지 않은 @style 문단 확인');
if(slots)warnings.push('교체하지 않은 예시 또는 빈 사진 칸');
if(/embed\.invalid|photo:\d+|<script\b|\sonerror\s*=/i.test(html))warnings.push('미변환 사진 또는 위험한 태그 확인');
if(count(/<pre\b/gi))warnings.push('네이버 코드 도구에서 서식 확인');
console.log(JSON.stringify({titleLength:title.trim().length,size,bodyLength:text.length,images,web,local:count(/<img\b[^>]*\ssrc="data:image\//gi),slots,fields:fields.length,tables:count(/<table\b/gi),quotes:count(/<blockquote\b/gi),links:count(/<a\s/gi),warnings},null,2));
if(warnings.length)process.exitCode=2;
