// Bow arrows attach their tips to projectile positions; ground impacts have fixed anchors.
window.BOW_SKILL_FX=(()=>{
  const ROOT=new URL('../art/fx/player/bow/',document.currentScript.src),assets=window.BOW_FX_ART||{},images={};
  const mapping={bow:'arrow',fan:'short_arrow',homing:'elf_arrow',rain:'rain_arrow',barrage:'arrow',pierce:'heavy_arrow',cyclone:'cyclone',starfall:'star_arrow',falcondive:'falcon',moonshower:'moon_arrow'};
  const catalog=Object.fromEntries(Object.entries(mapping).map(([id,art])=>[id,assets[art]])),KEY='xsyz-swordfx';
  let overrides={},forcedFrame=-1;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function read(){try{overrides=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(e){overrides={};}}
  read();addEventListener('storage',e=>{if(e.key===KEY)read();});
  const ready=Promise.all(Object.entries(assets).map(([id,m])=>new Promise(done=>{const im=images[id]=new Image();im.crossOrigin='anonymous';im.onload=()=>done(true);im.onerror=()=>done(false);im.src=new URL(m.file,ROOT).href;})));
  function config(id){const o=overrides[id]||{},n=(k,d,a,b)=>Number.isFinite(+o[k])?clamp(+o[k],a,b):d;return {scale:n('scale',1,.6,1.05),x:n('x',0,-8,8),y:n('y',0,-8,8)};}
  function setOverrides(o){overrides=o||{};}
  function box(id){const b=assets[id].extent.map(e=>e.bbox);return [Math.min(...b.map(v=>v[0])),Math.min(...b.map(v=>v[1])),Math.max(...b.map(v=>v[2])),Math.max(...b.map(v=>v[3]))];}
  function scope(g,x,y,a,ys,clip,fn){g.save();g.shadowBlur=0;g.imageSmoothingEnabled=false;g.translate(Math.round(x),Math.round(y));g.scale(1,1/ys);g.rotate(a||0);if(clip){g.beginPath();if(clip.kind==='line')g.rect(0,-clip.w/2,clip.L,clip.w);else g.arc(0,0,clip.r,0,Math.PI*2);g.clip();}try{return fn();}finally{g.restore();}}
  function art(g,id,t,T,sx,sy,u,cal,anchor){const im=images[id],m=assets[id];if(!m||!im?.complete||!im.naturalWidth)return false;const c=config(cal),p=anchor||m.anchor,f=forcedFrame>=0?forcedFrame:clamp(Math.floor(t/Math.max(T,.001)*4),0,3);g.save();g.translate(Math.round(c.x*u),Math.round(c.y*u));g.drawImage(im,f*64,0,64,64,-p[0]*sx*c.scale,-p[1]*sy*c.scale,64*sx*c.scale,64*sy*c.scale);g.restore();return true;}
  function circle(g,id,x,y,r,t,T,u,ys,cal){const s=r*u/Math.max(...assets[id].extent.map(e=>e.radius));return scope(g,x,y,0,ys,{r:r*u},()=>art(g,id,t,T,s,s,u,cal));}
  function segment(g,id,x,y,x2,y2,t,T,u,cal){const b=box(id),L=Math.hypot(x2-x,y2-y),sx=L/Math.max(1,b[2]-b[0]);return scope(g,x,y,Math.atan2(y2-y,x2-x),1,null,()=>art(g,id,t,T,sx,Math.min(u,.8*u),u,cal,[b[0],assets[id].anchor[1]]));}
  function arrow(g,id,x,y,a,t,u,length,r,ys,cal){
    const b=box(id),big=cal==='barrage'||cal==='pierce',s=Math.min(length*u/(b[2]-b[0]),2*r*u/(b[3]-b[1]))*(big?2:1);
    return scope(g,x,y,a,ys,null,()=>big?PIXEL_FX_DRAW.trail(g,9*u,0,()=>art(g,id,t%.32,.32,s,s,u,cal,[b[2]-1,32])):art(g,id,t%.32,.32,s,s,u,cal,[b[2]-1,32]));
  }
  function projectile(g,p,x,y,u,ys){
    if(!mapping[p.sid]||!['arrow','bigarrow','feather','tornado'].includes(p.look))return false;
    if(p.look==='tornado'){
      const b=box('cyclone'),s=2*p.r*u/(b[2]-b[0]);
      return scope(g,x,y+12*u,0,1,null,()=>art(g,'cyclone',p.t%.4,.4,s,s,u,p.sid,[32,b[3]]));
    }
    const id=p.look==='bigarrow'?'heavy_arrow':p.sid==='homing'?'elf_arrow':p.sid==='fan'?'short_arrow':p.sid==='bow'&&p.o?.extra?'split_arrow':'arrow';
    const length=id==='heavy_arrow'?34*(p.big||1):id==='split_arrow'?12:id==='short_arrow'?18:24;
    return arrow(g,id,x,y,p.a,p.t,u,length,p.r,ys,p.sid);
  }
  function falling(g,id,x,y,t,T,u,length,cal,fall=true){
    const b=box(id),s=length*u/(b[3]-b[1])*(id==='star_arrow'||id==='moon_arrow'?2:1),yy=y-(fall?(1-clamp(t/T,0,1))*80*u:0);
    return scope(g,x,yy,0,1,null,()=>id==='star_arrow'||id==='moon_arrow'?PIXEL_FX_DRAW.trail(g,0,8*u,()=>art(g,id,t%.32,.32,s,s,u,cal,[32,b[3]-1])):art(g,id,t%.32,.32,s,s,u,cal,[32,b[3]-1]));
  }
  const GLOW_COL={star_impact:'#ffe6a0',moon_impact:'#cde6ff',pierce_impact:'#c8f2ff',wind_burst:'#b8f4d8'};
  // Cool-toned bow-draw startup windup around the hero: thin silver/pale-green arc + converging speed lines.
  function windup(g,x,y,u,p,a=0,flip=1){
    const k=clamp(p,0,1),dir=Number.isFinite(a)?a:(flip<0?Math.PI:0),cell=Math.max(1,Math.round(u*1.5));
    g.save();g.shadowBlur=0;g.imageSmoothingEnabled=false;
    g.translate(Math.round(x),Math.round(y));g.rotate(dir);
    // Thin drawn-bow arc in front of hero (pale mint outer + crisp silver core)
    const arcR=(14-k*2)*u,span=.72+k*.18;
    for(let i=-7;i<=7;i++){
      const ang=i/7*span,px=Math.round(Math.cos(ang)*arcR-2*u),py=Math.round(Math.sin(ang)*arcR);
      g.globalAlpha=.45+.4*k;g.fillStyle=Math.abs(i)<=2?'#e8fbff':'#9be8c8';
      g.fillRect(px,py,cell,cell);
    }
    // Forward-converging speed lines pulling into the bow focal point
    const fx=Math.round((13-k*2)*u);
    const lines=[[-10,-9,-1],[-12,-4,-.4],[-12,4,.4],[-10,9,1]];
    for(let i=0;i<lines.length;i++){
      const [ox,oy]=lines[i],frac=.25+k*.65;
      const sx=Math.round((ox+(13-ox)*frac)*u),sy=Math.round(oy*(1-k*.55)*u);
      const len=Math.max(2,Math.round((4+k*3)*u));
      g.globalAlpha=.4+.45*k;g.fillStyle=i%2?'#d6f8ff':'#86e2be';
      for(let s=0;s<len;s+=cell){
        const r=s/Math.max(1,len);
        g.fillRect(Math.round(sx+(fx-sx)*r*.45),Math.round(sy+(0-sy)*r*.45),cell,cell);
      }
    }
    // Crisp focus glint at the nock/arrowhead as charge peaks
    if(k>.35){
      const sp=Math.round((2+k*2)*u);
      g.globalAlpha=.6+.35*k;g.fillStyle='#e8fbff';
      g.fillRect(fx-sp,0,sp*2+cell,cell);
      g.fillRect(fx,-sp,cell,sp*2+cell);
    }
    g.restore();return true;
  }
  function effect(g,o,x,y,u,ys){
    const id=o.bow;if(!assets[id])return false;const cal=o.skill||id;
    if(id==='charge')return windup(g,x,y,u,clamp((o.t||0)/Math.max(o.T||.3,.001),0,1),o.a||0,o.flip||1);
    if(id==='star_arrow'||id==='moon_arrow'){
      if(o.triple){for(let i=0;i<3;i++)falling(g,id,x+(i-1)*8*u,y,o.t,o.T,u,22,cal,false);return true;}
      return falling(g,id,x,y,o.t,o.T,u,o.big?48:24,cal,o.fall!==false);
    }
    if(id==='falcon'){
      const b=box(id),s=26*u/(b[2]-b[0])*2,p=clamp(o.t/o.T,0,1);
      return scope(g,x+p*12*u,y+32*u+p*14*u,Math.PI/3,1,null,()=>PIXEL_FX_DRAW.trail(g,7*u,0,()=>art(g,id,o.t,o.T,s,s,u,cal)));
    }
    const result=circle(g,id,x,y,o.r||16,o.t,o.T,u,ys,cal);
    if(GLOW_COL[id]){const fade=1-clamp((o.t||0)/Math.max(o.T||.3,.001),0,1);PIXEL_FX_DRAW.glow(g,x,y,(o.r||16)*u,GLOW_COL[id],.44*fade,{ys});}
    if(id==='star_impact'||id==='moon_impact')scope(g,x,y,0,ys,null,()=>{g.globalAlpha*=.8;PIXEL_FX_DRAW.ring(g,0,0,(o.r||16)*(.4+.55*Math.min(1,o.t/o.T)),u,id==='star_impact'?'#ffe8b0':'#d5e9ff',.08,3);});
    return result;
  }
  function zone(g,z,x,y,u,ys){
    if(z.sid==='starfall'&&z.look==='fire')return window.STAFF_SKILL_FX?.effect(g,{staff:'fire_ground',skill:z.sid,r:z.r,t:z.t%.6,T:.6},x,y,u,ys)||false;
    if(z.sid!=='rain'||z.look!=='rain')return false;
    const originX=x,originY=y;
    for(let i=0;i<5;i++){
      const aa=i*2.4,rr=z.r*(i? .68:0),xx=originX+Math.cos(aa)*rr*u,yy=originY+Math.sin(aa)*rr*u/ys;
      falling(g,'rain_arrow',xx,yy,(z.t+i*.05)%.25,.25,u,16,'rain');
    }
    return true;
  }
  function geometry(id,L=1,A=1){
    return ({
      bow:{kind:'projectile',v:320,travel:224,r:8,n:L>=5?2:1,life:L>=7?1.1:L>=5?.8:.7},
      fan:{kind:'projectile',v:300,travel:105,r:8,n:L>=3?7:5,spread:1,life:L>=7?.65:.35},
      homing:{kind:'projectile',v:200,travel:320,r:8,n:L>=3?5:3,spread:.9*(L>=3?4:2),life:1.6},
      rain:{kind:'target',r:36*(L>=3?1.25:1)*A,life:.6+(L>=5?2.5:1.5)},
      barrage:{kind:'projectile',v:380,travel:304,r:7,n:L>=3?7:5,life:L>=7?1.8:1.6},
      pierce:{kind:'projectile',v:600,travel:540,r:L>=5?15:10,n:1,life:L>=7?1.2:.9},
      cyclone:{kind:'projectile',v:60,travel:120,r:16*(L>=3?1.3:1)*A,n:L>=7?2:1,spread:.2,life:L>=5?2.4:2},
      starfall:{kind:'target',r:L>=7?60:22,life:L>=7?4.2:3.6},
      falcondive:{kind:'target',r:6,life:1.18},
      moonshower:{kind:'target',r:40,life:3.45}
    })[id]||null;
  }
  function extent(id,L=1,A=1){const z=geometry(id,L,A);if(!z)return 60;if(z.kind==='target')return 80+Math.max(z.r,96);if(id==='barrage'&&L>=7)return 610;return z.travel+z.r+12;}
  function range(g,id,x,y,u,a=0,L=1,A=1,time=0){
    const z=geometry(id,L,A);if(!z)return;g.save();g.translate(x,y);g.scale(1,1/1.35);g.rotate(a);g.strokeStyle='#71ef96';g.lineWidth=1.5;g.setLineDash([5,4]);g.beginPath();
    const c=(xx,yy,r)=>{g.moveTo((xx+r)*u,yy*u);g.arc(xx*u,yy*u,r*u,0,Math.PI*2);};
    if(z.kind==='target')c(80,0,id==='moonshower'&&time>=3?30:z.r);
    else {const n=id==='bow'||id==='barrage'?1:z.n;for(let i=0;i<n;i++){const aa=n>1?(i-(n-1)/2)*(z.spread||0)/(n-1):0,d=Math.min(time*z.v,z.travel);g.moveTo(0,0);g.lineTo(Math.cos(aa)*z.travel*u,Math.sin(aa)*z.travel*u);c(Math.cos(aa)*d,Math.sin(aa)*d,z.r);}}
    g.stroke();g.restore();
  }
  function preview(g,{id,time,x,y,u=3,a=0,L=1,A=1,showRange=false,showFx=true,frame=-1}){
    const z=geometry(id,L,A);if(!z)return;forcedFrame=frame;
    const point=(d,aa=a)=>[x+Math.cos(aa)*d*u,y+Math.sin(aa)*d*u/1.35],target=point(80);
    const draw=(asset,o={},xx=target[0],yy=target[1])=>effect(g,{bow:asset,skill:id,t:time,T:z.life,r:z.r,...o},xx,yy,u,1.35);
    const shot=(sid,t,aa,v,life,r,look='arrow',extra=false,big=1)=>{if(t<0||t>=life)return;const p=point(t*v,aa);projectile(g,{sid,look,a:aa,t,r,o:{extra},big},p[0],p[1]-(look==='tornado'?12:16)*u,u,1.35);};
    try{
      if(showRange&&time>=0)range(g,id,x,y,u,a,L,A,time);
      if(!showFx||time<0||time>z.life)return;
      if(id==='bow'){for(let i=0;i<z.n;i++)shot(id,time-i*.1,a,320,.7,8);if(L>=7&&time>=.32&&time<.62){const origin=point(100),t=time-.32;for(let i=-1;i<=1;i++){const aa=a+Math.PI+i*.5;projectile(g,{sid:id,look:'arrow',r:6,a:aa,t,o:{extra:true}},origin[0]+Math.cos(aa)*t*260*u,origin[1]-16*u+Math.sin(aa)*t*260*u/1.35,u,1.35);}}}
      else if(id==='fan'){const age=L>=7&&time>=.3?time-.3:time;for(let i=0;i<z.n;i++)shot(id,age,a+(i-(z.n-1)/2)/(z.n-1),300,.35,8);}
      else if(id==='homing')for(let i=0;i<z.n;i++)shot(id,time,a+(i-(z.n-1)/2)*.9,200,1.6,8,'feather');
      else if(id==='rain'){if(time>=.6)zone(g,{sid:id,look:'rain',r:z.r,t:time-.6},...target,u,1.35);}
      else if(id==='barrage')for(let i=0;i<z.n;i++){const t=time-i*.8/(z.n-1),last=L>=7&&i===z.n-1;shot(id,t,a,last?600:380,last?1:.8,last?10:7,last?'bigarrow':'arrow');}
      else if(id==='pierce'){shot(id,time,a,600,.9,z.r,'bigarrow',false,L>=5?1.5:1);if(L>=7&&time>=.35&&time<.65){const p=point(120);draw('pierce_impact',{r:20,t:time-.35,T:.3},...p);}}
      else if(id==='cyclone'){for(let i=0;i<z.n;i++){const aa=a+(i-(z.n-1)/2)*.2;if(time<2)shot(id,time,aa,60,2,z.r,'tornado');else if(L>=5){const p=point(120,aa);draw('wind_burst',{r:36,t:time-2,T:.4},...p);}}}
      else if(id==='starfall'){
        const every=L>=3?.13:.2;
        for(let i=1;i<=Math.floor(3/every);i++){const t=time-i*every,xx=target[0]+Math.cos(i*2.4)*8*u,yy=target[1]+Math.sin(i*2.4)*6*u;if(t>=0&&t<.3)draw('star_arrow',{t,T:.3,r:22},xx,yy);else if(t>=.3&&t<.6)draw('star_impact',{r:22,t:t-.3,T:.3},xx,yy);}
        if(L>=7&&time>=3){if(time<3.6)draw('star_arrow',{big:true,t:time-3,T:.6});else draw('star_impact',{r:60,t:time-3.6,T:.6});}
      }else if(id==='falcondive')for(let i=0;i<3;i++){const t=time-i*.5;if(t>=0&&t<.18)draw('falcon',{t,T:.18},target[0],target[1]-48*u);}
      else if(id==='moonshower'){
        if(time<3)draw('moon',{r:9,t:time%.6,T:.6},x,y-60*u);
        for(let i=1;i<=6;i++){const t=time-i*.5;if(t>=0&&t<.25)draw('moon_arrow',{t,T:.25});else if(t>=.25&&t<.45)draw('moon_impact',{r:16,t:t-.25,T:.2});}
        if(time>=3&&time<3.3){draw('moon_arrow',{triple:true,t:time-3,T:.3});draw('moon_impact',{r:30,t:time-3,T:.3});}

      }
    }finally{forcedFrame=-1;}
  }
  return {ready,assets,catalog,mapping,config,setOverrides,effect,windup,projectile,zone,geometry,extent,range,preview};
})();

// Character tint affects rendering only; calibration geometry remains unchanged.
if(window.FXTINT)FXTINT.wrap(window.BOW_SKILL_FX);
