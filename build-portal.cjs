'use strict';
const fs=require('node:fs');
const {makeCatalog}=require('./calc-engine.js');
const all=makeCatalog();
const categories=[...new Set(all.map(t=>t.category))];
const icons=['shopping-bag','percent','wallet','calendar-days','ruler','car','monitor'];
const icon=name=>'<svg class="ic" aria-hidden="true"><use href="#i-'+name+'"></use></svg>';
const editor='../index.html';
function page(id,title,description,content){
 const home=id==='index',image=id==='webp';
 const head=home?'계산노트 · 생활, 금융, 날짜, 단위 계산기':title+' | 계산노트';
 const html=`<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#0b604c"><title>${head}</title><meta name="description" content="${description}">
<meta property="og:title" content="${head}"><meta property="og:description" content="${description}">
<meta name="referrer" content="no-referrer"><link rel="stylesheet" href="portal.css?v=130">
<script defer src="icons.js"></script><script defer src="../calc-engine.js?v=130"></script>
${home?'':image?'<script defer src="fflate.js"></script>':'<script defer src="../capture-lib.js"></script>'}
<script defer src="portal.js?v=130"></script>${image?'<script defer src="convert.js?v=130"></script>':''}
</head><body data-page="${id}">
<header><div class="wrap head"><a class="brand" href="index.html"><b>${icon('calculator')}</b>계산노트</a>
<nav aria-label="서비스"><a href="index.html" class="${home?'current':''}">계산기 모음</a><a href="webp.html" class="${image?'current':''}">이미지 변환</a><a class="writeLink" href="${editor}">글 작업실${icon('arrow-up-right')}</a></nav>
<div class="personal"><a href="index.html#saved" aria-label="즐겨찾기">${icon('star')}<span>즐겨찾기</span></a><a href="index.html#recent" aria-label="최근 사용">${icon('rotate-ccw-clock')}<span>최근 사용</span></a></div></div></header>
<main class="wrap">${content}</main>
<footer><div class="wrap"><strong>계산노트</strong><span>© KO9MA LAB</span><a href="index.html">전체 계산기</a><a href="webp.html">WebP 변환</a><a class="writeLink" href="${editor}">글 작업실</a><button id="privacy">저장 정보 관리</button></div></footer>
<dialog id="prefs"><h2>이 기기의 저장 정보</h2><p>즐겨찾기와 최근에 연 계산기 이름은 현재 브라우저에만 저장합니다. 계산 입력값은 기록 목록에 남기지 않습니다. 작업실로 가져온 자료와 원고는 작업실에서 따로 관리합니다.</p><button id="clearHistory">최근 사용 지우기</button> <button id="closePrefs">닫기</button></dialog>
<div id="toast" role="status" hidden></div></body></html>`;
 fs.writeFileSync('calc/'+id+'.html',html)
}
const pad=['C','±','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','⌫','='];
const priority='percent discount area days vat loan split shift work aspect margin text compound change fuel statistics'.split(' ');
const rank=t=>priority.indexOf(t.id)<0?999:priority.indexOf(t.id);
const cards=[...all].sort((a,b)=>rank(a)-rank(b)).map(t=>`
 <article data-id="${t.id}" class="tile c${categories.indexOf(t.category)}">
 <a href="${t.id}.html"><div class="preview"><img width="480" height="224" loading="lazy" alt="" src="thumbs/${t.id}.webp"></div>
 <div class="tilebody"><span class="eyebrow">${icon(icons[categories.indexOf(t.category)])}${t.category}</span><h3>${t.name}</h3><p>${t.about}</p></div></a><button class="favorite" aria-label="${t.name} 즐겨찾기" aria-pressed="false">${icon('star')}</button></article>`).join('');
page('index','','일상과 업무를 위한 계산기 '+all.length+'종. 퍼센트, 할인, 날짜, 대출, 단위 계산과 이미지 변환을 한곳에서 이용하세요.',`
<section class="intro">
 <div class="discovery"><div class="kicker"><i></i>생활과 업무를 위한 계산기 ${all.length}종</div>
 <h1>어떤 계산이 필요하세요?</h1>
 <div class="lookup">${icon('search')}<input type="search" autocomplete="off" id="search" aria-label="계산기 검색" placeholder="계산기 검색 또는 8만원 20% 할인" maxlength="120"><kbd>/</kbd></div>
 <a id="instant" href="index.html" hidden><span role="status"></span>상세 보기 ${icon('arrow-right')}</a>
 <div class="quick"><span>바로가기</span>${['percent','days','loan','area'].map((key,i)=>'<a href="'+key+'.html">'+['퍼센트','디데이','대출 상환','평수'][i]+'</a>').join('')}</div></div>
 <div class="padwrap"><button id="togglePad" aria-expanded="false">${icon('calculator')} 빠른 계산기 열기</button>
 <section class="pad" aria-label="빠른 계산기" tabindex="0"><div class="display"><span id="expression">빠른 계산</span><output id="answer" aria-live="polite">0</output></div>
 <div class="keys">${pad.map(k=>'<button data-key="'+k+'"'+(k==='⌫'?' aria-label="한 자리 지우기"':'')+'>'+k+'</button>').join('')}</div></section></div>
</section>
<div id="browse"><div class="filters"><button data-group="all" aria-pressed="true">${icon('layout-grid')}전체</button>${categories.map((c,i)=>'<button data-group="'+i+'">'+icon(icons[i])+c+'</button>').join('')}</div>
<div class="bar"><h2 id="heading">전체 계산기</h2><span id="count" role="status">${all.length}</span>
 <div class="switch"><button aria-pressed="true" id="cards" aria-label="화면 미리보기">${icon('layout-grid')}</button><button aria-pressed="false" id="list" aria-label="목록 보기">${icon('list')}</button></div></div>
<div id="empty" hidden><p></p><button class="primary" id="resetSearch">전체 보기</button></div>
<div class="grid" id="catalog">${cards}</div></div>`);
const crumb=label=>'<div class="crumb"><a href="index.html">계산기 모음</a>'+icon('chevron-right')+label+'</div>';
for(const t of all){
 const i=categories.indexOf(t.category);
 const near=all.filter(n=>n.id!==t.id&&n.category===t.category);
 const start=all.filter(n=>n.category===t.category).indexOf(t);
 const pairs=['loan savings deposit compound','margin target-price break-even vat','discount coupon unit-price points','percent ratio change goal','days add-days weekdays age','work shift hourly labor','area room tile scale','text fee clipboard aspect','ctr conversion roas margin','exchange trip fuel travel','fuel efficiency travel speed','vat vat-reverse margin target-price','files download clipboard aspect'];
 const connected=pairs.map(s=>s.split(' ')).find(ids=>ids.includes(t.id));
 const related=connected?connected.filter(id=>id!==t.id).map(id=>all.find(n=>n.id===id)):[...near.slice(start),...near.slice(0,start)].slice(0,3);
 page(t.id,t.name,t.about,`
 ${crumb('<a href="index.html#group-'+i+'">'+t.category+'</a>')}
 <section class="detail c${i}">
 <div class="title"><div><h1>${t.name}</h1><p>${t.about}</p></div>
 <button class="favorite" aria-label="즐겨찾기" aria-pressed="false">${icon('star')}</button><button id="share">${icon('link')} 링크 복사</button></div>
 <div class="work"><section class="entry"><div class="row"><h2>값 입력</h2><button id="example">${icon('rotate-ccw')} 예시 복원</button></div>
 <div id="fields"></div><a href="#receipt" id="jump"></a><div class="row entryfoot"><button id="clear">입력 지우기</button><button id="compare">${icon('columns-2')} 비교 기준 저장</button></div></section>
 <div class="right"><section id="receipt"><div id="result" role="status"></div><div id="breakdown"></div></section>
 <div class="actions"><button class="primary" id="copy">${icon('copy')} 결과 복사</button><button id="snap">${icon('download')} 이미지 저장</button><button id="send">${icon('pen-line')} 글에 넣기</button></div>
 <p id="notice">예시 값으로 계산했습니다. 입력한 값에 따라 바로 바뀝니다.</p></div></div>
 <section class="comparison" hidden><div class="row"><h2>조건별 결과 비교</h2><button id="removeCompare">비교 닫기</button></div><div id="compareTable"></div></section>
 <section class="schedule comparison" hidden><div class="row"><h2>기간별 내역</h2><button id="csv">CSV 저장</button></div>
 <p>금액은 원 단위로 각각 반올림해 합계와 차이가 날 수 있어요.</p>
 <div id="scheduleTable" tabindex="0" role="region" aria-label="기간별 내역 표"></div></section>
 <section class="explanation"><h2>${icon('book-open')} 계산 방법</h2><p>${t.formula}</p>
 <p id="sample"></p></section>
 <h2>함께 쓰는 계산기</h2><div class="related">${related.map(a=>'<a href="'+a.id+'.html">'+a.name+icon('arrow-right')+'</a>').join('')}</div></section>`)
}
page('webp','WebP 이미지 변환','사진을 기기에서 일괄 압축하고 미리 본 뒤 개별 WebP 또는 ZIP으로 다운로드하세요.',`
 ${crumb('이미지 변환')}<section class="detail"><div class="title"><div><h1>WebP 이미지 변환</h1><p>사진을 서버로 보내지 않고 이 브라우저에서 크기와 용량을 줄입니다.</p></div></div>
 <div class="work media"><section class="entry"><h2>변환 설정</h2>
 <label>긴 변 최대 크기<select id="edge"><option value="0">원본 크기</option><option value="2560">2,560 px</option><option selected value="1920">1,920 px</option><option value="1280">1,280 px</option><option value="886">886 px · 블로그 본문</option><option value="640">640 px</option></select></label>
 <label>이미지 품질 <output id="q">85%</output><input id="quality" type="range" min="30" max="100" value="85"></label>
 <button id="convert" class="primary" disabled>다시 변환</button>
 <p>원본 파일은 그대로 유지됩니다. 움직이는 사진은 정지 화면으로 변환되고 위치 정보 등 메타데이터는 빠집니다.</p></section>
 <div><label id="drop">${icon('upload')}<b>사진을 놓거나 파일 선택</b><span>JPG · PNG · WebP · GIF</span><input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" id="upload"></label>
 <div id="progress" role="status">선택한 사진은 자동으로 변환됩니다.</div>
 <div class="actions"><button class="primary" id="bundle" disabled>${icon('download')} ZIP 받기</button><button id="emptyFiles" disabled>목록 비우기</button></div></div></div>
 <div id="files"></div><div class="explanation"><h2>블로그에 사진을 넣으시나요?</h2><p>글 작업실에서 PC 사진을 넣으면 정지 사진을 WebP로 보관합니다. 복사 용량은 본문과 내장 사진을 합산해 점검할 수 있어요.</p><a class="writeLink" href="${editor}">글 작업실 열기 →</a>　<a href="clipboard.html">복사 용량 계산 →</a></div></section>`);
console.log(all.length+' calculator pages + home and WebP');
