const {chromium}=require('playwright');
const {makeCatalog}=require('./calc-engine.js');
const fs=require('node:fs'),path=require('node:path'),url=require('node:url');
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({viewport:{width:1236,height:920}});
  const dir=path.resolve('calc');
  fs.mkdirSync(path.join(dir,'thumbs'),{recursive:true});
  p.setDefaultTimeout(4000);
  p.on('pageerror',err=>console.error(err));
  for(const t of makeCatalog()){
   await p.goto(url.pathToFileURL(path.join(dir,t.id+'.html')).href);
   await p.evaluate(()=>document.fonts.ready);
   await p.locator('#result .resultTop').waitFor();
   const bytes=await p.locator('#result').screenshot({animations:'disabled'});
   const webp=await p.evaluate(async b=>{
    const img=new Image();img.src='data:image/png;base64,'+b;await img.decode();
    const c=document.createElement('canvas');c.width=480;c.height=224;
    const ctx=c.getContext('2d');
    ctx.fillStyle=getComputedStyle(document.querySelector('#result')).backgroundColor;
    ctx.fillRect(0,0,c.width,c.height);
    const scale=Math.min(c.width/img.width,c.height/img.height);
    ctx.drawImage(img,0,(c.height-img.height*scale)/2,img.width*scale,img.height*scale);
    return c.toDataURL('image/webp',.94).split(',')[1]
   },bytes.toString('base64'));
   fs.writeFileSync(path.join(dir,'thumbs',t.id+'.webp'),Buffer.from(webp,'base64'))
  }
  console.log('Captured',makeCatalog().length,'real result panels');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
