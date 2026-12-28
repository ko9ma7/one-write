const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({viewport:{width:375,height:800}});
  p.setDefaultTimeout(3500);p.setDefaultNavigationTimeout(30000);
  const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
  const click=name=>p.getByRole('button',{name,exact:true}).click();
  const open=async query=>{await p.goto(url+query);await p.waitForSelector('body[data-ready=true]')};
  await open('?templates=pack');
  await click('프롬프트 한 줄의 차이');await click('내 템플릿에 담기');await click('선택한 양식 추가');
  await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('저장됨'));
  await open('?studio=assistant');
  await p.fill('#title','보존 제목');await p.fill('#body','기존 본문');
  await click('템플릿');await click('내 템플릿');await click('기본 작업실에서 양식 가져오기');await click('선택한 양식 추가');
  await click('프롬프트 한 줄의 차이');await click('부분 골라 넣기');
  await p.locator('.partChoices label').filter({hasText:'인용'}).first().click();
  await p.locator('.partChoices label').filter({has:p.getByText('표',{exact:true})}).first().click();
  await click('맨 아래 추가');
  assert.equal(await p.inputValue('#title'),'보존 제목');
  assert.ok((await p.innerText('#body')).startsWith('기존 본문'));
  assert.equal(await p.locator('#body blockquote').count(),1);
  assert.equal(await p.locator('#body table').count(),1);
  await click('템플릿');await click('부분');await click('사진 한 쌍과 인용구');
  await p.click('.fillForm summary');await p.locator('.fillForm input').first().fill('두 사진 비교');
  await click('빈칸 채워 삽입');
  assert.equal(await p.locator('#body [data-slot]').count(),2);
  assert.ok((await p.innerText('#body')).includes('두 사진 비교'));
  await p.locator('#body [data-slot]').first().click();await p.getByText('PC 사진 선택',{exact:true}).waitFor();await click('닫기');
  await click('템플릿');await click('추천');await p.check('#previewFirst');
  await p.locator('#list button').first().click();await click('부분 골라 넣기');
  assert.ok(await p.locator('.partChoices label').count()>3);
  await click('닫기');await click('점검');await p.getByText(/본문 복사 예상 용량/).waitFor();
  console.log('PASS workspace import, selection, original text/title, basic slots, fill insert, recommended preview, size');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
