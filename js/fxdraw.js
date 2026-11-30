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
  return {trail,ring,beam,cross,sparks};
})();

// Character tint affects rendering only; calibration geometry remains unchanged.
if(window.FXTINT)FXTINT.wrap(window.PIXEL_FX_DRAW);
