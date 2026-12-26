'use strict';
// Read only committed moves. A redraw for aiming, resizing or reconnecting never
// replays a move. Keep a value snapshot because local turns mutate the same team.
const Concert=(()=>{
  const colors=['#ff686e','#71c5ff','#ff81ba','#a9e6b4','#bc9aff','#ffe06e','#a8c8ff','#74efce','#f291ad','#dda8ff','#aaddab','#ffa273'];
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let previous=null,overlay=null,ribbon=null,frame=0,expiry=0;
  function clear(){
    cancelAnimationFrame(frame);clearTimeout(expiry);overlay?.remove();ribbon?.remove();overlay=ribbon=null;
  }
  function reset(){clear();previous=null}
  function observe(game){
    const units={};
    for(const team of game.teams)for(const u of team.units){
      units[u.id]={id:u.id,hp:u.hp,shield:u.shield,status:{...u.status}};
    }
    const stamp=game.teams.map(t=>t.band).join('/')+game.mode;
    const now={seq:game.seq,side:game.side,stamp,units,score:game.teams[0].score.join('')};
    const old=previous;previous=now;
    if(!old||old.stamp!==stamp||old.seq+1!==now.seq)return null;
    const play=game.last?.revision===game.seq?game.last:null;
    if(!play&&old.side===now.side)return null;
    const changes=[];
    for(const u of Object.values(units)){
      const from=old.units[u.id];if(!from)continue;
      const hp=u.hp-from.hp,shield=u.shield-from.shield;
      const added=Object.keys(u.status).filter(k=>u.status[k]&&u.status[k]>(from.status[k]||0));
      const ward=!!from.status.ward&&!u.status.ward,mark=!!from.status.mark&&!u.status.mark;
      if(hp||shield||added.length||ward||mark)changes.push({id:u.id,hp,shield,ko:from.hp>0&&!u.hp,added,ward,mark});
    }
    const hand=play?.family==='material'&&play.side===0?point(document.querySelector('.hand .inkcard.selected .inkart')):null;
    return {play,changes,oldScore:old.score,score:now.score,hand,side:play?.side??game.side,turn:!play};
  }
  const tau=2*Math.PI;
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  function point(el){
    if(!el)return null;
    const r=el.getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height*.48,visible:r.bottom>4&&r.top<innerHeight-4};
  }
  function dot(ctx,x,y,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
  }
  function stroke(ctx,points,color,width=2){
    if(!points.length)return;
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...points[0]);
    for(const p of points.slice(1))ctx.lineTo(...p);
    ctx.stroke();
  }
  function ellipse(ctx,x,y,rx,ry,color,width=2,tilt=0){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.ellipse(x,y,rx,ry,tilt,0,tau);ctx.stroke();
  }
  function star(ctx,x,y,r,color){
    ctx.fillStyle=color;ctx.beginPath();
    for(let i=0;i<8;i++){const a=i*Math.PI/4,z=i%2?r*.25:r;const px=x+Math.cos(a)*z,py=y+Math.sin(a)*z;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}
    ctx.closePath();ctx.fill();
  }
  function shieldShape(ctx,p,r,color,broken){
    const hull=[[0,-1],[.86,-.55],[.72,.4],[0,1],[-.72,.4],[-.86,-.55],[0,-1]].map(([x,y])=>[p.x+x*r,p.y+y*r]);
    stroke(ctx,hull,color,2.4);ctx.fillStyle=color+'24';ctx.fill();
    if(broken)stroke(ctx,[[p.x+4,p.y-r*.78],[p.x-3,p.y],[p.x+5,p.y+2],[p.x-4,p.y+r*.78]],'#e8fbff');
  }
  function healing(ctx,p,q){
    for(let j=0;j<5;j++){
      const a=j*tau/5+q*.7,r=9+18*q,x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r-12*q;
      stroke(ctx,[[x-3,y],[x+3,y]],'#95ffd4',2.3);stroke(ctx,[[x,y-3],[x,y+3]],'#bfffdf',2.3);
    }
    ellipse(ctx,p.x,p.y+9-12*q,12+14*q,4+3*q,'#73f7ca');
  }
  // Each instrument traces its own attack envelope as it travels to the target.
  function voicePath(ctx,a,b,q,style,color){
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.max(1,Math.hypot(dx,dy)),bend=Math.min(50,len*.18);
    const at=(s,offset=0)=>({x:a.x+dx*s-dy/len*offset,y:a.y+dy*s+dx/len*offset-Math.sin(Math.PI*s)*bend});
    const head=at(q),low=Math.max(0,q-.56);
    const lanes=style==='chord'?3:style==='violin'?2:1;
    for(let lane=0;lane<lanes;lane++){
      const pts=[];
      for(let j=0;j<=28;j++){
        const s=low+(q-low)*j/28,env=Math.sin(Math.PI*j/28);
        const wave=style==='vocal'?Math.sin(s*35-q*3)*env*5:style==='bass'?Math.sin(s*15)*env*8:style==='violin'?Math.sin(s*15+lane*2)*4:0;
        const p=at(s,wave+(lane-(lanes-1)/2)*5);pts.push([p.x,p.y]);
      }
      stroke(ctx,pts,color,style==='bass'?4:2);if(lane===0)stroke(ctx,pts,'#f2f6ff',.8);
    }
    if(style==='drum'||style==='sample'){
      for(let j=0;j<3;j++){const p=at(Math.max(0,q-j*.08));ellipse(ctx,p.x,p.y,7+j*2,style==='sample'?3+j:7+j*2,color,1.6,q*2)}
    }else if(style==='vocal'){
      ctx.font='bold 20px Georgia,serif';ctx.fillStyle=color;ctx.fillText('♪',head.x-5,head.y-3);
    }else if(style==='keys'){
      for(let j=0;j<4;j++){const p=at(Math.max(low,q-j*.06));ctx.fillStyle=j%2?'#ffffff':color;ctx.fillRect(p.x-2,p.y-4,3,8)}
    }else star(ctx,head.x,head.y,style==='lead'?9:6,color);
  }
  function impact(ctx,p,q,e,color,large){
    const r=(large?11:6)+q*(large?41:22);
    if(e?.shield>0||e?.ward||e?.shield<0){
      shieldShape(ctx,p,13+q*12,'#8cdbff',e.shield<0||e.ward);
    }
    if(e?.hp>0)healing(ctx,p,q);
    if(e?.hp<0||(!e&&!large)){
      for(let j=0;j<(large?9:6);j++){
        const a=j*2.399+.32,dx=Math.cos(a),dy=Math.sin(a);
        stroke(ctx,[[p.x+dx*r*.66,p.y+dy*r*.66],[p.x+dx*r,p.y+dy*r]],j%3?color:'#ffffff',j%2?1.4:2.3);
      }
    }
    if(e?.ko){
      for(let j=0;j<10;j++){const a=j*2.399;star(ctx,p.x+Math.cos(a)*(10+q*34),p.y+Math.sin(a)*(8+q*21)-q*20,3.4*(1-q)+1,color)}
    }else if(e?.added.length){ellipse(ctx,p.x,p.y,12+q*18,6+q*9,'#dbbaff',1.7,-.38)}
  }
  const styles={'人声':'vocal','吉他单音':'lead','吉他和弦':'chord','键盘和弦':'keys','贝斯':'bass','底鼓':'drum','军鼓':'drum','小提琴':'violin','采样':'sample','音序':'sample'};
  function songMotif(ctx,p,q,band,color,id){
    const radius=12+q*61;
    if(id==='mayoi'){
      const pts=[[-.91,.19],[-.40,-.32],[-.05,.05],[.48,-.52],[.93,-.3]].map(([x,y])=>[p.x+x*radius,p.y+y*radius]);
      stroke(ctx,pts,'#a9dfff',1.35);
      pts.forEach(([x,y],i)=>star(ctx,x,y,i===3?9:3.4,i===3?'#fff4b9':color));
      ellipse(ctx,pts[3][0],pts[3][1],7+q*9,7+q*9,'#e7edff',.9);
    }else if(id==='roll'){
      for(let j=0;j<3;j++){
        const x=p.x+(j-1)*radius*.48,y=p.y-Math.sin(q*4+j)*3;
        stroke(ctx,[[x-radius*.25,y+radius*.32],[x+4,y-2],[x-3,y-1],[x+radius*.28,y-radius*.44]],j===1?'#ffd6a1':color,j===1?3:1.6);
      }
    }else if(id==='hito'){
      for(let j=0;j<7;j++){const x=p.x+(j-3)*8,y=p.y+((j*13+q*60)%45)-30;stroke(ctx,[[x+3,y-8],[x,y]],'#a9e8ff',1.7)}
      ellipse(ctx,p.x,p.y+12,radius*.65,4+q*5,color,1.6);
    }else if(id==='sky'){
      for(let j=0;j<3;j++){const y=p.y+8*j;stroke(ctx,[[p.x-radius,y+8],[p.x-4,y],[p.x+radius,y-12]],['#ffcb95','#ff8e83','#f079a2'][j],2.2)}
    }else if(id==='silhouette'){
      for(let j=0;j<3;j++){const x=p.x+(j-1)*radius*.32,y=p.y+Math.sin(q*5+j)*6;
        ctx.save();ctx.translate(x,y);ctx.rotate(-.35);ellipse(ctx,0,0,6,4,'#d8afff');stroke(ctx,[[5,0],[5,-18],[12,-15]],color,1.6);ctx.restore()}
    }else if(id==='bookmark'){
      const x=p.x,y=p.y-q*12,z=radius*.3;stroke(ctx,[[x-z,y-z],[x+z,y-z],[x+z,y+z],[x,y+z*.4],[x-z,y+z],[x-z,y-z]],color,2);
    }else if(id==='uta'){
      for(let j=0;j<5;j++){
        const y=p.y+(j-2)*7;stroke(ctx,[[p.x-radius,y+(j-2)*6],[p.x,y],[p.x+radius*.68,p.y]],color,1.2);
        star(ctx,p.x-radius+(q*.5)*radius,y,3,'#f4f5ff');
      }
    }else if(band===1||band===2){
      const pts=[[-1,.1],[-.5,-.32],[-.15,.28],[.28,-.46],[.93,-.16]].map(([x,y])=>[p.x+x*radius,p.y+y*radius]);
      stroke(ctx,pts,color,1);for(const [x,y] of pts)star(ctx,x,y,4.5,color);
    }else if(band===6){
      for(const sign of [-1,1]){ellipse(ctx,p.x+sign*radius*.31,p.y-radius*.23,radius*.42,radius*.19,color,1.5,sign*-.72);ellipse(ctx,p.x+sign*radius*.21,p.y+radius*.11,radius*.25,radius*.13,color,1.4,sign*.51)}
    }else if(band===4||band===8){
      for(let j=0;j<6;j++){const a=tau*j/6;ellipse(ctx,p.x+Math.cos(a)*radius*.23,p.y+Math.sin(a)*radius*.23,radius*.42,radius*.19,color,1.5,a)}
    }else if(band===7||band===9){
      for(let j=-4;j<=4;j++){const x=p.x+j*radius/6,h=(.3+.5*Math.abs(Math.sin(j*1.8+q*3)))*radius;stroke(ctx,[[x,p.y+h*.4],[x,p.y-h*.4]],color,3)}
    }else if(band===0||band===11){
      for(let j=-2;j<=2;j++){const n=j*7;stroke(ctx,[[p.x-radius*.8+n,p.y+radius*.23+n],[p.x+radius*.72+n,p.y-radius*.3+n]],color,j%2?1:2.5)}
    }else{
      for(let j=0;j<7;j++){const a=tau*j/7;star(ctx,p.x+Math.cos(a)*radius*.7,p.y+Math.sin(a)*radius*.44,3.4,color)}
    }
  }
  function cardRibbon(play,game,color,anchor,compact,away){
    const el=document.createElement('div');el.className='showcue '+play.family+(play.rich?' rich':'')+(compact?' quiet':'');
    el.dataset.cue=play.family;el.setAttribute('aria-hidden','true');el.style.setProperty('--show-color',color);
    const band=game.teams[play.side].band,member=L.roster[play.owner];
    const song=play.family==='song',group=play.family==='band',tempo=play.family==='tactic',record=song&&L.songs[play.id];
    const visuals=document.createElement('div');visuals.className='cue-art';
    const ids=group?L.teamMembers(band).map(m=>'face-'+m.id):[tempo?tempoPortrait(band,play.id):record?jacket(record).art:'face-'+play.owner];
    for(const id of ids){const img=new Image();assignArt(img,id);img.alt='';visuals.append(img)}
    const words=document.createElement('div');words.className='cue-type';
    const by=document.createElement('small');by.textContent=(play.side?'对手':'我方')+' / '+(group||tempo?L.bands[band]:member.name);
    const title=document.createElement('strong');title.textContent=play.name;
    const caption=document.createElement('span');caption.textContent=play.secret?'手记 · '+L.scenes[play.secret][0]:play.family==='guest'?'客席键盘 · G 和弦':play.family==='position'?'站位行动 · '+L.roles[game.teams[play.side].units.find(u=>u.id===play.owner).position]:play.rich?'加花演奏':group?'全员合奏':tempo?'节拍牌 · '+game.teams[play.side].beat+' 拍可用':song?(play.feature||'歌曲演出'):play.family==='skill'?'成员技能':L.material(band,play.id).part+'入谱';
    words.append(by,title,caption);el.append(visuals,words);
    if(play.protectedTarget||play.charged){
      const cause=document.createElement('b');cause.className='cue-counter';
      cause.textContent=[play.protectedTarget?'护奏拦截':'',play.charged?'应援合击 +'+play.charged:''].filter(Boolean).join(' · ');
      words.append(cause);
    }
    if(record){
      const bars=document.createElement('div');bars.className='cue-staff';
      record.recipe.forEach((id,i)=>{const step=document.createElement('i');step.textContent=L.materials[id].glyph;step.style.setProperty('--i',i);bars.append(step)});words.append(bars);
      const performer=new Image();performer.className='cue-performer';performer.alt='';
      assignArt(performer,(band<2?'portrait-':'face-')+play.owner);el.append(performer);
    }
    if(away.length){
      const row=document.createElement('div');row.className='cue-targets';
      for(const {id,label} of away.slice(0,5)){
        const cell=document.createElement('span'),img=new Image();
        assignArt(img,'face-'+id);img.alt='';cell.dataset.receiver=id;cell.append(img);
        if(away.length===1){const tag=document.createElement('small');tag.textContent=label+' · '+L.roster[id].name;cell.append(tag)}
        row.append(cell);
      }
      el.append(row);
    }
    const available=innerWidth,wide=song||group;
    const width=Math.min(available-24,wide?490:300);
    const y=anchor?.visible?clamp(anchor.y,64,innerHeight*.62):Math.min(innerHeight*.25,145);
    el.style.width=width+'px';el.style.top=(y-(wide?39:28))+'px';
    document.body.append(el);return el;
  }
  function show(event,game,mode){
    if(!event||mode==='off'||document.hidden)return;
    clear();
    const play=event.play,band=game.teams[event.side].band,color=colors[band],reduced=motion.matches||mode==='light';
    const units=new Map([...document.querySelectorAll('.board .unit')].map(el=>[el.dataset.id,el]));
    const source=units.get(play?.owner);
    const major=play&&play.family!=='material';
    const origin=point(source),line=point(document.querySelector('.stagebar'));
    const away=play&&play.family!=='tactic'?[...new Set([...(play.targets||[]),...event.changes.map(e=>e.id)])]
      .filter(id=>!point(units.get(id))?.visible).map(id=>{
        const e=event.changes.find(x=>x.id===id);
        return {id,label:e?.ko?'退场':e?.hp<0?'命中':e?.hp>0?'回复':e?.shield>0?'护盾':'目标'};
      }):[];
    if(play&&(major||play.protectedTarget||play.charged||away.length||!origin?.visible)){
      ribbon=cardRibbon(play,game,color,line,reduced,away);
    }
    if(play?.secret&&ribbon)ribbon.classList.add('secret-cue');
    if(play?.family==='guest'&&ribbon){const keys=document.createElement('i');keys.className='guest-keys';ribbon.querySelector('.cue-art').replaceChildren(keys)}
    if(play?.family==='tactic'){
      if(!reduced&&!play.side)document.querySelectorAll('.beat-ticks i.filled').forEach((tick,i)=>{
        tick.animate([{transform:'scaleY(.6)'},{transform:'scaleY(1.3)'},{transform:'scaleY(1)'}],{duration:300,delay:35*i});
      });
      expiry=setTimeout(clear,reduced?700:930);return;
    }
    const marks=e=>e.ko?'ko':e.hp<0?'hit':e.hp>0?'heal':(e.shield||e.ward)?'shield':'status';
    for(const e of event.changes){
      const u=units.get(e.id);if(!u)continue;const type=marks(e);u.dataset.impact=type;
      if(!reduced)u.animate(impactFrames[type],{duration:e.ko?690:470,easing:'ease-out'});
    }
    if(play&&source&&!reduced)source.animate([{boxShadow:'0 0 0 1px '+color},{boxShadow:'0 0 20px 3px '+color},{boxShadow:'0 0 0 transparent'}],{duration:420});
    const slots=[...document.querySelectorAll('.staffslots .filled')];
    if(!reduced&&event.oldScore!==event.score&&slots.length){
      const changed=slots.filter((_,i)=>event.oldScore[i]!==event.score[i]);
      for(const el of changed)el.animate([{transform:'translateY(-5px) scale(.87)',opacity:.48},{transform:'translateY(0) scale(1.06)',opacity:1},{transform:'scale(1)'}],{duration:390});
    }
    const duration=play?.rich?1230:major?1030:640;
    expiry=setTimeout(clear,reduced?780:duration+50);
    if(reduced||(!play&&!event.changes.length))return;
    const canvas=document.createElement('canvas');canvas.className='showcanvas';canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');if(!ctx)return;
    overlay=canvas;const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,1.6);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);document.body.append(canvas);ctx.scale(dpr,dpr);
    const start=performance.now(),gx=scrollX,gy=scrollY;
    const anchors=new Map([...units].map(([id,el])=>[id,point(el.querySelector('.unitface')||el)]));
    const destination=event.hand&&slots.length?point(slots.at(-1)):null;
    // When the hand is on screen but the board is above it, use the portraits
    // in the floating cue as real endpoints for the same instrument and impact.
    const cueTargets=new Map([...(ribbon?.querySelectorAll('[data-receiver]')||[])].map(el=>[el.dataset.receiver,el]));
    const targetIds=new Set([...(play?.targets||[]),...event.changes.map(e=>e.id)]);
    const chorus=play?.family==='song'&&play.targets.length>2;
    const strokeStyle=play?.family==='material'?styles[L.material(band,play.id).style]:'chord';
    const targetChanges=new Map(event.changes.map(e=>[e.id,e]));
    const pos=x=>x?{x:x.x+gx-scrollX,y:x.y+gy-scrollY}:null;
    function paint(now){
      if(overlay!==canvas)return;
      const q=clamp((now-start)/duration);ctx.clearRect(0,0,w,h);ctx.lineCap='round';ctx.lineJoin='round';
      let actor=pos(anchors.get(play?.owner));
      if(actor&&(actor.y<0||actor.y>h)&&ribbon)actor=point(ribbon.querySelector('.cue-art'));
      if(play?.protectedTarget&&q<.83){
        const ally=pos(anchors.get(play.protectedTarget)),guard=pos(anchors.get(play.targets[0]));
        if(ally&&guard){
          const fraction=clamp(q/.32),x=ally.x+(guard.x-ally.x)*fraction,y=ally.y+(guard.y-ally.y)*fraction;
          ctx.globalAlpha=clamp((.83-q)/.26);stroke(ctx,[[ally.x,ally.y],[x,y]],'#82eaff',3);
          const radius=18+12*fraction;
          stroke(ctx,[[x-radius,y-10],[x,y-radius],[x+radius,y-10],[x+radius*.7,y+10],[x,y+radius],[x-radius*.7,y+10],[x-radius,y-10]],'#d6fbff',3);
        }
      }
      if(play?.charged&&actor&&q<.56){
        const dest=pos(anchors.get(play.targets[0]));
        if(dest){
          ctx.globalAlpha=clamp((.56-q)/.13);
          for(const delay of [0,.09,.18]){
            const f=clamp((q-delay)/.35),x=actor.x+(dest.x-actor.x)*f,y=actor.y+(dest.y-actor.y)*f-22*Math.sin(f*Math.PI);
            star(ctx,x,y,4+3*f,'#efafff');
          }
        }
      }
      if(chorus&&actor&&q<.61){
        const line=play.targets.map(id=>cueTargets.has(id)?point(cueTargets.get(id).querySelector('img')):pos(anchors.get(id))).filter(p=>p&&p.y>0&&p.y<h);
        if(line.length){
          const first=line[0],last=line.at(-1),mid={x:(first.x+last.x)/2,y:(first.y+last.y)/2};
          ctx.globalAlpha=1-clamp((q-.44)/.17);
          voicePath(ctx,actor,mid,clamp(q/.36),'violin',color);
          if(q>.22){
            const reach=clamp((q-.22)/.26);
            for(const edge of [first,last])stroke(ctx,[[mid.x,mid.y],[mid.x+(edge.x-mid.x)*reach,mid.y+(edge.y-mid.y)*reach]],color,1.8);
          }
        }
      }
      for(const id of targetIds){
        let dest=pos(anchors.get(id));
        if(cueTargets.has(id)&&(!dest||dest.y<0||dest.y>h))dest=point(cueTargets.get(id).querySelector('img'));
        if(!dest||dest.y< -65||dest.y>h+65)continue;
        const delta=targetChanges.get(id),support=delta?.hp>0?'#9dffd5':delta?.shield>0?'#96dfff':color;
        if(actor&&id!==play?.owner&&q<.68&&(!chorus||!play.targets.includes(id))){
          const travel=clamp(q/.54);ctx.globalAlpha=1-clamp((q-.48)/.20);
          voicePath(ctx,actor,dest,travel,strokeStyle,support);
        }
        if(q>.3){
          const burst=clamp((q-.3)/.7);ctx.globalAlpha=(1-burst)*.95;impact(ctx,dest,burst,delta,support,major);
          if(play?.family==='position'||play?.family==='guest'){
            const role=play.family==='guest'?'guard':play.id==='solo'?'strike':game.teams[play.side].units.find(u=>u.id===play.owner).position;
            ctx.save();ctx.translate(dest.x,dest.y);ctx.globalAlpha=(1-burst)*.9;
            if(role==='guard'){
              const r=20+32*burst;stroke(ctx,[[-r,-.55*r],[0,-r],[r,-.55*r],[.76*r,.5*r],[0,r],[-.76*r,.5*r],[-r,-.55*r]],'#7fe9ff',3);
            }else if(role==='amp'){
              for(let i=0;i<3;i++){const y=18-i*12-burst*24;stroke(ctx,[[-18,y],[0,y-10],[18,y]],'#e6acff',3)}
            }else if(role==='mend'){
              const lift=burst*24;ellipse(ctx,0,7-lift,18+15*burst,6+4*burst,'#91f6bf',2.4);
              for(const [dx,dy] of [[0,-4],[-16,6],[15,9]]){
                const y=dy-lift;stroke(ctx,[[dx-4,y],[dx+4,y]],'#bbffe1',2.5);stroke(ctx,[[dx,y-4],[dx,y+4]],'#bbffe1',2.5);
              }
            }else if(role==='disrupt'){
              const spread=burst*15;stroke(ctx,[[-28-spread,-4],[-13,-4],[-7,9],[2,-16],[9,7],[16,-4],[30+spread,-4]],'#ff8ea8',3.5);
              for(const sign of [-1,1])stroke(ctx,[[sign*(9+spread),8],[sign*(15+spread),16],[sign*(22+spread),13]],'#ffc3be',2);
            }else{
              for(let i=0;i<3;i++)stroke(ctx,[[-32+burst*20,-17+i*12],[28+burst*24,-35+i*12]],'#ffd195',3-i*.5);
            }
            ctx.restore();
          }
          if(play?.family==='song'&&play.targets?.includes(id))songMotif(ctx,dest,burst,band,support,play.id);
        }
      }
      if(actor&&q<.49){
        const a=clamp(q/.49);ctx.globalAlpha=(1-a)*.9;ellipse(ctx,actor.x,actor.y+8,8+23*a,4+8*a,color,1.8);
      }
      if(event.hand?.visible&&destination?.visible&&q<.82){
        const a=pos(event.hand),b=pos(destination),s=Math.min(1,q/.76),t=1-(1-s)*(1-s);
        const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t-Math.sin(Math.PI*t)*22;
        ctx.globalAlpha=1-clamp((q-.62)/.2);
        ellipse(ctx,x,y,11,11,color,1.5);dot(ctx,x,y,9,'#263344');
        ctx.font='bold 12px Georgia,serif';ctx.fillStyle='#f8f3ff';ctx.textAlign='center';ctx.fillText(L.materials[play.id].glyph,x,y+4);ctx.textAlign='start';
      }
      ctx.globalAlpha=1;
      if(q<1)frame=requestAnimationFrame(paint);
    }
    frame=requestAnimationFrame(paint);
  }
  const impactFrames={
    hit:[{transform:'translateX(0)'},{transform:'translateX(-3px)',offset:.28},{transform:'translateX(2px)',offset:.48},{transform:'none'}],
    heal:[{boxShadow:'inset 0 -16px 18px #83ffbf77'},{boxShadow:'inset 0 0 0 transparent'}],
    shield:[{boxShadow:'inset 0 0 0 2px #96e0ff,0 0 10px #7bbfff'},{boxShadow:'inset 0 0 0 transparent'}],
    status:[{boxShadow:'inset 0 0 0 2px #cfa9ff'},{boxShadow:'inset 0 0 0 transparent'}],
    ko:[{filter:'grayscale(0)',opacity:.95},{filter:'grayscale(.65)',opacity:.68,offset:.6},{filter:'grayscale(1)',opacity:.42}]
  };
  return {observe,show,reset,colors};
})();
