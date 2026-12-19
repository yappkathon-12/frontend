'use strict'
const $=s=>document.querySelector(s),app=$('#app'),sheet=$('#sheet')
const paths={
 plus:'M5 12h14M12 5v14',check:'m4 12 5 5L20 6',back:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',down:'m5 9 7 7 7-7',close:'M5 5l14 14M5 19 19 5',home:'M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3Z',calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M7 3v4M17 3v4M3 10h18M7 14h2m3 0h2m-7 3h2',users:'M3 20v-2q0-5 6-5t6 5v2M9 11a4 4 0 1 1 .01 0M16 4q6 3 0 7M17 14q4 1 4 6',invite:'M2 20q0-6 7-6t7 6M9 11a4 4 0 1 1 .01 0M16 9h6m-3-3v6',edit:'M14 5 18 9M5 14 16.6 2.6a1.6 1.6 0 0 1 2.3 0l2.5 2.5a1.6 1.6 0 0 1 0 2.3L10 19l-6 1ZM13 21h8',tree:'m12 2-6 8h3l-5 6h4l-5 4h18l-5-4h4l-5-6h3zM12 20v2',clock:'M12 21a9 9 0 1 1 .01 0M12 7v5l3.5 2',ok:'M12 22a10 10 0 1 1 .01 0M7.5 12l3 3 6-6',save:'M12 3v12m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3',photo:'M3 6h4l2-3h6l2 3h4q1 0 1 2v11q0 1-2 1H4q-2 0-2-1V8q0-2 1-2ZM12 17a4 4 0 1 1 .01 0',send:'M21 3 3 10l8 3 3 8 7-18ZM11 13 21 3',link:'M9 15l6-6M7 10l-2 2a5 5 0 0 0 7 7l2-2M17 14l2-2a5 5 0 0 0-7-7l-2 2',share:'M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2',list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',pin:'M12 22s-7-8-7-13a7 7 0 1 1 14 0c0 5-7 13-7 13M12 11.5a2.5 2.5 0 1 1 .01 0',lock:'M7 10V7a5 5 0 1 1 10 0v3M4 10h16v11H4zM12 14v3',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',more:'M5 12h.1M12 12h.1M19 12h.1'}
const i=k=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const b=(act,text,cls='',extras='')=>`<button type="button" data-act="${act}" class="${cls}" ${extras}>${text}</button>`
const logo=`<span class="logo">Merry Us<svg viewBox="0 0 30 32" fill="currentColor" aria-hidden="true"><path d="M12 1Q12 13 23 14Q12 15 12 28Q10 16 1 14Q11 13 12 1M25 0Q25 6 30 6Q25 7 25 13Q24 7 19 6Q24 6 25 0"/></svg></span>`
const orn=n=>`<span aria-hidden="true" class="orn" style="--pos:${n%2*100}% ${Math.floor(n%4/2)*100}%;--h:${n>3?150:0}deg"></span>`
const names=['빨간 눈꽃 구슬','금빛 종','진저브레드 쿠키','하늘색 장갑','초록 눈꽃 구슬','푸른 종','민트 쿠키','분홍 장갑']
const pos=[[49,27],[38,40],[59,37],[51,50],[30,54],[69,52],[42,63],[23,66],[62,65],[78,65],[34,76],[70,76],[52,75],[57,58],[44,47],[52,39],[36,70],[64,44],[27,72],[47,56]]
const starPath='M50 4L64 34 97 38 73 61 79 94 50 78 21 94 27 61 3 38 36 34Z'
function star(on){return `<svg viewBox="-8 -8 116 116" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${on?'<path class="rays" d="M50-7v-15M85 14l11-13M105 69l15 6M15 14 4 1M-5 69l-15 6M50 96v15" stroke="#ffe29c" stroke-width="4" stroke-linecap="round"/>':''}<path d="${starPath}" fill="${on?'#ffdb58':'#2a466e'}" stroke="${on?'#fff2a9':'#cad5dd'}" stroke-width="4.5" stroke-linejoin="round"/><path d="M50 8 50 54 37 36ZM50 54 93 39 72 60ZM50 54 76 89 50 76ZM50 54 25 89 29 60ZM50 54 8 40 38 36Z" fill="${on?'#f5a91f':'#7088a6'}"/><path d="m39 36 11-26 1 33-4 6Z" fill="${on?'#fff3b1':'#9fb3c9'}"/></svg>`}
function lights(){
 let w=''
 for(const [x1,y1,x2,y2,d,n] of [[38,29,62,28,8,10],[31,38,69,39,13,14],[23,50,76,49,14,19],[17,62,83,61,15,24],[22,72,80,73,11,21]]){
   w+=`<path d="M${x1} ${y1} Q${(x1+x2)/2} ${(y1+y2)/2+d} ${x2} ${y2}" fill="none" stroke="#d8b565" stroke-width=".2" opacity=".83"/>`
   for(let j=0;j<=n;j++){let t=j/n,x=x1+(x2-x1)*t,y=y1+(y2-y1)*t+2*t*(1-t)*d
     w+=`<circle cx="${x}" cy="${y}" r=".97" fill="#ffad21" opacity=".12"/><circle cx="${x}" cy="${y}" r="${j%3===0?.5:.39}" fill="${j%2?'#ffe789':'#fff4c1'}"/>`
   }
 }return `<svg class="fairy" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${w}</svg>`
}
let D,V,scene='home',member=0,cur='',fresh='',ignite=false,photo='',draftText='',toTimer,returnTo='home',dialog='',previewMode='',joinCode='',originPlan='home',policyAdd=null,policyStar=null
let uid=()=>Math.random().toString(36).slice(2,10).toUpperCase()
const blank=(time,title,id=uid())=>({time,title,id,status:'planned',memo:'',place:''})
function seed(){
 let slot=0
 let cards=[
 ['하루',0,[['10:00','동네 빵집에서 슈톨렌 사기','오픈 시간에 갔더니 아직 따뜻했어. 반쪽은 내일 아침에 커피랑 먹어야지.'],['14:00','한강 따라 산책하기','바람이 꽤 찼는데 산책 나온 강아지들이 다 빨간 옷을 입었어.'],['19:00','크리스마스 영화 보기'],['21:30','올해의 나에게 편지 쓰기']]],
 ['모카',1,[['09:30','늦은 아침 만들기','처음으로 성공한 수플레 팬케이크!'],['15:00','작은 책방 들르기','올해 마지막 책을 샀어.'],['18:00','혼자서도 근사한 저녁','접시까지 꺼내서 파스타 한 그릇.']]],
 ['겨울',3,[['11:00','창가에서 커피 한 잔','햇볕이 따뜻해서 한 시간이나 앉아 있었어.'],['16:00','눈사람 만들기','단추 대신 솔방울을 달아 줬어.'],['20:00','밤 산책하기']]],
 ['루돌',2,[['10:30','아침 러닝','평소보다 1km 더 뛰었다!'],['13:00','쿠키 굽기','친구들 생각하면서 한 판 구웠어.'],['17:30','레코드 가게 가기','skip']]]]
 let members=cards.map(([name,shape,list],m)=>({name,shape,confirmed:true,items:list.map(([t,k,s],j)=>{
 let a=blank(t,k,'a'+m+j);if(s==='skip')a.status='skipped';else if(s){a.status='done';a.rec={text:s,slot:[0,6,1,4,8,2,7,3,5][slot++],comments:j?[]:[{u:(m+1)%4,text:['다음엔 내 것도 하나 부탁해!','대단해. 비법도 공유해 줘!','나도 따뜻한 커피 마시러 가야지.','이 날씨에 러닝이라니!'][m]}]}}return a
 })}))
 return {name:'우리끼리 크리스마스',date:'25',code:'SNOW1225',members,closed:false,sample:true}
}
const me=()=>D.members[0],items=()=>me().items, nextItem=()=>items().find(a=>a.status==='planned'), records=()=>D.members.flatMap((m,u)=>m.items.filter(a=>a.rec).map(a=>({...a,u}))).sort((a,b)=>a.rec.slot-b.rec.slot),getItem=id=>D.members.flatMap(m=>m.items).find(it=>it.id===id), owner=id=>D.members.findIndex(m=>m.items.some(x=>x.id===id))
const done=m=>m.confirmed&&m.items.length>0&&!m.items.some(x=>x.status==='planned')
const lit=()=>D.members.some(done)&&D.members.every(m=>done(m)||(policyStar===true&&!m.confirmed))
const date=()=>`12월 ${D.date}일 (${D.date==='25'?'금':'목'})`
const sub=()=>`<div class="sub"><span class="inline">${i('calendar')}${date()}</span><span class="divider"></span>${b('friends',i('users')+D.members.length+'명'+i('right'),'inline peopleLink','aria-label="친구 목록 '+D.members.length+'명"')}</div>`
const nav=(act='landing',name='내 트리',right='')=>`<nav class="nav">${b(act,i('back')+name,'back')}${logo}${right}</nav>`
function placements(n){
 if(n<=pos.length)return pos
 const out=[];for(let j=0;j<10;j++){const count=4+j,t=j/9,w=12+t*52;for(let l=0;l<count;l++)out.push([50-w/2+l*w/(count-1),26+t*51])}return out
}
function scenery(show=true){
 const all=show?records():[],spots=placements(Math.max(all.length,(all.at(-1)?.rec.slot??-1)+1)),on=show&&lit()
 return `<section class="scenery" aria-label="${show?'공유 트리 · 오너먼트 '+all.length+'개':'크리스마스 풍경'}"><div class="art"><img class="night" src="/preview/assets/night.png" alt="눈 내린 마을에서 곰과 펭귄이 올려다보는 전나무">${lights()}
 ${show?b('star',star(on),'topstar '+(on?'lit ':'')+(ignite?'ignite':''),'aria-label="'+(on?'전원 완주, 별이 켜졌어요':'별이 켜지는 조건 보기')+'"'):'<div class="topstar lit">'+star(true)+'</div>'}
 ${all.map(a=>{const [x,y]=spots[a.rec.slot],m=D.members[a.u];return b('detail:'+a.id,orn(m.shape),'hang '+(fresh===a.id?'fresh':''),`style="--x:${x}%;--y:${y}%;--tilt:${(a.rec.slot*7)%19-9}deg;${spots!==pos?'--sz:5.2%;':all.length>13?'--sz:8%;':''}" aria-label="${esc(m.name+' · '+a.title)}" title="${esc(m.name+' · '+a.title)}"`)}).join('')}</div>${logo}</section>`
}
function showFriends(){
 modal('friends','함께 꾸미는 친구들',`<span class="total">오너먼트 <b>${records().length}개</b></span>${!records().length?'<p class="hint">첫 기록을 남기면 트리에 장식이 걸려요.</p>':''}<div class="people">${D.members.map((m,j)=>b('table:'+j,orn(m.shape)+`<span class="fill">${esc(m.name)}${!j?' <span class="small">(나)</span>':''}</span>${done(m)?'<span class="done">'+i('ok')+'완주</span>':''}<span class="amount">${m.confirmed?'<b>'+m.items.filter(x=>x.rec).length+'</b> / '+m.items.length:'미확정'}</span>`+i('right'),'person')).join('')}</div>`)
 remember()
}
function home(){
 let table=V==='table',m=me(),next=nextItem()
 let head=nav('landing','내 트리',D.closed?b('share',i('share')+'공유','invite'):b('invite',i('invite')+'친구 초대','invite'))+
 `<div class="room-title"><h1>${esc(D.name)}</h1>${sub()}</div>${banner()}<div class="tabs">${b('home',i('tree')+'트리',!table?'chosen':'','aria-pressed="'+!table+'"')}${b('table:0',i('clock')+'타임테이블',table?'chosen':'','aria-pressed="'+table+'"')}</div>`
 let main=D.closed?`<div class="next"><h2>${records().length}개의 기록을 모았어요</h2><p class="hint">트리의 장식을 눌러 그날의 이야기를 다시 보세요.</p>${b('download',i('save')+'트리 이미지 저장','btn save gap')}</div>`:!m.confirmed?`<div class="next"><h2>나만 볼 수 있는 시간표예요</h2><p class="hint">확정하면 친구들도 내 일정을 볼 수 있어요.</p>${b('plan','내 시간표 작성하기','btn gap')}</div>`:
 next?`<div class="next"><div class="kicker">다음 내 일정</div><div class="event"><time>${next.time}</time><span>${esc(next.title)}</span></div>${b('record:'+next.id,i('edit')+'기록 남기기','btn')}</div>`:
 `<div class="next"><h2>${lit()?'모두 완주했어요!':'내 일정을 모두 마쳤어요'}</h2><p class="hint">${lit()?'트리 꼭대기에 우리만의 별이 켜졌어요.':'친구들의 오너먼트를 눌러 오늘의 이야기를 살펴보세요.'}</p>${b('table:0','내 타임테이블 보기','btn secondary gap')}</div>`

 if(scene==='starPolicy')head+=b('starPolicy','기획 미정 · 미확정 멤버 '+(policyStar===null?'별 조건 비교':policyStar?'제외안':'포함안'),'decision')

 return [head,table?timetable():main,true,true]
}
function banner(){return D.closed?`<aside>${i('lock')}읽기 전용 · 12월 ${+D.date+1}일 00:00부터${b('download',i('save')+'저장')}</aside>`:!me().confirmed?`<aside>${i('clock')}타임테이블을 확정해 주세요${b('plan','작성하기')}</aside>`:''}
function timetable(){
 const m=D.members[member],mine=member===0,write=mine&&!D.closed
 let html=`<div class="memberTabs">${D.members.map((p,u)=>b('table:'+u,orn(p.shape)+esc(p.name)+(u?'':' (나)'),u===member?'chosen':'','aria-pressed="'+(u===member)+'"')).join('')}</div>`
 if(!m.confirmed&&!mine)return html+'<p class="empty">아직 시간표를 확정하지 않았어요.</p>'
 return html+`<div class="between"><h2>${mine?'내':esc(m.name)+'의'} 일정</h2>${write?b('plan',i('edit')+'일정 편집','textbtn'):''}</div>${!m.confirmed?'<p class="hint">확정 전 · 나만 볼 수 있어요.</p>':''}<div class="events">${m.items.map(a=>`<div class="entry"><time>${a.time}</time><div class="fill"><strong>${esc(a.title)}</strong>${details(a)}<div class="status ${a.status}">${{planned:'예정',done:'완료',skipped:'건너뜀'}[a.status]}</div></div>${a.rec?b('detail:'+a.id,'기록 보기'+i('right'),'textbtn'):write&&m.confirmed?b('record:'+a.id,'기록 남기기','little'):''}</div>`).join('')||'<p class="empty">아직 등록한 일정이 없어요.</p>'}</div>${write?b('ornChange',orn(m.shape)+'내 오너먼트 변경','textbtn'):''}`
}
const details=a=>`${a.place?'<p class="muted">'+esc(a.place)+'</p>':''}${a.memo?'<p class="muted">'+esc(a.memo)+'</p>':''}`
function record(){
 const a=getItem(cur),edit=!!a.rec
 return [nav('backRecord',edit?'기록 상세':returnTo==='table'?'시간표':'트리 홈')+`<div class="room-title"><h1>${edit?'기록 수정':'기록 남기기'}</h1><div class="event"><time>${a.time}</time>${esc(a.title)}</div>${details(a)}</div>`,`<div class="recordForm"><p class="muted">사진 한 장이나 글 중 하나만 있어도 돼요.</p>
 <label class="upload" for="file" id="photoBox">${photoBox()}</label><input id="file" type="file" accept="image/*" class="sr"><div id="photoTools">${photo?b('removePic','사진 빼기','textbtn'):''}</div>
 <label class="field" for="body">오늘의 기록</label><textarea id="body" maxlength="300" rows="5" placeholder="지금 이 순간, 무엇을 기억하고 싶나요?">${esc(draftText)}</textarea><div class="count" id="bodyCount">${draftText.length} / 300</div>
 ${b('saveRecord',edit?'수정 저장하기':'트리에 걸기','btn',(!photo&&!draftText.trim()?'disabled':'')+' id="saveRec"')}
 ${!edit?b('skip','이 일정 건너뛰기','skip full'):''}</div>`,false,true]
}
const photoBox=()=>photo?`<img src="${photo}" alt="선택한 사진"><span>사진 변경</span>`:i('photo')+'사진 한 장 추가'
function detail(id){
 const a=getItem(id),u=owner(id); if(!a?.rec)return
 const m=D.members[u], own=u===0&&!D.closed,r=a.rec
 cur=id
 modal('detail',esc(a.title),`<div class="row byline">${orn(m.shape)}<b>${esc(m.name)}</b> <small>${date()} · ${a.time}</small></div>
 ${r.photo?`<img class="photo" src="${r.photo}" alt="${esc(a.title)} 기록 사진">`:''}<p class="bodytext">${esc(r.text)}</p>
 ${own?`<div class="tools">${b('record:'+id,'기록 수정','textbtn')}${b('deleteAsk','기록 삭제','textbtn danger')}</div>`:''}
 <section class="comments"><h3>댓글 ${r.comments.length}</h3>${r.comments.map((c,k)=>`<div class="comment"><div class="between"><b>${esc(D.members[c.u].name)}</b>${!c.u&&!D.closed?b('delComment:'+k,'삭제','textbtn danger'):''}</div><p>${esc(c.text)}</p></div>`).join('')||'<div class="muted">아직 댓글이 없어요.</div>'}
 ${D.closed?'<p class="muted">읽기 전용 · 댓글을 남길 수 없어요.</p>':`<form id="comment" class="row"><input aria-label="댓글" name="comment" placeholder="댓글 남기기 (최대 200자)" maxlength="200" required><button class="little" disabled>등록</button></form>`}</section>`)
}
function modal(type,title,body){
 dialog=type;sheet.className=type
 sheet.innerHTML=`<div class="dialogbody"><div class="dialoghead"><h2 id="sheetTitle">${title}</h2>${b('close',i('close'),'','aria-label="닫기"')}</div>${body}</div>`;if(!sheet.open)sheet.showModal();sheet.scrollTop=0;if(type==='compose'||type==='detail')remember()
}
function dismiss(){dialog='';if(sheet.open)sheet.close()}
function toast(t){let el=$('#toast');clearTimeout(toTimer);el.textContent=t;el.className='show';toTimer=setTimeout(()=>el.className='',2600)}
function freeSlot(){let n=0,s=records().map(a=>a.rec.slot);while(s.includes(n))n++;return n}
function paint(view,reset=true){
 if(view==='record'){paint('home');openRecord();return}
 dismiss();V=view
 const [head,body,show,real]=['home','table'].includes(V)?home():V==='record'?record():other()
 app.className=V+(show?' withart':'')
 app.innerHTML=`<header class="head">${head}</header>${V==='table'?'':scenery(real)}<article class="inside">${body}</article>${footer()}`
 if(reset)window.scrollTo(0,0)
 if(view==='table'&&!restoring&&reset)$('.memberTabs .chosen')?.scrollIntoView({block:'nearest',inline:'nearest'})
 fresh='';ignite=false;remember()
}
function capture(){try{if(!D.sample)persist()}catch{}}
function change(a,status){
 const was=lit(),edit=!!a.rec
 if(status==='done'){
 if(!photo&&!draftText.trim())return
 a.rec={text:draftText.trim(),photo,comments:a.rec?.comments||[],slot:a.rec?.slot??freeSlot()}
 if(!edit)fresh=a.id
 }else delete a.rec
 a.status=status;ignite=!was&&lit();const starOn=ignite
 scene=lit()?'star':status==='done'?'added':'home';capture();replacing=true;paint('home');replacing=false
 if(edit&&status==='done'){detail(a.id);return}
 toast(status==='planned'?'장식을 내리고 예정으로 되돌렸어요.':status==='skipped'?(starOn?'일정을 건너뛰고 모두 완주했어요.':'건너뛰었어요. 장식은 달리지 않아요.'):starOn?'전원 완주! 꼭대기 별이 켜졌어요.':'새 오너먼트가 걸렸어요!')
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');if(!el||el.disabled)return
 let [a,id]=el.dataset.act.split(':')
 if(a==='close'){closeLayer();return}
 if(a==='friends'){showFriends();return}
 if(a==='home'||a==='table'){const hold=V==='table'&&a==='table';member=Number(id||0);if(!['starPolicy','live','closed','draft','empty'].includes(scene))scene=(a==='table'&&member)?'friend':a;paint(a,!hold);return}
 if(a==='star'){modal('star','트리 꼭대기 별',`<p>${lit()?'모두 완주해서 별이 켜졌어요.':'모두의 시간표에서 예정된 일정이 사라지면 별이 켜져요. 건너뛴 일정도 완주에 포함돼요.'}</p>${D.members.some(m=>!m.confirmed)?'<p class="hint">기획 미정 · 미확정 멤버를 별 조건에 포함할지 논의 중이에요.</p>':''}`);return}
 if(a==='detail'){detail(id);return}
 if(a==='record'&&!D.closed&&owner(id)===0&&me().confirmed){
 cur=id;returnTo=V==='table'?'table':'home';draftText=getItem(id).rec?.text||'';photo=getItem(id).rec?.photo||'';scene='record';openRecord();return}
 if(a==='backRecord'){scene=returnTo;paint(returnTo);if(getItem(cur)?.rec)detail(cur);return}
 if(a==='removePic'){photo='';updatePhoto();remember(true);return}
 if(a==='saveRecord'&&!D.closed&&dialog==='compose'){change(getItem(cur),'done');return}
 if(a==='skip'&&!D.closed){change(getItem(cur),'skipped');return}
 if(a==='deleteAsk'){modal('ask','기록을 삭제할까요?',`<p>댓글과 오너먼트도 지워지고 이 일정은 예정으로 돌아가요.</p><div class="row">${b('detail:'+cur,'취소','btn secondary')}${b('deleteNow','삭제하기','btn')}</div>`);return}
 if(a==='deleteNow'&&!D.closed&&owner(cur)===0){dismiss();const elem=document.querySelector('[data-act="detail:'+cur+'"].hang');let item=getItem(cur);if(elem&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&V==='home'){elem.classList.add('removing');app.inert=true;setTimeout(()=>{app.inert=false;change(item,'planned')},340)}else change(item,'planned');return}
 if(a==='delComment'&&!D.closed){const c=getItem(cur).rec.comments;if(c[id].u===0)c.splice(+id,1);capture();detail(cur);return}
 action(a,id,el)
})
sheet.addEventListener('click',e=>{if(e.target===sheet)closeLayer()})
sheet.addEventListener('cancel',e=>{e.preventDefault();closeLayer()})
function updateRecord(){$('#saveRec').disabled=!photo&&!draftText.trim();$('#bodyCount').textContent=draftText.length+' / 300'}
function updatePhoto(){$('#photoBox').innerHTML=photoBox();$('#photoTools').innerHTML=photo?b('removePic','사진 빼기','textbtn'):'';$('#file').value='';updateRecord()}
document.addEventListener('input',e=>{
 if(e.target.id==='body'){draftText=e.target.value;updateRecord()}
 if(e.target.name==='comment')$('#comment button').disabled=!e.target.value.trim()
})
document.addEventListener('change',async e=>{
 if(e.target.id!=='file')return
 let f=e.target.files[0];if(!f)return
 const from=cur
 try{const pic=await createImageBitmap(f);let canvas=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(pic.width,pic.height));canvas.width=pic.width*scale;canvas.height=pic.height*scale;const g=canvas.getContext('2d');g.fillStyle='white';g.fillRect(0,0,canvas.width,canvas.height);g.drawImage(pic,0,0,canvas.width,canvas.height);pic.close()
 if(from===cur&&dialog==='compose'){photo=canvas.toDataURL('image/jpeg',.88);updatePhoto();remember(true)}}catch{toast('사진을 읽지 못했어요. 다른 사진을 골라 주세요.')}
})
document.addEventListener('submit',e=>{
 e.preventDefault();if(e.target.id==='comment'&&!D.closed){
 let text=e.target.elements.comment.value.trim();if(!text||text.length>200)return
 getItem(cur).rec.comments.push({u:0,text});capture();detail(cur);$('#comment input').focus();sheet.scrollTop=sheet.scrollHeight
 }else submit(e.target)
})
