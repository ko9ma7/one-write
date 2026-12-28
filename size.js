'use strict';
// Estimate the two formats submitted to ClipboardItem, excluding browser-specific headers.
const pasteBudget=4500000;
function copySize(html='',plain=''){
 const bytes=value=>new Blob([value||'']).size;
 const markup=bytes(html),text=bytes(plain);
 let photos=0;
 for(const match of (html||'').matchAll(/\bsrc\s*=\s*["'](data:image\/[^"']+)["']/gi))photos+=bytes(match[1]);
 return {total:markup+text,photos,html:markup,text}
}
function pasteKB(bytes){return (bytes/1000).toLocaleString('ko-KR',{maximumFractionDigits:1})+' KB'}
function pasteFragment(html){
 const tpl=el('template');tpl.innerHTML=html||'';return tpl
}
function pasteText(root){
 const copy=root.cloneNode(true);
 for(const n of copy.querySelectorAll('br,p,h1,h2,h3,blockquote,li,pre,tr,div'))n.after('\n');
 for(const n of copy.querySelectorAll('td,th'))n.after('\t');
 return copy.textContent
}
// Prefer intact top-level blocks. A single oversized block falls back to plain text.
function pasteParts(root,plain){
 const chunks=[];
 let current={html:'',plain:'',size:0};
 function flush(){
  if(current.size)chunks.push(current);
  current={html:'',plain:'',size:0}
 }
 function splitText(text){
  // Up to 3 bytes per UTF-16 unit, without breaking surrogate pairs.
  for(let start=0;start<text.length;){
   let end=Math.min(start+1400000,text.length);
   if(end<text.length){
    const newline=text.lastIndexOf('\n',end-1);
    if(newline>start+700000)end=newline+1;
    if(/[\uD800-\uDBFF]/.test(text[end-1]))end--
   }
   const part=text.slice(start,end);
   chunks.push({html:null,plain:part,size:copySize(null,part).total});start=end
  }
 }
 if(!root.hasChildNodes())splitText(plain);
 for(const n of root.childNodes){
  const box=el('template');box.content.append(n.cloneNode(true));
  const html=box.innerHTML,text=pasteText(box.content),size=copySize(html,text).total;
  if(current.size+size>pasteBudget)flush();
  if(size>pasteBudget){splitText(text);continue}
  current.html+=html;current.plain+=text;current.size+=size
 }
 flush();return chunks
}
function oversizedCopy(html,plain){
 const info=copySize(html,plain);
 modal('붙여넣기 용량 줄이기');
 panel.append(el('p','네이버 본문 제한 5 MB · 원라이트 권장 상한 4.5 MB'),
  el('p','복사 예상량 '+pasteKB(info.total)+' · 내장 사진 '+pasteKB(info.photos)+' · 글과 서식 '+pasteKB(info.html-info.photos)+' · 일반 텍스트 '+pasteKB(info.text)),
  el('p','브라우저가 보내는 HTML과 일반 텍스트를 합친 값입니다. 네이버의 계산 결과와 다를 수 있습니다. 원고와 원본 사진은 바뀌지 않습니다.'));
 const tpl=pasteFragment(html);
 const embedded=root=>[...root.querySelectorAll('img[src^="data:image/" i]')];
 const photos=embedded(tpl.content);
 if(photos.length){
  const status=el('p');status.role='status';
  const action=btn(panel,'사진 줄이기',async()=>{
   action.disabled=true;
   try{
    const reduced=pasteFragment(html),images=embedded(reduced.content);
    for(const [edge,quality] of [[1600,.85],[1100,.76],[800,.66],[540,.60]]){
     for(const [i,original] of photos.entries()){
      if(!dialog.open||!action.isConnected)return;
      status.textContent='사진 최적화 중 · '+(i+1)+' / '+photos.length+' · 최대 '+edge+'px';
      const image=new Image();image.src=original.getAttribute('src');await image.decode();
      const scale=Math.min(1,edge/Math.max(image.naturalWidth,image.naturalHeight));
      const canvas=el('canvas');
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const src=canvas.toDataURL('image/jpeg',quality);
      if(src.startsWith('data:image/jpeg;')&&src.length<images[i].getAttribute('src').length)images[i].setAttribute('src',src)
     }
     const output=reduced.innerHTML,size=copySize(output,plain).total;
     if(size<=pasteBudget){
      status.textContent=pasteKB(info.total)+' → '+pasteKB(size)+' · 네이버에서 사진 표시를 확인하세요.';
      action.hidden=true;
      const copy=btn(status,'줄인 사진과 본문 복사',()=>writeClipboard(output,plain,'압축본 복사 완료 · 네이버에서 Ctrl+V'));
      copy.className='green';copy.focus();return
     }
    }
    status.textContent='사진을 줄여도 상한을 넘습니다. 아래 분리 방식을 이용하세요.'
   }catch{
    status.textContent='사진 변환에 실패했습니다. 아래에서 사진 위치를 남겨 복사할 수 있습니다.'
   }finally{action.disabled=false}
  });
  action.className='green';
  panel.append(el('p','이 기기에서만 JPEG로 줄입니다. 투명한 부분은 흰색으로, 움직이는 사진은 정지 화면으로 바뀔 수 있습니다. 네이버가 내장 사진을 제외할 수 있습니다.'),status);
  photos.forEach((img,i)=>img.replaceWith('[사진 '+(i+1)+']'));
  panel.append(el('h3','내장 사진 '+photos.length+'장 별도 첨부'),el('p','사진 번호를 보고 네이버에서 원본을 따로 추가하세요. 웹 사진은 그대로 둡니다.'))
 }
 const marked=tpl.innerHTML,text=photos.length?pasteText(tpl.content):plain;
 if(photos.length&&copySize(marked,text).total<=pasteBudget){
  btn(panel,'사진 위치만 남기고 복사',()=>writeClipboard(marked,text,'위치 표시 본문 복사 완료 · 사진을 따로 추가하세요'));return
 }
 const parts=pasteParts(tpl.content,text);
 panel.append(el('p','위에서부터 차례대로 복사하고 네이버에 한 번씩 붙여넣으세요. 용량을 넘는 단일 블록은 일반 텍스트로 나눕니다.'));
 parts.forEach((part,i)=>{
  const label=(i+1)+'/'+parts.length+' 부분 복사';
  const row=el('div');panel.append(row);
  btn(row,label,()=>writeClipboard(part.html,part.plain,label+' 완료 · 네이버에서 Ctrl+V'));
  row.append(el('small',pasteKB(part.size)+(part.html?'':' · 일반 텍스트')))
 })
}
