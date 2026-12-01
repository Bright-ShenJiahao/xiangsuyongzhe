// Visual-only scythe effects. Combat remains in skills.js; fixed anchors never follow tight bounds.
window.SCYTHE_SKILL_FX=(()=>{
  const ROOT=new URL('../art/fx/player/scythe/',document.currentScript.src),assets=window.SCYTHE_FX_ART||{},images={};
  const mapping={d_reap:'reap',d_return:'return',d_curse:'curse',d_hook:'hook_tip',d_siphon:'siphon',d_burst:'curse_burst',d_blood:'blood_moon',d_death:'death_mark',d_feast:'soul',d_harvest:'harvest',d_grave:'grave'};
  const catalog=Object.fromEntries(Object.entries(mapping).map(([id,a])=>[id,assets[a]])),KEY='xsyz-swordfx';let overrides={},forcedFrame=-1;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function read(){try{overrides=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{overrides={};}}read();addEventListener('storage',e=>{if(e.key===KEY)read();});
  const ready=Promise.all(Object.entries(assets).map(([id,m])=>new Promise(done=>{const im=images[id]=new Image();im.crossOrigin='anonymous';im.onload=()=>done(true);im.onerror=()=>done(false);im.src=new URL(m.file,ROOT).href;})));
  function config(id){const o=overrides[id]||{},n=(k,d,a,b)=>Number.isFinite(+o[k])?clamp(+o[k],a,b):d;return {scale:n('scale',1,.6,1.05),x:n('x',0,-8,8),y:n('y',0,-8,8)};}
  const setOverrides=o=>{overrides=o||{};};
  function art(g,id,t,T,sx,sy,u,cal,anchor){const m=assets[id],im=images[id];if(!m||!im?.naturalWidth)return false;const c=config(cal),p=anchor||m.anchor,f=forcedFrame>=0?forcedFrame:clamp(Math.floor(t/Math.max(T,.001)*4),0,3);g.save();g.imageSmoothingEnabled=false;g.shadowBlur=0;g.translate(Math.round(c.x*u),Math.round(c.y*u));g.drawImage(im,f*64,0,64,64,-p[0]*sx*c.scale,-p[1]*sy*c.scale,64*sx*c.scale,64*sy*c.scale);g.restore();return true;}
  function scope(g,x,y,a,ys,fn){g.save();g.translate(Math.round(x),Math.round(y));g.scale(1,1/ys);g.rotate(a||0);try{return fn();}finally{g.restore();}}
  function radial(g,id,x,y,r,t,T,u,ys,cal,a=0,half=0){const s=r*u/Math.max(...assets[id].extent.map(e=>e.radius));return scope(g,x,y,a,ys,()=>{g.beginPath();if(half){g.moveTo(0,0);g.arc(0,0,r*u,-half,half);g.closePath();}else g.arc(0,0,r*u,0,Math.PI*2);g.clip();return art(g,id,t,T,s,s,u,cal);});}
  function link(g,id,x,y,x2,y2,t,T,u,cal){const L=Math.hypot(x2-x,y2-y),ang=Math.atan2(y2-y,x2-x),fade=1-clamp((t||0)/Math.max(T||.25,.001),0,1);const res=scope(g,x,y,ang,1,()=>{g.save();g.globalAlpha*=.4;PIXEL_FX_DRAW.beam(g,L/u,12,u,'#b990cc');g.restore();return art(g,id,t,T,L/48,3*u,u,cal,[8,32]);});if(res)PIXEL_FX_DRAW.glow(g,x,y,12*u,'#c08ee0',.34*fade,{a:ang,beam:true,L,w:12*u});return res;}
  function effect(g,o,x,y,u,ys){const id=o.scythe;if(!assets[id])return false;const cal=o.skill||id,t=o.t||0,T=o.T||.3,fade=1-clamp(t/Math.max(T,.001),0,1);
    if(o.pts?.length>=2){const [p,q]=o.pts,k=o.unit||1,dx=(q.x-p.x)/k*u,dy=(q.y-p.y)/k*u;
      if(id==='soul'){const f=clamp(t/T,0,1);scope(g,x,y,Math.atan2(dy,dx),1,()=>{g.globalAlpha*=.16;PIXEL_FX_DRAW.beam(g,Math.hypot(dx,dy)/u,12,u,'#b990d1');});return scope(g,x+dx*f,y+dy*f,Math.atan2(dy,dx)+Math.PI,1,()=>PIXEL_FX_DRAW.trail(g,-8*u,0,()=>art(g,id,t%.32,.32,1.1*u,1.1*u,u,cal)));}
      const ok=link(g,id,x,y,x+dx,y+dy,t,T,u,cal);if(id==='hook_link')scope(g,x+dx,y+dy,Math.atan2(dy,dx),1,()=>art(g,'hook_tip',t,T,1.3*u,1.3*u,u,cal));return ok;
    }
    if(id==='return'){if(t<.08)scope(g,x,y,o.a||0,ys,()=>{g.fillStyle='#A47BC2';for(let d=0;d<(o.L||200);d+=6)g.fillRect(Math.round(d*u),-u/2,Math.min(4,(o.L||200)-d)*u,u);});const f=clamp(t/T,0,1),d=(o.back?1-f:f)*(o.L||200);return scope(g,x+Math.cos(o.a||0)*d*u,y+Math.sin(o.a||0)*d*u/ys,o.a||0,ys,()=>art(g,id,t%.24,.24,.75*u,.75*u,u,cal));}
    if(id==='grave'||id==='summon')return scope(g,x,y,0,1,()=>art(g,id,id==='grave'?t%.6:t,id==='grave'?.6:T,u,u,u,cal));
    if(id==='curse'||id==='death_mark')return scope(g,x,y,0,1,()=>art(g,id,t%.6,.6,u*1.6,u*1.6,u,cal));
    const res=radial(g,id,x,y,o.r||20,t,T,u,ys,cal,o.a||0,id==='reap'?Math.PI/2:id==='blood_moon'?Math.PI/3:0);
    if(res&&['curse_burst','harvest','blood_moon','reap','grave_pulse'].includes(id)){
      const col=id==='blood_moon'?'#e85a7a':'#c082f0';
      PIXEL_FX_DRAW.glow(g,x,y,(o.r||24)*u,col,.4*fade,{ys});
    }
    return res;
  }
  function actor(g,o,x,y,u,ys){if(o.kind!=='grave')return false;return effect(g,{scythe:'grave',skill:'d_grave',t:o.t,T:o.T},x,y,u,ys);}
  function statuses(g,foes,X,Y,u,now){for(const z of foes){if(z.dead||z.flee)continue;if(z.curseT>0)effect(g,{scythe:'curse',skill:'d_curse',t:now,T:.6},X(z.x),Y(z.y)-35*u,u,1);if(z.deathMarkT>0)effect(g,{scythe:'death_mark',skill:'d_death',t:now,T:.6},X(z.x),Y(z.y)-50*u,u,1);}}
  function geometry(id,L=1,A=1){return ({d_reap:{kind:'fan',r:110*A,half:Math.PI/2,life:.3},d_return:{kind:'line',L:200,w:30,life:.7},d_curse:{kind:'target',r:16,n:L>=3?5:3,life:3},d_hook:{kind:'link',reach:240,life:.25},d_siphon:{kind:'link',reach:150,n:5,life:1.5},d_burst:{kind:'target',r:28,life:.3},d_blood:{kind:'fan',r:150,half:Math.PI/3,life:.35},d_death:{kind:'target',r:20,life:3},d_feast:{kind:'link',reach:220,life:.4},d_harvest:{kind:'circle',r:200,life:.5},d_grave:{kind:'grave',r:38,n:3,life:3}})[id]||null;}
  function extent(id,L=1,A=1){const z=geometry(id,L,A);return z?(z.L||z.reach||z.r||40)+30:60;}
  function range(g,id,x,y,u,a=0,L=1,A=1){const z=geometry(id,L,A);if(!z)return;scope(g,x,y,a,1.35,()=>{g.strokeStyle='#71ef96';g.lineWidth=1.5;g.setLineDash([5,4]);g.beginPath();if(z.kind==='fan'){g.moveTo(0,0);g.arc(0,0,z.r*u,-z.half,z.half);g.closePath();}else if(z.kind==='circle')g.arc(0,0,z.r*u,0,Math.PI*2);else if(z.kind==='line')g.rect(0,-z.w*u/2,z.L*u,z.w*u);else if(z.kind==='grave'){for(let i=0;i<3;i++){const aa=i*Math.PI*2/3;g.moveTo((80+Math.cos(aa)*36+38)*u,Math.sin(aa)*36*u);g.arc((80+Math.cos(aa)*36)*u,Math.sin(aa)*36*u,38*u,0,Math.PI*2);}}else{g.moveTo(0,0);g.lineTo((z.reach||80)*u,0);}g.stroke();});}
  function preview(g,{id,time,x,y,u=3,a=0,L=1,A=1,showRange=false,showFx=true,frame=-1}){const z=geometry(id,L,A);if(!z)return;forcedFrame=frame;const p=(d,aa=a)=>[x+Math.cos(aa)*d*u,y+Math.sin(aa)*d*u/1.35],target=p(80),draw=(asset,o={},xx=x,yy=y)=>effect(g,{scythe:asset,skill:id,t:time,T:z.life,r:z.r,a,...o},xx,yy,u,1.35);
    try{if(showRange)range(g,id,x,y,u,a,L,A);if(!showFx||time<0||time>z.life)return;
      if(['d_reap','d_blood','d_harvest'].includes(id))draw(mapping[id]);
      else if(id==='d_return')draw('return',{L:200,t:time<.4?time:time-.4,T:time<.4?.4:.3,back:time>=.4});
      else if(id==='d_grave'){for(let i=0;i<3;i++){const q=p(36,i*Math.PI*2/3);draw('grave',{},target[0]+q[0]-x,target[1]+q[1]-y);draw('grave_pulse',{r:38,t:time%.5,T:.5},target[0]+q[0]-x,target[1]+q[1]-y);}}
      else if(['d_hook','d_siphon','d_feast'].includes(id)){const n=id==='d_siphon'?3:1;for(let i=0;i<n;i++){const q=p(80,a+(i-(n-1)/2)*.5);const from=id==='d_feast'?q:[x,y],to=id==='d_feast'?[x,y]:q;draw(id==='d_hook'?'hook_link':mapping[id],{pts:[{x:0,y:0},{x:(to[0]-from[0])/u,y:(to[1]-from[1])/u}],unit:1,t:id==='d_siphon'?time%.25:time,T:id==='d_siphon'?.25:z.life},from[0],from[1]);}}
      else draw(mapping[id],{},target[0],target[1]);
    }finally{forcedFrame=-1;}}
  return {ready,assets,catalog,mapping,config,setOverrides,effect,actor,statuses,geometry,extent,range,preview};
})();

// Character tint affects rendering only; calibration geometry remains unchanged.
if(window.FXTINT)FXTINT.wrap(window.SCYTHE_SKILL_FX);
