'use strict';
function calculator(){
 modal('계산기');
 const items=makeCatalog(),wrap=el('div'),picker=el('select'),tabs=el('div'),form=el('div'),output=el('output'),actions=el('div');
 wrap.className='calculator';picker.setAttribute('aria-label','계산 종류');
 for(const category of new Set(items.map(t=>t.category))){
  const group=el('optgroup');group.label=category;
  for(const t of items.filter(t=>t.category===category))group.append(new Option(t.name,t.id));
  picker.append(group)
 }
 const heading=el('label','전체 '+items.length+'종');heading.append(picker);
 tabs.className='calcTabs';form.className='calcFields';output.className='calcResult';
 output.setAttribute('aria-live','polite');
 const formula=el('p');wrap.append(heading,tabs,form,output,actions,formula);panel.append(wrap);
 let inputs,tool,result;
 const apply=btn(actions,'결과를 본문에 삽입',()=>insert('<p>'+esc(result)+'</p>'));apply.className='green';
 const copy=btn(actions,'결과 복사',()=>writeClipboard(null,result,'계산 결과 복사 완료'));
 const cut=btn(actions,'용량 줄이기와 분할 복사',()=>oversizedCopy(exportHtml(body,true),body.innerText));
 function update(){
  let note='',value='';
  try{
   if(tool.id==='clipboard'){
    const s=copySize(exportHtml(body,true),body.innerText);
    cut.hidden=!s.photos&&s.total<=pasteBudget;
    note='글과 서식 '+pasteKB(s.total-s.photos)+' · 내장 사진 '+pasteKB(s.photos)+' · '+(s.total>pasteBudget?'4.5 MB 초과':'4.5 MB 이내');
    value='예상 '+pasteKB(s.total)
   }else{
    const [v,details]=solveCalc(tool,inputs.map(input=>input.value));
    value=v;note=Object.entries(details).map(([k,v])=>k+' '+v).join(' · ')
   }
  }catch(e){note=e.message}
  result=tool.name+' · '+value+' ('+note+')';
  apply.hidden=tool.id==='clipboard';apply.disabled=copy.disabled=!value;
  output.replaceChildren(el('span',note),el('strong',value))
 }
 function show(id){
  tool=items.find(t=>t.id===id);picker.value=id;form.replaceChildren();cut.hidden=true;
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
  formula.textContent=tool.id==='clipboard'?'현재 본문을 복사할 때의 HTML과 일반 텍스트를 합한 예상 크기입니다.':tool.formula;
  inputs=(id==='clipboard'?[]:tool.fields).map((f,i)=>{
   const label=el('label',f.label);
   const value=id==='text'&&i===0?body.innerText:id==='fee'&&i===0?Array.from(body.innerText.replace(/\s/g,'')).length:f.value;
   const input=calcField(f,value);label.append(input);form.append(label);return input
  });
  update()
 }
 form.oninput=update;form.onchange=update;picker.onchange=()=>show(picker.value);
 for(const id of ['basic','percent','discount','vat','work','clipboard'])btn(tabs,items.find(t=>t.id===id).name,()=>show(id)).dataset.id=id;
 show('basic');inputs[0].focus();inputs[0].select()
}
function importCalculation(){
 if(location.hash!=='#calculation')return;
 const raw=sessionStorage.getItem('calcnote-transfer');
 if(!raw)return;
 const data=JSON.parse(raw);
 if(!Array.isArray(data)||data.length>30||!data.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(v=>typeof v==='string'&&v.length<1000)))return;
 modal('계산 결과 가져오기');
 const table=el('table');table.style.width='100%';
 for(const [label,value] of data){
  const row=table.insertRow();row.insertCell().textContent=label;row.insertCell().textContent=value
 }
 const done=end=>{addTemplate(table.outerHTML,end);sessionStorage.removeItem('calcnote-transfer');history.replaceState(null,'',location.pathname+location.search)};
 panel.append(table);btn(panel,'맨 아래 추가',()=>done(true)).className='green';btn(panel,'커서에 삽입',()=>done(false))
}
