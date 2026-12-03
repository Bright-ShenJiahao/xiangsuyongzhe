/* 第一章新首领：场景演出与交互坐标沿用地图原图坐标。 */
window.BOSS_SCENE=function(A){
  const {G,MAP,K,YS,q}=A,id=({2:'gob_beacon',4:'gob_tamer',5:'gob_burner',7:'gob_riftpriest'})[G.st];
  if(!id)return null;
  const origin=({2:[1095,95],4:[220,262],5:[1370,200],7:[1450,252]})[G.st];   /* 12/04 第 7 站：站在右侧够不着的树干上观战 */
  const WATCH=G.st===7, TALK=['呵呵……再挣扎一会儿吧。','裂隙在歌唱……你听见了吗？','那些亡魂，是我的。','到祭坛中央来，勇者。'];
  const landing=({2:[1095,385],4:[350,360],5:[1250,390],7:[826,420]})[G.st];
  const state={phase:WATCH?'watch':'fight',talk:0,time:0,next:5,peek:0,fire:0,z:null,lock:null,spirits:[],seal:[]};
  if(G.st===2){const c=G.cl.find(c=>Math.abs(c.x-1095*q)<q);if(c)c.dead=1;}
  const point=(p)=>A.walk(p[0]*q,p[1]*q),near=(p,r)=>Math.hypot(p.x-A.hero().x,(p.y-A.hero().y)*YS)<r*K;
  const sound=n=>{try{A.sound(n);}catch(e){}},impact=(n,p,r)=>A.esk()?.impact(n,p.x,p.y,{r});
  function enter(o){if(o.type!==id||o.tier!=='mini')return null;if(!WATCH){if(G.st===4)for(const c of G.cages)if(!c.open){c.open=1;c.t=0;A.spawn('wolf_free',A.walk(c.x,c.y+28*q),'elite');}return null;}   /* 12/04 第 2/4/5 站不再观战，直接正常出场 */
if(state.phase!=='watch')return null;state.phase='jump';state.time=0;state.fall=false;const p=point(landing);state.land=p;if(G.st===2&&!state.fall)state.warningFire=true;if(G.st===4)for(const c of G.cages)if(!c.open){c.open=1;c.t=0;A.spawn('wolf_free',A.walk(c.x,c.y+28*q),'elite');}return p;}
  function feature(z,k){if(z.type!==id)return;
    if(k==='half'){
      if(G.st===2){impact('horn_wave',z,100);sound('excl');for(const tower of G.tw)if(!tower.brk)for(let i=0;i<2;i++)A.spawn('gob_archer',A.walk(tower.x+(i?24:-24)*q,tower.y+140*q));}
      if(G.st===4){z.ph2=1;z.sp*=.65;z.sp0=z.sp;impact('rock_hit',z,30);A.num(z,'徒步作战','#ffd58a');}
      if(G.st===7)for(const off of [-100,100]){const p=A.walk(z.x+off*q,z.y+40*q);state.spawns=state.spawns||[];state.spawns.push({...p,t:0,o:z});}
    }
    if(k==='soullock'){const h=A.hero();for(let i=0;i<8;i++){const a=i*Math.PI/4;state.seal.push({x:h.x+Math.cos(a)*120*K/2,y:h.y+Math.sin(a)*120*K/2/YS,t:-.9-i*.08});}}   /* 12/04 锁魂改成再放一次裂隙封印 */
    if(k==='braziersea'){state.fire=6;state.fireCd=0;state.fireOwner=z;for(const p of G.props.filter(p=>p.k==='brazier'))impact('fire_hit',p,42);}
    
  }
  function tick(dt){state.time+=dt;state.peek=Math.max(0,state.peek-dt);const z=state.z=A.foes().find(z=>z.type===id&&!z.dead)||null;
    if(state.phase==='jump'&&z){state.phase='fight';impact('rock_hit',z,38);if(state.fall)impact('quake_ring',z,60);sound('pon');}
    if(G.st===7&&state.phase==='fight'&&z&&!state.sealed){state.sealed=1;const h=A.hero();for(let i=0;i<8;i++){const a=i*Math.PI/4;state.seal.push({x:h.x+Math.cos(a)*120*K/2,y:h.y+Math.sin(a)*120*K/2/YS,t:-.9-i*.08});}sound('excl');A.num(z,'裂隙封印','#d08cff');}   /* 12/04 祭司落地：围着玩家落下 8 道紫晶裂隙，3.5 秒内碰到受伤，封住走位 */
    for(const c of state.seal){c.t+=dt;if(c.t>0&&c.t<3.5&&near(c,22)&&!A.hero().dead){c.cd=(c.cd||0)-dt;if(c.cd<=0){c.cd=.5;A.hurtHero(DATA.enemies[id].dmg*.5,state.z);}}}state.seal=state.seal.filter(c=>c.t<3.8);
    if(state.phase==='watch'&&!G.fe){state.next-=dt;if(state.next<=0){state.next=6+Math.random()*3;state.peek=2.6;state.talk=(state.talk+1)%TALK.length;if(G.st===7)impact('summon',{x:origin[0]*q,y:origin[1]*q},26);
      if(G.st===2&&!G.tw[1]?.brk){const src={type:id,T:DATA.enemies[id],x:origin[0]*q,y:origin[1]*q};A.esk()?.emit({k:'firearrow',x:src.x,y:src.y,a:Math.atan2((A.hero().y-src.y)*YS,A.hero().x-src.x),v:180*K/2,t:0,r:8,d:DATA.enemies[id].dmg*.6,life:1.5,o:src});}
      if(G.st===4){SFX.beep(1800,180,.09,'sawtooth',.05);SFX.mobHurt('wolf_free');impact('horn_wave',{x:origin[0]*q,y:origin[1]*q},45);}
      if(G.st===5){state.brazierBoost=true;for(const p of G.props.filter(p=>p.k==='brazier'))impact('fire_hit',p,28);}
    }}
    if(z&&G.st===5&&A.mud(z)<1)z.wetUntil=G.t+3;
    if(z?.wetUntil>G.t){state.steam=(state.steam||0)-dt;if(state.steam<=0){state.steam=.7;impact('smoke',z,18);}}
    if(state.fire>0){state.fire-=dt;state.fireCd-=dt;if(state.fireCd<=0){state.fireCd=.5;for(const p of G.props.filter(p=>p.k==='brazier'))if(near(p,65))A.hurtHero(DATA.enemies[id].dmg*.4,state.fireOwner);}}
    if(state.spawns)for(const p of state.spawns){p.t+=dt;if(p.t>=.8&&!p.done){p.done=true;if(!p.o.dead)A.spawn('skeleton',p);}}state.spawns=state.spawns?.filter(p=>!p.done);
    if(state.phase==='fight'&&!z){state.phase='done';state.lock=null;}
  }
  function line(ctx,x,y,xx,yy,u,col){ctx.fillStyle=col;const n=Math.ceil(Math.hypot(xx-x,yy-y)/Math.max(2,u*2));for(let i=0;i<=n;i+=2)ctx.fillRect(Math.round(x+(xx-x)*i/n),Math.round(y+(yy-y)*i/n),Math.max(1,Math.round(u*2)),Math.max(1,Math.round(u*2)));}
  function ring(ctx,x,y,r,u,col){for(let i=0;i<48;i++)if(i%4<2){const a=i*Math.PI/24;ctx.fillStyle=col;ctx.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y+Math.sin(a)*r*.6),Math.max(1,Math.round(2*u)),Math.max(1,Math.round(2*u)));}}
  function draw(ctx,X,Y,u,t){ctx.save();const watching=state.phase==='watch',jump=state.phase==='jump';
    if(watching||jump){const p=jump?Math.min(1,state.time/1.5):0,l=state.land||{x:origin[0]*q,y:origin[1]*q},x=origin[0]*q+(l.x-origin[0]*q)*p,y=origin[1]*q+(l.y-origin[1]*q)*p-(jump&&!state.fall?Math.sin(p*Math.PI)*80*q:0);
            if(G.st!==4&&(G.st!==5||state.peek>0)||jump)SPR.draw(ctx,id,jump?'strike':state.peek>1.6?'windup':state.peek>1.2?'strike':'idle'+Math.floor(t*2)%2,0,X(x),Y(y),A.hero().x<x,u,{k:DATA.tiers.mini.size});
      if(WATCH&&watching&&state.peek>0){const L=TALK[state.talk],fs=Math.round(8.5*u);ctx.font=fs+'px WenKai, Pix, serif';const w=ctx.measureText(L).width+12*u,bx=Math.round(Math.min(X(x)-w/2,ctx.canvas.width-w-6)),by=Math.round(Y(y)-92*u);ctx.fillStyle='rgba(20,12,28,.88)';ctx.fillRect(bx,by,w,fs+10*u);ctx.fillStyle='#c79cff';ctx.fillRect(bx,by+fs+10*u-2*u,w,2*u);ctx.fillStyle='#f3e8ff';ctx.textAlign='left';ctx.textBaseline='top';ctx.fillText(L,bx+6*u,by+5*u);}
      if(jump)ring(ctx,X(l.x),Y(l.y),45*u,u,'#ff4d40');
    }
    if(state.warningFire){const tw=G.tw[1];if(tw&&!tw.brk)for(let i=0;i<4;i++){ctx.fillStyle=i%2?'#ffb840':'#ef6026';ctx.fillRect(Math.round(X(tw.x)+(i-2)*5*u),Math.round(Y(95*q)-(10+Math.sin(t*9+i)*5)*u),4*u,12*u);}}
    if(G.st===5)for(const p of G.props.filter(p=>p.k==='brazier')){if(state.brazierBoost||state.fire>0){ring(ctx,X(p.x),Y(p.y),(state.fire>0?65:27)*u,u,'#f87530');for(let i=0;i<7;i++){ctx.fillStyle=i%2?'#ffcc56':'#f26728';ctx.fillRect(Math.round(X(p.x)+(i-3)*7*u),Math.round(Y(p.y)-(15+Math.sin(t*9+i)*8)*u),3*u,(state.fire>0?15:9)*u);}}}
    for(const p of state.spawns||[])line(ctx,X(p.x-22*K),Y(p.y),X(p.x+22*K),Y(p.y),u,'#c77bff');
    for(const c of state.seal){const sx=X(c.x),sy=Y(c.y);if(c.t<0){ring(ctx,sx,sy,22*u,u,'#c77bff');continue;}const k=Math.min(1,c.t/.15),f=c.t>3.3?(3.8-c.t)/.5:1;ctx.globalAlpha=Math.max(0,f);ctx.fillStyle='#5a2a86';ctx.fillRect(Math.round(sx-6*u),Math.round(sy-30*u*k),12*u,30*u*k);ctx.fillStyle='#c77bff';ctx.fillRect(Math.round(sx-3*u),Math.round(sy-36*u*k),6*u,30*u*k);ctx.fillStyle='#f0d8ff';ctx.fillRect(Math.round(sx-1*u),Math.round(sy-30*u*k),2*u,18*u*k);ctx.globalAlpha=1;}
    ctx.restore();
  }
  return {enter,feature,tick,draw};
};
