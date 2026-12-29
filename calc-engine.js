'use strict';
// All results are strings for display. Editors and the standalone site share this catalog.
function makeCatalog(){
 const items=[];
 const fmt=(v,d=6)=>!Number.isFinite(v)?'∞':v!==0&&Math.abs(v)<10**-d?v.toExponential(4):v.toLocaleString('ko-KR',{maximumFractionDigits:d});
 const won=n=>fmt(Math.round(n))+'원',pct=n=>fmt(n,4)+'%';
 const n=(label,value,min=0,max=1e14,step='any')=>({label,value,min,max,step,type:'number'});
 const pos=(label,v)=>n(label,v,1e-10);
 const signed=(label,v)=>n(label,v,-1e14);
 const int=(label,v,min=1,max=1e12)=>n(label,v,min,max,1);
 const cash=(label,v)=>int(label+' (원)',v,0,1e14);
 const rate=(s,v)=>n(s+' (%)',v,0,100);
 const choice=(label,options,value=options[0])=>({label,options,value,type:'select'});
 const today=new Date(),day=86400000,now=Date.UTC(today.getFullYear(),today.getMonth(),today.getDate());
 const iso=t=>new Date(t).toISOString().slice(0,10);
 const date=(label,offset=0)=>({label,value:iso(now+offset*day),type:'date',min:'1000-01-01',max:'9999-12-31'});
 const text=(label,value)=>({label,value,type:'textarea'});
 const fail=msg=>{throw Error(msg)};
 const duration=min=>{const rounded=Math.round(min*100)/100;return Math.floor(rounded/60)+'시간 '+fmt(rounded%60,2)+'분'};
 let category;
 const add=(id,name,about,formula,fields,solve,keywords='')=>items.push({id,name,about,formula,fields,solve,keywords,category});
 category='일상·쇼핑';
 add('discount','할인 계산기','쿠폰과 추가 할인을 차례로 적용한 결제 금액','정상가에서 1차 할인을 반올림해 빼고, 남은 금액에 추가 할인율을 적용합니다.',[cash('정상가',89000),rate('할인율',20),rate('추가 할인율',5)],(a,b,c)=>{
  const first=Math.round(a*b/100),second=Math.round((a-first)*c/100);
  return [won(a-first-second),{'1차 할인':won(first),'추가 할인':won(second),'총 절약액':won(first+second),'실제 할인율':a?pct((first+second)/a*100):'해당 없음'},a?(a-first-second)/a:0]
 },'세일 쇼핑 중복 쿠폰 가격');
 add('split','더치페이','나머지 1원까지 맞추는 모임 정산','총액을 인원수로 나눈 몫을 내고 나머지 인원은 1원씩 더 냅니다.',[cash('결제 금액',95000),int('인원 (명)',6)],(a,b)=>[won(Math.floor(a/b)),{'기본 금액을 낼 사람':(b-a%b)+'명','1원 더 낼 사람':a%b+'명','추가 부담자 금액':a%b?won(Math.ceil(a/b)):'없음'}],'나눠 내기 엔빵 회식 정산');
 add('unit-price','단가 비교','두 제품의 같은 수량당 가격 비교','가격을 수량으로 나눕니다. 두 수량은 같은 단위로 입력하세요.',[cash('A 가격',12900),pos('A 수량',750),cash('B 가격',16900),pos('B 수량',1000)],(a,b,c,d)=>{
 const x=a/b,y=c/d;return [x===y?'같은 단가':(x<y?'A':'B')+'가 저렴해요',{'A 단가':fmt(x,4)+'원','B 단가':fmt(y,4)+'원','100개당 차이':won(Math.abs(x-y)*100)}]
 },'가성비 100g');
 add('coupon','쿠폰 비교','정액 쿠폰과 최대 할인 한도가 있는 정률 쿠폰','정률 할인액은 한도를 넘지 않습니다. 할인은 결제 금액 이내로 제한합니다.',[cash('주문액',54000),cash('정액 쿠폰',5000),rate('정률 쿠폰',12),cash('정률 할인 한도',7000)],(a,b,c,d)=>{
 const x=Math.max(0,a-b),y=a-Math.min(d,Math.round(a*c/100));return [won(Math.min(x,y)),{'추천':x===y?'동일':x<y?'정액 쿠폰':'정률 쿠폰','정액 적용':won(x),'정률 적용':won(y)}]
 });
 add('recipe','레시피 분량','인원에 맞춰 재료의 양을 조절','기존 재료량 × 목표 인원 ÷ 기존 인원. 모든 재료에 같은 배수를 적용하는 단순 비례식입니다.',[int('기존 인원',2),int('목표 인원',5),n('재료량 (g)',150)],(a,b,c)=>[fmt(c*b/a)+' g',{'배수':fmt(b/a)+'배','1인분':fmt(c/a)+' g'}],'요리 베이킹');
 add('points','포인트 적립','구매 금액과 적립 비율로 포인트 계산','구매 금액에 적립률을 곱한 후 1포인트 미만은 버립니다.',[cash('구매 금액',42000),rate('적립률',3)],(a,b)=>[fmt(Math.floor(a*b/100))+' P',{'구매액':won(a),'적립률':pct(b)}]);
 add('subscription','구독료 비교','월 결제와 연간 결제 중 절약되는 금액','월 결제액 × 12개월과 연 이용권 가격을 비교합니다.',[cash('월 결제',14900),cash('연 이용권',149000)],(a,b)=>[won(Math.abs(a*12-b))+' 차이',{'더 저렴한 방식':a*12===b?'동일':a*12>b?'연간':'월간','월 결제 1년 합계':won(a*12),'연 이용권 월 환산':won(b/12)}]);
 category='수학·비율';
 add('percent','퍼센트 계산기','전체 금액이나 수량의 몇 %인지 계산','기준값 × 비율 ÷ 100. 증가 후 값은 기준값에 계산 결과를 더한 수입니다.',[signed('기준값',250000),signed('비율 (%)',15)],(a,b)=>[fmt(a*b/100),{'더하면':fmt(a+a*b/100),'빼면':fmt(a-a*b/100)},b>=0&&b<=100?b/100:null],'백분율 프로 퍼센티지');
 add('ratio','비중 계산기','전체에서 일부가 차지하는 비율','부분 ÷ 전체 × 100. 전체는 0보다 커야 합니다.',[n('부분',36),pos('전체',120)],(a,b)=>[pct(a/b*100),{'전체':fmt(b),'부분':fmt(a)},a<=b?a/b:null],'퍼센트 구성비');
 add('change','증감률 계산기','기준값 대비 증가율과 감소율','(현재 값 − 이전 값) ÷ 이전 값 × 100. 양수인 이전 값을 기준으로 계산합니다.',[pos('이전 값',12000),n('현재 값',15600)],(a,b)=>[pct((b-a)/a*100),{'변화량':fmt(b-a),'이전 대비':fmt(b/a)+'배'}],'인상률 증감 상승 하락 성장률');
 add('goal','목표 달성률','진행률과 남은 수량을 한눈에','실적 ÷ 목표 × 100. 목표를 초과해도 실제 비율을 표시합니다.',[pos('목표',1000),n('현재 실적',735)],(a,b)=>[pct(b/a*100),{'남은 양':fmt(Math.max(0,a-b)),'초과분':fmt(Math.max(0,b-a))},Math.min(1,b/a)]);
 add('basic','사칙연산','두 수의 덧셈, 뺄셈, 곱셈, 나눗셈','입력한 두 수에 선택한 연산자를 적용합니다. 0으로 나눌 수 없습니다.',[signed('첫 번째 수',1250),choice('연산자',['+','−','×','÷'],'×'),signed('두 번째 수',8)],(a,o,b)=>[fmt(o==='+'?a+b:o==='−'?a-b:o==='×'?a*b:b?a/b:fail('0으로 나눌 수 없습니다.')),{'계산식':fmt(a)+' '+o+' '+fmt(b)}],'일반 기본 계산기');
 add('proportion','비례식','두 비율이 같아지는 미지수 찾기','A : B = C : X이면 X = B × C ÷ A입니다.',[pos('A',3),n('B',5),n('C',12)],(a,b,c)=>[fmt(b*c/a),{'비례식':a+' : '+b+' = '+c+' : '+fmt(b*c/a)}]);
 add('statistics','평균·중앙값','숫자 목록의 합계, 평균, 분포','쉼표, 공백 또는 줄바꿈으로 수를 구분합니다. 표준편차는 모집단 기준입니다. 천 단위 쉼표는 넣지 마세요.',[text('숫자 목록','71, 93, 82, 64, 95')],s=>{
  const x=s.trim().split(/[,\s]+/).map(Number);if(!s.trim()||x.some(v=>!Number.isFinite(v))||/^,|,$|,\s*,/.test(s.trim()))fail('숫자를 공백 또는 쉼표로 구분하세요.');
  x.sort((a,b)=>a-b);const l=x.length,sum=x.reduce((a,b)=>a+b,0),avg=sum/l;
  return [fmt(avg),{'개수':fmt(l),'합계':fmt(sum),'중앙값':fmt((x[Math.floor(l/2)]+x[Math.floor((l-1)/2)])/2),'최솟값 / 최댓값':fmt(x[0])+' / '+fmt(x[l-1]),'표준편차':fmt(Math.sqrt(x.reduce((a,b)=>a+(b-avg)**2,0)/l))}]
 },'통계 분산 평균값');
 add('power','거듭제곱','밑과 지수로 제곱값 구하기','밑을 지정한 지수만큼 거듭제곱합니다. 실수 결과만 지원합니다.',[signed('밑',2),signed('지수',10)],(a,b)=>[fmt(a**b),{'밑':fmt(a),'지수':fmt(b)}]);
 add('triangle','직각삼각형','두 직각변으로 빗변과 넓이 계산','빗변은 두 변의 제곱합의 제곱근입니다. 넓이는 두 변의 곱을 2로 나눈 값입니다.',[pos('밑변 (cm)',3),pos('높이 (cm)',4)],(a,b)=>[fmt(Math.hypot(a,b))+' cm',{'넓이':fmt(a*b/2)+' ㎠','둘레':fmt(a+b+Math.hypot(a,b))+' cm'}],'피타고라스 대각선');
 category='금융·사업';
 add('vat','부가세 계산기','공급가액에 세액을 더한 합계','세액 = 공급가액 × 입력 세율 ÷ 100. 세액은 원 단위로 반올림하며 실제 거래의 세율을 직접 입력합니다.',[cash('공급가액',100000),rate('세율',10)],(a,b)=>[won(a+Math.round(a*b/100)),{'공급가액':won(a),'부가세':won(a*b/100)}],'부가가치세 VAT 세금');
 add('vat-reverse','부가세 역산','세금 포함 금액에서 공급가액 분리','합계 ÷ (1 + 세율 ÷ 100)을 원 단위로 반올림합니다. 합계에서 공급가액을 빼면 세액입니다.',[cash('합계',110000),rate('세율',10)],(a,b)=>{const x=Math.round(a*100/(100+b));return [won(x),{'공급가액':won(x),'부가세':won(a-x),'합계':won(a)}]},'부가가치세 VAT');
 add('margin','판매 마진율','원가와 수수료를 뺀 판매 잔액','잔액 = 판매가 − 원가 − 반올림한 수수료. 잔액을 판매가로 나눠 마진율을 구합니다. 배송비와 세금은 별도입니다.',[int('판매가 (원)',35000),cash('원가',19000),rate('수수료율',5)],(a,b,c)=>{const fee=Math.round(a*c/100),x=a-b-fee;return [pct(x/a*100),{'수수료':won(fee),'판매 잔액':won(x)},x>=0?x/a:null]},'쇼핑몰 순이익');
 add('break-even','손익분기점','고정비를 회수하기 위한 판매 수량','고정비 ÷ (개당 판매가 − 개당 변동비)를 올림합니다. 공헌이익이 양수여야 합니다.',[cash('고정비',2000000),cash('개당 판매가',25000),cash('개당 변동비',13000)],(a,b,c)=>{if(b<=c)fail('판매가가 변동비보다 커야 합니다.');const q=Math.ceil(a/(b-c));return [fmt(q)+'개',{'매출':won(q*b),'개당 공헌이익':won(b-c)}]},'BEP');
 add('deposit','예금 이자','일정 기간 예치한 돈의 세전 단리 이자','원금 × 연이율 ÷ 100 × 개월 수 ÷ 12. 일수 차이와 세금, 수수료는 제외합니다.',[cash('예금액',10000000),n('연이율 (%)',3.5,0,1000),int('기간 (개월)',12,1,1200)],(a,b,c)=>[won(a*b*c/1200),{'원금':won(a),'세전 만기액':won(a+a*b*c/1200)}],'저축 단리');
 add('savings','적금 이자','매달 같은 금액을 넣는 적금 만기액','매월 초 납입, 월 단위 단리로 가정합니다. 이자 = 월 납입액 × 월 이율 × 개월 수 × (개월 수 + 1) ÷ 2. 세전 금액입니다.',[cash('월 납입액',300000),rate('연이율',4),int('기간 (개월)',12,1,1200)],(a,b,c)=>{const x=a*b*c*(c+1)/2400;return [won(a*c+x),{'납입 원금':won(a*c),'세전 이자':won(x)},null,()=>[
  ['개월','누적 원금','누적 이자','세전 합계'],...Array.from({length:c},(_,i)=>{const m=i+1,v=a*b*m*(m+1)/2400;return [m,a*m,v,a*m+v]})
 ]]});
 add('compound','복리 계산기','원금을 재투자했을 때의 미래 금액','원금 × (1 + 연이율 ÷ 100)의 기간 거듭제곱. 연 1회 복리이며 추가 납입과 세금은 제외합니다.',[cash('원금',5000000),rate('연이율',5),int('기간 (년)',10,1,100)],(a,b,c)=>{const x=a*(1+b/100)**c;return [won(x),{'원금':won(a),'누적 이자':won(x-a),'단리와 차이':won(x-a-a*b*c/100)},x?1-a/x:null,()=>[
  ['연차','기초 잔액','연 이자','기말 잔액'],...Array.from({length:c},(_,i)=>{const v=a*(1+b/100)**i;return [i+1,v,v*b/100,a*(1+b/100)**(i+1)]})
 ]]});
 add('loan','대출 상환 계산기','원리금균등·원금균등·만기일시 상환 방식 비교','월 이율 = 연이율 ÷ 1,200. 원리금균등 월액은 원금 × 월 이율 ÷ (1 − (1 + 월 이율)의 −개월 수 제곱)입니다. 원금균등은 원금을 매달 같은 금액으로 나누고, 만기일시는 마지막 달에 원금을 갚습니다. 이자는 매월 시작 시 잔액 기준입니다. 고정금리, 거치기간·수수료 없음, 반올림 전 금액을 합산합니다.',[int('대출 원금 (원)',100000000),rate('연이율',4),int('기간 (개월)',240,1,1200),choice('상환 방식',['원리금균등','원금균등','만기일시'])],(a,b,c,mode)=>{
  const r=b/1200,p=r?a*r/-Math.expm1(-c*Math.log1p(r)):a/c;
  const equal=mode==='원리금균등',bullet=mode==='만기일시';
  const interest=equal?Math.max(0,p*c-a):bullet?a*r*c:a*r*(c+1)/2;
  const first=equal?p:a*r+(bullet&&c>1?0:bullet?a:a/c);
  const last=equal?p:(bullet?a:a/c)*(1+r);
  return [won(first),{'첫 달 원금':won(first-a*r),'첫 달 이자':won(a*r),'마지막 달 납입액':won(last),'총 이자':won(interest),'총 상환액':won(a+interest)},a/(a+interest),()=>{
   let balance=a;
   const rows=Array.from({length:c},(_,i)=>{
    const fee=balance*r,principal=i===c-1?balance:equal?p-fee:bullet?0:a/c;
    balance=Math.max(0,balance-principal);
    return [i+1,principal+fee,principal,fee,balance]
   });
   return [['회차','납입액','상환 원금','이자','남은 원금'],...rows]
  }]
 },'월 상환 이자 주택담보 원금균등 원리금균등 만기일시 주담대');
 add('target-price','목표 판매가','목표 마진을 확보하는 최소 판매가','원가 ÷ (1 − 목표 마진율 − 수수료율)을 올림합니다. 두 비율 모두 판매가 기준입니다.',[cash('원가',15000),rate('목표 마진율',30),rate('수수료율',5)],(a,b,c)=>{if(b+c>=100)fail('마진율과 수수료율의 합은 100% 미만이어야 합니다.');return [won(Math.ceil(a*100/(100-b-c))),{'원가 비중':pct(100-b-c)}]});
 add('hourly','시간급 환산','월 수입을 실작업 시간으로 나눈 값','월 수입 ÷ 월 작업 시간. 근로 수당 및 법정 임금 계산과는 별개의 단순 환산입니다.',[cash('월 수입',3000000),pos('작업 시간',160)],(a,b)=>[won(a/b),{'8시간 환산':won(a*8/b)}],'시급 월급');
 category='날짜·시간';
 add('days','디데이 계산기','기준일에서 목표일까지 남은 날짜','두 달력 날짜의 차이를 구합니다. 같은 날은 D-Day, 이전 날짜는 D+로 표시합니다.',[date('기준일'),date('목표일',100)],(a,b)=>{const x=(Date.parse(b)-Date.parse(a))/day;return [x===0?'D-Day':x>0?'D−'+x:'D+'+(-x),{'두 날짜 포함':fmt(Math.abs(x)+1)+'일','기간':Math.floor(Math.abs(x)/7)+'주 '+Math.abs(x)%7+'일'}]},'D-day 날짜 차이 기념일');
 add('add-days','날짜 더하기','기준일에서 며칠 전이나 후의 날짜','기준일은 0일입니다. 당일을 1일로 세는 100일 기념일은 99를 더합니다.',[date('기준일'),int('더할 일수',99,-1000000,1000000)],(a,b)=>{const t=Date.parse(a)+day*b;if(t<Date.parse('1000-01-01')||t>Date.parse('9999-12-31'))fail('계산 결과가 지원 범위를 벗어납니다.');return [iso(t),{'요일':'일월화수목금토'[new Date(t).getUTCDay()]+'요일'}]});
 add('weekdays','평일 수','두 날짜 사이의 월요일부터 금요일까지','시작일과 종료일을 모두 포함하고 토·일만 제외합니다. 공휴일은 별도로 빼야 합니다.',[date('시작일'),date('종료일',30)],(a,b)=>{if(a>b)fail('종료일을 시작일 이후로 선택하세요.');const d=(Date.parse(b)-Date.parse(a))/day+1;let v=Math.floor(d/7)*5;for(let i=0;i<d%7;i++)if((new Date(a).getUTCDay()+i+6)%7<5)v++;return [fmt(v)+'일',{'전체':fmt(d)+'일','주말':fmt(d-v)+'일'}]},'근무일 영업일');
 add('age','만 나이','생년월일과 기준일로 지난 생일 수 계산','기준 연도에서 출생 연도를 빼고 생일 전이면 1을 뺍니다. 2월 29일생은 평년에 3월 1일을 기준으로 계산합니다.',[{...date('생년월일'),value:'1995-03-01'},date('기준일')],(a,b)=>{if(a>b)fail('생년월일을 확인하세요.');const y=+b.slice(0,4)-Number(a.slice(0,4));return ['만 '+(y-(a.slice(5)>b.slice(5)?1:0))+'세',{'연도 차이':y+'년'}]});
 add('shift','근무시간','출퇴근 시각에서 휴게시간 빼기','종료 시각이 더 이르면 다음 날로 계산합니다. 시작과 종료가 같으면 0시간입니다.',[{label:'시작 시각',type:'time',value:'09:00'},{label:'종료 시각',type:'time',value:'18:00'},int('휴게시간 (분)',60,0,1440)],(a,b,c)=>{const toMin=s=>Number(s.slice(0,2))*60+Number(s.slice(3)),v=(toMin(b)-toMin(a)+1440)%1440;if(c>v)fail('휴게시간이 전체 시간보다 깁니다.');return [duration(v-c),{'전체 시간':duration(v),'실작업 분':fmt(v-c)+'분'}]});
 add('work','업무 절감 시간','반복 업무 자동화로 매달 아끼는 시간','(기존 시간 − 변경 후 시간) × 월 작업 횟수 ÷ 60. 연간 값은 같은 빈도로 12개월을 가정합니다.',[n('기존 소요 시간 (분)',45),n('변경 후 시간 (분)',10),int('월 작업 횟수',30,0)],(a,b,c)=>{const x=(a-b)*c;return [fmt(Math.abs(x)/60,3)+'시간 '+(x<0?'증가':'절감'),{'회당 차이':fmt(a-b)+'분',[x<0?'연간 증가':'연간 절감']:fmt(Math.abs(x)/5)+'시간'}]});
 add('labor','작업비','분 단위 작업 시간을 비용으로 환산','작업 시간(분) ÷ 60 × 시간당 단가. 최종 금액은 원 단위 반올림입니다.',[n('작업 시간 (분)',90),cash('시간당 단가',30000)],(a,b)=>[won(a*b/60),{'작업 시간':duration(a)}]);
 add('time','시간 변환','분을 시간과 분으로 바꾸기','60분을 1시간으로 환산하고 나머지를 분으로 표시합니다.',[int('총 분',145,0)],a=>[duration(a),{'초':fmt(a*60)+'초','소수 시간':fmt(a/60)+'시간'}]);
 add('playback','배속 재생 시간','강의와 영상 시청 시간 비교','원래 재생 시간 ÷ 재생 배속. 중간에 멈추는 시간은 제외합니다.',[n('재생 시간 (분)',90),n('배속',1.5,.01,100)],(a,b)=>[duration(a/b),{[b<1?'늘어난 시간':'줄어든 시간']:fmt(Math.abs(a-a/b),2)+'분'}],'강의 유튜브');
 category='단위·공간';
 function units(id,name,about,units,v,from,to,keywords){
  const keys=Object.keys(units);
  add(id,name,about,'기준 단위로 바꾼 뒤 대상 단위의 배율로 나눕니다. '+(id==='area'?'1평은 400/121㎡로 환산합니다.':id==='files'?'MB는 1,000,000바이트, MiB는 1,048,576바이트입니다.':'같은 수량의 다른 단위 값도 함께 표시합니다.'),[n('변환할 값',v),choice('현재 단위',keys,from),choice('변환 단위',keys,to)],(a,b,c)=>{
   const convert=k=>fmt(a*units[b]/units[k])+' '+k;
   return [convert(c),Object.fromEntries(keys.filter(k=>k!==c).map(k=>[k,fmt(a*units[b]/units[k])]))]
  },keywords)
 }
 units('area','평수 계산기','제곱미터와 평, 토지 면적 단위 환산',{'㎡':1,'평':400/121,'ha':10000,'㎢':1e6,'ft²':.09290304},84,'㎡','평','아파트 면적 변환 평형 제곱미터 m2');
 units('length','길이 변환','인치, 피트, 센티미터와 거리 환산',{mm:.001,cm:.01,m:1,km:1000,'인치':.0254,'피트':.3048,'야드':.9144,'마일':1609.344},27,'인치','cm','inch 센치 미터');
 units('mass','무게 변환','그램, 킬로그램, 파운드 환산',{mg:.001,g:1,kg:1000,'톤':1e6,'파운드':453.59237,'온스':28.349523125},5,'kg','파운드','질량 그램 lb');
 units('volume','부피 변환','리터, 세제곱미터, 미국 갤런 환산',{mL:1,L:1000,'㎥':1e6,'미국 갤런':3785.411784,'미국 액량온스':29.5735295625},2,'L','mL','용량 리터');
 units('speed','속도 변환','시속과 초속, 노트 변환',{'km/h':1,'m/s':3.6,mph:1.609344,'노트':1.852},100,'km/h','m/s','시속 초속');
 units('files','파일 크기 변환','MB와 MiB, 데이터 크기 환산',{B:1,KB:1e3,MB:1e6,GB:1e9,KiB:1024,MiB:1048576,GiB:1073741824},5,'MB','MiB','바이트 용량');
 add('temperature','온도 변환','섭씨·화씨·켈빈을 한 번에','화씨 = 섭씨 × 1.8 + 32, 켈빈 = 섭씨 + 273.15. 절대영도 아래는 제외합니다.',[signed('온도',25),choice('현재 단위',['℃','℉','K'])],(a,u)=>{
 const x=u==='℃'?a:u==='℉'?(a-32)/1.8:a-273.15;if(x< -273.1500001)fail('절대영도 이상을 입력하세요.');
 const r={'섭씨':fmt(x)+' ℃','화씨':fmt(x*1.8+32)+' ℉','켈빈':fmt(Math.max(0,x+273.15))+' K'};return [u==='℃'?r.화씨:r.섭씨,r]
 });
 add('room','직사각형 면적','방 가로와 세로로 면적과 평수 계산','넓이 = 가로 × 세로, 둘레 = (가로 + 세로) × 2. 평수는 ㎡에 0.3025를 곱합니다.',[pos('가로 (m)',4.2),pos('세로 (m)',3.6)],(a,b)=>[fmt(a*b)+' ㎡',{'평수':fmt(a*b*.3025)+'평','둘레':fmt((a+b)*2)+' m'}]);
 add('circle','원 넓이','반지름으로 면적과 원주 계산','원의 넓이 = π × 반지름², 원주 = 2 × π × 반지름.',[pos('반지름 (cm)',5)],a=>[fmt(Math.PI*a*a)+' ㎠',{'원주':fmt(Math.PI*2*a)+' cm','지름':fmt(a*2)+' cm'}]);
 add('box','상자 부피','가로, 세로, 높이로 내부 용량 확인','내부 치수를 곱해 ㎤를 구합니다. 1,000㎤는 1L입니다.',[pos('가로 (cm)',40),pos('세로 (cm)',30),pos('높이 (cm)',20)],(a,b,c)=>[fmt(a*b*c/1000)+' L',{'부피':fmt(a*b*c)+' ㎤'}]);
 add('tile','타일 수량','여유분을 포함한 타일 장수와 박스 수','시공 면적을 한 장의 면적으로 나누고 여유분을 더해 올림합니다. 줄눈과 절단 배치는 따로 확인하세요.',[pos('면적 (㎡)',18),pos('가로 (mm)',600),pos('세로 (mm)',600),rate('여유분',10),int('박스당 장수',4)],(a,b,c,d,e)=>{const k=Math.ceil(a*10000*(100+d)/(b*c));return [fmt(k)+'장',{'필요한 박스':fmt(Math.ceil(k/e))+'박스','한 장의 면적':fmt(b*c/1e6)+' ㎡'}]});
 add('scale','축척 계산기','도면 길이를 실제 거리로 환산','도면 길이(mm) × 축척 분모 ÷ 1,000 = 실제 길이(m).',[n('도면 길이 (mm)',80),int('축척 분모',100)],(a,b)=>[fmt(a*b/1000)+' m',{'축척':'1 : '+fmt(b),'실제 길이':fmt(a*b)+' mm'}],'설계 지도');
 category='이동·여행';
 add('fuel','주유비 계산기','거리·연비·유가로 예상 기름값 계산','주행거리 ÷ 연비 × 리터당 가격. 주차비와 통행료는 제외합니다.',[n('편도 거리 (km)',180),pos('연비 (km/L)',12),cash('리터당 가격',1650),choice('운행',['편도','왕복'],'왕복')],(a,b,c,d)=>{const km=a*(d==='왕복'?2:1);return [won(km/b*c),{'주행거리':fmt(km)+' km','사용 연료':fmt(km/b,2)+' L'}]},'유류비 교통비');
 add('efficiency','연비 계산기','실측 주행거리와 사용 연료로 계산','주행거리 ÷ 사용 연료량. 주유 전후 기준을 동일하게 맞춰 입력하세요.',[pos('거리 (km)',520),pos('사용 연료 (L)',40)],(a,b)=>[fmt(a/b,3)+' km/L',{'100km당 소비':fmt(b/a*100,3)+' L'}]);
 add('travel','이동 시간','평균 속도와 휴식 시간을 반영한 소요 시간','거리 ÷ 평균 속도 × 60 + 휴식 시간. 분 단위로 올림합니다.',[n('거리 (km)',240),pos('평균 속도 (km/h)',80),n('휴식 (분)',20)],(a,b,c)=>[duration(Math.ceil(a/b*60+c)),{'이동만':fmt(a/b*60,2)+'분'}]);
 add('pace','러닝 페이스','거리와 완주 기록으로 1km당 시간 계산','전체 초를 거리로 나눠 1km당 초를 구하고 가장 가까운 초로 반올림합니다.',[pos('거리 (km)',5),int('기록 (분)',28,0),int('추가 초',30,0,59)],(a,b,c)=>{const sec=b*60+c;if(!sec)fail('기록을 입력하세요.');const r=Math.round(sec/a);return [Math.floor(r/60)+'분 '+r%60+'초 / km',{'평균 속도':fmt(3600*a/sec,2)+' km/h'}]});
 add('exchange','환율 계산기','직접 입력한 환율과 수수료로 여행 경비 환산','외화 금액 × 외화 1단위당 원화 가격 × (1 + 수수료율). 예시 환율이며 실시간 시세가 아닙니다.',[n('외화 금액',100),pos('1단위당 원화 (원)',1300),rate('수수료율',1)],(a,b,c)=>[won(a*b*(100+c)/100),{'환산 원금':won(a*b),'수수료':won(a*b*c/100)}],'환전 달러 엔화');
 add('trip','여행 예산','숙박·교통·식비를 합산한 인당 경비','숙박은 일행 전체의 1박 금액, 교통비는 인당 왕복 총액, 식비는 인당 하루 금액입니다. 여행 일수는 숙박 수 + 1로 계산합니다.',[int('인원',3),int('숙박 수',2,0),cash('숙소 1박',150000),cash('인당 교통비',50000),cash('인당 하루 식비',40000)],(a,b,c,d,e)=>{const total=b*c+a*(d+e*(b+1));return [won(total/a),{'전체 예산':won(total),'총 숙박비':won(b*c),'인당 식비':won(e*(b+1))}]});
 category='콘텐츠·IT';
 add('aspect','사진 비율 계산기','이미지 비율을 유지할 새 높이 계산','원본 높이 × 변경 가로 ÷ 원본 가로를 가장 가까운 픽셀로 반올림합니다.',[int('원본 가로 (px)',1920),int('원본 세로 (px)',1080),int('변경 가로 (px)',886)],(a,b,c)=>{let x=a,y=b;while(y)[x,y]=[y,x%y];return [fmt(c)+' × '+fmt(Math.max(1,Math.round(b*c/a)))+' px',{'화면비':a/x+' : '+b/x,'확대율':pct(c/a*100)}]},'썸네일 리사이즈');
 add('print','인쇄 크기','픽셀 수와 해상도에 맞는 인쇄 규격','픽셀 ÷ PPI × 25.4 = 길이(mm). 인쇄 여백은 포함하지 않습니다.',[int('가로 (px)',2480),int('세로 (px)',3508),int('해상도 (PPI)',300)],(a,b,c)=>[fmt(a/c*25.4,2)+' × '+fmt(b/c*25.4,2)+' mm',{'가로':fmt(a/c,2)+'인치','세로':fmt(b/c,2)+'인치'}]);
 add('text','글자 수·읽는 시간','공백 제외 글자, 단어, UTF-8 바이트 세기','유니코드 코드 포인트를 세고 공백 제외 글자 수를 읽기 속도로 나눕니다. 입력한 글은 공유 주소에 포함하지 않습니다.',[text('내용','오늘의 기록을 한 줄로 남겨 보세요.'),int('분당 글자 수',500)],(s,a)=>{const v=Array.from(s.replace(/\s/g,'')).length;return [fmt(v)+'자',{'공백 포함':fmt(Array.from(s).length)+'자','어절':s.trim()?fmt(s.trim().split(/\s+/).length):'0','UTF-8':fmt(new Blob([s]).size)+' B','예상 시간':fmt(Math.ceil(v/a*60))+'초'}]},'원고 분량 블로그 글자수');
 add('fee','원고료 계산기','글자 수와 기준 단가로 원고료 산출','글자 수 ÷ 기준 글자 수 × 단가. 구간 올림 없이 비례 계산 후 반올림합니다.',[int('글자 수',2300,0),int('기준 글자 수',1000),cash('기준 단가',50000)],(a,b,c)=>[won(a/b*c),{'글자당':fmt(c/b)+'원'}]);
 for(const [id,name,all,part] of [['ctr','클릭률','노출','클릭'],['conversion','전환율','방문','전환']]){
  add(id,name,all+' 대비 '+part+' 비율',part+' 수 ÷ '+all+' 수 × 100. 같은 기간의 집계를 입력합니다.',[int(all+' 수',2000),int(part+' 수',80,0)],(a,b)=>[pct(b/a*100),{[all+' 수']:fmt(a),[part+' 수']:fmt(b)},b<=a?b/a:null],id)
 }
 add('roas','광고 수익률','광고비 대비 발생한 매출 비율','광고 매출 ÷ 광고비 × 100. 원가와 기타 비용을 빼지 않은 매출 기준입니다.',[int('광고비 (원)',500000),cash('광고 매출',1800000)],(a,b)=>[pct(b/a*100),{'광고비 1원당 매출':fmt(b/a)+'원'}],'ROAS 마케팅');
 add('download','다운로드 시간','용량과 전송 속도로 대기 시간 예상','파일 크기(MB) × 8 ÷ 속도(Mbps). 전송 오버헤드를 제외하고 초 단위로 올림합니다.',[n('파일 크기 (MB)',1500),pos('속도 (Mbps)',100)],(a,b)=>{const sec=Math.ceil(a*8/b);return [duration(Math.floor(sec/60))+' '+sec%60+'초',{'초당 전송량':fmt(b/8)+' MB/s'}]});
 add('clipboard','복사 용량 계산기','블로그 붙여넣기 전 내장 사진 크기 예측','사진 한 장당 바이트 수를 3으로 나눠 올린 뒤 4를 곱해 Base64 크기를 구합니다. HTML과 일반 텍스트를 더한 예상치로 실제 원고는 글 작업실의 점검에서 확인하세요.',[n('평균 사진 크기 (KB)',800),int('내장 사진 수',4,0),n('글과 서식 합계 (KB)',40)],(a,b,c)=>{const size=b*(4*Math.ceil(a*1000/3)+23)+c*1000;return [fmt(size/1e6,3)+' MB',{'권장 4.5 MB':size>4500000?'용량 줄이기 권장':'범위 이내','사진 제외 시':fmt(c)+' KB'},Math.min(1,size/4500000)]},'5MB 네이버 용량');
 return items
}
function solveCalc(tool,values){
 const args=tool.fields.map((f,i)=>{
  const raw=values[i];
  if(raw==null||!String(raw).trim())throw Error(f.label+' 값을 입력하세요.');
  if(f.type==='number'){
   const x=Number(raw);
   if(!Number.isFinite(x)||x<f.min||x>f.max||f.step===1&&!Number.isSafeInteger(x))throw Error(f.label+' 값을 확인하세요. '+(f.step===1?'정수만 입력 가능합니다. ':'')+(f.min>0?'0보다 큰 값이 필요합니다.':f.min===0?'음수는 사용할 수 없습니다.':''));
   return x
  }
  if(f.options&&!f.options.includes(raw))throw Error('목록에서 선택하세요.');
  if(f.type==='date'&&(!/^\d{4}-\d{2}-\d{2}$/.test(raw)||raw<f.min||raw>f.max||!Number.isFinite(Date.parse(raw))||new Date(raw).toISOString().slice(0,10)!==raw))throw Error('날짜를 확인하세요.');
  if(f.type==='time'&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(raw))throw Error('시각을 확인하세요.');
  return raw
 });
 const result=tool.solve(...args);
 if([result[0],...Object.values(result[1])].some(v=>/[∞]|NaN|Infinity/.test(v)))throw Error('계산 가능한 범위를 확인하세요.');
 return result
}
function calcField(f,value){
 const input=document.createElement(f.options?'select':f.type==='textarea'?'textarea':'input');
 if(f.options)for(const s of f.options)input.add(new Option(s,s));
 else if(f.type!=='textarea'){
  input.type=f.type;
  for(const key of ['min','max','step'])if(f[key]!=null)input[key]=f[key];
 }
 input.setAttribute('aria-label',f.label);input.required=true;input.value=value;return input
}
if(typeof module!=='undefined')module.exports={makeCatalog,solveCalc};
