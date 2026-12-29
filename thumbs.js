'use strict';
// Capture only the document preview, never the user's desktop or adjacent drafts.
const previewCache=new WeakMap(),previewOwners=new WeakMap();
let previewQueue=Promise.resolve();
const thumbObserver=new IntersectionObserver(entries=>{
 for(const entry of entries){
  const node=entry.target;
  if(!entry.isIntersecting)continue;
  thumbObserver.unobserve(node);
  previewQueue=previewQueue.then(async()=>{
   if(!node.isConnected||!node.getClientRects().length){if(node.isConnected)thumbObserver.observe(node);return}
   const doc=previewOwners.get(node),old=previewCache.get(doc);
   let src=old?.html===doc.html&&old?.title===doc.title?old.src:null;
   if(!src){
    const preview=el('div');preview.className='paper capturePaper';preview.inert=true;preview.setAttribute('aria-hidden','true');
    const content=el('template');content.innerHTML=clean(doc.html);
    for(const img of content.content.querySelectorAll('img')){
     if(!img.getAttribute('src')?.startsWith('data:'))img.replaceWith(el('span',img.alt||'웹 사진'))
    }
    if(doc.title)preview.append(el('h2',doc.title),el('br'));
    preview.append(content.content);decorate(preview);
    document.body.append(preview);
    try{
     await document.fonts.ready;
     const c=await html2canvas(preview,{logging:false,backgroundColor:'#ffffff',scale:.4,width:560,height:600,imageTimeout:1500,ignoreElements:n=>n.parentNode===document.body&&n!==preview});
     src=webpData(c,.88);previewCache.set(doc,{html:doc.html,title:doc.title,src})
    }finally{preview.remove()}
   }
   const image=el('img');image.alt='';image.src=src;node.replaceChildren(image)
  }).catch(()=>{node.textContent='미리보기'})
 }
});
function templateThumb(doc){
 const node=el('i');node.className='screenThumb';node.setAttribute('aria-hidden','true');
 previewOwners.set(node,doc);thumbObserver.observe(node);return node
}
