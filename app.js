'use strict';
const $=s=>document.querySelector(s), body=$('#body'), title=$('#title'), side=$('aside'), dialog=$('dialog'), panel=$('#panel');
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
const btn=(parent,text,fn,hint=text)=>{const b=el('button',text);b.title=hint;b.setAttribute('aria-label',hint);b.onclick=fn;parent.append(b);return b};
const esc=text=>el('span',text).innerHTML;
const web=url=>/^https?:\/\/[^\s]+$/i.test(url||'');
let timer,range,tab='추천',state={drafts:[],mine:[]},saved='',failed=false;
function notify(msg){
 const n=dialog.open?$('#heading'):$('#toast'); n.textContent=msg;n.hidden=false;
 clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,3600)
}
function modal(label){
 panel.replaceChildren();$('#heading').textContent=label;
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
$('#close').onclick=()=>dialog.close();
function clean(html){
 const tmp=el('template');tmp.innerHTML=html;
 const out=tmp.content.ownerDocument.createElement('div');
 function add(parent,node){
  if(node.nodeType===3){
   if(/^\s*\n\s*$/.test(node.data)&&node.parentNode===tmp.content&&node.previousSibling?.matches?.('p,h2,h3,blockquote,table,ul,ol,hr,div,pre'))return;
   parent.append(node.data);return
  }
  if(node.nodeType!==1||node.namespaceURI!=='http://www.w3.org/1999/xhtml')return;
  let tag=node.localName;
  if(/^(script|style|button|object|iframe|noscript|template)$/.test(tag)||node.matches('.se-blind,.se-placeholder'))return;
  if(node.matches('.se-quotation'))tag='blockquote';
  if(node.matches('.se-horizontalLine'))tag='hr';
  if(node.matches('.se-link'))tag='a';
  if(tag==='del')tag='strike';
  if(tag==='div'&&node.className)tag='section';
  if(!/^(p|div|h[1-6]|br|hr|b|strong|i|em|u|s|strike|sub|sup|span|font|cite|blockquote|ul|ol|li|table|tbody|thead|tr|th|td|a|img|pre|code|mark)$/.test(tag)){
   node.childNodes.forEach(c=>add(parent,c));return
  }
  const n=tmp.content.ownerDocument.createElement(tag==='font'?'span':tag);
  restoreComponent(n,node);layoutAttrs(n,node);if(tag==='a'){
   const url=node.getAttribute('href')||node.dataset.href;
   if(web(url))n.href=url;
  }
  if(tag==='img'){
   const src=node.getAttribute('src')||'';
   if(!photoAddress(src)&&!/^data:image\/(png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i.test(src)){parent.append('[사진 다시 첨부]');return}
   n.referrerPolicy='no-referrer';n.src=src;n.alt=node.alt;if(['left','center','right'].includes(node.dataset.align))alignImage(n,node.dataset.align);if(node.hasAttribute('width')&&node.width>0&&node.width<=886)n.width=node.width
   if(isNaverPhoto(node.dataset.upload))n.dataset.upload=node.dataset.upload;
   if(src.startsWith('data:')&&photoAddress(node.dataset.webSrc))n.dataset.webSrc=node.dataset.webSrc;
  }
  if(tag==='font'){n.style.color=node.color;n.style.fontFamily=node.face}
  for(const k of ['color','backgroundColor','fontWeight','fontStyle','fontSize','fontFamily','textDecorationLine','textAlign','lineHeight','verticalAlign','padding','margin','border','width','height','letterSpacing']){
   const v=node.style[k];if(v&&!/url|var\(|expression/i.test(v))n.style[k]=v
  }
  const fs=node.className.match(/\bse-fs(\d+)\b/),align=node.className.match(/paragraph-align-(center|right|left|justify)/);
  if(fs)n.style.fontSize=fs[1]+'px';
  if(align)n.style.textAlign=align[1];
  parent.append(n);node.childNodes.forEach(c=>add(n,c))
 }
 tmp.content.childNodes.forEach(n=>add(out,n));return out.innerHTML
}
let activeId=null;function current(){return {id:activeId,title:title.value,html:body.innerHTML}}
function save(){
 const text=body.innerText;
 $('#count').textContent=Array.from(text.trim()).length+'자 · 공백 제외 '+Array.from(text.replace(/\s/g,'')).length+'자';
 const missing=availableSlots().filter(n=>!n.dataset.art).length;$('#warn').textContent=[...(missing?['빈 사진 '+missing+'칸']:[]),text.match(/\[[^\]\n]+\]/g)?.length+'칸 남음',body.querySelector(localImage)?'PC 사진 연결 필요':'',body.querySelector('pre')?'코드 서식 확인':''].filter(s=>s&&!s.startsWith('undefined')).join(' · ');
 persist()
}
function load(doc){
 if(ready&&location.hash.startsWith('#post/')&&location.hash.slice(6)!==doc?.id){
  history.replaceState(null,'',location.pathname+location.search)
 }
 range=null;activeId=doc?.id||null;title.value=doc?.title||'';body.innerHTML=clean(doc?.html||'');$('main').scrollTop=0;save()
}
body.oninput=title.oninput=scheduleSave;
document.addEventListener('selectionchange',()=>{
 const s=getSelection();if(!s.rangeCount||!body.contains(s.anchorNode)||!body.contains(s.focusNode))return;
 range=s.getRangeAt(0).cloneRange();
 for(const b of document.querySelectorAll('[data-command]'))b.classList.toggle('on',document.queryCommandState(b.dataset.command))
});
function focusBody(){
 const old=range;body.focus();const s=getSelection();s.removeAllRanges();
 if(old&&body.contains(old.commonAncestorContainer)){
  const at=old.startContainer;
  const frozen=(at.nodeType===1?at:at.parentElement)?.closest('[contenteditable=false]');
  if(frozen&&old.collapsed){
   const block=frozen.closest('blockquote,[data-photos]')||frozen;
   const after=document.createRange();after.setStartAfter(block);after.collapse(true);s.addRange(after)
  }else s.addRange(old)
 }
 else{s.selectAllChildren(body);s.collapseToEnd()}
}
function command(name,value=null){
 focusBody();document.execCommand(name,false,value);save()
}
function insert(html){
 if(dialog.open)dialog.close();
 side.hidden=true;
 if(!body.textContent.trim()&&!body.querySelector('img,table,hr,[data-slot]')&&/<(p|h2|h3|blockquote|table|ul|ol|pre|hr)\b/i.test(html)){body.replaceChildren();range=null}
 command('insertHTML',html)
}
body.ondragover=e=>e.preventDefault();
body.ondrop=e=>{
 e.preventDefault();
 if(!e.dataTransfer.files.length)return;
 const target=document.caretRangeFromPoint?.(e.clientX,e.clientY);
 if(target&&body.contains(target.startContainer))range=target;
 images(e.dataTransfer.files)
};
body.onpaste=e=>{
 e.preventDefault();const data=e.clipboardData;
 const html=data.getData('text/html');
 if(data.files.length&&!html?.includes('https://'))return images(data.files);
 if(html?.includes('data-input-buffer')&&html.includes('se-component')){
  try{return insert(portable(parseSource(html),true))}catch(err){notify(err.message);return}
 }
 if(html)insert(clean(html));else command('insertText',data.getData('text/plain'))
};
function backup(){
 const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...state,active:current()})],{type:'application/json'}));
 a.download='writing-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function archive(){
 flush();
 if(!title.value&&!body.textContent&&!body.querySelector('img,table,hr,[data-slot]'))return true;
 if(failed||blocked)return false;
 const doc=current();
 if(!state.drafts.some(d=>d.title===doc.title&&d.html===doc.html)){
  storePost()
 }
 return !failed
}
$('#restore').onchange=async e=>{
 try{
  const data=JSON.parse(await e.target.files[0].text());
  const safe=d=>{if(typeof d.html!=='string')throw Error();return {pinned:d.pinned===true,category:String(d.category||'').slice(0,50),title:String(d.title||''),name:String(d.name||'저장한 양식'),html:clean(d.html)}};
  const active=safe(data.active),docs=data.drafts.map(safe),mine=data.mine.map(safe);
  const originals=(data.originals||[]).map(t=>{parseSource(t.html);return {name:String(t.name),html:String(t.html),plain:String(t.plain)}});if(!archive())return;state.originals=[...originals,...(state.originals||[])];
  state.tools=savedTools([...state.tools,...savedTools(data.tools)]);state.drafts.unshift(...docs);state.mine.unshift(...mine);drawShortcuts();load(active);render();dialog.close()
 }catch{notify('글 작업실 백업 파일을 확인해 주세요')}finally{e.target.value=''}
};
function paper(html){
 const n=el('div');n.className='paper';n.innerHTML=clean(html);panel.append(n);decorate(n);return n
}
$('#preview').onclick=()=>{
 modal(title.value||'미리보기');const b=btn(panel,'모바일 폭 전환',()=>n.classList.toggle('mobile'));const n=paper(body.innerHTML);b.focus()
};
function addTemplate(html,end=false){
 if(end){range=document.createRange();range.selectNodeContents(body);range.collapse(false)}
 insert(clean(html));
 if(end)$('main').scrollTop=$('main').scrollHeight
}
function chooseParts(t){
 modal('부분 골라 넣기');
 const box=el('template');box.innerHTML=clean(t.html);
 const list=el('div');list.className='partChoices';
 const selected=[];
 const options=el('div');options.className='partActions';
 const selectedHTML=()=>selected.filter(x=>x.check.checked).map(x=>x.html).join('');
 const cursor=btn(options,'커서에 삽입',()=>addTemplate(selectedHTML()));
 const end=btn(options,'맨 아래 추가',()=>addTemplate(selectedHTML(),true));
 end.className='green';
 const count=el('span');count.role='status';options.append(count);
 const update=()=>{
  const n=selected.filter(x=>x.check.checked).length;
  cursor.disabled=end.disabled=!n;count.textContent=n+'개 선택'
 };
 for(const node of box.content.childNodes){
  const text=node.textContent.trim(),element=node.nodeType===1;
  if(!element&&!text)continue;
  const photos=element?[node,...node.querySelectorAll('[data-slot],img')].filter(n=>n.matches('[data-slot],img')&&!n.parentElement?.closest('[data-slot]')):[];
  const kind=({TABLE:'표',BLOCKQUOTE:'인용',UL:'목록',OL:'목록',HR:'구분선',H2:'소제목',H3:'소제목',PRE:'코드'})[node.tagName]||(photos.length?'사진':'문단');
  if(!text&&!photos.length&&kind==='문단')continue;
  const row=el('label'),check=el('input');check.type='checkbox';
  const summary=text||photos.map(n=>n.dataset.slot||n.alt||'사진').join(' · ')||kind;
  row.append(check,el('small',kind),el('span',summary.slice(0,95)));list.append(row);
  selected.push({check,html:element?node.outerHTML:esc(node.data)})
 }
 list.onchange=update;update();
 panel.append(el('p','원하는 부분을 원래 순서로 넣습니다. 커서에 삽입하면 선택한 글이 교체됩니다.'),list,options)
}
function fillControls(t){
 const box=el('template');box.innerHTML=clean(t.html);
 const keys=[...new Set(((t.title||'')+' '+box.content.textContent).match(/\[[^\]\n]{1,160}\]/g)||[])];
 if(!keys.length)return;
 const form=el('details'),summary=el('summary','빈칸 채워 새 글 쓰기 · '+keys.length+'종');
 form.className='fillForm';form.append(summary);
 const inputs=new Map();
 for(const k of keys){
  const label=el('label',k.slice(1,-1)),input=el('input');
  input.placeholder='비워 두면 원래 표시 유지';inputs.set(k,input);
  label.append(input);form.append(label)
 }
 function apply(newPost){
  const replace=text=>text.replace(/\[[^\]\n]{1,160}\]/g,k=>inputs.get(k)?.value.trim()||k);
  if(newPost&&!archive())return;
  const walker=document.createTreeWalker(box.content,NodeFilter.SHOW_TEXT);
  while(walker.nextNode())walker.currentNode.data=replace(walker.currentNode.data);
  if(!newPost)return addTemplate(box.innerHTML);
  load({title:replace(t.title||''),html:box.innerHTML});dialog.close();side.hidden=true
 }
 btn(form,'입력한 내용으로 새 글 열기',()=>apply(true));
 btn(form,'빈칸 채워 삽입',()=>apply(false));
 panel.append(form)
}
function render(){
 const list=$('#list');list.replaceChildren();
 const mine=tab==='내 템플릿';
 const pack=tab==='개인팩';
 const items=(mine?state.mine:pack?collection:tab==='추천'?designs.filter(t=>t.kind==='추천'):tab==='전체'?templates.filter(t=>['추천','전체'].includes(t.kind)):[...designs,...templates].filter(t=>['부분','기본 부분'].includes(t.kind))).filter(t=>(t.name+' '+(t.category||'')).includes($('#search').value.trim()));
 $('#previewChoice').hidden=tab!=='추천';
 const bring=$('#bringTemplates');
 bring.hidden=!mine||!['workspace','assistant'].includes(vaultKey);
 bring.textContent=(vaultKey==='assistant'?'기본 작업실':'AI 원고함')+'에서 양식 가져오기';
 $('#packActions').hidden=!pack;
 $('#saveTemplate').hidden=pack;
 $('#packAdd').disabled=!items.length;
 $('#packAdd').textContent='선택해서 추가 · '+items.length+'종';
 $('#packAdd').onclick=()=>importCollection(items);
 list.append(el('small','총 '+items.length+'개'));
 if(tab==='추천')list.append(el('small',$('#previewFirst').checked?'미리보기에서 필요한 부분만 추가할 수 있습니다':'선택하면 새 글로 열립니다'));
 for(const b of $('#tabs').children)b.classList.toggle('on',b.textContent===tab);
 items.forEach((t,i)=>{
  const b=btn(list,t.name,()=>{
   const visual=designs.includes(t);
   if(visual&&t.kind==='추천'&&!$('#previewFirst').checked){
    if(!archive())return;
    load(t);if(innerWidth<=900)side.hidden=true;
    notify('새 글에 적용했습니다 · 이전 원고는 내 글에 보관됩니다');return
   }
   modal(t.name);
   btn(panel,'커서에 삽입',()=>addTemplate(t.html)).className='green';
   btn(panel,'맨 아래 추가',()=>addTemplate(t.html,true));
   btn(panel,'부분 골라 넣기',()=>chooseParts(t));
   btn(panel,'새 글로 열기',()=>{if(archive()){load(t);dialog.close();if(innerWidth<=900)side.hidden=true}});
   if(mine)templateControls(t);
   else btn(panel,'내 템플릿에 담기',()=>importCollection([t]));
   fillControls(t);
   const preview=paper(t.html);
   if(!preview.querySelector('img[src^="data:"]')){
    const actions=el('div');panel.insertBefore(actions,preview);
    btn(actions,'양식 복사',()=>writeClipboard(exportHtml(preview,true),preview.innerText,'양식을 복사했습니다'));
    if(!mine&&!visual&&location.protocol==='https:')btn(actions,'사진 포함 예시',()=>{
     if(preview.querySelector('img'))return;
     const first=preview.querySelector('blockquote,h2,p');
     (first||preview).insertAdjacentHTML(first?'afterend':'beforeend',photoTag(new URL('transfer-test.png',location.href).href,'사진 전송 테스트'));
     notify('미리보기에만 예시 사진을 추가했습니다. 양식 복사로 확인하세요.')
    })
   }
  });
  if(designs.includes(t))renderCards(b,t);
  else if(pack){
   const meta=el('span'),label=el('small',t.category),count=(t.html.match(/data-slot=/g)||[]).length;
   meta.append(label,el('strong',t.name),el('small',count?'사진 '+count+'칸':'글 중심'));
   const cover=templateThumb(t.html);
   const accent=t.html.match(/#[0-9a-f]{6}/i)?.[0]||'#04765b';
   cover.style.borderLeft='4px solid '+accent;
   b.replaceChildren(cover,meta)
  }else b.prepend(templateThumb(t.html))
 })
}
for(const b of $('#tabs').children)b.onclick=()=>{tab=b.textContent;$('#search').value='';render()};
$('#search').oninput=render;
$('#previewFirst').onchange=render;
$('#bringTemplates').onclick=()=>{
 if(!db||blocked)return notify('저장소를 확인하세요');
 const q=db.transaction('workspaces').objectStore('workspaces').get(vaultKey==='assistant'?'workspace':'assistant');
 q.onerror=()=>notify('양식을 불러오지 못했습니다');
 q.onsuccess=()=>importCollection(q.result?.data?.mine||[])
};
$('#packImport').onclick=()=>$('#personalFile').click();
$('#closeSide').onclick=()=>side.hidden=true;
$('#saveTemplate').onclick=savePersonal;
side.hidden=true;render();

// Legacy copy uses literal markers for destinations without list support.
function transferFormatting(out,preserveBlocks){
 if(!preserveBlocks)for(const list of [...out.querySelectorAll('ol,ul')].reverse()){
  let index=0;
  for(const item of list.children){
   if(item.tagName!=='LI')continue;
   const marker=list.tagName==='OL'? (++index)+'. ':'• ';
   (item.firstElementChild?.matches('p,div')?item.firstElementChild:item).prepend(marker);
   const block=el(item.querySelector('p,div,table')?'div':'p');
   if(item.style.cssText)block.style.cssText=item.style.cssText;
   block.append(...item.childNodes);item.replaceWith(block)
  }
  list.replaceWith(...list.childNodes)
 }
 for(const n of out.querySelectorAll('s,span')){
  if(n.tagName!=='S'&&!n.style.textDecorationLine.includes('line-through'))continue;
  const strike=el('strike');if(n.style.cssText)strike.style.cssText=n.style.cssText;
  strike.append(...n.childNodes);n.replaceWith(strike)
 }
}
function exportHtml(editor=body,preserveBlocks=false){
 const out=el('div');out.innerHTML=clean(editor.innerHTML);
 transferFormatting(out,preserveBlocks);
 out.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h=>{
  const p=el('p'),span=el('span'),bold=el('b');
  p.style.cssText=h.style.cssText;span.style.fontSize=h.style.fontSize||(h.tagName==='H2'?'24px':'19px');span.style.fontFamily=h.style.fontFamily;span.style.color=h.style.color;
  bold.append(...h.childNodes);span.append(bold);p.append(span);h.replaceWith(p)
 });
 out.querySelectorAll('td,th').forEach(c=>{if(!c.style.border)c.style.border='1px solid #cccccc';if(!c.style.padding)c.style.padding='8px'});
 out.querySelectorAll('table').forEach(t=>{t.style.borderCollapse='collapse';if(!t.style.width)t.style.width='100%'});
 for(const img of out.querySelectorAll('img')){
  if(photoAddress(img.dataset.webSrc))img.src=img.dataset.webSrc;
  delete img.dataset.webSrc;
  if(isNaverPhoto(img.dataset.upload))img.src=img.dataset.upload;
  delete img.dataset.upload;
  if(img.parentElement.matches('p,div:not([data-slot],[data-photos])')&&img.parentElement!==out&&img.parentElement.childNodes.length===1)img.parentElement.replaceWith(img)
 }
 componentHTML(out,preserveBlocks);layoutExport(out);return out.innerHTML
}
async function copyContent(heading=false){
 const html=heading?null:exportHtml(),plain=heading?title.value:body.innerText;
 if(!plain.trim()&&!html)return notify('복사할 내용이 없습니다');
 if(!heading&&body.querySelector(localImage))return privatePhotos(html);
 await writeClipboard(html,plain,heading?'제목을 복사했습니다':body.querySelector('[data-slot][data-art]:empty')?'예시 이미지 포함 복사 완료 · 사진 묶음은 표로 변환됩니다':body.querySelector('[data-photos]')?'본문 복사 완료 · 사진 묶음은 표로 변환됩니다':body.querySelector('img')?'본문과 웹 사진을 복사했습니다. 네이버에서 로딩을 확인하세요.':'본문을 복사했습니다. 네이버 본문에 Ctrl+V로 붙여넣으세요.')
}
async function writeClipboard(html,plain,message){
 if(html&&copySize(html,plain).total>pasteBudget){oversizedCopy(html,plain);return false}
 let ok=false;
 try{
  if(!html)await navigator.clipboard.writeText(plain);
  else await navigator.clipboard.write([new ClipboardItem({
   'text/html':new Blob([html],{type:'text/html'}),
   'text/plain':new Blob([plain],{type:'text/plain'})
  })]);
  ok=true
 }catch{
  const copy=e=>{
   e.preventDefault();e.clipboardData.setData('text/plain',plain);
   if(html)e.clipboardData.setData('text/html',html);
   ok=true
  };
  document.addEventListener('copy',copy,{once:true});
  try{ok=document.execCommand('copy')&&ok}finally{document.removeEventListener('copy',copy)}
 }
 if(ok)notify(message);
 else notify('복사 실패 · 브라우저의 클립보드 권한을 확인하세요')
 return ok
}
body.addEventListener('copy',e=>{
 const s=getSelection();
 if(!s.rangeCount||s.isCollapsed||!body.contains(s.anchorNode)||s.getRangeAt(0).cloneContents().textContent!==body.textContent)return;
 e.preventDefault();
 const html=exportHtml(),plain=body.innerText;
 if(copySize(html,plain).total>pasteBudget){setTimeout(()=>oversizedCopy(html,plain),0);return}
 if(body.querySelector(localImage)){setTimeout(()=>privatePhotos(html),0);return}
 e.clipboardData.setData('text/html',html);e.clipboardData.setData('text/plain',plain)
});
const oneCopy=el('button','본문 한 번에 복사');
oneCopy.id='oneCopy';oneCopy.className='green';
oneCopy.title='제목 제외 · 목록과 인용구를 편집 가능한 형식으로 복사';
$('#copy').before(oneCopy);
let lastCopyMode=true;
oneCopy.onclick=async()=>{
 if(!body.textContent.trim()&&!body.querySelector('img,hr,table,[data-slot]'))return notify('복사할 본문이 없습니다');
 const html=exportHtml(body,true);
 const checks=[];
 if(body.querySelector(localImage))checks.push('PC 사진 누락 시 전체 복사에서 사진 연결');
 else if(body.querySelector('img,[data-art]'))checks.push('사진 표시');
 if(body.querySelector('[data-photos]'))checks.push('사진 묶음은 표로 변환');
 if(body.querySelector('blockquote[data-variant],hr[data-variant]'))checks.push('점검에서 인용구·구분선 번호 확인');
 if(body.querySelector('pre'))checks.push('코드는 일반 문단으로 변환');
 const message='본문 복사 완료 · 네이버 본문에 Ctrl+V'+(checks.length?' · 확인할 항목 '+checks.join(', '):'');
 lastCopyMode=true;await writeClipboard(html,body.innerText,message)
};
$('#copy').onclick=()=>{lastCopyMode=false;return copyContent()};$('#copyTitle').onclick=()=>copyContent(true);
function markdown(){
 modal('AI 원고 가져오기');
 panel.append(el('p','첫 줄의 # 제목과 본문을 붙여넣으세요. ## 소제목, **강조**, > 인용, 목록, 링크, 표를 지원합니다.'));
 const help=el('details');
 help.append(el('summary','문단별 서식 예시'),el('p','@style align=center size=24 color=#007766 line=200 | **가운데 제목**'));
 panel.append(help);
 const input=el('textarea');input.placeholder='# 글 제목\n## 소제목\n첫 문단';panel.append(input);input.focus();
 btn(panel,'원고 넣기',()=>{
  const {title:head,html}=parseDraft(input.value);
  if(head&&!title.value)title.value=head;
  insert(clean(html));save()
 }).className='green'
}
async function images(files){
 let html='';
 for(const f of files){
  if(!/^image\/(jpeg|png|gif|webp)$/.test(f.type))continue;
  const reader=new FileReader();
  try{
   const src=await new Promise((resolve,reject)=>{reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(f)});
   const img=el('img');img.alt=f.name;img.src=src;html+='<p>'+img.outerHTML+'</p>'
  }catch{notify('사진을 읽지 못했습니다')}
 }
 if(html)insert(html+'<p><br></p>');$('#photo').value=''
}
$('#photo').onchange=e=>images(e.target.files);
function link(){
 const url=prompt('연결할 주소 (https://)');if(!url)return;
 if(!web(url))return notify('http 또는 https 주소를 입력하세요');
 if(range&&!range.collapsed)command('createLink',url);
 else{const a=el('a',prompt('링크 문구',url)||url);a.href=url;insert(a.outerHTML)}
}
function check(){
 modal('붙여넣기 점검');
 const html=exportHtml(body,true),plain=body.innerText,size=copySize(html,plain);
 panel.append(el('h3','본문 복사 예상 용량 · '+pasteKB(size.total)),
  el('p','글과 서식 '+pasteKB(size.total-size.photos)+' · 내장 사진 '+pasteKB(size.photos)+' · 네이버 제한 5 MB'),
  el('small','HTML과 일반 텍스트의 합계입니다. 원라이트는 4.5 MB를 넘으면 복사 전에 안내합니다.'));
 if(size.photos||size.total>pasteBudget)btn(panel,'용량 줄이기와 분할 복사',()=>oversizedCopy(html,plain));
 panel.append(el('p','제목과 본문을 각각 복사하세요. 일반 붙여넣기(Ctrl+V)를 사용해야 서식이 전달됩니다.'));
 const blanks=[...new Set((title.value+' '+body.innerText).match(/\[[^\]\n]+\]/g)||[])];
 panel.append(el('h3','남은 입력 칸 '+blanks.length+'종'));
 for(const token of blanks){
  btn(panel,token,()=>{
   const value=prompt(token);if(!value)return;
   title.value=title.value.replaceAll(token,()=>value);
   const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);
   while(walker.nextNode())walker.currentNode.data=walker.currentNode.data.replaceAll(token,()=>value);
   save();check()
  })
 }
 for(const [i,code] of [...body.querySelectorAll('pre')].entries()){
  btn(panel,'코드 '+(i+1)+' 원문 복사',()=>writeClipboard(null,code.innerText,'네이버 소스코드 도구에 붙여넣으세요'))
 }
 const notes=transferNotes();
 if(notes.length){
  panel.append(el('h3','인용구와 구분선 모양'),el('p','본문 한 번에 복사는 편집 가능한 기본 요소를 보냅니다. 붙여넣은 뒤 원본 도구에서 아래 순서로 모양을 맞추세요. 전체 복사는 일부 장식을 문자로 바꿉니다.'));
  for(const note of notes)panel.append(el('p',note))
 }
 const local=body.querySelectorAll(localImage).length;
 if(local)btn(panel,'PC 사진 '+local+'장 연결 또는 나누어 복사',()=>privatePhotos(exportHtml(body,true)));
 panel.append(el('h3','네이버에서 마무리할 항목'),el('p','웹 사진은 본문과 함께, PC 사진은 개별 복사하세요. 코드, 수식, 장소, 동영상, 파일, 스티커, 일정, MYBOX, 상품, 클립은 네이버 전용 도구로 완성하세요. 글꼴과 줄 간격은 달라질 수 있습니다.'));
 btn(panel,'블로그 주소 설정',()=>{
  const id=prompt('내 네이버 블로그 ID');if(!/^[a-zA-Z0-9_-]+$/.test(id||''))return;
  localStorage.setItem('one-write-blog',id);setLink();dialog.close()
 })
}
function setLink(){
 const id=localStorage.getItem('one-write-blog');if(id)$('#naver').href='https://blog.naver.com/'+encodeURIComponent(id)+'?Redirect=Write&'
}
try{setLink()}catch{}
const icons=[
 ['사진','M2 3h20v18H2z M2 18l7-8 5 6 3-3 5 5 M16 8h1',photoMenu],
 ['MYBOX','M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10',()=>mediaLink('MYBOX')],
 ['동영상','M2 5h13v14H2z M15 10l7-4v12l-7-4z',()=>mediaLink('동영상')],
 ['스티커','M21 12A9 9 0 1 1 3 12a9 9 0 0 1 18 0 M8 10h1 M15 10h1 M8 14q4 5 8 0',stickers],
 ['인용구','M10 6Q4 8 4 14v4h6v-6H5 M21 6q-6 2-6 8v4h6v-6h-5',()=>insertQuote()],
 ['구분선','M2 12h20',()=>insertLine()],
 ['링크','M10 14l4-4 M9 9l5-5a4.3 4.3 0 0 1 6 6l-5 5 M15 15l-5 5a4.3 4.3 0 0 1-6-6l5-5',link],
 ['파일','M4 2h10l6 6v14H4z M14 2v6h6 M9 14h6 M12 11v6',()=>mediaLink('파일')],
 ['일정','M3 5h18v16H3z M7 2v6 M17 2v6 M3 10h18 M7 14h3 M14 14h3 M7 17h3',scheduleBlock],
 ['소스코드','M8 3Q5 3 5 7v2l-3 3 3 3v2q0 4 3 4 M16 3q3 0 3 4v2l3 3-3 3v2q0 4-3 4',()=>command('formatBlock','pre')],
 ['표','M2 3h20v18H2z M2 9h20M2 15h20M9 3v18M15 3v18',table],
 ['수식','M2 12h4l3 7 4-15h9 M15 10l6 6 M21 10l-6 6',formula],
 ['장소','M12 22C10 19 4 14 4 9a8 8 0 0 1 16 0c0 5-6 10-8 13 M15 9a3 3 0 1 1-6 0a3 3 0 1 1 6 0',()=>mediaLink('장소')],
 ['특수문자','M3 20h6v-3a8 8 0 1 1 6 0v3h6',()=>{modal('특수문자');for(const c of '★☆♥♡✓✔☑●○■□◆◇※→←↑↓▶▷①②③④⑤⑥⑦⑧⑨⑩℃±×÷∞✨📌💡')btn(panel,c,()=>insert(c))}],
 ['AI 원고','M12 3q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9M19 2v5M16.5 4.5h5',markdown],
 ['점검','M4 3h16v18H4z M8 12l3 3 6-7',check],
 ...communityTools.map(tool=>[tool.name,tool.icon,tool.run]),
 ['내 도구','M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',personalTools],
 ['원본 양식','M3 3h13v14H3z M8 21h13V8 M6 7h7 M6 11h5',()=>nativeEditor()],
 ['결과 비교','M2 4h8v16H2z M14 4h8v16h-8z M5 12l2 2 10-9',()=>comparePaste(exportHtml(body,lastCopyMode))],
 ['라이브러리','M2 6h20v15H2z M5 3h14 M8 10h8',library],
 ['템플릿','M2 3h20v18H2z M2 9h20M14 9v12',()=>{side.hidden=!side.hidden;if(!side.hidden)$('#search').focus()}]
];
for(const [label,d,fn] of icons){
 const b=btn($('#insert'),label,fn);
 b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>')
}
const tools=$('#tools');
for(const bar of [tools,$('#insert')])bar.onmousedown=e=>{if(e.target.closest('button'))e.preventDefault()};
$('#block').onchange=e=>command('formatBlock',e.target.value);
$('#font').onchange=e=>command('fontName',e.target.value);
for(const n of [11,13,15,16,19,24,28,30,34,38])$('#size').add(new Option(n,n,false,n===15));
$('#size').onchange=e=>{
 if(!range||range.collapsed)return notify('크기를 바꿀 문구를 선택하세요');
 command('fontSize','7');
 for(const n of body.querySelectorAll('font[size="7"]')){n.removeAttribute('size');n.style.fontSize=e.target.value+'px'}
 save()
};
for(const [name,label,hint] of [['bold','𝐁','굵게'],['italic','𝐼','기울임'],['underline','U̲','밑줄'],['strikeThrough','S̶','취소선'],['foreColor','A','글자색'],['hiliteColor','T','배경색'],['justifyLeft','≡','왼쪽 정렬'],['justifyCenter','≣','가운데 정렬'],['justifyRight','⇥','오른쪽 정렬'],['justifyFull','☰','양끝 정렬'],['insertUnorderedList','•≡','글머리 목록'],['insertOrderedList','1.','번호 목록'],['superscript','x²','위첨자'],['subscript','x₂','아래첨자'],['removeFormat','T×','서식 지우기'],['undo','↶','실행 취소'],['redo','↷','다시 실행']]){
 if(name.endsWith('Color')){
  const l=el('label',label),input=el('input');input.type='color';input.setAttribute('aria-label',hint);input.value=name==='foreColor'?'#222222':'#fff19c';l.title=hint;
  input.onchange=()=>command(name,input.value);l.append(input);tools.append(l)
 }else btn(tools,label,()=>command(name),hint).dataset.command=name
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!dialog.open)side.hidden=true;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();if(!e.repeat)saveAndDownload()}
});
setupFormatTools();setupLayouts();
setupComponents();setupPersonal();
installVault();
