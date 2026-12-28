const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const collection=require('./collection.js');
const fill=require('./blog-writing-studio/scripts/fill-layout.cjs');
const fs=require('node:fs');
(async()=>{
 assert.equal(collection.length,16);
 for(const t of collection){
  const data=fill({name:t.name,fields:{}},[]);
  assert.equal(data.html,t.html);
  assert.ok(!data.html.includes('data-art='));
 }
 const b=await chromium.launch();
 try{
  const p=await b.newPage({viewport:{width:360,height:780}});
  p.setDefaultTimeout(3500);p.setDefaultNavigationTimeout(30000);
  const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
  const click=name=>p.getByRole('button',{name,exact:true}).click();
  const ready=()=>p.waitForSelector('body[data-ready=true]');
  await p.goto(url+'?templates=pack');await ready();
  const list=p.locator('#list button');
  assert.equal(await list.count(),16);
  await p.fill('#search','자동화');assert.equal(await list.count(),3);
  await p.fill('#search','');await p.click('#packAdd');
  await click('선택한 양식 추가');
  await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('저장됨'));
  await p.reload();await ready();await click('내 템플릿');
  assert.equal(await list.count(),16);
  await click(collection[0].name);await p.click('.fillForm summary');
  await p.locator('.fillForm input').first().fill('테스트 <i>안전</i>');
  await click('입력한 내용으로 새 글 열기');
  assert.ok((await p.inputValue('#title')).includes('<i>안전</i>'));
  assert.ok((await p.innerText('#body')).includes('<i>안전</i>'));
  assert.equal(await p.locator('#body i').count(),0);
  await click('내 도구');
  const download=p.waitForEvent('download');await click('내 템플릿 묶음 받기');
  const file=await (await download).path();
  const pack=JSON.parse(fs.readFileSync(file,'utf8'));
  assert.equal(pack.templates.length,16);
  await p.setInputFiles('#personalFile',file);
  await p.getByText(/중복 16개 제외/).waitFor();
  await click('닫기');
  const results=await p.evaluate(()=>{
   const markup='<span data-input-buffer="INPUT_BUFFER_DATA;test"></span>'+Array.from({length:8},(_,i)=>'<div class="se-component se-horizontalLine se-l-'+(i?'line'+i:'default')+'"></div>').join('');
   const box=document.createElement('div');box.innerHTML=portable(parseSource(markup),true);
   return [...box.querySelectorAll('hr')].map(n=>n.dataset.variant)
  });
  assert.deepEqual(results,['short','solid','bar','notch','diamond','dots','slash','vertical']);
  console.log('PASS 16 layouts, search, batch import, reopen, fill, escape, download, duplicate exclusion, 8 divider imports')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
