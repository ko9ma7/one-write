const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
 const p=await b.newPage({permissions:['clipboard-read','clipboard-write']});
 p.setDefaultTimeout(4000);
 await p.goto(process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href);
 await p.waitForSelector('body[data-ready=true]');
 const click=name=>p.getByRole('button',{name,exact:true}).click();
 await p.locator('#oneCopy').click();
 assert.match(await p.innerText('#toast'),/없습니다/);
 await click('AI 원고');
 await p.locator('dialog textarea').fill('# 제외제목\n@style align=center size=24 line=200 color=#007766 | **서식확인**\n> 인용확인\n---\n1. 순서하나\n2. 순서둘\n|왼쪽|오른쪽|\n끝확인');
 await click('원고 넣기');
 await p.locator('#oneCopy').press('Enter');
 await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('복사 완료'));
 const data=await p.evaluate(async()=>{const [item]=await navigator.clipboard.read();return (await item.getType('text/html')).text()});
 for(const tag of ['<ol','<li','<blockquote','<hr','<table','24px','line-height: 2','text-align: center','끝확인'])assert.ok(data.includes(tag),tag+data);
 assert.ok(!data.includes('제목'));
 await click('원본 양식');
 await p.locator('dialog textarea').first().evaluate(e=>{
  const data=new DataTransfer();
  data.setData('text/html','<span data-input-buffer="INPUT_BUFFER_DATA;test"></span><div class="se-component se-text"><div class="se-module-text"><p><span class="__se-node">하나</span><span class="__se-node">둘</span></p></div></div>');
  e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,cancelable:true}))
 });
 await p.getByText('AI로 문구 일괄 교체',{exact:true}).click();
 const json=p.getByLabel('양식 문구 JSON');
 await p.waitForFunction(()=>document.querySelector('details[open] textarea')?.value.includes('하나'));
 await json.fill('["오류"]');await click('문구 교체');
 assert.equal(await p.locator('.fields input').first().inputValue(),'하나');
 await json.fill('["수정","<b>문자</b>"]');await click('문구 교체');
 assert.equal(await p.locator('.fields input').first().inputValue(),'수정');
 assert.ok(await p.evaluate(()=>portable(working.tpl).includes('&lt;b&gt;문자')));
 await p.keyboard.press('Escape');
 for(const width of [360,768,1440]){
  await p.setViewportSize({width,height:800});
  assert.ok(await p.locator('#oneCopy').evaluate(e=>e.getBoundingClientRect().right<=innerWidth&&e.getBoundingClientRect().left>=0));
 }
 console.log('PASS empty, AI, keyboard, HTML clipboard, native batch, narrow and wide');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

