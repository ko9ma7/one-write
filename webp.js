'use strict';
function webpData(canvas,quality=.9){
 const data=canvas.toDataURL('image/webp',quality);
 if(data==='data:,')throw Error('이미지 변환 실패');
 return data
}
function stillData(image,limit=2560){
 const scale=Math.min(1,limit/Math.max(image.naturalWidth,image.naturalHeight));
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
 canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
 return webpData(canvas)
}
async function localPhoto(file){
 const image=new Image(),url=URL.createObjectURL(file);
 try{
  image.src=url;await image.decode();
  // Keep animated GIF and WebP sources intact.
  if(file.type==='image/gif'||file.type==='image/webp'){
   return await new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)
   })
  }
  return stillData(image)
 }finally{URL.revokeObjectURL(url)}
}
