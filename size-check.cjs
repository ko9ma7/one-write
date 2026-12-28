const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({permissions:['clipboard-read','clipboard-write']});
  p.setDefaultTimeout(9000);
  await p.goto(process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href,{timeout:30000});
  await p.waitForSelector('body[data-ready=true]');
  const click=name=>p.getByRole('button',{name,exact:true}).click();
  const html=()=>p.evaluate(async()=> (await (await navigator.clipboard.read())[0].getType('text/html')).text());
  const info=await p.evaluate(()=>{
   const c=document.createElement('canvas');c.width=1500;c.height=1000;
   const ctx=c.getContext('2d'),pixels=ctx.createImageData(c.width,c.height);
   for(let i=0;i<pixels.data.length;i+=65536)crypto.getRandomValues(pixels.data.subarray(i,i+65536));
   ctx.putImageData(pixels,0,0);
   const src=c.toDataURL('image/png');
   body.innerHTML='<p><b>시작</b></p><img src="'+src+'"><p>끝</p>';
   const html=exportHtml(body,true),plain=body.innerText,info=copySize(html,plain);
   return {src:src.length,info,expected:new TextEncoder().encode(html+plain).length}
  });
  assert.equal(info.info.photos,info.src);assert.equal(info.info.total,info.expected);
  assert.ok(info.info.total>5000000);
  await click('본문 한 번에 복사');await click('사진 줄이기');await click('줄인 사진과 본문 복사');
  await p.getByText(/압축본 복사 완료/).waitFor();const out=await html();
  assert.ok(Buffer.byteLength(out)<4500000&&out.includes('data:image/jpeg')&&out.includes('시작')&&out.includes('끝'));
  assert.equal(await p.locator('#body img').evaluate(n=>n.src.length),info.src);
  await click('사진 위치만 남기고 복사');
  await p.getByText(/위치 표시 본문 복사 완료/).waitFor();const marked=await html();assert.ok(marked.includes('[사진 1]')&&marked.includes('<b>시작</b>')&&!marked.includes('base64'));
  const checks=await p.evaluate(()=>{
   const huge='한'.repeat(1399999)+'😀'+'한'.repeat(120000);
   const parts=pasteParts(pasteFragment('<p>'+huge+'</p>').content,huge);
   const many=pasteParts(pasteFragment(('<p>'+'가'.repeat(300000)+'</p>').repeat(4)).content,'');
   return [parts.every(n=>n.size<=4500000&&!/^[\uDC00-\uDFFF]/.test(n.plain)),parts.map(n=>n.plain).join('').trim()===huge,many.length,many.every(n=>n.size<=4500000&&n.html.endsWith('</p>'))]
  });
  assert.deepEqual(checks,[true,true,2,true]);
  console.log('PASS clipboard bytes, local compression, untouched original, markers, long-text split',info.info.total,'->',Buffer.byteLength(out));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
