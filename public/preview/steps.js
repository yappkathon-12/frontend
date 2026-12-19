'use strict'
const scenes=[
 ['landing','처음 방문','트리 만들기 → 닉네임 입력','/'],
 ['invite','초대 링크','참여하기 → 닉네임 입력 → 자동 배정','/t/[code]'],
 ['start','닉네임 입력','2~10자 입력 후 시작하기','/start?next='],
 ['new','트리 만들기','이름과 날짜 선택 → 초대 링크 발급','/new'],
 ['ornament','내 오너먼트','배정된 장식 확인 → 시간표 작성','/trees/[id]/ornament'],
 ['plan','빈 타임테이블','일정 추가 → 시간과 제목 입력','/trees/[id]/plan'],
 ['confirm','시간표 확정','일정 편집 → 확정하면 친구에게 공개','/trees/[id]/plan'],
 ['home','트리 홈','다음 내 일정에서 기록 남기기','/trees/[id]'],
 ['table','타임테이블','친구별 일정 보기 · 내 일정 기록하기','/trees/[id]'],
 ['record','기록 작성','사진이나 글을 남기고 트리에 걸기','/trees/[id]/items/[itemId]/record'],
 ['added','오너먼트가 달린 순간','새 빨간 구슬 누르기 → 기록과 댓글','/trees/[id]'],
 ['detail','기록 상세와 댓글','내 기록 수정·삭제 · 댓글 남기기','/trees/[id]/records/[recordId]'],
 ['last','마지막 일정','마지막 기록을 남기면 별이 켜져요','/trees/[id]/items/[itemId]/record'],
 ['star','전원 완주','별 확인 → 내 장식을 지우면 별이 꺼져요','/trees/[id]'],
 ['closed','다음 날 회고','읽기 전용 · 트리 PNG 저장과 링크 공유','/trees/[id]'],
 ['full','만석인 초대','8명 · 참여 버튼 대신 안내','/t/[code]'],
 ['invalid','잘못된 초대','초대 링크 다시 확인','/t/[code]'],
 ['expired','종료된 초대','신규 참여 불가','/t/[code]'],
 ['draft','미확정 홈','내 시간표는 나만 볼 수 있어요','/trees/[id]'],
 ['empty','기록이 없는 트리','예정된 일정에 첫 기록 남기기','/trees/[id]'],
 ['duplicate','같은 시각의 일정','시각을 바꿔서 저장','/trees/[id]/plan'],
 ['limit','일정 10개','더 추가할 수 없어요','/trees/[id]/plan'],
 ['blank','사진과 글이 없는 기록','등록 비활성 · 건너뛰면 장식 없음','/trees/[id]/items/[itemId]/record'],
 ['friend','친구의 시간표','친구의 기록은 보기만 가능','/trees/[id]'],
 ['unknown','친구의 비공개 시간표','확정하지 않은 일정은 보이지 않아요','/trees/[id]'],
 ['again','다시 방문','내가 참여한 트리 → 홈 직행','/'],
 ['return','참여한 초대 링크','닉네임을 다시 묻지 않고 홈으로 이동','/t/[code]'],
 ['addPolicy','확정 뒤 일정 추가','미정 · 허용과 제한 비교','/trees/[id]/plan'],
 ['starPolicy','미확정 멤버와 별','미정 · 포함과 제외 비교','/trees/[id]'],
 ['live','친구의 새 기록','미리보기에서 친구의 기록 도착 재현','/trees/[id]'],
 ['friends','친구 목록','친구의 진행 상황을 누르면 시간표가 열려요','/trees/[id]']
]
const sceneInfo=()=>scenes.find(s=>s[0]===scene)||scenes[7]
const storageKey='merry-us-storyboard-1'
let library={nick:'',rooms:{}},nick='',todo='new',editId='',inviteStatus='',pendingCode='',realFlow=false,previewed=false,liveArrived=false
try{library=JSON.parse(localStorage.getItem(storageKey))||library}catch{}
function persist(){if(D.sample||!D.code)return;library.rooms[D.code]=D;library.nick=me().name
 try{localStorage.setItem(storageKey,JSON.stringify(library))}catch{toast('브라우저 저장 공간이 부족해 이 탭에서만 볼 수 있어요.')}}
function footer(){
 const idx=scenes.findIndex(s=>s[0]===scene),extra=scene==='star'||lit()&&!D.closed?'midnight':scene==='live'&&!liveArrived?'simulate':''
 return `<footer class="foot">${b('board',i('list')+'스토리보드 · 화면 선택')}<span class="row">${extra?b(extra,extra==='midnight'?'자정으로 이동':'친구 기록 도착','scenario'):`<small>${D.sample?'예시 데이터':'로컬 시안'}</small>`}${b('prev',i('back'),'mini','aria-label="이전 장면" '+(idx<1?'disabled':''))}${b('next',i('right'),'mini','aria-label="다음 장면" '+(idx===scenes.length-1?'disabled':''))}</span></footer>`
}
function board(){
 const curr=sceneInfo()
 modal('board','스토리보드',`<p class="muted">시안용 예시예요. 각 장면을 누르면 해당 상태부터 체험할 수 있어요.</p><div class="route"><b>${curr[1]}</b><code>${curr[3]}</code><p>${curr[2]}</p></div>${scenes.map(([key,title,tip],j)=>`${{0:'<h3>시작부터 회고까지</h3>',15:'<h3>예외와 다시 방문</h3>',27:'<h3>정책 비교와 실시간 예시</h3>'}[j]||''}${b('scene:'+key,`<span class="seq">${String(j+1).padStart(2,'0')}</span><span class="fill"><b>${title}</b><small>${tip}</small></span>`+i(key===curr[0]?'check':'right'),'jump '+(key===curr[0]?'current':''))}`).join('')}<p class="muted">모든 시각은 한국 시간 기준이에요. 실제 친구 초대, 서버 저장, 실시간 통신은 연결하지 않았어요.</p>`)
}
function go(view,step=view){scene=step;paint(view)}
function boot(){
 if(location.search==='?compare'||location.hash==='#compare'){compare();return}
 history.scrollRestoration='manual'
 if(history.state?.merry){restoreFrame(history.state);return}
 initial=true;loadScene(decodeURIComponent(location.hash.slice(1))||'home');initial=false;remember(true)
}
function loadScene(k){
 const nextStart=k.startsWith('start?next=')?k.slice(11):''
 if(nextStart)k='start'
 flow=uid();clearTimeout(toTimer);$('#toast').className='';$('#toast').textContent=''
 dismiss();D=seed();scene=k;member=0;cur='';photo='';draftText='';fresh='';ignite=false;returnTo='home';todo='new';nick='하루';editId='';inviteStatus='';joinCode='';policyAdd=null;policyStar=null;realFlow=false;originPlan='home';previewed=false;liveArrived=false
 if(k.startsWith('t/')){openInvite(k.slice(2));return}
 if(k==='board'){scene='home';paint('home');board();return}
 if(k==='landing'||k==='again'){nick=k==='landing'?'':library.nick||'하루';realFlow=k==='landing';go('landing',k);return}
 if(['invite','full','invalid','expired'].includes(k)){nick='';inviteStatus=k;todo='join';go('invite',k);return}
 if(k==='start'||k==='new'){if(k==='start'){nick='';if(nextStart.startsWith('/t/')){todo='join';inviteStatus='invite'}}go(k);return}
 if(k==='ornament'){D.members=[{name:nick,shape:0,confirmed:false,items:[]}];go('ornament');return}
 if(['plan','confirm','draft','duplicate','limit','empty'].includes(k)){
    me().confirmed=k==='empty';me().items=k==='plan'?[]:[blank('14:00','성수 카페에서 책 읽기'),blank('19:00','크리스마스 영화 보기')]
    if(k==='limit')me().items=Array.from({length:10},(_,j)=>blank((10+j)+':00',['늦잠 자기','브런치 만들기','책 읽기','산책하기','카페 가기','선물 고르기','쿠키 굽기','친구에게 전화','저녁 먹기','영화 보기'][j]))
    if(k==='empty'){D.members=[me()];paint('home');return}
    if(k==='draft'){paint('home');return}
    paint('plan');if(k==='duplicate'){openItem();$('#itTitle').value='쇼핑하기';$('#hh').value='14';$('#mm').value='00';checkItem()}return
 }
 if(k==='unknown'){D.members[2].confirmed=false;D.members[2].items=[];member=2;paint('table');return}
 if(k==='friend'){member=1;paint('table');return}
 if(k==='addPolicy'){paint('plan');return}
 if(['last','star','starPolicy','closed'].includes(k)){
   for(const [j,m] of D.members.entries())for(const a of m.items)if(a.status==='planned'&&(k!=='last'||a.id!=='a03')){
    a.status='done';a.rec={text:j===2?'바람도 잔잔하고 길가 조명이 정말 예뻤다.':a.id==='a02'?'매년 봐도 재미있는 장면에서 또 웃었어.':'올해도 수고했어. 내년에는 같이 눈을 보러 가자!',slot:freeSlot(),comments:[]}
   }
   if(k==='starPolicy'){D.members.push({name:'하늘',shape:4,confirmed:false,items:[]})}
   if(k==='closed')D.closed=true
   if(k==='star')ignite=true
 }
 if(['record','blank','last'].includes(k)){cur=nextItem().id;if(k==='last')draftText='올해도 잘 보냈어. 내년에는 같이 첫눈을 보자!';if(k==='record')draftText='오늘은 엔딩 크레딧이 끝날 때까지 천천히 봤어.';paint('record');return}
 if(k==='added'){let a=nextItem();a.status='done';a.rec={text:'엔딩 크레딧이 끝날 때까지 천천히 봤어.',slot:freeSlot(),comments:[]};fresh=a.id}
 if(k==='detail'){paint('home');detail('a00');return}
 if(k==='share'){D.closed=true;paint('home');sharing();return}
 if(!scenes.some(s=>s[0]===k))scene='home'
 if(k==='friends'){scene='home';paint('home');showFriends();return}
 paint(k==='table'?k:'home')
}
function previewLink(){return location.href.split('#')[0]+'#t/'+D.code}
function openInvite(code){
 let existing=library.rooms[code]
 if(existing){D=existing;nick=me().name;go('home','return');return}
 let shared
 try{shared=JSON.parse(localStorage.getItem('merry-invite-'+code))}catch{}
 inviteStatus=code==='SNOW1225'?'invite':shared?(shared.closed?'expired':shared.count>=8?'full':'invite'):'invalid'
 if(shared){D.name=shared.name;D.date=shared.date;D.code=code}
 todo='join';nick=library.nick;go('invite',inviteStatus)
}
addEventListener('popstate',boot)
function solo(name,shape=0){return {name,shape,confirmed:false,items:[]}}
function startJoin(){
 const friendList=D.members.slice(1)
 for(let m of friendList)for(let a of m.items)if(a.rec)a.rec.comments=a.rec.comments.filter(c=>c.u!==0)
 D.members=[solo(nick),...friendList];D.sample=false;realFlow=true;capture();go('ornament')
}
function pageTitle(t,s=''){return `<div class="room-title"><h1>${t}</h1>${s?' <p class="intro">'+s+'</p>':''}</div>`}
const formBtn=(t,off=false)=>`<button class="btn" ${off?'disabled':''} type="submit">${t}</button>`
function other(){
 if(V==='landing'){
  const rooms=Object.values(library.rooms).reverse()
  if(nick&&!rooms.some(r=>r.code==='SNOW1225'))rooms.push(seed())
  return [`<div class="nav welcome">${logo}${b('scene:invite',i('link')+'초대받은 화면','textbtn preview-link')}</div>`,
  `<div class="welcomeTitle"><h1>각자의 하루를<br>한 그루에 담아요</h1><p class="intro">크리스마스에 하고 싶은 일을 정해 보세요.<br>기록을 남길 때마다 친구들과 나눈 트리에<br class="tiny"> 오너먼트가 하나씩 걸려요.</p>${b('make',i('plus')+'트리 만들기','btn')}</div>
  <section class="mytrees"><h2>내가 참여한 트리</h2>${nick&&rooms.length?rooms.map(r=>b('room:'+r.code,`<span class="thumb"></span><span class="fill"><b>${esc(r.name)}</b><small>12월 ${r.date}일 · ${r.members.length}명${r.sample?' · 예시':''}${r.closed?' · 읽기 전용':''}</small></span>`+i('right'),'roomrow')).join(''):'<p class="hint">참여한 트리가 여기에 모여요.</p>'}</section>`,true,false]
 }
 if(V==='invite'){
  const invalid=inviteStatus==='invalid',full=inviteStatus==='full',expired=inviteStatus==='expired'
  return [nav('landing','처음으로'),`<div class="join"><div class="envelope">${i('tree')}</div>${invalid?'<h1>초대 링크를 확인해 주세요</h1><p class="intro">이 링크로는 트리를 찾을 수 없어요.</p>':`<h1>${esc(D.name)}</h1><p class="intro">${date()} &nbsp; · &nbsp; ${full?8:3}명 참여 중</p>${full||expired?`<p class="notice">${full?'인원이 가득 찼어요':'종료된 트리예요'}</p>`:b('join','참여하기','btn')}`}</div>`,true,false]
 }
 if(V==='start')return [nav(todo==='join'?'backInvite':'landing','이전')+pageTitle('닉네임을 알려 주세요','친구들에게 이 이름으로 보여요.'),`<form id="nick" class="panelForm"><label class="field" for="nickname">닉네임</label><input autocomplete="off" id="nickname" name="nickname" minlength="2" maxlength="10" required placeholder="2~10자" value="${esc(nick)}"><p class="hint inline">${i('lock')}이 브라우저에서만 이어서 볼 수 있어요.</p>${formBtn('시작하기',nick.trim().length<2)}</form>`,false,false]
 if(V==='new')return [nav('landing','내 트리')+pageTitle('트리 만들기'),`<form id="create" class="panelForm"><label class="field" for="treeName">트리 이름</label><input id="treeName" name="treeName" placeholder="예) 우리끼리 크리스마스" required maxlength="20"><div class="count" id="nameCount">0 / 20</div><fieldset><legend>함께할 날짜</legend><div class="dates">${['24','25'].map(d=>`<label><input type="radio" required name="date" value="${d}"><span>12월 ${d}일 (${d==='24'?'목':'금'})</span></label>`).join('')}</div></fieldset><p class="hint">만든 뒤에는 이름과 날짜를 바꿀 수 없어요.</p>${formBtn('트리 만들기',true)}</form>`,false,false]
 if(V==='ornament')return [nav('home','트리 홈',b('invite',i('invite')+'친구 초대','invite'))+pageTitle('내 오너먼트','같은 트리에서 나만 쓰는 장식이에요.'),`<section class="ornPick"><div class="bigorn">${orn(me().shape)}</div><h2>${names[me().shape]}</h2>${b('pick','다른 장식 고르기','textbtn')}${b(previewed?'home':'plan',previewed?'트리로 돌아가기':'타임테이블 작성하기','btn')}</section>`,false,false]
 if(V==='plan'){
 const locked=me().confirmed&&policyAdd!==true,atLimit=items().length>=10
 return [nav('home','트리 홈',b('invite',i('invite')+'친구 초대','invite'))+pageTitle('내 타임테이블')+sub(),`<div class="planBody"><div class="between"><span class="inline muted">${i(me().confirmed?'users':'lock')}${me().confirmed?'친구들에게 공개 중':'확정 전까지 나만 볼 수 있어요'}</span><small>${items().length} / 10</small></div>
 ${items().length?items().map(a=>b('editItem:'+a.id,`<time>${a.time}</time><span class="fill"><strong>${esc(a.title)}</strong>${details(a)}</span>${i('edit')}`,'entry planItem full')).join(''):'<div class="examples"><small>입력 예시</small><p>14:00　성수 카페</p><p>16:00　마켓 구경</p><p>19:00　저녁</p><p>21:00　트리 점등 보기</p></div>'}
 ${b(locked?'policyAdd':'add',i('plus')+(atLimit?'일정은 10개까지 가능해요':'일정 추가'),'btn secondary gap',atLimit?'disabled':'')}
 ${me().confirmed?b('policyAdd','기획 미정 · 확정 뒤 추가 '+(policyAdd==null?'비교하기':policyAdd?'허용안':'제한안'),'decision'):''}
 ${b('confirm',me().confirmed?'트리 홈으로':'타임테이블 확정','btn gap',items().length?'':'disabled')}
 ${!me().confirmed&&items().length?'<p class="hint center">확정하면 친구들도 이 시간표를 볼 수 있어요.</p>':''}</div>`,false,true]
 }
}
function openItem(id=''){
 editId=id
 const a=id?getItem(id):blank('14:00','')
 let t=a.time
 if(!id){
 for(let j=0;j<24;j++){let opt=String((14+j)%24).padStart(2,'0')+':00';if(!items().some(x=>x.time===opt)){t=opt;break}}
 }
 const opts=(n,k,step=1)=>Array.from({length:n},(_,j)=>`<option ${+k===j*step?'selected':''}>${String(j*step).padStart(2,'0')}</option>`).join('')
 modal('item',id?'일정 수정':'일정 추가',`<form id="itemForm"><label class="field" for="hh">시작 시간 <small>10분 단위</small></label><div class="row"><select aria-label="시" id="hh">${opts(24,t.slice(0,2))}</select>시<select aria-label="분" id="mm">${opts(6,t.slice(3),10)}</select>분</div><p id="timeError" role="alert"></p><label class="field" for="itTitle">할 일</label><input id="itTitle" maxlength="20" required placeholder="일정 제목 1~20자" value="${esc(a.title)}"><label class="field" for="place">장소 <small>선택</small></label><input id="place" placeholder="어디에서 하나요?" value="${esc(a.place)}"><label class="field" for="memo">메모 <small>선택 · 50자 이내</small></label><input id="memo" maxlength="50" placeholder="기억할 내용" value="${esc(a.memo)}">${formBtn('저장하기',!id)}${id?b('removeItem','일정 삭제','skip danger full',me().confirmed&&items().length===1?'disabled':''):''}${id&&me().confirmed&&items().length===1?'<p class="hint center">확정한 시간표에는 한 개 이상의 일정이 필요해요.</p>':''}</form>`)
}
function checkItem(){
 const t=$('#hh').value+':'+$('#mm').value,dup=items().some(a=>a.id!==editId&&a.time===t)
 $('#timeError').textContent=dup?'같은 시간에 일정이 있어요. 다른 시간을 골라 주세요.':''
 $('#itemForm .btn').disabled=dup||!$('#itTitle').value.trim()
 return !dup&&$('#itTitle').value.trim()?t:null
}
document.addEventListener('input',e=>{
 const f=e.target.form;if(!f)return
 if(f.id==='nick')f.querySelector('.btn').disabled=f.elements.nickname.value.trim().length<2
 if(f.id==='create'){const v=f.elements.treeName.value;$('#nameCount').textContent=v.length+' / 20';f.querySelector('.btn').disabled=!v.trim()||!f.elements.date.value}
 if(f.id==='itemForm')checkItem()
})
function submit(f){
 if(f.id==='nick'){
 nick=f.elements.nickname.value.trim();if(nick.length<2||nick.length>10)return
 library.nick=nick;try{localStorage.setItem(storageKey,JSON.stringify(library))}catch{}
 if(todo==='join')startJoin();else go('new')
 }else if(f.id==='create'){
 const name=f.elements.treeName.value.trim(),day=f.elements.date.value
 if(!name||!['24','25'].includes(day))return
 D={code:uid(),date:day,name,members:[solo(nick)],closed:false,sample:false};capture();go('ornament');sharing(true)
 }else if(f.id==='itemForm'&&!D.closed){
 let time=checkItem();if(!time||(!editId&&(items().length>=10||me().confirmed&&policyAdd!==true)))return
 let it=editId?getItem(editId):blank(time,'');Object.assign(it,{time,title:$('#itTitle').value.trim(),place:$('#place').value.trim(),memo:$('#memo').value.trim()});if(!editId)items().push(it)
 items().sort((a,b)=>a.time.localeCompare(b.time));capture();go('plan','confirm')
 }
}
function sharing(created=false){
 try{localStorage.setItem('merry-invite-'+D.code,JSON.stringify({name:D.name,date:D.date,count:D.members.length,closed:D.closed}))}catch{}
 modal('invitePanel',D.closed?'트리 공유하기':created?'트리를 만들었어요':'친구 초대',`<div class="sharePreview"><div class="thumb"></div><div class="col"><b>${esc(D.name)}</b><small>${D.closed?'오너먼트 '+records().length+'개':date()+' · '+D.members.length+'명 참여 중'}</small></div></div><label class="field" for="codebox">${D.closed?'멤버 전용 링크':'초대 링크'}</label><input readonly id="codebox" value="${esc(previewLink())}"><p class="hint" id="shareHint" role="status">로컬 시안용 링크예요. 이 브라우저에서만 열려요.</p><div class="shareActions">${b('copy',i('link')+'링크 복사','btn secondary')}${b('native',i('share')+'공유하기','btn secondary')}</div>${created?b('close','내 오너먼트 확인','btn gap'):''}`)
}
async function copyLink(){
 const input=$('#codebox')
 try{await navigator.clipboard.writeText(input.value);$('#shareHint').textContent='링크를 복사했어요.'}
 catch{input.focus();input.select();$('#shareHint').textContent='선택한 주소를 복사해 주세요.'}
}
async function imageExport(){
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1410
 const ctx=canvas.getContext('2d'),img=async src=>{let pic=new Image();pic.src=src;await pic.decode();return pic}
 const svgImg=async svg=>img('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg))
 try{
 await document.fonts.ready
 ctx.fillStyle='#fffcf5';ctx.fillRect(0,0,1200,1410)
 const art=await img('/preview/assets/night.png');ctx.drawImage(art,0,0,1200,1200)
 const bulbs=await svgImg(lights().replace('<svg ','<svg width="1200" height="1200" '));ctx.drawImage(bulbs,0,0,1200,1200)
 const topper=await svgImg(star(lit()).replace('<svg ','<svg width="150" height="150" '));ctx.drawImage(topper,528,93,144,144)
 const icons=await img('/preview/assets/ornaments.png'),w=icons.width/2,h=icons.height/2
 for(const el of document.querySelectorAll('.art .hang')){
 const shape=D.members[owner(el.dataset.act.split(':')[1])].shape
 const s=12*parseFloat(el.style.getPropertyValue('--sz')||10)
 ctx.filter=shape>3?'hue-rotate(150deg)':'none';ctx.drawImage(icons,shape%2*w,Math.floor(shape%4/2)*h,w,h,12*parseFloat(el.style.getPropertyValue('--x'))-s/2,12*parseFloat(el.style.getPropertyValue('--y'))-s/2,s,s)
 }
 ctx.filter='none';ctx.fillStyle='#fff6cf';ctx.font='56px L';ctx.fillText('Merry Us',52,85)
 ctx.fillStyle='#163c32';ctx.font='bold 54px P';ctx.textAlign='center';ctx.fillText(D.name,600,1294,1090);ctx.font='36px P';ctx.fillText(date()+'   ·   오너먼트 '+records().length+'개',600,1362)
 let a=document.createElement('a');a.download='Merry-Us-12'+D.date+'.png';a.href=canvas.toDataURL('image/png');a.click()
 }catch{toast('이미지를 만들지 못했어요. 로컬 웹에서 다시 시도해 주세요.')}
}
function action(a,id,el){
 switch(a){
 case 'board':board();break
 case 'prev':case 'next':{let s=scenes[scenes.findIndex(r=>r[0]===scene)+(a==='prev'?-1:1)];if(s)loadScene(s[0]);break}
 case 'scene':loadScene(id);break
 case 'landing':nick=library.nick||(!realFlow&&D?.members?.[0]?.name)||'';go('landing',nick?'again':'landing');break
 case 'room':D=library.rooms[id]||seed();nick=me().name;go('home');break
 case 'make':todo='new';go(nick?'new':'start');break
 case 'join':if(inviteStatus==='invite'){todo='join';if(nick)startJoin();else go('start')}break
 case 'backInvite':go('invite');break
 case 'ornChange':previewed=true;go('ornament');break
 case 'pick':modal('pick','장식 고르기',`<p class="muted">친구가 먼저 고른 조합은 선택할 수 없어요.</p><div class="choices">${names.map((n,k)=>{let used=D.members.slice(1).some(m=>m.shape===k);return b('choose:'+k,orn(k)+`<span>${n}</span><small>${used?'사용 중':me().shape===k?'내 장식':'선택 가능'}</small>`,me().shape===k?'chosen':'',used?'disabled':'')}).join('')}</div>`);break
 case 'choose':if(!D.closed&&!D.members.slice(1).some(m=>m.shape===+id)){me().shape=+id;capture();paint('ornament')}break
 case 'plan':go('plan',me().confirmed?'addPolicy':items().length?'confirm':'plan');break
 case 'confirm':if(!D.closed&&items().length){me().confirmed=true;capture();go('home');if(!records().length)toast('시간표를 확정했어요. 첫 기록을 남겨 보세요.')}break
 case 'editItem':case 'add':if(!D.closed)openItem(id);break
 case 'removeItem':if(!D.closed&&(!me().confirmed||items().length>1))modal('ask','일정을 지울까요?',`<p>${esc(getItem(editId).title)}${getItem(editId).rec?'의 기록과 장식도 사라져요.':' 일정을 삭제해요.'}</p><div class="row">${b('editItem:'+editId,'취소','btn secondary')}${b('removeItemNow','삭제하기','btn')}</div>`);break
 case 'removeItemNow':if(!D.closed&&(!me().confirmed||items().length>1)){me().items=items().filter(t=>t.id!==editId);capture();go('plan',items().length?'confirm':'plan')}break
 case 'policyAdd':modal('policy','기획 미정 · 확정 후 추가',`<p>기능 명세는 확정 뒤에도 추가할 수 있다고 적었지만 미결정 목록에 같은 항목이 남아 있어요. 비교할 시안을 고르세요.</p>${b('addOption:yes','추가 허용 · 완주 다시 계산','btn gap')}${b('addOption:no','추가 제한 · 수정과 삭제만','btn secondary gap')}`);break
 case 'addOption':policyAdd=id==='yes';paint('plan');if(policyAdd)openItem();else toast('추가 제한안을 보고 있어요.');break
 case 'starPolicy':modal('policy','기획 미정 · 미확정 멤버',`<p>계산식에는 전원이 확정해야 한다고 되어 있어요. 미확정 멤버를 뺄지는 아직 논의 중이에요.</p>${b('starOption:no','미확정 멤버 포함 · 별 꺼짐','btn gap')}${b('starOption:yes','미확정 멤버 제외 · 별 켜짐','btn secondary gap')}`);break
 case 'starOption':policyStar=id==='yes';ignite=lit();paint('home');break
 case 'share':case 'invite':sharing();break
 case 'copy':copyLink();break
 case 'native':if(navigator.share){navigator.share({url:previewLink(),title:D.name,text:D.closed?D.name+' · 오너먼트 '+records().length+'개':D.name+'에 초대해요.'}).catch(e=>{if(e.name!=='AbortError')$('#shareHint').textContent='이 브라우저에서는 링크 복사를 이용해 주세요.'})}else $('#shareHint').textContent='이 브라우저에서는 링크 복사를 이용해 주세요.';break
 case 'download':imageExport();break
 case 'midnight':D.closed=true;go('home','closed');break
 case 'simulate':{let friend=D.members[2],t=friend?.items.find(x=>x.status==='planned');if(t){t.rec={text:'골목마다 작은 불빛이 반짝여.',slot:freeSlot(),comments:[]};t.status='done';fresh=t.id;liveArrived=true;ignite=lit();paint('home');toast('겨울님이 밤 산책 기록을 남겼어요.')}break}
 }
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!sheet.open){if(V==='record')$('[data-act="backRecord"]')?.click();else if(V!=='home')$('.back')?.click()}
 if(e.key==='Escape'&&sheet.open)e.stopPropagation()
})

function fitKeyboard(){
 const vv=window.visualViewport;if(!vv)return
 document.documentElement.style.setProperty('--visual',vv.height+'px')
 document.documentElement.style.setProperty('--kb',Math.max(0,innerHeight-vv.height-vv.offsetTop)+'px')
 if(sheet.open&&sheet.contains(document.activeElement)&&document.activeElement.matches('input,textarea,select'))document.activeElement.scrollIntoView({block:'nearest'})
}
window.visualViewport?.addEventListener('resize',fitKeyboard)
fitKeyboard()
function compare(){
 document.body.className='review'
 const here=location.href.split(/[?#]/)[0]
 app.className='';app.innerHTML=`<div class="reviewHead">${logo}<span>우리끼리 크리스마스 · 같은 예시 방, 오너먼트 9개</span><a href="${esc(here)}#home">스토리보드 열기 ↗</a></div><div class="framesWrap"><div class="frames"><figure><figcaption>PC  ·  1440 × 900</figcaption><iframe title="PC 1440px" src="${esc(here)}#home" width="1440" height="900"></iframe></figure><figure><figcaption>모바일  ·  360 × 800</figcaption><iframe title="모바일 360px" src="${esc(here)}#home" width="360" height="800"></iframe></figure></div></div>`
 const resize=()=>{const ratio=document.documentElement.clientWidth/1900,small=innerWidth<800;$('.frames').style.transform='scale('+ratio+')';$('.framesWrap').toggleAttribute('data-small',small);$('.framesWrap').style.height=(small?3570:975)*ratio+'px'}
 resize();addEventListener('resize',resize)
}

let initial=false,restoring=false,replacing=false,flow='',layerStart='',memoryRooms=new Map()
function openRecord(){
 const a=getItem(cur)
 if(!a||D.closed||owner(cur)!==0)return
 modal('compose',a.rec?'기록 수정':'기록 남기기',`<div class="event"><time>${a.time}</time><span>${esc(a.title)}</span></div>${details(a)}${record()[1]}`)
}
function closeLayer(){
 const kind=dialog
 if(kind==='friends'&&!history.state?.backLayer){dismiss();remember(true);return}
 if(kind==='compose'||kind==='detail'||kind==='friends'){
  if(history.state?.backLayer){history.back();return}
  dismiss();scene=V;remember(true);return
 }
 dismiss()
}
function snapshot(){
 const layer=['detail','compose','friends'].includes(dialog)?dialog:''
 return {merry:true,view:V,scene,flow,member,cur,layer,returnTo,nick,todo,inviteStatus,policyAdd,policyStar,realFlow,previewed,liveArrived,draftText:layer==='compose'?draftText:'',y:scrollY,listY:$('.events')?.scrollTop||0,code:D.code}
}
function remember(force=false){
 if(restoring||initial||!D||!V)return
 const f=snapshot(),old=history.state
 memoryRooms.set(flow,D)
 try{sessionStorage.setItem('mu-frame-'+flow,JSON.stringify(D))}catch{}
 if(f.layer==='compose')try{if(photo)sessionStorage.setItem('mu-photo-'+flow+cur,photo);else sessionStorage.removeItem('mu-photo-'+flow+cur)}catch{}
 const same=old?.flow===flow&&old?.view===V&&old?.member===member&&old?.layer===f.layer&&(!f.layer||old?.cur===cur)&&old?.code===D.code&&old?.scene===scene
 f.backLayer=!!f.layer&&(same?old.backLayer:!force&&old?.flow===flow)
 let k=f.layer==='friends'?'friends':f.layer==='detail'?'detail':f.layer==='compose'?(['last','blank'].includes(scene)?scene:'record'):scene
 if(V==='start')k='start?next='+(todo==='join'?'/t/'+D.code:'/new')
 if(V==='invite'&&location.hash.startsWith('#t/'))k='t/'+D.code
 if(scene==='return'&&location.hash.startsWith('#t/'))k='t/'+D.code
 try{history[force||replacing||same?'replaceState':'pushState'](f,'','#'+k)}catch{}
}
function restoreFrame(f){
 let data=memoryRooms.get(f.flow)
 try{data=data||JSON.parse(sessionStorage.getItem('mu-frame-'+f.flow))}catch{}
 if(!data||data.code!==f.code)data=library.rooms[f.code]||seed()
 restoring=true;dismiss();D=data;flow=f.flow;V=f.view;scene=f.scene;member=f.member;cur=f.cur;returnTo=f.returnTo;nick=f.nick;todo=f.todo;inviteStatus=f.inviteStatus;policyAdd=f.policyAdd;policyStar=f.policyStar;realFlow=f.realFlow;previewed=f.previewed;liveArrived=f.liveArrived;draftText=f.draftText;fresh='';ignite=false
 if(!D.members[member])member=0
 if(D.closed&&['plan','ornament'].includes(V))V='home'
 paint(V,false);window.scrollTo(0,f.y||0);if($('.events'))$('.events').scrollTop=f.listY||0
 if(!f.layer&&f.focus){let target=Array.from(app.querySelectorAll('[data-act]')).find(x=>x.dataset.act===f.focus);target?.focus({preventScroll:true})}
 if(f.layer==='friends')showFriends()
 else if(f.layer==='compose'&&!D.closed&&getItem(cur)){
  photo=getItem(cur).rec?.photo||'';try{photo=sessionStorage.getItem('mu-photo-'+flow+cur)||photo}catch{}
  openRecord()
 }else if(f.layer==='detail'&&getItem(cur)?.rec)detail(cur)
 else if(f.scene==='duplicate'&&V==='plan'){openItem();$('#itTitle').value='쇼핑하기';$('#hh').value='14';checkItem()}
 restoring=false
}
document.addEventListener('click',e=>{
 if(!history.state?.merry||restoring)return
 const active=e.target.closest('[data-act]');if(!active)return
 const old=history.state;old.y=scrollY;old.listY=$('.events')?.scrollTop||0;old.focus=active.dataset.act
 try{history.replaceState(old,'')}catch{}
},true)
document.addEventListener('input',e=>{if(dialog==='compose'&&e.target.id==='body')remember(true)})
window.addEventListener('pagehide',()=>{if(history.state?.merry&&D&&V&&!restoring){let old=history.state;old.y=scrollY;old.listY=$('.events')?.scrollTop||0;history.replaceState(old,'')}})


boot()
