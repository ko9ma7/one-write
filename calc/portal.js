'use strict';
const $=id=>document.getElementById(id);
const make=(tag,text)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;return node};
const catalog=makeCatalog(),page=document.body.dataset.page;
const categories=[...new Set(catalog.map(t=>t.category))];
function read(key){
 try{const data=JSON.parse(localStorage.getItem('calcnote:'+key));return Array.isArray(data)?data.filter(id=>catalog.some(t=>t.id===id)):[]}
 catch{return []}
}
function write(key,value){
 try{localStorage.setItem('calcnote:'+key,JSON.stringify(value));return true}
 catch{toast('이 브라우저의 저장 권한을 확인하세요.');return false}
}
let toastId;
function toast(msg){clearTimeout(toastId);$('toast').hidden=false;$('toast').textContent=msg;toastId=setTimeout(()=>$('toast').hidden=true,3200)}
async function copyText(text,success){
 try{await navigator.clipboard.writeText(text);toast(success)}
 catch{
  const tmp=make('textarea');tmp.value=text;tmp.style.position='fixed';tmp.style.left='-9999px';document.body.append(tmp);tmp.select();
  let ok=false;try{ok=document.execCommand('copy')}catch{}tmp.remove();
  if(ok)toast(success);else prompt('아래 내용을 선택해 복사하세요.',text)
 }
}
function download(blob,name){
 const a=make('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('privacy').onclick=()=>$('prefs').showModal();
$('closePrefs').onclick=()=>$('prefs').close();
$('clearHistory').onclick=()=>{if(write('recent',[])){toast('최근 사용 목록을 지웠습니다.');$('prefs').close();if(page==='index')browse()}};
function syncStars(){
 const saved=read('saved');
 for(const b of document.querySelectorAll('.favorite')){
  const id=b.closest('article')?.dataset.id||page;
  const chosen=saved.includes(id);
  b.setAttribute('aria-pressed',String(chosen));b.title=chosen?'즐겨찾기에서 빼기':'즐겨찾기에 추가';
  b.onclick=()=>{
   const items=read('saved').filter(x=>x!==id);
   if(!chosen)items.unshift(id);
   if(write('saved',items)){
    syncStars();toast(chosen?'즐겨찾기에서 뺐습니다.':'즐겨찾기에 추가했습니다.');
    if(page==='index'&&location.hash==='#saved')browse()
   }
  }
 }
}
// Match only explicit quantities and operations. Never evaluate user text as code.
function quickQuery(raw){
 const q=raw.normalize('NFKC').toLowerCase().replace(/(\d)\s+(?=\d+(?:\.\d+)?\s*%)/,'$1의').replace(/\s+/g,'');
 if(!/\d/.test(q)||q.length>120)return;
 const clean=q.replace(/(?:^|[^\d,.])\d{1,3}(?:,\d{3})+(?![\d,])/g,n=>n.replaceAll(',',''));
 if(clean.includes(','))return;
 const money=(n,unit)=>Number(n)*({'억':1e8,'만':1e4,'천':1000}[unit]||1);
 let m=clean.match(/^(\d+(?:\.\d+)?)(억|만|천)?원?(?:의)?(\d+(?:\.\d+)?)%(할인|세일)?$/);
 if(m&&/원|만|천|억|의/.test(clean))return [m[4]?'discount':'percent',[money(m[1],m[2]),+m[3],...(m[4]?[0]:[])]];
 m=clean.match(/^(\d+(?:\.\d+)?)(억|만|천)?원?(부가세|부가가치세|vat)(포함|역산)?$/);
 if(m)return [m[4]?'vat-reverse':'vat',[money(m[1],m[2]),10]];
 m=clean.match(/^(\d+(?:\.\d+)?)(억|만|천)?원(\d+)명(?:더치페이|정산)?$/);
 if(m)return ['split',[money(m[1],m[2]),+m[3]]];
 m=clean.match(/^(\d+(?:\.\d+)?)(평|m2|제곱미터|제곱미터를)(?:은|는|을|로|몇)?(평|m2|제곱미터)?$/);
 if(m)return ['area',[+m[1],m[2]==='평'?'평':'㎡',m[3]?(m[3]==='평'?'평':'㎡'):m[2]==='평'?'㎡':'평']];
 m=clean.match(/^(\d+(?:\.\d+)?)(km|cm|mm|m|인치|피트|마일)(?:를|는|은|을)?(km|cm|mm|m|인치|피트|마일)?(?:로)?$/);
 if(m)return ['length',[+m[1],m[2],m[3]||({km:'m',cm:'인치',mm:'cm',m:'cm',인치:'cm',피트:'m',마일:'km'})[m[2]]]];
 m=clean.match(/^(-?\d+(?:\.\d+)?)([+×÷*/−-])(-?\d+(?:\.\d+)?)=?$/);
 if(m)return ['basic',[+m[1],({'*':'×','/':'÷','-':'−'})[m[2]]||m[2],+m[3]]]
}
function instantResult(search){
 const box=$('instant'),match=quickQuery(search);
 box.hidden=true;box.onclick=null;
 if(!match)return;
 const [id,values]=match,tool=catalog.find(t=>t.id===id);
 try{
  const [value,details]=solveCalc(tool,values);
  const note=({split:'기본 1인분',discount:'할인 후',percent:'비율 계산',vat:'세율 10% 합계','vat-reverse':'세율 10% 공급가액',area:'면적',length:'길이',basic:'계산 결과'})[id];
  box.querySelector('span').textContent=note+'　'+value+(id==='split'&&details['1원 더 낼 사람']!=='0명'?' ('+details['1원 더 낼 사람']+'은 1원 추가)':'');
  box.href=id+'.html';box.hidden=false;
  box.onclick=e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   try{sessionStorage.setItem('calcnote-quick',JSON.stringify({id,values}))}
   catch{e.preventDefault();toast('브라우저 저장 권한을 확인하세요.')}
  };
 }catch{}
 return id
}
function browse(){
 const state=location.hash.slice(1),saved=state==='saved',recent=state==='recent';
 const group=state.startsWith('group-')?categories[Number(state.slice(6))]:null;
 const order=recent||saved?read(state):[],search=$('search').value.trim().toLowerCase();
 const quick=instantResult(search);
 let total=0;
 for(const tile of $('catalog').children){
  const t=catalog.find(t=>t.id===tile.dataset.id);
  const terms=(t.name+' '+t.about+' '+t.keywords+' '+t.category+' '+t.id+' '+t.fields.map(f=>f.label).join(' ')).toLowerCase().replace(/[\s·-]/g,'');
  const matches=quick?quick===t.id:search.replace(/계산기/g,'').split(/[\s·-]+/).every(word=>terms.includes(word));
  tile.hidden=!matches||!!group&&t.category!==group||(recent||saved)&&!order.includes(t.id);
  tile.style.order=(saved||recent)?order.indexOf(t.id):0;
  if(!tile.hidden)total++
 }
 for(const button of document.querySelectorAll('[data-group]'))button.setAttribute('aria-pressed',String(group?button.dataset.group===String(categories.indexOf(group)):button.dataset.group==='all'&&!recent&&!saved));
 $('heading').textContent=(saved?'즐겨찾기':recent?'최근 사용':group||'전체 계산기')+(search?' 검색 결과':'');
 $('count').textContent=total;
 $('empty').hidden=total!==0;
 $('empty').firstChild.textContent=search?'일치하는 계산기가 없습니다. 다른 검색어로 찾아보세요.':saved?'계산기의 별을 누르면 여기에 모아 볼 수 있어요.':'계산기를 열면 최근 사용한 순서대로 여기에 표시됩니다.';
 document.querySelectorAll('.personal a').forEach(a=>a.classList.toggle('current',a.hash===location.hash))
}
function home(){
 const field=$('search');
 const normalize=()=>{if(location.hash)history.replaceState(null,'',location.pathname+location.search)};
 const view=()=>{browse();$('browse').scrollIntoView({block:'start'})};
 for(const b of document.querySelectorAll('[data-group]'))b.onclick=()=>{
  const hash=b.dataset.group==='all'?'':'#group-'+b.dataset.group;
  field.value='';history.pushState(null,'',location.pathname+location.search+hash);view()
 };
 $('resetSearch').onclick=()=>{normalize();field.value='';browse();field.focus()};
 field.oninput=()=>{normalize();browse()};
 field.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing){
   if(!$('instant').hidden){$('instant').click();return}
   const links=document.querySelectorAll('.tile:not([hidden]) a');
   if(links.length===1)links[0].click();else view()
  }
 };
 const changeView=list=>{
  $('catalog').classList.toggle('compact',list);
  $('list').setAttribute('aria-pressed',String(list));$('cards').setAttribute('aria-pressed',String(!list));
  try{localStorage.setItem('calcnote:view',list?'list':'cards')}catch{}
 };
 $('cards').onclick=()=>changeView(false);$('list').onclick=()=>changeView(true);
 try{changeView(localStorage.getItem('calcnote:view')==='list')}catch{}
 addEventListener('hashchange',()=>{field.value='';view()});
 document.querySelectorAll('.personal a').forEach(a=>a.onclick=()=>{if(location.hash===a.hash)view()});
 addEventListener('keydown',e=>{if(e.key==='/'&&e.target!==field&&!e.target.closest('.pad')&&!$('prefs').open){e.preventDefault();field.focus()}});
 if(location.hash)view();else browse();
 pad()
}
function pad(){
 let value='0',left=null,operator='',replace=false;
 const pad=document.querySelector('.pad');
 $('togglePad').onclick=()=>{
  const open=pad.classList.toggle('opened');
  $('togglePad').setAttribute('aria-expanded',String(open));$('togglePad').textContent=open?'빠른 계산기 닫기':'빠른 계산기 열기';if(open)pad.focus()
 };
 const reset=()=>{value='0';left=null;operator='';replace=false;$('expression').textContent='빠른 계산'};
 function press(k){
  if(k==='C'||value==='오류')reset();
  if(k==='C'){}
  else if(k==='⌫'){value=replace?'0':value.slice(0,-1);if(!value||value==='-')value='0';replace=false}
  else if(k==='±'){value=String(-Number(value));replace=false}
  else if(k==='%'){value=String(Number(value)*(left!==null&&['+','−'].includes(operator)?left:1)/100);replace=true}
  else if(['+','−','×','÷','='].includes(k)){
   if(left!==null&&operator&&(!replace||k==='='||value!==String(left))){
    const b=Number(value),v=operator==='+'?left+b:operator==='−'?left-b:operator==='×'?left*b:left/b;
    $('expression').textContent=left+' '+operator+' '+b+' =';
    value=Number.isFinite(v)?String(Number(v.toPrecision(13))):'오류'
   }
   replace=true;
   if(k==='='||value==='오류'){left=null;operator=''}
   else{left=Number(value);operator=k;$('expression').textContent=value+' '+k}
  }else if(/^[0-9.]$/.test(k)){
   if(replace){value='0';replace=false;if(!operator)$('expression').textContent='빠른 계산'}
   if(k==='.'&&value.includes('.'))return;
   if(value.length<15)value=value==='0'&&k!=='.'?k:value+k
  }
  $('answer').textContent=value.replace(/\B(?=(\d{3})+(?!\d))/g,(m,i)=>value.includes('.')&&i>value.indexOf('.')?'':',')
 }
 for(const b of pad.querySelectorAll('button'))b.onclick=()=>press(b.dataset.key);
 pad.onkeydown=e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.key==='Enter'&&e.target.matches('button'))return;
  const key=({'*':'×','/':'÷','-':'−',Backspace:'⌫',Escape:'C',Enter:'='})[e.key]||e.key;
  if(/^[0-9.%+×÷−=⌫C]$/.test(key)){e.preventDefault();press(key)}
 }
}
function detail(tool){
 write('recent',[page,...read('recent').filter(key=>key!==page)].slice(0,18));
 const inputs=tool.fields.map(f=>{
  const label=make('label',f.label),input=calcField(f,f.value);
  if(f.type==='textarea')input.maxLength=100000;
  label.append(input);$('fields').append(label);return input
 });
 if(tool.fields[1]?.options&&tool.fields[2]?.options){
  const swap=make('button','단위 맞바꾸기');swap.className='swap';
  swap.onclick=()=>{const [,a,b]=inputs;[a.value,b.value]=[b.value,a.value];update()};$('fields').append(swap)
 }
 const buttons=['copy','snap','compare','send'].map($);
 let reference,report;
 const primary={discount:'결제액',split:'기본 부담액',loan:'첫 달 납입액',vat:'세금 포함 합계','vat-reverse':'공급가액',savings:'세전 만기액',deposit:'세전 이자',compound:'세전 만기액',statistics:'평균',trip:'인당 예산',work:'월간 변화',text:'공백 제외',percent:'비율에 해당하는 값',goal:'달성률',coupon:'최저 결제액',clipboard:'예상 크기'};
 const label=primary[page]||'계산 결과';
 const meters={discount:'결제액 비중',loan:'총 상환액 중 원금',compound:'만기액 중 이자',clipboard:'4.5 MB 기준',margin:'판매 마진율'};
 function describe(f,v){
  if(f.type==='textarea')return fmtLength(v);
  if(f.type!=='number')return v;
  return Number(v).toLocaleString('ko-KR',{maximumSignificantDigits:15})+(f.label.match(/\(([^()]+)\)$/)?.[1]||'')
 }
 function schedule(getRows){
  const box=document.querySelector('.schedule');box.hidden=!getRows;
  if(!getRows)return;
  const data=getRows(),table=make('table');
  const [head,...lines]=data;
  const top=table.createTHead().insertRow();
  for(const col of head)top.append(make('th',col));
  const body=table.createTBody();
  for(const line of lines){
   const tr=body.insertRow();
   for(const n of line)tr.append(make('td',Math.round(n).toLocaleString('ko-KR')))
  }
  $('scheduleTable').replaceChildren(table);
  $('csv').onclick=()=>{
   const csv=[head.join(','),...lines.map(line=>line.map(Math.round).join(','))].join('\r\n');
   download(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}),tool.name+'-내역.csv')
  }
 }
 const short=v=>v.length>70?v.slice(0,70)+'…':v;
 const setDisabled=flag=>buttons.forEach(b=>b.disabled=flag);
 function compare(){
  $('compareTable').replaceChildren();
  if(!reference||!report){document.querySelector('.comparison').hidden=true;return}
  document.querySelector('.comparison').hidden=false;
  const table=make('table');
  const prev=new Map(reference),next=new Map(report);
  const allNames=new Set([...prev.keys(),...next.keys()]);
  for(const row of [['항목','저장한 기준','현재 값'],...Array.from(allNames,k=>[k,prev.get(k)||'—',next.get(k)||'—'])]){
   const tr=table.insertRow();if(tr.rowIndex>0&&row[1]!==row[2])tr.className='difference';
   for(const v of row)tr.append(make(tr.rowIndex===0?'th':'td',v))
  }
  $('compareTable').append(table)
 }
 function update(example=false){
  const values=inputs.map(i=>i.value);
  $('result').replaceChildren();$('breakdown').replaceChildren();
  setDisabled(true);report=null;schedule(null);$('jump').hidden=true;
  try{
   const [value,rows,share,getRows]=solveCalc(tool,values);
   const keys=Object.entries(rows);
   const summary=make('div');summary.className='resultTop';
   summary.append(make('span',tool.name+' · '+(example===true?'예시 ':'')+label),make('strong',value));
   $('result').append(summary);
   const note=make('div');note.className='resultSub';
   if(share!=null){
    const progress=make('div'),bar=make('div');bar.style.width=share*100+'%';progress.append(bar);progress.className='meter';note.append(progress)
   }
   const facts=tool.fields.map((f,i)=>describe(f,values[i]));
   const context=tool.fields[1]?.options&&tool.fields[2]?.options?facts[0]+' '+facts[1]+' → '+facts[2]:facts.map((v,i)=>tool.fields[i].label.split(' (')[0]+' '+v).join('  ·  ');
   if(share!=null&&meters[page])note.append(make('small',meters[page]+' '+(share*100).toLocaleString('ko-KR',{maximumFractionDigits:2})+'%'));
   const hint=make('span',context);note.append(hint);$('result').append(note);
   for(const [k,v] of keys){
    const line=make('div');line.append(make('span',k),make('b',v));$('breakdown').append(line)
   }
   report=[['계산기',tool.name],...tool.fields.map((f,i)=>[f.label.split(' (')[0],short(facts[i])]),[label,value],...keys];
   $('notice').textContent=example===true?'예시 값입니다. 입력을 바꾸면 바로 계산됩니다.':'결과는 입력한 조건을 기준으로 계산합니다.';
   $('jump').hidden=false;$('jump').textContent=label+'  '+value+' ↓';
   schedule(getRows);
   setDisabled(false)
  }catch(e){
   $('result').append(make('strong','값을 확인해 주세요'),make('span',e.message));$('notice').textContent='입력값을 수정하면 계산 결과가 표시됩니다.'
  }
  compare()
 }
 function fmtLength(s){return '입력 '+Array.from(s).length+'자'}
 $('fields').oninput=()=>update();$('fields').onchange=()=>update();
 $('clear').onclick=()=>{inputs.forEach(i=>{if(!i.options)i.value=''});update();inputs[0].focus()};
 $('example').onclick=()=>{inputs.forEach((input,i)=>input.value=tool.fields[i].value);update(true)};
 $('compare').onclick=()=>{reference=report;compare();toast('기준을 저장했습니다. 입력값을 바꿔 차이를 확인하세요.')};
 $('removeCompare').onclick=()=>{reference=null;compare()};
 $('copy').onclick=()=>copyText(report.map(([k,v])=>k+'  '+v).join('\n'),'계산 결과를 복사했습니다.');
 $('share').onclick=()=>copyText(location.href.split('#')[0].split('?')[0],'입력값을 제외한 계산기 주소를 복사했습니다.');
 $('send').onclick=()=>{
  try{sessionStorage.setItem('calcnote-transfer',JSON.stringify(report));location.href=document.querySelector('.writeLink').href.split('#')[0]+'#calculation'}
  catch{toast('저장 권한이 없어 결과 복사를 이용해 주세요.')}
 };
 $('snap').onclick=async()=>{
  $('snap').disabled=true;
  try{
   const capture=await html2canvas($('receipt'),{logging:false,scale:2,backgroundColor:'#fff'});
   const blob=await new Promise(resolve=>capture.toBlob(resolve,'image/webp',.95));
   download(blob,tool.name+(blob.type==='image/webp'?'.webp':'.png'))
  }catch{toast('이미지 저장이 어렵습니다. 결과 복사를 이용해 주세요.')}
  finally{$('snap').disabled=!report}
 };
 update(true);
 $('sample').textContent='예시  '+report.slice(1,1+inputs.length).map(row=>row.join(' ')).join(' · ')+'  →  '+report[1+inputs.length][1]
 try{
  const q=JSON.parse(sessionStorage.getItem('calcnote-quick'));
  sessionStorage.removeItem('calcnote-quick');
  if(q?.id===page&&Array.isArray(q.values)){
   solveCalc(tool,q.values);
   inputs.forEach((input,i)=>input.value=q.values[i]);update()
  }
 }catch{}
}
syncStars();
addEventListener('pageshow',()=>{syncStars();if(page==='index')browse()});
if(page==='index')home();
else if(page!=='webp')detail(catalog.find(t=>t.id===page));
