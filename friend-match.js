'use strict';
const FriendMatch=(()=>{
  const rules=typeof Live!=='undefined'?Live:require('./battle.js');
  const validPick=(p,legacy=false)=>p&&Number.isInteger(p.band)&&p.band>=0&&p.band<rules.bands.length&&rules.validDeck(p.deck,p.band)&&(!p.positions||rules.validRoles(p.positions)||legacy&&Array.isArray(p.positions)&&p.positions.length===5&&p.positions.every(k=>['strike','amp','guard'].includes(k)))&&(!p.looks||Array.isArray(p.looks)&&p.looks.length===5&&p.looks.every(k=>['base','artwork','poster','neon'].includes(k)));
  const copyPick=p=>({band:p.band,deck:[...p.deck],...(p.positions?{positions:[...p.positions]}:{}),...(p.looks?{looks:[...p.looks]}:{})});
  function create(host,guest,seed,version=5){
    if(!validPick(host,version<5)||!validPick(guest,version<5)||host.band===guest.band||!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('invalid match');
    const hostSeat=seed%2,order=hostSeat?[guest,host]:[host,guest];
    const game=rules.create(order[0].band,order[0].deck,1,'duel',0,[],order[1].band,{deck:order[1].deck,seed});
    if(version>=3){
      if(version===3)game.fixedLead=true;
      rules.formation(game,order.map(p=>p.positions),version<5);
      game.teams.forEach((t,seat)=>t.units.forEach((u,i)=>{u.look=order[seat].looks?.[i]||'base'}));
    }
    const record={rules:version,host:copyPick(host),guest:copyPick(guest),seed,moves:[]};
    const totals=order.map(()=>({played:0,composed:0,skills:0,bandActs:0,tactics:0}));
    function commit(seat,revision,cmd){
      if(!Array.isArray(cmd)||!Number.isInteger(seat)||seat<0||seat>1||revision!==game.seq||game.winner!==null)return false;
      const [type,value,target]=cmd;
      if(seat!==game.side&&type!=='yield')return false;
      let ok=false;
      if(type==='play'&&(cmd.length===3||cmd.length===4&&typeof cmd[3]==='string')&&(Number.isInteger(value)||typeof value==='string'&&value.length<100)&&typeof target==='string'&&game.teams.some(t=>t.units.some(u=>u.id===target))){
        const c=rules.action(game,value);
        if(c&&rules.apply(game,value,target,cmd[3])){
          const stat={material:'played',song:'composed',skill:'skills',band:'bandActs',tactic:'tactics'}[c.family];
          if(stat)totals[seat][stat]++;ok=true;
        }
      }else if(type==='end'&&cmd.length===1)ok=rules.endTurn(game);
      else if(type==='swap'&&cmd.length===2)ok=rules.swap(game,value);
      else if(type==='erase'&&cmd.length===2)ok=rules.erase(game,value);
      else if(type==='yield'&&cmd.length===1){game.winner=1-seat;game.seq++;game.events.push(rules.bands[game.teams[seat].band]+' 已认输。');ok=true}
      if(ok)record.moves.push([seat,...cmd]);
      return ok;
    }
    function view(seat,cue){
      const own=game.teams[seat],other=game.teams[1-seat];
      return {...game,side:game.side^seat,winner:game.winner===null?null:game.winner^seat,
        teams:[{...own,cueSong:cue},other],deck:own.deck,stats:totals[seat],
        last:game.last?{...game.last,side:game.last.side^seat}:null};
    }
    return {hostSeat,game,record,commit,view};
  }
  function restore(record){
    if(![2,3,4,5].includes(record?.rules)||!Array.isArray(record.moves)||record.moves.length>16000)throw Error('invalid history');
    const m=create(record.host,record.guest,record.seed,record.rules);
    for(const entry of record.moves){
      if(!Array.isArray(entry)||!m.commit(entry[0],m.game.seq,entry.slice(1)))throw Error('invalid move');
    }
    return m;
  }
  return {create,restore,validPick,copyPick};
})();
if(typeof module!=='undefined')module.exports=FriendMatch;
