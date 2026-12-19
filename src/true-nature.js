// True Nature • a moving copperplate. All distances are in the original
// engraving's coordinates. The clock is the media position, never frame count.
(() => {
'use strict';
const W = 1819, H = 676, X = 909, Y = 252;
const {sin,cos,PI,abs,min,max,sqrt,floor} = Math;
const tau = PI*2;
const ink = '#463424', wood = '#74512e', gilt = '#c38736', cream = '#fff1cd', pearl = '#fffdf2';
const unit = n => min(1, max(0,n));
const frac = n => n-floor(n);
const mix = (a,b,u) => a+(b-a)*u;
function step(a,b,t) {
  const u=unit((t-a)/(b-a));
  return u*u*(3-2*u);
}
function span(t,a,b,c,d) { return step(a,b,t)*(1-step(c,d,t)); }
// Sampled from the master before shipping, never decoded or analysed at runtime.
// One byte per eighth of a second. High nibble = bass, low = instrument/vocal
// energy. 100 ms smoothing, locally levelled, so quiet sections still breathe.
const dynamics=atob(
  'ABBwYDAAABQkCQkJCSkrKqu5qIh4ampJSUhISDcIR5aGd3ZlU1MzQlJAICAQAAACBQcICQkJBggGBwc3hoaFhHZnV0lZODk5KQh3h3d2ZUQ1KC'+
  'k4R0dIR0dmVmVlZVVUUVAgEDAwMkFwYYR0MVQVZ2pbW0pYiNqZeGZEMVFXEQAAMTAwMDAxQnh5map5eHiJeViJyYdmVDFTVEckIzNiYlJTV1lG'+
  'aWp4eWloeWhpeKm5mIh3ZWNleGZTUmFkUmJhU1ZpeHaIZFRUYlFjt5JgQDEyRDYjIRJDQ0ZXemlFZ1dDRnpqamlKW7z7u3toRlREJgIBJFQ0M1'+
  'gaGgkKCkUpWUZDVmVkk9WWhXRiUkI1MjFDU2Z5aWhYeZqKilkzEiN4eIeYt4VjQTBURSYkI2aIiImKeXl4aHmIiGdUUkIyY7akY0JAQlRVRDMl'+
  'RicXFxgXCDg4OBlYKDmoyJmK6cm66LnJyYssGxlXRjUkIzMzWFlGOgkUJTgmhtjnt+jIudWoOxsbSzkXJEM0M3doV0gbCQhKSQqo6LjI2JjYqV'+
  'saOVpoSVVjR1VESVppKAcVJWZWB1dHFgcHJ0c3RycHODdHOEhIVnWImopaNVhYaEV199jIt7i4mloHBwgHCAcHdqXG9ci6mqe4ubi4tvb3ycjK'+
  'ytqZBgYHBwcGBwQHBQZ1M1gIVTgJCQn39+ra29rbyyoJCQkICAgHBgQJCgoJBwgJCAdC1Pf359e3+MhYBgYHBwcFBgcICQkJCgsLCAYISaj49/'+
  'b09/j5qggJCAkJCQkGCAkJCAg6CQk42ejo+Pbn2eno6MkZCAgKCQgIBwcICQkJGRoKBgYXOMj4+OXl5ujoWAYICAgJCAcICQgICQkJCQkICAl5'+
  '+Om5yanJudnJmbmKqanIuIm3mKmqqphouZmntcbXp4eYmYhpGAkJCWfWtml5idbImHpaeJqKmZam56l5eImJeikYCAlJ59ZneKfX5KiHGQcIRz'+
  'gpZvfYiYmZmZlJCQkICNjzmFqquve3mGoaCglKSHj5+aiIiImId2dHJxcGBgcHCAYHCAgJCAcICQgJ6PLlx3e39ukYBwgIBwcHB8jX9/e4mQkI'+
  'CAkJSLj219i3ePfYKQgICAgICAiYx9fnmXpqeXl5eYiZ6Ne2lZOVlTgFFzc3V1ZXZoaZiYl6iomKioeYmtnWkpGQpqdZBCgnSEhYaHV2dXpqa1'+
  'sqSTSJiXbG56inpZWWeCVXRlgmOXp4ZGWJiYhpamhpaWg0pffJybin57gmBgYpF0hnmnpYeHlpWCcDA1goJZX46bm4t7a1aAUWRzUYFlZEJWgU'+
  'WFmLqaKlqqm0+Pmpqai4t3kEFxY3OAcHBARYKTlKSwoKChoKGvn4yci1tMWoJCYlCAYXaFpKKSkZOTkJFiRIKFnH9bbnxabnqEY3N0hn17fml0'+
  'jYyFl52Ji46Njo2PjJyti56clLCgonRzcEKQkXNwkICSoJCQk4R4f399bouPjpewkoKDhGIkobGhk5SEU6CDIlKggU2Nipqee4mMjXiZjYqIi4'+
  'x4iIyKhpqcd4ecioeanHubnIubi5yLm5ybnJusnJxdfH2KoIBQoJCAWF98iotre3qBcGCAkn58UYiMfo5qmqmqa5qai3tfjImKipuqk5BQgICN'+
  'fUR3jX1/O2tWkGBgkJCSnn6Km5ubm5egoKCgnI53lI1tb4uZpqBwgJCAUU5/ant7e4uJo3Nzc3uPWWB8jJ+MmaiwoJBQgIGcj3x7W4urmaCQkI'+
  'CWnnqAa3yOjYqKmYqLi4t7jI9riouLi5qQkICAk46MgIqNnp6aqqKQgGBwcJd/fnxcbHx8ZHBgkJCfjoSZn46Pe5qTkJCQkJCSno2InI56mZ6N'+
  'iJueepmejXiLnoqpnY14m56Ojl6OmpqampuHkGCAgHCAgIBgiI+Om5qrjIycrZ5vj42ejp6ejJBQcHBwYHCAUHBwZICVkJCgkJCQj39+np+fn5'+
  '2gkJCQkJBwgKClr398e6CQoJCQgHuPfIuMjIybqoubm5uLnZ98ip6eipyvjJuvn5+fn203ZVAAACaFhXFwgGBgkIBwUCADSIhnRlRUVVlZNypt'+
  'ikcrinQHUKCgoKCQgFAgAAVWV2dWZVZbiqioV3WEk5KhkJCgkJCQkHAwUEBAUHBwYEBgYlmYl6eWlZSTk5OCMWVZWEcnFQZVRFVVVmVoiYmMj3'+
  '54dndujXiCcoWFgnSfbRSDhWZlVYUkNXSyoK2vl5CQmZ+LkKCQoGBQqq+ZcEAwEEBQVICgoKCkrqygqq6IkZ2sgYmdiJCcrIJlfFhQWnszY3xp'+
  'UGicm6uLi5yLm5urjItsm6ybrJysray9rK2tva69r52UdXh4VkGwYCAAAAAAAAAARLfIxNCwscHBlHOCwcGxsLOzwLBAAAAAAAAAAAADGnJVs3'+
  'hhoKCAgVCwsLCwsLDAsLCwoJCAgJBgIKCwoKCAcIBgQAAAQUAlSEhoWGhoeIdnhmWEc4OTlJOjs6SkhJOkrq+MnIycrJigkJCQqJ6KkGyNjo2K'+
  'mqqbm5qbm5yeepqbnIybkJCQkJCNjYKYfo2ei5yloJCAcHCSno56jIx8jGaQYICQip94ko6NjnuKiKCAkJCQkJqdeZqdjImbnXmanIuImp18nI'+
  'ycnJucm4ybrJyLfJqoqZmamoGQcICQm4yClZ18joubh6iLm5qrnH6OmaucnIx4kFBwgIqPaoCej49+jJugkJCAgJCMf4yrq6ysq6CgkJCUj25R'+
  'q6+fn1t7kaCQoKCQhZ+NiZuMjo53qYqKi36Ofo5qjZ98jJ6vf4+fj59/j3dSNTU1MmBQUDBAQEBAMEBAcpSFlLBgkKCQUDOjo5KEpaWScFBAMD'+
  'BAQDAwQDA0ODQ4hVlwoKCQlmajoKCgoLCgkJCQkICAkKCQYZDAsKBwUGBgUEAQJXVkRUdXRkVFRSQkEwIBEAAAAAAAAQEBA='
);
function accent(t,low) {
  const k=t*8, i=floor(k);
  const a=dynamics.charCodeAt(i)|0, b=dynamics.charCodeAt(i+1)|0;
  return mix(low?a>>4:a&15,low?b>>4:b&15,step(i,i+1,k))/15;
}

// Times in seconds at the first syllables on this particular recording.
// The last refrain starts with exposed voices, opens out at the drop
// (234.58 s), then recedes for the last two calls and guitar.
const refrains = [
  // opening, answer, sea, trees, two calls, repeat, answer, bend, release, end
  [56.24,59.79,63.56,66.23,70.11,77.21,84.53,88.07,91.88,94.39,97.9],
  [148.01,151.55,155.35,158.07,161.94,168.99,176.24,179.76,183.54,186.13,190.5],
  [218.89,222.45,226.32,228.94,232.88,240.05,247.38,250.94,254.73,257.05,261.48]
];
function score(t) {
  const at=(a,b,c,d)=>span(t,a,b,c,d);
  const section=t<105?0:t<192?1:2;
  const [open,echo,sea,trees,call,reply,reopen,answer,bend,free,end] = refrains[section];
  const first=at(open,echo+.5,sea,trees+1);
  const second=at(echo,sea+.5,call,call+2);
  const returnA=at(reopen,answer,bend,bend+3);
  const returnB=at(answer,bend,free,end+.3);
  const coda=at(261.56,265.15,273.69,276.55);
  const power=section===2?.47+.53*step(233.91,234.85,t):1;
  const chorus=at(open,echo,free,end+1)*power;
  const growth=at(sea,trees+3.8,free,end+1.6);
  const tilt=at(bend,free,free+.28,free+2.8);
  const storm=at(22.3,24.05,26.1,28.1);
  const flood=at(195.67,197.94,198.84,202.6);
  const rise=max(at(42.92,45.64,50.89,57.4),at(134.92,136.66,142,149),flood);
  const moon=at(105.12,107.18,118,125.6);
  const glass=at(109.3,110.56,115,119.3);
  const dusk=at(96.7,107.4,116.3,133);
  const ember=at(209.1,210.58,216.64,219.3);
  const shadow=at(116.05,118.5,119.32,122.8);
  const night=max(.19*at(0,1.1,2.7,11.6),dusk,.78*at(189.72,192.02,197.5,204),.53*at(206,210,215,219.3),.39*storm);
  const shine=max(at(50.89,53.8,56.24,60),at(140.44,147.7,148.01,151),
    at(198.84,201.62,202.55,205.55),at(216.64,218.89,219.38,222.45));
  const bass=accent(t,true), air=accent(t,false);
  const breath=at(13.11,14.65,16.86,19.9);
  const spray=at(19.9,21.46,23.47,25.15);
  const swell=unit(.1+rise*.86+.76*chorus+.42*breath+.47*spray+.38*storm+.45*coda);
  const sun=unit(.13+.38*at(0,9.5,16.86,23.3)+.38*at(27,30.78,32.5,36)
    +.35*at(37.5,42.9,43.2,45.5)+.85*shine+.7*chorus+.42*coda+.17*ember);
  return {t,section,open,echo,sea,trees,call,reply,reopen,answer,bend,free,end,
    first,second,returnA,returnB,coda,chorus,growth,tilt,storm,flood,rise,
    moon,glass,night,ember,shadow,shine,bass,air,breath,spray,swell,sun,
    star:at(16.86,18.05,19.3,20.2), roots:at(34.15,39.64,43.8,47.4),
    mirror:at(45.64,47.15,49.08,51.1), core:at(49.08,50.45,50.89,53.73),
    pine:at(112.59,115.98,119.32,124.08), moss:at(123.39,125.6,127.3,131),
    heal:at(126.98,128.88,130.04,132.98), near:at(136.66,138.45,140.44,144.7),
    crystal:at(138.43,140.44,147.94,149.9), seed:at(201.62,203.8,205.55,208.4),
    drift:at(205.55,207.3,214.5,218.89), hum:at(212.46,214,216.64,219.85),
    wind:unit(.14+.65*storm+.36*swell+.42*tilt+.46*shadow+.27*spray)
  };
}

function line(c,color,width,alpha) {
  c.strokeStyle=color; c.lineWidth=width; c.globalAlpha=unit(alpha); c.stroke();
}
function fill(c,color,alpha) { c.fillStyle=color; c.globalAlpha=unit(alpha); c.fill(); }
function ring(c,x,y,r,color,width,alpha,start=0,end=tau) {
  c.beginPath(); c.arc(x,y,r,start,end); line(c,color,width,alpha);
}
function disc(c,x,y,r,color,alpha) {
  c.beginPath(); c.arc(x,y,r,0,tau); fill(c,color,alpha);
}
function spark(c,x,y,r,color,alpha) {
  c.beginPath();
  c.moveTo(x-r*1.35,y); c.lineTo(x-r*.18,y-r*.16); c.lineTo(x,y-r);
  c.lineTo(x+r*.18,y-r*.16); c.lineTo(x+r*1.35,y); c.lineTo(x+r*.18,y+r*.16);
  c.lineTo(x,y+r); c.lineTo(x-r*.18,y+r*.16); c.closePath(); fill(c,color,alpha);
}

// Bake the falloff once. Soft light never requires a blur or a pixel readback.
const washes=new Map();
function wash(c,x,y,w,h,color,alpha) {
  if (alpha<.002) return;
  let swatch=washes.get(color);
  if (!swatch) {
    swatch=document.createElement('canvas');
    swatch.width=swatch.height=192;
    const g=swatch.getContext('2d'), light=g.createRadialGradient(96,96,0,96,96,96);
    for (const [distance,value] of [[0,'ff'],[.24,'c0'],[.55,'54'],[.83,'10'],[1,'00']]) {
      light.addColorStop(distance,color+value);
    }
    g.fillStyle=light; g.fillRect(0,0,192,192);
    washes.set(color,swatch);
  }
  c.globalAlpha=unit(alpha);
  c.drawImage(swatch,x-w,y-h,w*2,h*2);
}
function atmosphere(c,s,q) {
  const {t,storm,night,sun,shine,bass,chorus,ember,shadow}=s;
  const tint=c.createLinearGradient(0,0,0,662);
  tint.addColorStop(0,'#152840'); tint.addColorStop(.43,'#31475c');
  tint.addColorStop(.75,'#243c51'); tint.addColorStop(1,'#28303800');
  c.fillStyle=tint; c.globalAlpha=.68*night+.08*storm+.09*shadow;
  if (night+storm+shadow>.001) c.fillRect(0,0,W,H);
  wash(c,370+580*step(0,56,t),55,820,355,'#f4b35b',.29*sun);
  wash(c,1530,25,770,420,'#ca753c',.21*sun+.24*ember);
  wash(c,X,Y,600,337,'#ffdd91',.23*sun+.11*shine);
  wash(c,X,150,388,268,'#fff5ce',.13*sun+.3*shine);
  // Rays fan out from the iris through the copperplate sky. Accent the gold
  // linework with the music, keeping the broad washes slow and continuous.
  const strength=.25*sun+.25*shine+.29*chorus;
  c.save(); c.translate(X,Y);
  if (strength>.01) {
    for (let j=0; j<3; j++) {
      c.beginPath();
      for (let i=0; i<20+q*18; i++) {
        const k=i*3+j, a=PI+PI*frac(k*.618034)+.032*sin(t*.4+k);
        const r=184+22*sin(k*145), l=r+122+345*frac(k*.434)+64*bass;
        const d=.004+.026*frac(k*.783);
        c.moveTo(r*cos(a),r*sin(a));
        c.lineTo(l*cos(a+d),l*sin(a+d));
        c.lineTo((r+65)*cos(a+d*.6),(r+65)*sin(a+d*.6));
      }
      fill(c,j===2?gilt:pearl,strength*(j===2?.11:.23));
    }
  }
  c.restore();
  if(night>.02 && t>96) {
    for(let i=1;i<36+55*q;i++) {
      const x=324+1449*frac(i*.618)+6*sin(i+t*.1), y=6+227*frac(.3847*i);
      if (abs(x-X)<196 || (x<490&&y>103)) continue;
      const a=night*(.58+.34*sin(t*1.38+i*47));
      if (i%7) disc(c,x,y,.7+frac(i*.851),pearl,a);
      else spark(c,x,y,4+3*a,cream,a);
    }
  }
  c.globalAlpha=1;
}
// Scored facets of the three ridges, valley mist and the waterfall. Light
// crosses the fixed cut lines while separate rivulets accelerate over the lip.
const drawRidge = (() => {
  const {sin, cos, floor, PI} = Math;
  const frac = n => n - floor(n);
  let cuts;
  function engrave() {
    const ridge = new Path2D('M0 77L35 95 49 86 68 70 83 78 97 64 108 72 117 59 122 63 144 50 153 37 163 43 184 28 209 11 224 22 239 41 252 39 269 65 282 62 294 72 311 69 329 93 337 104 345 121 350 117 373 158 390 159 400 148 416 164 439 147 460 136 480 154 491 149 511 182 528 195 554 184 566 204 590 213 616 232 638 238 657 252 524 252 484 253 505 277 531 296 553 306 576 308 610 314 633 308 655 314 693 351 740 380 581 381 601 400 612 396 637 408 658 411 499 423 328 428 0 408Z');
    const snow = new Path2D(), seams = new Path2D();
    // Descending strata along the snow line, gullies and sunward crags.
    const faces = [
      [209,12,27,57,44], [199,75,16,33,31], [251,41,13,15,28], [152,38,12,-40,38],
      [270,115,32,46,86], [312,130,19,45,81], [352,151,18,36,62],
      [461,137,18,23,42], [491,151,13,21,35], [101,178,27,45,53],
      [171,208,20,25,48], [261,240,25,62,100], [417,249,24,44,40],
      [412,290,22,35,70], [481,260,18,42,45], [552,368,17,36,27]
    ];
    for (const [x,y,n,dx,dy] of faces) {
      for(let i=0;i<n;i++) {
        const side=i/n-.45, length=.26+.65*frac(i*.732+x*.21);
        const ex=x+side*n*.96, ey=y+Math.abs(side*n)*1.39;
        const mark = i%4 ? snow : seams;
        mark.moveTo(ex,ey);
        for (let j=1;j<=7;j++) {
          const d=j*length/7;
          mark.lineTo(ex+dx*d*(.53+.51*d)+side*n*d*.62+1.6*sin(2*j+i*.32),ey+dy*d);
        }
      }
    }
    return {ridge, snow, seams};
  }
  return function drawRidge(ctx,t,quality,rise,sun,night,shadow) {
    ctx.save();
    const opacity=ctx.globalAlpha;
    function stroke(color,w,a) {
      ctx.strokeStyle=color;
      ctx.lineWidth=w;
      ctx.globalAlpha=opacity*a;
      ctx.stroke();
    }
    const tint = (r,g,b) => 'rgb('+Math.round(r-night*(r-239))+','+Math.round(g+night*(250-g))+','+Math.round(b+night*(255-b))+')';
    const silk = tint(255,247,221);
    if (typeof Path2D !== 'undefined') {
      if (!cuts) cuts=engrave();
      const slide=260+320*sin(t*.299)+135*sin(t*.514);
      const light=ctx.createLinearGradient(slide-185,0,slide+185,154);
      light.addColorStop(0,'#ffd88800');
      light.addColorStop(.45,tint(255,239,186));
      light.addColorStop(1,'#ffde9200');
      ctx.globalAlpha=opacity*(.19+.22*sun+.09*night);
      ctx.fillStyle=light;
      ctx.fill(cuts.ridge);
      ctx.strokeStyle=light;
      ctx.lineWidth=1.45;
      ctx.globalAlpha=opacity*.79;
      ctx.stroke(cuts.snow);
      ctx.lineWidth=.85;
      ctx.strokeStyle='#49372d';
      ctx.globalAlpha=opacity*(.26+.13*shadow);
      ctx.stroke(cuts.seams);
      const p=frac(.12*t+.32);
      const veil=ctx.createLinearGradient(0,-78,-75,262);
      veil.addColorStop(Math.max(0,p-.39),'#29344400');
      veil.addColorStop(p,'#273140');
      veil.addColorStop(Math.min(1,p+.45),'#29344400');
      ctx.fillStyle=veil;
      ctx.globalAlpha=opacity*(.085+.11*night+.19*shadow)*sin(p*PI);
      ctx.fill(cuts.ridge);
    }
    // Long runs of wispy cloud slide along the three mountain saddles.
    for(let k=0;k<3;k++) {
      const p=frac(t*(.055+k*.007)+.41*k);
      const x=[18,409,-50][k]+135*p, y=[154,196,273][k]+23*p+6*sin(t*.63+k);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate([.293,.223,.22][k]);
      const mist=ctx.createLinearGradient(-126,0,230,0);
      mist.addColorStop(0,'#fffbef00'); mist.addColorStop(.5,silk); mist.addColorStop(1,'#fffbef00');
      ctx.beginPath();
      for(let j=0;j<11+quality*9;j++) {
        const z=j*3, a=sin(z)*57, b=sin(j*37.3)*11+2*cos(z+t*.52);
        ctx.moveTo(-114+a,b);
        ctx.bezierCurveTo(-66+a,b+5,20+a,b-6,67+a,b);
        ctx.quadraticCurveTo(141+a,b+6,185+a,b);
      }
      stroke(mist,5, (.13+.07*rise)*sin(p*PI));
      stroke(mist,.8,.29*sin(p*PI));
      ctx.restore();
    }
    // Follow the lip at (373,290), then fall under gravity to the pool.
    ctx.lineCap='round';
    for(let k=0;k<4;k++) {
      ctx.beginPath();
      for(let i=0;i<10+9*quality;i++) {
        const j=i+k*23, u=frac(j*.618), v=frac(j*.337+t*(.84+.25*frac(j*.317)));
        const len=.073+.098*frac(j*.153);
        for(let z=0;z<=4;z++) {
          const d=v*(1-len)+z*len*.25;
          const x=362+25*u+(1-(1-d)**7)*(15+1.9*u)+d*d*(1+15*u)+.88*d*sin(17*d-j-t*7);
          const y=285+6*u+117*d*d+10*d;
          if(!z) ctx.moveTo(x,y); else ctx.lineTo(x,y);
        }
      }
      stroke(k?silk:'#624933',k===3 ? 2.35 : 1.15, k ? .49+.22*rise : .27);
    }
    // Mist at impact and concentric wakes receding into the engraved water.
    const pool=423-5*rise;
    for(let k=0;k<3;k++) {
      ctx.beginPath();
      for(let i=0;i<19+quality*21;i++) {
        const j=i+k*41, a=frac(t*(.74+frac(j*.41))+j*.61);
        const x=398+(frac(j*.617)-.45)*(33+91*a), y=pool-4*a*(1-a)*(8+23*frac(j*.79))*(1+.5*rise);
        ctx.moveTo(x,y);
        ctx.lineTo(x+.047*(x-398),y+(a-.5)*4);
      }
      stroke(silk,1.6+1.5*k,.58-.16*k);
    }
    for(let j=0;j<5;j++) {
      const p=frac(j*.2+t*.32), w=16+p*(64+rise*22);
      ctx.beginPath();
      ctx.ellipse(402+20*p,pool+5*p,w,1+p*9,0,.12,2.91);
      stroke(silk,2.35,.85*(1-p));
      stroke('#84664c',.67,.54*(1-p));
    }
    ctx.restore();
  };
})();
// Coordinates in the last 619 px of the engraved coast. The advected strokes,
// falling whitewater and spray share a clock, so rewinding rebuilds the crest.
const drawBreaker = (() => {
  const tau = Math.PI * 2, cream = '#fff4d7', ink = '#523c26', glint = '#fffbed';
  function fract(v) { return v - Math.floor(v); }
  function bez(a, b, c, d, u) {
    const v = 1 - u;
    return v*v*(v*a + 3*u*b) + u*u*(3*v*c + u*d);
  }
  // Trace the thin edge of the hanging lip, then accelerate down its tip.
  function lipX(u) { return bez(648, 493, 273, 258, u); }
  function lipY(u) { return bez(265, 187, 296, 416, u); }

  return function drawBreaker(ctx, t, quality, surge, wind) {
    const opacity = ctx.globalAlpha;
    if (!opacity) return;
    ctx.save();
    ctx.translate(1200, 0);
    ctx.beginPath(); ctx.rect(0, 0, 619, 650); ctx.clip();
    ctx.lineJoin = ctx.lineCap = 'round';
    const clock = t * .278 + .038 * Math.sin(t*.97);
    const strength = .56 + .44 * surge;
    const flow = t * .247 + .028*Math.sin(t*1.59);
    const lift = (u) => {
      const p = .5 + .5*Math.cos(tau*(u-clock));
      return p*p*(18 + 23*surge);
    };
    function stroke(color, width, alpha) {
      ctx.globalAlpha = opacity*alpha;
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }

    // Long, tapering ribbons climbing up the face and folding over the barrel.
    for (let i=0; i<30+quality*34; i++) {
      const a=fract(i*.61803), lane=.04+.94*a;
      const progress=fract(flow + i*.389 - lane*.14);
      const size=.105 + .15*fract(i*.7531);
      const pressure=Math.min(1, progress*6, (1-progress)*8);
      const width = i%5 ? 1.15+1.2*surge : 3.4+1.8*surge;
      const bright = i%3 !== 1;
      ctx.beginPath();
      for (let j=0; j<=9; j++) {
        const z=(progress*(1-size)+size*j/9)*1.55;
        const p=lane+.012*Math.sin(13*z-2*t+2*i)+.004*Math.sin(55*z+i-t*4);
        const x= z<=1 ? bez(54+128*p,234+186*p,351+227*p,351+218*p,z)
          : bez(351+218*p,351+209*p,287+171*p,268+136*p,(z-1)/.55);
        const y= z<=1 ? bez(474+85*p,462+79*p,444-51*p,383-58*p,z)
          : bez(383-58*p,331-64*p,361-96*p,406-74*p,(z-1)/.55);
        if (j) ctx.lineTo(x,y); else ctx.moveTo(x,y);
      }
      stroke(bright?cream:ink,width,pressure*(bright ? .39 : .27)*strength);
      if (!(i%5)) stroke(bright?glint:ink,1,pressure*.42);
    }

    // Short foam streaks at the foot draw back into the next swell.
    for (let i=0;i<13+quality*12;i++) {
      const lane=i%2, u=fract(i*.7549-t*.21+.053*Math.sin(t*1.5-i*.04));
      const amp=Math.min(1,u*8,(1-u)*6);
      const wiggle=7*Math.sin(i*2.123+t*2);
      ctx.beginPath();
      for (let j=0;j<=12;j++) {
        const v=u+j*.009, r=wiggle+Math.sin(i+j*1.63-t*2)*2;
        const x=lane ? 113+501*v : 219+404*v;
        const y=(lane ? 531-48*v-107*v*v : 591-35*v-84*v*v)+r;
        if (j) ctx.lineTo(x,y); else ctx.moveTo(x,y);
      }
      stroke(cream, 4.5, .52*strength*amp);
      stroke(glint, 1.3, .8*strength*amp);
    }

    // A moving lace edge, with the wash curling away from the engraved crest.
    const steps=72+Math.round(quality*60);
    for (let row=0;row<3;row++) {
      ctx.beginPath();
      for (let i=0;i<=steps;i++) {
        const u=i/steps, w=u*57 - 33*clock + row*2;
        const r = 2.7*Math.sin(w) + 2.3*Math.cos(2.7*w) + 1.1*Math.sin(w*7);
        const push=lift(u)*(1-.74*u**6)*(row===2 ? -.18 : .5+.47*row);
        const h=(row-1)*12+r-push;
        const x=lipX(u)+u*u*h + Math.sin(w*1.74)*2;
        const y=lipY(u)+(1-u*u)*h - 4*Math.cos(11*u-5*clock) + 14*u**7*lift(u)/41;
        if (!i) ctx.moveTo(x,y);
        else ctx.lineTo(x,y);
      }
      stroke(cream, row===2?6:18, row===2 ? .33 : .49);
      stroke(row===1?glint:cream, row===1?3:2, .68);
    }

    // Small travelling foam fingers turn with the tangent of the curl.
    for (let i=0; i<14+12*quality; i++) {
      const u=fract(clock+i*.618034), p=fract(i*.41421+.42);
      const fade=Math.min(1,u*12,(1-u)*9);
      const x=lipX(u)+7*Math.sin(3*i), y=lipY(u)+10*Math.cos(i*5)+6;
      const h=(7+10*p+lift(u)*.41)*fade;
      const dx=(1-u*u)*h, dy=u*u*h;
      ctx.beginPath();
      ctx.moveTo(x+dx,y-dy);
      ctx.bezierCurveTo(x-dy,y-1.2*dx,x-h*.9,y+dx*.38,x-h*.64,y+dx*.86+dy*.45);
      ctx.quadraticCurveTo(x-h*.41,y+dx*.5+dy*.47,x-h*.29,y+dx*.68+dy*.42);
      stroke(cream, 4, .48*fade);
      stroke(glint, 1.25, .69*fade);
    }

    // Spindrift leaves the lip on ballistic arcs. Position depends only on
    // media time, including the height of the wave when the droplet launched.
    for (let group=0; group<4; group++) {
      ctx.beginPath();
      for (let i=0; i<23+28*quality; i++) {
        const s=i+group*53, u=fract(s*.618033+.77);
        const speed=.77+.33*fract(s*.75488);
        const age=fract(t*speed+s*.419);
        const q=age*(1-age), tail=.105*q;
        const peak=lift(u+.278*age/speed);
        const range=(18+48*fract(s*.8392))*(.58+wind*.52)+peak;
        const arc=(9+peak*1.55+23*wind)*(.22+.78*fract(s*.137));
        const x=lipX(u)-age*range-u*u*peak*.42;
        const y=lipY(u)-4*q*arc+35*age*age-peak*.3;
        ctx.moveTo(x,y);
        ctx.lineTo(x+range*tail, y+(4*arc*(1-2*age)-70*age)*tail);
      }
      stroke(group===0?ink:glint,1.1+.48*group,(group===0 ? .32 : .79-.07*group)*strength);
    }

    // On impact the foam pushes left along the water and disperses.
    const fall=fract(clock+.068);
    const impact=Math.min(1,fall*14)*(1-fall)*(1-fall);
    if (impact>.008) {
      for (let i=0;i<4;i++) {
        ctx.beginPath();
        for (let j=0;j<20;j++) {
          const a=fract(j*.618+i*.373);
          const x=269-(22+129*a)*fall+(fract(j*.351+i*.719)-.5)*38;
          const y=420+(11*i-8)*fall-4*fall*(1-fall)*(24+65*fract(j*.831+i*.397))*strength+7*Math.sin(j*3+i*5);
          ctx.moveTo(x,y);
          ctx.lineTo(x+1+a*2,y+(1-2*fall)*2);
        }
        stroke(i===0?ink:glint,1.4+.76*i,impact*strength*(i===0 ? .42 : .93));
      }
    }
    ctx.restore();
  };
})();
// Flight in the coordinates of the coastal engraving. Every pose and the
// history of each trailing stroke can be reconstructed from one media time.
function drawGulls(ctx, t, quality) {
  const passage = t >= 25.95 && t < 36.5 ? 0 : t >= 95 && t < 106 ? 95 :
    t >= 180 && t < 188 ? 180 : t >= 250 && t < 261 ? 250 : -1;
  if (passage < 0) return;
  const { sin, cos, min, max } = Math;
  function ease(v) {
    v = max(0, min(1, v));
    return v*v*(3-2*v);
  }
  // Evenly timed key poses: distance from the viewer sets projected span.
  // The flight first dives over the stacks, rounds the dial and skims the falls.
  const poses = [
    [1455,62,32,.22], [1364,128,55,.32], [1310,213,98,.12],
    [1228,224,142,-.52], [1114,112,177,-.60], [934,36,158,-.09],
    [725,101,185,.48], [476,271,212,.35], [135,310,246,-.20], [-252,189,270,-.34]
  ];
  function curve(s,k) {
    const i = max(0,min(poses.length-2,Math.floor(s))), u = s-i;
    const b=poses[i][k], c=poses[i+1][k];
    const m = i ? (c-poses[i-1][k])*.5 : c-b;
    const n = i+2 < poses.length ? (poses[i+2][k]-b)*.5 : c-b;
    return b + u*(m+u*(3*(c-b)-2*m-n+u*(m+n-2*(c-b))));
  }
  function position(s,j) {
    if (passage) {
      const p=s/(passage===180 ? 7 : 9.5);
      const bend=passage===180 ? -1 : 1;
      return [passage===95 ? 1460-1080*p : 359+1080*p, 303+147*sin(Math.PI*p)+j*6+15*sin(p*7+j)*bend];
    }
    return [curve(s,0)+j*24, curve(s,1)+(j ? (j%2 ? -1 : 1)*sin(s*1.05+j)*28 : 0)];
  }
  const ink='#4a3b2d', pale='#fffae9', buff='#e2d3bb';
  function arc(s,j,alpha) {
    // Two narrow tapered glints following the exact curved trajectory.
    const segments=quality < .5 ? 12 : 22;
    for (let layer=0;layer<2;layer++) {
      ctx.beginPath();
      const len=min(s, j ? .95 : 1.28);
      for (let i=0;i<=segments;i++) {
        const p=i/segments, [x,y]=position(s-p*len,j);
        const offset=sin(Math.PI*p);
        ctx.lineTo(x, y+offset*(layer ? -3 : 0));
      }
      for (let i=segments-1;i>0;i--) {
        const p=i/segments, [x,y]=position(s-p*len,j);
        ctx.lineTo(x,y+sin(Math.PI*p)*(layer ? -4 : 2.3));
      }
      ctx.globalAlpha=alpha*(layer ? .54 : .91);
      ctx.fillStyle=layer ? '#b4a791' : '#fffef6';
      ctx.fill();
    }
    ctx.globalAlpha=alpha;
  }
  function gull(span,phase,power,bank) {
    const detail=span>78 && (quality>.3 || span>116);
    ctx.scale(span/172,span/172);
    ctx.lineWidth=min(3.1,1.1+65/span);
    ctx.strokeStyle=ink;
    ctx.lineJoin='round';
    function paint(fill) {
      ctx.closePath();
      ctx.fillStyle=fill;
      ctx.fill();
      ctx.stroke();
    }
    function wing(d) {
      // Shoulder, wrist, and lagging primaries in foreshortened perspective.
      const a=.28+power*.59*sin(phase)+d*bank;
      const b=-.015+power*.65*sin(phase-.63)+d*bank;
      const u=d*.85*cos(a), v=-sin(a)-d*.41*cos(a);
      const w=d*.85*cos(b), z=-sin(b)-d*.41*cos(b);
      function P(r,c) {
        const inner=min(49,r), outer=r-inner;
        return [u*inner+w*outer+c*.58,v*inner+z*outer+c*.37];
      }
      const tip=P(104,22), joint=P(48,-20);
      ctx.beginPath();
      ctx.moveTo(-10,0);
      ctx.quadraticCurveTo(...P(26,-14),...joint);
      ctx.bezierCurveTo(...P(64,-21),...P(94,6),...tip);
      for(let n=0;n<6;n++) {
        ctx.quadraticCurveTo(...P(99-n*5,19-n*.85),...P(98-n*5,25-n*1.4));
      }
      ctx.quadraticCurveTo(...P(55,8),...P(48,7));
      ctx.quadraticCurveTo(...P(22,14),11,0);
      paint(d<0 ? buff : pale);
      ctx.fillStyle='#645544';
      ctx.beginPath();
      ctx.moveTo(...tip);
      ctx.quadraticCurveTo(...P(88,1),...P(74,-3));
      for (let i=0;i<5;i++) {
        ctx.lineTo(...P(101-5.6*i,21-1.25*i));
        ctx.lineTo(...P(73-2.2*i,1+1.7*i));
      }
      ctx.lineTo(...P(76,17));
      ctx.fill();
      if (!detail) return;
      ctx.save();
      ctx.lineWidth=.67;
      ctx.strokeStyle='#85735d';
      ctx.beginPath();
      for(let r=8;r<70;r+=4.2) {
        const ext=r>47 ? (r-47)*.39 : 0;
        ctx.moveTo(...P(r, -3-5*sin(r*.04)));
        ctx.quadraticCurveTo(...P(r+1,3),...P(r+2+ext,9+ext*.67));
      }
      ctx.moveTo(...P(4,-8));
      ctx.quadraticCurveTo(...P(41,-5),...P(49,-15));
      ctx.quadraticCurveTo(...P(60,-16),...P(80,3));
      ctx.stroke();
      ctx.restore();
    }
    wing(1);
    // Fanned tail, breast, brow and hooked bill.
    ctx.beginPath();
    ctx.moveTo(12,1);
    ctx.lineTo(37,-3);
    ctx.quadraticCurveTo(43,3,45,11);
    ctx.lineTo(16,7);
    paint(buff);
    ctx.beginPath();
    ctx.moveTo(-29,-1);
    ctx.bezierCurveTo(-26,-10,-17,-8,-14,-5);
    ctx.quadraticCurveTo(5,-7,29,5);
    ctx.bezierCurveTo(16,8,-6,14,-17,6);
    ctx.lineTo(-27,4);
    paint(pale);
    ctx.beginPath();
    ctx.moveTo(-28,-2);
    ctx.quadraticCurveTo(-38,-2,-40,3);
    ctx.lineTo(-27,2);
    paint('#c9a067');
    ctx.fillStyle=ink;
    ctx.beginPath();
    ctx.arc(-24,-2,1.58,0,Math.PI*2);
    ctx.fill();
    if(detail) {
      ctx.save();
      ctx.lineWidth=.8;
      ctx.strokeStyle='#937e65';
      ctx.beginPath();
      ctx.moveTo(-24,3);
      ctx.quadraticCurveTo(-14,7,-9,5);
      for (let i=0;i<10;i++) {
        ctx.moveTo(-10+3*i,4);
        ctx.lineTo(-6+3*i,8);
      }
      for(let i=0;i<4;i++) {
        ctx.moveTo(22,4);
        ctx.lineTo(37+i*1.7,-1+3*i);
      }
      ctx.stroke();
      ctx.restore();
    }
    wing(-1);
  }
  ctx.save();
  const base=ctx.globalAlpha;
  const count=passage ? 4 : 3;
  for(let j=count-1;j>=0;j--) {
    const s = passage ? t-passage-.4*j : t-25.95-[0,.78,1.42][j];
    const duration=passage ? (passage===180 ? 6.8 : 9.8) : 9;
    if (s<=0 || s>=duration) continue;
    const opacity=base*ease(s/.85)*ease((duration-s)/.85)*(j ? .82 : .98);
    const [x,y]=position(s,j);
    ctx.save();
    ctx.globalAlpha=opacity;
    if (!passage && j!==2 && s<8.75) arc(s,j,opacity*ease((8.75-s)/1.8)*(j ? .72 : 1));
    ctx.globalAlpha=opacity;
    ctx.translate(x,y);
    const span=passage ? 46-j*7 : curve(s,2)*[1,.52,.36][j];
    const phase=(s*(passage ? 11.3 : 9.8)+j*3.4)+.45*sin(s*4+j);
    const power=.14+.84*ease(.46+.65*sin(2.1*s+j*1.3+2));
    ctx.rotate(passage ? -.17*cos(.4*s) : -.45*curve(s,3));
    if (passage===180 || passage===250) ctx.scale(-1,1);
    gull(span,phase,power,-.04+.24*sin(s*1.15+j));
    ctx.restore();
  }
  ctx.restore();
}
// The limbs share junctions. Each tip reaches a junction before its children
// can unfurl, even when the recording is scrubbed backwards through the tree.
const drawTidePine = (() => {
  const nodes = [], boughs = [];
  const sat = x => Math.min(1, Math.max(0, x));
  const root = {x:0, y:0, at:0, r:12, X:0, Y:0};
  function limb(parent, points) {
    const out = [parent];
    for (let i=0;i<points.length;i+=3) {
      const x=points[i], y=points[i+1], r=points[i+2], p=out[out.length-1];
      const dx=x-p.x, dy=y-p.y, d=Math.hypot(dx,dy);
      const tip={x,y,r,p, at:p.at+d*.002, length:d, nx:dy/d, ny:dx/d, R:Math.min(r*1.34,p.r)};
      out.push(tip);
      nodes.push(tip);
    }
    // Match the incoming and outgoing tangents at each bend. The two
    // normals also set the edges of the tapered wood and its fine grain.
    for (let j=1; j<out.length; j++) {
      const b=out[j], a=out[j-1], c=out[j+1] || b;
      b.lx=j>1 ? a.rx : b.nx;
      b.ly=j>1 ? a.ry : b.ny;
      const d=Math.hypot(b.nx+c.nx,b.ny+c.ny) || 1;
      b.rx=(b.nx+c.nx)/d; b.ry=(b.ny+c.ny)/d;
    }
    return out;
  }
  function spray(parent,x,y,size,angle) {
    const n=boughs.length;
    const a=(x-parent.x)*.52+parent.x+Math.sin(n*5)*3;
    const b=(y-parent.y)*.24+parent.y;
    const tips=limb(parent,[a,b,size*1.1,x,y,.46]);
    boughs.push({p:tips[2],size,angle,n});
  }
  // Heights run upwards from the waterline.
  const trunk=limb(root,[
    3,13,9, -3,29,8, -8,37,8, -4,55,7.5, 12,71,7, 18,88,6.4, 17,99,6,
    5,110,5.7, -8,115,5.7, -17,130,5.3, -18,140,5.2, -11,153,4.8,
    14,169,4.2, 18,189,3.7, 43,212,3.1, 41,229,2.7, 29,245,2.2,
    34,262,1.7, 48,276,1.2
  ]);
  for (const side of [-1,1]) {
    limb(root,[side*12,6,5,side*23,3,3,side*39,5,1.4,side*54,2,.2]);
    limb(trunk[1],[side*12,4,3.5,side*19,-1,2,side*32,-2,.3]);
    limb(root,[side*7,-5,4,side*16,-6,1.8,side*22,-10,.2]);
  }
  const low=limb(trunk[6],[36,103,4,52,101,3.3,68,92,2.9,90,89,2,105,95,1.4]);
  const spur=limb(low[1],[48,120,2,61,125,1.4]);
  spray(spur[2],52,137,.85,-.15);
  spray(spur[2],79,138,1,.1);
  spray(low[3],84,113,.93,.04);
  spray(low[5],113,112,.95,.14);
  spray(low[5],128,98,.76,.18);
  spray(low[4],110,86,.91,.16);
  limb(low[1],[54,109,1.3,64,106,.61,72,108,.22]);
  const west=limb(trunk[10],[-39,145,3.6,-58,148,3,-75,140,2.7,-86,126,2.4,-111,123,1.4]);
  const k=limb(west[3],[-91,152,1.85,-109,155,1.5]);
  spray(k[2],-128,156,.75,-.23);
  spray(k[2],-109,168,.98,-.17);
  spray(k[1],-83,166,.92,-.07);
  spray(west[2],-58,179,1.08,-.04);
  spray(west[1],-33,172,.92,.14);
  spray(west[4],-99,139,1,-.05);
  spray(west[5],-129,128,.95,-.24);
  spray(west[5],-113,111,.84,-.08);
  limb(west[1],[-53,138,1.6,-68,138,.92,-76,130,.4]);
  limb(trunk[8],[12,124,1.74,23,126,.81,29,133,.33]);
  const east=limb(trunk[13],[38,181,2.7,55,179,2.2,70,171,2,89,170,1.8,101,176,1.2]);
  spray(east[1],51,199,.84,-.16);
  spray(east[2],79,193,1.02,.07);
  spray(east[4],106,193,.92,.15);
  spray(east[5],121,178,.77,.11);
  spray(east[4],88,168,.81,.16);
  const arch=limb(trunk[15],[22,214,2.5,5,209,2,-12,210,1.85,-36,222,1.6,-55,221,1.2]);
  spray(arch[5],-75,226,.8,-.28);
  spray(arch[4],-50,240,.97,-.12);
  spray(arch[4],-28,237,.93,.02);
  spray(arch[3],-21,215,1,-.1);
  spray(arch[2],9,225,.87,.09);
  limb(arch[4],[-55,213,1.2,-73,215,.67,-83,211,.33]);
  limb(east[2],[71,186,1.47,82,181,.8,98,181,.41]);
  const top=limb(trunk[16],[62,237,2,81,233,1.25]);
  spray(top[1],66,250,.87,.12);
  spray(top[2],95,240,.97,.18);
  spray(top[2],83,225,.79,.14);
  spray(trunk[17],5,262,.96,-.21);
  spray(trunk[18],22,277,.87,-.12);
  spray(trunk[19],45,288,1.17,.03);
  spray(trunk[19],69,275,.94,.18);
  // Small reusable woodcuts. Each tuft has a scalloped dark underside, then
  // several overlapping fans of needles catching the light on the upper edge.
  let leaves;
  function cutNeedles() {
    leaves=document.createElement('canvas');
    leaves.width=768; leaves.height=96;
    const c=leaves.getContext('2d');
    c.scale(2,2);
    let seed=43;
    function rand() { seed=(seed*16807)%2147483647; return seed/2147483647; }
    for (let i=0;i<6;i++) {
      c.save(); c.translate(32+64*i,26);
      for (let k=0;k<2;k++) {
        c.fillStyle=k?'#77634a':'#423725';
        c.beginPath();
        for (let j=0;j<=24;j++) {
          const x=j*2-24;
          const y=x*x*.014-7+rand()*5-k*2;
          c.lineTo(x,y);
        }
        for (let j=24;j>=0;j--) c.lineTo(j*2-24,4+rand()*5-k*7);
        c.fill();
      }
      for (let row=0;row<4;row++) {
        const count=10-row*2;
        for (let layer=0;layer<2;layer++) {
          c.beginPath();
          for (let j=0;j<count;j++) {
            const x=(j-(count-1)/2)*5+rand()*3-1.5;
            const y=7+rand()*4-4*row+Math.abs(x)*.09;
            const len=4+rand()*4;
            for (let n=-4;n<=4;n++) {
              const a=n*.36+rand()*.3+x*.022;
              const d=len*(.6+rand()*.52);
              c.moveTo(x,y);
              c.lineTo(x+Math.sin(a)*d,y-Math.cos(a)*d);
            }
          }
          c.strokeStyle=layer ? ['#a08966','#b49a72','#d0b585','#f3d99f'][row] : '#392f23';
          c.lineWidth=layer?.57:1.45;
          c.stroke();
        }
      }
      c.restore();
    }
  }
  return function drawTidePine(ctx,t,quality,growth,wind) {
    if (growth<=0) return;
    if (!leaves) cutNeedles();
    ctx.save();
    ctx.lineCap='round';
    const bark=new Path2D(), ridges=new Path2D(), grain=new Path2D(), light=new Path2D(), twigs=new Path2D();
    for (const b of nodes) {
      const p=b.p;
      if (growth<=p.at) continue;
      const u=sat((growth-p.at)/(b.at-p.at));
      const h=b.y/300;
      const sway=h*h*(wind*48+4*Math.sin(1.45*t-3*h))+h*1.4*Math.sin(2*t+b.x*.035);
      const x=b.X=p.X+u*(b.x+sway-p.X), y=b.Y=p.Y+u*(-b.y+wind*wind*h*h*9-p.Y);
      const a=sat((growth-p.at)*8), r=a*b.R, s=sat((growth-b.at)*8)*b.r;
      const nx=b.nx, ny=b.ny;
      if (b.r<1.2) {
        twigs.moveTo(p.X,p.Y); twigs.lineTo(x,y);
        continue;
      }
      const l=b.length*u*.36, x0=p.X+b.ly*l, y0=p.Y-b.lx*l;
      const x1=x-b.ry*l, y1=y+b.rx*l;
      bark.moveTo(p.X-r*b.lx,p.Y-r*b.ly);
      bark.bezierCurveTo(x0-r*b.lx,y0-r*b.ly,x1-s*b.rx,y1-s*b.ry,x-s*b.rx,y-s*b.ry);
      bark.quadraticCurveTo(x+s*ny,y-s*nx,x+s*b.rx,y+s*b.ry);
      bark.bezierCurveTo(x1+s*b.rx,y1+s*b.ry,x0+r*b.lx,y0+r*b.ly,p.X+r*b.lx,p.Y+r*b.ly);
      bark.quadraticCurveTo(p.X-r*ny,p.Y+r*nx,p.X-r*b.lx,p.Y-r*b.ly);
      const count=1+Math.floor(b.r*(.26+.48*quality));
      for (let j=0;j<count;j++) {
        const d=.76-j*1.62/count, z=d+.41*Math.sin(5*j+b.x), w=d+.35*Math.cos(b.y+4*j);
        const path=j===0 ? light : grain;
        path.moveTo(p.X+b.lx*d*r,p.Y+b.ly*d*r);
        path.bezierCurveTo(x0+nx*z*r,y0+ny*z*r,x1+nx*w*s,y1+ny*w*s,x+b.rx*d*s,y+b.ry*d*s);
      }
      if (b.r>2) {
        for (let i=0;i<5;i++) {
          const v=.1+i*.2, k=r+(s-r)*v, side=i%2 ? 1 : -1;
          const xx=p.X+(x-p.X)*v, yy=p.Y+(y-p.Y)*v;
          const length=k*(.2+.3*Math.sin(i+b.y));
          ridges.moveTo(xx+nx*k*side,yy+ny*k*side);
          ridges.lineTo(xx+nx*length+ny*2,yy+ny*length-nx*2);
        }
      }
    }
    ctx.fillStyle='#493924';
    ctx.fill(bark);
    ctx.strokeStyle='#463422'; ctx.lineWidth=1.46; ctx.stroke(twigs);
    ctx.strokeStyle='#aa9070'; ctx.lineWidth=.89; ctx.stroke(grain);
    ctx.strokeStyle='#f9dfab'; ctx.lineWidth=1.11; ctx.stroke(light);
    ctx.strokeStyle='#423223'; ctx.lineWidth=.87; ctx.stroke(ridges);
    for (const {p,size,angle,n} of boughs) {
      const u=sat((growth-p.at)/.15);
      if (!u) continue;
      const scale=size*u*u*(3-2*u);
      ctx.save();
      ctx.translate(p.X,p.Y);
      ctx.rotate(angle+wind*.13+(.045+.03*wind)*Math.sin(t*2+n*.86));
      ctx.drawImage(leaves,n%6*128,0,128,96,-32*scale,-30*scale,64*scale,48*scale);
      ctx.restore();
    }
    ctx.restore();
  };
})();
// Choppy crests travel toward the observer, foreshortened at the far shore.
// The higher the tide, the farther it climbs over the base of the instrument.
function water(c,s,q) {
  const {t,air,night,moon,glass,swell,breath,rise,shine,sun,mirror,flood,chorus,coda}=s;
  const high=391-62*rise-19*breath-21*flood;
  const amplitude=3+12*swell;
  const path=max(shine,mirror*.58,chorus*.67,coda*.52,moon*.8,s.star*.74);
  const approach=span(t,50.7,51.35,51.36,53.72);
  const beacon=moon;
  const moonX=1395-180*step(104,122,t);
  function ridge(x,z) {
    const u=.012*x+12*z-t*1.15;
    return high+204*z*z+amplitude*(.35+.85*z)*
      (sin(u)*.52+.45*sin(x*.024-z*9+t*.93)+.17*sin(.064*x+13*z-t*2.3)+.096*cos(x*.153-2*t));
  }
  c.save();
  // A soft wash follows the tide. Cut away the page margins under the score.
  c.beginPath(); c.moveTo(325,500); c.lineTo(387,423); c.lineTo(615,408);
  for(let i=0;i<=69;i++) {
    const x=621+i*12;
    const coast=step(621,740,x)*(1-step(1090,1270,x));
    c.lineTo(x,mix(395+5*sin(.022*x+t),ridge(x,0),coast));
  }
  c.lineTo(1460,510); c.lineTo(1300,598); c.lineTo(1130,537);
  c.lineTo(1090,495); c.lineTo(694,495); c.lineTo(620,537); c.lineTo(474,606);
  c.closePath(); c.clip();
  const sea=c.createLinearGradient(0,high,0,563);
  sea.addColorStop(0,'rgb('+[149-47*night,116+12*night,76+66*night].join(',')+')');
  sea.addColorStop(.52,'#70604f8c'); sea.addColorStop(1,'#c8b18d00');
  c.fillStyle=sea; c.globalAlpha=.14+.3*rise+.14*breath; c.fillRect(305,high-23,1172,291);
  if(rise>.015 || breath>.015) {
    for(let i=0;i<4;i++) {
      c.beginPath();
      for(let x=617;x<=1275;x+=7) {
        const coast=step(621,740,x)*(1-step(1090,1270,x));
        c.lineTo(x,mix(395+5*sin(.022*x+t),ridge(x,0),coast)+i*3+1.8*sin(.2*x+3*t+i));
      }
      line(c,i===2?wood:pearl,i===1?3:1.28,(i===2?.36:.87)*max(rise,breath));
    }
  }
  // Group short strokes by ink density to keep the number of paint calls fixed.
  for(let j=0;j<5;j++) {
    c.beginPath();
    for(let i=0;i<48+54*q;i++) {
      const k=i+157*j;
      const z=frac(k*.75488+t*.094);
      const x=308+1150*frac(k*.61803)+17*sin(t*1.5+k);
      const length=(11+58*frac(k*.337))*(.5+z)*min(1,z*15,(1-z)*12);
      for(let h=0;h<=6;h++) {
        const u=x+length*h/6, y=ridge(u,z);
        if(h) c.lineTo(u,y); else c.moveTo(u,y);
      }
    }
    line(c,[ink,wood,cream,pearl,pearl][j],[.9,1.3,2.3,1.1,2.7][j],
      [.28,.26,.46,.71,.42][j]*(.76+.42*swell));
  }
  if (path>.01) {
    const reach=1-.73*approach;
    wash(c,X,high+41,127+47*path,107,'#ffdc85',path*.65*(1-beacon));
    // A glass river runs across the plane of the ocean toward the moon.
    for(let layer=0;layer<3;layer++) {
      c.beginPath();
      for(let i=0;i<51+38*q;i++) {
        const k=i+layer*113, z=frac(k*.754877+t*.16);
        const x=mix(X,moonX-218*z+61*sin(7*z),beacon);
        const y=high-2+z*(132+rise*37)*reach;
        const a=frac(k*.618)*2-1;
        const d=(13+71*z)*a+7*sin(3*t+k);
        const w=(2+frac(k*.319)*21)*min(1,z*13,(1-z)*6)*(.79+.36*air);
        c.moveTo(x+d-w,y); c.quadraticCurveTo(x+d,y+1.8*sin(k+t*2),x+d+w,y);
      }
      line(c,layer||moon>.15?pearl:gilt,1.1+1.24*layer,path*(layer===2?.95:.67));
    }
  }
  c.restore();
  if(moon>.001) {
    const ly=197-116*sin(PI*step(103.4,126,t));
    wash(c,moonX,ly,149,147,'#e7f5ff',.79*moon);
    disc(c,moonX,ly,34,pearl,.89*moon);
    // Engraved lunar maria, and a second optical ring caught in the river.
    c.save(); c.translate(moonX,ly);
    c.beginPath(); c.arc(0,0,33,0,tau); c.clip();
    c.beginPath();
    for(let i=0;i<78;i++) {
      const x=64*(frac(i*.618)-.5), y=65*(frac(i*.347)-.5);
      if(sin(x*.18)+cos(y*.18)+.019*x>.37) {
        c.moveTo(x,y); c.lineTo(x+6+4*sin(i),y-2);
      }
    }
    line(c,'#526576',1.05,.26*moon);
    c.restore();
    for(let i=0;i<4;i++) {
      ring(c,moonX,ly,34+i*(2+4*glass),i%2?pearl:ink,i?1:1.4,(i?.72*glass:.55*moon));
    }
    if(glass>.005) {
      const a=t*1.63, r=34+3*(2+4*glass);
      spark(c,moonX+r*cos(a),ly+r*sin(a),9,pearl,glass);
      for(let i=0;i<5;i++) {
        const u=frac(i*.2+t*.34);
        c.beginPath(); c.ellipse(moonX+9,410,34+65*u,6+15*u,0,.34,5.8);
        line(c,pearl,1.8,glass*(1-u));
      }
    }
  }
  c.globalAlpha=1;
}

// Salt on the rail, followed by slanting rain and supple cane on the headland.
function foreshore(c,s,q) {
  const {t,spray,storm,wind}=s;
  if(t<18.98||t>30) return;
  const rail=span(t,19.15,20.89,23.9,26.7);
  const reeds=span(t,21.8,24.35,26.8,29.6);
  c.save(); c.translate(0,48*(1-rail));
  if(rail>.001) {
    for(const x of [52,286]) {
      const y=469+.28*x;
      c.fillStyle=ink; c.globalAlpha=rail*.82;
      c.fillRect(x,y-38,20,162);
      for(let i=1;i<=6;i++) {
        c.beginPath(); c.moveTo(x+2.7*i,y-35);
        c.bezierCurveTo(x+6*i,y-13,x+3*i-4,y+39,x+2*i,y+133);
        line(c,cream,1,.56*rail);
      }
      c.beginPath(); c.ellipse(x+10,y-38,10,3,0,0,tau); fill(c,cream,rail); line(c,ink,1.7,rail);
    }
    c.beginPath(); c.moveTo(-5,462); c.lineTo(465,596); c.lineTo(465,607);
    c.lineTo(-5,480); c.closePath(); fill(c,'#937453',rail); line(c,ink,2,rail);
    for(let i=0;i<13;i++) {
      c.beginPath();
      for(let x=0;x<463;x+=8) {
        const y=464+i*(1.13-x*.0007)+x*.286+sin(x*.037+i*.8)*1.5+.65*cos(x*.113+i);
        c.lineTo(x,y);
      }
      line(c,i<4||i%3===0?cream:ink,i<4?1.8:1,rail*(i<4?.84:.59));
    }
    for(let i=0;i<53;i++) {
      const x=frac(i*.618)*390, j=sin(i*9-t*2.7);
      const y=462+x*.286-3*frac(i*.77);
      disc(c,x,y,.7+frac(i*.54)*2,pearl,rail);
      if(j>.54 && !(i%3)) spark(c,x,y,2+14*(j-.54),pearl,spray);
    }
  }
  c.restore();
  if(reeds>.001) {
    for(let i=0;i<17;i++) {
      const x=frac(i*.4811+sin(i*49)*.1)*259, y=553+.26*x;
      const h=(106+122*frac(i*.721))*reeds;
      const d=-(26+18*sin(t*2.95+i*.39)+27*wind);
      c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+11,y-h*.65,x+d,y-h);
      line(c,ink,2.15,.8*reeds);
      for(let side of [-1,1]) {
        const a=side*.09+.76+.068*cos(i*7), u=x+d*a*a+22*(1-a)*a, v=y-h*a*(1.3-.3*a);
        const dx=side*(27+8*sin(i*12))-24;
        c.beginPath(); c.moveTo(u,v); c.quadraticCurveTo(u+dx*.39,v-49,u+dx*1.4,v-52);
        c.quadraticCurveTo(u+dx*.57+6,v-46,u,v);
        fill(c,wood,.83*reeds); line(c,ink,1.2,reeds);
      }
    }
  }
  if(storm>.001) {
    for(let j=0;j<3;j++) {
      c.beginPath();
      for(let i=0;i<65+95*q;i++) {
        const k=i+199*j, u=frac(481.29*sin(k*29.3)+t*(.97+.28*j+.09*sin(k*41)));
        const x=2070*frac(k*.7649)-u*225, y=u*633;
        c.moveTo(x,y); c.lineTo(x-5-j*2,y+14+j*5);
      }
      line(c,j?pearl:'#433e3b',.85+j*.29,storm*(j?.46:.25));
    }
    for(let i=1;i<32;i++) {
      const u=frac(t*1.58+i*.768);
      c.beginPath(); c.ellipse(418+979*frac(i*.618),404+64*frac(i*.32),
        2+18*u,1+3*u,0,0,tau); line(c,pearl,1.7,storm*(1-u));
    }
  }
  c.globalAlpha=1;
}
// The compass is an instrument, with the two existing empty wells as its
// registers. Pulses travel outwards on "fold", then answer across the tide.
const folds = [57.65,61.19,85.98,89.51,149.51,153.04,177.70,181.22,220.29,223.86,248.78,252.32,262.95,266.55];
function dial(c,s,q) {
  const {t,night,mirror,moon,core,shine,air,bass,star,near,crystal,heal,
    chorus,first,second,returnA,returnB,coda,sun,hum,seed,section,call,reply,reopen}=s;
  const callA=span(t,call,call+2.1,reply-.88,reply+.7);
  const callB=span(t,reply,reply+2.4,reopen-.57,reopen+1);
  const light=max(shine,core,mirror,.34*moon,.8*chorus,coda,star,.7*crystal,seed,hum);
  const spin=.22*t+.09*sin(t*1.34), rad=182;
  c.save(); c.translate(X,Y);
  for(let i=0;i<2;i++) {
    const start=(i?PI:0)+spin*.46;
    const r=rad+12*i;
    ring(c,0,0,r,gilt,2,.21+.38*sun,start,start+PI*.63);
    ring(c,0,0,r+1.6,pearl,1,.4+.34*sun,start,start+PI*.63);
    const x=r*cos(start),y=r*sin(start);
    disc(c,x,y,4.1,ink,.67);
    disc(c,x,y,2.68,cream,.91);
    spark(c,x,y,5+9*light+3*air,pearl,.73);
  }
  // A crown of fine engraved rays follows the full duration of the master.
  if(t>0) {
    ring(c,0,0,222,wood,1,.38,-PI/2,-PI/2+tau*t/276.64);
    c.beginPath();
    for(let i=0;i<144;i++) {
      const a=tau*(i/144+t/276.64)-PI/2;
      const r=i%6?220:217, len=i%6?4:11;
      c.moveTo(r*cos(a),r*sin(a));c.lineTo((r+len)*cos(a),(r+len)*sin(a));
    }
    line(c,ink,1,.23+chorus*.28);
    const a=tau*t/276.64-PI/2;
    spark(c,222*cos(a),222*sin(a),8+6*air,ink,.8);
    spark(c,222*cos(a),222*sin(a),5+4*air,pearl,1);
  }
  for(const beat of folds) {
    if (t<beat||t>beat+4) continue;
    const u=unit((t-beat)/4), r=43+232*(1-(1-u)*(1-u));
    ring(c,0,0,r,gilt,1.6,(1-u)*.63);
    ring(c,0,0,r+2.4,pearl,2.8,(1-u)*.94);
  }
  // Fine seed husks open outward in two alternating whorls. The second
  // refrain adds a second lattice. The ending closes to a single rosette.
  const aOpen=max(first,returnA,coda,seed*.65,.54*callA,.22*callB);
  const bOpen=max(second,returnB,.57*callB,.24*callA,step(265.15,268.9,t)*coda);
  if(aOpen+bOpen>.001) {
    for(let layer=0;layer<2;layer++) {
      const petals=section===0?7:section===1?9:11;
      const g=layer?bOpen:aOpen;
      if(g<=.001) continue;
      for(let side=0;side<2;side++) {
        for(let j=0;j<petals;j++) {
          const k=(j+.5+.24*layer)/petals-.5;
          const u=step(0,1,unit(1.24*g-.44*abs(k)));
          if(u<=0) continue;
          c.save(); c.rotate(side*PI+k*(1.68+.5*u)+.04*cos(t*.88));
          const h=layer?106+(46+6*air+6*cos(t*1.9+j*.7))*u:84+(61+6*air+6*cos(t*1.9+j*.7))*u;
          const w=(layer?17:22)*u*8/petals;
          const foot=layer?101:75;
          c.beginPath(); c.moveTo(0,-foot);
          c.bezierCurveTo(-w*.27,-104,-w*1.57,-h*.76,0,-h);
          c.bezierCurveTo(w*.68,-h*.83,w*1.38,-106,0,-foot);
          fill(c,layer?cream:'#e4a43f',.31*u);
          line(c,layer?wood:ink,1.12,.72*u);
          c.beginPath(); c.moveTo(0,-75); c.lineTo(0,-h+3);
          for(let l=1;l<4+3*q;l++) {
            const v=l/8, y=mix(-foot,-h,v);
            c.moveTo(0,y); c.lineTo(.58*w*sin(v*PI),y-7);
          }
          line(c,wood,.88,.71*u);
          disc(c,0,-h,1.98,pearl,u);
          c.restore();
        }
      }
    }
  }
  // Fragments separate on "broken" and meet as transparent facets on "clear".
  if(crystal+heal>0) {
    const fix=t<134.92 ? step(130.04,131.91,t) : step(140.44,142.14,t);
    const alpha=max(crystal,heal*.65);
    for(let j=0;j<14;j++) {
      c.save(); c.rotate(j*tau/14+.21*sin(t*.5));
      const a=abs(sin(j*7)), r=30+(1-fix)*(10+a*73);
      c.translate(0,-r); c.rotate((1-fix)*sin(j*3)*.73);
      const h=43+23*a;
      c.beginPath(); c.moveTo(-9,0); c.lineTo(0,-h); c.lineTo(9,0); c.lineTo(0,5); c.closePath();
      fill(c,j%2?pearl:'#bed2d3',alpha*(.33+.14*sin(j+t*3)));
      line(c,ink,.9,alpha*.76);
      c.beginPath(); c.moveTo(0,4); c.lineTo(0,-h); line(c,pearl,1.6,alpha);
      spark(c,0,-h,3+8*fix*unit(sin(t*3+j)),pearl,alpha);
      c.restore();
    }
  }
  // Sun and moon emerge in the wells only while the music is playing.
  for(let d of [-1,1]) {
    const x=109*d;
    const glow=d===1?max(callB,s.ember,s.star):max(moon,callA,s.drift);
    if(glow+chorus+light>0) {
      wash(c,x,0,36,36,d===-1?'#d9edf9':'#ffbd57',.38*light+.42*glow);
      const a=max(.79*glow,.63*chorus,.59*light);
      if(d===1) {
        disc(c,x,0,8+3*glow,gilt,a); ring(c,x,0,9+3*glow,ink,1.25,a);
        c.beginPath();
        for(let i=0;i<16;i++) {
          const r=14+glow*1.42, h=i%2?17:22, b=i*tau/16+spin*.73;
          c.moveTo(x+r*cos(b),r*sin(b)); c.lineTo(x+h*cos(b),h*sin(b));
        }
        line(c,wood,1.38,a);
      } else {
        c.beginPath(); c.arc(x,0,15,-.4*PI,1.24*PI);
        c.bezierCurveTo(x-10,3,x+2,10,x+10,4);
        c.quadraticCurveTo(x+14,-5,x+4.64,-14.26);
        fill(c,'#52616b',a); line(c,ink,1.15,a);
        spark(c,x+6,-5,4+3*glow,pearl,a);
      }
    }
  }
  if(near>.001) {
    for(let k=0;k<4;k++) {
      const r=232+110*(1-near)+19*k;
      ring(c,0,0,r,pearl,2,near*.72,-PI+.13,-.13);
    }
  }
  if(hum>.001 || callA+callB>.001) {
    for(let j=0;j<4;j++) {
      const u=frac(.57*t+.25*j);
      c.beginPath(); c.ellipse((callB-callA)*110,0,26+615*u,11+104*u,0,0,tau);
      line(c,j%2?pearl:gilt,1.6,max(hum,callA,callB)*sin(PI*u)*.75);
    }
  }
  // The mirrored eye becomes a point of light and descends onto the sea.
  if(mirror>.001) {
    c.save(); c.translate(0,114+3*sin(t*2)); c.scale(1.1,.7);
    c.beginPath(); c.moveTo(-43,0); c.quadraticCurveTo(0,-36,43,0);
    c.quadraticCurveTo(0,36,-43,0);
    fill(c,cream,mirror*.68); line(c,wood,1.6,mirror*.92);
    ring(c,0,0,15,wood,2,mirror); disc(c,0,0,8,ink,mirror); disc(c,2,-3,3,pearl,mirror); c.restore();
  }
  const r=20+7*light+air*4;
  ring(c,0,0,r,gilt,1.9,.43+.42*light);
  wash(c,0,0,42+bass*13,40+air*13,'#f9b43f',.38*light+.11*air);
  spark(c,-3,-3,5+7*light+4*bass,pearl,.85*light+.21);
  if(core>0) {
    const y=step(49.55,52.1,t)*151;
    wash(c,0,y,72,71,'#ffb336',core*.88);
    spark(c,0,y,25*core,pearl,core);
    disc(c,0,y,8,pearl,core);
  }
  c.restore();
  c.globalAlpha=1;
}
// Gleaming rootlets, fern spores and winged seeds. A complete branch can be
// reached directly from any time without consuming an evolving random stream.
function undergrowth(c,s,q) {
  const {t,moss,roots,heal,seed,shadow}=s;
  if(roots+moss+heal+seed+shadow<.001) return;
  if(roots>.001) {
    const alpha=1-step(43.8,47.4,t);
    const growth=step(34.15,39.64,t);
    for(let k=0;k<9;k++) {
      const side=k%3===0?-1:1, a=k*.739;
      const u=unit(growth*1.3-.27*frac(k*.618));
      if(!u) continue;
      const x0=k%2?84:172, y0=k%2?467:491;
      let x=x0,y=y0;
      for(let j=1;j<=23;j++) {
        const v=min(j/23,u);
        const nx=x0+side*(v*(153+77*cos(a))+9*sin(v*18+a)*v);
        const ny=y0+v*(83+53*sin(a))+10*sin(v*13+k)*v;
        c.beginPath(); c.moveTo(x,y); c.lineTo(nx,ny);
        line(c,ink,(1-v)*6+.8,alpha*.88); line(c,cream,(1-v)*3+.73,alpha*.91);
        if(j%3===0) {
          const d=side*(9+23*abs(sin(k+j)))*step(v,v+.14,u);
          c.beginPath(); c.moveTo(nx,ny); c.quadraticCurveTo(nx+d,ny-6,nx+d*.8,ny+(j%2?1:-1)*d);
          line(c,cream,1.9,alpha);
        }
        x=nx; y=ny;
        if (v>=u) break;
      }
      spark(c,x,y,6+4*sin(t*3+a),cream,alpha);
    }
  }
  if(moss+heal+seed>.001) {
    const a=max(moss,.65*heal,seed);
    const cx=seed?X:153,cy=seed?370:493;
    wash(c,cx,cy,252,136,seed?'#ffbb46':'#9aa55d',.39*a);
    for(let i=1;i<50+65*q;i++) {
      const u=frac(i*.356+t*(.21+.06*frac(i*.8)));
      const x=cx+213*(frac(i*.618)-.5)+u*56*cos(t+i);
      const y=cy+36*sin(i*14)-u*(87+67*frac(i*.32));
      const p=a*sin(PI*u);
      disc(c,x,y,1.6+1.9*frac(i*.437),i%3?cream:wood,p);
      if(i%11===1) spark(c,x,y,5+5*s.air,pearl,p);
    }
  }
  if(shadow>.001) {
    const p=step(116,122.9,t);
    for(let j=0;j<3;j++) wash(c,-120+p*960-j*192,342+55*j,240,155,'#192a38',shadow*.32);
  }
  c.globalAlpha=1;
}

let distant;
function forest(c,s,q) {
  const {t,section,trees,sea,call,reply,reopen,free,tilt,end,pine,growth,wind}=s;
  const last=span(t,269.03,273.69,274.2,276.64);
  const amount=max(growth,last,pine);
  if(!amount) return;
  function tree(x,y,size,facing,g,lean,opacity) {
    if(g<.004 || opacity<.005) return;
    c.save();
    c.translate(x,y); c.scale(facing*size,size); c.globalAlpha=opacity;
    drawTidePine(c,t,q,g,lean);
    c.restore();
  }
  if(pine>0) {
    tree(234,508,.87,1,step(112.59,116,t),.49*s.shadow+.1*sin(t*1.4),pine*.94);
    return;
  }
  // Swell into a pair of pines. At "free" the foliage becomes airborne;
  // maintain height during release, so the trees don't just grow in reverse.
  const release=last?step(274,276.6,t):step(free+.5,end+1.1,t);
  const wave=last?step(269.03,273.69,t):step(sea,trees+3.3,t);
  const crown=step(.46,.99,wave);
  const sideLight=span(t,call,call+2,reply-1,reply+1)-span(t,reply,reply+2,reopen-1,reopen+1);
  const lean=(.08+.14*wind)*sin(1.56*t)+.68*tilt+.14*sideLight-.21*sin(PI*release);
  for(const side of [-1,1]) {
    const left=side<0;
    const baseX=left?568:1239;
    const baseY=left?448:437;
    const g=left?wave:step(.094,1,wave);
    const opacity=step(0,.18,g)*(1-release);
    const h=(.84+section*.085)*(left?.96:1.04)*(last?.69:1);
    wash(c,baseX,baseY-112,137,210,'#ffe69b',(.23+.22*sideLight*side)*amount);
    if(section && !last) {
      // Cache the distant silhouettes once their boughs have opened.
      const far=step(.22,1,g);
      if(far===1) {
        if(!distant) {
          distant=document.createElement('canvas');
          distant.width=188; distant.height=178;
          const brush=distant.getContext('2d');
          brush.translate(93,166); brush.scale(.51,.51);
          drawTidePine(brush,0,.55,1,0);
        }
        c.save(); c.translate(baseX+side*128,baseY-21); c.scale(h*side,h);
        c.transform(1,0,-lean*side*.067,1,0,0);
        c.globalAlpha=opacity*.44; c.drawImage(distant,-93,-166);
        c.restore();
      } else tree(baseX+side*128,baseY-21,h*.51,side,far,0,opacity*.44);
    }
    tree(baseX,baseY,h,-side,g,lean*-side,.95*opacity);
    // Tapered streams lift from the water around each trunk.
    for(let k=0;k<9;k++) {
      const d=(k%2?-1:1), v=frac(t*.38+k*.618);
      const w=d*(56+25*cos(k*6.1+t));
      c.beginPath(); c.moveTo(baseX+w*1.6,baseY+5+k*1.3);
      c.bezierCurveTo(baseX-w*.6,baseY+15,baseX+w*.24,baseY-v*g*112,
        baseX+lean*v*19+8*sin(k),baseY-v*g*146);
      line(c,k%3?pearl:wood,k%3?2:1,sin(PI*v)*opacity*.74);
    }
    if(crown>.01) {
      for(let i=0;i<24+29*q;i++) {
        const v=frac(t*.23+i*.618), u=v*(1-release)+release;
        const x=baseX+h*((frac(i*.784)-.5)*124+side*u*119+157*lean*u+u*19*sin(i+t));
        const y=baseY-h*(67+129*frac(.637*i)+145*u);
        const a=sin(u*PI)*crown;
        const dx=cos(i+3*t)*4;
        c.beginPath(); c.moveTo(x-dx,y-3); c.quadraticCurveTo(x+5,y-1,x+dx,y+3);
        c.quadraticCurveTo(x-4,y+1,x-dx,y-3);
        fill(c,i%3?cream:wood,a*.9);
      }
    }
  }
  c.globalAlpha=1;
}

function bridge(c,s,q) {
  const {t,drift,ember,hum,air}=s;
  if(drift+ember<=0) return;
  // A fork of weathered driftwood riding a low swell, lit from the east.
  c.save(); c.translate(455+238*step(205.55,219,t),455+8*sin(t*2.26));
  c.rotate(.105*sin(t*1.97));
  c.beginPath(); c.moveTo(-106,-7); c.lineTo(-67,-14); c.lineTo(-22,-10);
  c.quadraticCurveTo(10,-17,38,-48); c.lineTo(32,-30); c.lineTo(61,-39);
  c.lineTo(22,-15); c.quadraticCurveTo(42,-11,92,-16);
  c.lineTo(74,-5); c.lineTo(82,-2); c.lineTo(-28,6); c.lineTo(-78,4); c.closePath();
  fill(c,'#85603f',drift*.93); line(c,ink,2,drift);
  c.save(); c.clip();
  for(let i=0;i<13;i++) {
    c.beginPath(); c.moveTo(-112,3-i*1.5);
    c.bezierCurveTo(-22,11-i*2,-4,-16+i,95,-6-i);
    line(c,i%2?cream:ink,1,drift*.88);
    c.beginPath(); c.moveTo(-27,-7-i); c.lineTo(45+i,-26-i*2); line(c,cream,.72,drift*.61);
  }
  c.restore();
  for(let i=0;i<7;i++) {
    const u=frac(t*.45+.143*i);
    c.beginPath(); c.ellipse(0,5,97+33*u,5+12*u,0,0,PI); line(c,pearl,1.9,drift*(1-u));
  }
  c.restore();
  // Tongues of ink and ochre converge over a broken reflection.
  if(ember>.001) {
    c.save(); c.translate(1230-75*hum,416);
    wash(c,0,-36,203,201,'#ff9132',.78*ember);
    wash(c,0,18,138,64,'#ffc765',.61*ember);
    for(let k=0;k<5;k++) {
      const u=1-k*.144;
      const w=37*u*ember, h=ember*(107+17*sin(4*t+k)+16*air)*u, d=w*sin(t*3.7+k);
      c.beginPath(); c.moveTo(-w*.18,4); c.bezierCurveTo(-w*1.67,-7,-w*.51,-h*.55,-w*1.11,-h*.72);
      c.quadraticCurveTo(-.41*w,-h*.55,-w*.48,-h*.36);
      c.bezierCurveTo(.22*w,-h*.71,-w*.68,-h*.73,d,-h);
      c.bezierCurveTo(d-w*.15,-h*.71,w*.6,-h*.6,w*.51,-h*.33);
      c.lineTo(w*.88,-h*.54); c.quadraticCurveTo(w*1.29,-h*.03,-w*.18,4);
      fill(c,['#b45224','#d17c2f','#ffae34','#ffe58c',pearl][k],.89*ember);
      line(c,k?cream:wood,1.2,ember*.79);
    }
    for(let i=0;i<39+16*q;i++) {
      const v=frac(t*.64+i*.61803);
      const x=57*sin(i*8)*(1+v)+11*sin(t+i*2);
      disc(c,x,-12-v*157,1+1.57*frac(i*.47),i%3?cream:gilt,ember*sin(v*PI));
      c.beginPath(); c.moveTo(x*.65,v*56); c.lineTo(x*.65+17,v*56+1);
      line(c,i%2?cream:'#e99031',1.9,ember*(1-v));
    }
    c.restore();
  }
  c.globalAlpha=1;
}
// The tide rises into the outline of the first boughs. An inner filament
// advances ahead of the spray on "tall", then separates into the crown.
function tidemark(c,s,q) {
  const {t,bend,free,section}=s;
  const coda=t>=269;
  const origin=coda?269.03:s.sea;
  const summit=coda?270.38:[64.88,156.66,227.57][section];
  const crown=coda?273.69:[68.14,159.95,231.03][section];
  const release=[96.35,188.18,259.31][section];
  const rise=span(t,origin,summit+.5,crown-1.9,crown+.5);
  const returnFlow=span(t,bend,free,free+.22,release+1.6);
  if(rise+returnFlow<.001) return;
  for(const side of [-1,1]) {
    const gain=max(rise,.51*returnFlow);
    const reach=rise*(coda?133:219)+returnFlow*117;
    c.save(); c.translate(side===1?1239:568,side===1?437:448);
    for(let j=0;j<4;j++) {
      c.beginPath();
      for(let k=j;k<17+12*q;k+=4) {
        const speed=frac(.59*t+.61803*k);
        const launch=frac(k*.737);
        const width=side*(launch-.5)*2;
        const lo=max(0,speed*1.5-.51), hi=min(1,speed*1.5);
        for(let l=0;l<12;l++) {
          const u=mix(lo,hi,l/11);
          const a=u*7.2+2.8*launch-t*1.7;
          const x=side*151*(1-u)**6+(27*width+15*sin(a))*gain+
            width*115*u**3*gain+65*returnFlow*u;
          const y=-reach*(1-(1-u)**1.22)*(.82+.33*launch)+u**4*80*abs(width)*gain+6*width;
          if(l) c.lineTo(x,y); else c.moveTo(x,y);
        }
      }
      line(c,[wood,pearl,cream,pearl][j],[1.2,5,3,1.4][j],gain*[.67,.49,.73,1][j]);
    }
    c.beginPath();
    for(let j=0;j<73;j++) {
      const u=frac(t*.81+j*.618), d=sin(j*132);
      const x=94*d*gain*u+14*sin(5*u+t+j)+65*returnFlow*u;
      const y=-(2.87*u-1.93*u*u)*reach*(.67+.46*frac(j*.293));
      c.moveTo(x,y);c.lineTo(x+1.4*d,y+2.4);
    }
    line(c,pearl,2.45,gain*.91);
    c.restore();
  }
}
function paint(c,t,q) {
  const s=score(t);
  c.clearRect(0,0,W,H);
  c.lineCap=c.lineJoin='round';
  atmosphere(c,s,q);
  drawRidge(c,t,q,s.rise,s.sun,s.night,s.shadow);
  dial(c,s,q);
  water(c,s,q);
  drawBreaker(c,t,q,s.swell,s.wind);
  foreshore(c,s,q);
  undergrowth(c,s,q);
  tidemark(c,s,q);
  forest(c,s,q);
  bridge(c,s,q);
  drawGulls(c,t,q);
  // The original paper shows through behind the player. Limit the fade
  // operation to that small rectangle, avoiding another full-size CSS mask.
  c.save();
  c.globalCompositeOperation='destination-out';
  c.translate(X,551);
  c.scale(1,.38);
  const fade=c.createRadialGradient(0,0,213,0,0,347);
  fade.addColorStop(0,'#000'); fade.addColorStop(1,'#0000');
  c.fillStyle=fade; c.fillRect(-347,-347,694,694);
  c.restore();
}

// The native player owns all playback, recovery, buffering and seeking.
// There is only one frame in flight and no simulation state to catch up.
function attach(audio,frame) {
  const still=window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=document.createElement('canvas');
  const c=canvas.getContext('2d');
  if(!c || typeof Path2D==='undefined') return;
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  frame.appendChild(canvas);
  let visible=true, resizing=true, pending=0, lastTime=-1, lastDraw=-1;
  let buffering=audio.readyState<3, idle=false;
  let quality=1, cost=0, frameCost=0, samples=0;
  let cadence=0, limit=1440;
  function cancel() {
    if(pending) cancelAnimationFrame(pending);
    pending=0;
  }
  function invalidate() {
    if(document.hidden || !visible || still.matches || idle) {cancel(); return;}
    if(!pending) pending=requestAnimationFrame(render);
  }
  function resize() {
    const width=frame.getBoundingClientRect().width;
    if(width<=0) return false;
    const w=Math.round(min(limit,width*min(devicePixelRatio||1,2)));
    const h=Math.round(w*H/W);
    if(w!==canvas.width || h!==canvas.height) {
      canvas.width=w; canvas.height=h;
      c.setTransform(w/W,0,0,h/H,0,0);
    }
    resizing=false;
    return true;
  }
  function render(now) {
    pending=0;
    if(idle || document.hidden || !visible || still.matches) return;
    const playing=!audio.paused && !audio.seeking && !buffering;
    const t=audio.currentTime;
    if(audio.ended || !Number.isFinite(t)) {reset();return;}
    if(resizing && !resize()) return;
    // Schedule only after a successful paint so optional effects can never
    // trap the rest of the player in a repeating failure.
    if(t===lastTime || (playing && now-lastDraw<cadence)) {
      if(playing) invalidate();
      return;
    }
    const start=performance.now();
    paint(c,t,quality);
    const alpha=span(t,0,1.4,274.4,276.63);
    if(alpha<1 || canvas.style.opacity!=='1') canvas.style.opacity=String(alpha);
    // Steer by both draw cost and delivered frame times. Don't count an
    // interrupted network connection or a seek as a slow graphics device.
    if(playing && lastTime>=0 && t>lastTime && t-lastTime<.12 && now-lastDraw<120) {
      cost+=performance.now()-start;
      frameCost+=now-lastDraw;
      if(++samples===24) {
        const ms=cost/samples, interval=frameCost/samples;
        if(!cadence && interval>19.4 && canvas.width>990) {
          limit=canvas.width>1200?1170:968;
          resizing=true;
        } else if(ms>8 || interval>38 || (!cadence && interval>22)) {
          quality=max(.2,quality-.4);
          if(ms>11 || interval>30 || quality<.5) cadence=30;
        } else if(ms<4 && interval<19 && quality<1) quality=min(1,quality+.2);
        cost=frameCost=samples=0;
      }
    }
    lastTime=t; lastDraw=now;
    if(playing) invalidate();
  }
  function reset() {
    cancel();
    idle=true;
    lastTime=lastDraw=-1;
    c.clearRect(0,0,W,H);
    canvas.style.opacity='0';
  }
  function resync() {
    lastTime=lastDraw=-1;
    invalidate();
  }
  function resizeSoon() { resizing=true; resync(); }
  function motionPreference() {
    canvas.hidden=still.matches;
    if(still.matches) cancel(); else resizeSoon();
  }
  audio.addEventListener('play',()=>{ idle=false; buffering=audio.readyState<3; resync(); });
  audio.addEventListener('playing',()=>{ idle=false; buffering=false; resync(); });
  audio.addEventListener('pause',resync);
  audio.addEventListener('seeking',resync);
  audio.addEventListener('seeked',()=>{ buffering=audio.readyState<3; resync(); });
  audio.addEventListener('waiting',()=>{buffering=true; invalidate();});
  audio.addEventListener('emptied',()=>{buffering=true; cancel();});
  audio.addEventListener('ended',reset);
  document.addEventListener('visibilitychange',resync);
  window.addEventListener('pageshow',resizeSoon);
  if(still.addEventListener) still.addEventListener('change',motionPreference);
  else still.addListener(motionPreference);
  if('ResizeObserver' in window) new ResizeObserver(resizeSoon).observe(frame);
  else window.addEventListener('resize',resizeSoon);
  if('IntersectionObserver' in window) {
    new IntersectionObserver(entries=>{
      visible=entries[entries.length-1].isIntersecting;
      if(visible) resizeSoon(); else cancel();
    }).observe(frame);
  }
  motionPreference();
}
const song=document.getElementById('site-song'), frame=document.querySelector('.coast-frame');
if(song && frame) attach(song,frame);
})();
