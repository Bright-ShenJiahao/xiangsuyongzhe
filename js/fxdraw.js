// Shared visual primitives only: no combat state, random numbers or hit geometry.
window.PIXEL_FX_DRAW = (() => {
  function trail(g, dx, dy, draw, n=3) {
    const alpha=g.globalAlpha;
    for(let i=n;i>=1;i--){g.save();g.globalAlpha=alpha*(.42-i*.09);g.translate(Math.round(-dx*i),Math.round(-dy*i));if(window.FXTINT)FXTINT.trail(g,()=>draw(i));else draw(i);g.restore();}
    return draw(0);
  }
  function ring(g,x,y,r,u,color,fill=0,thick=2){
    g.save();g.shadowBlur=0;g.imageSmoothingEnabled=false;g.translate(Math.round(x),Math.round(y));
    const cell=2,rr=Math.max(cell,Math.round(r/cell)*cell),alpha=g.globalAlpha;
    if(fill){g.globalAlpha=alpha*fill;g.fillStyle=color;for(let yy=-rr;yy<=rr;yy+=cell){const xx=Math.floor(Math.sqrt(Math.max(0,rr*rr-yy*yy))/cell)*cell;g.fillRect(Math.round(-xx*u),Math.round(yy*u),2*xx*u,cell*u);}g.globalAlpha=alpha;}
    g.fillStyle=color;const n=Math.max(24,Math.ceil(2*Math.PI*rr/2));for(let i=0;i<n;i++){const a=i/n*Math.PI*2;g.fillRect(Math.round(Math.cos(a)*rr/cell)*cell*u,Math.round(Math.sin(a)*rr/cell)*cell*u,thick*u,thick*u);}g.restore();
  }
  function beam(g,L,w,u,color){g.save();g.shadowBlur=0;g.imageSmoothingEnabled=false;g.fillStyle=color;g.fillRect(0,Math.round(-w*u/2),Math.round(L*u),w*u);g.globalAlpha*=.5;g.fillStyle='#fff4cf';for(let d=0;d<L;d+=8)g.fillRect(d*u,-2*u,Math.min(6,L-d)*u,4*u);g.restore();}
  function cross(g,r,u,color){g.save();g.fillStyle=color;for(let d=-r;d<=r;d+=2){g.fillRect(d*u,d*u,3*u,3*u);g.fillRect(d*u,-d*u,3*u,3*u);}g.restore();}
  function sparks(g,r,u,t,color,n=12){g.save();g.fillStyle=color;for(let i=0;i<n;i++){const a=i/n*Math.PI*2+t*.5,d=r*(i%2?.9:.6);g.fillRect(Math.round(Math.cos(a)*d)*u,Math.round(Math.sin(a)*d)*u,3*u,3*u);}g.restore();}
  // Shared additive glow for hits, explosions, and beams/pillars; disabled when localStorage 'xsyz-glow' === '0'.
  let glowT=0,glowV=true;function glowOn(){const n=performance.now();if(n-glowT>1000){glowT=n;try{glowV=localStorage.getItem('xsyz-glow')!=='0';}catch{glowV=true;}}return glowV&&(window.__mobCount||0)<28;}
  const GLOW_CACHE=new Map();
  function glowSprite(color){let c=GLOW_CACHE.get(color);if(c)return c;c=document.createElement('canvas');c.width=64;c.height=64;const cg=c.getContext('2d'),gr=cg.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,color);gr.addColorStop(1,'rgba(0,0,0,0)');cg.fillStyle=gr;cg.fillRect(0,0,64,64);if(GLOW_CACHE.size>64)GLOW_CACHE.clear();GLOW_CACHE.set(color,c);return c;}
  function glow(g,x,y,r,color,alpha=.42,opts){
    if(!glowOn()||alpha<=.01||!(r>0)||!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(r))return;
    const a=Math.max(0,Math.min(.5,alpha)),ys=opts?.ys||1,rot=opts?.a||0,rad=r*1.5;
    g.save();
    g.shadowBlur=0;
    g.globalCompositeOperation='lighter';
    g.globalAlpha*=a;
    g.translate(Math.round(x),Math.round(y));
    if(ys!==1)g.scale(1,1/ys);
    if(rot)g.rotate(rot);
    if(opts?.beam){
      const L=opts.L||r*2,w=(opts.w||r)*1.5,hw=w/2;
      g.drawImage(glowSprite(color),-hw*.35,-hw,L+hw*.7,w);
    }else if(opts?.pillar){
      const h=(opts.h||r*4)*1.15,hw=rad;
      g.drawImage(glowSprite(color),-hw,-h,hw*2,h+rad*.35);
    }else{
      g.drawImage(glowSprite(color),-rad,-rad,rad*2,rad*2);
    }
    g.restore();
  }
  return {trail,ring,beam,cross,sparks,glow};
})();

// Character tint affects rendering only; calibration geometry remains unchanged.
if(window.FXTINT)FXTINT.wrap(window.PIXEL_FX_DRAW);
