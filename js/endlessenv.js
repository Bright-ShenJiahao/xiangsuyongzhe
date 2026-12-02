/* 无尽独占环境，所有配置使用1672原图坐标；主线不创建此实例。 */
window.ENDLESS_ENV=(()=>{
 const Q=1.5,YS=1.35,defs={
  castle:{name:'砖块城堡',poly:[[60,215],[1610,215],[1650,860],[25,860]],entries:[[145,200],[290,200],[1500,200],[1595,200]]},
  mine:{name:'方块矿洞',poly:[[160,200],[1540,200],[1600,330],[1610,830],[1520,890],[130,890],[60,820],[70,320]],entries:[[960,190],[95,500],[1570,500]]},
  port:{name:'海盗港',poly:[[70,230],[1600,230],[1620,860],[45,860]],entries:[[40,500],[1630,500],[835,230]]},
  ice:{name:'冰雪神殿',indoor:true,poly:[[230,210],[1440,210],[1560,340],[1560,880],[110,880],[110,340]],entries:[[960,220],[160,530],[1510,530]]},
  space:{name:'霓虹太空站',indoor:true,poly:[[80,210],[1595,210],[1595,890],[80,890]],entries:[[230,235],[1445,235],[90,820],[1590,820]]}
 };
 const weatherNames={sun:'晴',rain:'雨',storm:'雷雨',snow:'雪',blood:'血月',fog:'浓雾',glitch:'乱码雨'},keys=Object.keys(defs),pick=a=>a[Math.floor(Math.random()*a.length)];
 function map(k){const d=defs[k],main=d.poly,ys=[...new Set(main.map(p=>p[1]))].sort((a,b)=>a-b),pts=ys.map(y=>{const xs=[];for(let i=0;i<main.length;i++){const a=main[i],b=main[(i+1)%main.length];if(y<Math.min(a[1],b[1])||y>Math.max(a[1],b[1]))continue;if(a[1]===b[1])xs.push(a[0],b[0]);else xs.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));}return [y*Q,Math.min(...xs)*Q,Math.max(...xs)*Q];});return {id:'endless_'+k,name:d.name,img:'art/map/endless_'+k+'.webp',w:2508,h:1412,endless:true,extra:false,indoor:!!d.indoor,props:[],cliff:[],amb:{fires:[],rays:[]},entries:d.entries,ground:{y0:pts[0][0],y1:pts.at(-1)[0],pts},zone:{simple:true,start:[835,550],main,entries:d.entries}};}
 function create(A){const h=A.hero(),g=A.g(),r=A.run(),state={key:null,t:0,wave:1,weather:'sun',weatherGroup:-1,hazards:[],props:[],loot:[],bursts:[],nextBrick:15,nextPipe:30,nextCannon:8,nextTide:40,nextGravity:45,nextGlitch:1.5,tide:0,gravity:0,coin:0,events:0},source={type:'gob_rock',T:{dtype:'phys',name:'环境机关'}},alive=()=>[h,...A.foes()].filter(z=>!z.dead&&!z.dying),near=(a,b,n)=>Math.hypot(a.x-b.x,(a.y-b.y)*YS)<n*Q;
 const weather=()=>{if(localStorage.getItem('xsyz-wxOff')==='1')return 'sun';return A.currentMap().indoor&&['rain','storm','snow'].includes(state.weather)?'sun':state.weather;};
 const label=()=>A.currentMap().name+' · '+weatherNames[weather()],dropMul=()=>weather()==='blood'?1.3:1;
 function factor(z,k){const b=z.envBuff;return b&&b.until>g.t&&b.kind===k?b.mul:1;}
 function speed(z){return factor(z,'move')*(state.gravity>0?.7:1);}
 const drift=()=>state.gravity>0?5*Q:0;
 function num(z,txt,col='#ffdf8a'){A.num(z,txt,col);}
 function push(z,dx,dy){z.x+=dx;z.y+=dy;A.clamp(z);}
 function damage(z,d,origin,kb=0){if(z.dead)return;if(z===h){A.hurtHero(d,source);}else A.hurtFoe(z,d);if(kb){const a=Math.atan2((z.y-origin.y)*YS,z.x-origin.x);push(z,Math.cos(a)*kb*Q,Math.sin(a)*kb*Q/YS);}}
 function drop(k,x,y,n,scale=true){const mul=scale?dropMul():1;n=Math.max(1,Math.floor(n*mul)+(Math.random()<n*mul%1?1:0));state.loot.push({k,x,y,n,t:0});}
 function prop(k,x,y,hp){const p=A.walk(x*Q,y*Q),o={k,...p,artX:x*Q,artY:y*Q,hp,maxHp:hp,hitAt:-99,dead:false,respawn:0};state.props.push(o);return o;}
 function setMap(info){for(const z of alive()){delete z.envBuff;delete z.envSlide;delete z.envPortal;}state.key=info.endless||null;state.t=0;state.hazards=[];state.props=[];state.loot=[];state.bursts=[];state.tide=0;state.gravity=0;state.nextBrick=15;state.nextPipe=30;state.nextCannon=8;state.nextTide=40;state.nextGravity=45;
  if(state.key==='mine'){for(const p of [[380,225],[625,225],[1120,225],[1420,225]])prop('gem',...p,3);state.cart={distance:0,direction:1,hits:new Map()};}
  if(state.key==='ice')for(const p of [[240,275],[1430,275],[130,745],[1540,745]])prop('pillar',...p,4);
  A.banner(label(),2.5);
 }
 function setWeather(k){if(!weatherNames[k])return;state.weather=k;state.hazards=state.hazards.filter(p=>p.k!=='glitch');state.nextGlitch=state.t+1.5;A.weatherChanged();A.banner(label(),2.5);sync();}
 function wave(n){state.wave=n;const group=Math.floor((n-1)/5);if(group!==state.weatherGroup){state.weatherGroup=group;const pool=Object.keys(weatherNames).filter(k=>k!==state.weather&&(!A.currentMap().indoor||!['rain','storm','snow'].includes(k)));setWeather(pick(pool));}}
 function sync(){for(const z of A.foes()){const mul=(weather()==='blood'?1.2:1)*factor(z,'damage');z.dmgMul=(z.dmgMul||1)*mul/(z.envDmgMul||1);z.envDmgMul=mul;}}
 function hazard(k,x,y,rad=50){const p=A.walk(x,y);state.hazards.push({k,...p,r:rad,t:0,w:1,done:false});state.events++;}
 function blast(p){for(const z of alive())if(near(z,p,p.r))damage(z,(6+state.wave*.65)*(p.k==='brick'?1.2:1),p,32);for(const o of state.props)if(!o.dead&&near(o,p,p.r))hit(o,1);for(let i=0;i<18;i++)A.particle({x:p.x,y:p.y,vx:(Math.random()-.5)*80*Q,vy:(Math.random()-.7)*70*Q,t:0,T:.6,col:i%2?'#ffba5b':'#fff0aa',g:70*Q,sz:2});SFX.play('pon');}
 function hit(o,d){if(!o||o.dead||!(d>0)||g.t-o.hitAt<.22)return false;o.hitAt=g.t;o.hp--;if(o.hp>0)return true;o.dead=true;state.events++;if(o.k==='pillar'){o.respawn=state.t+30;for(const z of A.foes())if(!z.dead&&near(z,o,170)){z.cc={k:'freeze',t:2,T:2};z.es=null;z.eLock=0;}num(o,'冰晶碎裂 · 冰冻2秒','#adeeff');}
  if(o.k==='gem')drop('crystal',o.x,o.y,1);if(o.k==='brick'){const k=Math.random()<.5?'coin':'heal';drop(k,o.x,o.y,k==='coin'?10:1);}SFX.play('pon');return true;
 }
 function targets(){return state.props.filter(o=>!o.dead).map(o=>({envRef:o,x:o.x,y:o.y,hp:o.hp,maxHp:o.maxHp,dead:false,kbx:0,kby:0,flash:0,T:{name:o.k==='gem'?'宝石矿脉':o.k==='pillar'?'冰晶柱':'金砖',r:16,pdef:0,mdef:0,ghost:true,spd:0}}));}
 function killed(z){if(Math.random()<.08*dropMul())drop(Math.random()<.25?'heal':'coin',z.x,z.y,1,false);}
 function entry(){const entries=defs[state.key]?.entries;if(!entries)return null;const [x,y]=pick(entries),p=A.walk(x*Q,y*Q);A.clamp(p);return p;}
 function buff(z){const kind=pick(['attack','move','damage']),positive=Math.random()<.5;z.envBuff={kind,mul:positive?1.2:.8,until:g.t+8};num(z,({attack:'攻速',move:'移速',damage:'伤害'})[kind]+(positive?' +20%':' −20%')+' · 8秒',positive?'#9aefa9':'#e8a0ed');}
 function tick(dt){if(g.over||h.dead)return;state.t+=dt;sync();state.tide=Math.max(0,state.tide-dt);state.gravity=Math.max(0,state.gravity-dt);
  for(const p of state.props)if(p.dead&&p.respawn&&state.t>=p.respawn){p.dead=false;p.hp=p.maxHp;p.respawn=0;num(p,'冰晶重生','#c8efff');}
  if(state.key==='castle'){
   if(state.t>=state.nextBrick){state.nextBrick+=15;const p=A.walk((160+Math.random()*1340)*Q,(290+Math.random()*130)*Q);hazard('brick',p.x,p.y,42);}
   if(state.t>=state.nextPipe){state.nextPipe+=30;state.bursts.push({left:16,next:state.t});A.banner('管道涌出哥布林！',2);}
   for(const b of state.bursts)if(b.left>0&&state.t>=b.next&&A.foes().filter(z=>!z.dead).length<45){b.next=state.t+.18;const p=entry();A.spawn(b.left%3?'goblin':'gob_blade',p);b.left--;state.events++;}state.bursts=state.bursts.filter(b=>b.left>0);
  }
  if(state.key==='mine'){
   const c=state.cart,path=[[220,275],[1480,275],[1510,780],[160,790]],lengths=path.slice(1).map((p,i)=>Math.hypot(p[0]-path[i][0],p[1]-path[i][1])),total=lengths.reduce((a,b)=>a+b,0);if(state.t>=1)c.distance+=c.direction*180*dt;if(c.distance>=total){c.distance=total;c.direction=-1;}if(c.distance<=0){c.distance=0;c.direction=1;}const point=distance=>{let d=distance,index=0;while(index<lengths.length-1&&d>lengths[index])d-=lengths[index++];const p=path[index],q=path[index+1],f=d/lengths[index];return {x:(p[0]+(q[0]-p[0])*f)*Q,y:(p[1]+(q[1]-p[1])*f)*Q};};Object.assign(c,point(c.distance));c.warning=point(Math.max(0,Math.min(total,c.distance+c.direction*180)));
   for(const z of alive())if(state.t>=1&&near(z,c,32)&&g.t-(c.hits.get(z)||-99)>.85){c.hits.set(z,g.t);damage(z,7+state.wave*.7,c,65);state.events++;}for(const [z]of c.hits)if(z.dead)c.hits.delete(z);
  }
  if(state.key==='port'){
   if(state.t>=state.nextCannon){state.nextCannon+=8;hazard('cannon',h.x,h.y,68);}
   if(state.t>=state.nextTide){state.nextTide+=40;state.tide=2;state.tideDir=Math.random()<.5?-1:1;A.banner('浪潮来袭！',2);}
   if(state.tide>0)for(const z of alive())push(z,state.tideDir*75*Q*dt,0);
  }
  if(state.key==='space'){
   if(state.t>=state.nextGravity){state.nextGravity+=45;state.gravity=5;A.banner('失重 · 移速 −30%',2);}
   const gates=defs.space.entries.map(([x,y])=>({x:x*Q,y:y*Q}));for(const z of alive())if((z.envPortal||0)<=g.t){const index=gates.findIndex(p=>near(z,p,44));if(index>=0){const p=gates[3-index];z.x=p.x;z.y=p.y;A.clamp(z);z.envPortal=g.t+3;num(z,'传送','#8ceaff');state.events++;}}
  }
  if(weather()==='glitch'&&state.t>=state.nextGlitch){state.nextGlitch=state.t+2;hazard('glitch',h.x+(Math.random()-.5)*100*Q,h.y+(Math.random()-.5)*70*Q,42);}
  for(const p of state.hazards){if(p.k==='glitch'&&weather()!=='glitch')continue;p.t+=dt;if(p.t>=p.w&&!p.done){p.done=true;if(p.k==='glitch'){for(const z of alive())if(near(z,p,p.r))buff(z);}else{blast(p);if(p.k==='brick')prop('brick',p.x/Q,p.y/Q,3);}}}state.hazards=state.hazards.filter(p=>p.t<p.w+.55&&(p.k!=='glitch'||weather()==='glitch'));
  for(const o of state.loot){o.t+=dt;if(o.t>.25&&near(h,o,30)){o.got=true;if(o.k==='coin'){r.coins+=o.n;num(h,'铜钱 +'+o.n);}else if(o.k==='heal'){A.heal(h.maxHp*.1*o.n);num(h,'回复'+(10*o.n)+'%生命','#8fe9a0');}else{A.crystal(o.n);num(h,'水晶 +'+o.n,'#abddff');}SFX.play('pick');}}state.loot=state.loot.filter(o=>!o.got&&o.t<35);
 }
 function heroMove(dt,dx,dy,v){if(state.key!=='ice'){h.envSlide=null;return;}if(h.roll>0||h.rootT>0||h.dead){h.envSlide=null;return;}const d=Math.hypot(dx,dy);if(d>.1){h.envSlide={vx:dx/d*Math.min(1,d)*v,vy:dy/d*Math.min(1,d)*v*.76,t:.3};}else if(h.envSlide?.t>0){const s=h.envSlide;s.t=Math.max(0,s.t-dt);push(h,s.vx*dt*(s.t/.3),s.vy*dt*(s.t/.3));}}
 function draw(ctx,X,Y,u){const px=Math.max(1,Math.round(u)),ring=(p,rad,col)=>{ctx.fillStyle=col;for(let i=0;i<48;i++)if(i%4<2){const a=i*Math.PI/24;ctx.fillRect(Math.round(X(p.x)+Math.cos(a)*rad*Q*u/2.55),Math.round(Y(p.y)+Math.sin(a)*rad*Q*u/2.55/YS),2*px,2*px);}};ctx.save();ctx.shadowBlur=0;
  for(const p of state.hazards){const x=X(p.x),y=Y(p.y);if(p.t<p.w){ring(p,p.r,p.k==='glitch'?'#d57aff':'#ff4b3f');ctx.fillStyle=p.k==='glitch'?'#97f0ef':'#ffe19a';const fall=(1-p.t/p.w)*100*u;ctx.fillRect(Math.round(x-4*u),Math.round(y-fall-8*u),8*u,8*u);}else{ring(p,p.r*(1+(p.t-p.w)*2),p.k==='glitch'?'#be8aff':'#ffba60');}}
  for(const p of state.props){const x=X(p.x),y=Y(p.y);if(p.dead){if(p.k==='pillar'){ctx.fillStyle='#a2dfff';for(let i=0;i<5;i++)ctx.fillRect(x+(i-2)*5*u,y-(i%2)*3*u,4*u,3*u);ctx.font='12px FCPix';ctx.fillStyle='#e4faff';ctx.textAlign='center';ctx.fillText(Math.ceil(p.respawn-state.t)+'s',x,y-10*u);}continue;}
   if(p.k==='brick'){ctx.fillStyle='#633c10';ctx.fillRect(x-13*u,y-20*u,26*u,20*u);ctx.fillStyle='#ffcb3f';ctx.fillRect(x-11*u,y-19*u,22*u,16*u);ctx.fillStyle='#fff5ae';ctx.fillRect(x-9*u,y-18*u,18*u,3*u);}else if(p.k==='gem'){ctx.fillStyle=['#7acfff','#9dff9e','#ff879e'][Math.floor(p.artX)%3];for(let i=0;i<4;i++)ctx.fillRect(x+(i-2)*4*u,y-(8+i%2*5)*u,4*u,(8+i%2*5)*u);}else{ring(p,25,'#99ddff');ctx.fillStyle='#a3dbff66';ctx.fillRect(x-7*u,y-34*u,14*u,30*u);ctx.strokeStyle='#c9f6ff';ctx.lineWidth=px;ctx.strokeRect(x-7*u,y-34*u,14*u,30*u);}
   ctx.fillStyle='#302132';ctx.fillRect(x-13*u,y+3*u,26*u,2*u);ctx.fillStyle=p.k==='pillar'?'#a0eaff':'#ffdb69';ctx.fillRect(x-13*u,y+3*u,26*u*p.hp/p.maxHp,2*u);
  }
  if(state.key==='mine'&&state.cart){const c=state.cart,x=X(c.x),y=Y(c.y);if(c.warning){ring(c.warning,35,'#ff594f');ctx.fillStyle='#ff594f';for(let i=0;i<12;i+=2)ctx.fillRect(Math.round(x+(X(c.warning.x)-x)*i/12),Math.round(y+(Y(c.warning.y)-y)*i/12),2*px,2*px);}ctx.fillStyle='#291c18';ctx.fillRect(x-20*u,y-9*u,40*u,17*u);ctx.fillStyle='#a77c50';ctx.fillRect(x-18*u,y-18*u,36*u,20*u);ctx.fillStyle='#a7c1c9';for(let i=0;i<5;i++)ctx.fillRect(x+(i-2)*6*u,y-(23+i%2*4)*u,6*u,8*u);ctx.fillStyle='#322d38';ctx.fillRect(x-16*u,y+2*u,9*u,8*u);ctx.fillRect(x+8*u,y+2*u,9*u,8*u);}
  if(state.key==='space'&&state.nextGravity-state.t<=1)for(const [x,y]of defs.space.entries)ring({x:x*Q,y:y*Q},44,'#ff695f');
  if(state.key==='port'&&state.nextTide-state.t<=1)for(const y of [320,500,700])ring({x:(state.tideDir===1?80:1580)*Q,y:y*Q},42,'#ff695f');
  if(weather()==='glitch'){ctx.fillStyle='#b99cff88';for(let i=0;i<22;i++){const x=(i*137.3+Math.sin(i)*27)%ctx.canvas.width,y=(g.t*(35+i%4*12)+i*81)%ctx.canvas.height;ctx.fillRect(Math.round(x),Math.round(y),2*px,2*px);}}
  for(const o of state.loot){const x=X(o.x),y=Y(o.y)-Math.sin(o.t*4)*2*u;ctx.fillStyle=o.k==='coin'?'#ffdc57':o.k==='heal'?'#ee5d77':'#82dfff';ctx.fillRect(x-3*u,y-6*u,6*u,7*u);ctx.fillStyle='#fff1d4';ctx.fillRect(x-u,y-5*u,2*u,2*u);}
  if(state.tide>0){ctx.strokeStyle='#9cddf590';ctx.lineWidth=2*px;for(let i=0;i<5;i++){const y=ctx.canvas.height*(i+.5)/5;ctx.beginPath();ctx.moveTo(0,y);for(let x=0;x<=ctx.canvas.width;x+=12*px)ctx.lineTo(x,y+Math.sin(x/40+state.t*7)*5*px);ctx.stroke();}}
  ctx.restore();
 }
 function overlay(ctx,X,Y,u){const w=weather(),W=ctx.canvas.width,H=ctx.canvas.height;ctx.save();if(w==='blood'){ctx.fillStyle='#500c242f';ctx.fillRect(0,0,W,H);}if(w==='fog'){const x=X(h.x),y=Y(h.y),rad=Math.min(W,H)*.24,gr=ctx.createRadialGradient(x,y,rad*.55,x,y,rad*1.8);gr.addColorStop(0,'#11172300');gr.addColorStop(1,'#080c18ed');ctx.fillStyle=gr;ctx.fillRect(0,0,W,H);}if(state.gravity>0){ctx.fillStyle='#77dcff';ctx.font='14px FCPix';ctx.textAlign='center';ctx.fillText('失重 '+Math.ceil(state.gravity)+'s',W/2,H*.2);}ctx.restore();}
 function debugTrigger(){if(state.key==='castle'){state.nextBrick=state.t;state.nextPipe=state.t;}if(state.key==='port'){state.nextCannon=state.t;state.nextTide=state.t;}if(state.key==='space')state.nextGravity=state.t;if(state.key==='ice'){const p=state.props.find(o=>!o.dead);if(p){p.hp=1;p.hitAt=-99;hit(p,1);}}state.nextGlitch=state.t;}
 return {state,setMap,wave,setWeather,weather,label,tick,targets,hit,killed,entry,speed,factor,drift,heroMove,draw,overlay,debugTrigger,sync};
 }
 return {defs,keys,map,weatherNames,create};
})();
