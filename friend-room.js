'use strict';
const FriendRoom=(()=>{
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',version=5,slot='encore-friend-v2';
  const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>alphabet[v%alphabet.length]).join('');
  const cleanCode=s=>String(s||'').toUpperCase().replace(/[\s-]/g,'');
  const validCode=s=>s.length===8&&[...s].every(x=>alphabet.includes(x))&&alphabet.indexOf(s[0])<12;
  const bandOf=s=>validCode(s)?alphabet.indexOf(s[0]):-1;
  const display=s=>s.slice(0,4)+'-'+s.slice(4);
  const lan=document.documentElement.hasAttribute('data-lan');
  function saved(){try{return JSON.parse(sessionStorage.getItem(slot))}catch{return null}}
  function cloud(room,handlers){
    const host=room.role==='host';
    const roomId='encore-v1-'+room.code.toLowerCase();
    const peer=new Peer(host?roomId:'encore-guest-'+random(20).toLowerCase(),{secure:true,debug:0});
    let current=null,closing=false;
    function attach(conn){
      if(closing){conn.close();return}
      const key=host?conn.metadata?.key:room.token;
      if(host&&(!/^[A-Z2-9]{24}$/.test(key||'')||(room.partner&&room.partner!==key)||(current?.open&&current.metadata?.key!==key))){
        conn.on('open',()=>{conn.send({t:'refuse',reason:'occupied'});setTimeout(()=>conn.close(),150)});return;
      }
      const previous=current;current=conn;if(previous)previous.close();
      conn.on('open',()=>{if(current===conn&&!closing)handlers.open(key)});
      conn.on('data',data=>{if(current===conn&&!closing)handlers.message(data,key)});
      conn.on('close',()=>{
        if(current!==conn||closing)return;
        current=null;
        if(host&&!peer.disconnected&&!peer.destroyed)handlers.waitGuest();
        else handlers.down('连接已中断，可在原房间重新连接。');
      });
      conn.on('error',()=>{if(current===conn&&!closing)handlers.down('数据通道连接失败，可以重新连接。')});
    }
    peer.on('connection',c=>host?attach(c):c.close());
    peer.on('open',()=>{if(closing)return;handlers.room();if(!host)attach(peer.connect(roomId,{reliable:true,serialization:'binary',metadata:{key:room.token}}))});
    peer.on('error',e=>{
      if(closing||current?.open)return;
      const messages={'peer-unavailable':'房间未上线。请核对房间码，并确认房主仍在房内。','unavailable-id':'这个房间的旧连接仍在释放，请稍后重连。','browser-incompatible':'此浏览器未提供 WebRTC，可用同一热点的局域网入口。'};
      handlers.down(messages[e.type]||'暂时连不上互联网联机服务。可重连，或改用局域网启动包。');
    });
    peer.on('disconnected',()=>{if(!closing&&!current?.open)handlers.down('房间服务连接中断，可以重新连接。')});
    return {send(data){if(!current?.open)return false;try{current.send(data);return true}catch{return false}},close(){closing=true;peer.destroy()}};
  }
  function local(room,handlers){
    let closed=false,cursor=0,timer,chain=Promise.resolve();
    const controller=new AbortController();
    async function request(path,data={}){
      const response=await fetch('/room/'+path,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal:controller.signal,
        body:JSON.stringify({code:room.code,role:room.role,key:room.token,...data})});
      if(!response.ok)throw Error(String(response.status));
      return response.json();
    }
    function failed(){if(!closed)handlers.down('无法连接局域网房间。请确认双方打开了同一台电脑显示的地址。')}
    async function poll(){
      try{const res=await request('poll',{cursor});if(closed)return;
        for(const item of res.items){cursor=item.id;handlers.message(item.msg,item.sender)}
        timer=setTimeout(poll,240);
      }catch{failed()}
    }
    request('register').then(()=>{
      if(closed)return;handlers.room();handlers.open(room.role==='guest'?room.token:null);poll();
    }).catch(e=>{if(!closed)handlers.down(e.message==='404'?'找不到房间，请核对地址和房间码。':e.message==='409'?'房间已有人加入或正在另一台设备使用。':'局域网房间服务不可用。')});
    return {send(msg){if(closed)return false;chain=chain.then(()=>closed?null:request('send',{msg})).catch(failed);return true},
      close(){closed=true;clearTimeout(timer);controller.abort()}};
  }
  function open({role,code,pick,restore=false},onChange){
    const cached=restore?saved():null;
    const state=cached||{version,role,code:role==='host'?alphabet[pick.band]+random(7):cleanCode(code),token:random(24),pick:FriendMatch.copyPick(pick),partner:null,record:null};
    if([2,3,4].includes(cached?.version)){
      if(state.pick.positions)state.pick={...state.pick,positions:Live.arrangeRoles(state.pick.positions)};
      state.version=version;
    }
    if(state.version!==version||!validCode(state.code)||!FriendMatch.validPick(state.pick)||!['guest','host'].includes(state.role))throw Error('房间信息无效');
    const host=state.role==='host';
    let model=state.record?FriendMatch.restore(state.record):null;
    let wire=null,generation=0,alive=true,phase='connecting',text='',lastSeen=0,pending=false,limit=null,ticker=null;
    function persist(){state.record=model?.record||null;try{sessionStorage.setItem(slot,JSON.stringify(state))}catch{}}
    function update(p,msg){phase=p;text=msg;onChange()}
    function stop(p,msg){clearTimeout(limit);if(!alive)return;generation++;wire?.close();wire=null;pending=false;update(p,msg)}
    const seat=()=>host?model.hostSeat:1-model.hostSeat;
    function send(msg){return wire?.send(msg)}
    function sync(){send({t:'sync',v:version,record:model.record})}
    function commit(side,revision,cmd){
      if(!model.commit(side,revision,cmd))return false;
      persist();send({t:'move',n:revision,s:side,cmd});onChange();return true;
    }
    function handle(m,key){
      if(!m||typeof m!=='object')return;
      if(host&&state.partner&&key!==state.partner)return;
      lastSeen=Date.now();
      if(m.t==='ping'){send({t:'pong'});return}
      if(m.t==='pong')return;
      if(m.t==='bye'){stop('closed','好友已退出房间，可以回到大厅开始下一局。');return}
      if(m.t==='wake'&&!host){send({t:'hello',v:version,pick:state.pick});return}
      if(host&&m.t==='hello'){
        if(m.v!==version||!FriendMatch.validPick(m.pick)||m.pick.band===state.pick.band){
          send({t:'refuse',reason:'setup'});return;
        }
        if(!key||!/^[A-Z2-9]{24}$/.test(key))return;
        state.partner=key;
        if(!model)model=FriendMatch.create(state.pick,m.pick,crypto.getRandomValues(new Uint32Array(1))[0]);
        persist();sync();update('sync','正在同步双方曲组…');return;
      }
      if(!host&&m.t==='refuse'){stop('error',m.reason==='occupied'?'房间已满。':'双方需要使用本版游戏并选择不同的乐队。');return}
      if(!host&&m.t==='sync'){
        try{
          if(m.v!==version)throw Error();
          const next=FriendMatch.restore(m.record);
          if(next.record.host.band!==bandOf(state.code)||next.record.guest.band!==state.pick.band||next.record.guest.deck.join()!==state.pick.deck.join())throw Error();
          model=next;
        }catch{stop('error','双方的游戏版本或曲组不一致，请使用同一份游戏文件。');return}
        clearTimeout(limit);pending=false;persist();send({t:'ack',n:model.game.seq});update('playing','已连接');return;
      }
      if(!model)return;
      if(host&&m.t==='ack'){if(m.n===model.game.seq){clearTimeout(limit);update('playing','已连接')}else sync();return}
      if(host&&m.t==='resync'){sync();return}
      if(host&&m.t==='request'&&phase==='playing'){if(!commit(1-model.hostSeat,m.n,m.cmd))sync();return}
      if(!host&&m.t==='move'){
        if(m.n<model.game.seq)return;
        if(!model.commit(m.s,m.n,m.cmd)){send({t:'resync'});return}
        pending=false;persist();onChange();
      }
    }
    function connect(){
      clearTimeout(limit);const gen=++generation;wire?.close();wire=null;pending=false;lastSeen=Date.now();
      phase='connecting';text='正在连接房间服务…';
      const guarded=fn=>(...args)=>{if(alive&&gen===generation)fn(...args)};
      const handlers={room:guarded(()=>{if(host){clearTimeout(limit);update('waiting','等待好友加入…')}else update('connecting','正在寻找房主…')}),
        open:guarded(()=>{if(host)send({t:'wake'});else send({t:'hello',v:version,pick:state.pick})}),
        waitGuest:guarded(()=>{pending=false;update('waiting','好友掉线了。房间与进度已保留，等待对方重连。')}),
        message:guarded(handle),down:guarded(msg=>stop('error',msg))};
      limit=setTimeout(guarded(()=>stop('error','连接超时。可重试，或使用同一热点的局域网启动包。')),22000);
      try{wire=lan?local(state,handlers):cloud(state,handlers)}catch{stop('error','浏览器未能启动联机，请用 Chrome、Edge 或局域网入口。')}
      persist();
    }
    connect();
    ticker=setInterval(()=>{if(!alive||!['playing','sync'].includes(phase))return;
      if(Date.now()-lastSeen>20000){stop('error','好友暂时离线。双方保留了本局进度，重新连接后可继续。');return}
      send({t:'ping'});
    },3000);
    return {get role(){return state.role},get code(){return state.code},get phase(){return phase},get message(){return text},
      get view(){return model?model.view(seat(),state.cue||null):null},get pending(){return pending},
      command(cmd){if(!model||pending||phase!=='playing')return false;
        if(host)return commit(seat(),model.game.seq,cmd);
        pending=true;const ok=send({t:'request',n:model.game.seq,cmd});if(!ok)pending=false;onChange();return ok;
      },
      pin(id){state.cue=state.cue===id?null:id;persist();onChange()},
      retry(){connect();onChange()},close(){
        alive=false;generation++;clearTimeout(limit);clearInterval(ticker);
        const previous=wire;wire=null;
        if(previous){previous.send({t:'bye'});setTimeout(()=>previous.close(),500)}
        try{sessionStorage.removeItem(slot)}catch{}
      }};
  }
  return {open,saved,lan,display,validCode,cleanCode,bandOf};
})();

