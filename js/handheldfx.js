// Visual-only handheld effects. Combat remains in skills.js; fixed anchors never follow tight bounds.
window.HANDHELD_SKILL_FX=(()=>{
  const ROOT=new URL('../art/fx/player/handheld/',document.currentScript.src),assets=window.HANDHELD_FX_ART||{},images={};
  const mapping={g_fast:'bullet',g_spread:'bullet',g_bomb:'cross_arm',g_head:'head_line',g_clear:'clear_line',g_chomp:'swallow',g_missile:'missile_burst',g_claw:'claw_impact',g_tank:'tank_muzzle',g_ko:'ko_impact',g_marble:'marble_bounce'};
  const catalog=Object.fromEntries(Object.entries(mapping).map(([id,a])=>[id,assets[a]])),KEY='xsyz-swordfx';let overrides={},forcedFrame=-1;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function read(){try{overrides=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{overrides={};}}read();addEventListener('storage',e=>{if(e.key===KEY)read();});
  const assetReady=Promise.all(Object.entries(assets).map(([id,m])=>new Promise(done=>{const im=images[id]=new Image();im.crossOrigin='anonymous';im.onload=()=>done(true);im.onerror=()=>done(false);im.src=new URL(m.file,ROOT).href;})));
  function config(id){const o=overrides[id]||{},n=(k,d,a,b)=>Number.isFinite(+o[k])?clamp(+o[k],a,b):d;return {scale:n('scale',1,.6,1.05),x:n('x',0,-8,8),y:n('y',0,-8,8)};}
  const setOverrides=o=>{overrides=o||{};};
  function art(g,id,t,T,sx,sy,u,cal,anchor){const m=assets[id],im=images[id];if(!m||!im?.naturalWidth)return false;const c=config(cal),p=anchor||m.anchor,f=forcedFrame>=0?forcedFrame:clamp(Math.floor(t/Math.max(T,.001)*4),0,3);g.save();g.imageSmoothingEnabled=false;g.shadowBlur=0;g.translate(Math.round(c.x*u),Math.round(c.y*u));g.drawImage(im,f*64,0,64,64,-p[0]*sx*c.scale,-p[1]*sy*c.scale,64*sx*c.scale,64*sy*c.scale);g.restore();return true;}
  function scope(g,x,y,a,ys,fn){g.save();g.translate(Math.round(x),Math.round(y));g.scale(1,1/ys);g.rotate(a||0);try{return fn();}finally{g.restore();}}
  function radial(g,id,x,y,r,t,T,u,ys,cal,a=0,half=0){const s=r*u/Math.max(...assets[id].extent.map(e=>e.radius));return scope(g,x,y,a,ys,()=>{g.beginPath();if(half){g.moveTo(0,0);g.arc(0,0,r*u,-half,half);g.closePath();}else g.arc(0,0,r*u,0,Math.PI*2);g.clip();return art(g,id,t,T,s,s,u,cal);});}
  function link(g,id,x,y,x2,y2,t,T,u,cal){const L=Math.hypot(x2-x,y2-y);return scope(g,x,y,Math.atan2(y2-y,x2-x),1,()=>art(g,id,t,T,L/48,u,u,cal,[8,32]));}
  const objects={},objRoot=new URL('../../../obj/gun/',ROOT),objNames='tank0 tank1 shell brick0 claw0 claw1 claw2 missile0 missile1 bomb0 ko_k ko_o ko_dot marble blk0 blk1 blk2 blk3'.split(' ');
  const objectReady=Promise.all(objNames.map(id=>new Promise(done=>{const im=objects[id]=new Image();im.crossOrigin='anonymous';im.onload=()=>done(true);im.onerror=()=>done(false);im.src=new URL(id+'.png',objRoot).href;})));
  const burger=new Image(),burgerReady=new Promise(done=>{burger.onload=()=>done(true);burger.onerror=()=>done(false);burger.src=new URL('../../../obj/burger0.png',ROOT).href;});
  const ready=Promise.all([assetReady,objectReady,burgerReady]).then(groups=>groups.flat());
  function obj(g,id,x,y,u,a=0){const im=id==='burger'?burger:objects[id];if(!im?.naturalWidth)return false;u*=id==='burger'||id==='marble'||id==='missile0'||id==='missile1'?2:1;return scope(g,x,y,a,1,()=>{g.imageSmoothingEnabled=false;g.drawImage(im,-im.naturalWidth*u/2,-im.naturalHeight*u/2,im.naturalWidth*u,im.naturalHeight*u);return true;});}
  function line(g,id,o,x,y,u,ys,cal){const length=o.L||105,width=(o.w||24)*(id==='head_line'?3:1),fade=1-clamp((o.t||0)/Math.max(o.T||.2,.001),0,1);const res=scope(g,x,y,o.a||0,ys,()=>{g.beginPath();g.rect(0,-width*u/2,length*u,width*u);g.clip();const span=id==='head_line'?4:id==='clear_line'?12:10;return art(g,id,o.t||0,o.T||.2,length*u/48,width*u/span,u,cal);});if(res){const col=id==='cross_arm'?'#ff9c4a':id==='clear_line'?'#ffe278':'#8ef4ff';PIXEL_FX_DRAW.glow(g,x,y,(o.w||20)*u,col,.4*fade,{ys,a:o.a||0,beam:true,L:length*u,w:(o.w||20)*u});}return res;}
  function effect(g,o,x,y,u,ys){const id=o.handheld;if(!assets[id])return false;const cal=o.skill||id,t=o.t||0,T=o.T||.3,fade=1-clamp(t/Math.max(T,.001),0,1);
    if(['head_line','clear_line','cross_arm'].includes(id))return line(g,id,o,x,y,u,ys,cal);
    if(['claw_impact','ko_impact'].includes(id)){const s=2*(o.r||40)*u/48;const res=scope(g,x,y,0,1,()=>art(g,id,t,T,s,Math.min(s,1.5*u),u,cal));if(res)PIXEL_FX_DRAW.glow(g,x,y,(o.r||40)*u,id==='ko_impact'?'#ffe47a':'#8ef4ff',.44*fade,{ys});return res;}
    if(['swallow','tank_muzzle','marble_bounce'].includes(id)){const res=scope(g,x,y,o.a||0,1,()=>art(g,id,t,T,u,u,u,cal));if(res&&(id==='tank_muzzle'||id==='marble_bounce'))PIXEL_FX_DRAW.glow(g,x,y,14*u,id==='tank_muzzle'?'#ffae52':'#96f0ff',.38*fade);return res;}
    if(id==='missile_trail')return scope(g,x,y,o.a||0,ys,()=>art(g,id,t%.32,.32,1.3*u,1.3*u,u,cal));
    const res=radial(g,id,x,y,o.r||16,t,T,u,ys,cal);
    if(res&&['missile_burst','clear_burst','head_hit'].includes(id)){const col=id==='missile_burst'?'#ff9848':id==='clear_burst'?'#ffe478':'#8ef4ff';PIXEL_FX_DRAW.glow(g,x,y,(o.r||24)*u,col,.44*fade,{ys});}
    return res;
  }
  function projectile(g,p,x,y,u,ys){if(p.sid==='g_fast'||p.sid==='g_spread')return scope(g,x,y,p.a,ys,()=>PIXEL_FX_DRAW.trail(g,7*u,0,()=>art(g,'bullet',p.t%.32,.32,2*u,2*u,u,p.sid)));
    if(p.look==='gunmissile'){effect(g,{handheld:'missile_trail',skill:'g_missile',a:p.a,t:p.t},x-Math.cos(p.a)*16*u,y-Math.sin(p.a)*16*u/ys,u,ys);return obj(g,'missile'+(Math.floor(p.t*10)%2),x,y,u,p.a+Math.PI/2);}
    return false;
  }
  function marble(g,x,y,u,a){return PIXEL_FX_DRAW.trail(g,Math.cos(a)*7*u,Math.sin(a)*7*u/1.35,()=>obj(g,'marble',x,y,u,a));}
  function actor(g,o,x,y,u,ys){if(o.kind!=='cross')return false;let ok=false;for(let i=0;i<4;i++)ok=effect(g,{handheld:'cross_arm',skill:'g_bomb',L:105,w:24,a:i*Math.PI/2,t:o.t,T:o.T},x,y,u,ys)||ok;return ok;}
  function geometry(id,L=1,A=1){return ({g_fast:{kind:'projectile',travel:288,n:9,life:1.3},g_spread:{kind:'projectile',travel:160,n:8,spread:1.05,life:.5},g_bomb:{kind:'cross',L:105,w:24,n:3,life:2.45},g_head:{kind:'line',L:1200,w:18,life:.25},g_clear:{kind:'line',L:220,w:44,r:60,life:.7},g_chomp:{kind:'path',L:95,r:18,life:3},g_missile:{kind:'projectile',travel:340,r:42,life:2.35},g_claw:{kind:'target',r:80,life:.75},g_tank:{kind:'tank',L:40,r:20,life:3},g_ko:{kind:'target',r:70,life:.65},g_marble:{kind:'box',r:120,life:3}})[id]||null;}
  function extent(id,L=1,A=1){const z=geometry(id,L,A);return z?(z.travel||z.L||z.r||40)+90:60;}
  function range(g,id,x,y,u,a=0,L=1,A=1,time=0){const z=geometry(id,L,A);if(!z)return;scope(g,x,y,a,1.35,()=>{g.strokeStyle='#71ef96';g.lineWidth=1.5;g.setLineDash([5,4]);g.beginPath();if(z.kind==='target')g.arc(80*u,0,z.r*u,0,Math.PI*2);else if(z.kind==='box')g.rect(-90*u,-90*u,180*u,180*u);else if(z.kind==='cross'){for(let j=0;j<3;j++){const xx=j*24*u;g.rect(xx,-12*u,105*u,24*u);g.rect(xx-105*u,-12*u,105*u,24*u);g.rect(xx-12*u,-105*u,24*u,210*u);}}else if(id==='g_clear'){if(time<.4){for(let i=0;i<4;i++)g.rect(0,((i-1.5)*8-22)*u,220*u,44*u);}else g.arc(80*u,0,60*u,0,Math.PI*2);}else if(z.kind==='line')g.rect(0,-z.w*u/2,z.L*u,z.w*u);else if(z.kind==='projectile'){const n=id==='g_spread'?8:1;for(let i=0;i<n;i++){const aa=(i-(n-1)/2)*.15;g.moveTo(0,0);g.lineTo(Math.cos(aa)*z.travel*u,Math.sin(aa)*z.travel*u);}}else {g.moveTo(-z.L*u,0);g.lineTo(z.L*u,0);}g.stroke();});}
  // Calibration-only movement model: same wall reflection, acceleration and Lv5 split cap as the actor.
  function marbleDemo(time,a,L){const balls=[{x:0,y:0,vx:Math.cos(a)*170,vy:Math.sin(a)*170,t:0,T:3,small:false}],sparks=[];let split=0,elapsed=0;
    while(elapsed<time){const dt=Math.min(1/120,time-elapsed);elapsed+=dt;const batch=balls.slice();for(const b of batch){b.t+=dt;if(b.t>b.T)continue;b.x+=b.vx*dt;b.y+=b.vy*dt;let bounce=false;if(Math.abs(b.x)>90){b.x=Math.sign(b.x)*90;b.vx*=-1.05;bounce=true;}if(Math.abs(b.y)>90){b.y=Math.sign(b.y)*90;b.vy*=-1.05;bounce=true;}b.vx=clamp(b.vx,-350,350);b.vy=clamp(b.vy,-350,350);if(bounce){sparks.push({x:b.x,y:b.y,a:Math.atan2(b.vy,b.vx),age:elapsed});if(L>=5&&!b.small&&split<4){split++;const aa=Math.atan2(b.vy,b.vx)+.8;balls.push({x:b.x,y:b.y,vx:Math.cos(aa)*170,vy:Math.sin(aa)*170,t:0,T:Math.max(.1,3-b.t),small:true});}}}}
    return {balls:balls.filter(b=>b.t<=b.T),sparks:sparks.filter(p=>time-p.age<.25)};
  }
  function preview(g,{id,time,x,y,u=3,a=0,L=1,A=1,showRange=false,showFx=true,frame=-1}){const z=geometry(id,L,A);if(!z)return;forcedFrame=frame;const point=(d,aa=a)=>[x+Math.cos(aa)*d*u,y+Math.sin(aa)*d*u/1.35],target=point(80),draw=(asset,o={},xx=x,yy=y)=>effect(g,{handheld:asset,skill:id,t:time,T:z.life,r:z.r,a,...o},xx,yy,u,1.35);
    try{if(showRange)range(g,id,x,y,u,a,L,A,time);if(!showFx||time<0||time>z.life)return;
      if(id==='g_fast'||id==='g_spread'){for(let i=0;i<z.n;i++){const t=time-(id==='g_fast'?i*.05:0),aa=id==='g_fast'?a:a+(i-3.5)*.15;if(t<0||t> (id==='g_fast'?.9:.5))continue;const p=point(t*320,aa);projectile(g,{sid:id,t,a:aa},p[0],p[1]-12*u,u,1.35);}}
      else if(id==='g_bomb'){for(let j=0;j<3;j++){const t=time-j*.3,p=point(j*24);if(t<0)continue;if(t<1.5)obj(g,'bomb0',p[0],p[1]-8*u,u);else if(t<1.85)actor(g,{kind:'cross',t:t-1.5,T:.35},p[0],p[1],u,1.35);}}
      else if(id==='g_head'){if(time<.2)draw('head_line',{L:1200,w:18,T:.2});if(time<.25)draw('head_hit',{r:16,T:.25},...target);}
      else if(id==='g_clear'){for(let i=0;i<4;i++){const t=time-i*.1;if(t>=0&&t<.16){const p=point((i-1.5)*8,a+Math.PI/2);draw('clear_line',{L:220,w:44,t,T:.16},...p);}}if(time>=.4)draw('clear_burst',{r:60,t:time-.4,T:.3},...target);}
      else if(id==='g_chomp'){const p=point(Math.sin(time*Math.PI/1.5)*95);obj(g,'burger',p[0],p[1]-8*u,u);if(time%.7<.25)draw('swallow',{t:time%.7,T:.25},...p);}
      else if(id==='g_missile'){if(time<2){const p=point(time*170);projectile(g,{sid:id,look:'gunmissile',a,t:time},...p,u,1.35);}else draw('missile_burst',{r:42,t:time-2,T:.35},...target);}
      else if(id==='g_claw'){if(time<.6)obj(g,'claw'+Math.min(2,Math.floor(time*5)),target[0],target[1]-20*u,u);if(time>=.4)draw('claw_impact',{r:80,t:time-.4,T:.35},...target);}
      else if(id==='g_tank'){const p=point(40*Math.sin(time*Math.PI/1.5));obj(g,'tank'+(Math.floor(time*10)%2),p[0],p[1]-8*u,u,a+Math.PI/2);for(let i=0;i<4;i++){const q=point(58,i*Math.PI/2);obj(g,'brick0',q[0],q[1]-8*u,u);if(time>=.5&&time%.5<.12)draw('tank_muzzle',{a:i*Math.PI/2,t:time%.5,T:.12},p[0],p[1]-12*u);}}
      else if(id==='g_ko'){for(const [i,n] of ['ko_k','ko_dot','ko_o','ko_dot'].entries())obj(g,n,target[0]+(i-1.5)*18*u,target[1]-8*u-20*u*(1-Math.min(1,time/.3)),u);if(time>=.3)draw('ko_impact',{r:70,t:time-.3,T:.35},...target);}
      else if(id==='g_marble'){const demo=marbleDemo(time,a,L);for(const b of demo.balls)marble(g,x+b.x*u,y+b.y*u/1.35,u*(b.small?.5:1),Math.atan2(b.vy,b.vx));for(const p of demo.sparks)draw('marble_bounce',{a:p.a,t:time-p.age,T:.25},x+p.x*u,y+p.y*u/1.35);}
    }finally{forcedFrame=-1;}}
  return {marble,ready,assets,catalog,mapping,config,setOverrides,effect,projectile,actor,geometry,extent,range,preview};
})();

// Character tint affects rendering only; calibration geometry remains unchanged.
if(window.FXTINT)FXTINT.wrap(window.HANDHELD_SKILL_FX);
