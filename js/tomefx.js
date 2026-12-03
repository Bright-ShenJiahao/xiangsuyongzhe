// Visual-only tome effects. Combat remains in skills.js; fixed anchors never follow tight bounds.
window.TOME_SKILL_FX=(()=>{
  const ROOT=new URL('../art/fx/player/tome/',document.currentScript.src),assets=window.TOME_FX_ART||{},images={};
  const mapping={h_pages:'page',h_sword:'falling_sword',h_smite:'pillar',h_shield:'shield',h_water:'holy_ground',h_beam:'beam',h_verdict:'verdict_burst',h_seraph:'seraph_sweep'};
  const catalog=Object.fromEntries(Object.entries(mapping).map(([id,a])=>[id,assets[a]])),KEY='xsyz-swordfx';let overrides={},forcedFrame=-1;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function read(){try{overrides=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{overrides={};}}read();addEventListener('storage',e=>{if(e.key===KEY)read();});
  const ready=Promise.all(Object.entries(assets).map(([id,m])=>new Promise(done=>{const im=images[id]=new Image();im.crossOrigin='anonymous';im.onload=()=>done(true);im.onerror=()=>done(false);im.src=new URL(m.file,ROOT).href;})));
  function config(id){const o=overrides[id]||{},n=(k,d,a,b)=>Number.isFinite(+o[k])?clamp(+o[k],a,b):d;return {scale:n('scale',1,.6,1.05),x:n('x',0,-8,8),y:n('y',0,-8,8)};}
  const setOverrides=o=>{overrides=o||{};};
  function art(g,id,t,T,sx,sy,u,cal,anchor){const m=assets[id],im=images[id];if(!m||!im?.naturalWidth)return false;const c=config(cal),p=anchor||m.anchor,f=forcedFrame>=0?forcedFrame:clamp(Math.floor(t/Math.max(T,.001)*4),0,3);g.save();g.imageSmoothingEnabled=false;g.shadowBlur=0;g.translate(Math.round(c.x*u),Math.round(c.y*u));g.drawImage(im,f*64,0,64,64,-p[0]*sx*c.scale,-p[1]*sy*c.scale,64*sx*c.scale,64*sy*c.scale);g.restore();return true;}
  function scope(g,x,y,a,ys,fn){g.save();g.translate(Math.round(x),Math.round(y));g.scale(1,1/ys);g.rotate(a||0);try{return fn();}finally{g.restore();}}
  function radial(g,id,x,y,r,t,T,u,ys,cal,a=0,half=0){const s=r*u/Math.max(...assets[id].extent.map(e=>e.radius));return scope(g,x,y,a,ys,()=>{g.beginPath();if(half){g.moveTo(0,0);g.arc(0,0,r*u,-half,half);g.closePath();}else g.arc(0,0,r*u,0,Math.PI*2);g.clip();return art(g,id,t,T,s,s,u,cal);});}
  function link(g,id,x,y,x2,y2,t,T,u,cal){const L=Math.hypot(x2-x,y2-y);return scope(g,x,y,Math.atan2(y2-y,x2-x),1,()=>art(g,id,t,T,L/48,u,u,cal,[8,32]));}
  // Warm-gold open-book & square glyph startup windup around the hero + rising light motes.
  function windup(g,x,y,u,p,a=0,flip=1){
    const k=clamp(p,0,1),cell=Math.max(1,Math.round(u*1.5)),cx=Math.round(x+flip*6*u),cy=Math.round(y);
    g.save();g.shadowBlur=0;g.imageSmoothingEnabled=false;
    g.translate(cx,cy);
    // Expanding warm-gold square rune border
    const half=Math.round((7+k*4)*u);
    g.globalAlpha=.45+.4*k;g.fillStyle='#f2be4a';
    for(let d=-half;d<=half;d+=cell*2){
      g.fillRect(d,-half,cell,cell);g.fillRect(d,half,cell,cell);
      g.fillRect(-half,d,cell,cell);g.fillRect(half,d,cell,cell);
    }
    // Corner accent dots
    g.fillStyle='#fff4c2';g.globalAlpha=.65+.3*k;
    for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]])g.fillRect(sx*half,sy*half,cell,cell);
    // Open-book double-page pixel outline fanning open with progress k
    const pw=Math.round((3+k*3.5)*u),ph=Math.round(5*u),lift=Math.round(k*2*u);
    g.globalAlpha=.7+.25*k;g.fillStyle='#ffe89c';
    g.fillRect(-pw,-ph/2-lift,pw,cell);g.fillRect(-pw,ph/2-lift,pw,cell);g.fillRect(-pw,-ph/2-lift,cell,ph+cell);
    g.fillRect(cell,-ph/2-lift,pw,cell);g.fillRect(cell,ph/2-lift,pw,cell);g.fillRect(pw,-ph/2-lift,cell,ph+cell);
    g.fillStyle='#fff9de';g.fillRect(0,-ph/2-lift+cell,cell,ph);
    // Rising warm-gold pixel motes
    const motes=[[-8,4],[-3,8],[5,6],[9,2],[0,10]];
    for(let i=0;i<motes.length;i++){
      const [mx,my]=motes[i],rise=k*(10+i*2.5);
      g.globalAlpha=Math.max(0,(.85-k*.35)*(i%2?.9:1));
      g.fillStyle=i%2?'#fff2b2':'#ffd25e';
      g.fillRect(Math.round(mx*u),Math.round((my-rise)*u),cell,cell);
    }
    g.restore();return true;
  }
  function effect(g,o,x,y,u,ys){if(o.mini)u*=.5;const id=o.tome;if(!assets[id])return false;const cal=o.skill||id,t=o.t||0,T=o.T||.3,fade=1-clamp(t/Math.max(T,.001),0,1);
    if(id==='falling_sword')return scope(g,x,y-80*u*(1-clamp(t/T,0,1)),0,1,()=>PIXEL_FX_DRAW.trail(g,0,8*u,()=>art(g,id,t%.4,.4,2*u,2*u,u,cal)));
    if(id==='pillar'){
      const result=scope(g,x,y,0,1,()=>{const res=art(g,id,t,T,u,u,u,cal);if(cal==='h_sword'){g.save();g.scale(1,1/ys);PIXEL_FX_DRAW.ring(g,0,0,(o.r||26)*(.35+.6*Math.min(1,t/T)),u,'#ffe59a',.12,3);g.restore();}return res;});
      PIXEL_FX_DRAW.glow(g,x,y,(o.r||20)*u,'#ffe59a',.45*fade,{pillar:true,h:96*u});
      PIXEL_FX_DRAW.glow(g,x,y,(o.r||26)*u,'#fff0b5',.42*fade,{ys});
      return result;
    }
    if(id==='beam'){
      const L=o.L||240,w=o.w||24;
      const result=scope(g,x,y,o.a||0,ys,()=>{g.beginPath();g.rect(0,-w*u/2,L*u,w*u);g.clip();return art(g,id,t,T,L*u/48,w*u/8,u,cal);});
      PIXEL_FX_DRAW.glow(g,x,y,w*u,'#ffe89c',.42*fade,{ys,a:o.a||0,beam:true,L:L*u,w:w*u});
      return result;
    }
    if(id==='shield')return scope(g,x,y,0,1,()=>{g.save();g.fillStyle='#ffe3a1';g.globalAlpha*=.14;g.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3,xx=Math.round(Math.cos(a)*30)*u,yy=Math.round(Math.sin(a)*34)*u;if(i)g.lineTo(xx,yy);else g.moveTo(xx,yy);}g.closePath();g.fill();g.restore();g.fillStyle='#ffe6a9';for(let i=0;i<6;i++){const a=i*Math.PI/3,b=(i+1)*Math.PI/3;for(let j=0;j<=18;j++){const p=j/18;g.fillRect(Math.round((Math.cos(a)*(1-p)+Math.cos(b)*p)*30)*u,Math.round((Math.sin(a)*(1-p)+Math.sin(b)*p)*34)*u,3*u,3*u);}}return art(g,id,t%.6,.6,u,u,u,cal);});
    if(id==='judgment_mark'||id==='cleanse'){
      const result=scope(g,x,y,0,1,()=>art(g,id,id==='cleanse'?t:t%.6,id==='cleanse'?T:.6,id==='judgment_mark'?u*.25:u,id==='judgment_mark'?u*.25:u,u,cal));
      if(id==='cleanse')PIXEL_FX_DRAW.glow(g,x,y,18*u,'#fff0b0',.38*fade);
      return result;
    }
    const result=radial(g,id,x,y,o.r||26,id==='holy_ground'?t%.6:t,id==='holy_ground'?.6:T,u,ys,cal,o.a||0,o.half||(id==='seraph_sweep'?Math.PI/2:0));
    if(id==='verdict_burst'||id==='seraph_sweep')PIXEL_FX_DRAW.glow(g,x,y,(o.r||26)*u,'#ffe288',.42*fade,{ys});
    return result;
  }
  function projectile(g,p,x,y,u,ys){if(p.sid!=='h_pages')return false;return scope(g,x,y,p.a,ys,()=>PIXEL_FX_DRAW.trail(g,8*u,0,()=>art(g,'page',p.t%.4,.4,1.2*u,1.2*u,u,p.sid)));}
  function actor(g,o,x,y,u,ys){if(o.kind==='holy'&&o.sid==='h_beam')return true;if(o.kind!=='holy'||o.sid!=='h_water')return false;return effect(g,{tome:'holy_ground',skill:o.sid,r:o.r,t:o.t,T:o.T},x,y,u,ys);}
  function shield(g,h,X,Y,u,now){if(!(h.sacredShield>0&&h.sacredShieldT>0))return false;return effect(g,{tome:'shield',skill:'h_shield',t:now},X(h.x),Y(h.y)-20*u,u,1);}
  function statuses(g,foes,X,Y,u,now){for(const z of foes)if(!z.dead&&!z.flee&&z.judgmentT>0)effect(g,{tome:'judgment_mark',skill:'h_pages',t:now},X(z.x),Y(z.y)-36*u,u,1);}
  function geometry(id,L=1,A=1){return ({h_pages:{kind:'projectile',travel:384,r:7,n:6,life:1.7},h_sword:{kind:'target',r:26*A,life:1.35,delay:1},h_smite:{kind:'target',r:26*A,life:.5,delay:.15},h_shield:{kind:'shield',r:24,life:2},h_water:{kind:'target',r:50*A,life:3},h_beam:{kind:'line',L:240,w:35,life:1.68},h_verdict:{kind:'target',r:26*A,life:.45,delay:.1},h_seraph:{kind:'fan',r:260,half:Math.PI/2,life:.75}})[id]||null;}
  function extent(id,L=1,A=1){const z=geometry(id,L,A);return (z?.travel||z?.L||z?.r||50)+(id==='h_sword'?160:100);}
  function range(g,id,x,y,u,a=0,L=1,A=1,time=0){const z=geometry(id,L,A);if(!z)return;scope(g,x,y,a,1.35,()=>{g.strokeStyle='#71ef96';g.lineWidth=1.5;g.setLineDash([5,4]);g.beginPath();if(z.kind==='fan'){g.moveTo(0,0);g.arc(0,0,z.r*u,-z.half,z.half);g.closePath();}else if(z.kind==='line'){g.rotate(-.5+Math.min(6,Math.floor(time/.25)+1)/6);g.rect(0,-z.w*u/2,z.L*u,z.w*u);}else if(z.kind==='projectile'){g.moveTo(0,0);g.lineTo(z.travel*u,0);}else if(z.kind==='target')g.arc(80*u,0,z.r*u,0,Math.PI*2);g.stroke();});}
  function preview(g,{id,time,x,y,u=3,a=0,L=1,A=1,showRange=false,showFx=true,frame=-1}){const z=geometry(id,L,A);if(!z)return;forcedFrame=frame;const point=d=>[x+Math.cos(a)*d*u,y+Math.sin(a)*d*u/1.35],target=point(80),draw=(asset,o={},xx=x,yy=y)=>effect(g,{tome:asset,skill:id,t:time,T:z.life,r:z.r,a,...o},xx,yy,u,1.35);
    try{if(showRange)range(g,id,x,y,u,a,L,A,time);if(!showFx||time<0||time>z.life)return;
      if(id==='h_pages'){for(let i=0;i<6;i++){const t=time-i*.1;if(t>=0&&t<1.2){const p=point(t*320);projectile(g,{sid:id,t,a},p[0],p[1]-12*u,u,1.35);}}}
      else if(id==='h_sword'||id==='h_smite'||id==='h_verdict'){if(time<z.delay){draw('warning',{T:z.delay},...target);if(id==='h_sword')draw('falling_sword',{T:z.delay},...target);}else{draw('pillar',{t:time-z.delay,T:.35},...target);if(id==='h_verdict')draw('verdict_burst',{t:time-z.delay,T:.3},...target);}}
      else if(id==='h_shield')draw('shield',{},x,y-20*u);
      else if(id==='h_water')draw('holy_ground',{},...target);
      else if(id==='h_beam'){const t=time%.25;if(time<1.5&&t<.18)draw('beam',{L:240,w:35,a:a-.5+(Math.floor(time/.25)+1)/6,t,T:.18});}
      else if(id==='h_seraph'){if(time<.55)draw('seraph_sweep',{r:200,T:.55});if(time>=.4)draw('holy_ground',{r:200,half:Math.PI/2,t:time-.4,T:.35});}
    }finally{forcedFrame=-1;}}
  return {ready,assets,catalog,mapping,config,setOverrides,effect,windup,projectile,actor,shield,statuses,geometry,extent,range,preview};
})();

// Character tint affects rendering only; calibration geometry remains unchanged.
if(window.FXTINT)FXTINT.wrap(window.TOME_SKILL_FX);
