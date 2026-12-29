'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const {unzipSync}=require('./calc/fflate.js');
const root=path.resolve('outputs/ftp-ready');
const {makeCatalog,solveCalc}=require(path.join(root,'calc-engine.js'));
const catalog=makeCatalog(),errors=[];
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.ttf':'font/ttf','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{
 const location=decodeURI(req.url.split('?')[0]),file=path.resolve(root,location.slice(9)+(location.endsWith('/')?'index.html':''));
 if(!location.startsWith('/preview/')||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
  res.writeHead(404);res.end();return
 }
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res)
});
const solve=(id,...vs)=>solveCalc(catalog.find(t=>t.id===id),vs);
function calculations(){
 assert.equal(catalog.length,62);
 assert.equal(solve('discount',89000,20,5)[0],'67,640원');
 assert.equal(solve('split',10,3)[1]['1원 더 낼 사람'],'1명');
 assert.equal(solve('vat',150000,10)[0],'165,000원');
 assert.equal(solve('vat-reverse',165000,10)[0],'150,000원');
 assert.equal(solve('area',100,'㎡','평')[0],'30.25 평');
 assert.equal(solve('shift','22:00','06:00',30)[0],'7시간 30분');
 assert.equal(solve('days','2024-02-28','2024-03-01')[0],'D−2');
 assert.equal(solve('weekdays','2024-02-25','2024-03-03')[0],'5일');
 assert.equal(solve('work',45,10,30)[0],'17.5시간 절감');
 assert.equal(solve('statistics','10, -4, 20, 6')[1]['중앙값'],'8');
 assert.equal(solve('text','가 나',500)[1]['UTF-8'],'7 B');
 assert.equal(solve('percent',250000,15)[0],'37,500');
 assert.equal(solve('savings',300000,4,12)[3]().at(-1)[3],3678000);
 assert.equal(solve('compound',10000,10,2)[0],'12,100원');
 assert.equal(solve('loan',1200000,0,12,'원리금균등')[0],'100,000원');
 assert.equal(solve('loan',1200000,12,12,'원금균등')[1]['총 이자'],'78,000원');
 assert.equal(solve('loan',1200000,12,12,'만기일시')[1]['총 상환액'],'1,344,000원');
 for(const type of ['원금균등','원리금균등','만기일시']){
  const a=solve('loan',123456789,4.1,360,type),rows=a[3]().slice(1);
  assert.equal(rows.length,360);assert.equal(rows.at(-1)[4],0);
  assert.equal(Math.round(rows.reduce((v,r)=>v+r[2],0)),123456789);
  assert.equal(Math.round(rows.reduce((v,r)=>v+r[1],0)).toLocaleString('ko-KR')+'원',a[1]['총 상환액'])
 }
 assert.throws(()=>solve('basic',3,'÷',0));
 assert.throws(()=>solve('days','2023-02-29','2023-03-01'));
 assert.throws(()=>solve('power',-1,0.5));
 assert.throws(()=>solve('discount',10000,110,0));
 assert.throws(()=>solve('statistics','1,,4'));
 for(const t of catalog){
  const args=t.fields.map(f=>String(f.value));
  assert.ok(solveCalc(t,args)[0]);assert.throws(()=>solveCalc(t,['',...args.slice(1)]));
  const thumb=fs.readFileSync(path.join(root,'thumbs',t.id+'.webp'));webp(thumb)
 }
 console.log('PASS calculation examples, invalid values, schedules, 62 WebP captures')
}
function webp(buf){assert.equal(Buffer.from(buf).toString('ascii',0,4),'RIFF');assert.equal(Buffer.from(buf).toString('ascii',8,12),'WEBP')}
async function main(){
 calculations();
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/preview/';
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({permissions:['clipboard-read','clipboard-write']});
  p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await p.route('**/*',route=>{
   const url=route.request().url();
   if(url.startsWith(base)||/^(blob|data):/.test(url))return route.continue();
   errors.push(url);return route.abort()
  });
  async function open(file){
   await p.goto(base+file);await p.evaluate(()=>document.fonts.ready);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),file+' page overflowing');
   const missing=(await p.locator('a[href]').evaluateAll(as=>as.map(a=>a.href))).filter(href=>href.startsWith(base)&&!fs.existsSync(path.join(root,new URL(href).pathname.slice(9))));
   assert.deepEqual(missing,[])
  }
  const download=async id=>{
   const [d]=await Promise.all([p.waitForEvent('download'),p.click(id)]);
   return fs.readFileSync(await d.path())
  };
  await open('');
  await p.locator('.pad').focus();await p.keyboard.type('200+10%');await p.keyboard.press('Enter');
  assert.equal(await p.innerText('#answer'),'220');
  await p.keyboard.press('Escape');await p.keyboard.type('8/0=');assert.equal(await p.innerText('#answer'),'오류');
  await p.locator('.brand').focus();await p.keyboard.press('/');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'search');
  for(const [term,value] of [['8만원 20% 할인','64,000원'],['89,000 20% 할인','71,200원'],['84㎡','25.41 평'],['42,000원 부가세','46,200원'],['125*8','1,000'],['2만원 3명','6,666원'],['27인치','68.58 cm'],['8만원의 10%','8,000']]){
   await p.fill('#search',term);assert.ok((await p.innerText('#instant')).includes(value),term);
   assert.equal(await p.innerText('#count'),'1')
  }
  await p.fill('#search','8만원 20% 할인');await p.press('#search','Enter');
  await p.waitForURL(base+'discount.html');
  assert.equal(await p.innerText('#result strong'),'64,000원');assert.equal(await p.evaluate(()=>sessionStorage.getItem('calcnote-quick')),null);
  await open('');
  await p.click('#privacy');await p.click('#clearHistory');
  await p.fill('#search','주담대 계산기');assert.equal(await p.innerText('#count'),'1');
  await p.locator('.tile:visible .favorite').press('Enter');await p.click('.personal a[href$=saved]');
  await p.waitForFunction(()=>document.querySelector('#heading').textContent==='즐겨찾기');
  assert.equal(await p.innerText('#count'),'1');
  await p.click('#list');await p.click('.tile:visible a');await p.waitForSelector('#scheduleTable tbody');
  assert.equal(await p.locator('#scheduleTable tbody tr').count(),240);
  await p.selectOption('#fields select','원금균등');const csv=(await download('#csv')).toString('utf8');
  assert.ok(csv.includes('납입액,상환 원금'));assert.equal(csv.split('\r\n').length,241);
  await p.click('.personal a[href$=recent]');await p.waitForSelector('.tile:visible');
  assert.equal(await p.innerText('#count'),'1');
  await p.click('#privacy');await p.click('#clearHistory');assert.equal(await p.innerText('#count'),'0');
  await p.click('#cards');await p.click('[data-group="1"]');assert.ok(await p.locator('.tile:visible').count()>1);
  await p.click('[data-group="all"]');assert.equal(await p.innerText('#count'),'62');
  console.log('PASS keyboard, search, saved/recent, reset, filters, CSV');
  for(const width of [320,390,768,1280]){
   await p.setViewportSize({width,height:895});
   await open('index.html');
   const tile=await p.locator('.tile').first().boundingBox();
   assert.ok(tile.width>=(width<700?width*.8:190),'card width at '+width);
   if(width===390){await p.click('#togglePad');await p.click('[data-key="3"]');assert.equal(await p.innerText('#answer'),'3')}
   for(const file of ['loan','discount','area','clipboard','webp','help'])await open(file+'.html');
   if(width===320||width===1280)for(const t of catalog){
    await open(t.id+'.html');
    const expected=solveCalc(t,t.fields.map(f=>f.value))[0];
    assert.equal(await p.innerText('#result strong'),expected,t.id);
    assert.ok(await p.isEnabled('#snap'));
    assert.ok(await p.locator('#fields label').count()===t.fields.length);
    assert.ok(await p.evaluate(()=>[...document.querySelectorAll('#result,#breakdown,.entry')].every(n=>n.scrollWidth<=n.clientWidth+1)),t.id+' clipped')
   }
  }
  console.log('PASS 62 desktop and narrow calculator pages, tablet, mobile, help, internal links');
  await open('discount.html');await p.click('#compare');
  await p.fill('#fields input:first-of-type >> nth=0','100000');assert.equal(await p.innerText('#result strong'),'76,000원');
  assert.ok((await p.innerText('#compareTable')).includes('67,640원'));assert.ok((await p.innerText('#compareTable')).includes('76,000원'));
  await p.click('#copy');assert.match(await p.evaluate(()=>navigator.clipboard.readText()),/76,000원/);
  await p.click('#share');assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),base+'discount.html');
  const shot=await download('#snap');webp(shot);assert.ok(shot.length>5000);
  fs.writeFileSync('outputs/receipt-test.webp',shot);
  await p.click('#clear');assert.ok(await p.isDisabled('#send'));await p.click('#example');
  await p.click('#send');await p.waitForSelector('body[data-ready=true]');
  await p.getByRole('button',{name:'맨 아래 추가',exact:true}).click();
  assert.match(await p.innerText('#body table'),/67,640원/);
  await p.setInputFiles('#photo','transfer-test.png');await p.waitForSelector('#body img[src^="data:image/webp"]');
  await p.locator('#status').filter({hasText:'이 기기에 저장됨'}).waitFor();
  await p.reload();await p.waitForSelector('#body img[src^="data:image/webp"]');
  await p.getByRole('button',{name:'계산기',exact:true}).click();
  await p.selectOption('.calculator select[aria-label="계산 종류"]','discount');
  assert.match(await p.innerText('.calcResult'),/67,640원/);await p.keyboard.press('Escape');
  await p.getByRole('button',{name:'템플릿',exact:true}).click();
  await p.waitForSelector('.screenThumb img[src^="data:image/webp"]');
  assert.equal(await p.locator('.screenThumb img').first().evaluate(i=>i.naturalWidth),224);
  await p.click('.portal');assert.equal(p.url(),base+'index.html');
  console.log('PASS compare, copy, private URL, receipt download, transfer, editor calculator, autosave and thumbnail');
  await open('webp.html');await p.setInputFiles('#upload',['transfer-test.png','transfer-test.png']);
  await p.waitForSelector('#bundle:enabled');const files=unzipSync(await download('#bundle'));
  assert.equal(Object.keys(files).length,2);for(const item of Object.values(files))webp(item);
  await p.click('#emptyFiles');assert.equal(await p.locator('#files img').count(),0);
  await p.setInputFiles('#upload',{name:'bad.png',mimeType:'image/png',buffer:Buffer.from('broken')});
  await p.waitForSelector('#convert:enabled');assert.ok(await p.isDisabled('#bundle'));
  assert.deepEqual(errors,[]);
  console.log('PASS WebP batch ZIP, invalid file, no external requests or JS errors')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
