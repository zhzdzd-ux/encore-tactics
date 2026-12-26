'use strict';
const L=Live, byId=id=>document.getElementById(id), app=byId('app'), modal=byId('modal');
const art=k=>window.pictureSource?window.pictureSource(k):window.gallery?.[k]||'art/'+k+'.webp';
function assignArt(img,k){
 const src=art(k);
 if(src)img.src=src;else img.dataset.art=k;
}
function image(k,alt='',cls='',lazy=false){
 const src=art(k);
 return '<img draggable="false" decoding="async" '+(lazy&&!window.gallery?'loading="lazy" ':'')+'class="'+cls+'" alt="'+alt+'" '+(src?'src="'+src+'"':'data-art="'+k+'"')+'>';
}
const jacket=c=>L.songs[c.id]?.jacket||Jackets.bySong[c.name], cover=(c,lazy=false)=>image(jacket(c).art,c.name+' 封面','',lazy);
const portrait=id=>image('face-'+id,L.roster[id].name);
const storageKey='encore-live-v3', blank=()=>({band:1,opponent:0,mode:'tour',decks:L.defaults.map(d=>[...d]),positions:{},tickets:4,owned:[],looks:{},memories:[],game:null,wins:0,best:0,sound:false,visuals:'full',format:'formation'});
let profile=blank();
try{
 const data=JSON.parse(localStorage.getItem(storageKey));
 if(data&&Number.isInteger(data.band)&&L.bands[data.band]&&['tour','quick'].includes(data.mode)){
   profile={...profile,...data};
   profile.decks=L.defaults.map((deck,i)=>L.validDeck(data.decks?.[i],i)?data.decks[i]:[...deck]);
   if(!Number.isInteger(profile.opponent)||!L.bands[profile.opponent]||profile.opponent===profile.band)profile.opponent=profile.band===0?1:0;
   profile.game=L.migrate(profile.game);
 }
}catch{}
let g=profile.game,screen='home',picked=null,aim=null,swapping=false,viewBand=profile.band,draft=[],timer=0,ctx=null,albumBand=String(profile.band),storageFailed=false,erasing=false;
function save(){if(!room&&g?.mode!=='duel')profile.game=g;try{localStorage.setItem(storageKey,JSON.stringify(profile))}catch{storageFailed=true}}
function note(txt){byId('notice').textContent=txt}
function beep(high=false){if(!profile.sound)return;try{
 ctx??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(()=>{});const now=ctx.currentTime;
 (high?[440,554,659]:[330,440]).forEach((freq,i)=>{const o=ctx.createOscillator(),v=ctx.createGain(),t=now+i*.065;o.type='sine';o.frequency.value=freq;o.connect(v);v.connect(ctx.destination);v.gain.setValueAtTime(.045,t);v.gain.exponentialRampToValueAtTime(.0001,t+.16);o.start(t);o.stop(t+.17)});
 }catch{}}
function soundLabel(){byId('soundBtn').textContent=profile.sound?'♪ 开':'♪ 关';byId('soundBtn').setAttribute('aria-label',profile.sound?'关闭音效':'开启音效')}
const bandClass=b=>'band-'+b+' '+(b?'blue':'red');
const arrow='<span aria-hidden="true">↗</span>';
function button(cmd,label,cls='',extra=''){return '<button class="'+cls+'" data-cmd="'+cmd+'" '+extra+'>'+label+'</button>'}
function modalShow(title,body){clearTimeout(timer);byId('modalTitle').textContent=title;byId('modalBody').innerHTML=body;if(!modal.open)modal.showModal()}
function clearPick(){picked=aim=null;swapping=false;erasing=false;showBench=false}
const stageLooks={base:['排练室',0],poster:['唱片海报',3],neon:['返场追光',5],artwork:['特别插画',3]};
const chosenPositions=b=>L.arrangeRoles(profile.positions[b]);
const pickedLook=id=>(g?.mode==='duel'?g.teams.flatMap(t=>t.units).find(u=>u.id===id)?.look:null)||profile.looks[id]||'base';
function stagePortrait(id,chosen=pickedLook(id)){
 const m=L.roster[id],song=L.bandTracks(m.band).find(c=>c.added&&c.owner===id)||L.bandTracks(m.band).find(c=>c.owner===id);
 const backing=(song.jacket||Jackets.bySong[song.name]).art;
 const illustration=chosen==='artwork'?(m.band<10?'mini-':'stage-')+id:(m.band<2?'portrait-':'face-')+id;
 return '<span class="member-print print-'+chosen+'" style="--member-color:'+Concert.colors[m.band]+'">'+(chosen==='base'?'':image(backing,'','print-cover'))+image(illustration,m.name,'print-person')+(chosen==='base'?'':'<i aria-hidden="true"></i>')+'</span>';
}
let cabinetBand=null,cabinetMember=null,cabinetLook='artwork';
function shop(reset=false){
 if(reset||cabinetBand===null){cabinetBand=profile.band;cabinetMember=L.teamMembers(cabinetBand)[0].id;cabinetLook='artwork'}
 const id=cabinetMember,m=L.roster[id],looks=stageLooks,price=looks[cabinetLook][1],key=id+'/'+cabinetLook;
 const owned=!price||profile.owned.includes(key),using=pickedLook(id)===cabinetLook;
 const names=L.teamMembers(cabinetBand).map(u=>button('shopmember',u.name,'sub '+(u.id===id?'chosen':''),'data-id="'+u.id+'"')).join('');
 modalShow('卡面商店','<div class="shophead"><label>乐队 <select data-choice="shop">'+options(cabinetBand)+'</select></label><b>票根 × '+profile.tickets+'</b></div><div class="shopmembers">'+names+'</div><div class="wardrobe"><div class="print-preview">'+stagePortrait(id,cabinetLook)+'<b>'+m.name+'</b><small>'+m.role+'　/　'+looks[cabinetLook][0]+'</small></div><div><h3>'+m.name+'的卡面</h3><div class="looklist">'+Object.entries(looks).map(([k,[name,cost]])=>button('shoplook',name+'　'+(pickedLook(id)===k?'已装备':!cost||profile.owned.includes(id+'/'+k)?'已拥有':cost+' 票根'),'sub '+(cabinetLook===k?'chosen':''),'data-id="'+k+'"')).join('')+'</div><p>'+(cabinetLook==='artwork'?(m.band<10?'《元祖！BanG Dream 迷你动画》角色插画。':'《BanG Dream! Our Notes》官方角色立绘。'):'')+'首次发现成员手记得 2 张票根。完成单人对局，胜利得 3 张，落败得 1 张。</p>'+button('shopbuy',using?'已装备':owned?'装备卡面':profile.tickets>=price?'兑换并装备':'票根不足','primary',using||!owned&&profile.tickets<price?'disabled':'')+'</div></div>');
}
function buyLook(){
 const id=cabinetMember,k=cabinetLook;if(!L.roster[id]||!stageLooks[k])return;
 const key=id+'/'+k,price=stageLooks[k][1];
 if(price&&!profile.owned.includes(key)){if(profile.tickets<price)return;profile.tickets-=price;profile.owned.push(key)}
 profile.looks[id]=k;save();if(screen==='home')home();shop();
}
let notesBand=0,formationBand=0,formationDraft=[];
function memories(b=notesBand){
 notesBand=b;
 const members=L.teamMembers(b);
 modalShow('后台手记','<div class="shophead"><label>乐队 <select data-choice="memories">'+options(b)+'</select></label><b>已发现 '+profile.memories.length+' / '+L.members.length+'</b></div><p class="benchhelp">在成员的个人特技条件亮起时发动成员技，就能收录一段手记。成员轮替也可以让同一人上一轮打素材，下一轮接自己的技能。</p><div class="diary">'+members.map(m=>{
   const known=profile.memories.includes(m.id),s=L.scenes[m.id],f=L.feature(L.skills[m.id]);
   return '<article>'+portrait(m.id)+'<div><small>'+m.name+'</small><h3>'+(known?s[0]:'未拆封的手记')+'</h3><p>'+(known?s[1]:'线索 · '+f.condition+'，发动「'+L.skills[m.id].name+'」。')+'</p></div></article>';
 }).join('')+'</div>'+(b===10?'<section class="guest-entry"><i class="guest-keys"></i><div><small>客席键盘 · 泽海奏多</small><h3>'+(profile.kanataFound?'留下的第四拍':'尚未响起的和弦')+'</h3><p>'+(profile.kanataFound?'写在谱上的 G 和弦已经结束，监听里还留着一点余响。':'带 millsage 进入成员轮替对局，选择「奏多 · 键盘应答」。')+'</p></div></section>':''));
}
function collectNotes(){
 const found=(g?.teams[0].discovered||[]).filter(id=>!profile.memories.includes(id));
 const guest=g?.teams[0].guestUsed&&!profile.kanataFound;
 if(found.length||guest){if(guest)profile.kanataFound=true;profile.memories.push(...found);profile.tickets+=2*(found.length+(guest?1:0));save()}
}
function formationEditor(b,reset=false){
 formationBand=b;if(reset)formationDraft=[...chosenPositions(b)];
 modalShow('编排站位 · '+L.bands[b],'<p class="benchhelp">双方成员交替行动，每人每轮一次，按下列顺序登台。五个位置各一人。选择新位置，两人会自动对调。</p><div class="diary">'+L.teamMembers(b).map((m,i)=>'<article>'+portrait(m.id)+'<div><small>第 '+(i+1)+' 顺位 · '+m.role+'</small><h3>'+m.name+'</h3><select aria-label="'+m.name+'的位置" data-choice="position" data-index="'+i+'">'+Object.entries(L.roles).map(([k,v])=>'<option value="'+k+'" '+(formationDraft[i]===k?'selected':'')+'>'+v+'</option>').join('')+'</select></div></article>').join('')+'</div><p>主攻攻击牌 +2　·　守护替队友挡主击　·　增幅让下次攻击 +3　·　治疗回 4 血并清残响　·　干扰削 2 盾并压低下一击。</p>'+button('savepositions',L.validRoles(formationDraft)?'保存站位':'每种位置各需一人','primary',L.validRoles(formationDraft)?'':'disabled'));
}
function newLive(b,deck,level,mode,stage,perks,opponent,format){
 const game=L.create(b,deck,level,mode,stage,perks,opponent);
 return format==='formation'?L.formation(game,[chosenPositions(b)]):game;
}
let showBench=false;
function formationConsole(t,human,c,checked){
 const team=g.teams[g.side],other=g.teams[1-g.side],u=L.actor(team);
 const next=L.actor(other)||team.units.find(m=>m.hp&&m!==u&&!team.acted.includes(m.id));
 const role=L.roles[u.position],skill=L.skills[u.id],ready=t.deck.filter(id=>!L.why(g,'song:'+id));
 const planOpen=app.querySelector('.score-fold')?.open||erasing;
 const extrasOpen=app.querySelector('.backstage-fold')?.open;
 function control(slot,name){
   const why=L.why(g,slot);
   return button('pick',name+((slot===skill.id||slot==='position')&&why?' · '+why:''),'desk-choice '+(picked===slot?'active':''),'data-id="'+slot+'" '+(why||!human?'disabled':''));
 }
 const held=t.hand.map((id,i)=>({id,i})),current=human?held.filter(({i})=>!L.why(g,i)):[];
 const hand=human&&(showBench||swapping)?held:human?current:[];
 const actionable=checked&&c&&!L.multi(c)&&!L.personal(c);
 const chips=actionable?'<div class="aim-strip" role="group" aria-label="选择目标"><b>'+(L.friendly(c)?'选择队友':'选择对手')+'</b>'+L.targets(g,c).map(m=>{
   const name=L.roster[m.id].name;
   const stats='<small>♥ '+m.hp+(m.shield?'<span>盾 '+m.shield+'</span>':'')+'</small>';
   return button('aim',name+stats,'aim-chip '+(aim===m.id?'active':''),'data-id="'+m.id+'" aria-label="'+name+'，体力 '+m.hp+'，护盾 '+m.shield+'" aria-pressed="'+(aim===m.id)+'"');
 }).join('')+'</div>':'';
 const giving=checked&&!['tactic','band'].includes(c.family);
 const summary=checked?preview(c):swapping?'点一张要换走的牌。':!human?'正在等待'+L.roster[u.id].name+'行动。':!current.length?'暂无可出手牌。可以用站位行动、成员技或演奏已凑齐的歌曲。':'出一张素材、用技能或执行站位行动。配方齐了也可以直接演奏。';
 const scoreCount=t.deck.filter(id=>!L.match(t.score,L.songs[id]).missing.length).length;
 const pinned=L.songs[t.cueSong];
 return '<section class="turn-desk action-desk" data-role="'+u.position+'"><div class="turn-lead">'+stagePortrait(u.id)+'<div><small>第 '+g.round+' 轮 · '+(g.side?'对手':'我方')+'行动</small><h2>'+L.roster[u.id].name+' <i>'+role+'</i></h2></div><div class="on-deck"><small>预计接棒</small><b>'+(next?L.roster[next.id].name:'下一轮')+'</b></div></div>'+
 (human?'<div class="desk-choices">'+control('position',L.action(g,'position').name)+(u.position!=='strike'?control('solo','短独奏'):'')+control(skill.id,skill.name)+(t.band===10?control('kanata','奏多 · 键盘应答'):'')+button('compose',ready.length?'可演奏 '+ready.length+' 首':'选曲 / 跟谱','desk-choice '+(ready.length?'lit':''))+'</div>':'')+
 '<div class="handhead"><h2>'+(human?showBench||swapping?'全队手牌':'本次可选手牌':'我方剩余 '+held.length+' 张手牌')+'</h2>'+button('beatguide','♪ '+t.beat+' 拍','beat-chip')+(human&&!swapping&&held.length>current.length?button('bench',showBench?'只看可用':'看全队 '+held.length+' 张','textbtn'):'')+'</div>'+
 '<div class="hand inks">'+hand.map(({id,i})=>materialCard(id,i,t)).join('')+'</div>'+chips+
 '<div class="actions"><div class="actioninfo" aria-live="polite">'+summary+'</div><div class="actionbuttons">'+button('play',checked?(giving?'确认行动 →':'发动 · 继续行动'):'确认行动','primary',checked?'':'disabled')+button('end','跳过','textbtn',human?'':'disabled')+'</div></div></section>'+
 '<details class="score-fold" '+(planOpen?'open':'')+'><summary>共享谱面　'+t.score.length+'/'+L.room+' 格'+(pinned?' · 跟谱《'+pinned.name+'》':'')+(scoreCount&&!t.playedSong?' · 配方齐备 '+scoreCount+' 首':'')+'</summary>'+scorePanel(t)+'</details>'+
 '<details class="backstage-fold" '+(extrasOpen?'open':'')+'><summary>乐队支援与牌库'+(human&&L.actStatus(g,0).met?' · 乐队技可发动':'')+'</summary>'+liveAct()+beatMeter(t)+'<div class="desk-tools">'+button('skills','查看成员技','sub')+button('piles','牌库 '+t.draw.length+' / 弃牌 '+t.discard.length,'sub')+button('swap',swapping?'取消换牌':'换一张','sub',human&&t.swap&&t.hand.length&&(t.draw.length||t.discard.length)?'':'disabled')+'</div></details>';
}
const options=selected=>L.bands.map((name,i)=>'<option value="'+i+'" '+(Number(selected)===i?'selected':'')+'>'+name+'</option>').join('');
let room=null,friendBand=profile.band,inviteText='',friendHint='';
function friendRefresh(){
 if(!room)return;
 const next=room.view;
 if(next&&(room.phase==='playing'||next.winner!==null)){
   const changed=g?.mode!=='duel'||g.seq!==next.seq;g=next;
   if(changed){close();clearPick()}
   if(room.pending)clearPick();
   battle();return;
 }
 clearPick();close();friendLobby();
}
function friendLobby(){
 document.body.classList.remove('onstage');Concert.reset();
 screen='friends';clearTimeout(timer);
 const cached=FriendRoom.saved(),code=FriendRoom.cleanCode(inviteText);
 const full=FriendRoom.validCode(code),other=FriendRoom.bandOf(code);
 const editor='<div class="friendlineup"><div class="bandfaces">'+L.teamMembers(friendBand).map(m=>portrait(m.id)).join('')+'</div><div><label>我的乐队<select data-choice="friendband">'+options(friendBand)+'</select></label>'+button('frienddeck','编辑七首曲组 ↗','textbtn')+button('positions','编排站位','textbtn')+'</div></div>';
 const box=room?'<section class="roomticket"><small>房间码</small><strong class="roomcode">'+FriendRoom.display(room.code)+'</strong>'+button('copyroom','复制房间码','sub')+'<p role="status">'+room.message+'</p>'+(room.phase==='error'?button('reconnect','重新连接','primary'):'')+button('friendexit','退出房间','textbtn')+'</section>':
   '<section class="roomticket"><div class="roomactions">'+button('hostroom','创建房间','primary')+'</div><label class="joinlabel">好友的房间码<input id="inviteCode" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" value="'+code+'" placeholder="例如 ABCD-EFGH"></label><p id="joinHint" role="status">'+(friendHint||(full?'房主乐队 · '+L.bands[other]:'输入朋友发来的 8 位房间码。'))+'</p>'+button('joinroom','加入好友的房间','sub')+(cached?button('recoverroom','重连上次房间 '+FriendRoom.display(cached.code),'textbtn'):'')+'</section>';
 app.innerHTML='<section class="friendpanel"><div class="eyebrow"><i></i> FRIEND MATCH</div><h1>好友对战</h1><p class="friendintro">'+(FriendRoom.lan?'局域网房间 · 两台设备打开同一台电脑的游戏地址。':'互联网房间 · 两人打开同一版游戏并联网。')+' 双方使用不同乐队，随机决定先手。</p>'+(room?'':editor)+box+(room?'':button('friendback','← 回到单人大厅','textbtn'))+'</section>';
}
function startRoom(role,restore=false){
 const code=FriendRoom.cleanCode(inviteText);
 if(!restore&&role==='guest'&&(!FriendRoom.validCode(code)||FriendRoom.bandOf(code)===friendBand)){
   friendHint=FriendRoom.validCode(code)?'房主也选了这支乐队，请换一支再加入。':'请输入完整的 8 位房间码。';friendLobby();return;
 }
 if(!restore&&FriendRoom.saved()){
   modalShow('替换上次的联机房间？','<p>继续会移除本标签页保存的旧房间重连信息。</p>'+button('close','保留旧房间','sub')+' '+button('replacefriend','进入新房间','primary','data-id="'+role+'"'));return;
 }
 connectFriend(role,code,restore);
}
function connectFriend(role,code,restore){
 try{room=FriendRoom.open({role,code,pick:{band:friendBand,deck:profile.decks[friendBand],positions:chosenPositions(friendBand),looks:L.teamMembers(friendBand).map(m=>pickedLook(m.id))},restore},friendRefresh);friendRefresh()}
 catch{friendHint='房间未能打开，请检查浏览器与房间码。';friendLobby()}
}
function exitFriends(){room?.close();room=null;friendHint='';inviteText='';g=profile.game;clearPick();close();home()}
function roomExitDialog(){
 if(!room){exitFriends();return}
 const ongoing=room.view?.winner===null;
 modalShow('退出好友对战？','<p>'+(ongoing?'退出会结束本机的联机房间。也可以认输，让双方看到比赛结果。':'退出后可以创建或加入下一场对战。')+'</p>'+button('close','留在房间','sub')+' '+(ongoing&&room.phase==='playing'?button('concede','认输','sub')+' ':'')+button('leavefriend','退出房间','primary'));
}
function friendMove(cmd){
 if(!room||room.phase!=='playing'||room.pending||!g||g.mode!=='duel')return false;
 if(cmd[0]!=='yield'&&g.side!==0)return false;
 return room.command(cmd);
}
document.addEventListener('input',e=>{
 if(e.target.id!=='inviteCode')return;
 inviteText=FriendRoom.cleanCode(e.target.value).replace(/[^A-Z2-9]/g,'');friendHint='';
 const other=FriendRoom.bandOf(inviteText);
 byId('joinHint').textContent=other<0?'输入朋友发来的 8 位房间码。':'房主乐队 · '+L.bands[other]+(other===friendBand?'，请选择另一支乐队。':'');
});

function bandSlot(key,label){
 const i=profile[key];
 return '<div class="bandpick lineup ' +bandClass(i)+'"><div class="bandfaces">'+L.teamMembers(i).map(m=>portrait(m.id)).join('')+'</div><label><small>'+label+'</small><select data-choice="'+key+'" aria-label="'+label+'">'+options(i)+'</select></label></div>';
}
function featureLine(c,live=false){
 const f=L.feature(c,live?g:null,0);if(!f)return '';
 const status=live?(f.met?'✓ 已满足':'待满足'):'';
 const fx=L.phrase(c),extra=fx?'<div class="phrasetext"><b>'+fx.name+'</b><span>'+fx.recipient+' · '+fx.text+'</span></div>':'';
 return '<div class="signature'+(f.met?' lit':'')+'"><div><b>'+f.name+'</b>'+(status?'<small>'+status+'</small>':'')+'</div><p>'+f.condition+' → '+f.effect+'。</p></div>'+extra;
}
function statusBook(){
 const rows=g.teams.map((t,i)=>{
  const active=t.units.filter(u=>u.hp&&L.statusList(u).length);
  return '<h3>'+L.bands[t.band]+' · '+(i?'对手':'我方')+'</h3>'+(t.drag?'<p>切断节拍 · 下回合少 1 拍</p>':'')+
    (active.length?active.map(u=>'<article class="statusentry">'+portrait(u.id)+'<div><b>'+L.roster[u.id].name+'</b>'+L.statusList(u).map(x=>'<p><strong>'+x.name+' ×'+x.left+'</strong>　'+x.text+'</p>').join('')+'</div></article>').join(''):'<p>在场成员暂无状态。</p>');
 });
 modalShow('舞台状态',rows.join('')+'<p class="benchhelp">同名状态再次施加时刷新次数。回合开始先结算延音，再结算残响。</p>');
}
function bandBook(b){
 const act=L.acts[b];
 modalShow(L.bands[b]+' · 乐队打法','<section class="actintro"><small>乐队技 · 每回合一次</small><h2>'+act.name+'</h2><p>'+act.when+'。'+act.effect+'。</p><p>'+L.styles[b]+'</p></section><h3>五位成员</h3><div class="skillbook">'+L.teamMembers(b).map(m=>{
 const c=L.skills[m.id];return '<article>'+portrait(m.id)+'<div><small>'+m.name+' · '+m.role+' · 冷却 '+c.cd+' 回合</small><h3>'+c.name+'</h3><p>'+c.text+'</p>'+featureLine(c)+'</div></article>'
 }).join('')+'</div>');
}
function liveAct(){
 const t=g.teams[0],a=L.actStatus(g,0);
 const state=a.used?'本回合已发动':a.met?'可以发动':'等待配合';
 const pending=[a.progress,t.drag?'下回合少 1 拍':'',t.bowReturn?'演出后写回长弓':'',t.nextBeat?'已预存 '+t.nextBeat+' 拍':''].filter(Boolean);
 return '<section class="liveact '+bandClass(t.band)+(a.met?' lit':'')+'"><div><div class="acttitle"><small>乐队技</small><b>'+a.name+'</b><span>'+state+'</span></div><p>'+a.cue+'。'+a.effect+'。</p>'+(pending.length?'<small>'+pending.join(' · ')+'</small>':'')+'</div>'+button('pick','发动','sub','data-id="band" '+(g.side===0&&a.met?'':'disabled'))+'</section>';
}
function home(){
 document.body.classList.remove('onstage');Concert.reset();
 screen='home';clearTimeout(timer);clearPick();const b=profile.band,deck=profile.decks[b];
 app.innerHTML='<section class="splash" style="--headliner:'+Concert.colors[b]+';--challenger:'+Concert.colors[profile.opponent]+'"><div class="heroType"><div class="eyebrow"><i></i> JOINT LIVE / CARD BATTLE</div><h1>乐队<span>对邦</span><em>.</em></h1><div class="billing"><b>'+L.bands[b]+'</b><i>×</i><b>'+L.bands[profile.opponent]+'</b></div></div><div class="recorddesk" aria-hidden="true"><div class="platter"></div><div class="headline-art">'+image((b<2?'portrait-':'face-')+L.teamMembers(b)[0].id,'')+'</div><div class="sleeve back">'+cover(L.songs[L.defaults[profile.opponent][0]])+'</div><div class="sleeve front">'+cover(L.songs[deck[0]])+'</div><span class="needle"></span></div></section>'+
 '<section class="lobby"><div class="setup"><div class="sectitle"><h2>选择出场乐队</h2>'+button('positions','编排站位','textbtn')+button('deck','编辑曲组 '+arrow,'textbtn')+'</div><div class="bandchoices">'+bandSlot('band','我方乐队')+bandSlot('opponent',profile.mode==='tour'?'首站对手':'对手乐队')+'</div><section class="lobbyact"><div><small>乐队技</small><strong>'+L.acts[b].name+'</strong>'+button('bandbook','查看乐队打法 ↗','textbtn','data-id="'+b+'"')+'</div><p>'+L.acts[b].when+'。'+L.acts[b].effect+'。</p></section><div class="minirow"><span>首发曲组</span><div class="spines">'+deck.map(id=>cover(L.songs[id])).join('')+'</div><b>7 首可合成</b></div></div>'+
 '<aside class="ticket"><div class="eyebrow">LIVE PASS <i></i></div><div class="modes">'+['tour','quick'].map((m,i)=>button('mode',i?'自由对战':'三站巡演',profile.mode===m?'on':'','data-id="'+m+'" aria-pressed="'+(profile.mode===m)+'"')).join('')+'</div><p>'+(profile.mode==='tour'?'连打三场对邦，每次胜出后挑选巡演奖励。':'用当前曲组与另一支乐队打一场标准对局。')+'</p>'+
 (g?button('resume',g.winner===null?'继续上次对战　→':'查看上次结算　→','primary')+button('new','开启新演出','textbtn'):button('new','开始演出　→','primary'))+
 button('format',profile.format==='formation'?'对战规则 · 成员轮替 ⇄':'对战规则 · 经典整队 ⇄','sub friendentry')+button('friends','好友对战　↗','sub friendentry')+button('shop','卡面商店 · '+profile.tickets+' 票根','sub')+button('memories','后台手记 · '+profile.memories.length+'/'+L.members.length,'textbtn')+'<div class="punch"><span>累计胜场 <b>'+profile.wins+'</b></span><span>巡演通关 <b>'+profile.best+'</b></span></div></aside></section>';
 if(storageFailed)app.insertAdjacentHTML('beforeend','<p>浏览器未允许保存进度，当前对局可继续游玩。</p>');
}
const kindLabel={hit:'强攻',blast:'群攻',heal:'回复',rally:'合唱',guard:'护盾',burst:'扩散',pierce:'贯穿',final:'安可'};
function card(c,opts={}){
 const artwork=cover(c,opts.collection);
 const owner=L.roster[c.owner],selected=opts.selected,muted=opts.reason;
 return '<button type="button" class="songcard '+bandClass(c.band)+(selected?' selected':'')+(muted?' muted':'')+(opts.collection?' collection':'')+'" data-cmd="'+(opts.cmd||'pick')+'" data-id="'+(opts.id??c.id)+'" aria-label="'+c.name+'，'+'合成配方 '+c.recipe.map(L.label).join('、')+'，'+(muted||L.describe(c))+'，'+L.feature(c).name+'，'+L.feature(c).condition+'，'+L.feature(c).effect+'" aria-pressed="'+!!selected+'">'+
 '<div class="cardart '+'songjacket'+'">'+artwork+'<b class="cost">'+c.recipe.length+'<small>素材</small></b>'+(selected?'<span class="tick">✓</span>':c.added?'<span class="tick new-record">新曲</span>':'')+'</div>'+
 '<div class="cardtext"><div class="cardline"><span>'+owner.name+'</span><b>'+kindLabel[c.kind]+'</b></div><strong>'+c.name+'</strong><p>'+c.recipe.map(L.label).join(' · ')+'</p><p>'+L.describe(c)+'</p>'+featureLine(c)+(muted?'<small class="reason">'+muted+'</small>':'')+'</div></button>';
}
function deckView(b=profile.band){viewBand=b;draft=[...profile.decks[b]];renderDeck()}
function renderDeck(){
 const owners=new Set(draft.map(id=>L.songs[id].owner)),ok=L.validDeck(draft,viewBand);
 modalShow('编辑曲组 · '+L.bands[viewBand],'<div class="decktools"><p>选 7 首作为合成曲目，五位成员各需至少一首。出牌时由卡面上的成员演奏。</p><strong>'+draft.length+' / 7 首 · '+owners.size+' / 5 人</strong></div><div class="cardgrid">'+L.bandTracks(viewBand).sort((a,b)=>!!b.added-!!a.added).map(c=>card(c,{id:c.id,cmd:'deckpick',selected:draft.includes(c.id),collection:true})).join('')+'</div><div class="sticky"><span>'+(!ok?'调整曲目后可保存':'曲组可出战')+'</span>'+button('savedeck','保存曲组','primary',ok?'':'disabled')+'</div>');
}
function album(){
 const list=L.tracks.filter(c=>albumBand==='all'||c.band===Number(albumBand)).sort((a,b)=>!!b.added-!!a.added);
 modalShow('唱片图鉴','<div class="filters"><label>按乐队查看 <select data-choice="album" aria-label="图鉴乐队"><option value="all" '+(albumBand==='all'?'selected':'')+'>全部乐队</option>'+options(albumBand)+'</select></label><span>'+list.length+' 首 / 共 '+L.tracks.length+' 首</span></div><div class="cardgrid">'+list.map(c=>card(c,{cmd:'detail',collection:true})).join('')+'</div>');
}
function detail(id){const c=L.songs[id],j=jacket(c);modalShow(c.name,'<div class="details">'+cover(c)+'<div><small>'+L.bands[c.band]+' / '+'合成曲'+'</small><h2>'+c.name+'</h2><p>'+L.roster[c.owner].name+' · '+kindLabel[c.kind]+' · '+c.recipe.map(L.label).join(' + ')+'</p><p>'+L.describe(c)+'</p>'+featureLine(c)+'<p>'+(j.characterArt?'游戏翻唱 · 成员主题卡面 · ':'收录于')+'《'+j.release+'》</p><a href="'+j.url+'" target="_blank" rel="noopener">官方曲目资料 ↗</a><p>'+button('album','← 返回图鉴','textbtn')+'</p></div></div>')}
function guide(){modalShow('编曲手册','<section class="actintro"><h2>成员轮替</h2><p>双方轮流让一名成员行动。打出自己的素材、发动成员技、演奏已备好配方的歌曲或使用站位行动，都会交棒。配方是全队共用的，轮到谁都能演奏。节拍牌和乐队技是额外动作。五人轮过一遍才进入下一轮，双方共用各自的谱面、拍子与手牌。</p><p>主攻强化攻击，守护替队友接招，增幅强化下一击，治疗回复体力并清残响，干扰削盾并压低下一击。下方整队行动限制仅适用于经典规则。</p></section><ol class="guide"><li><b>先写一段旋律。</b> 每回合有 4 拍，最多留 2 拍到下回合。每张素材通常用 1 拍，每回合还可打出一张节拍牌来产拍、预存、借拍或找素材。主唱唱 Do 和 Mi，吉他弹单音或扫和弦，键盘铺和声，贝斯弹根音，鼓手打底鼓或军鼓。Morfonica 的小提琴可以接人声拉长弓。DJ 用刮碟采样，夢限大みゅーたいぷ还可以用音序接采样，返还一拍。素材牌显示演奏者，退场成员的手牌及牌库素材会离场，已写好的声部可以继续合成。缺某个声部时可用最早的四枚任意素材演奏「即兴尾奏」，造成 8 点穿盾伤害。从第 10 回合起，尾奏每轮增强 2 点，基础伤害最高 22。成员技只写对应声部，技能额外写入的素材不触发手牌特效。</li><li><b>凑配方，合成真名歌曲。</b> 顺序自由，同一种素材可以重复。选中合成曲后，点成员选目标，再点「演奏」。基础演出免费，加花演出消耗 2 拍，每回合限一首。只消耗配方里的素材，剩余部分可以留到下回合。</li><li><b>给乐句加花。</b> 除配方外再备一枚人声、吉他、键盘或小提琴素材，以及一枚贝斯、鼓点、采样或音序素材，可选「加花演奏」。主效果提高 4 点，Afterglow 提高 5 点。系统优先用谱面上较早写入的额外素材。</li><li><b>调度成员。</b> 每回合全队可免费发动一项个人技能。每位成员独立计算冷却，退场后不能发动技能。全队仍可演奏曲组中已选入的歌曲。</li><li><b>管理八格谱面。</b> 每回合保留谱面和手牌，补手牌至五张。可免费换牌一次；抽空后洗回弃牌。若要腾位置，用「擦谱」选择一格清除。</li><li><b>赢得对邦。</b> 对方五人全部退场即胜。三站巡演可逐场挑奖励。</li><li><b>为招牌段落安排时机。</b> 成员技和每首歌曲各有一个附加条件，在出牌前判定。选曲或选成员时可以查看条件，基础效果照常结算。乐队技另计次数，满足条件后每回合可免费发动一次。指定素材从抽牌堆或弃牌堆拿取，手牌已有七张时取牌无效。</li><li><b>留意跨回合的效果。</b> 部分歌曲和成员技能附带状态，基础演出即可施加。「舞台状态」显示双方剩余次数。回合开始先回复再结算残响，同名状态刷新次数。</li><li><b>乐队被动。</b> 乐队特性：'+L.bands.map((name,i)=>'<br>'+name+' · '+L.styles[i]).join('')+'</li></ol>')}
function credits(){modalShow('美术与曲目来源','<p>角色立绘及唱片封面来自 BanG Dream! 官方。卡牌效果与巡演规则为同人创作。</p><div class="links"><a href="https://anime.bang-dream.com/2nd/character/afterglow/" target="_blank" rel="noopener">Afterglow 官方角色页 ↗</a><a href="https://anime.bang-dream.com/bandorichan/character/" target="_blank" rel="noopener">迷你动画特别插画 ↗</a><a href="https://bang-dream-on.bushimo.jp/character/" target="_blank" rel="noopener">Our Notes 特别立绘 ↗</a><a href="https://bang-dream.com/artist/mygo/" target="_blank" rel="noopener">MyGO!!!!! 官方乐队页 ↗</a>'+Ensemble.map(group=>'<a href="https://bang-dream.com/artist/'+group.key+'/" target="_blank" rel="noopener">'+group.name+' · 乐队与成员 ↗</a>').join('')+L.tracks.map(c=>'<a href="'+jacket(c).url+'" target="_blank" rel="noopener">'+c.name+' ↗</a>').join('')+'</div>')}
function tourRoute(band,opponent,stage=0){
 const pool=L.bands.map((_,i)=>i).filter(i=>i!==band);
 const start=pool.indexOf(opponent)-stage;
 return [0,1,2].map(step=>pool[(start+step+pool.length)%pool.length]);
}
function begin(){
 Concert.reset();
 const b=profile.band;g=newLive(b,profile.decks[b],profile.mode==='tour'?0:1,profile.mode,0,[],profile.opponent,profile.format);g.route=tourRoute(b,profile.opponent);
 clearPick();screen='battle';beep(true);save();battle();window.scrollTo(0,0);
}
function close(){if(modal.open)modal.close()}
function logbook(){modalShow('演出记录','<ol class="history">'+(g?.events.length?g.events.slice().reverse().map(m=>'<li>'+m+'</li>').join(''):'<li>首次演奏后会在这里记录战况。</li>')+'</ol>')}
function sceneRow(side){
 const team=g.teams[side],ally=side===0,c=picked===null?null:L.action(g,picked),valid=c&&c.family!=='tactic'&&L.targets(g,c).map(x=>x.id);
 return '<div class="stageRow '+(ally?'playerrow':'enemyrow')+'"><div class="rowname"><span>'+(ally?'我方':'对手')+'</span><b>'+L.bands[team.band]+'</b></div><div class="units">'+team.units.map(u=>{
 const choice=valid&&valid.includes(u.id),marked=choice&&(aim===u.id||L.multi(c)),used=u.readyAt>g.round;
 return '<button data-cmd="aim" data-id="'+u.id+'" class="unit '+bandClass(team.band)+(g.formation&&side===g.side&&L.actor(team)?.id===u.id?' on-mic':'')+(u.hp===0?' out':'')+(marked?' aimed':choice?' eligible':'')+'" '+(!choice?'disabled':'')+'><div class="unitface">'+stagePortrait(u.id)+(u.shield?'<i>盾 '+u.shield+'</i>':'')+'</div><div class="unitdata"><strong>'+L.roster[u.id].name+'</strong><small class="instrument">'+L.roster[u.id].role+'</small><span class="bar"><i style="width:'+100*u.hp/u.max+'%"></i></span><small>'+(u.hp===0?'已退场':u.hp+' / '+u.max+(ally&&used?' · 冷却':''))+'</small>'+(u.position?'<small class="position-label">'+L.roles[u.position]+(u.amp?' · 蓄能 +3':'')+(u.muted?' · 受扰 −3':'')+(team.units.some(x=>x.id===u.coveredBy&&x.hp)?' · 被护奏':'')+'</small>':'')+(u.hp?L.statusList(u).map(x=>'<small class="unitstatus '+x.id+'" title="'+x.text+'">'+x.name+' ×'+x.left+'</small>').join(''):'')+'</div></button>'
 }).join('')+'</div></div>';
}
function partLine(band,id){const c=L.material(band,id);return L.roster[c.owner].name+' · '+c.part}
function partClass(id){return ({'人声':'vocal','贝斯':'bass','鼓点':'drums','吉他单音':'lead','和弦':'chord','小提琴':'strings','采样':'sample','音序':'loop'})[L.materials[id].type]}
function token(id,band){
 if(L.tactics[id])return '<span class="token tempo-token">节拍 · '+L.tactics[id].cost+' 拍</span>';
 const m=L.materials[id],who=Number.isInteger(band)?partLine(band,id):'';
 return '<span class="token '+partClass(id)+'" title="'+who+'">'+m.glyph+' '+L.label(id)+(who?'<small>'+L.roster[L.material(band,id).owner].name+'</small>':'')+'</span>';
}
function playSound(c){
 if(!profile.sound)return;
 try{
   ctx??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(()=>{});const now=ctx.currentTime;
   if(c.family!=='material'){
     const tune=L.songs[c.id]?.recipe,band=c.band??L.roster[c.owner]?.band??0;
     const pitches={c:0,e:4,g:7,C:12,A:9,G:7,b:-5,k:0,s:7,v:14,d:9,p:4};
     const who=g?.teams.flatMap(t=>t.units).find(u=>u.id===c.owner);
     const steps=tune?tune.map(id=>pitches[id]):c.family==='guest'?[0,4,7,12]:c.family==='position'?(c.id==='solo'||who?.position==='strike'?[7,-5]:who?.position==='guard'?[7,2,0]:who?.position==='disrupt'?[9,1,-2]:who?.position==='mend'?[0,7,12]:[0,4,9]):c.family==='band'?[0,7,12,16]:c.family==='tactic'?({count:[0,0],restbar:[7,0],borrow:[0,4,7],refill:[7,4,7]}[c.id]):[7,12];
     if(c.rich)steps.push(19);
     steps.forEach((step,i)=>{
       const tone=ctx.createOscillator(),vol=ctx.createGain(),t=now+i*.075;
       tone.type=c.family==='skill'?'sine':'triangle';tone.frequency.value=220*2**((step+band%5)/12);
       tone.connect(vol);vol.connect(ctx.destination);vol.gain.setValueAtTime(.0001,t);
       vol.gain.exponentialRampToValueAtTime(.044,t+.018);vol.gain.exponentialRampToValueAtTime(.0001,t+.29);
       tone.start(t);tone.stop(t+.30);
     });
     return;
   }
   if(c.id==='s'||c.id==='d'){
     const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.11),ctx.sampleRate),samples=buffer.getChannelData(0);
     for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
     const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),vol=ctx.createGain();src.buffer=buffer;filter.type='highpass';filter.frequency.value=1300;
     if(c.id==='d'){filter.type='bandpass';filter.frequency.setValueAtTime(2800,now);filter.frequency.exponentialRampToValueAtTime(280,now+.1)}
     src.connect(filter);filter.connect(vol);vol.connect(ctx.destination);vol.gain.setValueAtTime(.11,now);vol.gain.exponentialRampToValueAtTime(.001,now+.11);src.start(now);return;
   }
   const pitches={c:[261.63],e:[329.63],g:[392],C:[261.63,329.63,392],A:[220,261.63,329.63],G:[196,246.94,293.66],b:[55,110],k:[130],v:[523.25,526],p:[110,110,165]};
   const length=c.id==='k'?.17:c.part==='主唱'?.48:.35;
   pitches[c.id].forEach((f,i)=>{
     const o=ctx.createOscillator(),vol=ctx.createGain(),t=now+(c.id==='p'?i*.095:c.part==='吉他'?i*.017:0);
     o.type=c.part==='主唱'||c.id==='k'||c.part==='键盘'?'sine':'triangle';o.frequency.setValueAtTime(f,t);
     if(c.id==='k')o.frequency.exponentialRampToValueAtTime(45,t+.12);
     o.connect(vol);vol.connect(ctx.destination);vol.gain.setValueAtTime(.0001,t);
     vol.gain.exponentialRampToValueAtTime(c.id==='k'?.14:.055/pitches[c.id].length,t+(c.part==='主唱'?.055:.008));
     vol.gain.exponentialRampToValueAtTime(.0001,t+length);o.start(t);o.stop(t+length+.01);
   })
 }catch{}
}
const tempoFace={count:['鼓','DJ'],restbar:['贝斯','键盘'],borrow:['吉他','主唱'],refill:['键盘','小提琴','吉他']};
function tempoPortrait(band,id){
 const members=L.teamMembers(band);
 const musician=tempoFace[id].map(role=>members.find(m=>m.role.includes(role))).find(Boolean)||members[0];
 return (band<2?'portrait-':'face-')+musician.id;
}
function tempoCard(id,i,t){
 const c=L.tactics[id],cost=c.cost?c.cost+' 拍':'0 拍';
 const summary={count:'立即获得 2 拍',restbar:'下回合预存补至 2 拍',borrow:'现在 +3 拍，下回合 −2 拍',refill:'取最多 2 张素材，优先补缺谱'};
 return '<button data-cmd="pick" data-id="'+i+'" class="inkcard tempo-card tempo-'+id+(picked===i?' selected':'')+'" aria-pressed="'+(picked===i)+'" aria-label="'+c.name+'，'+cost+'，'+c.text+'"><div class="inkart">'+image(tempoPortrait(t.band,id))+'<small>'+cost+'</small><strong>'+c.glyph+'</strong></div><div class="inktext"><small>节拍牌 · '+({count:'即时',restbar:'预存',borrow:'借拍',refill:'找牌'})[id]+'</small><strong>'+c.name+'</strong><span>'+summary[id]+'</span></div></button>';
}
function beatMeter(t){
 const active=g.side===0,b=L.beats(t,g.formation||active);
 const terms=['基础 4',b.carry?'留拍 +'+b.carry:'',b.reserve?'预存 +'+b.reserve:'',b.debt?'欠拍 −'+b.debt:'',b.cut?'切断 −1':''].filter(Boolean);
 const ticks=Array.from({length:L.beatCap},(_,i)=>'<i class="'+(i<(active?t.beat:b.next)?'filled':'')+'"></i>').join('');
 return '<section class="beat-meter" aria-label="拍点"><div class="beat-balance"><strong>♪ '+(active?t.beat:b.next)+'<small> / '+L.beatCap+' 拍</small></strong><div class="beat-ticks" aria-hidden="true">'+ticks+'</div></div><div class="beat-forecast"><b>'+(g.formation?'按当前余拍，下轮':active?'若现在结束，下回合':'预计开场')+'　'+b.next+' 拍</b><small>'+terms.join(' · ')+'</small></div><button class="beat-help" data-cmd="beatguide" aria-label="查看节拍牌与留拍规则">'+(active?(t.usedTactic?'节拍牌已用':'可用 1 张节拍牌'):'节拍规则')+'　ⓘ</button></section>';
}
function beatGuide(){
 modalShow('拍子与节拍牌','<div class="tempo-guide"><p>每回合有 4 拍。结束时，未用的拍子最多带走 2 拍。预存另算，上限也是 2 拍，最多可以用 8 拍开场。</p><p>每回合可用一张节拍牌，和成员技、乐队技分别计数。节拍牌不会占谱格。每队起手都有「数拍」，另一张数拍和其他三种节拍牌可以从牌库抽到。</p><ul>'+Object.values(L.tactics).map(c=>'<li><b>'+c.name+'</b><small>'+c.cost+' 拍</small><span>'+c.text+'</span></li>').join('')+'</ul><p>基础演出免费。加花需要额外的旋律和节奏素材，再付 2 拍。比如现在还剩 1 拍，可以先用「数拍」升到 3 拍，花 2 拍加花，把剩下的 1 拍留到下回合。</p></div>');
}
function materialCard(id,i,t){
 if(L.tactics[id])return tempoCard(id,i,t);
 const c=L.material(t.band,id),who=partLine(t.band,id),cost=L.freeMaterial(t,c)?'免拍':'1 拍';
 const damage=L.amount(t,c),effect=c.style==='吉他和弦'?'扫弦':c.effect;
 const following=t.cueSong&&L.songs[t.cueSong]&&L.match(t.score,L.songs[t.cueSong]).missing.includes(id);
 return '<button data-cmd="pick" data-id="'+i+'" class="inkcard '+(g.formation&&L.actor(t)?.id!==c.owner?'waiting ':'')+partClass(id)+(picked===i?' selected':'')+'" aria-pressed="'+(picked===i)+'" aria-label="'+who+'，'+L.label(id)+'，'+c.effect+'"><div class="inkart">'+stagePortrait(c.owner)+'<div class="musicstaff"></div><b>'+c.glyph+'</b><small>'+(following?'跟谱 · ':'')+cost+'</small><strong>'+c.symbol+'</strong></div><div class="inktext"><small>'+who+'</small><strong>'+L.label(id)+'</strong><span>'+damage+' 伤害 · '+effect+'</span></div></button>';
}
function scorePanel(t){
 const human=g.side===0;
 const arranged=t.deck.map(id=>L.songs[id]).sort((a,b)=>L.match(t.score,a).missing.length-L.match(t.score,b).missing.length);
 const ready=arranged.filter(c=>(!g.fixedLead||L.actor(t)?.id===c.owner)&&!L.match(t.score,c).missing.length).length;
 const pinned=t.deck.includes(t.cueSong)?L.songs[t.cueSong]:null;
 const next=pinned||arranged[0],missing=L.match(t.score,next).missing;
 const follow=pinned?'<div class="followline"><div><small>跟谱曲目</small><b>'+pinned.name+'</b>'+button('pin','取消跟谱','textbtn','data-id="'+pinned.id+'"')+'</div><p>'+pinned.recipe.map(L.label).join(' → ')+'　·　'+(missing.length?'还缺 '+missing.map(L.label).join('、'):'素材已齐')+'</p>'+featureLine(pinned,true)+'</div>':'';
 return '<section class="scorepanel"><div class="scoreheading"><h2>我的谱面 <small>'+t.score.length+' / '+L.room+'</small></h2>'+
 button('eraseMode',erasing?'取消擦谱':'擦谱','textbtn',human&&t.score.length?'':'disabled')+'</div>'+follow+'<div class="staffslots">'+Array.from({length:L.room},(_,i)=>i<t.score.length?button('erase',token(t.score[i],t.band),'slot filled','data-id="'+i+'" '+(erasing?'aria-label="擦除第 '+(i+1)+' 格"':'disabled')):'<span class="slot empty" aria-hidden="true">·</span>').join('')+'</div><div class="scorefoot"><span>'+(erasing?'点一格擦除素材':t.playedSong?'本回合已合成，余下素材留到下回合':ready?ready+' 首可合成':t.score.length>=4?'四枚素材已就位，可用即兴尾奏':'《'+next.name+'》还缺 '+missing.map(L.label).join('、'))+(t.accent?' · 下首 +'+t.accent:'')+(t.refund?' · 合成返 1 拍':'')+'</span>'+button('compose','选曲合成'+(ready?'　'+ready:'')+'　↗','primary compbtn')+'</div></section>';
}
function composer(){
 const t=g.teams[0];
 const recipeRow=c=>{
   const base=L.match(t.score,c),rich=L.match(t.score,c,true),onMic=!g.fixedLead||L.actor(t)?.id===c.owner,can=g.side===0&&!t.playedSong&&onMic;
   const left=[...t.score],tokens=c.recipe.map(id=>{const i=left.indexOf(id);if(i>=0)left.splice(i,1);return '<i class="'+(i<0?'missing':'have')+'" title="'+partLine(t.band,id)+'">'+L.label(id)+'<small>'+L.roster[L.material(t.band,id).owner].name+'</small></i>'}).join('');
   const special=L.feature({...c,rich:true},g,0).met&&!L.feature(c,g,0).met;
   const performed=g.formation?{...c,owner:L.actor(t)?.id}:c,normal=L.amount(t,performed),higher=L.amount(t,{...performed,rich:true}),missing=base.missing.map(L.label);
   return '<article class="recipe">'+cover(c)+'<div class="recipebody"><h3>'+c.name+'</h3><div class="ingredients">'+tokens+'</div><p>'+L.describe({...c,n:normal})+'</p>'+featureLine(c,true)+'<small>'+(!onMic?'由'+L.roster[c.owner].name+'领衔':missing.length?'缺 '+missing.join('、'):t.playedSong?'本回合已演出':!rich.missing.length&&t.beat<2?'加花素材齐备，还缺 '+(2-t.beat)+' 拍':'基础配方齐备')+'</small></div><div class="recipebuttons">'+button('pick','合成','primary','data-id="song:'+c.id+'" '+(can&&!missing.length?'':'disabled'))+button('pick','加花 2拍 · '+higher+(special?' ★':''),'sub','data-id="rich:'+c.id+'" '+(can&&t.beat>=2&&!rich.missing.length?'':'disabled'))+button('pin',t.cueSong===c.id?'取消跟谱':'跟这首谱','textbtn','data-id="'+c.id+'"')+'</div></article>';
 };
 const sorted=t.deck.map(id=>L.songs[id]).sort((a,b)=>L.match(t.score,a).missing.length-L.match(t.score,b).missing.length);
 modalShow('选曲合成','<p class="benchhelp">每回合可演出一首。基础演出免费，加花另付 2 拍。加花需要额外的人声、弦乐或键盘素材，再配一枚贝斯、鼓点、采样或音序素材。★ 表示加花还会触发歌曲特色。选「跟这首谱」可在战场查看配方，手牌会标出还缺的素材。</p><div class="recipes">'+sorted.map(recipeRow).join('')+'<article class="recipe">'+portrait(t.units.find(u=>u.hp>0)?.id||t.units[0].id)+'<div class="recipebody"><h3>即兴尾奏</h3><p>合用最早写入的四枚素材，穿盾造成 '+L.amount(t,{family:'song',n:L.jamPower(g.round)})+' 点伤害。第 10 回合起逐轮增强。</p></div>'+button('pick','即兴','sub','data-id="jam" '+(g.side===0&&!L.why(g,'jam')?'':'disabled'))+'</article></div>');
}
function skillBook(){
 const t=g.teams[0];modalShow('成员技能','<p class="benchhelp">'+(g.formation?'轮到谁，就可以使用谁的技能。发动后交给下一位成员。':'全队每回合可免费发动一项，成员分别冷却。')+'</p><div class="skillbook">'+t.units.map(u=>{
 const c=L.skills[u.id],why=g.side===0?L.why(g,c.id):'对手回合';return '<article>'+portrait(u.id)+'<div><small>'+L.roster[u.id].name+' · '+L.roster[u.id].role+' · 冷却 '+c.cd+' 回合</small><h3>'+c.name+'</h3><p>'+c.text+'</p>'+featureLine(c,true)+'</div>'+button('pick',why||'使用','sub','data-id="'+c.id+'" '+(why?'disabled':''))+'</article>'
 }).join('')+'</div>');
}
function lastArt(c){if(c.id==='jam')return portrait(c.owner);if(c.family==='song')return cover(c);if(['skill','band','position','guest'].includes(c.family))return portrait(c.owner);return '<b class="lastnote">'+(L.tactics[c.id]||L.materials[c.id]).glyph+'</b>'}
function preview(c){
 if(c.family==='tactic'){
   const t=g.teams[0],after=L.tacticOutcome(t,c.id);
   const follow=c.id==='refill'?(t.cueSong?' · 优先补《'+L.songs[t.cueSong].name+'》':' · 优先补最接近凑齐的配方'):'';
   return c.name+' · '+c.text+follow+' ｜ 当前 '+t.beat+' → '+after.beat+' 拍，若不再花拍，'+(g.formation?'下一轮':'下回合')+' '+after.next+' 拍';
 }
 const names=L.targets(g,c).filter(u=>L.multi(c)||u.id===aim).map(u=>L.roster[u.id].name).join('、');
 const f=L.feature(c,g,0),fx=L.phrase(c);
 const t=g.teams[0],enemy=g.teams[1].units.find(u=>u.id===aim),guard=L.intercept(g,c,enemy);
 const redirect=guard?' ｜ '+L.roster[guard.id].name+'将替目标承受主击':'';
 if(c.family==='material')return c.name+' → '+names+' · '+(c.kind==='pierce'?'穿盾 ':'伤害 ')+L.amount(t,c)+'，写入'+L.label(c.id)+redirect;
 if(c.family==='position'||c.family==='guest'){
   const power=L.amount(t,c),impact=c.kind==='hit'||c.kind==='pierce'?' · '+(c.kind==='pierce'?'穿盾 ':'伤害 ')+power:c.kind==='coverAlly'?' · 护盾 +3'+(aim===c.owner?'':'，替队友承受单体主击'):c.kind==='amp'?' · 下次攻击 +3':c.kind==='mend'?' · 回复 4 体力并清除残响':c.kind==='disrupt'?' · 削 2 盾，下次攻击 −3':' · 护盾 +4，写入 G 和弦';
   return c.name+' → '+names+impact+redirect;
 }
 return (c.rich?'加花 · ':'')+c.name+(c.family==='band'?'':' → '+names)+' · '+L.describe({...c,n:L.amount(g.teams[0],c)})+(f?(f.met?' ｜ ✓ '+f.name+' · '+f.effect:' ｜ '+f.name+'待满足 · '+f.condition):'')+(fx?' ｜ '+fx.name+' · '+fx.recipient+'，'+fx.text:'')+redirect;
}
function battle(){
 if(!g)return home();collectNotes();
 document.body.classList.add('onstage');
 const event=Concert.observe(g),offset=app.querySelector('.hand')?.scrollLeft||0;
 if(g.winner!==null){
   if(screen==='encore'&&app.querySelector('.board'))return;
   if(event&&profile.visuals!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&app.querySelector('.board')){
     screen='encore';clearTimeout(timer);
     app.querySelectorAll('button').forEach(el=>{el.disabled=true});
     Concert.show(event,g,profile.visuals);
     const endedAt=g.seq;setTimeout(()=>{if(screen==='encore'&&g?.winner!=null&&g.seq===endedAt)result()},profile.visuals==='light'?420:920);
     return;
   }
   return result();
 }
 screen='battle';
 const t=g.teams[0],r=g.teams[1],human=g.side===0&&!room?.pending,c=picked===null?null:L.action(g,picked),checked=human&&c&&!L.why(g,picked);
 app.innerHTML='<section class="battlehead"><div class="eyebrow"><i></i> '+(g.mode==='tour'?'TOUR / '+(g.stage+1)+' OF 3':room?'FRIEND MATCH / '+FriendRoom.display(room.code):'SINGLE LIVE')+'</div><div class="titleline"><h1>'+(room?'好友对战':g.mode==='tour'?L.tours[g.stage]:'自由对邦')+'</h1><span>第 <b>'+g.round+'</b> 回合</span>'+button('fxmode','演出 · '+({full:'完整',light:'轻量',off:'关'}[profile.visuals]||'完整'),'textbtn')+button('status','舞台状态','textbtn')+button('log','演出记录 ↗','textbtn')+(room?button('friendexit','退出','textbtn'):'')+'</div></section>'+
 '<section class="board" style="--ally-light:'+Concert.colors[t.band]+';--enemy-light:'+Concert.colors[r.band]+'"><div class="stage-rig" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>'+sceneRow(1)+'<div class="oppscore">'+button('bandbook','对手 · '+L.acts[r.band].name+' ↗','textbtn','data-id="'+r.band+'"')+'　'+(g.formation||g.side===1?'当前 '+r.beat+' 拍':'预计下回合 '+L.beats(r,false).next+' 拍')+(r.drag?'　切断节拍 · 下回合少 1 拍':'')+'　对手谱面　'+(r.score.map(id=>L.label(id)+'（'+L.roster[L.material(r.band,id).owner].name+'）').join(' · ')||'空')+'</div><div class="stagebar">'+(g.last?lastArt(g.last):'')+'<strong>'+(room?.pending?'正在同步…':human?'你的回合':room?'好友的回合':'对手演奏中…')+'</strong><span class="report">'+(g.events.at(-1)||'写入素材后，在谱面上选择合成曲。')+'</span></div>'+sceneRow(0)+'</section>'+
 (g.formation?formationConsole(t,human,c,checked):scorePanel(t)+liveAct()+beatMeter(t)+'<section class="handarea"><div class="handhead"><div><h2>演奏手牌</h2></div><div class="handtools">'+button('skills','成员技能'+(!g.formation&&t.usedSkill?' · 已用':' ↗'),'sub')+button('piles','牌库 '+t.draw.length+' / 弃牌 '+t.discard.length,'textbtn')+button('swap',swapping?'取消换牌':'换一张','sub',(human&&t.swap&&t.hand.length&&(t.draw.length||t.discard.length)?'':'disabled'))+'</div></div>'+
 '<div class="hand inks">'+t.hand.map((id,i)=>materialCard(id,i,t)).join('')+'</div><div class="actions"><div class="actioninfo" aria-live="polite">'+(swapping?'点要换走的手牌':checked?preview(c):human?g.formation?'现在由'+L.roster[L.actor(t).id].name+'行动。可用自己的牌、技能或站位行动。':'选素材写谱、打节拍牌，或发动成员技能。':'对手正在编曲。')+'</div><div class="actionbuttons">'+button('play',checked?(c.family==='song'?'演奏歌曲 →':c.family==='band'?'发动乐队技 →':c.family==='skill'?'发动技能 →':c.family==='position'?'执行站位行动 →':c.family==='guest'?'邀请键盘应答 →':c.family==='tactic'?'打出节拍牌 →':'写入谱面 →'):'确认','primary',checked?'':'disabled')+button('end',g.formation?'跳过此成员':'结束回合','sub',human?'':'disabled')+'</div></div></section>');
 app.querySelector('.hand').scrollLeft=offset;Concert.show(event,g,profile.visuals);
 if(event?.play&&room){
   const cast=event.play,card=cast.family==='material'?L.material(g.teams[cast.side].band,cast.id):cast;
   playSound(card);
 }
 schedule();
}
function pick(slot){
 if(!g||room?.pending||g.side!==0||g.winner!==null)return;
 if(swapping&&Number.isInteger(slot)){if(room){friendMove(['swap',slot]);return}if(L.swap(g,slot)){clearPick();save();battle();note('已换牌')}return}
 const reason=L.why(g,slot);if(reason){clearPick();battle();note(reason);const tip=app.querySelector('.actioninfo');if(tip)tip.textContent=reason;return}
 close();const c=L.action(g,slot);picked=slot;aim=L.chooseTarget(g,c);swapping=erasing=false;battle();
 if(g.formation)app.querySelector('.action-desk .actions')?.scrollIntoView({block:'nearest'});
}

function schedule(){
 clearTimeout(timer);if(room||screen!=='battle'||!g||g.side!==1||g.winner!==null||modal.open)return;
 timer=setTimeout(()=>{
   if(screen!=='battle'||g.side!==1||modal.open)return;
   const opt=L.ai(g);if(opt?.erase!==undefined)L.erase(g,opt.erase);else if(opt){const c=L.action(g,opt.slot);L.apply(g,opt.slot,opt.target);playSound(c)}else L.endTurn(g);
   afterAction();
 },profile.visuals==='full'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&g.last?.revision===g.seq&&g.last.family==='song'?1180:650);
}
function afterAction(){
 if(room)return;
 if(g.winner!==null&&!g.scored){g.scored=true;profile.tickets+=g.winner===0?3:1;if(g.winner===0){profile.wins++;if(g.mode==='tour'&&g.stage===2)profile.best++}}
 clearPick();save();battle();
}
const perkText={hp:'全员体力上限增加 3 点。',shield:'每场开局全员获得 2 点护盾。',power:'每次合成歌曲，主效果增加 2 点。'};
function result(){
 screen='result';clearTimeout(timer);const won=g.winner===0,more=won&&g.mode==='tour'&&g.stage<2,b=g.teams[0].band;
 app.innerHTML='<section class="result"><div class="resultart">'+cover(L.songs[g.deck[0]])+'</div><div><div class="eyebrow">LIVE RESULT / '+(g.mode==='tour'?'STAGE 0'+(g.stage+1):'SINGLE')+'</div><h1>'+(more?'本场胜出':won?g.mode==='tour'?'巡演通关':'对邦胜利':'演出落幕')+'</h1><h2>'+L.bands[g.teams[g.winner].band]+' 赢得了这场对邦。</h2><p>共 '+g.round+' 回合 · 铺谱 '+g.stats.played+' 张 · 合成 '+g.stats.composed+' 首 · 成员技 '+g.stats.skills+' 次 · 乐队技 '+(g.stats.bandActs||0)+' 次 · 节拍牌 '+(g.stats.tactics||0)+' 张</p>'+ (more?'<h3>选择下一站的巡演奖励</h3><div class="rewardchoices">'+Object.keys(L.perks).filter(k=>!g.perks.includes(k)).map(k=>button('perk','<b>'+L.perks[k]+'</b><span>'+perkText[k]+'</span>','reward','data-id="'+k+'"')).join('')+'</div>':room?button('leavefriend','结束联机，回到大厅','primary'):button('replay','用此曲组再战　→','primary'))+(room?'':button('done','回到大厅','textbtn'))+button('status','舞台状态','textbtn')+button('log','演出记录 ↗','textbtn')+'</div></section>';
}
function piles(){const t=g.teams[0];function list(ids){const cnt={};ids.forEach(id=>cnt[id]=(cnt[id]||0)+1);return Object.entries(cnt).sort().map(([id,n])=>'<li>'+token(id,t.band)+'<span>'+L.label(id)+'</span><b>×'+n+'</b></li>').join('')||'<li>暂无</li>'}modalShow('演奏牌库','<div class="pilecols"><div><h3>抽牌堆 · '+t.draw.length+'</h3><ul>'+list(t.draw)+'</ul></div><div><h3>弃牌堆 · '+t.discard.length+'</h3><ul>'+list(t.discard)+'</ul></div></div>')}
function stageNext(k){if(!g||g.winner!==0||g.mode!=='tour'||g.stage>=2||!Object.hasOwn(L.perks,k)||g.perks.includes(k))return;Concert.reset();const s=g.stage+1,route=g.route||tourRoute(g.teams[0].band,g.teams[1].band,g.stage);g=newLive(g.teams[0].band,g.deck,s,'tour',s,[...g.perks,k],route[s],g.formation?'formation':'classic');g.route=route;clearPick();save();battle();window.scrollTo(0,0)}
document.addEventListener('change',e=>{
 const key=e.target.dataset.choice;
 if(key==='shop'){cabinetBand=Number(e.target.value);cabinetMember=L.teamMembers(cabinetBand)[0].id;shop();return}
 if(key==='memories'){memories(Number(e.target.value));return}
 if(key==='position'){
   const slot=Number(e.target.dataset.index),from=formationDraft.indexOf(e.target.value);
   if(from>=0)[formationDraft[slot],formationDraft[from]]=[formationDraft[from],formationDraft[slot]];
   formationEditor(formationBand);return;
 }
 if(key==='friendband'){friendBand=Number(e.target.value);friendHint='';friendLobby();return}
 if(key==='album'){albumBand=e.target.value;album();return}
 if(key!=='band'&&key!=='opponent')return;
 const i=Number(e.target.value),other=key==='band'?'opponent':'band';
 if(!Number.isInteger(i)||!L.bands[i])return;
 if(profile[other]===i)profile[other]=profile[key];
 profile[key]=i;albumBand=String(profile.band);save();home();
});
document.addEventListener('click',e=>{
 const el=e.target.closest('button[data-cmd]');if(!el||el.disabled)return;const cmd=el.dataset.cmd,id=el.dataset.id;
 switch(cmd){
 case 'friends':friendBand=profile.band;friendHint='';friendLobby();break;
 case 'friendback':exitFriends();break;
 case 'frienddeck':deckView(friendBand);break;
 case 'hostroom':startRoom('host');break;case 'joinroom':startRoom('guest');break;
 case 'replacefriend':close();connectFriend(id,FriendRoom.cleanCode(inviteText),false);break;
 case 'recoverroom':startRoom('guest',true);break;case 'reconnect':room?.retry();break;
 case 'friendexit':roomExitDialog();break;case 'leavefriend':exitFriends();break;
 case 'concede':close();friendMove(['yield']);break;
 case 'copyroom':{const code=FriendRoom.display(room.code);if(navigator.clipboard)navigator.clipboard.writeText(code).then(()=>el.textContent='已复制').catch(()=>note('房间码 '+code));else{const range=document.createRange();range.selectNodeContents(app.querySelector('.roomcode'));const selection=getSelection();selection.removeAllRanges();selection.addRange(range);note('已选中房间码，可复制')}break}
 case 'fxmode':profile.visuals=({full:'light',light:'off',off:'full'})[profile.visuals]||'full';Concert.reset();save();battle();break;
 case 'sound':profile.sound=!profile.sound;save();soundLabel();beep();break;
 case 'close':close();break;
 case 'home':if(room){roomExitDialog();break}close();home();window.scrollTo(0,0);break;
 case 'bench':showBench=!showBench;battle();break;case 'format':profile.format=profile.format==='formation'?'classic':'formation';save();home();break;
 case 'positions':formationEditor(screen==='friends'?friendBand:profile.band,true);break;
 case 'savepositions':if(L.validRoles(formationDraft)){profile.positions[formationBand]=[...formationDraft];save();close();if(screen==='friends')friendLobby();else home()}break;
 case 'shop':shop(true);break;case 'shopmember':cabinetMember=id;shop();break;case 'shoplook':cabinetLook=id;shop();break;case 'shopbuy':buyLook();break;
 case 'memories':memories(profile.band);break;case 'guide':guide();break;case 'beatguide':beatGuide();break;case 'credits':credits();break;case 'album':album();break;
 case 'bandbook':bandBook(Number(id));break;
 case 'detail':detail(id);break;case 'filter':albumBand=id;album();break;
 case 'band':profile.band=Number(id);save();home();break;case 'mode':profile.mode=id;save();home();break;
 case 'deck':deckView();break;
 case 'deckpick':draft=draft.includes(id)?draft.filter(n=>n!==id):[...draft,id];renderDeck();break;
 case 'savedeck':if(L.validDeck(draft,viewBand)){profile.decks[viewBand]=[...draft];save();close();if(screen==='friends')friendLobby();else home()}break;
 case 'resume':Concert.reset();clearPick();battle();break;
 case 'new':if(g&&(g.winner===null||(g.winner===0&&g.mode==='tour'&&g.stage<2)))modalShow('开始新的演出？','<p>当前巡演或对局的进度将被替换。</p>'+button('close','继续保留','sub')+' '+button('confirmnew','开始新演出','primary'));else begin();break;
 case 'confirmnew':close();begin();break;
 case 'pick':pick(/^\d+$/.test(id)?Number(id):id);break;
 case 'pin':if(room&&g?.teams[0].deck.includes(id)){close();clearPick();room.pin(id);break}if(g&&g.teams[0].deck.includes(id)){const t=g.teams[0];t.cueSong=t.cueSong===id?null:id;clearPick();save();close();battle()}break;
 case 'compose':composer();break;case 'skills':skillBook();break;
 case 'eraseMode':erasing=!erasing;picked=aim=null;swapping=false;battle();break;
 case 'erase':if(room){if(erasing)friendMove(['erase',Number(id)]);break}if(erasing&&g?.side===0&&L.erase(g,Number(id))){clearPick();save();battle()}break;
 case 'aim':{const c=picked===null?null:L.action(g,picked);if(c&&L.targets(g,c).some(u=>u.id===id)){aim=id;battle()}break}
 case 'play':{
   const c=g&&L.action(g,picked),follow=c?.id==='refill'?g.teams[0].cueSong||null:null;
   if(room){friendMove(follow?['play',picked,aim,follow]:['play',picked,aim]);break}
   if(g?.side===0&&L.apply(g,picked,aim,follow)){playSound(c);afterAction()}break
 }
 case 'swap':if(g?.side===0&&g.teams[0].swap){swapping=!swapping;erasing=false;picked=aim=null;battle()}break;
 case 'end':if(room){friendMove(['end']);break}if(g?.side===0&&L.endTurn(g))afterAction();break;
 case 'status':statusBook();break;
 case 'piles':piles();break;case 'log':logbook();break;case 'perk':stageNext(id);break;
 case 'replay':{Concert.reset();const b=g.teams[0].band,route=g.route||tourRoute(b,g.teams[1].band,g.stage);g=newLive(b,g.deck,g.mode==='tour'?0:1,g.mode,0,[],route[0],g.formation?'formation':'classic');g.route=route;clearPick();save();battle();break}
 case 'done':if(!(g.winner===0&&g.mode==='tour'&&g.stage<2)){g=null;save()}home();break;
 }
});
modal.addEventListener('close',schedule);
soundLabel();home();
