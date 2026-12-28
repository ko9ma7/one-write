'use strict';
const fs=require('node:fs'),path=require('node:path');
const templates=require(fs.existsSync(path.join(__dirname,'editor/layouts.js'))?'./editor/layouts.js':'../../layouts.js');
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const slot=name=>'<div data-slot="'+escape(name)+'"></div>';
const row=(...names)=>'<div data-photos="'+names.length+'">'+names.map(slot).join('')+'</div>';
const collection=require(fs.existsSync(path.join(__dirname,'editor/collection.js'))?'./editor/collection.js':'../../collection.js');
const basic=require(fs.existsSync(path.join(__dirname,'editor/templates.js'))?'./editor/templates.js':'../../templates.js');
const visual=templates(row,slot);
const all=[...visual,...collection,...basic];
function get(name,part=false){
 const t=all.find(t=>t.name===name);
 if(!t||part&&!['부분','기본 부분'].includes(t.kind))throw Error('템플릿 이름과 부분 양식 여부를 확인하세요');
 return t
}
function spec(t){
 const fields=Object.fromEntries([...new Set(((t.title||'')+t.html).match(/\[[^\]\n]+\]/g)||[])].map(k=>[k.slice(1,-1),'']));
 return {format:'writing-layout/1',name:t.name,title:t.title||'',fields,slots:Array.from(t.html.matchAll(/data-slot="([^"]+)"/g),m=>m[1])}
}
function fill(data,photos){
 const sections=[data,...(data.parts||[])];
 let used=0;
 const result=sections.map((section,i)=>{
  const t=get(section.name,i>0),count=spec(t).slots.length;
  const block=render(t,section,photos.slice(used,used+count));
  used+=count;
  return block
 });
 if(photos.length>used)throw Error('사진 칸보다 파일이 많습니다');
 return {format:'writing-studio/1',title:result[0].title,html:result.map(b=>b.html).join('')}
}
function render(t,data,photos){
 const index=visual.indexOf(t);
 const replace=(source,html)=>source.replace(/\[([^\]\n]+)\]/g,(token,key)=>{
  const v=data.fields?.[key];
  if(typeof v!=='string'||!v.trim())return token;
  return html?escape(v).replace(/\r?\n/g,'<br>'):v
 });
 let i=0;
 const html=replace(t.html,true).replace(/<div data-slot="([^"]+)"><\/div>/g,(_,name)=>{
  const pos=i++,file=photos[pos];
  let image='';
  if(file&&/^https:\/\//i.test(file)){
   const url=new URL(file);
   if(url.username||url.password)throw Error('로그인 정보가 포함된 사진 주소는 사용할 수 없습니다');
   image='<img referrerpolicy="no-referrer" alt="'+name+'" src="'+escape(url.href)+'">'
  }else if(file){
   const type={'.png':'png','.jpg':'jpeg','.jpeg':'jpeg','.gif':'gif','.webp':'webp'}[path.extname(file).toLowerCase()];
   if(!type)throw Error('지원하지 않는 사진 형식입니다');
   image='<img alt="'+name+'" src="data:image/'+type+';base64,'+fs.readFileSync(file).toString('base64')+'">'
  }
  const art=index<0?'':' data-art="'+index+'-'+pos%3+'"';
  return '<div data-slot="'+name+'"'+art+'>'+image+'</div>'
 });
 return {title:replace(data.title||t.title||'',false),html}
}
if(require.main===module){
 const [name,dest,...parts]=process.argv.slice(2);
 if(!name)console.log(all.map(t=>[t.kind,t.name,spec(t).slots.length].join(' · ')).join('\n'));
 else{
  if(!dest)throw Error('템플릿 이름과 출력 JSON 경로가 필요합니다');
  const schema=spec(get(name));
  if(parts.length)schema.parts=parts.map(name=>spec(get(name,true)));
  fs.writeFileSync(dest,JSON.stringify(schema,null,2),{flag:'wx'})
 }
}
module.exports=fill;
