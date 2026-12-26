'use strict';
const Live = (() => {
  const expansion = typeof Ensemble !== 'undefined' ? Ensemble : require('./ensemble.js');
  const arrangements = typeof Arrangements !== 'undefined' ? Arrangements : require('./arrangements.js');
  const extra=typeof EncoreContent!=='undefined'?EncoreContent:require('./encore.js');
  const newDesign=Object.fromEntries(extra.songs.map(c=>[c.id,c.design]));
  const songDesign=id=>newDesign[id]||arrangements.songs[id.startsWith('track-')?id.split('-').at(-1):id];
  const bands = ['Afterglow', 'MyGO!!!!!', ...expansion.map(b=>b.name)];
  const members = [
    ['ran','美竹兰','主唱 / 吉他',16],['moca','青叶摩卡','吉他',15],['himari','上原绯玛丽','贝斯',18],['tomoe','宇田川巴','鼓',18],['tsugumi','羽泽鸫','键盘',16],
    ['tomori','高松灯','主唱',17],['anon','千早爱音','吉他',16],['rana','要乐奈','吉他',15],['soyo','长崎爽世','贝斯',18],['taki','椎名立希','鼓',17]
  ].map(([id,name,role,hp],i)=>({id,name,role,hp,band:Math.floor(i/5)}));
  expansion.forEach((group,i)=>group.members.forEach(m=>{
    const hp=/鼓|贝斯/.test(m.role)?18:/主唱/.test(m.role)?17:16;
    members.push({id:m.id,name:m.name,role:m.role,hp,band:i+2});
  }));
  const roster = Object.fromEntries(members.map(m=>[m.id,m]));

  const tracks = [
    ['roll','That Is How I Roll!','ran',0,1, 'hit',5],
    ['sky','Scarlet Sky','ran',2,2,'blast',4],
    ['sasanqua','Sasanqua','moca',1,1,'pierce',4],
    ['one','ONE OF US','moca',2,2,'hit',12],
    ['tsunagu','ツナグ、ソラモヨウ','himari',1,1,'guard',6],
    ['jamboree','Jamboree！Journey！','himari',0,1,'rally',3],
    ['hey','Hey-day狂騒曲(カプリチオ)','tomoe',2,2,'burst',7],
    ['yolo','Y.O.L.O！！！！！','tomoe',0,1,'hit',5],
    ['easy','Easy come, Easy go！','tsugumi',1,1,'heal',7],
    ['mayoi','迷星叫','tomori',0,1,'hit',5],
    ['uta','詩超絆','tomori',2,2,'blast',4],
    ['hekiten','碧天伴走','anon',1,1,'guard',6],
    ['melody','迷路日々','anon',0,1,'rally',3],
    ['noroshi','無路矢','rana',1,1,'pierce',4],
    ['silhouette','影色舞','rana',2,2,'hit',9],
    ['oto','音一会','soyo',1,1,'heal',7],
    ['bookmark','栞','soyo',0,1,'rally',4],
    ['hito','壱雫空','taki',2,2,'burst',7],
    ['senzai','潜在表明','taki',0,1,'hit',5]
  ].map(([id,name,owner,phase,cost,kind,n])=>({id,name,owner,phase,cost,kind,n,band:roster[owner].band}));
  expansion.forEach((group,i)=>group.songs.forEach((s,j)=>{
    const [,,,kind,n]=songDesign(s.id);
    tracks.push({id:s.id,name:s.name,owner:group.members[j%5].id,band:i+2,kind,n,bonus:'',recipe:[...s.recipe],cost:0,family:'song',jacket:{art:s.art,release:s.release,url:s.url}});
  }));
  tracks.push(...extra.songs.map(c=>({...c,band:roster[c.owner].band})));
  const songs=Object.fromEntries(tracks.map(c=>[c.id,c]));
  const defaults=[['roll','sasanqua','tsunagu','hey','easy','one','yolo'],['mayoi','hekiten','noroshi','oto','hito','uta','senzai']];
  expansion.forEach(group=>defaults.push(group.songs.slice(0,7).map(s=>s.id)));
  // A material has one performer per band, shared by its hand card, skill and score token.
  const materials=Object.fromEntries([
    ['c','Do','Do','人声','♪','ran','tomori'],
    ['e','Mi','Mi','人声','♪','ran','tomori'],
    ['g','Sol 单音','Sol','吉他单音','♩','moca','rana'],
    ['C','C 和弦','C','和弦','♬','ran','anon'],
    ['A','Am 和弦','Am','和弦','♬','moca','anon'],
    ['G','G 和弦','G','和弦','♬','tsugumi','rana'],
    ['b','根音低音','A₁','贝斯','♩','himari','soyo'],
    ['k','底鼓','Kick','鼓点','●','tomoe','taki'],
    ['s','军鼓','Snare','鼓点','×','tomoe','taki'],
    ['v','长弓','Arco','小提琴','♩'],['d','刮碟采样','Cut','采样','◉'],['p','节拍循环','Loop','音序','↻']
  ].map(([id,name,symbol,type,glyph,ag,mg])=>[id,{id,name,symbol,type,glyph,performers:[ag,mg]}]));
  const palettes=['cegCAGbks','cegCAGbks',...expansion.map(group=>Object.keys(group.parts).join(''))];
  expansion.forEach((group,i)=>Object.entries(group.parts).forEach(([id,owner])=>{materials[id].performers[i+2]=owner}));
  const gestures={
    '人声':['主唱',1,'hit','本回合首次唱旋律，下首歌效果 +1'],
    '吉他单音':['吉他',2,'pierce','单音穿盾'],
    '吉他和弦':['吉他',2,'hit','扫弦造成 2 点伤害'],
    '键盘和弦':['键盘',1,'hit','本回合首次弹和弦，额外抽 1 张'],
    '贝斯':['贝斯',1,'hit','为体力比例最低的其他队友加 1 盾'],
    '底鼓':['鼓',1,'hit','接在贝斯后，本回合首次返还 1 拍'],
    '军鼓':['鼓',1,'hit','先削掉目标 1 盾，再打 1 点'],
    '小提琴':['小提琴',2,'pierce','长弓穿盾；接在人声后，下首歌效果 +1'],
    '采样':['DJ',1,'hit','本回合首次切入采样，抽 1 张素材'],
    '音序':['音序编程',1,'hit','接在采样后，本回合首次返还 1 拍']
  };
  function material(band,id){
    const m=materials[id];if(!m)return null;
    const owner=m.performers[band];
    if(!owner)return null;
    const style=m.type==='和弦'?(roster[owner].role.includes('键盘')?'键盘和弦':'吉他和弦'):m.type==='鼓点'?m.name:m.type;
    const [part,n,kind,effect]=gestures[style];
    return {...m,owner,part,style,n,kind,effect,band,cost:1,family:'material'};
  }
  const scores={
    roll:['ckC',10,'accent'],sky:['ecGC',6,''],sasanqua:['ggA',10,''],one:['cbkC',13,'teamShield'],
    tsunagu:['bC',8,'accent'],jamboree:['cbA',5,'teamShield'],hey:['ksG',10,''],yolo:['sk',7,'draw'],
    easy:['eG',9,'shield'],mayoi:['ckA',10,'accent'],uta:['cekA',6,'teamHeal'],hekiten:['cC',8,'draw'],
    melody:['cbC',5,'accent'],noroshi:['ggA',10,''],silhouette:['gsGA',14,''],oto:['eb',9,'shield'],
    bookmark:['cbC',5,'teamShield'],hito:['ksG',10,''],senzai:['sg',7,'draw']
  };
  for(const c of tracks.filter(c=>c.band<2&&!c.added)){
    const [recipe,n,bonus]=scores[c.id];Object.assign(c,{recipe:[...recipe],n,bonus,cost:0,family:'song'});
    delete c.phase;
  }
  const skills=Object.fromEntries([
    ['ran','红线起音',3,'accent',3,'下一首歌曲的效果 +3，并写入 Do。','c'],
    ['moca','随手变奏',3,'copy',0,'重奏自己最近写下的吉他素材，再抽一张。'],
    ['himari','低音托底',3,'guard',5,'为一名队友加 5 盾，并写入贝斯根音。','b'],
    ['tomoe','重拍推进',3,'tempo',1,'本回合多 1 拍，并写入底鼓。','k'],
    ['tsugumi','和声补位',3,'heal',5,'为一名队友回复 5 点，并写入键盘 G 和弦。','G'],
    ['tomori','诗句拾音',3,'lyric',0,'写入 Do 与 Mi，直接铺好两个音。'],
    ['anon','试奏调弦',2,'rehearse',0,'扫出 C 和弦，抽一张牌并恢复换牌机会。','C'],
    ['rana','即兴滑奏',3,'pierce',3,'穿盾造成 3 点伤害，并写入 Sol。','g'],
    ['soyo','低弦共鸣',3,'bandGuard',2,'全队各得 2 盾，并写入贝斯根音。','b'],
    ['taki','节拍校准',3,'conduct',0,'写入军鼓；本回合合成歌曲后返还 1 拍。','s']
  ].map(([owner,name,cd,kind,n,text,ink])=>[owner,{id:'skill:'+owner,owner,name,cd,kind,n,text,ink,family:'skill',cost:0,band:roster[owner].band}]));
  const styles=['同伴合拍 · 加花编曲额外提高 1 点歌曲效果。','寻找和音 · 每次合成歌曲，体力比例最低的队友获得 2 点护盾。'];
  const passiveText={drawRich:'加花后抽 1 张素材。',healLow:'演出歌曲后，体力比例最低的队友回复 1 点。',accentRich:'加花后，下一首歌曲效果 +2。',healRich:'加花后全队回复 1 点。',shieldRich:'加花后全队获得 1 点护盾。'};
  const skillText={
    accent:n=>'下一首歌曲效果 +'+n,heal:n=>'为一名队友回复 '+n+' 点',guard:n=>'为一名队友加 '+n+' 盾',
    rally:n=>'全队回复 '+n+' 点',bandGuard:n=>'全队各得 '+n+' 盾',pierce:n=>'穿盾造成 '+n+' 点伤害',
    hit:n=>'造成 '+n+' 点伤害',burst:n=>'造成 '+n+' 点伤害，相邻各受 3 点',tempo:n=>'获得 '+n+' 拍',
    rehearse:()=>'抽一张牌并恢复换牌机会',conduct:()=>'本回合合成歌曲后返还 1 拍'
  };
  expansion.forEach((group,i)=>{
    styles.push(group.style[0]+' · '+passiveText[group.style[1]]);
    for(const m of group.members){
      const cd=m.kind==='rehearse'?2:3;
      skills[m.id]={id:'skill:'+m.id,owner:m.id,name:m.skill,kind:m.kind,n:m.n,cd,ink:m.ink,
        text:skillText[m.kind](m.n)+'，并写入'+label(m.ink)+'。',band:i+2,cost:0,family:'skill'};
    }
  });
  const tours=['暖场排练','周末对邦','终场安可'];
  const perks={hp:'体能训练',shield:'监听耳返',power:'返场排练'};
  const alive=t=>t.units.filter(u=>u.hp>0);
  const teamMembers=b=>members.filter(m=>m.band===b);
  const bandTracks=b=>tracks.filter(c=>c.band===b);
  const field=g=>[g.teams[g.side],g.teams[1-g.side]];
  const friendly=c=>['guard','heal','rally','bandGuard','accent','copy','tempo','lyric','rehearse','conduct','ensemble','amp','coverAlly','mend'].includes(c.kind);
  const multi=c=>['blast','rally','bandGuard'].includes(c.kind);
  const personal=c=>['accent','copy','tempo','lyric','rehearse','conduct','ensemble'].includes(c.kind);
  const targets=(g,c)=>personal(c)?alive(field(g)[0]).filter(u=>u.id===c.owner):alive(field(g)[friendly(c)?0:1]);
  const low=t=>alive(t).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];
  const room=8;
  const baseBeat=4,beatCap=8,carryCap=2;
  const tactics={
    count:{name:'数拍',cost:0,glyph:'+2',text:'立即获得 2 拍。'},
    restbar:{name:'延长休止',cost:1,glyph:'Ⅱ',text:'把下回合的预存补至 2 拍，可与留拍叠加。'},
    borrow:{name:'抢拍',cost:0,glyph:'↗',text:'立即获得 3 拍，下回合可用拍数减少 2。'},
    refill:{name:'过门补谱',cost:2,glyph:'♬',text:'从抽牌堆或弃牌堆补入最多两张素材，优先拿当前跟谱曲目缺少的素材。'}
  };
  const tacticPile=['count','count','restbar','borrow','refill'];
  function beats(t,active=true){
    const reserve=t.nextBeat||0,debt=t.beatDebt||0,cut=t.drag?1:0;
    const carry=active?Math.min(t.beat,carryCap):t.carry||0;
    return {reserve,debt,cut,carry,next:baseBeat+reserve+carry-debt-cut};
  }
  function tacticBlock(t,id){
    if(t.usedTactic)return '本回合已用节拍牌';
    if(t.beat<tactics[id].cost)return '需要 '+tactics[id].cost+' 拍';
    if(id==='restbar'&&(t.nextBeat||0)>=2)return '下回合已预存 2 拍';
    if((id==='count'||id==='borrow')&&t.beat>=beatCap)return '当前已满 8 拍';
    if(id==='refill'&&![...t.draw,...t.discard].some(k=>!!materials[k]))return '牌堆里没有可补的素材';
    return '';
  }
  function tacticOutcome(t,id){
    const simulated={...t,beat:t.beat-tactics[id].cost};
    if(id==='count'||id==='borrow')simulated.beat=Math.min(beatCap,simulated.beat+(id==='count'?2:3));
    if(id==='restbar')simulated.nextBeat=2;
    if(id==='borrow')simulated.beatDebt=2;
    return {beat:simulated.beat,reserve:simulated.nextBeat||0,debt:simulated.beatDebt||0,next:beats(simulated).next};
  }
  function validDeck(ids,b){
    return Array.isArray(ids)&&ids.length===7&&new Set(ids).size===7&&ids.every(id=>songs[id]?.band===b)&&new Set(ids.map(id=>songs[id].owner)).size===5;
  }
  function shuffled(values,state){
    const a=[...values];for(let i=a.length-1;i>0;i--){
      let random;
      if(Number.isInteger(state?.rng)){state.rng=(Math.imul(state.rng,1664525)+1013904223)>>>0;random=state.rng/4294967296}
      else random=Math.random();
      const j=Math.floor(random*(i+1));[a[i],a[j]]=[a[j],a[i]];
    }return a;
  }
  function draw(t,n){
    while(n-->0&&t.hand.length<7){if(!t.draw.length){t.draw=shuffled(t.discard,t);t.discard=[]}
      if(!t.draw.length)break;t.hand.push(t.draw.pop())}
  }
  function makeTeam(b,deck,hpBonus,perks,seed){
    const units=teamMembers(b).map(m=>({id:m.id,hp:m.hp+hpBonus,max:m.hp+hpBonus,shield:perks.includes('shield')?2:0,readyAt:1}));
    const randomState={rng:seed};
    const pile=shuffled([...palettes[b].repeat(2),...tacticPile],randomState);
    const hand=b<2?[...(b?'ckAb':'ckCb')]:[...songs[deck[0]].recipe];
    hand.push('count');
    for(const id of hand)pile.splice(pile.indexOf(id),1);
    const t={band:b,units,deck:[...deck],hand,draw:pile,discard:[],score:[],perks:[...perks],beat:4,accent:0,playedSong:false,usedSkill:false,swap:true,refund:false};
    if(seed!==undefined)t.rng=randomState.rng;
    resetParts(t);draw(t,5-hand.length);return t;
  }
  function resetParts(t){t.players=[];t.usedAct=false;t.usedTactic=false;t.skillOwner=null;t.bowReturn=false;t.didSwap=false;t.sang=false;t.keysDrew=false;t.sampled=false;t.grooved=false}
  function dropAbsentCards(t){
    const available=new Set(alive(t).map(u=>u.id));
    for(const pile of ['hand','draw','discard'])t[pile]=t[pile].filter(id=>Object.hasOwn(tactics,id)||available.has(materials[id].performers[t.band]));
  }
  function echo(t){return t.score.findLast(id=>materials[id].performers[t.band]==='moca')}
  function create(b,deck,level=1,mode='tour',stage=0,perks=[],opponent=b===0?1:0,duel=null){
    if(!validDeck(deck,b))throw Error('曲组需要七首歌并覆盖五位成员');
    if(opponent===b||!defaults[opponent])throw Error('请选择另一支对手乐队');
    const other=[...(duel?duel.deck:defaults[opponent])];
    if(duel&&!validDeck(other,opponent))throw Error('对手曲组无效');
    if(!duel&&level===2&&opponent<2)other[opponent===0?5:6]=opponent===0?'sky':'silhouette';
    return {v:6,mode,stage,level,deck:[...deck],perks:[...perks],teams:[makeTeam(b,deck,perks.includes('hp')?3:0,perks,duel?.seed),makeTeam(opponent,other,[-3,0,2][level],[],duel?(duel.seed^0x9e3779b9)>>>0:undefined)],side:0,round:1,seq:0,winner:null,events:[],stats:{played:0,composed:0,skills:0}};
  }
  const roles={strike:'主攻',guard:'守护',amp:'增幅',mend:'治疗',disrupt:'干扰'};
  const defaultRoles=['strike','amp','guard','disrupt','mend'];
  const validRoles=list=>Array.isArray(list)&&list.length===5&&new Set(list).size===5&&list.every(k=>Object.hasOwn(roles,k));
  function arrangeRoles(list){
    if(!Array.isArray(list)||list.length!==5)return [...defaultRoles];
    const seen=new Set(),positions=list.map(k=>{if(!Object.hasOwn(roles,k)||seen.has(k))return null;seen.add(k);return k});
    const vacant=defaultRoles.filter(k=>!seen.has(k));
    return positions.map(k=>k||vacant.shift());
  }
  function formation(g,lineups=[],legacy=false){
    g.formation=true;
    g.teams.forEach((t,i)=>{
      const positions=legacy?(lineups[i]||['strike','amp','guard','strike','amp']):arrangeRoles(lineups[i]);
      t.acted=[];t.units.forEach((u,j)=>{u.position=positions[j]});
    });
    return g;
  }
  function actor(t){return alive(t).find(u=>!t.acted?.includes(u.id))}
  function advance(g){
    const [t,r]=field(g),u=actor(t);t.acted.push(u.id);
    if(!actor(r)&&!actor(t)){
      g.round++;
      for(const team of g.teams){
        team.acted=[];team.beat=beats(team).next+(team.drag?1:0);team.nextBeat=team.beatDebt=0;
        team.playedSong=team.usedSkill=team.refund=false;team.swap=true;resetParts(team);
      }
      for(const seat of [1-g.side,g.side]){
        const team=g.teams[seat];const saved=g.side;g.side=seat;startPhrases(g,team);g.side=saved;
        if(g.winner!==null)return;
        draw(team,Math.max(0,5-team.hand.length));
      }
      // Alternate the opening seat each round even after a knockout changes the last turn.
      g.side=(g.round-1)%2;
    }else if(actor(r))g.side=1-g.side;
    const next=actor(g.teams[g.side]);
    if(next)for(const ally of g.teams[g.side].units)if(ally.coveredBy===next.id)delete ally.coveredBy;
  }
  function positionCard(t){
    const u=actor(t);if(!u)return null;
    const [name,kind,n,text]={
      strike:['强奏','hit',4,'对一名对手造成 4 点伤害。'],
      guard:['护奏','coverAlly',3,'目标获得 3 盾。替队友承受单体主击，持续到自己下次行动。'],
      amp:['应援','amp',3,'为目标的下次攻击增伤 3，不叠加。'],
      mend:['安可疗音','mend',4,'回复一位队友 4 点体力并清除残响，隔轮可用。'],
      disrupt:['切分干扰','disrupt',3,'削去目标 2 盾，其下次攻击主效果减少 3，不叠加。']
    }[u.position];
    return {id:'position',name,kind,n,text,owner:u.id,band:t.band,family:'position',cost:0};
  }
  function migrate(old){
    if(old?.v===6&&old.formation&&old.mode!=='duel'){
      for(const team of old.teams){const positions=arrangeRoles(team.units.map(u=>u.position));team.units.forEach((u,i)=>{u.position=positions[i]})}
    }
    if(!old||old.v===6)return old;
    if(old.v===5){
      const teams=old.teams.map(t=>{
        const draw=[...t.draw],discard=[...t.discard],pile=draw.length>=discard.length?draw:discard;
        const size=pile.length,extra=tacticPile.slice(1);
        extra.forEach((id,i)=>pile.splice(Math.floor((i+.5)*size/extra.length)+i,0,id));
        draw.push('count');
        return {...t,draw,discard,beat:Math.min(beatCap,t.beat),usedTactic:false,beatDebt:0};
      });
      return {...old,v:6,teams};
    }
    if(old.v===4){
      const g={...old,v:5,last:null,teams:old.teams.map(t=>{
        const fresh={...t,score:[...t.score]};
        // Each old six-material set had three copies. Revoice the third copies
        // across all piles, preserving their positions and each pile's length.
        const seen={},replacement={c:'b',e:'k',g:'s',C:'b',A:'k',G:'s'};
        for(const pile of ['hand','draw','discard'])fresh[pile]=t[pile].map(id=>{
          seen[id]=(seen[id]||0)+1;return seen[id]===3?replacement[id]:id;
        });
        resetParts(fresh);dropAbsentCards(fresh);return fresh;
      })};
      g.events=[...g.events,'已按成员分配声部。旧谱面按音高继承，素材牌已配入鼓点与低音。'];return migrate(g);
    }
    if(old.v!==3)return null;
    const g=create(old.teams[0].band,old.deck,old.level,old.mode,old.stage,old.perks);
    for(const key of ['side','round','winner','scored'])g[key]=old[key];
    g.teams.forEach((t,i)=>t.units.forEach(u=>{const p=old.teams[i].units.find(x=>x.id===u.id);u.hp=Math.min(p.hp,u.max);u.shield=p.shield}));g.teams.forEach(dropAbsentCards);
    g.events=[...old.events,'已切换到编曲规则，体力、护盾和巡演站次已继承，双方重新领取素材。'];return g;
  }
  // First reserve the exact recipe. Embellishments can spend only remaining tokens.
  function match(score,c,rich=false){
    const left=[...score],missing=[],consumed=[];
    for(const id of c.recipe){const i=left.indexOf(id);if(i<0)missing.push(id);else consumed.push(...left.splice(i,1))}
    if(rich)for(const [name,parts] of [['旋律或和弦',['人声','吉他单音','和弦','小提琴']],['节奏声部',['贝斯','鼓点','采样','音序']]]){
      const i=left.findIndex(id=>parts.includes(materials[id].type));if(i<0)missing.push(name);else consumed.push(...left.splice(i,1))
    }
    return {missing,left,consumed};
  }
  const rhythm=id=>['b','s','k','d','p'].includes(id);
  const voice=id=>id==='c'||id==='e';
  const chord=id=>['C','A','G'].includes(id);
  const hasBowLine=t=>t.score.some((id,i)=>id==='v'&&voice(t.score[i-1]));
  const hasTwoVoices=t=>t.score.includes('c')&&t.score.includes('e');
  const hasRelay=t=>(t.players||[]).length;
  const types=t=>new Set(t.score.map(id=>materials[id].type)).size;
  const conditions={
    tempoCard:['本轮已打出节拍牌',t=>t.usedTactic],
    banked:['已为下轮预存拍子',t=>(t.nextBeat||0)>0],
    relay:['本回合已有三位成员打出手牌',t=>hasRelay(t)>=3],
    duet:['本回合已有两位成员打出手牌',t=>hasRelay(t)>=2],
    crisis:['有在场队友体力不超过一半',t=>alive(t).some(u=>u.hp*2<=u.max)],
    allFive:['我方五人都在场',t=>alive(t).length===5],
    rich:['加花演奏',(t,r,c)=>c.rich],
    spare:['演出后还会余下素材',(t,r,c)=>match(t.score,c,c.rich).left.length>0],
    drumEnd:['谱尾是鼓点',t=>['k','s'].includes(t.score.at(-1))],
    lastBeat:['当前至多剩一拍',t=>t.beat<=1],
    thin:['手牌至多两张',t=>t.hand.length<=2],
    order:['谱中有连续且同序的本曲配方',(t,r,c)=>t.score.join('').includes(c.recipe.join(''))],
    hurt:['有在场队友受伤',t=>alive(t).some(u=>u.hp<u.max)],
    swap:['本回合已经换过牌',t=>!!t.didSwap],
    repeat:['谱中有两枚相同素材',t=>new Set(t.score).size<t.score.length],
    first:['本场尚未演出具名歌曲',t=>!t.lastSong],
    fullBeat:['当前至少三拍',t=>t.beat>=3],
    frontVoice:['谱首是人声',t=>voice(t.score[0])],
    newSong:['上一首具名歌曲与本曲不同',(t,r,c)=>!!t.lastSong&&t.lastSong!==c.id],
    skill:['本回合已发动成员技',t=>t.usedSkill],
    shielded:['有队友至少持有三点护盾',t=>alive(t).some(u=>u.shield>=3)],
    mixed:['谱中有三种不同声部类型',t=>types(t)>=3],
    noSkill:['本回合尚未发动成员技',t=>!t.usedSkill],
    foeShield:['有对手持盾',(t,r)=>alive(r).some(u=>u.shield>0)],
    tailChord:['谱尾是和弦',t=>chord(t.score.at(-1))],
    rhythmFirst:['谱首是低音、鼓、采样或音序',t=>rhythm(t.score[0])],
    bowAfterVoice:['谱面上人声紧接长弓',hasBowLine],
    sample:['谱中有刮碟采样',t=>t.score.includes('d')],
    roundFour:['已到第四回合或以后',(t,r,c,g)=>g.round>=4],
    reserve:['谱面至少已有五枚素材',t=>t.score.length>=5],
    loop:['谱中有节拍循环',t=>t.score.includes('p')],
    oddScore:['当前谱面素材数为奇数',t=>t.score.length%2===1],
    bothVoices:['谱中同时有 Do 与 Mi',hasTwoVoices],
    noVoice:['谱中没有人声',t=>!t.score.some(voice)],
    fullHand:['手牌至少五张',t=>t.hand.length>=5],
    foeScore:['对手谱面有素材',(t,r)=>r.score.length>0],
    bow:['谱中有小提琴长弓',t=>t.score.includes('v')],
    tailVoice:['谱尾是人声',t=>voice(t.score.at(-1))],
    tailMi:['谱尾是 Mi',t=>t.score.at(-1)==='e'],
    tailDo:['谱尾是 Do',t=>t.score.at(-1)==='c']
  };
  const rewardText={
    beat:'获得 1 拍',nextBeat:'下回合多 1 拍（最多储存 2 拍）',charge:'下首歌曲效果 +2',
    pierce:'对体力比例最低的对手穿盾追击 3 点',pierceAll:'穿盾追击所有对手各 1 点',
    strip:'削去所有对手各 2 盾',shatter:'击碎持盾最多的对手的全部护盾',
    heal:'体力比例最低的队友回复 3 点',cover:'体力比例最低的队友获得 3 盾',
    bandShield:'在场队友各得 1 盾',bandHeal:'在场队友各回复 1 点',
    rest:'剩余冷却最长的队友成员技提前 1 回合',chorusRest:'所有在场成员的技能冷却提前 1 回合',
    draw:'抽 1 张素材',search:'从牌堆取一张最接近成曲的配方缺牌',
    seekVocal:'从牌堆取一张人声',seekChord:'从牌堆取一张和弦',seekRhythm:'从牌堆取一张节奏声部',
    retune:'抽 1 张牌并重置换牌机会',cut:'擦去对手谱尾一枚素材',
    saveFirst:'结算后在谱面写回配方第一枚',saveBow:'结算后写回长弓，小提琴手获得 2 盾',
    doubleTail:'将余谱最后一枚再写一次',echo:'从牌堆取回与结算后谱尾相同的一张素材'
  };
  function takeFromPiles(t,accept){
    if(t.hand.length>=7)return false;
    for(const pile of [t.draw,t.discard]){
      const i=pile.findLastIndex(accept);
      if(i!==-1){t.hand.push(pile.splice(i,1)[0]);return true}
    }
    return false;
  }
  function findMissing(t){
    const candidates=t.deck.map(id=>match(t.score,songs[id]).missing).filter(list=>list.length).sort((a,b)=>a.length-b.length);
    return candidates.some(list=>takeFromPiles(t,id=>list.includes(id)));
  }
  function refillMaterials(t,follow){
    const missing=id=>match([...t.score,...t.hand.filter(k=>materials[k])],songs[id]).missing;
    const needs=follow?missing(follow):t.deck.map(missing).filter(list=>list.length).sort((a,b)=>a.length-b.length)[0]||[];
    const start=t.hand.length;
    for(let i=0;i<2&&t.hand.length<7;i++){
      const index=needs.findIndex(id=>takeFromPiles(t,key=>key===id));
      if(index>=0)needs.splice(index,1);
      else if(!takeFromPiles(t,key=>!!materials[key]))break;
    }
    return t.hand.slice(start);
  }
  const drawMaterial=t=>takeFromPiles(t,key=>!!materials[key]);
  function rest(u,round){if(u)u.readyAt=Math.max(round,u.readyAt-1)}
  function reserveBeat(t){t.nextBeat=Math.min(2,(t.nextBeat||0)+1)}
  function addNote(t,id){if(id&&t.score.length<room)t.score.push(id)}
  function accent(t,n){t.accent=Math.min(6,t.accent+n)}
  const rewards={
    beat:t=>t.beat++,nextBeat:reserveBeat,charge:t=>accent(t,2),
    pierce:(t,r)=>{const u=low(r);if(u)damage(u,3,true)},pierceAll:(t,r)=>alive(r).forEach(u=>damage(u,1,true)),
    strip:(t,r)=>alive(r).forEach(u=>u.shield=Math.max(0,u.shield-2)),
    shatter:(t,r)=>{const u=alive(r).sort((a,b)=>b.shield-a.shield)[0];if(u)u.shield=0},
    heal:t=>recover(low(t),3),cover:t=>protect(low(t),3),bandShield:t=>alive(t).forEach(u=>protect(u,1)),bandHeal:t=>alive(t).forEach(u=>recover(u,1)),
    rest:(t,r,c,g)=>rest(alive(t).sort((a,b)=>b.readyAt-a.readyAt)[0],g.round),
    chorusRest:(t,r,c,g)=>alive(t).forEach(u=>rest(u,g.round)),draw:drawMaterial,
    search:findMissing,seekVocal:t=>takeFromPiles(t,voice),seekChord:t=>takeFromPiles(t,chord),seekRhythm:t=>takeFromPiles(t,rhythm),
    retune:t=>{draw(t,1);t.swap=true},cut:(t,r)=>r.score.pop(),
    saveFirst:(t,r,c)=>addNote(t,c.recipe[0]),
    saveBow:t=>{addNote(t,'v');const u=alive(t).find(u=>u.id==='yashio-rui');if(u)protect(u,2)},
    doubleTail:t=>addNote(t,t.score.at(-1)),echo:t=>{const last=t.score.at(-1);return takeFromPiles(t,id=>id===last)}
  };
  const phraseEffects={
    regen:{name:'延音',text:'接下来两次己方回合开始时，各回复 2 点体力。',charges:2},
    ring:{name:'残响',text:'接下来两次己方回合开始时，各受 2 点伤害，可用护盾抵挡。',charges:2},
    mark:{name:'重音标记',text:'下次被单体攻击选中时，额外受到 3 点伤害，随后移除标记。',charges:1},
    ward:{name:'消音屏障',text:'下次受到直接攻击时，先减免 3 点，再结算护盾。',charges:1},
    free:{name:'自由拍',text:'下一次打出这位成员的素材手牌免 1 拍，零拍时也能打出。',charges:1},
    relay:{name:'伴奏接力',text:'接下来两次打出这位成员的手牌时，为体力比例最低的其他队友加 2 盾。',charges:2},
    drag:{name:'切断节拍',text:'对方下回合少 1 拍，开始回合后解除。',charges:1},
    cleanse:{name:'净音',text:'立即移除该成员身上的残响和重音标记。'}
  };
  const recipients={target:'选中成员',owner:'领衔成员',weakAlly:'体力比例最低的队友',weakEnemy:'体力比例最低的对手',opponents:'对手乐队'};
  function phrase(c){
    const spec=c.family==='skill'?arrangements.memberPhrases[c.owner]:c.family==='song'?arrangements.phrases[c.id.split('-').at(-1)]:null;
    if(!spec)return null;
    const [id,to]=spec;return {...phraseEffects[id],id,to,recipient:recipients[to]};
  }
  function statusList(u){
    return Object.keys(u.status||{}).filter(id=>u.status[id]>0).map(id=>({...phraseEffects[id],id,left:u.status[id]}));
  }
  function freeMaterial(t,c){return c.family==='material'&&!!t.units.find(u=>u.id===c.owner)?.status?.free}
  function givePhrase(g,c,chosen,details){
    const fx=phrase(c);if(!fx)return;
    const [t,r]=field(g);
    if(fx.id==='drag'){r.drag=true;details.push('切断节拍 · 对手下回合少 1 拍');return}
    const u=fx.to==='target'?chosen:fx.to==='owner'?t.units.find(u=>u.id===c.owner):fx.to==='weakAlly'?low(t):low(r);
    if(!u||u.hp<=0)return;
    u.status??={};
    if(fx.id==='cleanse'){delete u.status.ring;delete u.status.mark}
    else u.status[fx.id]=fx.charges;
    details.push(roster[u.id].name+' · '+fx.name);
  }
  function startPhrases(g,t){
    const details=[];
    for(const u of alive(t)){
      if(u.status?.regen){u.status.regen--;details.push(roster[u.id].name+' 延音 +'+recover(u,2))}
      if(u.status?.ring){u.status.ring--;details.push(roster[u.id].name+' 残响 −'+damage(u,2)+(u.hp===0?' 退场':''))}
    }
    if(t.drag){t.beat--;t.drag=false;details.push('切断节拍 −1 拍')}
    if(details.length){log(g,'回合开始　'+details.join(' / '));dropAbsentCards(t);if(!alive(t).length)g.winner=1-g.side}
  }

  function signature(c){
    if(c.family==='skill')return arrangements.members[c.owner];
    if(c.family==='song'&&c.id!=='jam')return songDesign(c.id).slice(1,3);
    return null;
  }
  function feature(c,g,side=g?.side){
    const pair=signature(c);if(!pair)return null;
    const [condition,reward]=pair;
    const met=g?!!conditions[condition][1](g.teams[side],g.teams[1-side],c,g):null;
    return {name:c.family==='song'?songDesign(c.id)[0]:'个人特技',condition:conditions[condition][0],effect:rewardText[reward],reward,met};
  }
  const acts=[
    {name:'五人接力',when:'本回合三位不同成员打出手牌',effect:'参与的在场成员各得 2 盾，获得 1 拍',ready:t=>hasRelay(t)>=3,
      play:t=>{alive(t).filter(u=>t.players.includes(u.id)).forEach(u=>protect(u,2));t.beat++}},
    {name:'拾句成诗',when:'谱中有两位演奏者，且还有空格',effect:'把谱首素材抄到谱尾，体力比例最低的队友回复 2 点',ready:t=>t.score.length<room&&new Set(t.score.map(id=>materials[id].performers[t.band])).size>=2,
      play:t=>{addNote(t,t.score[0]);recover(low(t),2)}},
    {name:'寻找星星',when:'谱中有三种声部类型',effect:'从牌堆找一张最接近成曲的配方缺牌，下首歌曲效果 +2',ready:t=>types(t)>=3,
      play:t=>{findMissing(t);accent(t,2)}},
    {name:'聚光交棒',when:'本回合成员技已发动',effect:'刚发动技能的在场成员冷却提前 1 回合，获得 2 盾；抽 1 张素材',ready:t=>!!t.skillOwner,
      play:(t,r,g)=>{const u=alive(t).find(u=>u.id===t.skillOwner);if(u){rest(u,g.round);protect(u,2)}drawMaterial(t)}},
    {name:'齐奏指令',when:'谱首三枚与一首已装备歌曲的前三枚顺序一致',effect:'削去所有对手各 3 盾，下首歌曲效果 +3',
      ready:t=>t.score.length>=3&&t.deck.some(id=>songs[id].recipe.length>=3&&songs[id].recipe.slice(0,3).join('')===t.score.slice(0,3).join('')),
      play:(t,r)=>{alive(r).forEach(u=>u.shield=Math.max(0,u.shield-3));accent(t,3)}},
    {name:'微笑游行',when:'谱中有采样或鼓点，且有队友受伤',effect:'每位受伤队友回复 1 点；持盾者花 1 盾，改为回复 3 点',
      ready:t=>t.score.some(id=>['d','k','s'].includes(id))&&alive(t).some(u=>u.hp<u.max),
      play:t=>alive(t).filter(u=>u.hp<u.max).forEach(u=>{const spend=u.shield>0;if(spend)u.shield--;recover(u,spend?3:1)})},
    {name:'蝶翼延音',when:'谱中人声紧接长弓，本回合尚未唱歌',effect:'下首歌曲效果 +2；本回合演出具名歌曲后，再写入一枚长弓',
      ready:t=>hasBowLine(t)&&!t.playedSong,play:t=>{accent(t,2);t.bowReturn=true}},
    {name:'采样过载',when:'本回合打过采样，谱中有鼓点',effect:'擦去最早的一枚鼓点，获得 2 拍，从牌堆找一张刮碟采样',
      ready:t=>t.sampled&&t.score.some(id=>id==='k'||id==='s'),play:t=>{t.score.splice(t.score.findIndex(id=>id==='k'||id==='s'),1);t.beat+=2;takeFromPiles(t,id=>id==='d')}},
    {name:'假面三幕',when:'谱中备有本幕的声部，每发动一次便进入下一幕',effect:'第一幕人声削全敌 2 盾；第二幕吉他对最低体力比例的对手穿盾 4 点；第三幕键盘给全队 2 盾',
      ready:t=>t.score.some([voice,id=>['C','g','A'].includes(id),id=>id==='G'][(t.actPhase||0)%3]),
      play:(t,r)=>{const phase=t.actPhase||0;if(phase===0)rewards.strip(t,r);if(phase===1)damage(low(r),4,true);if(phase===2)alive(t).forEach(u=>protect(u,2));t.actPhase=(phase+1)%3}},
    {name:'循环工作站',when:'谱中有节拍循环、另一种素材和一个空格',effect:'复制最近一枚非循环素材到谱尾，再抽一张',ready:t=>t.score.includes('p')&&t.score.some(id=>id!=='p')&&t.score.length<room,
      play:t=>{addNote(t,t.score.findLast(id=>id!=='p'));draw(t,1)}},
    {name:'极夜微光',when:'有队友体力不超过一半，谱中有和弦',effect:'体力比例最低的队友回复 4 点，并立刻结束其个人冷却',ready:t=>conditions.crisis[1](t)&&t.score.some(chord),
      play:(t,r,g)=>{const u=low(t);recover(u,4);u.readyAt=g.round}},
    {name:'双声交锋',when:'本回合两位主唱都打过手牌',effect:'从牌堆依次取回两位主唱各一张素材，并为下回合储存 1 拍',
      ready:t=>['suga-raika','mahashi-miku'].every(id=>t.players?.includes(id)),
      play:t=>{for(const owner of ['suga-raika','mahashi-miku'])takeFromPiles(t,id=>materials[id]?.performers[t.band]===owner);reserveBeat(t)}}
  ];
  function actStatus(g,side=g.side){
    const t=g.teams[side],act=acts[t.band];
    const cue=t.band===8?'当前'+['第一幕 · 人声','第二幕 · 吉他','第三幕 · 键盘'][t.actPhase||0]:act.when;
    let progress='';
    if(t.band===0)progress='手牌接力 '+hasRelay(t)+'/3 人';
    if(t.band===2)progress='谱面声部 '+types(t)+'/3 类';
    if(t.band===3&&t.skillOwner)progress='聚光成员 · '+roster[t.skillOwner].name;
    if(t.band===4){
      const opening=t.score.slice(0,3).join('');
      const available=t.deck.map(id=>songs[id]).filter(c=>c.recipe.length>=3&&c.recipe.join('').startsWith(opening));
      progress=available.length?'可齐奏《'+available[0].name+'》 · '+available[0].recipe.slice(0,3).map(label).join(' → '):'谱首已偏离，可以先合成或擦谱';
    }
    if(t.band===7)progress=t.sampled?'采样已入场':'本回合还没有打出采样手牌';
    if(t.band===11)progress=['suga-raika','mahashi-miku'].map(id=>(t.players?.includes(id)?'✓ ':'○ ')+roster[id].name).join('　');
    return {...act,cue,progress,met:!t.usedAct&&act.ready(t),used:!!t.usedAct};
  }

  const jamPower=round=>8+Math.min(14,Math.max(0,round-9)*2);
  function action(g,slot){
    if(g.winner!==null)return null;const [t]=field(g);
    if(Number.isInteger(slot)){
      const id=t.hand[slot];
      return Object.hasOwn(tactics,id)?{...tactics[id],id,owner:alive(t)[0].id,band:t.band,n:0,kind:'ensemble',family:'tactic'}:material(t.band,id);
    }
    if(slot==='band'){const act=acts[t.band];return {id:'band',name:act.name,kind:'ensemble',family:'band',owner:alive(t)[0].id,band:t.band,n:0,text:act.effect}}
    if(slot==='position'&&g.formation)return positionCard(t);
    if(slot==='solo'&&g.formation&&actor(t).position!=='strike')return {id:'solo',name:'短独奏',owner:actor(t).id,band:t.band,kind:'pierce',n:2,family:'position',cost:0,text:'穿过护盾，对一名对手造成 2 点伤害。'};
    if(slot==='kanata'&&g.formation&&t.band===10)return {id:'kanata',name:'泽海奏多 · 键盘应答',owner:actor(t).id,band:10,kind:'guard',n:4,family:'guest',cost:1,text:'花 1 拍召来键盘应答。给一位队友 4 盾，写入 G 和弦。占用本次行动，每场一次。'};
    if(slot==='jam')return {id:'jam',name:'即兴尾奏',kind:'pierce',n:jamPower(g.round),owner:(g.formation?actor(t):alive(t)[0]).id,family:'song',band:t.band};
    if(typeof slot!=='string')return null;
    const [type,id]=slot.split(':');
    if(type==='skill'&&skills[id]?.band===t.band)return skills[id];
    if((type==='song'||type==='rich')&&t.deck.includes(id))return {...songs[id],owner:g.formation&&!g.fixedLead?actor(t).id:songs[id].owner,rich:type==='rich'};
    return null;
  }
  function why(g,slot){
    const c=action(g,slot);if(!c)return '不可用';const [t]=field(g);
    if(g.formation&&(['skill','material'].includes(c.family)||g.fixedLead&&c.family==='song')&&c.owner!==actor(t)?.id)return '轮到'+roster[actor(t).id].name+'行动';
    if(c.family==='position'){
      if(c.kind==='mend'&&actor(t).mendAt>g.round)return '下轮可用';
      if(c.kind==='mend'&&!alive(t).some(u=>u.hp<u.max||u.status?.ring))return '队友体力已满';
      return '';
    }
    if(c.family==='guest')return t.guestUsed?'本场已应答':!t.beat?'需要 1 拍':t.score.length>=room?'谱面已满':'';
    if(c.family==='band'){const a=actStatus(g);return a.used?'本回合已用乐队技':a.met?'':a.cue}
    if(c.family==='tactic')return tacticBlock(t,c.id);
    if(c.family==='material')return !t.units.some(u=>u.id===c.owner&&u.hp>0)?'演奏者已退场':!t.beat&&!freeMaterial(t,c)?'拍点用完':t.score.length>=room?'谱面已满，先合成或擦谱':'';
    if(c.family==='song'){
      if(t.playedSong)return '本回合已演出歌曲';
      if(c.rich&&t.beat<2)return '加花需要 2 拍，基础演出免费';
      if(c.id==='jam')return t.score.length<4?'需要四枚任意素材':'';
      const missing=match(t.score,c,c.rich).missing;
      return missing.length?'还缺 '+missing.map(label).join('、'):'';
    }
    const u=t.units.find(x=>x.id===c.owner);
    if(!u.hp)return '成员已退场';
    if(!g.formation&&t.usedSkill)return '本回合已发动成员技';
    if(u.readyAt>g.round)return '冷却 '+(u.readyAt-g.round)+' 回合';
    if(c.kind==='copy'&&!echo(t))return '需要摩卡已写入的吉他素材';
    if(t.score.length+(c.kind==='lyric'?2:c.ink||c.kind==='copy'?1:0)>room)return '谱面空间不足';
    return '';
  }
  function label(id){const m=materials[id];return m?(m.type==='和弦'?m.symbol+' 和弦':m.name):tactics[id]?.name||id}
  const attacking=c=>['hit','pierce','blast','burst'].includes(c.kind);
  function intercept(g,c,target){
    if(!g.formation||!attacking(c)||multi(c)||!target?.coveredBy)return null;
    return field(g)[1].units.find(u=>u.id===target.coveredBy&&u.hp>0&&u!==target)||null;
  }
  function amount(t,c){
    const u=t.units.find(u=>u.id===c.owner);
    const bonus=attacking(c)?(u?.amp||0)-(u?.muted||0)+(u?.position==='strike'&&c.family!=='position'?2:0):0;
    return Math.max(0,c.n+bonus+(c.family==='song'?t.accent+(c.rich?(t.band?4:5):0)+(t.perks.includes('power')?2:0):0));
  }
  function log(g,txt){g.events.push(txt);if(g.events.length>80)g.events.shift()}
  function protect(u,n){const a=Math.min(12-u.shield,n);u.shield+=a;return a}
  function recover(u,n){const a=Math.min(u.max-u.hp,n);u.hp+=a;return a}
  function damage(u,n,pierce=false){const blocked=pierce?0:Math.min(u.shield,n);u.shield-=blocked;const a=Math.min(u.hp,n-blocked);u.hp-=a;return a}
  const effects={hit:n=>'单体伤害 '+n,pierce:n=>'穿盾伤害 '+n,burst:n=>'单体伤害 '+n+'，相邻各受 3 点',blast:n=>'敌方全体伤害 '+n,guard:n=>'单体护盾 +'+n,heal:n=>'单体回复 '+n,rally:n=>'全队回复 '+n};
  const bonuses={accent:'下一首效果 +2',teamShield:'全队护盾 +2',teamHeal:'全队回复 3',shield:'目标再得 3 盾',draw:'抽 1 张素材'};
  function describe(c){if(['skill','band','tactic','position','guest'].includes(c.family))return c.text;if(c.family==='material')return c.effect+' · 入谱 '+label(c.id);return effects[c.kind](c.n)+(c.bonus?'；'+bonuses[c.bonus]:'')}
  function apply(g,slot,id,follow=null){
    if(why(g,slot))return false;const c=action(g,slot),[t,r]=field(g),opts=targets(g,c);
    if(follow!==null&&(c.id!=='refill'||!t.deck.includes(follow)))return false;
    const group=multi(c)?opts:opts.filter(u=>u.id===id);if(!group.length)return false;
    const featureBefore=feature(c,g);
    const n=amount(t,c),details=[];const change=(u,s)=>details.push(roster[u.id].name+s);
    const musician=t.units.find(u=>u.id===c.owner),charged=g.formation&&attacking(c)?musician.amp||0:0;
    let protectedTarget=null;
    if(g.formation&&attacking(c)){
      musician.amp=0;if(musician.muted){details.push('干扰生效 · 主击 −3');musician.muted=0}
      const guard=intercept(g,c,group[0]);
      if(guard){
        protectedTarget=group[0].id;details.push(roster[guard.id].name+' 拦下主击');group[0]=guard;
      }
    }
    function hit(u,v,p,primary=false){
      if(primary&&!multi(c)&&u.status?.mark){v+=3;u.status.mark=0;details.push('重音标记 +3')}
      if(u.status?.ward){v=Math.max(0,v-3);u.status.ward=0;details.push('消音屏障减伤')}
      change(u,' −'+damage(u,v,p)+(u.hp===0?' 退场':''));
    }
    for(const u of group){
      if(c.style==='军鼓'&&u.shield){u.shield--;change(u,' 护盾 −1')}
      if(['hit','pierce','blast','burst'].includes(c.kind))hit(u,n,c.kind==='pierce',true);
      if(['guard','bandGuard'].includes(c.kind))change(u,' 护盾 +'+protect(u,n));
      if(['heal','rally'].includes(c.kind))change(u,' 回复 '+recover(u,n));
    }
    if(c.kind==='burst'){const i=r.units.indexOf(group[0]);for(const u of [r.units[i-1],r.units[i+1]])if(u?.hp>0)hit(u,3)}
    if(c.family==='guest'){
      t.guestUsed=true;t.beat--;addNote(t,'G');details.push('键盘应答 · 写入 G 和弦');
    }else if(c.family==='position'){
      if(c.kind==='coverAlly'){
        change(group[0],' 护盾 +'+protect(group[0],n));if(group[0]!==musician)group[0].coveredBy=musician.id;
      }
      if(c.kind==='amp'){group[0].amp=3;change(group[0],' 下次攻击 +3')}
      if(c.kind==='mend'){
        const patient=group[0];change(patient,' 回复 +'+recover(patient,n));
        if(patient.status?.ring){delete patient.status.ring;details.push('清除残响')}
        musician.mendAt=g.round+2;
      }
      if(c.kind==='disrupt'){
        const foe=group[0],lost=Math.min(2,foe.shield);foe.shield-=lost;foe.muted=3;
        change(foe,' 护盾 −'+lost+'，下次攻击 −3');
      }
    }else if(c.family==='tactic'){
      const after=tacticOutcome(t,c.id);
      t.beat=after.beat;t.nextBeat=after.reserve;t.beatDebt=after.debt;t.usedTactic=true;
      t.discard.push(t.hand.splice(slot,1)[0]);
      if(c.id==='refill'){
        details.push('补入 '+refillMaterials(t,follow).map(label).join('、'));
      }
      details.push('当前 '+t.beat+' 拍，若现在结束，下回合 '+beats(t).next+' 拍');
      if(!g.side)g.stats.tactics=(g.stats.tactics||0)+1;
    }else if(c.family==='band'){
      t.usedAct=true;acts[t.band].play(t,r,g);details.push(c.text);
      if(!g.side)g.stats.bandActs=(g.stats.bandActs||0)+1;
    }else if(c.family==='material'){
      t.players??=[];if(!t.players.includes(c.owner))t.players.push(c.owner);
      const performer=t.units.find(u=>u.id===c.owner);
      if(freeMaterial(t,c)){performer.status.free=0;details.push('自由拍 · 免拍')}else t.beat--;
      if(performer.status?.relay){
        performer.status.relay--;const partner=alive(t).filter(u=>u!==performer).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];
        if(partner)change(partner,' 伴奏盾 +'+protect(partner,2));
      }
      if(c.style==='底鼓'&&t.score.at(-1)==='b'&&!t.grooved){t.grooved=true;t.beat++;details.push('低音接底鼓，返还 1 拍')}
      if(c.id==='p'&&t.score.at(-1)==='d'&&!t.grooved){t.grooved=true;t.beat++;details.push('采样接循环，返还 1 拍')}
      if(c.id==='v'&&['c','e'].includes(t.score.at(-1))){t.accent=Math.min(6,t.accent+1);details.push('人声接长弓，下首歌效果 +1')}
      if(c.style==='人声'&&!t.sang){t.sang=true;t.accent=Math.min(6,t.accent+1);details.push('领唱，下首歌效果 +1')}
      if(c.style==='贝斯'){const u=alive(t).filter(u=>u.id!==c.owner).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];if(u)change(u,' 护盾 +'+protect(u,1))}
      t.discard.push(t.hand.splice(slot,1)[0]);t.score.push(c.id);if(c.style==='键盘和弦'&&!t.keysDrew){t.keysDrew=true;draw(t,1);details.push('延音，抽一张')}details.push('入谱 '+label(c.id));
      if(c.id==='d'&&!t.sampled){t.sampled=true;drawMaterial(t);details.push('采样切入，抽一张素材')}
      if(!g.side)g.stats.played++;
    }else if(c.family==='song'){
      if(c.rich){t.beat-=2;details.push('加花 −2 拍')}
      t.score=c.id==='jam'?t.score.slice(4):match(t.score,c,c.rich).left;t.playedSong=true;t.accent=0;
      if(c.bonus==='accent')t.accent=2;
      if(c.bonus==='teamShield')alive(t).forEach(u=>protect(u,2));
      if(c.bonus==='teamHeal')alive(t).forEach(u=>recover(u,3));
      if(c.bonus==='shield')protect(group[0],3);
      if(c.bonus==='draw')drawMaterial(t);
      if(c.bonus)details.push(bonuses[c.bonus]);
      if(t.band===1){const u=low(t);change(u,' 和音盾 +'+protect(u,2))}
      const passive=expansion[t.band-2]?.style[1];
      if(passive==='healLow'){const u=low(t);change(u,' 回复 +'+recover(u,1))}
      if(c.rich&&passive){
        if(passive==='accentRich')t.accent=Math.min(6,t.accent+2);
        if(passive==='drawRich')drawMaterial(t);
        if(passive==='shieldRich')alive(t).forEach(u=>protect(u,1));
        if(passive==='healRich')alive(t).forEach(u=>recover(u,1));
        if(passive!=='healLow')details.push(passiveText[passive])
      }
      if(t.refund){t.beat++;t.refund=false;details.push('返还 1 拍')}
      if(c.id!=='jam'){t.lastSong=c.id;if(t.bowReturn){addNote(t,'v');t.bowReturn=false;details.push('蝶翼延音，写回长弓')}}
      if(!g.side)g.stats.composed++;
    }else{
      const u=t.units.find(x=>x.id===c.owner);t.usedSkill=true;t.skillOwner=c.owner;u.readyAt=g.round+c.cd;
      if(c.ink)t.score.push(c.ink);
      if(c.kind==='accent')t.accent=Math.min(6,t.accent+n);
      if(c.kind==='copy'){t.score.push(echo(t));draw(t,1)}
      if(c.kind==='tempo')t.beat+=n;
      if(c.kind==='lyric')t.score.push('c','e');
      if(c.kind==='rehearse'){draw(t,1);t.swap=true}
      if(c.kind==='conduct')t.refund=true;
      details.push(c.text);if(!g.side)g.stats.skills++;
    }
    if(featureBefore?.met){
      const gained=rewards[featureBefore.reward](t,r,c,g);
      details.push(featureBefore.name+' · '+(gained===false?'手牌已满或牌堆无对应素材':featureBefore.effect));
    }
    givePhrase(g,c,group[0],details);
    let secret=null;
    if(c.family==='material'&&g.formation)musician.lastNoteRound=g.round;
    const answeredNote=g.formation&&musician?.lastNoteRound===g.round-1;
    if(c.family==='skill'&&(featureBefore?.met||answeredNote)&&!t.discovered?.includes(c.owner)){
      (t.discovered??=[]).push(c.owner);secret=c.owner;details.push('后台手记 · '+extra.scenes[c.owner][0]);
    }
    t.beat=Math.min(beatCap,t.beat);
    g.last={name:c.name,owner:c.owner||null,id:c.id,family:c.family,side:g.side,
      revision:g.seq+1,targets:group.map(u=>u.id),rich:!!c.rich,secret,protectedTarget,charged,feature:featureBefore?.met?featureBefore.name:null};
    if(r.units.some(u=>!u.hp))dropAbsentCards(r);
    log(g,(['band','tactic'].includes(c.family)?bands[t.band]+' · ':c.owner?roster[c.owner].name+' · ':'')+(c.rich?'加花 · ':'')+c.name+'　'+details.join(' / '));g.seq++;
    if(!alive(r).length)g.winner=g.side;
    else if(g.formation&&!['tactic','band'].includes(c.family))advance(g);
    return true;
  }
  function erase(g,index){
    const [t]=field(g);if(g.winner!==null||!Number.isInteger(index)||index<0||index>=t.score.length)return false;
    t.score.splice(index,1);g.seq++;return true;
  }
  function swap(g,index){
    const [t]=field(g);if(g.winner!==null||!t.swap||!Number.isInteger(index)||index<0||index>=t.hand.length||!(t.draw.length||t.discard.length))return false;
    const old=t.hand.splice(index,1)[0];draw(t,1);t.discard.push(old);t.swap=false;t.didSwap=true;g.seq++;return true;
  }
  function endTurn(g){
    if(g.formation){if(g.winner!==null)return false;advance(g);g.seq++;return true}
    if(g.winner!==null)return false;if(g.side===1)g.round++;
    const outgoing=g.teams[g.side];outgoing.carry=beats(outgoing).carry;
    g.side=1-g.side;const [t]=field(g);
    t.beat=baseBeat+(t.nextBeat||0)+(t.carry||0)-(t.beatDebt||0);t.nextBeat=0;t.beatDebt=0;t.carry=0;
    t.playedSong=false;t.usedSkill=false;t.swap=true;t.refund=false;resetParts(t);startPhrases(g,t);if(g.winner===null)draw(t,Math.max(0,5-t.hand.length));g.seq++;return true;
  }
  function chooseTarget(g,c){
    const list=targets(g,c);if(multi(c)||personal(c))return list[0].id;
    if(c.kind==='mend')return list.sort((a,b)=>(b.max-b.hp+2*(b.status?.ring||0))-(a.max-a.hp+2*(a.status?.ring||0)))[0].id;
    if(c.kind==='disrupt'){
      const next=actor(field(g)[1]),priority=u=>(u.muted?0:3)+(u===next?3:0)+(u.amp||0)+Math.min(2,u.shield)+(u.position==='strike'?1:0);
      return list.sort((a,b)=>priority(b)-priority(a))[0].id;
    }
    if(c.kind==='amp')return [...list].sort((a,b)=>(!!a.amp-!!b.amp)||((b.position==='strike')-(a.position==='strike'))||((!field(g)[0].acted.includes(b.id))-(!field(g)[0].acted.includes(a.id))))[0].id;
    if(c.kind==='coverAlly')return [...list].sort((a,b)=>(!!a.coveredBy-!!b.coveredBy)||((a.id===c.owner)-(b.id===c.owner))||a.hp-b.hp)[0].id;
    const rank=u=>friendly(c)?(c.kind==='heal'?u.hp-u.max:u.hp+u.shield*2):u.hp+(c.kind==='pierce'?0:u.shield)+(u.status?.ward?3:0)-(u.status?.mark?3:0);
    return list.sort((a,b)=>rank(a)-rank(b))[0].id;
  }
  function ai(g){
    const [t,r]=field(g),pool=t.deck.map(id=>songs[id]);
    const value=c=>{
      if(c.kind==='guard'){const u=t.units.find(u=>u.id===chooseTarget(g,c));return Math.min(c.n,12-u.shield)*(u.hp<6?.85:.45)}
      if(c.kind==='heal')return Math.min(c.n,low(t).max-low(t).hp)*.85;
      if(c.kind==='rally')return alive(t).reduce((s,u)=>s+Math.min(c.n,u.max-u.hp),0)*.65;
      return c.n*(c.kind==='blast'?Math.min(2.6,alive(r).length):1)+(c.kind==='burst'?3:0);
    };
    function use(slot){return {slot,target:chooseTarget(g,action(g,slot))}}
    if(!t.usedAct&&acts[t.band].ready(t))return use('band');
    const available=[...pool.flatMap(c=>['rich:','song:'].map(p=>p+c.id)),'jam'].filter(k=>!why(g,k));
    if(available.length){
      const rank=k=>value(action(g,k))+(feature(action(g,k),g)?.met?2.5:0)+(k.startsWith('rich')?3:0)-(k==='jam'?2:0);
      available.sort((a,b)=>rank(b)-rank(a));
      const best=available[0];
      if(best.startsWith('song:')&&t.beat<2&&!match(t.score,action(g,best),true).missing.length&&value(action(g,best))>3){
        for(const id of ['count','borrow']){
          const slot=t.hand.indexOf(id);
          if(slot>=0&&!why(g,slot))return use(slot);
        }
      }
      if(rank(best)>3||t.score.length>=6)return use(best);
    }
    const pending=pool.map(c=>({c,missing:match(t.score,c).missing}));
    const priority=(c,missing)=>value(c)/(missing.length+1.2);
    function progress(added){
      let best=0;for(const {c,missing} of pending){const rest=match([...t.score,...added],c).missing;
        if(rest.length<missing.length)best=Math.max(best,priority(c,rest)+(rest.length===0?4:0))}
      return best;
    }
    function bandSetup(added,owner,isSkill){
      if(t.usedAct)return 0;
      const next={...t,score:[...t.score,...added],players:isSkill?t.players:[...new Set([...(t.players||[]),owner])],
        skillOwner:isSkill?owner:t.skillOwner,sampled:t.sampled||(!isSkill&&added.includes('d'))};
      if(acts[t.band].ready(next))return 3;
      // Roselia can only conduct from the opening of a written phrase.
      if(t.band===4&&next.score.length<=2&&next.score.length>t.score.length){
        return t.deck.some(id=>songs[id].recipe.length>=3&&songs[id].recipe.join('').startsWith(next.score.join('')))?1.8:0;
      }
      return 0;
    }
    const materialCount=t.hand.filter(id=>materials[id]).length;
    function tacticValue(id){
      const scoreSpace=room-t.score.length;
      const hasUse=scoreSpace>0&&materialCount>t.beat;
      const richReady=!t.playedSong&&t.beat<2&&pool.some(c=>!match(t.score,c,true).missing.length);
      if(id==='count')return hasUse||richReady?8:0;
      if(id==='borrow')return (richReady||hasUse&&materialCount>=2&&t.beat<=1)&&!t.hand.includes('count')?6:0;
      if(id==='refill')return t.beat>=2&&scoreSpace>0&&(materialCount<=1||t.beat>=4&&materialCount<3)?7:0;
      if(id==='restbar')return t.beat>0&&(!hasUse||t.playedSong)&&!t.nextBeat?2:0;
      return 0;
    }
    const playable=t.hand.map((id,i)=>{
      if(tactics[id])return {slot:i,score:tacticValue(id)};
      const c=material(t.band,id);
      return {slot:i,score:progress([id])+c.n*.15+bandSetup([id],c.owner,false)};
    }).filter(x=>x.score>0&&!why(g,x.slot));
    const options=alive(t).map(u=>skills[u.id]).filter(c=>!why(g,c.id)).map(c=>{
      const add=c.ink?[c.ink]:c.kind==='lyric'?['c','e']:c.kind==='copy'?[echo(t)]:[];
      const support=c.kind==='heal'?Math.min(c.n,low(t).max-low(t).hp):c.kind==='bandGuard'?3:c.kind==='tempo'?2:1;
      return {slot:c.id,score:progress(add)+support+(feature(c,g)?.met?2:0)+bandSetup(add,c.owner,true)};
    });
    if(g.formation){
      const c=positionCard(t),victim=targets(g,c).find(u=>u.id===chooseTarget(g,c));
      const nextEnemy=actor(r),readyStrike=alive(t).some(u=>u.position==='strike'&&!u.amp&&!t.acted.includes(u.id));
      let score=1;
      if(c.kind==='hit')score=victim.hp+victim.shield<=amount(t,c)?28:3;
      if(c.kind==='coverAlly'&&victim.id!==c.owner&&!victim.coveredBy)score=victim.hp<=7?23:nextEnemy?.position==='strike'?8:3;
      if(c.kind==='amp'&&readyStrike)score=6;
      if(c.kind==='mend')score=victim.status?.ring||victim.max-victim.hp>=4?12:2;
      if(c.kind==='disrupt')score=!victim.muted&&(victim.amp||victim.shield>=2||nextEnemy?.position==='strike')?11:1;
      if(!why(g,'position'))options.push({slot:'position',score});
      if(c.kind!=='hit')options.push({slot:'solo',score:alive(t).length===1?15:low(r).hp<=2?25:2});
      if(t.band===10&&!why(g,'kanata')&&low(t).hp<=6)options.push({slot:'kanata',score:19});
    }
    if(options.length||playable.length)return use([...options,...playable].sort((a,b)=>b.score-a.score)[0].slot);
    if(t.beat&&t.score.length===room&&!t.playedSong&&t.hand.length){
      const best=pending.sort((a,b)=>priority(b.c,b.missing)-priority(a.c,a.missing))[0].c;
      const spare=match(t.score,best).left[0];if(spare)return {erase:t.score.indexOf(spare)};
    }
    return null;
  }
  return {formation,roles,actor,validRoles,arrangeRoles,defaultRoles,scenes:extra.scenes,tactics,tacticPile,beats,tacticOutcome,baseBeat,beatCap,acts,actStatus,feature,phrase,phraseEffects,statusList,freeMaterial,bands,members,roster,songs,tracks,defaults,tours,perks,styles,palettes,teamMembers,bandTracks,validDeck,create,migrate,jamPower,material,materials,skills,room,label,match,action,why,targets,amount,multi,personal,friendly,intercept,apply,erase,swap,endTurn,ai,describe,chooseTarget};
})();
if(typeof module!=='undefined')module.exports=Live;
