'use strict';
let chosen=[],results=[],busy=false;
const kb=size=>size>=1e6?(size/1e6).toFixed(2)+' MB':(size/1000).toFixed(1)+' KB';
function resetFiles(){
 for(const item of results)URL.revokeObjectURL(item.url);
 results=[];$('files').replaceChildren();$('bundle').disabled=true
}
function setBusy(flag){
 busy=flag;
 for(const id of ['quality','edge','convert','upload','emptyFiles'])$(id).disabled=flag;
 $('bundle').disabled=flag||!results.length
}
async function run(files){
 if(busy||!files.length)return;
 if(files.length>50){toast('한 번에 50장까지 선택하세요.');return}
 chosen=[...files];resetFiles();setBusy(true);
 const limit=Number($('edge').value),quality=Number($('quality').value)/100;
 let before=0,after=0;
 for(const [i,file] of chosen.entries()){
  const row=make('div');$('files').append(row);
  $('progress').textContent=(i+1)+' / '+chosen.length+'장 변환 중';
  const source=URL.createObjectURL(file);
  try{
   if(!/^image\/(png|jpeg|gif|webp)$/.test(file.type))throw Error('지원하지 않는 형식입니다.');
   if(file.size>40e6)throw Error('40 MB 이하 파일을 선택하세요.');
   const image=new Image();image.src=source;await image.decode();
   const w=image.naturalWidth,h=image.naturalHeight;
   const k=limit?Math.min(1,limit/Math.max(w,h)):1;
   if(w*h*k*k>32e6||Math.max(w,h)*k>16384)throw Error('긴 변 최대 크기를 낮춰 주세요.');
   const c=make('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
   c.getContext('2d').drawImage(image,0,0,c.width,c.height);
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/webp',quality));
   if(!blob||blob.type!=='image/webp')throw Error('WebP 저장을 지원하는 브라우저가 필요합니다.');
   const name=String(i+1).padStart(2,'0')+'-'+file.name.replace(/\.[^.]+$/,'').replace(/[^가-힣a-zA-Z0-9_ .-]/g,'_').slice(0,85)+'.webp';
   const url=URL.createObjectURL(blob);
   results.push({url,name,blob});before+=file.size;after+=blob.size;
   const preview=make('img');preview.src=url;preview.alt='';const info=make('div');
   info.append(make('b',name),make('p',w+' × '+h+' → '+c.width+' × '+c.height+' px · '+kb(file.size)+' → '+kb(blob.size)));
   const link=make('a','저장');link.download=name;link.href=url;row.append(preview,info,link);
   c.width=c.height=0
  }catch(e){row.append(make('p',file.name+' · '+e.message))}
  finally{URL.revokeObjectURL(source)}
 }
 $('progress').textContent=results.length+' / '+chosen.length+'장 완료 · '+kb(before)+' → '+kb(after)+(before?' ('+Math.abs((1-after/before)*100).toFixed(1)+'% '+(after>before?'증가':'감소')+')':'');
 setBusy(false)
}
$('upload').onchange=e=>{run([...e.target.files]);e.target.value=''};
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('over')};
$('drop').ondragleave=()=>$('drop').classList.remove('over');
$('drop').ondrop=e=>{e.preventDefault();$('drop').classList.remove('over');run([...e.dataTransfer.files])};
$('quality').oninput=()=>$('q').textContent=$('quality').value+'%';
$('convert').onclick=()=>run(chosen);
$('emptyFiles').onclick=()=>{chosen=[];resetFiles();$('convert').disabled=$('emptyFiles').disabled=true;$('progress').textContent='목록을 비웠습니다.'};
$('bundle').onclick=async()=>{
 setBusy(true);
 try{
  const data=Object.create(null);
  if(results.reduce((a,b)=>a+b.blob.size,0)>150e6)throw Error('150 MB가 넘으면 개별 저장을 이용하세요.');
  for(const x of results)data[x.name]=new Uint8Array(await x.blob.arrayBuffer());
  download(new Blob([fflate.zipSync(data,{level:0})],{type:'application/zip'}),'계산노트-WebP.zip')
 }catch(e){toast(e.message)}
 finally{setBusy(false)}
}
