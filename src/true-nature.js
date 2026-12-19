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
// Integrate a slowly changing speed for the wind and water. Only the
// fine movement drifts. The singer, the light and all entrances stay on t.
function current(t) {
  function ramp(a,b) {
    if(t>=b) return t-(a+b)*.5;
    if(t<=a) return 0;
    const u=(t-a)/(b-a);
    return (b-a)*u*u*u*(1-.5*u);
  }
  return .24*t+.34*ramp(0,16.86)+.14*ramp(38,55)-.22*ramp(86,107)
    +.18*ramp(129,158)-.20*ramp(179,194)+.20*ramp(204,233)-.42*ramp(251,274);
}
function exposure(t) {
  return span(t,0,13.11,270.3,276.63);
}
function score(t) {
  const at=(a,b,c,d)=>span(t,a,b,c,d);
  const section=t<105?0:t<192?1:2;
  const [open,echo,sea,trees,call,reply,reopen,answer,bend,free,end] = refrains[section];
  const first=at(open,echo+.5,sea,trees+1);
  const second=at(echo,sea+.5,call,call+2);
  const returnA=at(reopen,answer,bend,bend+3);
  const returnB=at(answer,bend,free,end+.3);
  const coda=at(261.56,265.15,273.69,276.55);
  const power=section===2?.47+.53*step(228.94,240.05,t):1;
  const chorus=at(open-1.4,echo+1.76,free,end+1)*power;
  const growth=at(sea-1.6,trees+4.7,free,end+1.4);
  const tilt=at(bend-.78,free+.4,free+.67,free+4.02);
  const storm=at(19.9,24.63,25.21,31.23);
  const flood=at(194.33,198.08,199.12,204.74);
  const rise=max(at(40.75,46.78,50.89,58.8),at(132.94,138.25,142,151.55),flood);
  const moon=at(100.94,108.6,116.05,128.4);
  const glass=at(108.48,112.59,115.8,122.9);
  const dusk=at(90.6,111.4,116.3,136.66);
  const ember=at(207,211.9,216.64,222.45);
  const shadow=at(113.58,118.75,119.32,125.9);
  // Keep the same coastline. Its light moves from ochre through the
  // mineral blues of the second refrain to burnished copper in the third.
  // Broad colour changes are measured in phrases. The opening inherits
  // the ivory of the print, including every frame before the first vocal.
  const oceanSky=at(132.38,160.8,172.6,203.2);
  const flight=at(221.84,239.41,249.5,271.8);
  const dawn=at(41.29,63.56,73.7,102.87);
  const night=.56*dusk+.78*oceanSky+.14*at(189.72,197.5,200,218.89);
  const shine=max(at(49.08,54.7,56.24,65.4),at(139.2,147.7,148.01,156.2),
    at(197.45,201.92,202.55,209.10),at(213.4,218.89,219.38,225.84));
  const bass=accent(t,true), air=accent(t,false);
  const breath=at(10.88,15.56,16.86,21.5);
  const spray=at(18.31,21.68,23.47,27.02);
  const swell=unit(.1*step(0,15,t)+rise*.86+.76*chorus+.42*breath+.47*spray+.38*storm+.45*coda);
  const sun=unit(.13+.35*at(0,13.11,16.86,25.1)+.31*at(23.5,30.78,32.5,39.3)
    +.35*at(34.15,42.9,43.2,50.89)+.65*shine+.7*chorus+.42*coda+.17*ember)*(1-.84*oceanSky);
  return {t,flow:current(t),flight,oceanSky,dawn,section,open,echo,sea,trees,call,reply,reopen,answer,bend,free,end,
    first,second,returnA,returnB,coda,chorus,growth,tilt,storm,flood,rise,
    moon,glass,night,ember,shadow,shine,bass,air,breath,spray,swell,sun,
    star:at(15.4,18.78,19.3,23.6), roots:at(33,39.64,43.8,50.77),
    mirror:at(44.6,47.89,49.08,53.46), core:at(48.12,50.89,51.35,55.88),
    pine:at(111.06,116.98,119.32,126.98), moss:at(121.92,126.68,127.3,133.42),
    heal:at(126.98,128.88,130.04,132.98), near:at(134.92,139.33,140.44,147.7),
    crystal:at(137.12,141.75,146.7,153.04), seed:at(201.62,203.8,205.55,208.4),
    drift:at(203.9,208.44,214.5,221.29), hum:at(211.2,215.65,216.64,222.45),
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
  const irisLight=1-.68*s.flight;
  if(night>.001) {
    // Let the warm sea and engraved detail show through the cooler sky.
    const tint=c.createLinearGradient(0,0,0,598);
    tint.addColorStop(0,'#304865'); tint.addColorStop(.49,'#416887');
    tint.addColorStop(.73,'#42667eb5'); tint.addColorStop(1,'#60738700');
    c.fillStyle=tint; c.globalAlpha=.56*night;
    c.fillRect(0,0,W,599);
  }
  if(storm+shadow>.001) {
    wash(c,140,126,933,546,'#93a8a7',.17*storm+.11*shadow);
    wash(c,1425,56,773,463,'#e5eae4',.22*storm);
  }
  wash(c,370+580*step(0,56,t),55,820,355,'#f4b35b',.29*sun);
  wash(c,1530,25,770,420,'#ca753c',.21*sun+.24*ember);
  wash(c,X,Y,600,337,'#ffdd91',irisLight*.23*sun+.11*shine);
  wash(c,X,150,388,268,'#fff5ce',irisLight*.13*sun+.3*shine);
  // Rays fan out from the iris through the copperplate sky. Accent the gold
  // linework with the music, keeping the broad washes slow and continuous.
  const strength=(.25*sun+.25*shine+.29*chorus)*(1-.8*s.oceanSky);
  c.save(); c.translate(X,Y);
  if (strength>.01) {
    for (let j=0; j<3; j++) {
      c.beginPath();
      for (let i=0; i<20+q*18; i++) {
        const k=i*3+j, a=PI+PI*frac(k*.618034)+.032*sin(t*.16+k);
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
      const a=night*(.58+.34*sin(t*.68+i*47))*(1-.45*s.oceanSky);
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
    // Each set of fine hatch marks is fixed to its rock face. Engrave
    // it once and sweep the strength of the light across those faces.
    const snow = [], seams = new Path2D();
    // Descending strata along the snow line, gullies and sunward crags.
    const faces = [
      [209,12,27,57,44], [199,75,16,33,31], [251,41,13,15,28], [152,38,12,-40,38],
      [270,115,32,46,86], [312,130,19,45,81], [352,151,18,36,62],
      [461,137,18,23,42], [491,151,13,21,35], [101,178,27,45,53],
      [171,208,20,25,48], [261,240,25,62,100], [417,249,24,44,40],
      [412,290,22,35,70], [481,260,18,42,45], [552,368,17,36,27]
    ];
    for (const [x,y,n,dx,dy] of faces) {
      const facets=new Path2D();
      for(let i=0;i<n;i++) {
        const side=i/n-.45, length=.26+.65*frac(i*.732+x*.21);
        const ex=x+side*n*.96, ey=y+Math.abs(side*n)*1.39;
        const mark = i%4 ? facets : seams;
        mark.moveTo(ex,ey);
        for (let j=1;j<=7;j++) {
          const d=j*length/7;
          mark.lineTo(ex+dx*d*(.53+.51*d)+side*n*d*.62+1.6*sin(2*j+i*.32),ey+dy*d);
        }
      }
      const x0=floor(x+Math.min(0,dx)-n-6), y0=y-6;
      const w=2*n+Math.abs(dx)+12,h=n+dy+12;
      const stamp=document.createElement('canvas');
      stamp.width=w;stamp.height=h;
      const g=stamp.getContext('2d');
      g.translate(-x0,-y0);
      g.lineJoin=g.lineCap='round';g.lineWidth=1.45;g.strokeStyle='#fff4d4';
      g.stroke(facets);
      snow.push({stamp,x0,y0,mid:x+.44*dx+.416*(y+.46*dy-75)});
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
      ctx.globalAlpha=opacity*(.19+.22*sun)*(1-.59*night);
      ctx.fillStyle=light;
      ctx.fill(cuts.ridge);
      for(const face of cuts.snow) {
        const f=Math.max(0,1-Math.abs(face.mid-slide+12)/209);
        if(f<.006)continue;
        ctx.globalAlpha=opacity*.8*f;
        ctx.drawImage(face.stamp,face.x0,face.y0);
      }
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
  const passage = t >= 25.95 && t < 38.55 ? 0 : t >= 95 && t < 106 ? 95 :
    t >= 184.2 && t < 192.2 ? 184.2 : t >= 256.45 && t < 267.47 ? 256.45 : -1;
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
      const p=s/(passage===184.2 ? 7 : 9.5);
      const bend=passage===184.2 ? -1 : 1;
      if(passage===256.45) {
        return [535+1200*p,311-244*p+55*sin(6*p)+j*19+10*sin(6*p+j)];
      }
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
      const len=min(s, j ? 1.53 : 2.28);
      for (let i=0;i<=segments;i++) {
        const p=i/segments, [x,y]=position(s-p*len,j);
        const offset=sin(Math.PI*p);
        ctx.lineTo(x, y+offset*(layer ? -3 : 0));
      }
      for (let i=segments-1;i>0;i--) {
        const p=i/segments, [x,y]=position(s-p*len,j);
        ctx.lineTo(x,y+sin(Math.PI*p)*(layer ? -4.4 : 3.21));
      }
      ctx.globalAlpha=alpha*(layer ? .54 : .91);
      ctx.fillStyle=layer ? '#817465' : '#fffffa';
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
    const s = passage ? t-passage-.4*j : (t-25.95-[0,.78,1.42][j])*.81;
    const duration=passage ? (passage===184.2 ? 6.8 : 9.8) : 9;
    if (s<=0 || s>=duration) continue;
    const opacity=base*ease(s/1.85)*ease((duration-s)/1.91)*(j ? .82 : .98);
    const [x,y]=position(s,j);
    ctx.save();
    ctx.globalAlpha=opacity;
    if (!passage && j!==2 && s<8.75) arc(s,j,opacity*ease((8.75-s)/1.8)*(j ? .72 : 1));
    ctx.globalAlpha=opacity;
    ctx.translate(x,y);
    const span=passage===256.45 ? (69-j*8)*(1-.59*s/duration) : passage ? 46-j*7 : curve(s,2)*[1,.52,.36][j];
    const phase=(s*(passage ? 7.26 : 7.88)+j*3.4)+.45*sin(s*4+j);
    const power=.14+.84*ease(.46+.65*sin(2.1*s+j*1.3+2));
    ctx.rotate(passage ? -.17*cos(.4*s) : -.45*curve(s,3));
    if (passage===184.2 || passage===256.45) ctx.scale(-1,1);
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
  const {flow:t,air,night,moon,glass,swell,breath,rise,shine,sun,mirror,flood,chorus,coda}=s;
  const high=391-62*rise-19*breath-21*flood;
  const amplitude=3+12*swell;
  const path=max(shine,mirror*.58,chorus*.67,coda*.52,s.star*.74);
  const approach=span(s.t,49.08,51.72,52,56.24);
  const moonX=1395-180*step(104,122,s.t);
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
  // Feather the tide into the paper along both banks. Keep all pigment
  // inside the clipping path at the moving horizon.
  const hue=.21+.42*rise+.19*breath;
  wash(c,X,high+12,573,166,'#97744d',hue*(1-night));
  wash(c,X,high+12,573,166,'#54849c',hue*night);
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
      const edge=step(322,517,x)*(1-step(1239,1435,x));
      if(!edge)continue;
      const length=(11+58*frac(k*.337))*(.5+z)*min(1,z*15,(1-z)*12)*edge;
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
    wash(c,X,high+41,127+47*path,107,'#ffdc85',path*.65);
    for(let layer=0;layer<3;layer++) {
      c.beginPath();
      for(let i=0;i<51+38*q;i++) {
        const k=i+layer*113, z=frac(k*.754877+t*.16);
        const x=X;
        const y=high-2+z*(132+rise*37)*reach;
        const a=frac(k*.618)*2-1;
        const d=(13+71*z)*a+7*sin(3*t+k);
        const w=(2+frac(k*.319)*21)*min(1,z*13,(1-z)*6)*(.79+.36*air);
        c.moveTo(x+d-w,y); c.quadraticCurveTo(x+d,y+1.8*sin(k+t*2),x+d+w,y);
      }
      line(c,layer?pearl:gilt,1.1+1.24*layer,path*(layer===2?.95:.67));
    }
  }
  c.restore();
  if(moon>.001) {
    const ly=197-116*sin(PI*step(103.4,126,s.t));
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
    }
  }
  c.globalAlpha=1;
}

// Salt on the rail, followed by slanting rain and supple cane on the headland.
function foreshore(c,s,q) {
  const {t,spray,storm,wind}=s;
  if(t<16.86||t>31.23) return;
  const rail=span(t,16.86,21.46,23.9,29.34);
  const reeds=span(t,19.9,24.95,26.8,31.23);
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
      const d=-(26+18*sin(t*1.53+i*.39)+27*wind);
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
        const k=i+199*j, u=frac(481.29*sin(k*29.3)+t*(.68+.15*j+.06*sin(k*41)));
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

// The reflected moon parts the flow into two banks. Their far edges
// close round the light on “glass”, cross, then follow one tide to the pine.
function riverLace(c,s,q) {
  const t=s.t;
  const a=span(t,101.2,107.55,116.05,126.9);
  if(!a)return;
  const mx=1395-180*step(104,122,t);
  const curl=span(t,107.1,111.63,113.41,119.8);
  const shadows=span(t,113.2,117.9,120.2,126.7);
  const reach=.35*step(101.2,108.37,t)+.65*step(105.1,118.24,t);
  const tail=.975*step(114.3,126.9,t);
  const dx=8*sin(t*.79), my=422+3*sin(.72*t);
  c.save();
  // Split the image of the lunar disc into wavelets. The edges pass
  // independently through the shear of each successive line of water.
  if(s.moon>0) {
    wash(c,mx,my,115,49,'#e3f7ff',.56*s.moon);
    for(let j=0;j<2;j++) {
      c.beginPath();
      for(let i=j;i<21;i+=2) {
        const z=i*.1-1, b=31*sqrt(1-z*z);
        const x=mx+8*sin(t*.92-2*i)+dx*z;
        const y=my+z*14+sin(i+t);
        c.moveTo(x-b,y);
        c.quadraticCurveTo(x,y+1.6*sin(i-t),x+b,y);
      }
      line(c,j?pearl:'#cff1f6',j?2.1:1.07,s.moon*(j?.94:.72));
    }
  }

  // The two paths share a tangent at the near end of the loop.
  // Further downstream their spacing opens out into the singing reeds.
  function current(u,side,k) {
    let x,y;
    if(u<.32) {
      const v=u/.32, h=.5-.5*cos(PI*v), f=sin(PI*v);
      const w=side*(6+93*curl)*f*(.82+.18*f);
      x=mx-48*h+f*(dx+9)+w+4*k*f;
      y=396+(my+34-396)*h+.066*w+2*k*f;
    } else {
      const v=(u-.32)/.68, drift=sin(PI*v);
      const f=v*(1.5-.5*v*v);
      x=mix(mx-48,338,f)+drift*31*sin(10*v-.32*t);
      const tone=sin(v*13-.59*t);
      y=mix(my+34,476,v*v)+drift*(17*tone-12*sin(v*7)+8*cos(5*v+.52*t));
      y+=drift*(side*(6+9*shadows)*cos(9*v-.6*t)+k*(4+6*shadows*v));
    }
    return [x+1.9*sin(45*u+.87*t),y+1.45*sin(71*u-.88*t)+.94*sin(164*u-1.3*t+k)];
  }
  // Hairline edges and the caustic between them. Grow the leading tip
  // continuously, even if a seek lands partway through the bend.
  for(const side of [-1,1]) {
    const count=120;
    for(let k=-1;k<=1;k++) {
      c.beginPath();
      for(let i=floor(tail*count);i<=Math.ceil(reach*count);i++) {
        const u=min(reach,max(tail,i/count));
        const [x,y]=current(u,side,k);
        if(u===tail)c.moveTo(x,y);else c.lineTo(x,y);
      }
      if(!k) {
        line(c,'#314b57',6.6,.29*a);
        line(c,'#c5f0fd',4.4,.39*a);
      }
      line(c,k<0?cream:pearl,k?1:1.86,a*(k?.62:.93));
    }
    // Broken specular cuts drift along both curves, contracting at the
    // leading and trailing edges. Their motion is fixed to the recording.
    c.beginPath();
    for(let i=0;i<58+52*q;i++) {
      const u=frac(i*.618034+.072*t+.13*side);
      if(u<=tail||u>=reach)continue;
      const [x,y]=current(u,side,0);
      const r=(2+12*frac(i*.3141))*min(1,30*(u-tail),30*(reach-u));
      const h=y+11*sin(i*54+t*.48);
      c.moveTo(x-r,h);c.lineTo(x+r,h+.9*cos(i));
    }
    line(c,pearl,1.49,.69*a);
    const f=step(108.3,115.3,t);
    const [x,y]=current(.32*f,side,0);
    spark(c,x,y,6+3*sin(f*PI),pearl,curl*.94);
  }
  c.restore();
}

// Trace the summits of the actual print. First light creeps down into the
// valley. The same contour will be lifted from the surface of the bay.
const rockLine = [
  [0,77],[35,95],[49,86],[68,70],[83,78],[97,64],[108,72],[117,59],
  [122,63],[144,50],[153,37],[163,43],[184,28],[209,11],[224,22],[239,41],
  [252,39],[269,65],[282,62],[294,72],[311,69],[329,93],[337,104],[345,121],
  [350,117],[373,158],[390,159],[400,148],[416,164],[439,147],[460,136],
  [480,154],[491,149],[511,182],[528,195],[554,184],[566,204],[590,213],
  [616,232],[638,238],[657,252]
];
function headland(c,s,q) {
  const {t}=s;
  const opening=1-step(13.11,24.05,t);
  const stone=span(t,27.02,32.33,35.1,44.94);
  const wild=span(t,194.33,199.87,202.8,211.46);
  const last=span(t,252.3,266.81,272.06,276.61);
  const a=max(opening,stone*.67,wild,last*.82);
  if(a<.001)return;
  c.save();
  const back=(t>23 && t<95) || t>224;
  const travel=t<23?step(0,17.4,t):t<95?step(27.02,43.4,t):
    t<224?step(194.33,209.1,t):step(252.3,274.55,t);
  const x=back?610-travel*430:149+486*travel;
  function slope(u) {
    let i=1;
    while(i<rockLine.length-1 && rockLine[i][0]<u)i++;
    const [x0,y0]=rockLine[i-1],[x1,y1]=rockLine[i];
    return mix(y0,y1,unit((u-x0)/(x1-x0)));
  }
  const y=(slope(x-24)+2*slope(x-12)+3*slope(x)+2*slope(x+12)+slope(x+24))/9;
  // Rays fan from behind the summit into the pass. The soft footprint
  // advances continuously over the crags and the waterfall.
  const daylight=max(opening,wild,last);
  const reach=178+234*travel;
  wash(c,x,y,246,177,'#ffe3a3',.52*a);
  wash(c,x,y,84,79,'#fffcdf',.86*a);
  if(daylight>0) {
    const gleam=c.createLinearGradient(x,y,x+reach*.38,y+reach);
    gleam.addColorStop(0,'#fff9cf');gleam.addColorStop(.55,'#fff5bd73');gleam.addColorStop(1,'#ffde8c00');
    for(let j=0;j<3;j++) {
      c.beginPath();
      for(let k=j;k<24+q*18;k+=3){
        const u=frac(k*.618), angle=-.37+u*1.37-.31*travel+.044*sin(k+.26*t);
        const r=reach*(.77+.28*cos(k)), da=.008+.049*frac(.733*k);
        c.moveTo(x,y);
        c.lineTo(x+r*sin(angle),y+r*cos(angle));
        c.lineTo(x+r*sin(angle+da),y+r*cos(angle+da));
      }
      fill(c,gleam,[.41,.28,.14][j]*daylight);
    }
  }
  const gold=c.createLinearGradient(x-238,y,x+238,y);
  gold.addColorStop(0,'#f9c26000');gold.addColorStop(.31,'#e49e35');
  gold.addColorStop(.5,pearl);gold.addColorStop(.69,'#f6cd77');gold.addColorStop(1,'#ffca5b00');
  c.beginPath();
  for(const p of rockLine)c.lineTo(p[0],p[1]);
  line(c,gold,4.3,.57*a);line(c,gold,1.4,a);
  // Diffraction on the sunward side of the saddle.
  const r=13+9*sin(PI*travel);
  for(let j=0;j<3;j++)ring(c,x,y,r+j*j*4,pearl,1.15,daylight*(.68-j*.15));
  spark(c,x,y,10+4*s.air,pearl,a);
  c.restore();
}

// A transverse section of the sea borrows the mountain's silhouette.
// Ridges advance in depth and bend into trunks. The second pass is made
// of glassy facets and the last pass lifts into the ribs of the wings.
const coastHeight=(()=>{
  const profile=[];
  for(let j=0,i=1;j<=96;j++) {
    const u=j/96, x=104+437*u;
    while(rockLine[i][0]<x)i++;
    const [x0,y0]=rockLine[i-1],[x1,y1]=rockLine[i];
    const y=mix(y0,y1,(x-x0)/(x1-x0));
    const envelope=sin(PI*u)**.68;
    profile.push([u,envelope,((205-y)/211)*envelope]);
  }
  return profile;
})();
function seaRelief(c,s,q) {
  const {t,flow,section,open,sea,trees,bend,free,end}=s;
  const ascend=span(t,open-1.52,sea+1.08,trees+.67,trees+7.24);
  const returnFlow=span(t,bend-3.25,free,free+.42,end+1.03);
  const a=max(ascend,returnFlow*.64);
  if(a<.002)return;
  c.save();
  const color=section===1?'#517984':'#a67736';
  const high=[174,207,150][section];
  for(const sign of [-1,1]) {
    const mirrored=sign===1;
    const crest=mirrored?1239:568;
    const origin=mirrored?437:448;
    const phase=t-(mirrored?.98:0);
    const height=step(open-.7,trees+.69,phase)*(1-step(trees+.69,trees+7.24,phase));
    const roll=step(bend-3.25,free+.34,t);
    const scale=high*height+118*returnFlow;
    const spanX=155+294*(1-.27*height);
    const h=135*roll*returnFlow;
    const m=section===2?1.36:1;
    wash(c,crest+h,origin-18-scale*.31,spanX*.42,scale*.5+64,
      section===1?'#d2ecef':'#ffe8ad',.53*a);
    // The occluding front reaches each depth later than the crest.
    const count=q<.55?9:14;
    for(let j=0;j<count;j++) {
      const z=j/(count-1), f=sin(z*PI);
      const foot=origin-36+46*z;
      const size=scale*(.92-.77*z*z);
      const center=crest+51*f*sign;
      const sun=sin(flow*.74+z*5);
      c.beginPath();
      for(let i=0;i<=96;i+=2) {
        const [u,fall,p]=coastHeight[i];
        const chop=sin(u*18+flow-.6*z)*.52+sin(39*u-flow+4*z)*.31+sin(u*65+flow*.83)*.17;
        const standing=section===0?p:section===1?p*.63+.31*fall*(.45+.55*cos(11*u-.87*z)):
          (.75+.24*sin(8*u-3*z))*fall;
        const wave=fall*(7*chop+9*sin(8*u+flow*.79+z*3));
        const x=center+sign*((u-.37)*spanX*(1+.26*z)+27*cos(u*4+z*4+flow*.47)*fall)+standing*h;
        const y=foot-size*standing+wave+section*3*f;
        if(i)c.lineTo(x,y);else c.moveTo(x,y);
      }
      if(j===0) {
        const mist=c.createLinearGradient(0,foot-scale*.87-3,0,foot);
        mist.addColorStop(0,section===1?'#c7edf6':'#ffedcf');
        mist.addColorStop(1,'#fff6cd00');
        fill(c,mist,a*.51);
      }
      line(c,j%4?pearl:color,(j%4?1.32:1.01)*m,a*(.32+.46*f+.15*sun));
    }
    c.beginPath();
    for(let j=0;j<40;j++) {
      const u=frac(j*.618+.11*flow);
      const y=origin+3+29*u;
      const x=crest+sin(flow+j*33)*86*(1-u)+h*(.4+u);
      c.moveTo(x,y);c.lineTo(x+9+29*u,y);
    }
    line(c,cream,1.72,a*.71);
  }
  c.restore();
}

// The compass is an instrument, with the two existing empty wells as its
// registers. Pulses travel outwards on "fold", then answer across the tide.
const folds = [57.65,61.19,85.98,89.51,149.51,153.04,177.70,181.22,220.29,223.86,248.78,252.32,262.95,266.55];
function dial(c,s,q) {
  const {t,night,mirror,moon,core,shine,air,bass,star,near,crystal,heal,
    chorus,first,second,returnA,returnB,coda,sun,hum,seed,section,call,reply,reopen}=s;
  const callA=span(t,call,call+3.7,reply-1.9,reply+2.4);
  const callB=span(t,reply,reply+3.7,reopen-1.76,reopen+3.14);
  const light=max(shine,core,mirror,.34*moon,.8*chorus,coda,star,.7*crystal,seed,hum);
  const spin=.143*s.flow+.073*sin(t*.67), rad=182;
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
    if (t<beat||t>beat+6.3) continue;
    const u=unit((t-beat)/6.3), r=43+232*u*(1.6-.6*u);
    const edge=step(0,.18,u)*(1-u);
    ring(c,0,0,r,gilt,1.6,edge*.63);
    ring(c,0,0,r+2.4,pearl,2.8,edge*.94);
  }
  // Fine seed husks open outward in two alternating whorls. The second
  // refrain adds a second lattice. The ending closes to a single rosette.
  const garden=1-max(s.oceanSky,.78*s.flight);
  const aOpen=max(first,returnA,coda,seed*.65,.54*callA,.22*callB)*garden;
  const bOpen=max(second,returnB,.57*callB,.24*callA,step(265.15,268.9,t)*coda)*garden;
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
          const h=layer?106+(46+6*air+5*cos(t*.84+j*.7))*u:84+(61+6*air+5*cos(t*.84+j*.7))*u;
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
  if(crystal>0) {
    const fix=step(140.44,145.68,t);
    const alpha=crystal;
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
  if(hum>.001) {
    for(let j=0;j<4;j++) {
      const u=frac(.23*t+.25*j);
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
  wash(c,0,0,42+bass*13,40+air*13,'#f9b43f',(.38*light+.11*air)*(1-.62*s.flight));
  spark(c,-3,-3,5+7*light+4*bass,pearl,.85*light+.21);
  if(core>0) {
    const y=step(49.35,53.28,t)*151;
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
    const alpha=1-step(43.8,50.77,t);
    const growth=step(34.15,41.5,t);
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
  if(moss+heal>.001) {
    const a=max(moss,.46*heal);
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
  // The crowns turn to stars as the whale rises. On the last chorus
  // the outspread wings carry away the high canopy until the quiet coda.
  const opacityScale=1-max(span(t,158.26,165.64,177.04,185.31),span(t,229.74,236.57,263.5,268.55));
  const amount=max(growth,last,pine)*opacityScale;
  if(!amount) return;
  function tree(x,y,size,facing,g,lean,opacity) {
    if(g<.004 || opacity<.005) return;
    c.save();
    c.translate(x,y); c.scale(facing*size,size); c.globalAlpha=opacity;
    drawTidePine(c,t,q,g,lean);
    c.restore();
  }
  if(pine>0) {
    tree(234,508,.87,1,step(111.06,117.49,t),.49*s.shadow+.1*sin(t*1.4),pine*.94);
    return;
  }
  // Swell into a pair of pines. At "free" the foliage becomes airborne;
  // maintain height during release, so the trees don't just grow in reverse.
  const release=last?step(274,276.6,t):step(free-.5,end+1.1,t);
  const wave=last?step(269.03,273.69,t):step(sea-1.6,trees+3.65,t);
  const crown=step(.46,.99,wave);
  const sideLight=span(t,call,call+2,reply-1,reply+1)-span(t,reply,reply+2,reopen-1,reopen+1);
  const lean=(.08+.14*wind)*sin(1.56*t)+.68*tilt+.14*sideLight-.21*sin(PI*release);
  for(const side of [-1,1]) {
    const left=side<0;
    const baseX=left?568:1239;
    const baseY=left?448:437;
    const g=left?wave:step(.094,1,wave);
    const opacity=step(0,.18,g)*(1-release)*opacityScale;
    const h=(.84+section*.085)*(left?.96:1.04)*(last?.69:1);
    wash(c,baseX,baseY-112,137,210,'#ffe69b',(.23+.22*sideLight*side)*amount);
    if(section===2 && !last) {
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
      const d=(k%2?-1:1), v=frac(t*.22+k*.618);
      const w=d*(56+25*cos(k*6.1+t));
      c.beginPath(); c.moveTo(baseX+w*1.6,baseY+5+k*1.3);
      c.bezierCurveTo(baseX-w*.6,baseY+15,baseX+w*.24,baseY-v*g*112,
        baseX+lean*v*19+8*sin(k),baseY-v*g*146);
      line(c,k%3?pearl:wood,k%3?2:1,sin(PI*v)*opacity*.74);
    }
    if(crown>.01) {
      for(let i=0;i<24+29*q;i++) {
        const v=frac(t*.127+i*.618), u=v*(1-release)+release;
        const x=baseX+h*((frac(i*.784)-.5)*124+side*u*119+157*lean*u+u*19*sin(i+t));
        const y=baseY-h*(67+129*frac(.637*i)+145*u);
        const a=sin(u*PI)*crown*opacityScale;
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
        const speed=frac(.32*t+.61803*k);
        const launch=frac(k*.737);
        const width=side*(launch-.5)*2;
        const lo=max(0,speed*1.5-.51), hi=min(1,speed*1.5);
        for(let l=0;l<12;l++) {
          const u=mix(lo,hi,l/11);
          const a=u*7.2+2.8*launch-t*.89;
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
      const u=frac(t*.49+j*.618), d=sin(j*132);
      const x=94*d*gain*u+14*sin(5*u+t+j)+65*returnFlow*u;
      const y=-(2.87*u-1.93*u*u)*reach*(.67+.46*frac(j*.293));
      c.moveTo(x,y);c.lineTo(x+1.4*d,y+2.4);
    }
    line(c,pearl,2.45,gain*.91);
    c.restore();
  }
}

// The horizons are different exposures of the same print. No second image,
// camera transform or video. Geometric light comes from the two side wells.
function sky(c,s,q) {
  const {t,dawn,oceanSky,flight}=s;
  const aurora=max( .24*span(t,94,111,113,128.4),oceanSky);
  const firelight=max(.38*span(t,205.55,214.6,216.64,228.94),flight);
  const mist=span(t,28.64,33.37,34.15,43.64);
  c.save();
  if(mist>0) {
    // "Sleeping stone" – cover the outcrops with banks of slow sea fog.
    for(let i=0;i<4;i++) {
      const v=step(28.64,43.64,t);
      wash(c,1170+92*i+120*v,363-i*9,192,45+14*i,cream,.64*mist);
    }
  }
  if(dawn+firelight>0) {
    const a=max(dawn,firelight);
    const b=step(56,88,t), x=firelight?X:1514-b*309;
    const h=firelight?Y:266-158*sin(PI*(.09+.86*step(41.29,102.87,t)));
    const light=c.createLinearGradient(0,-5,0,457);
    light.addColorStop(0,firelight?'#a74f2d':'#9e5d3d');
    light.addColorStop(.53,'#efaa4a9b');light.addColorStop(1,'#f3ca6700');
    c.fillStyle=light; c.globalAlpha=.14*dawn+.32*firelight;c.fillRect(0,0,W,458);
    wash(c,x,h,382,265,'#ffc54f',a*(firelight?.15:.43));
    wash(c,x,h,133,133,pearl,a*(firelight?.07:.55));
    if(flight) {
      wash(c,X-213,Y,128,167,'#ffdb7a',flight*.32);
      wash(c,X+213,Y,128,167,'#ffdb7a',flight*.32);
    }
    if(dawn>0) {
      // The hand that laid down the horizon draws the rising sun.
      const r=36+17*b, alpha=dawn*(1-.42*step(62,76,t));
      c.beginPath();c.rect(0,0,W,Y);c.clip();
      disc(c,x,h,r,'#ffedb5',.88*alpha);
      ring(c,x,h,r,wood,.93,.76*alpha);
      for(let j=0;j<3;j++) {
        ring(c,x,h,r+3+j*5,j===1?wood:pearl,1,alpha*(j===1?.36:.87));
      }
      c.beginPath();
      for(let j=0;j<72;j++){
        const u=j*tau/72+t*.031, w=j%3?3:10;
        const k=r+15;
        c.moveTo(x+k*cos(u),h+k*sin(u));c.lineTo(x+(k+w)*cos(u),h+(k+w)*sin(u));
      }
      line(c,wood,1,.52*alpha);
      c.beginPath();
      for(let i=1;i<15;i++){
        const f=1-i/7.5, w=sqrt(1-f*f)*(r-1);
        c.moveTo(x-w,h+f*r);c.lineTo(x+w,h+f*r);
      }
      line(c,'#c27029',1,.32*alpha);
    }
  }
  if(aurora>.001) {
    // Aurora reflected from a submerged sky. Each line follows the same
    // moving fold, with the high, fine fringe travelling out of phase.
    const deep=c.createLinearGradient(0,-12,0,390);
    deep.addColorStop(0,'#143754');deep.addColorStop(.71,'#0b476c75');deep.addColorStop(1,'#0f477000');
    c.fillStyle=deep; c.globalAlpha=aurora*.46; c.fillRect(0,0,W,391);
    const vapor=c.createLinearGradient(0,0,0,219);
    vapor.addColorStop(0,'#add5ff00');vapor.addColorStop(.37,'#98f0e56e');
    vapor.addColorStop(.76,'#79e3cd');vapor.addColorStop(1,'#ade4fe00');
    // The folds share a continuous hem. Each layer curls more tightly
    // than the one behind it. The parallel etching follows the underside.
    function hem(u,j) {
      const f=11*u+.132*t+1.29*sin(6.4*u-.17*t);
      return 119+41*sin(f)+21*sin(2.3*f+.09*t)+18*sin(u*20+t*.21)
        +5*sin(31*u+t*.22+j*.4)-j*j*.94;
    }
    for(let layer=0;layer<5;layer++) {
      c.beginPath();
      const j=layer*1.5;
      for(let i=0;i<=104;i++) {
        const u=i/104, x=-75+1990*u;
        const y=hem(u,j);
        if(i) c.lineTo(x,y); else c.moveTo(x,y);
      }
      line(c,'#e0fbef',layer?.94:1.65,(layer?.12:.36)*aurora);
      c.lineTo(W+110,-5); c.lineTo(-80,-5); c.closePath();
      fill(c,vapor,aurora*(.19-.018*layer));
    }
    // Fine, irregular shafts dispersed through the moving curtain.
    c.beginPath();
    for(let i=0;i<66+76*q;i++) {
      const u=frac(.618034*i+.004*t), x=-75+1990*u;
      const y=hem(u,6*frac(i*.413));
      const b=49+67*frac(i*.3359)+41*cos(17*u+.19*t);
      const w=38+43*sin(u*15+t*.22);
      c.moveTo(x,y);
      c.quadraticCurveTo(x+.38*w,y-b*.61,x+w,y-b);
    }
    line(c,'#abf0e2',.95,aurora*.11);
    // Fine mirrored ribbons lift from the horizon to meet the sky.
    const glitter=max(span(t,136.66,142,146,151),span(t,155.35,163,178,187));
    if(glitter) {
      for(let i=0;i<3;i++) {
        c.beginPath();
        for(let k=0;k<37;k++) {
          const p=frac(.12*t+k*.38196), x=371+1047*frac(k*.71273+i*.133);
          const y=390+p*119+5*sin(x*.04-t);
          const w=19*sin(p*PI)*(.6+.4*cos(k*35+t*1.2));
          c.moveTo(x-w,y);c.lineTo(x+w,y);
        }
        line(c,'#a6ffee',1.4+i,glitter*.59);
      }
    }
  }
  c.restore();
}

// Filigree luminous branches grow at the same angle as the pines, then lift
// into independent little star charts when the boughs give way to the sky.
function starCharts(c,s) {
  const t=s.t;
  const spreading=span(t,136.66,140.44,144.5,149.51);
  const night=span(t,153.31,162.25,178,189.32);
  const a=max(spreading,night);
  if(!a)return;
  c.save();
  const float=span(t,157.81,167.64,175.69,185.67);
  const u=step(136.66,140.44,t);
  for(let j=0;j<2;j++) {
    const sign=j?1:-1;
    const dx=(j?1239:568)+sign*float*171;
    const dy=446-float*164;
    for(let twig=0;twig<3;twig++) {
      let x=dx,y=dy;
      const alpha=a*(.69+.18*cos(j+t*.91));
      for(let k=1;k<=6;k++) {
        const f=k/6;
        const d=(twig-1)*f*128+32*sin(k+twig*3.4+j);
        const px=dx+(d+float*76*sin(t*.32+j+k*.38))*sign;
        const py=dy-f*(190+(twig===1?58:0))+19*cos(k*3.72+j+t*.35);
        const g=night?step(155.35+f*3.7,156.05+f*3.7,t):step(0,.24,u-f*.72);
        if(!g) break;
        const tx=mix(x,px,g), ty=mix(y,py,g);
        c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);line(c,pearl,.98,alpha*.56);
        const r=g*(2.1+sin(t+k));
        disc(c,tx,ty,r,pearl,alpha);
        if((k+twig)%3===0) {
          ring(c,tx,ty,r*2.3,cream,1,alpha*.58);
          spark(c,tx,ty,7+3*sin(t+k+j),pearl,alpha*g);
        }
        x=px;y=py;
      }
    }
  }
  c.restore();
}

// A wind-borne seed appears on the first bars, returns at the flood and
// comes to rest at the very end. A curved flight in three dimensions with a
// pitched crown of hairs, each rotating around the stalk, not a flat sprite.
function seedFlight(c,t,x,y,z,tilt,a,air) {
  if(a<.001 || z<.001)return;
  c.save(); c.translate(x,y); c.rotate(tilt); c.scale(z,z);
  const w=.14+.24*sin(2.17*t), bend=6*sin(.97*t);
  c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(bend,-27,4,-54);
  line(c,ink,2.4,a);line(c,pearl,1.2,.94*a);
  for(let j=0;j<3;j++) {
    c.beginPath();
    for(let i=j;i<59;i+=3) {
      const theta=i*2.39996+t*1.38, length=32+14*frac(i*.381);
      const u=length*cos(theta), v=length*sin(theta);
      const h=-54+w*v-length*(.58+.16*sin(i*5.34+t))+.055*u+1.42*sin(t*3.1+i);
      c.moveTo(4,-54);
      c.bezierCurveTo(4+u*.3,-63,4+u*.56,h+1,4+u,h);
      const d=sin(theta*3)*3;
      c.moveTo(4+u,h); c.lineTo(4+u+d,h-2.2);
    }
    line(c,j===0?wood:pearl,j===0?.86:1.14,a*(j?.93:.89));
  }
  c.beginPath();c.moveTo(0,-6);c.bezierCurveTo(-2,0,-6,5,0,17);
  c.bezierCurveTo(7,6,3,2,0,-6);fill(c,gilt,a);line(c,ink,1.55,a);
  c.beginPath();c.moveTo(0,0);c.lineTo(0,13);line(c,cream,.95,a);
  spark(c,4,-54,4+5*air,pearl,a);
  c.restore();
}

// C1 Hermite interpolation in seconds. The note positions are fixed even
// when a long frame or a drag jumps over a complete passage.
const windNotes=[
  // time, x, y, projected scale
  [0,170,81,.07],[3.28,217,77,.31],[6.39,354,145,.47],
  [8.74,505,195,.66],[10.86,558,289,.74],[13.11,508,451,.8],
  [15.44,450,432,.7],[16.86,459,411,.58],[18.4,420,453,.45],
  [19.9,312,542,.37],[22.91,232,538,.04]
];
function blown(k,t) {
  let j=0;
  while(j<windNotes.length-2 && t>windNotes[j+1][0])j++;
  const b=windNotes[j], e=windNotes[j+1];
  const a=windNotes[max(0,j-1)], d=windNotes[min(windNotes.length-1,j+2)];
  const dt=e[0]-b[0], u=unit((t-b[0])/dt), v=1-u;
  return mix(b[k],e[k],u*u*(3-2*u))+u*v*dt*(v*(e[k]-a[k])/(e[0]-a[0])-u*(d[k]-b[k])/(d[0]-b[0]));
}
function firstWind(c,s) {
  const {t,air,breath}=s;
  const a=span(t,1.72,7.83,19.9,22.91);
  if(!a)return;
  const px=blown(1,t),py=blown(2,t),z=blown(3,t),tilt=-.43+.57*sin(t*.68);
  c.save();
  // The trail scribes a treble-like flourish over the water, and the
  // returning wash takes up the same rhythm as the sung inhalation.
  for(let i=0;i<4;i++) {
    const k=i-1.5;
    c.beginPath();
    for(let j=0;j<=55;j++) {
      const p=j/55, h=max(.18,t-p*min(3.4,t));
      const x=blown(1,h), y=blown(2,h);
      const curl=(10+4*k)*sin(p*PI)*sin(7*p-.65*h);
      c.lineTo(x-k*2*sin(6*p),y+curl+.54*k*p*11);
    }
    const gradient=c.createLinearGradient(px,py,blown(1,t-3.3)+1,blown(2,t-3.3));
    const color=i===1?'#946630':'#fff9cf';
    gradient.addColorStop(0,color);gradient.addColorStop(1,color+'00');
    line(c,gradient,i===2?2.6:1.04,a*.79);
  }
  for(let j=0;j<17;j++) {
    const v=frac(j*.618+t*.154), h=t-min(3.15,t)*v;
    disc(c,blown(1,h)+4*sin(t+j),blown(2,h)+12*sin(19*j+t),.94+1.8*frac(j*.23),pearl,sin(PI*v)*a);
  }
  wash(c,px,py-29,78,91,'#ffce64',.41*a);
  seedFlight(c,s.flow,px,py,z,tilt,a,air);
  if(breath>0) {
    // The seed almost touches the water on "breathe". One broad sheet
    // of foam reaches the rocks, pauses, and slides down the same beach.
    const contact=step(10.88,13.11,t);
    const inhale=step(13.11,16.86,t), out=step(16.86,21.38,t);
    const tide=inhale-.86*out;
    for(let j=0;j<4;j++){
      const f=step(10.88+.84*j,16.86+.63*j,t);
      c.beginPath();
      c.ellipse(508,458,9+154*f,2+28*f,-.074,PI*.06,PI*1.97);
      line(c,j===1?wood:pearl,j===0?2.1:1.26,breath*sin(PI*f)*.93);
    }
    const froth=c.createLinearGradient(192,415,475,535);
    froth.addColorStop(0,'#fff8d300');froth.addColorStop(.4,pearl);
    froth.addColorStop(.8,'#ffecbc');froth.addColorStop(1,'#fff6dc00');
    for(let j=0;j<8;j++) {
      c.beginPath();
      for(let k=0;k<58;k++) {
        const u=k/57, scallop=sin(19*u-.93*t)+.34*cos(38*u+t*.98)+.57*sin(71*u+j*3);
        const x=375+137*u-145*sin(u*PI)+j*4.6-(43+32*u)*tide+scallop*3;
        const y=423+136*u+14*sin(6*u)+scallop*2+4*j-23*tide;
        c.lineTo(x,y);
      }
      line(c,froth,j===0?3.6:1.44,breath*(1-j*.105)*contact);
    }
  }
  c.restore();
}

// A family of fiddleheads. Young leaflets start rolled inside the tip, then
// open in alternation. Their paired veins echo the trees and the wing barbs.
function frond(c,t,x,y,size,angle,g,a,color) {
  if(g<.008||a<.003)return;
  c.save(); c.translate(x,y); c.rotate(angle);c.scale(size,size);
  const wave=9*sin(t*1.58+x), bend=u=>-42*u*(1-u)+wave*u*u;
  const tip=bend(g);
  c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(-21*g,-84*g,tip,-168*g);
  const r=4+13*(1-g);
  for(let j=0;j<=32;j++) {
    const p=j*.03125, b=8.4*p, s=(1-p)*r;
    c.lineTo(tip+r-s*cos(b),-168*g-s*sin(b));
  }
  line(c,ink,3.7,a);line(c,cream,1.48,a);
  for(let j=1;j<20;j++) {
    const f=j/21, u=step(f-.02,f+.16,g);
    if(!u)break;
    const d=j%2?1:-1;
    const xx=bend(f), yy=-168*f;
    const b=(10+38*sin(PI*f)**.72)*u;
    const w=b*d*(.55+.45*u);
    const v=-b*(1.34-.87*u+.084*cos(1.83*t+f));
    c.beginPath(); c.moveTo(xx,yy);
    c.bezierCurveTo(xx+.29*w,yy-.68*b,xx+.64*w,yy+v-.18*b,xx+w,yy+v);
    c.quadraticCurveTo(xx+.46*w,yy+v+.34*b,xx,yy);
    fill(c,color,.84*a);line(c,ink,.99,.87*a);
    c.beginPath(); c.moveTo(xx,yy);
    c.quadraticCurveTo(xx+.55*w,yy-.54*b,xx+w*.91,yy+v);line(c,cream,.94,.85*a);
  }
  c.restore();
}
function fronds(c,s) {
  const t=s.t, second=t>100;
  const a=second?span(t,121.41,126.91,128.23,135.19):span(t,34.15,39.64,43.76,50.32);
  if(!a)return;
  const p=second?step(121.41,128.49,t):step(36.04,44.49,t);
  const x=second?237:137;
  for(let j=0;j<5;j++) {
    const u=step(j*.102,j*.102+.59,p);
    const left=j<2;
    frond(c,s.flow,x+j*31,505+j*12,.61+.57*frac(.63*j),.5*(j-2)+.07*sin(.71*t+j),u,a,second?'#667150':left?'#927741':'#b79a59');
  }
  if(!second)return;
  c.save();
  // Moss sings across the valley. Several thin filaments crest together
  // over the held vowel, each travelling a different distance.
  for(let j=0;j<7;j++) {
    const u=step(123.39+j*.15,126.98+j*.15,t);
    const y=462+j*4;
    c.beginPath();
    for(let k=0;k<=64;k++) {
      const v=k/64*u;
      const height=sin(PI*v)*(1+.27*sin(12*v-1.68*t+j*.42));
      c.lineTo(x+128+456*v,y-v*187-86*height);
    }
    line(c,j%2?cream:'#d2a239',j===3?2.2:1,s.moss*.76);
  }
  c.restore();
}

// A path of stepping stones lifts out of the light. Perspective widens each
// successive footprint as the singer holds "walk".
function causeway(c,s){
  const {t,shine,air}=s;
  const strength=span(t,50.89,53.67,56.24,63.56);
  if(!strength)return;
  c.save();
  for(let i=0;i<11;i++) {
    const u=i/10, start=50.89+3.64*u;
    const v=step(start,start+1.57,t), a=v*strength;
    if(!a)continue;
    const x=X+(8+31*u)*sin(u*6.4+.38)+(i%2?9:-9)*u;
    const y=359+117*u**1.46+4*(1-v);
    const r=9+22*u;
    c.beginPath();
    for(let j=0;j<17;j++) {
      const z=tau*j/16, f=1+.14*sin(41*j+i);
      c.lineTo(x+r*f*cos(z), y+r*f*sin(z)*.235);
    }
    c.closePath(); fill(c,'#deaa58',a*.85);line(c,wood,1.2,.8*a);
    c.beginPath();c.ellipse(x,y-1.6,r*.92,r*.19,0,0,tau);fill(c,pearl,.94*a);
    if(t<start+2.5) {
      const p=step(start,start+2.5,t);
      ring(c,x,y,5+9*p,cream,1.15,a*(1-p));
      spark(c,x,y,6+9*(1-p)+4*air,pearl,a*(1-p));
    }
  }
  c.restore();
}
function inkStory(c,s,q) {
  firstWind(c,s);
  fronds(c,s);
  causeway(c,s);
  starCharts(c,s);
}

// The wound is a seam in the instrument. Each broken line takes the light
// at a different instant, mending from the inside as the hand is offered.
function goldSeams(c,s) {
  const {t}=s;
  const a=span(t,125.77,129.43,133.49,139.7);
  if(!a)return;
  c.save();
  c.translate(X,Y);
  const joined=step(130.04,133.87,t);
  for(let j=0;j<5;j++) {
    const u=step(126.26+.29*j,129.12+.31*j,t);
    if(!u)continue;
    c.save(); c.rotate([-2.33,-1.16,-.63,.71,2.01][j]);
    const fillAlong=unit(1.22*joined-.055*j);
    let x=21,y=0;
    for(let i=1;i<13;i++) {
      const v=min(i/12,u), k=i/(12*u);
      const nx=21+151*v, ny=(17*sin(i*73+j*9)+12*cos(3*i-j))*(.32+v);
      const z=step(k-.13,k,fillAlong);
      c.beginPath(); c.moveTo(x,y); c.lineTo(nx,ny);
      if(i%4===0) { c.lineTo(nx+3,ny+19); c.lineTo(nx+13,ny+27); }
      line(c,ink,3.3-.65*v,(.65-.36*z)*a);
      if(z<1)line(c,'#51392d',2.2-v,a*.68*(1-z));
      if(z>0)line(c,'#f09716',2.2-v,a*.94*z);
      if(z>0)line(c,cream,1.26,z*a);
      if(z>0 && z<1) spark(c,nx,ny,8+6*sin(z*PI),pearl,a);
      x=nx; y=ny;
      if(v===u)break;
    }
    c.restore();
  }
  wash(c,0,0,186,174,'#ffe586',.31*joined*a);
  c.restore();
}

// One folded fragment rides the flood. Two leaves push through the crease
// on "a beginning lives within". The little page goes back to the ocean.
function skiff(c,s) {
  const {t,flood}=s;
  const a=span(t,187.94,194.73,205.55,211.86);
  if(!a)return;
  const arriving=step(187.94,195.67,t), righting=step(196,199.42,t);
  const progress=step(188.56,211.86,t);
  const x=558+699*progress, y=428+16*sin(6*progress)+6*sin(t*1.24)-81*flood;
  const g=step(201.62,205.96,t);
  const scale=.72+progress*.35;
  c.save();
  wash(c,x,y-14,132,55,'#ffe2aa',.31*a);
  for(let i=0;i<5;i++) {
    const p=frac(i*.2+.47*t);
    c.beginPath(); c.ellipse(x-58*p,y+2,65+72*p,4+10*p,0,0,tau);
    line(c,pearl,i%2?1.4:2.7,a*(1-p)*.78);
  }
  c.translate(x,y); c.scale(scale,scale);
  c.rotate(.057*sin(1.41*t)+.104*sin(2.3*t)*flood-.26*(1-arriving)+.21*(1-righting));
  // Reflected paper is broken up by the passing troughs.
  c.beginPath();
  for(let i=0;i<16;i++) {
    const h=i*2.63,dx=sin(i*14+t*3.4)*9;
    const w=(1-i/16)*(44+24*cos(5*i+t));
    c.moveTo(-w+dx,h+2);c.lineTo(w+dx,h+2);
  }
  line(c,cream,2,a*.68);
  function fold(p,color,hatch) {
    c.beginPath(); c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath();fill(c,color,a);line(c,ink,1.7,a);
    c.save();c.clip();c.beginPath();
    for(let i=-120;i<=120;i+=hatch) {
      c.moveTo(i,5); c.lineTo(i+54,-79);
    }
    line(c,wood,.83,.45*a);c.restore();
  }
  const high=32+24*righting;
  fold([-101,-43,-41,-31,57,-32,105,-45,54,-6,-57,-2],'#b68950',3);
  fold([-48,-21,1,-high,44,-16,6,-2],cream,6);
  fold([-48,-21,1,-high,8,-6],'#d2a36a',4);
  if(g>.003) {
    c.save();c.translate(3,-high+2); c.scale(g,g);
    c.beginPath();c.moveTo(0,2);c.bezierCurveTo(-7,-27,10,-28,-1,-54);
    line(c,ink,2.7,a);line(c,cream,.88,a);
    for(const d of [-1,1]){
      c.save();c.translate(0,d<0?-26:-41);c.scale(d,1);
      c.rotate((1-g)*-.83+sin(t*3)*.13);
      c.beginPath(); c.moveTo(0,0);c.quadraticCurveTo(7,-26,39,-23);
      c.quadraticCurveTo(28,1,0,0); fill(c,d<0?'#828249':'#9c984d',a);line(c,ink,1.55,a);
      c.beginPath();c.moveTo(0,0);c.lineTo(36,-22);
      for(let i=1;i<6;i++){ c.moveTo(5*i,-i*3);c.lineTo(5*i+1,-i*3-8); }
      line(c,cream,1.17,a);
      c.restore();
    }
    c.restore();
  }
  fold([-101,-43,19,-8,-53,1],pearl,8);
  fold([105,-45,52,0,-53,1],cream,7);
  c.beginPath();c.moveTo(16,-17);c.lineTo(52,0);line(c,wood,.86,.77*a);
  c.restore();
  const v=step(196.35,201.62,t);
  seedFlight(c,t,x-162*(1-v),y-high*scale-97*(1-v),.48*(1-.63*v),-.49+.47*cos(t*2.34),
    span(t,196.35,199.27,201.58,203.77),s.air);
}

// Two filaments from opposite shores find the same frequency. The final
// note closes the paths into the bright pupil, then folds into the wings.
function tuning(c,s) {
  const {t,drift,ember,hum,air}=s;
  const converge=step(212.46,218.17,t);
  const fade=1-step(218.89,225.12,t);
  if(t<206.38 || fade<=0)return;
  c.save();
  for(let side of [-1,1]) {
    const sunward=side>0;
    const length=sunward?step(210.73,218.17,t):step(206.38,218.17,t);
    if(!length)continue;
    const x0=sunward?1230-75*hum:455+238*step(205.55,219,t);
    const y0=sunward?364:447;
    const y1=mix(Y-42,Y,converge);
    const x1=X+side*(1-converge)*90;
    for(let j=0;j<4;j++) {
      c.beginPath();
      let x,y;
      for(let i=0;i<42;i++) {
        const u=i/41*length;
        const amp=sin(PI*u);
        x=mix(x0,x1,u)+side*amp*(148-89*converge);
        y=mix(y0,y1,u)-amp*(185+17*j+24*sin(t*.96+u*6.4));
        c.lineTo(x,y);
      }
      line(c,j%2?pearl:sunward?'#ffa741':'#84dbdf',j===1?2.15:.97,fade*(.33+.35*length));
      if(j===1)spark(c,x,y,6+8*air,pearl,fade);
    }
  }
  if(converge>0) {
    wash(c,X,Y,166,156,'#ffda72',.53*converge*fade);
    spark(c,X,Y,34*converge,pearl,converge*fade);
  }
  c.restore();
}
function passage(c,s) {
  const {t}=s;
  goldSeams(c,s);
  skiff(c,s);
  tuning(c,s);
  // Leave only the one seed as the chorus empties out into guitar.
  const u=step(259.19,274.08,t), a=span(t,259.19,265.15,272.18,276.42);
  if(a) {
    const x=mix(1377,X,u)+114*sin(u*tau);
    const y=mix(167,Y,u)-88*sin(PI*u)+56*sin(PI*3*u);
    seedFlight(c,t,x,y,.52+.46*sin(PI*u)-.44*u,.74*sin(t*.81),a,s.air);
  }
}

// On the first two calls, opposite boughs send out swallowtails. Fore- and
// hindwings have independent hinges. The scale pattern is engraved just once.
const drawGarden = (() => {
  const umber='#423220', brass='#de9a42', saffron='#f7ce74';
  let petals;
  const plates=[];
  function stamp(w,h,x,y) {
    const a=document.createElement('canvas');
    a.width=w*2; a.height=h*2;
    const b=a.getContext('2d');
    b.scale(2,2); b.translate(x,y); b.lineCap=b.lineJoin='round';
    return b;
  }

  function engrave(pale) {
    const paper=pale?'#fff2c7':'#f6bd60', pigment=pale?'#d3a252':'#c2692b';
    const eye=pale?'#64837f':'#8b4226';
    const fore=stamp(108,102,5,82), hind=stamp(80,104,5,18);
    function inlay(b,d,color,edge,width) {
      const piece=new Path2D(d);
      b.fillStyle=color; b.fill(piece);
      if(edge) { b.strokeStyle=edge; b.lineWidth=width; b.stroke(piece); }
    }
    // The costal edge, scalloped fringe and separate radial cells.
    inlay(fore,'M0 -7 C18 -27 57 -66 93 -71 Q100 -72 96 -61 Q91 -55 92 -47 Q87 -42 87 -33 Q81 -29 81 -21 Q74 -18 73 -11 Q64 -10 60 -2 Q47 -3 42 4 L6 9Z',umber,cream,1.05);
    inlay(fore,'M3 -7 Q42 -51 86 -67 Q78 -47 68 -28 Q57 -11 40 -5 L3 5Z',pigment);
    inlay(fore,'M1 -6 Q36 -45 71 -59 L57 -32 Q38 -10 40 -7 L2 4Z',paper);
    inlay(fore,'M2 -4 Q22 -24 47 -33 Q49 -26 37 -20 Z',cream);
    inlay(fore,'M20 -21 L19 -18 Q27 -13 31 -12 L20 -21 M31 -32 L29 -29 Q36 -23 40 -22 Z M44 -43 L42 -39 L53 -33Z M55 -50 L52 -47 L63 -44Z',umber);
    const ribs=[[80,-64,49,-42],[72,-43,46,-31],[64,-28,45,-23],[54,-17,36,-17],[40,-8,28,-12],[26,0,20,-7]];
    fore.beginPath();
    for(const [x,y,u,v] of ribs) {
      fore.moveTo(2,-4); fore.quadraticCurveTo(u,v,x,y);
    }
    line(fore,umber,1.4,1);
    fore.beginPath();
    for(let i=0;i<39;i++) {
      const u=frac(i*.618), x=22+u*47, y=-.71*x-2;
      fore.moveTo(x,y); fore.lineTo(x-6,y+6);
    }
    line(fore,umber,.47,.38);
    fore.beginPath();
    for(let i=0;i<30;i++) {
      const u=i/29;
      fore.moveTo(3,-5); fore.lineTo(8+u*18,-1-u*17);
      fore.moveTo(86-u*43,-68+u*56);
      fore.lineTo(79-u*44,-64+u*49);
    }
    line(fore,umber,.5,.45);
    // Foil spots on the distal rim. Pairs of eyelets mark each scallop.
    for(const [x,y,a] of [[89,-61,-.7],[84,-49,-.61],[79,-38,-.56],[72,-26,-.71],[63,-16,-.71],[51,-7,-.49],[38,-2,-.2]]) {
      fore.beginPath(); fore.ellipse(x,y,4.1,2.25,a,0,tau); fill(fore,cream,1);
      disc(fore,x+3.1,y+4,.98,saffron,1);
    }
    inlay(hind,'M1 -3 C29 -7 51 -13 65 0 Q62 8 64 12 Q57 16 58 22 Q50 25 52 31 Q43 32 44 43 C47 53 52 70 49 79 Q46 81 43 70 Q40 46 34 40 Q26 40 24 46 Q15 42 12 48 C5 44 2 25 1 -3Z',umber,cream,1.15);
    inlay(hind,'M3 0 Q28 -6 59 -4 C52 7 52 18 33 25 Q14 36 6 33 Z',pigment);
    inlay(hind,'M5 4 L51 -4 Q46 18 29 19 Q20 28 8 29Z',paper);
    hind.beginPath();
    for(let i=0;i<7;i++) {
      const a=.11+i*.205;
      hind.moveTo(3,0); hind.quadraticCurveTo(17+17*cos(a),11*sin(a),56*cos(a),33*sin(a));
    }
    line(hind,umber,1.45,1);
    hind.beginPath();
    for(let i=0;i<23;i++) {
      const a=.2+i*.054;
      hind.moveTo(44*cos(a),17*sin(a)); hind.lineTo(54*cos(a),24*sin(a));
    }
    line(hind,umber,.64,.65);
    inlay(hind,'M41 35 Q46 53 48 75 Q44 48 38 39 Z',saffron);
    for(const [x,y] of [[54,8],[49,17],[41,24],[31,29]]) {
      disc(hind,x,y,3.4,eye,1);
      ring(hind,x,y,3.55,cream,.91,1);
      disc(hind,x+3,y+6,1.7,paper,1);
    }
    disc(hind,17,35,7,'#ab4b26',1); ring(hind,17,35,7.4,cream,1.25,1);
    disc(hind,17,33,4,umber,1);disc(hind,15,32,1.7,cream,1);
    // A single miniature wing suffices for distant companions.
    const small=stamp(54,84,2.5,41);
    small.drawImage(hind.canvas,-2.5,-9,40,52);
    small.drawImage(fore.canvas,-2.5,-41,54,51);
    return [fore.canvas,hind.canvas,small.canvas];
  }

  function bloom() {
    const b=stamp(42,42,21,21);
    for(let j=0;j<7;j++) {
      b.rotate(tau/7);
      b.beginPath(); b.moveTo(0,0); b.bezierCurveTo(-14,-11,-3,-23,0,-17);
      b.bezierCurveTo(5,-20,11,-10,0,0);
      fill(b,j%2?cream:saffron,1);line(b,wood,1.17,.95);
      b.beginPath(); b.moveTo(0,0); b.lineTo(-2,-12); b.moveTo(0,0); b.lineTo(2,-10);
      line(b,brass,.95,1);
    }
    disc(b,0,0,6,wood,1);
    for(let j=0;j<9;j++) disc(b,4*cos(j*tau/9),4*sin(j*tau/9),1.1,saffron,1);
    disc(b,0,0,2,cream,1);
    return b.canvas;
  }

  // Topmost needle clusters in local pine space, following the wind load
  // in drawTidePine. Buds open from low spurs to the tip of each leader.
  const buds=[[45,288],[22,277],[69,275],[-75,226],[-48,238],[98,238],
    [-108,169],[-58,179],[52,199],[81,193],[121,178],[79,138],[114,112],[-127,128]];
  function canopy(c,s,right) {
    const {t,wind,tilt}=s;
    const start=right?73.42:67.58;
    const fade=span(t,start,start+2.28,89.3,95.6);
    if(!fade) return;
    const d=right?-1:1, h=right?.8736:.8064;
    const light=span(t,70.11,72.11,76.21,78.21)-span(t,77.21,79.21,83.53,85.53);
    const w=d*((.08+.14*wind)*sin(1.56*t)+.68*tilt+.14*light);
    c.save(); c.translate(right?1239:568,right?437:448); c.scale(d*h,h); c.globalAlpha=fade;
    for(let i=0;i<buds.length;i++) {
      const [x,y]=buds[i], z=y/300;
      const a=start+1.21*z+.66*frac(i*.618);
      const open=step(a,a+2.05,t);
      if(open<.02) continue;
      const dx=x+z*z*(48*w+4*sin(t*1.45-3*z))+1.4*z*sin(t*2+x*.035);
      const dy=-y+w*w*z*z*9-6-3*sin(i*381);
      const r=(i===0?15:9+4*sin(i*17.7))*open;
      c.save(); c.translate(dx,dy); c.rotate(.17*sin(t*1.3+i)+i*2);
      c.drawImage(petals,-r,-r,2*r,2*r);
      c.drawImage(petals,7,3,r,r);
      c.restore();
    }
    c.restore();
  }

  // Each bank keeps its own flight. The first call lifts from the ochre
  // flower above the falls. Its answer takes the high path over the breaker.
  // Time, position and apparent size are interpolated in song seconds.
  const routes=[
    [[70.11,604,211,.071],[72.31,551,156,.23],[74.95,427,113,.54],
     [77.21,306,165,.71],[80.56,228,271,.57],[84.53,320,309,.49],
     [88.07,414,242,.63],[91.88,356,363,.43],[93.22,376,390,.38],
     [94.39,427,358,.42],[97.88,504,150,.23],[101.36,643,89,.069]],
    [[77.21,1200,180,.067],[79.57,1270,121,.26],[82.67,1416,98,.56],
     [84.53,1520,159,.72],[86.95,1514,237,.67],[88.07,1471,269,.6],
     [91.88,1381,391,.39],[93.23,1420,362,.5],[94.39,1490,318,.52],
     [97.54,1546,168,.35],[101.36,1430,83,.088]]
  ];
  function path(r,t,k) {
    let i=0;
    while(i<r.length-2 && t>r[i+1][0]) i++;
    const a=r[max(0,i-1)],b=r[i],e=r[i+1],f=r[min(i+2,r.length-1)];
    const dt=e[0]-b[0], u=unit((t-b[0])/dt), v=1-u;
    const m=dt*(e[k]-a[k])/(e[0]-a[0]), n=dt*(f[k]-b[k])/(f[0]-b[0]);
    return b[k]+u*u*(3-2*u)*(e[k]-b[k])+u*v*(m*v-n*u);
  }

  function insect(c,t,bank,unfurl,index,pale) {
    const [fore,hind,small]=plates[pale];
    // Short runs of wing beats separated by long, still glides. Both wing
    // pairs rise together from two folded petals, then flex independently.
    const beat=t*(10.1+index*.31)+.65*sin(t*1.19+index)+index*2;
    const pulse=.12+.88*step(-.58,.87,cos(t*1.43+index*2.7+pale*1.5));
    const lift=mix(-1.27,(.79*sin(beat)-.26)*pulse+.09,unfurl);
    if(index) {
      for(const d of [-1,1]) {
        c.save();
        c.transform(d*cos(lift-.45*d*bank),.42*sin(lift),0,1,0,0);
        c.drawImage(small,-5,-82,108,168);
        c.restore();
      }
      c.fillStyle=umber;c.fillRect(-6,-20,12,48);
      return;
    }
    for(let pair=1;pair>=0;pair--) {
      const phase=pair?.38:0;
      const a=lift+phase*pulse*cos(beat)*unfurl;
      for(const d of [-1,1]) {
        // Project each side independently. The hindwing trails the downstroke.
        const width=cos(a-.5*d*bank*unfurl);
        c.save(); c.transform(d*width,.42*sin(a)+.09*d*bank,0,1,0,0);
        c.rotate(.07*sin(beat-phase)*unfurl+.105*a);
        if(pair) c.drawImage(hind,-5,-18,80,104);
        else c.drawImage(fore,-5,-82,108,102);
        c.restore();
      }
    }
    c.fillStyle=umber; c.strokeStyle=umber; c.lineWidth=1.25;
    c.beginPath(); c.ellipse(0,7,4.1,24,0,0,tau); c.fill();
    c.beginPath(); c.ellipse(0,-9,5.8,9,0,0,tau); c.fill();
    c.beginPath(); c.arc(0,-19,4.1,0,tau); c.fill();
    c.beginPath();
    for(const d of [-1,1]) {
      const x=d*(17+1.4*sin(t*5+d));
      c.moveTo(0,-20); c.quadraticCurveTo(d*7,-43,x,-46); c.lineTo(x+d*2,-47);
    }
    c.stroke();
    c.beginPath(); c.moveTo(-1,-15); c.lineTo(-1,-4);
    for(let j=2;j<26;j+=4) { c.moveTo(-2.7,j); c.lineTo(2.3,j+1); }
    c.strokeStyle=saffron; c.stroke();
  }
  // When the tails brush the water, the same motion travels out in pairs
  // of narrow ellipses, opening toward the viewer with the incoming swell.
  function echo(c,k,t) {
    const touch=k?91.88:93.22, x=k?1381:376;
    for(let i=0;i<3;i++) {
      const v=unit((t-touch+.15-i*.56)/4.65);
      if(v===0||v===1)continue;
      const y=421+15*v+2*sin(2*t);
      c.beginPath();c.ellipse(x+(k?-36:46)*v,y,9+87*v,2+13*v,0,.28,6.12);
      line(c,wood,2.9,.3*sin(PI*v));line(c,pearl,1.6,.89*sin(PI*v));
    }
  }
  return function drawGarden(c,s,q) {
    const {t}=s;
    if(t<=67.5||t>=101.5) return;
    if(!petals) petals=bloom();
    canopy(c,s,0); canopy(c,s,1);
    for(let k=0;k<2;k++) {
      const r=routes[k], start=r[0][0];
      if(t<=start) continue;
      if(!plates[k]) plates[k]=engrave(k);
      echo(c,k,t);
      for(let j=2;j>=0;j--) {
        const u=t-j*1.57, age=u-start;
        const a=step(0,1.12,age)*(1-step(96.38-j*.67,101.36-j*.68,t));
        if(!a)continue;
        const free=step(.1,2.5,age);
        const flit=u*(1.34+.11*j)+j*2.3;
        const dx=j?free*(25*cos(flit*.54)+42*cos(j*3.46+k)):0;
        const dy=free*(6*sin(flit)+3*cos(flit*1.31)+(j?21*sin(flit*.53)+19*sin(8*j):0));
        const x=path(r,u,1)+dx, y=path(r,u,2)+dy;
        const z=path(r,u,3), size=j?(.061+.092*z)*(1-.18*(j-1)):z;
        const drift=(path(r,u+.1,1)-path(r,u-.1,1))*.068;
        const bank=(.34*sin(flit*.74)+.11*cos(flit*1.17))*free;
        if(!j)wash(c,x,y,164*size,119*size,'#fff4c7',.32*a*size);
        c.save(); c.translate(x,y); c.rotate(.56*Math.tanh(drift)+bank*.61);
        c.scale(size,size*(.95-.056*cos(flit)));
        const open=step(.55,3.62,age);
        if(!j && open<1) {
          // The top two petals peel apart into the engraved forewings.
          for(const side of [-1,1]) {
            c.save();c.scale(side,1);c.rotate(open*.87);
            c.beginPath();c.moveTo(0,11);
            c.bezierCurveTo(-19,-28,15,-123,34,-90);
            c.bezierCurveTo(58,-66,36,-12,0,11);
            fill(c,k?cream:saffron,a*(1-open));line(c,wood,3.2,a*(1-open));
            c.beginPath();c.moveTo(0,11);c.lineTo(28,-79);line(c,umber,1.95,a*(1-open));
            c.restore();
          }
        }
        c.globalAlpha=a*(j?.71:.96)*step(.24,1.87,age);
        insect(c,u,bank,open,j,k);
        c.restore();
      }
    }
    c.globalAlpha=1;
  };
})();

// Second call • the surface of the ocean becomes the night sky.
// Offsets run from the knobbled rostrum to the fluke notch. The head leads,
// with a delayed travelling stroke down the caudal peduncle.
const drawWhale = (() => {
  const black='#192c39', blue='#304859', ice='#b6cbd0', shell='#f4ead1', gold='#ffda83';
  // seconds, snout x/y, pitch, projected length
  const poses=[
    [158.6,1568,531,.96,.48], [161.94,1464,317,.86,.62],
    [164.51,1267,148,.43,.76], [166.95,1025,100,.2,.88],
    [168.99,840,91,.04,.94], [172.15,585,130,-.12,.89],
    [174.73,466,194,-.39,.83], [176.24,427,265,-.71,.8],
    [179.76,396,431,-1.09,.75], [182.62,385,652,-1.37,.7],
    [185.56,371,876,-1.46,.62]
  ];
  function pose(t) {
    let i=0;
    while(i<poses.length-2 && poses[i+1][0]<t) i++;
    const a=poses[max(0,i-1)], b=poses[i], c=poses[i+1], d=poses[min(poses.length-1,i+2)];
    const dt=c[0]-b[0], u=unit((t-b[0])/dt);
    const value=k=>mix(b[k],c[k],u*u*(3-2*u))+u*(1-u)*dt*
      ((1-u)*(c[k]-a[k])/(c[0]-a[0])-u*(d[k]-b[k])/(d[0]-b[0]));
    const x=value(1), y=value(2), pitch=value(3), r=value(4);
    // Pitch compensates for the high kick of the far fluke at the
    // shallowest part of the arc, retaining a strip of sky along the top.
    const h=1.11*(t-163.2);
    const flex=32*sin(h-2.63)-8+5*sin(h*.55);
    const margin=y+r*(410*sin(pitch)+flex*cos(pitch)-104);
    return [x,y,pitch+(sqrt(margin*margin+45)-margin)/(820*r),r];
  }

  function whalebone(c,t,q) {
    // A rolling flexion travels back from the ribcage. The narrow keel
    // follows the same muscle motion as the skin and its engraved cuts.
    const stroke=1.11*(t-163.2), kick=sin(stroke-2.75);
    const lift=x=>{
      const z=max(0,(x-158)/245);
      return z*z*(35*sin(stroke-2.75*z)-8+5*sin(stroke*.55));
    };
    const move=(x,y)=>c.moveTo(x,y+lift(x));
    const curve=(x,y,u,v,a,b)=>c.bezierCurveTo(x,y+lift(x),u,v+lift(u),a,b+lift(a));
    const dot=(x,y,r,color,alpha)=>disc(c,x,y+lift(x),r,color,alpha);
    const mark=(x,y,u,v)=>{move(x,y); c.lineTo(u,v+lift(u));};
    const inked=(face,w=1.65)=>{
      c.closePath(); fill(c,face,1); line(c,shell,w+1.6,.68); line(c,black,w,1);
    };
    // Far pectoral is turned away from the viewer and shaded by the body.
    const roll=sin(stroke*.5+.3);
    c.save(); c.translate(124,31); c.rotate(-.17*roll);
    c.beginPath(); c.moveTo(-12,-5);
    c.bezierCurveTo(-21,19,-42,58,-35,90);
    c.bezierCurveTo(-14,77,8,34,22,-4); inked(blue);
    c.beginPath();
    for(let i=0;i<6;i++){
      c.moveTo(2+i*3,0); c.quadraticCurveTo(-31+i*5,53,-34,85);
    }
    line(c,ice,.94,.57); c.restore();

    // Flukes twist in perspective around the last vertebra. A tiny fork
    // separates the two scalloped trailing edges.
    const tail=lift(392);
    c.save(); c.translate(392,tail);
    c.rotate(Math.atan2(lift(400)-lift(384),16)*.75+.07*kick);
    c.scale(1,.69+.16*cos(stroke-1.1));
    c.beginPath(); c.moveTo(-15,-7);
    c.bezierCurveTo(-13,-19,17,-70,71,-81);
    c.bezierCurveTo(51,-65,49,-53,43,-32);
    c.bezierCurveTo(38,-16,34,-13,25,-2);
    c.lineTo(15,1); c.lineTo(25,4);
    c.bezierCurveTo(41,18,59,70,91,77);
    c.bezierCurveTo(64,81,4,56,-15,8);
    inked(blue);
    c.save(); c.clip();
    for(const d of [-1,1]) {
      c.beginPath();
      for(let i=0;i<16;i++) {
        c.moveTo(-12+2.71*i,d*3);
        c.quadraticCurveTo(26+i*.95,d*(73-3*i),d>0?89:69,d*81);
      }
      line(c,ice,.98,d<0?.41:.68);
      c.beginPath();
      for(let j=0;j<54;j++){
        const x=frac(j*.618)*87,y=frac(j*.357)*80*d;
        c.moveTo(x,y); c.lineTo(x+3,y-1.2*d);
      }
      line(c,shell,1.53,d<0?.52:.88);
    }
    c.restore(); c.restore();

    const coat=c.createLinearGradient(0,-51,0,55);
    coat.addColorStop(0,'#86a4af'); coat.addColorStop(.16,'#3c5767');
    coat.addColorStop(.46,'#203642'); coat.addColorStop(.77,'#42616d'); coat.addColorStop(1,ice);
    c.beginPath(); move(1,3);
    curve(1,-4,12,-7,29,-10); curve(36,-15,58,-16,76,-25);
    curve(87,-31,98,-30,111,-33); curve(117,-37,121,-38,132,-38);
    curve(162,-42,188,-56,243,-47);
    curve(268,-44,282,-41,293,-43);
    curve(302,-45,315,-58,332,-50);
    curve(321,-48,318,-38,321,-33);
    curve(346,-22,368,-16,390,-8);
    curve(398,-5,402,1,392,9);
    curve(358,16,322,21,287,33);
    curve(248,47,201,54,137,55);
    curve(82,55,40,42,16,26); curve(0,17,-4,10,1,3);
    inked(coat,2);
    c.save(); c.clip();
    // Directional hatching wraps the round shoulders and follows the flank.
    for(let group=0;group<2;group++) {
      c.beginPath();
      for(let i=0;i<88+50*q;i++) {
        const x=frac(i*.618034)*404;
        const d=group?1:-1;
        const y=-51+22*frac(i*.8758);
        move(x,y); curve(x+15*d,y+19,x+20*d,y+36,x+38*d,y+56);
      }
      line(c,group?black:ice,group?1.03:.77,group?.57:.26);
    }
    c.beginPath();
    for(let j=0;j<27;j++){
      const x=221+j*5.6;
      move(x,-38+j*.4); curve(x+6,-19,x+20,-7,x+45,0);
    }
    line(c,black,.99,.61);
    c.beginPath(); move(-1,3);
    curve(34,-8,69,4,117,14);
    curve(184,21,246,33,320,15);
    curve(280,41,191,72,132,60);
    curve(46,51,19,29,-1,24);
    fill(c,shell,1); line(c,black,2,.89);
    // Ventral grooves turn downward around the mandible before tapering
    // into the peduncle. Their convergence gives volume at phone scale.
    c.beginPath();
    for(let j=0;j<20;j++){
      const v=j/19, x=-3+103*v*v;
      move(x,3+11*v*v*v);
      curve(x+32,33-19*v,102+60*v,85-54*v,234+86*v,45-29*v);
    }
    line(c,blue,1.03,.88);
    c.beginPath();
    for(let j=0;j<67;j++) {
      const x=18+3.6*j;
      mark(x,40-9*sin(j*.13),x+14,61);
    }
    line(c,blue,.89,.52);
    c.beginPath(); move(4,3); curve(39,-8,80,6,112,12);
    line(c,black,4,.91); line(c,shell,1.6,.94);
    c.beginPath(); move(196,1); curve(284,-12,335,-6,394,1);
    line(c,ice,1,.6);
    // A star chart sewn into the back. The markings catch the light
    // independently as the animal rolls.
    c.beginPath();
    for(let j=0;j<60+62*q;j++){
      const x=10+frac(j*.618)*375, y=frac(j*.332938)*40-35+8*sin(j*7.1);
      mark(x,y,x+1+frac(j*.31)*2,y-.72);
    }
    line(c,shell,1.13,.72);
    const stars=[[87,-16],[122,-23],[164,-12],[201,-32],[238,-17],[269,-27],[293,-11],[343,-5],[378,0]];
    c.beginPath(); move(87,-16);
    for(let j=1;j<stars.length;j++){
      const [x,y]=stars[j];
      c.lineTo(x,y+lift(x));
    }
    line(c,gold,.96,.78);
    for(const [x,y] of stars){
      const r=3+2*sin(stroke*.83+x);
      dot(x,y,1.5,shell,1); spark(c,x,y+lift(x),r,gold,.96);
    }
    c.restore();
    for(let i=0;i<18;i++){
      const x=6+i*4.3, y=-5-x*.21+(i%2?6:1)+sin(i*1.53)*1.6;
      dot(x,y,1.94,black,1); dot(x-.6,y-.88,1.17,ice,.98);
    }
    c.beginPath(); move(98,7); curve(106,1,120,5,134,7);
    line(c,ice,.92,1);
    dot(113,9,4.3,ice,.97); dot(113,9,3.26,black,1); dot(112,8,1,pearl,1);

    // Near flipper. Unequal lobes along the leading edge distinguish
    // the humpback from the smooth, short fins of other baleen whales.
    const bank=.055+.164*roll-.143*span(t,166.5,168.2,169.52,171.3);
    c.save(); c.translate(143,7); c.rotate(bank); c.scale(1,.81+.11*sin(stroke*.49));
    c.beginPath(); c.moveTo(-5,9);
    c.bezierCurveTo(-12,29,6,39,23,52);
    for(let n=0;n<8;n++){
      const x=23+n*13, y=52+n*7;
      c.bezierCurveTo(x+3,y+7+n%3,x+9,y+7,x+13,y+7);
    }
    c.bezierCurveTo(150,114,161,120,172,116);
    c.bezierCurveTo(145,101,106,66,88,49);
    c.bezierCurveTo(52,16,35,18,16,3);
    c.bezierCurveTo(7,-3,-1,1,-5,9); inked('#a8bcc1');
    c.save(); c.clip();
    c.beginPath();c.moveTo(-8,3); c.bezierCurveTo(12,66,96,54,154,117);
    c.lineTo(191,112); c.lineTo(63,8); c.closePath(); fill(c,blue,.91);
    c.beginPath();
    for(let n=0;n<36;n++) {
      c.moveTo(3+n*.38,1);
      c.bezierCurveTo(21+n,69-n*1.4,78+n*.8,79-n,161,116);
    }
    line(c,shell,.92,.58);
    c.beginPath();
    for(let n=0;n<31;n++){
      const x=frac(n*.61803)*154, y=x*.55+21+17*sin(n*13);
      c.moveTo(x,y); c.lineTo(x+5,y+2.8);
    }
    line(c,black,1.33,.76);
    c.restore(); c.restore();
  }

  return function drawWhale(c,s,q) {
    const t=s.t;
    if(t<158.6 || t>185.56) return;
    const [x,y,angle,z]=pose(t);
    c.save();
    const dive=t>170.7;
    const surface=dive?433:419;
    const hit=dive?179.76:160.42;
    const alpha=span(t,158.74,162.6,181.5,185.53);
    const origin=dive?417:1532;
    c.lineCap=c.lineJoin='round';
    const splash=dive?span(t,178.33,180.31,181.42,185.5):span(t,158.9,161.94,163,166.46);
    wash(c,x+z*cos(angle)*177,y+z*sin(angle)*177,321,111,'#a9dfef',.33*alpha);
    c.save();
    // Both passes are cut by the actual water plane.
    c.beginPath(); c.moveTo(0,0); c.lineTo(W,0);
    for(let u=1820;u>=-8;u-=8) c.lineTo(u,surface+3*sin(u*.082-t*2.6)+1.3*sin(u*.39+t));
    c.closePath(); c.clip();
    // Star grains trail the exact earlier path of the tailstock. Diffusion
    // fans the two streams apart as the eddies decay behind the whale.
    const w=span(t,161.94,167,177.55,181.64);
    if(w>.001) {
      for(let j=0;j<33+18*q;j++) {
        const u=frac(j*.618034+t*.21), age=u*3.68;
        const [px,py,a,r]=pose(t-age);
        const h=1.11*(t-age-163.2);
        const d=32*sin(h-2.63)-8+5*sin(h*.55);
        const ox=px+r*(409*cos(a)-d*sin(a))+17*sin(j*34+u*3)*u;
        const oy=py+r*(409*sin(a)+d*cos(a))+u*(66*sin(j*8.57)+43*u);
        const opacity=w*sin(u*PI);
        if(j%6) disc(c,ox,oy,1.1+.93*sin(j*3),j%3?shell:gold,.85*opacity);
        else spark(c,ox,oy,3+1.8*cos(j*4+t*2),gold,opacity);
      }
    }
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(z,z);
    whalebone(c,t,q); c.restore();
    c.restore();
    if(splash>.001) {
      c.beginPath();
      for(let i=0;i<57+65*q;i++){
        const age=frac((t-hit)*.54+i*.61803), w=sin(i*73.13);
        const dx=origin+125*age*w+57*cos(i*12.8);
        const dy=surface-4*age*(1-age)*(23+96*frac(i*.417))*splash;
        c.moveTo(dx,dy); c.lineTo(dx+3*w,dy-5*(1-2*age));
      }
      line(c,shell,2.3,splash*.92);
      for(let j=0;j<5;j++){
        const v=frac(.29*(t-hit)+j*.2);
        c.beginPath(); c.ellipse(origin,surface+4,21+160*v,3+18*v,0,0,tau);
        line(c,shell,2.2,(1-v)*splash);
      }
    }
    c.restore();
  };
})();

// The last call opens a pair of wings at the rim of the instrument. Store
// just the engraving of each vane. Shoulder, wrist and every quill are posed
// separately, with the long tips following the shoulder through each stroke.
const drawWings=(()=>{
  let plate, prepared=0;
  // Top, width and height of each row in the engraving.
  const rows=[[0,408,123],[123,408,123],[246,408,123],[369,218,104],[473,124,84],[557,124,84]];
  // Cut each feather close to its projected size, to give its barbs
  // crisp edges at every angle without filtering a large bitmap.
  function cutPlate(count){
    if(!plate){
      plate=document.createElement('canvas');
      plate.width=408; plate.height=641;
    }
    const g=plate.getContext('2d');
    while(prepared<count){
      const i=prepared++, [top,w,h]=rows[i];
      g.save(); g.translate(0,top);g.scale(w/540,h/146);g.translate(9,38);
      const sweep=[45,31,18,10,6,9][i];
      const broad=i>2, giltEdge=i===5;
      const edge=(u)=>4*u*(1-u)*sweep;
      const width=(u)=>broad?Math.pow(sin(u*PI),.46)*(.68+.76*u):
        Math.pow(sin(u*PI),.71)*(1.37-.72*u);
      function profile(a,b) {
        g.beginPath();
        for(let j=0;j<=100;j++){
          const u=j*.01;
          g.lineTo(520*u,edge(u)-width(u)*a);
        }
        for(let j=100;j>=0;j--){
          const u=j*.01;
          const nick=((j===77-i || j===89-2*i || j===52+i)? .64:1);
          g.lineTo(520*u-(1-nick)*29,edge(u)+width(u)*b*nick);
        }
        g.closePath();
      }
      function paintVane(a,b,col){
        profile(a,b);g.fillStyle=col;g.fill();
      }
      paintVane(31,47,giltEdge?'#ffe7a6':'#fffbeb');
      g.lineJoin='round';
      g.strokeStyle='#483323';g.lineWidth=broad?4.3:2.8;g.stroke();
      g.save();g.clip();
      paintVane(1,47,giltEdge?'#c28b49':'#d4bb91');
      paintVane(1,39,giltEdge?'#e8b557':'#e7c18a');
      paintVane(29,26,giltEdge?'#f4d492':'#f3ddad');
      paintVane(giltEdge?11:26,giltEdge?3:9,giltEdge?'#ffebb3':'#fffaf0');
      // A chevron in the shadow of the preceding row.
      if(i>=3){
        g.beginPath();g.moveTo(372,-43);g.lineTo(448,12);
        g.lineTo(379,68);g.lineTo(333,68);g.lineTo(401,12);g.lineTo(323,-43);
        g.fillStyle=giltEdge?'#8e4b2159':'#b586462d';g.fill();
      }
      // Short barbules curve toward the tip. Stagger the nicks between
      // adjacent flights and deepen the hatching on the shadowed web.
      for(let j=0;j<4;j++){
        g.beginPath();
        const n=(broad?37:78)+(j===1?10:0);
        for(let k=1;k<n;k++){
          const u=(k+.29*sin(5*k+i))/n;
          const x=520*u, y=edge(u), v=sin(17*k+8*i), w=width(u);
          const rise=[-34,53,27,-22][j]*w;
          const x0=x+(j>=2?22:3)+v*4;
          g.moveTo(x0,y+rise*(j>1?.64:.1));
          g.quadraticCurveTo(x+21+v*8,y+rise*.48,x+50+13*v,y+rise);
        }
        g.strokeStyle=['#a48457','#705033','#fff9e5','#fffefd'][j];
        g.globalAlpha=[.44,.58,.94,1][j];
        g.lineWidth=(broad?2.3:1.23)*(j>1?1.3:1);g.stroke();
      }
      g.restore();
      g.beginPath(); g.moveTo(0,0);g.quadraticCurveTo(260,2*sweep,520,0);
      g.strokeStyle='#886437';g.lineWidth=broad?4.8:3;g.stroke();
      g.beginPath(); g.moveTo(0,-2);g.quadraticCurveTo(260,2*sweep-3,513,-1);
      g.strokeStyle='#fffef1';g.lineWidth=broad?3.1:2;g.stroke();
      g.restore();
    }
  }
  function feather(c,i,x,y,dx,dy,w,a){
    if(a<.005) return;
    const length=Math.hypot(dx,dy);
    if(length<.1) return;
    const m=w/(78*length);
    c.save();c.globalAlpha=unit(a);
    c.transform(dx/520,dy/520,-dy*m,dx*m,x,y);
    const [top,width,height]=rows[i];
    c.drawImage(plate,0,top,width,height,-9,-38,540,146);
    c.restore();
  }
  return function drawWings(c,s,q){
    const t=s.t;
    if(t<228 || t>=263.5) return;
    // Warm one row at a time during the held note. Direct seeks finish
    // all remaining rows before posing the first visible frame.
    if(prepared<rows.length) cutPlate(t<=228.94?prepared+1:rows.length);
    if(t<=228.94) return;
    // Two gliding strokes between the sung answers. The shoulder dips ahead
    // of the long flights, which catch the rising air at "bends me free".
    function beat(v){
      return .68*span(v,240.05,243.45,243.72,247.38)+
        .51*span(v,247.38,250.94,251.18,254.73)+
        .94*span(v,254.73,257.05,257.34,261.82);
    }
    for(const d of [-1,1]) {
      c.save(); c.translate(X+182*d,Y); c.scale(d,1);
      const hinge=t+.11*d*sin((t-240.05)*.59);
      const hint=step(228.94,232.88,t);
      const open=step(229.36,240.05,hinge);
      const lift=step(232.88,240.05,hinge);
      const close=step(257.05,262.64,hinge);
      const flex=beat(hinge+.28), tips=beat(hinge-.16);
      const spread=.07+.11*hint+.82*open-.24*close;
      const scale=.13+.27*hint+.6*open-.28*close;
      const alpha=hint*(1-step(255.84,262.25,hinge));
      const bank=.018*sin(hinge*1.09)+.009*d;
      const attach=step(228.94,234.58,hinge);
      function project(x,y) {
        const u=x/550;
        const angle=bank+.21*flex+.32*tips*u+.27*(1-lift)-.12*close;
        const a=x*spread,b=y*scale*(.88+.12*lift)*(1-.24*tips);
        return [a*cos(angle)-b*sin(angle),a*sin(angle)+b*cos(angle)-36*sin(u*PI)*flex];
      }
      // Each quill rolls open around its own shaft. New vanes emerge along
      // the growing leading edge, then open in order from elbow to tip.
      function vane(i,x,y,tx,ty,width,start,duration){
        const g=step(start,start+duration,hinge);
        const a=alpha*g*(1-step(255.32+2.85*(1-tx/555),261.52,hinge));
        if(a<.005)return;
        const [x0,y0]=project(x*attach,y*attach);
        const [x1,y1]=project(tx,ty);
        const dx=x1-x0,dy=y1-y0;
        const length=.16+.84*g, fold=(i<3?.29:.57)*(1-g);
        const b=length*cos(fold),h=length*sin(fold);
        feather(c,i,x0,y0,dx*b-dy*h,dx*h+dy*b,width*scale*(.14+.86*g),a);
      }
      if(alpha>.002) {
        const [lx,ly]=project(224,-42);
        wash(c,lx,ly,320*spread,170*scale,'#ffdf8e',.45*alpha);
        // The primaries open like fingers, each attached to the hand wing.
        // The shorter secondaries follow the curve of the forearm.
        for(let j=0;j<=12;j++) {
          const u=j/12;
          const tx=264+290*sin(u*1.4);
          const ty=52-252*(.27*u+.73*u*u)+6*sin(hinge*1.14-5*u)
            +3*cos(j*4.3)+sin(t*.77+j*1.57)*5*u;
          vane(j>9?0:j>6?1:j>2?2:3,130+96*u,-58-53*u,tx,ty,
            53-12*u,231.48+3.73*u,4.84);
        }
        for(let j=9;j>=0;j--) {
          const u=j/10;
          vane(3,8+125*u,-59*u,42+226*u,56+38*sin(u*2.9)-16*u+4*sin(j*7),44,229.89+2.9*u,4.12);
        }
        // Two shingled rows of coverts bind the long flights to the wrist.
        for(let row=0;row<2;row++) {
          const count=row?15:17;
          for(let j=count;j>=0;j--) {
            const u=j/count;
            const x=3+192*u, y=-116*u*u-19*sin(3.6*u);
            const dx=(row?24:30)+(row?37:125)*u;
            const dy=(row?37:57)+(row?12:20)*sin(5*u)-(row?32:55)*u*u+4*sin(j*2.41);
            vane(row?5:4,x,y,x+dx,y+dy,row?28:39,228.94+3.82*u+(row?0:.62),3.05);
          }
        }
        // A bright leading edge catches the light as the wrist turns.
        c.beginPath();
        for(let i=0;i<=26;i++) {
          const u=i/26*attach; const [x,y]=project((2+196*u)*attach,(-116*u*u-19*sin(u*3.6))*attach);
          c.lineTo(x,y);
        }
        const glint=alpha*attach*(1-step(256.68,260.74,t));
        line(c,ink,4*scale,glint*.92);
        line(c,cream,2.4*scale,glint);
        const gleam=frac((hinge-234.58)/5.47);
        if(glint>.01) {
          const u=gleam*attach, [x,y]=project((2+196*u)*attach,(-116*u*u-19*sin(u*3.6))*attach);
          spark(c,x,y,6+4*s.air,pearl,glint*sin(PI*gleam));
        }
        ring(c,0,0,10*scale,ink,1.3,alpha);
        disc(c,0,0,8*scale,cream,alpha);
        disc(c,0,0,5*scale,gilt,alpha);
        spark(c,0,0,(8+4*s.air)*scale,pearl,alpha);
      }
      if(t>254.73) {
        // A few barbs slip free at the bend in the tide. The same downdraft
        // lifts them back toward the mountains during the acoustic return.
        for(let j=1;j<=7;j++){
          const k=j+1.37*d;
          const birth=254.73+3.49*frac(.61803*k);
          const u=unit((t-birth)/(5.27+.76*frac(k*.374)));
          const a=span(u,0,.24,.67,1)*(1-step(261.34,263.5,t));
          if(a<.005)continue;
          const lane=frac(.733*k), slip=sin(PI*u);
          const [x0,y0]=project(76+362*lane,53-97*lane*lane);
          const x=x0+(166+107*frac(k*.227))*u+42*slip*sin(6*u+k);
          const y=y0+183*u-(245+139*frac(k*.547))*u*u+29*slip*sin(7*u+k);
          const b=.26+2.3*u+.84*sin(k+u*5);
          const w=32+38*frac(k*.672);
          feather(c,j%3,x,y,w*cos(b),w*sin(b),.23*w*(.41+.59*abs(cos(7*u+k))),a);
          if(j%2)spark(c,x-5,y+8,4+sin(k+t),pearl,a*.68);
        }
      }
      c.restore();
    }
  };
})();

function paint(c,t,q) {
  const s=score(t);
  c.clearRect(0,0,W,H);
  c.lineCap=c.lineJoin='round';
  atmosphere(c,s,q);
  sky(c,s,q);
  drawRidge(c,s.flow,q,s.rise,s.sun,s.night,s.shadow);
  headland(c,s,q);
  dial(c,s,q);
  water(c,s,q);
  riverLace(c,s,q);
  seaRelief(c,s,q);
  drawBreaker(c,s.flow,q,s.swell,s.wind);
  foreshore(c,s,q);
  undergrowth(c,s,q);
  tidemark(c,s,q);
  forest(c,s,q);
  inkStory(c,s,q);
  passage(c,s,q);
  bridge(c,s,q);
  if(t>67.5 && t<101.5) drawGarden(c,s,q);
  if(t>158 && t<185.7) drawWhale(c,s,q);
  if(t>228 && t<263.5) drawWings(c,s,q);
  c.globalAlpha=1;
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
  let cadence=0, limit=1440, stable=0;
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
      lastTime=lastDraw=-1;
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
    const alpha=exposure(t);
    if(alpha<1 || canvas.style.opacity!=='1') canvas.style.opacity=String(alpha);
    // Steer by both draw cost and delivered frame times. Don't count an
    // interrupted network connection or a seek as a slow graphics device.
    if(playing && lastTime>=0 && t>lastTime && t-lastTime<.12 && now-lastDraw<120) {
      cost+=performance.now()-start;
      frameCost+=now-lastDraw;
      if(++samples===24) {
        const ms=cost/samples, interval=frameCost/samples;
        // Recover after a difficult passage. Require sustained headroom
        // before increasing detail so a single short frame cannot cause a jump.
        if(cadence) {
          if(ms<8 && interval<37 && ++stable>=3) {
            cadence=stable=0;
          } else if(ms>=8 || interval>=37) stable=0;
        } else if(interval>20 && canvas.width>900) {
          limit=canvas.width>1200?1160:canvas.width>1020?996:896;
          resizing=true;
          stable=0;
        } else if(ms>8 || interval>21) {
          quality=max(.25,quality-.25);
          if(ms>13 || interval>31) cadence=30;
          stable=0;
        } else if(ms<5 && interval<17.6) {
          if(++stable>=4) {
            quality=min(1,quality+.25);
            stable=0;
          }
        } else stable=0;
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

