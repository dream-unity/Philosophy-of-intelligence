// True Nature • a moving copperplate. All distances are in the original
// engraving's coordinates. The clock is the media position, never frame count.
(() => {
'use strict';
const W = 1819, H = 676, X = 909, Y = 252;
const {sin,cos,PI,abs,min,max,sqrt,floor} = Math;
const tau = PI*2;
const ink = '#463424', wood = '#665742', gilt = '#948672', cream = '#feefd8', pearl = '#fffdf2';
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
  return .37*t+.21*ramp(0,16.86)+.14*ramp(38,55)-.22*ramp(86,107)
    +.18*ramp(129,158)-.20*ramp(179,194)+.20*ramp(204,233)-.42*ramp(251,274);
}
function score(t) {
  const at=(a,b,c,d)=>span(t,a,b,c,d);
  const section=t<105?0:t<192?1:2;
  const [open,echo,sea,trees,call,reply,reopen,answer,bend,free,end] = refrains[section];
  const coda=at(261.56,265.15,273.69,276.55);
  const power=section===2?.47+.53*step(228.94,240.05,t):1;
  const chorus=at(open-1.4,echo+1.76,free,end+1)*power;
  const growth=at(61.96,70.93,94.39,99.3);
  const tilt=at(bend-.78,free+.4,free+.67,free+4.02);
  const storm=at(19.9,24.63,25.21,31.23);
  const flood=at(194.33,198.08,199.12,204.74);
  const rise=max(at(40.75,46.78,50.89,58.8),at(132.94,138.25,142,151.55),flood);
  const moon=at(100.94,108.6,116.05,128.4);
  const glass=at(108.48,112.59,115.8,122.9);
  const dusk=at(90.6,111.4,116.3,136.66);
  const ember=at(207,211.9,216.64,222.45);
  const shadow=at(113.58,118.75,119.32,125.9);
  // Only the density of the engraving changes. Carry the same paper and
  // cliff inks from the opening into the moonlight and final refrain.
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
  const sun=unit(.13*step(0,8,t)+.35*at(0,13.11,16.86,25.1)+.31*at(23.5,30.78,32.5,39.3)
    +.35*at(34.15,42.9,43.2,50.89)+.65*shine+.7*chorus+.42*coda+.17*ember)*(1-.84*oceanSky);
  return {t,flow:current(t),flight,oceanSky,dawn,section,open,echo,sea,trees,call,reply,reopen,answer,bend,free,end,
    coda,chorus,growth,tilt,storm,flood,rise,
    moon,glass,dusk,night,ember,shadow,shine,bass,air,breath,spray,swell,sun,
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

// Share unit gradients across the score, scaling their axes at paint time.
// This replaces one 192 px bitmap per ink colour.
let palette;
const washes=new Map();
function wash(c,x,y,w,h,color,alpha) {
  if (alpha<.002) return;
  let light=washes.get(color);
  if (!light) {
    if(!palette) palette=document.createElement('canvas').getContext('2d');
    light=palette.createRadialGradient(0,0,0,0,0,1);
    for (const [distance,value] of [[0,'ff'],[.24,'c0'],[.55,'54'],[.83,'10'],[1,'00']]) {
      light.addColorStop(distance,color+value);
    }
    washes.set(color,light);
  }
  c.globalAlpha=unit(alpha);c.save();c.translate(x,y);c.scale(w,h);
  c.fillStyle=light;c.fillRect(-1,-1,2,2);
  c.restore();
}
let haze;
function atmosphere(c,s,q) {
  const {t,storm,night,sun,shine,bass,chorus,ember,shadow}=s;
  const dawnLight=1-.68*s.flight;
  if(night>.001) {
    // Let the warm sea and engraved detail show through the stippled night sky.
    const tint=c.createLinearGradient(0,0,0,598);
    tint.addColorStop(0,'#554832'); tint.addColorStop(.49,'#756752');
    tint.addColorStop(.73,'#665742b5'); tint.addColorStop(1,'#75675200');
    c.fillStyle=tint; c.globalAlpha=.32*night;
    c.fillRect(0,0,W,599);
  }
  // Charcoal twilight follows the second verse only, fading into the
  // parchment above the player. The horizon holds the last pale light.
  if(s.dusk>0) {
    const shade=c.createLinearGradient(0,0,0,595);
    shade.addColorStop(0,'#211c18');
    shade.addColorStop(.28,'#372e26ee');
    shade.addColorStop(.47,'#514334aa');
    shade.addColorStop(.68,'#332c25c9');
    shade.addColorStop(1,'#332c2500');
    c.fillStyle=shade;c.globalAlpha=.79*s.dusk;
    c.fillRect(0,0,W,595);
  }
  // Only these broad, soft gradients share a small surface. Composite once
  // over the moving coast and keep every etched line on the main canvas.
  if(sun+shine+ember+storm+shadow>.005) {
    if(!haze) {
      const sheet=document.createElement('canvas');
      sheet.width=192;sheet.height=72;
      haze=sheet.getContext('2d');
      haze.scale(sheet.width/W,sheet.height/H);
    }
    haze.clearRect(0,0,W,H);
    if(storm+shadow>.001) {
      wash(haze,140,126,933,546,'#b5a690',.17*storm+.11*shadow);
      wash(haze,1425,56,773,463,'#efe3ce',.22*storm);
    }
    wash(haze,370+580*step(0,56,t),55,820,355,'#c5b6a0',.29*sun);
    wash(haze,1530,25,770,420,'#948672',.21*sun+.24*ember);
    wash(haze,X,Y,600,337,'#e5d7bf',dawnLight*.23*sun+.11*shine);
    wash(haze,X,150,388,268,'#feefd8',dawnLight*.13*sun+.3*shine);
    c.globalAlpha=1;
    c.drawImage(haze.canvas,0,0,W,H);
  }
  // Rays fan out from the opening through the copperplate sky. Accent the gold
  // linework with the music, keeping the broad washes slow and continuous.
  const strength=(.17*sun+.3*shine+.23*s.dawn)*(1-.8*s.oceanSky)*(1-.77*s.flight);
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

// The cut plates are independent of playback position. Warm a single
// piece in a free slice before its cue. A seek can always cut it on demand.
const platesAhead=[];
function prepareAt(time,cut){platesAhead.push({time,cut,done:false});}
function prepareNext(t){
  const task=platesAhead.find(p=>!p.done && p.time>t && p.time<=t+18);
  if(!task)return;
  task.done=true;
  task.cut();
}

// Light moves over the cut lines while the rivulets accelerate over the lip.
const drawRidge = (() => {
  const {sin, cos, floor, PI} = Math;
  const frac = n => n - floor(n);
  let cuts, cloud, lastPhase, lastQuality, lastInk, lastDensity;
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
    const rock=document.createElement('canvas');
    rock.width=740; rock.height=430;
    const g=rock.getContext('2d');
    g.lineWidth=.85;g.strokeStyle='#49372d';
    g.lineCap=g.lineJoin='round';g.stroke(seams);
    return {ridge, snow, rock};
  }
  return function drawRidge(ctx,t,quality,rise,sun,night,shadow) {
    ctx.save();
    const opacity=ctx.globalAlpha;
    const tint = (r,g,b) => 'rgb('+r+','+Math.round(g+night*(242-g))+','+Math.round(b+night*(223-b))+')';
    const silk = tint(255,247,221);
    if (typeof Path2D !== 'undefined') {
      if (!cuts) cuts=engrave();
      const slide=260+320*sin(t*.299)+135*sin(t*.514);
      const light=ctx.createLinearGradient(slide-185,0,slide+185,154);
      light.addColorStop(0,'#e5d7bf00');
      light.addColorStop(.45,tint(255,239,186));
      light.addColorStop(1,'#e5d7bf00');
      ctx.globalAlpha=opacity*(.19+.22*sun)*(1-.59*night);
      ctx.fillStyle=light;
      ctx.fill(cuts.ridge);
      for(const face of cuts.snow) {
        const f=Math.max(0,1-Math.abs(face.mid-slide+12)/209);
        if(f<.006)continue;
        ctx.globalAlpha=opacity*.8*f;
        ctx.drawImage(face.stamp,face.x0,face.y0);
      }
      ctx.globalAlpha=opacity*(.26+.13*shadow);
      ctx.drawImage(cuts.rock,0,0);
      const p=frac(.12*t+.32);
      const veil=ctx.createLinearGradient(0,-78,-75,262);
      veil.addColorStop(Math.max(0,p-.39),'#46392500');
      veil.addColorStop(p,'#372b18');
      veil.addColorStop(Math.min(1,p+.45),'#46392500');
      ctx.fillStyle=veil;
      ctx.globalAlpha=opacity*(.085+.11*night+.19*shadow)*sin(p*PI);
      ctx.fill(cuts.ridge);
    }
    // Bank position, tilt and opacity are continuous. The shared filaments
    // drift internally by <= 1.04 engraving units/s. Reuse a single cut
    // of them until their maximum drift approaches 1/8 of a source pixel.
    const phase=Math.round(t*8)/8, density=Math.round(255*(.13+.07*rise));
    if(!cloud) {
      const tile=document.createElement('canvas');
      tile.width=364;tile.height=48;
      cloud=tile.getContext('2d');
      cloud.translate(130,24);
      cloud.lineCap=cloud.lineJoin='round';
    }
    if(phase!==lastPhase || quality!==lastQuality || lastInk!==silk || lastDensity!==density) {
      lastPhase=phase;
      lastQuality=quality; lastInk=silk; lastDensity=density;
      cloud.clearRect(-130,-24,364,48);
      const mist=cloud.createLinearGradient(-126,0,230,0);
      mist.addColorStop(0,'#fffbef00'); mist.addColorStop(.5,silk); mist.addColorStop(1,'#fffbef00');
      cloud.beginPath();
      for(let j=0;j<11+quality*9;j++) {
        const z=j*3, a=sin(z)*57, b=sin(j*37.3)*11+2*cos(z+phase*.52);
        cloud.moveTo(-114+a,b);
        cloud.bezierCurveTo(-66+a,b+5,20+a,b-6,67+a,b);
        cloud.quadraticCurveTo(141+a,b+6,185+a,b);
      }
      cloud.strokeStyle=mist;
      cloud.globalAlpha=density/255;
      cloud.lineWidth=5;cloud.stroke();
      cloud.globalAlpha=.29;
      cloud.lineWidth=.8;cloud.stroke();
    }
    for(let k=0;k<3;k++) {
      const p=frac(t*(.055+k*.007)+.41*k);
      const x=[18,409,-50][k]+135*p, y=[154,196,273][k]+23*p+6*sin(t*.63+k);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate([.293,.223,.22][k]);
      ctx.globalAlpha=opacity*sin(p*PI);
      ctx.drawImage(cloud.canvas,-130,-24);
      ctx.restore();
    }
    ctx.restore();
  };
})();

// Flight in the coordinates of the coastal engraving. Every pose and the
// history of each trailing stroke can be reconstructed from one media time.
function drawGulls(ctx, t, quality) {
  const passage = t >= 25.95 && t < 38.55 ? 0 : t >= 256.45 && t < 267.47 ? 256.45 : -1;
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
      const p=s/9.5;
      return [535+1200*p,311-244*p+55*sin(6*p)+j*19+10*sin(6*p+j)];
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
    paint('#b5a690');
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
    const duration=passage ? 9.8 : 9;
    if (s<=0 || s>=duration) continue;
    const opacity=base*ease(s/1.85)*ease((duration-s)/1.91)*(j ? .82 : .98);
    const [x,y]=position(s,j);
    ctx.save();
    ctx.globalAlpha=opacity;
    if (!passage && j!==2 && s<8.75) arc(s,j,opacity*ease((8.75-s)/1.8)*(j ? .72 : 1));
    ctx.globalAlpha=opacity;
    ctx.translate(x,y);
    const span=passage ? (69-j*8)*(1-.59*s/duration) : curve(s,2)*[1,.52,.36][j];
    const phase=(s*(passage ? 7.26 : 7.88)+j*3.4)+.45*sin(s*4+j);
    const power=.14+.84*ease(.46+.65*sin(2.1*s+j*1.3+2));
    ctx.rotate(passage ? -.17*cos(.4*s) : -.45*curve(s,3));
    if (passage) ctx.scale(-1,1);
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
          c.strokeStyle=layer ? ['#948672','#a59681','#c5b6a0','#e5d7bf'][row] : '#392f23';
          c.lineWidth=layer?.57:1.45;
          c.stroke();
        }
      }
      c.restore();
    }
  }
  prepareAt(62,()=>{if(!leaves)cutNeedles();});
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
    ctx.strokeStyle='#a59681'; ctx.lineWidth=.89; ctx.stroke(grain);
    ctx.strokeStyle='#efe3ce'; ctx.lineWidth=1.11; ctx.stroke(light);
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

// The print has one moon. Its position drives both the sky and the water.
function moonPosition(t) {
  return 1448-180*step(104,122,t);
}
let lunarPlate;
function engraveMoon() {
  if(lunarPlate)return lunarPlate;
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=168;
  const g=sheet.getContext('2d');
  g.translate(84,84);g.scale(2,2);
  g.beginPath();g.arc(0,0,39,0,tau);g.clip();
  const light=g.createRadialGradient(-12,-12,4,0,0,40);
  light.addColorStop(0,pearl); light.addColorStop(.72,'#f9efd9');
  light.addColorStop(.94,'#e6d7ba');light.addColorStop(1,'#baaa90');
  g.fillStyle=light;g.fillRect(-40,-40,80,80);
  // Broken stipple in the lunar plains, fixed in place even when seeking.
  for(const [x,y,r,h] of [[-25,-3,10,17],[-12,-14,12,11],[-8,8,9,7],
    [4,-5,6,8],[12,-13,7,7],[18,-3,10,7],[23,5,6,5],[29,-10,4,5]]){
    for(let i=0;i<240;i++){
      const a=i*2.4,d=sqrt(i/240)*(1+.19*sin(3*a+x)+.15*cos(7*a));
      const u=x+r*d*cos(a),v=y+h*d*sin(a);
      g.beginPath();g.moveTo(u,v);g.lineTo(u+1.8,v-.75);
      line(g,wood,.35+.68*frac(i*.39),.12+.22*frac(i*.843));
    }
  }
  for(let i=1;i<86;i++){
    const a=i*2.4,d=38*sqrt(frac(i*.716)),r=.45+1.75*frac(i*.318)**4;
    const x=d*cos(a),y=d*sin(a);
    ring(g,x,y,r,wood,.65,.48,PI,1.8*PI);
    ring(g,x,y,r,pearl,.8,.96,0,.8*PI);
  }
  for(let i=0;i<19;i++){
    g.beginPath();g.moveTo(-7,22);g.lineTo(-7+26*cos(i*2.4),22+26*sin(i*2.4));
    line(g,pearl,.54,.55);
  }
  disc(g,-7,22,1.9,pearl,1);
  lunarPlate=sheet;
  return sheet;
}
prepareAt(100.94,engraveMoon);

// Choppy crests travel toward the observer, foreshortened at the far shore.
// The higher the tide, the farther it climbs over the base of the instrument.
function water(c,s,q) {
  const {flow:t,air,night,moon,swell,breath,rise,shine,sun,mirror,flood,chorus,coda}=s;
  const high=391-62*rise-19*breath-21*flood;
  const amplitude=3+12*swell;
  const path=max(shine,mirror*.58,chorus*.67,coda*.52,s.star*.74);
  const approach=span(s.t,49.08,51.72,52,56.24);
  const moonX=moonPosition(s.t);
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
  const hue=.21*step(0,13.11,s.t)+.42*rise+.19*breath;
  wash(c,X,high+12,573,166,'#857762',hue*(1-night));
  wash(c,X,high+12,573,166,'#857762',hue*night);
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
    for(let i=0;i<27+31*q;i++) {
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
      [.28,.26,.46,.71,.42][j]*(.35*step(0,13.11,s.t)+.75*swell+.5*rise));
  }
  if (path>.01) {
    const reach=1-.73*approach;
    wash(c,X,high+41,127+47*path,107,'#e5d7bf',path*.65);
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
    wash(c,moonX,ly,162,151,cream,.27*moon);
    wash(c,moonX,ly,70,70,pearl,.46*moon);
    c.globalAlpha=moon;
    c.drawImage(engraveMoon(),moonX-42,ly-42,84,84);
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
    c.lineTo(-5,480); c.closePath(); fill(c,'#857762',rail); line(c,ink,2,rail);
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
  const mx=moonPosition(t);
  const curl=span(t,107.1,111.63,113.41,119.8);
  const shadows=span(t,113.2,117.9,120.2,126.7);
  const reach=.35*step(101.2,108.37,t)+.65*step(105.1,112.59,t);
  const tail=.975*step(114.3,126.9,t);
  const dx=8*sin(t*.79), my=422+3*sin(.72*t);
  c.save();
  // Split the image of the lunar disc into wavelets. The edges pass
  // independently through the shear of each successive line of water.
  if(s.moon>0) {
    wash(c,mx,my,87,70,cream,.37*s.moon);
    for(let i=0;i<34;i++){
      const u=i/34,y=383+110*u+sin(t+3*i);
      const x=mx+(7+21*u)*sin(i*2.4+t*.83);
      const w=(5+22*u)*(.64+.35*sin(i+t*1.6));
      c.beginPath();c.moveTo(x-w,y);c.lineTo(x+w,y);
      line(c,pearl,.85+u,s.moon*.62*(1-u*u));
    }
    for(let j=0;j<2;j++) {
      c.beginPath();
      for(let i=j;i<21;i+=2) {
        const z=i*.1-1, b=31*sqrt(1-z*z);
        const x=mx+8*sin(t*.92-2*i)+dx*z;
        const y=my+z*14+sin(i+t);
        c.moveTo(x-b,y);
        c.quadraticCurveTo(x,y+1.6*sin(i-t),x+b,y);
      }
      line(c,j?pearl:'#efe3ce',j?2.1:1.07,s.moon*(j?.94:.72));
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
      x=mix(mx-48,165,f)+drift*31*sin(10*v-.32*t);
      const tone=sin(v*13-.59*t);
      y=mix(my+34,485,v*v)+drift*(17*tone-12*sin(v*7)+8*cos(5*v+.52*t));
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
        line(c,'#554832',6.6,.29*a);
        line(c,'#efe3ce',4.4,.39*a);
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
  const opening=span(t,0,13.11,13.11,24.05);
  const stone=span(t,27.02,32.33,35.1,44.94);
  const wild=span(t,194.33,199.87,202.8,211.46);
  const last=span(t,252.3,266.81,272.06,276.61);
  const a=max(opening,stone*.67,wild,last*.82);
  if(a<.001)return;
  c.save();
  const back=(t>26 && t<95) || t>224;
  const travel=t<26?step(0,17.4,t):t<95?step(27.02,43.4,t):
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
  wash(c,x,y,246,177,'#efe3ce',.52*a);
  wash(c,x,y,84,79,'#fffcdf',.86*a);
  if(daylight>0) {
    const gleam=c.createLinearGradient(x,y,x+reach*.38,y+reach);
    gleam.addColorStop(0,'#fff9cf');gleam.addColorStop(.55,'#feefd873');gleam.addColorStop(1,'#e5d7bf00');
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
  gold.addColorStop(0,'#d5c6b000');gold.addColorStop(.31,'#b5a690');
  gold.addColorStop(.5,pearl);gold.addColorStop(.69,'#d5c6b0');gold.addColorStop(1,'#d5c6b000');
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
// Ridges advance in depth and bend into trunks in the first refrain.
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
  const {t,flow,open,sea,trees,bend,free,end}=s;
  const ascend=span(t,open-1.52,sea+1.08,trees+.67,trees+7.24);
  const returnFlow=span(t,bend-3.25,free,free+.42,end+1.03);
  const a=max(ascend,returnFlow*.64);
  if(a<.002)return;
  c.save();
  const color='#857762';
  const high=174;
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
    wash(c,crest+h,origin-18-scale*.31,spanX*.42,scale*.5+64,
      '#efe3ce',.53*a);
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
        const standing=p;
        const wave=fall*(7*chop+9*sin(8*u+flow*.79+z*3));
        const x=center+sign*((u-.37)*spanX*(1+.26*z)+27*cos(u*4+z*4+flow*.47)*fall)+standing*h;
        const y=foot-size*standing+wave;
        if(i)c.lineTo(x,y);else c.moveTo(x,y);
      }
      if(j===0) {
        const mist=c.createLinearGradient(0,foot-scale*.87-3,0,foot);
        mist.addColorStop(0,'#ffedcf');
        mist.addColorStop(1,'#feefd800');
        fill(c,mist,a*.51);
      }
      line(c,j%4?pearl:color,(j%4?1.32:1.01),a*(.32+.46*f+.15*sun));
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

// The plate stays still. Only the light, water and objects passing through
// it move. Leave the aperture clear for the three different refrains.
function dial(c,s) {
  const {t,star,storm,mirror,core,near,crystal}=s;
  if(t>=153.04 || (t>55.88 && t<134.92)) return;
  c.save(); c.translate(X,Y);
  if(t<43) {
    const a=span(t,8.7,14.5,36,43);
    wash(c,0,0,37,28,'#c5b6a0',.20*a+.18*star);
    if(star) {
      // A glint travels in from the shore and pauses in the opening.
      const u=step(15.4,18.78,t), px=mix(-209,-3,u);
      wash(c,px,0,57,7,'#efe3ce',star*.94);
      spark(c,px,-1,13*star,pearl,star);
    }
  }
  if(storm) {
    // Rain collects in the two brass cups. Follow the last drop down
    // from the lip to the sea; the ripple widens as the stone goes quiet.
    for(let n=0;n<2;n++) {
      const v=t-n*1.25, a=span(v,19.9,23.52,25.6,29.8);
      if(!a)continue;
      const x=n?109:-109;
      const y=24-34*step(20,25,v)+34*step(25.15,29.1,v);
      c.save();
      c.beginPath();c.arc(x,0,24,0,tau);c.clip();
      c.beginPath(); c.moveTo(x-27,y);
      for(let k=-27;k<=27;k+=2) {
        c.lineTo(x+k,y+2.1*sin(k*.14+v*2)-4*(k/26)**4);
      }
      c.lineTo(x+27,26);c.lineTo(x-27,26);c.closePath();
      fill(c,'#948672',a*.28);line(c,pearl,1.6,a*.87);
      ring(c,x,0,20,'#665742',1.8,a*.38,.55,2.4);
      ring(c,x,0,19,pearl,2.1,a*.76,3.68,4.52);
      disc(c,x+11,10,3.2,pearl,.73*a);
      c.restore();
    }
  }
  const drop=span(t,25.93,27.69,29.02,29.33);
  if(drop) {
    const u=step(25.94,27.6,t), v=unit((t-27.6)/1.56);
    const x=-109+10*v, y=26+17*u+103*v*v;
    c.beginPath();c.moveTo(x,y-15+6*v);
    c.bezierCurveTo(x+18,y+6,x-16,y+11,x,y-15+6*v);
    fill(c,'#948672',drop*.82);line(c,wood,1,drop*.81);
    disc(c,x-1.4,y-.5,2.4,pearl,drop);
  }
  const echo=span(t,28.95,29.6,30.4,34.15);
  if(echo) {
    const r=5+121*step(28.9,34.15,t);
    c.beginPath();c.ellipse(-99,146,r,.135*r,0,0,tau);
    line(c,'#857762',3.5,.47*echo);line(c,pearl,1.8,echo);
  }
  if(mirror) {
    // Broken reflections gather into a path of light across the tide.
    const u=step(46.99,53.46,t);
    c.save();c.translate(0,132+17*u);
    for(let j=0;j<12;j++){
      const y=j*3.7,x=sin(t*2.23+j*.86)*(2.2+u*14);
      const w=(24+4*j)*(1-.61*u);
      c.beginPath();c.moveTo(x-w,y);c.lineTo(x+w,y+sin(j+t*4));
      line(c,j%3?cream:gilt,1.85,mirror*.76);
    }
    c.restore();
  }
  if(core) {
    const u=step(49.08,53.28,t), y=u*151, x=10*sin(tau*u);
    wash(c,x,y,72,71,'#c5b6a0',core*.86);
    spark(c,x,y,23*core,pearl,core);
    disc(c,x,y,6,pearl,core);
  }
  if(near || crystal) {
    // "The sky came near" – gather a piece of it into a single rock
    // crystal. The broken faces find their neighbours at "crystal-clear".
    const u=step(139.07,143.35,t), a=span(t,137.12,140.56,146.7,153.04);
    const y=-102-118*(1-step(134.92,140.44,t))+5*sin(.75*t);
    wash(c,0,y,178,119,'#d5c6b0',near*.62);
    if(a) {
      c.save(); c.translate(0,y);
      const light=span(t,141.76,145.27,146.88,151.55);
      const colors=['#b5a690','#efe3ce','#c5b6a0','#c5b6a0','#b5a690'];
      for(let j=0;j<5 && light;j++) {
        const dx=322+29*j+26*sin(.88*t), dy=302-6*j;
        c.beginPath(); c.moveTo(9,3); c.lineTo(dx,dy); c.lineTo(dx+34,dy-7);
        c.closePath();fill(c,colors[j],light*.21);
        c.beginPath();c.moveTo(9,1);c.lineTo(dx,dy);line(c,colors[j],1.9,light*.73);
        wash(c,dx,dy,94,24,colors[j],.4*light);
      }
      if(light) {
        c.beginPath();c.moveTo(-342,-78); c.lineTo(8,3);line(c,pearl,2.6,light);
        wash(c,8,3,96,80,pearl,light*.87);
      }
      c.rotate(.19*sin(.88*t));
      const facets=[[0,-57],[-33,-10],[-12,-5],[16,-21],[34,-4],[-18,25],[2,49],[25,21]];
      const faces=[[0,1,2],[0,2,3],[0,3,4],[1,2,5],[2,3,6],[2,5,6],[3,4,7],[3,7,6]];
      const shades=['#a59681','#feefd8','#d5c6b0','#756752','#d5c6b0','#948672','#feefd8','#b5a690'];
      for(let j=0;j<faces.length;j++) {
        const d=(1-u)*(55+28*cos(j*3));
        c.save(); c.translate(d*sin(2.6*j),d*cos(j*1.65));
        c.rotate((1-u)*1.9*sin(j+t*.35));
        c.beginPath();
        for(const index of faces[j])c.lineTo(...facets[index]);
        c.closePath();
        fill(c,shades[j],a*.91);line(c,ink,1.5,a*.57);line(c,pearl,.89,a*.93);
        fill(c,pearl,a*.67*max(0,cos(j*2.15+t*1.25))**6);
        c.restore();
      }
      spark(c,13,-16,14*light,pearl,light);
      c.restore();
    }
  }
  c.restore();
  c.globalAlpha=1;
}

// Gleaming rootlets, fern spores and winged seeds. A complete branch can be
// reached directly from any time without consuming an evolving random stream.
function undergrowth(c,s,q) {
  const {t,moss,roots,heal,shadow}=s;
  if(roots+moss+heal+shadow<.001) return;
  if(roots>.001) {
    const alpha=1-step(43.8,50.77,t);
    const growth=step(34.15,41.5,t);
    // Stroke the same taper step on all nine roots together. Each tip
    // keeps its own onset and exact position, even after a backward seek.
    const tips=[], forks=new Path2D();
    for(let k=0;k<9;k++) {
      const u=unit(growth*1.3-.27*frac(k*.618));
      if(!u)continue;
      const a=k*.739,x=k%2?84:172,y=k%2?467:491;
      tips.push({k,u,a,x,y,x0:x,y0:y,side:k%3===0?-1:1,dx:153+77*cos(a),dy:83+53*sin(a)});
    }
    for(let j=1;j<=23;j++) {
      const f=j/23;
      let active=false;
      c.beginPath();
      for(const tip of tips) {
        const {u,k,side,a}=tip;
        if((j-1)/23>=u)continue;
        const v=min(f,u);
        const nx=tip.x0+side*v*(tip.dx+9*sin(v*18+a));
        const ny=tip.y0+v*(tip.dy+10*sin(v*13+k));
        c.moveTo(tip.x,tip.y); c.lineTo(nx,ny);
        if(j%3===0) {
          const d=side*(9+23*abs(sin(k+j)))*step(v,v+.14,u);
          forks.moveTo(nx,ny); forks.quadraticCurveTo(nx+d,ny-6,nx+d*.8,ny+(j%2?1:-1)*d);
        }
        tip.x=nx; tip.y=ny;
        active=true;
      }
      if(!active)break;
      line(c,ink,(1-f)*6+.8,alpha*.88); line(c,cream,(1-f)*3+.73,alpha*.91);
    }
    c.strokeStyle=cream; c.globalAlpha=alpha; c.lineWidth=1.9; c.stroke(forks);
    for(const {x,y,a} of tips) spark(c,x,y,6+4*sin(t*3+a),cream,alpha);
  }
  if(moss+heal>.001) {
    const a=max(moss,.46*heal);
    const cx=153,cy=493;
    wash(c,cx,cy,252,136,'#a59681',.39*a);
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
    for(let j=0;j<3;j++) wash(c,-120+p*960-j*192,342+55*j,240,155,'#372b18',shadow*.32);
  }
  c.globalAlpha=1;
}

// The river's glint climbs the old pine in the engraving. Broken slivers
// of moonlight catch each tier of needles, then a shadow crosses the grove.
function oldPine(c,s) {
  const {t,pine}=s;
  const rise=step(112.05,115.53,t);
  const a=pine*(1-.81*step(116.05,119.32,t));
  const travel=mix(484,321,rise);
  const centre=108-19*sin(PI*rise)+57*(1-rise)**7;
  wash(c,centre,travel,110,58,'#efe3ce',.69*a);
  wash(c,centre,travel,41,27,pearl,.52*a);
  const tiers=[[224,434,73],[155,409,51],[216,389,48],
               [47,387,49],[108,352,68],[108,324,36]];
  for(const [x,y,r] of tiers) {
    const glow=a*step(-36,34,y-travel);
    if(glow<.001)continue;
    c.beginPath();
    for(let i=0;i<38;i++) {
      const z=2*frac(i*.618+.17*sin(y+i*45.7))-1;
      const px=x+r*z+3*sin(t*1.33+y)+1.4*cos(t*2.17+i);
      const py=y+11*z*z+9*frac(i*.386+y*.71)-5;
      c.moveTo(px,py);
      c.lineTo(px-3*z-1+2*sin(y+i*.8),py+1.84+1.56*sin(.67*t+i));
    }
    line(c,pearl,1.54,.77*glow);
    wash(c,x,y,r*1.45,22,'#efe3ce',.4*glow);
  }
  c.globalAlpha=1;
}

function forest(c,s,q) {
  const {t,trees,sea,call,reply,reopen,free,tilt,end,pine,growth,wind}=s;
  if(pine>0)return oldPine(c,s);
  if(!growth)return;
  function tree(x,y,size,facing,g,lean,opacity) {
    if(g<.004 || opacity<.005) return;
    c.save();
    c.translate(x,y); c.scale(facing*size,size); c.globalAlpha=opacity;
    drawTidePine(c,t,q,g,lean);
    c.restore();
  }
  // Swell into a pair of pines. At "free" the foliage becomes airborne;
  // maintain height during release, so the trees don't just grow in reverse.
  const release=step(free-.5,end+1.1,t);
  const wave=step(sea-1.6,trees+3.65,t);
  const crown=step(.46,.99,wave);
  const sideLight=span(t,call,call+2,reply-1,reply+1)-span(t,reply,reply+2,reopen-1,reopen+1);
  const lean=(.08+.14*wind)*sin(1.56*t)+.68*tilt+.14*sideLight-.21*sin(PI*release);
  for(const side of [-1,1]) {
    const left=side<0;
    const baseX=left?568:1239;
    const baseY=left?448:437;
    const g=left?wave:step(.094,1,wave);
    const opacity=step(0,.18,g)*(1-release);
    const h=.84*(left?.96:1.04);
    wash(c,baseX,baseY-112,137,210,'#efe3ce',(.23+.22*sideLight*side)*growth);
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
  fill(c,'#756752',drift*.93); line(c,ink,2,drift);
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
    wash(c,0,-36,203,201,'#b5a690',.78*ember);
    wash(c,0,18,138,64,'#d5c6b0',.61*ember);
    for(let k=0;k<5;k++) {
      const u=1-k*.144;
      const w=37*u*ember, h=ember*(107+17*sin(4*t+k)+16*air)*u, d=w*sin(t*3.7+k);
      c.beginPath(); c.moveTo(-w*.18,4); c.bezierCurveTo(-w*1.67,-7,-w*.51,-h*.55,-w*1.11,-h*.72);
      c.quadraticCurveTo(-.41*w,-h*.55,-w*.48,-h*.36);
      c.bezierCurveTo(.22*w,-h*.71,-w*.68,-h*.73,d,-h);
      c.bezierCurveTo(d-w*.15,-h*.71,w*.6,-h*.6,w*.51,-h*.33);
      c.lineTo(w*.88,-h*.54); c.quadraticCurveTo(w*1.29,-h*.03,-w*.18,4);
      fill(c,['#756752','#948672','#c5b6a0','#efe3ce',pearl][k],.89*ember);
      line(c,k?cream:wood,1.2,ember*.79);
    }
    for(let i=0;i<39+16*q;i++) {
      const v=frac(t*.64+i*.61803);
      const x=57*sin(i*8)*(1+v)+11*sin(t+i*2);
      disc(c,x,-12-v*157,1+1.57*frac(i*.47),i%3?cream:gilt,ember*sin(v*PI));
      c.beginPath(); c.moveTo(x*.65,v*56); c.lineTo(x*.65+17,v*56+1);
      line(c,i%2?cream:'#a59681',1.9,ember*(1-v));
    }
    c.restore();
  }
  c.globalAlpha=1;
}
// The tide rises into the outline of the first boughs. An inner filament
// advances ahead of the spray on "tall", then separates into the crown.
function tidemark(c,s,q) {
  const {t,bend,free}=s;
  const origin=s.sea;
  const summit=64.88;
  const crown=68.14;
  const release=96.35;
  const rise=span(t,origin,summit+.5,crown-1.9,crown+.5);
  const returnFlow=span(t,bend,free,free+.22,release+1.6);
  if(rise+returnFlow<.001) return;
  for(const side of [-1,1]) {
    const gain=max(rise,.51*returnFlow);
    const reach=rise*219+returnFlow*117;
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
    light.addColorStop(0,firelight?'#756752':'#756752');
    light.addColorStop(.53,'#c5b6a09b');light.addColorStop(1,'#d5c6b000');
    c.fillStyle=light; c.globalAlpha=.14*dawn+.32*firelight;c.fillRect(0,0,W,458);
    wash(c,x,h,382,265,'#d5c6b0',a*(firelight?.15:.43));
    wash(c,x,h,133,133,pearl,a*(firelight?.07:.55));
    if(flight) {
      wash(c,X-213,Y,128,167,'#e5d7bf',flight*.32);
      wash(c,X+213,Y,128,167,'#e5d7bf',flight*.32);
    }
  }
  if(aurora>.001) {
    // Aurora reflected from a submerged sky. Each line follows the same
    // moving fold, with the high, fine fringe travelling out of phase.
    const deep=c.createLinearGradient(0,-12,0,390);
    deep.addColorStop(0,'#463925');deep.addColorStop(.71,'#46392575');deep.addColorStop(1,'#46392500');
    c.fillStyle=deep; c.globalAlpha=aurora*.31; c.fillRect(0,0,W,391);
    const vapor=c.createLinearGradient(0,0,0,219);
    vapor.addColorStop(0,'#d5c6b000');vapor.addColorStop(.37,'#e5d7bf6e');
    vapor.addColorStop(.76,'#d5c6b0');vapor.addColorStop(1,'#e5d7bf00');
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
      line(c,'#feefd8',layer?.94:1.65,(layer?.12:.36)*aurora);
      c.lineTo(W+110,-5); c.lineTo(-80,-5); c.closePath();
      fill(c,vapor,aurora*(.145-.014*layer));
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
    line(c,'#e5d7bf',.95,aurora*.11);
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
        line(c,'#efe3ce',1.4+i,glitter*.59);
      }
    }
  }
  c.restore();
}

// Filigree luminous branches grow at the same angle as the pines, then lift
// into independent little star charts when the boughs give way to the sky.
function starCharts(c,s) {
  const t=s.t;
  const a=.7*span(t,153.31,162.25,178,189.32);
  if(!a)return;
  c.save();
  const float=span(t,157.81,167.64,175.69,185.67);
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
        const g=step(155.35+f*3.7,156.05+f*3.7,t);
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
  [0,170,81,.26],[3.28,217,77,.31],[6.39,354,145,.47],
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
  const a=span(t,0,5.8,19.9,22.91)*(1-.56*span(t,2.4,5.9,8.6,11.5));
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
    const color=i===1?'#756752':'#fff9cf';
    gradient.addColorStop(0,color);gradient.addColorStop(1,color+'00');
    line(c,gradient,i===2?2.6:1.04,a*.79);
  }
  for(let j=0;j<17;j++) {
    const v=frac(j*.618+t*.154), h=t-min(3.15,t)*v;
    disc(c,blown(1,h)+4*sin(t+j),blown(2,h)+12*sin(19*j+t),.94+1.8*frac(j*.23),pearl,sin(PI*v)*a);
  }
  wash(c,px,py-29,78,91,'#e5d7bf',.41*a);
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
    froth.addColorStop(.8,'#efe3ce');froth.addColorStop(1,'#fff6dc00');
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
  // Each frond shares one leaf outline and one set of hairline veins.
  const veins=new Path2D();
  c.beginPath();
  for(let j=1;j<20;j++) {
    const f=j/21, u=step(f-.02,f+.16,g);
    if(!u)break;
    const d=j%2?1:-1;
    const xx=bend(f), yy=-168*f;
    const b=(10+38*sin(PI*f)**.72)*u;
    const w=b*d*(.55+.45*u);
    const v=-b*(1.34-.87*u+.084*cos(1.83*t+f));
    c.moveTo(xx,yy);
    c.bezierCurveTo(xx+.29*w,yy-.68*b,xx+.64*w,yy+v-.18*b,xx+w,yy+v);
    c.quadraticCurveTo(xx+.46*w,yy+v+.34*b,xx,yy);
    veins.moveTo(xx,yy);
    veins.quadraticCurveTo(xx+.55*w,yy-.54*b,xx+w*.91,yy+v);
  }
  fill(c,color,.84*a);line(c,ink,.99,.87*a);
  c.strokeStyle=cream; c.lineWidth=.94; c.globalAlpha=.85*a; c.stroke(veins);
  c.restore();
}
function fronds(c,s) {
  const t=s.t, a=span(t,34.15,39.64,43.76,50.32);
  if(!a)return;
  const p=step(36.04,44.49,t);
  for(let j=0;j<5;j++) {
    const u=step(j*.102,j*.102+.59,p);
    const left=j<2;
    frond(c,s.flow,137+j*31,505+j*12,.61+.57*frac(.63*j),.5*(j-2)+.07*sin(.71*t+j),u,a,left?'#857762':'#a59681');
  }
}

// Low moss follows the rock ledges. The ripple of opening capsules
// passes into the fine singing lines, then reaches the fracture in the aperture.
const mossSong=(()=>{
  const ledges=[462,465,474,481,478,491,504,510,497,518,547,533,548];
  const cushions=[];
  function engrave(n) {
    const plate=document.createElement('canvas');
    plate.width=116;plate.height=72;
    const g=plate.getContext('2d');
    g.translate(58,50);g.scale(2,2);
    for(let i=0;i<92;i++) {
      const u=2*frac(i*.61803+n*.337)-1;
      const x=u*23,y=8*u*u-13+13*frac(i*.35317+n*.27)+2*sin(6*u+n);
      const r=1.4+3*frac(i*.742);
      disc(g,x,y,r,'#413c25',.94);
      disc(g,x,y-1,.9*r,['#857762','#665742','#b5a690','#857762'][(i+n)%4],.98);
      ring(g,x,y-1,.7*r,cream,.81,.83,3.44,5.22);
    }
    return plate;
  }
  return function sing(c,s) {
    const {t}=s, a=span(t,121.41,125.3,128.23,135.19);
    if(!a)return;
    c.save();
    for(let i=0;i<33;i++) {
      const x=5+i*11+3*cos(13*i), u=x/30, k=floor(u);
      const y=mix(ledges[k],ledges[k+1],u-k)+12*frac(i*.4);
      const start=121.41+1.7*abs(x-165)/190+.53*sin(i*9);
      const envelope=step(start,start+2.08,t);
      if(envelope<.005)continue;
      const size=(.48+.61*frac(i*.72))*envelope;
      if(!cushions[i%4])cushions[i%4]=engrave(i%4);
      c.globalAlpha=a*.95;
      c.drawImage(cushions[i%4],x-29*size,y-25*size,58*size,36*size);
      const v=step(123.39+1.7*x/360,125.6+1.3*x/360,t);
      if(v<.01)continue;
      const sway=10*sin(2.54*t-i*.28)+5*cos(t*.94+i);
      const h=(16+32*frac(i*.783)+6*s.air)*v;
      const dx=v*(sway+9*sin(91*i));
      const tip=y-h-4;
      c.beginPath();c.moveTo(x,y-4);
      c.quadraticCurveTo(x-7,tip+.37*h,x+dx,tip);
      line(c,ink,2.3,a);line(c,cream,.84,.84*a);
      c.beginPath();c.ellipse(x+dx,tip,2.8*v,5.2*v,-.66+.041*dx,0,tau);
      fill(c,'#a59681',a);line(c,ink,1.06,a);
      disc(c,x+dx-1,tip-1,1.54*v,pearl,a);
    }
    // Moss sings across the valley. Several thin filaments crest together
    // over the held vowel, each travelling a different distance.
    for(let j=0;j<7;j++) {
      const u=step(123.39+j*.15,126.98+j*.15,t);
      const y=482+j*4;
      c.beginPath();
      for(let k=0;k<=64;k++) {
        const v=k/64*u;
        const height=sin(PI*v)*(1+.27*sin(12*v-1.68*t+j*.42));
        c.lineTo(321+456*v,y-v*187-86*height);
      }
      line(c,j%2?cream:'#b5a690',j===3?2.2:1,s.moss*.76);
    }
    c.restore();
  };
})();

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
    c.closePath(); fill(c,'#c5b6a0',a*.85);line(c,wood,1.2,.8*a);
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
  mossSong(c,s);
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
      if(z>0)line(c,'#b5a690',2.2-v,a*.94*z);
      if(z>0)line(c,cream,1.26,z*a);
      if(z>0 && z<1) spark(c,nx,ny,8+6*sin(z*PI),pearl,a);
      x=nx; y=ny;
      if(v===u)break;
    }
    c.restore();
  }
  wash(c,0,0,186,174,'#efe3ce',.31*joined*a);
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
  wash(c,x,y-14,132,55,'#efe3ce',.31*a);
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
  fold([-101,-43,-41,-31,57,-32,105,-45,54,-6,-57,-2],'#948672',3);
  fold([-48,-21,1,-high,44,-16,6,-2],cream,6);
  fold([-48,-21,1,-high,8,-6],'#b5a690',4);
  if(g>.003) {
    c.save();c.translate(3,-high+2); c.scale(g,g);
    c.beginPath();c.moveTo(0,2);c.bezierCurveTo(-7,-27,10,-28,-1,-54);
    line(c,ink,2.7,a);line(c,cream,.88,a);
    for(const d of [-1,1]){
      c.save();c.translate(0,d<0?-26:-41);c.scale(d,1);
      c.rotate((1-g)*-.83+sin(t*3)*.13);
      c.beginPath(); c.moveTo(0,0);c.quadraticCurveTo(7,-26,39,-23);
      c.quadraticCurveTo(28,1,0,0); fill(c,d<0?'#857762':'#a59681',a);line(c,ink,1.55,a);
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
// note closes the paths into the central opening, then folds into the wings.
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
      line(c,j%2?pearl:sunward?'#c5b6a0':'#d5c6b0',j===1?2.15:.97,fade*(.33+.35*length));
      if(j===1)spark(c,x,y,6+8*air,pearl,fade);
    }
  }
  if(converge>0) {
    wash(c,X,Y,166,156,'#e5d7bf',.53*converge*fade);
    spark(c,X,Y,34*converge,pearl,converge*fade);
  }
  c.restore();
}
function passage(c,s) {
  const {t}=s;
  goldSeams(c,s);
  skiff(c,s);
  tuning(c,s);
  // One spark sinks from the opening at the first call. The wind-borne
  // seed comes to rest on the upper rim as the singer answers it.
  const root=span(t,260.35,261.56,263.1,265.15);
  if(root) {
    const depth=step(260.35,261.56,t);
    const x=X-4*sin(PI*depth),y=Y+24*depth;
    wash(c,x,y,66,49,'#e5d7bf',.76*root);
    spark(c,x,y,11*root,pearl,root);
  }
  const u=step(260.86,265.15,t), a=span(t,260.35,260.95,265.15,266.23);
  if(a) {
    const x=mix(1377,X,u)+9*sin(u*tau);
    const y=mix(167,Y-23,u)-99*sin(PI*u)+26*sin(PI*2*u);
    const land=span(t,264.4,265.15,265.42,266.23);
    wash(c,x,y,52,39,'#efe3ce',.81*land);
    spark(c,x,y,10*land,pearl,land);
    seedFlight(c,t,x,y,.41+.22*sin(PI*u)-.29*u,.74*sin(t*.81),a,s.air);
  }
}

// On the first two calls, opposite boughs send out swallowtails. Fore- and
// hindwings have independent hinges. The scale pattern is engraved just once.
const drawGarden = (() => {
  const umber='#423220', brass='#b5a690', saffron='#d5c6b0';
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
    const paper=pale?'#feefd8':'#d5c6b0', pigment=pale?'#b5a690':'#857762';
    const eye=pale?'#857762':'#665742';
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
    disc(hind,17,35,7,'#756752',1); ring(hind,17,35,7.4,cream,1.25,1);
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
  prepareAt(67.5,()=>{if(!petals)petals=bloom();});
  for(let k=0;k<2;k++)prepareAt(68+k*6,()=>{if(!plates[k])plates[k]=engrave(k);});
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
        if(!j)wash(c,x,y,164*size,119*size,'#feefd8',.32*a*size);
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
  const black='#372b18', blue='#554832', ice='#d5c6b0', shell='#f4ead1', gold='#e5d7bf';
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
    coat.addColorStop(0,'#a59681'); coat.addColorStop(.16,'#665742');
    coat.addColorStop(.46,'#463925'); coat.addColorStop(.77,'#665742'); coat.addColorStop(1,ice);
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
    c.bezierCurveTo(7,-3,-1,1,-5,9); inked('#c5b6a0');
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
    wash(c,x+z*cos(angle)*177,y+z*sin(angle)*177,321,111,'#e5d7bf',.33*alpha);
    // The shadow broadens with altitude. Only the near fin catches the
    // sky and leaves little silver slivers between the dark wavelets.
    const projected=z*cos(angle);
    const centre=x+177*projected;
    const plane=mix(419,433,step(165,177,t));
    const height=unit((plane-y-177*z*sin(angle))/330);
    const crossing=span(t,162.1,166.85,172.15,177.9);
    if(crossing){
      const waterline=Y+100-117*height;
      c.save();c.beginPath();c.arc(X,Y,164,0,tau);c.clip();
      const bearing=unit((centre-X+322)/644);
      const light=mix(-149,149,bearing);
      wash(c,X+light,waterline,123,135,cream,crossing*.69);
      for(let pass=0;pass<2;pass++){
        c.beginPath();
        for(let j=0;j<19;j++){
          const v=frac(j*.61803+.088*t);
          const x=X+light+213*(v-.5);
          const y=waterline+57*sin(v*PI)+14*sin(2.3*t+j);
          const bend=24*sin(v*7+t);
          c.moveTo(x,y);c.bezierCurveTo(x+bend,y+19,x+2*bend,y+44,x+2.4*bend,Y+178);
        }
        line(c,pass?shell:black,pass?1.68:3.8,(pass?.78:.29)*crossing);
      }
      c.restore();
    }
    const glimmer=alpha*step(0,.39,height);
    if(glimmer>.001) {
      const width=60+180*projected;
      const level=plane+18+11*height;
      wash(c,centre,level,width*1.34,29+14*height,black,.42*glimmer);
      for(let layer=0;layer<3;layer++) {
        c.beginPath();
        for(let j=0;j<33;j++) {
          const u=2*frac(j*.61803+layer*.412)-1;
          const v=frac(j*.3383+t*.25+layer*.067);
          const scale=(1-u*u)*sin(v*PI), fin=layer===2;
          const px=centre+width*u*(fin?.48:1)+(fin?67*projected:0)+14*sin(v*4.14+j+t);
          const py=level+(2*v-1)*(1-u*u)*(fin?13:22)+(fin?7:0)+3*sin(7*u+t*2);
          const r=(9+22*frac(j*.756))*scale;
          c.moveTo(px-r,py);c.quadraticCurveTo(px,py+2*sin(j+2*t),px+r,py);
        }
        line(c,[black,blue,shell][layer],[2.4,1.4,1.75][layer],glimmer*[.47,.58,.75][layer]);
      }
    }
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
      paintVane(31,47,giltEdge?'#efe3ce':'#fffbeb');
      g.lineJoin='round';
      g.strokeStyle='#483323';g.lineWidth=broad?4.3:2.8;g.stroke();
      g.save();g.clip();
      paintVane(1,47,giltEdge?'#a59681':'#c5b6a0');
      paintVane(1,39,giltEdge?'#c5b6a0':'#d5c6b0');
      paintVane(29,26,giltEdge?'#e5d7bf':'#e5d7bf');
      paintVane(giltEdge?11:26,giltEdge?3:9,giltEdge?'#efe3ce':'#fffaf0');
      // A chevron in the shadow of the preceding row.
      if(i>=3){
        g.beginPath();g.moveTo(372,-43);g.lineTo(448,12);
        g.lineTo(379,68);g.lineTo(333,68);g.lineTo(401,12);g.lineTo(323,-43);
        g.fillStyle=giltEdge?'#66574259':'#9486722d';g.fill();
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
        g.strokeStyle=['#948672','#665742','#fff9e5','#fffefd'][j];
        g.globalAlpha=[.44,.58,.94,1][j];
        g.lineWidth=(broad?2.3:1.23)*(j>1?1.3:1);g.stroke();
      }
      g.restore();
      g.beginPath(); g.moveTo(0,0);g.quadraticCurveTo(260,2*sweep,520,0);
      g.strokeStyle='#756752';g.lineWidth=broad?4.8:3;g.stroke();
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
  for(let i=0;i<rows.length;i++)prepareAt(228+i*.11,()=>cutPlate(i+1));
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
        wash(c,lx,ly,320*spread,170*scale,'#e5d7bf',.45*alpha);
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
          const count=q<.6 ? (row?8:11) : (row?15:17);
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

// A landscape printed inside the instrument. The mountains are cut on
// separate plates so that nearer spurs pass the distant peaks in parallax.
const innerValley=(()=>{
  const plates=[];
  const ridges=[
    [[-204,-58],[-158,-97],[-143,-92],[-117,-120],[-106,-108],[-83,-123],[-71,-106],[-64,-109],[-42,-92],[-22,-100],[-15,-96],[8,-117],[14,-113],[28,-124],[44,-105],[63,-118],[91,-99],[108,-113],[132,-93],[169,-111],[201,-63]],
    [[-199,-69],[-134,-79],[-111,-101],[-105,-98],[-81,-112],[-61,-86],[-46,-83],[-39,-88],[-18,-75],[2,-89],[11,-87],[28,-109],[34,-107],[57,-139],[68,-122],[74,-125],[87,-108],[94,-111],[116,-88],[129,-91],[157,-72],[195,-82]],
    [[-195,-117],[-153,-115],[-124,-92],[-116,-95],[-91,-77],[-83,-79],[-66,-68],[-31,-53],[29,-47],[54,-74],[66,-70],[97,-92],[112,-82],[127,-88],[141,-80],[182,-108],[197,-99]],
    [[-194,67],[-163,54],[-107,67],[-92,64],[-59,80],[-38,82],[-6,103],[13,112],[-17,118],[-27,129],[17,144],[1,158],[0,178],[-194,180]],
    [[-1,78],[36,79],[69,64],[94,66],[130,43],[194,49],[194,179],[23,179],[33,153],[32,138],[-5,128],[8,119],[40,112],[29,99],[0,90]]
  ];
  // Each plate has a local origin at the centre of the aperture.
  function engrave(index) {
    const slope=ridges[index], upper=index<3;
    const paper=document.createElement('canvas');
    paper.width=400;paper.height=191;
    const g=paper.getContext('2d');
    g.translate(200,upper?191:0);
    g.lineJoin=g.lineCap='round';
    const pen=['#857762','#554832','#554832','#554832','#665742'][index];
    const shade=['#d5c6b0','#b5a690','#a59681','#a59681','#948672'][index];
    g.beginPath();
    for(let j=1;j<slope.length;j++){
      const [x,y]=slope[j-1],[u,v]=slope[j];
      const n=Math.ceil(Math.hypot(u-x,v-y)*.43);
      if(j===1)g.moveTo(x,y);
      for(let k=1;k<=n;k++) {
        const a=k/n;
        g.lineTo(mix(x,u,a),mix(y,v,a)+(k===n?0:1.9*sin(j*62+k*35.17)));
      }
    }
    if(upper){g.lineTo(200,0);g.lineTo(-200,0);}
    g.closePath();
    fill(g,shade,1);line(g,pen,2.25,1);
    g.save();g.clip();
    // Striations naturally turn with the dip and length of each face.
    for(let j=1;j<slope.length;j++){
      const [x,y]=slope[j-1],[u,v]=slope[j];
      const sunward=upper?v<y:index===4;
      const depth=upper?96:54;
      const dx=upper?(sunward?-24:45):(index===3?-74:74);
      const bow=12*sin(j*38);
      if(upper){
        g.beginPath();g.moveTo(x,y-6);g.lineTo(u,v-6);
        g.lineTo(u+dx+bow,v+depth);g.lineTo(x+dx-bow,y+depth);
        fill(g,sunward?cream:ink,sunward?.84:.43);
      }
      const count=2+floor(Math.hypot(u-x,v-y)*.77);
      for(let i=0;i<count;i++) {
        const f=i/count;
        const h=(.19+.78*frac(i*.736+j*.533))*depth;
        g.beginPath();
        const off=1.45*sin(7*i+j);
        for(let k=0;k<=12;k++){
          const a=k/12, b=a*h/depth;
          g.lineTo(mix(x,u,f)+b*(dx+bow*(2*f-1))+sin(4*a+off)*3+1.1*cos(i*43+k*8),
            mix(y,v,f)+a*h+off);
        }
        line(g,i%4===1?pearl:pen,i%4?.98:1.65,sunward?.52:.79);
      }
      if(upper && index<2){
        g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
        line(g,pearl,1.7,.83);
      }
    }
    g.restore();
    if(index>=2){
      // Near trees are ink silhouettes. Leave a pass between the banks.
      for(let i=0;i<73;i++){
        const x=-157+frac(i*.618034)*314;
        if(abs(x)<(upper?68:43))continue;
        if((index===3&&x>0)||(index===4&&x<0))continue;
        let j=1;
        while(j<slope.length-1&&x>slope[j][0])j++;
        const [x0,y0]=slope[j-1],[x1,y1]=slope[j];
        const y=mix(y0,y1,(x-x0)/(x1-x0))+(upper?5:24)+17*frac(i*.313);
        const h=6+19*frac(i*.733)*(upper?1:1.83);
        g.beginPath();g.moveTo(x,y-h);
        for(const side of [1,-1]){
          for(let k=1;k<=6;k++){
            const u=side===1?k:7-k, w=h*(.047+.019*u);
            const tip=y-h+u*h/7-h*.13, base=y-h+u*h/7+h*.07;
            if(side===1)g.lineTo(x+side*w*.37,tip);
            g.lineTo(x+side*w,base);
            if(side===-1)g.lineTo(x+side*w*.37,tip);
          }
          if(side===1)g.lineTo(x,y);
        }
        g.closePath();fill(g,'#413929',.93);
      }
    }
    // Fade the etched edge into a bank of mist at the brasswork.
    const start=upper?61:46,end=upper?88:79;
    g.globalCompositeOperation='destination-out';
    g.globalAlpha=1;g.fillStyle=ink;g.fillRect(-200,upper?-start:0,400,start);
    for(let y=start;y<end;y++){
      g.globalAlpha=1-step(start,end,y);
      g.fillRect(-200,upper?-y-1:y,400,1);
    }
    plates[index]=paper;
  }
  for(let j=0;j<5;j++)prepareAt(51.4+j*1.8,()=>{if(!plates[j])engrave(j);});
  return function innerValley(c,s,q) {
    const t=s.t;
    if(t<=51.4||t>=96.2)return;
    const a=span(t,51.4,58.75,84.53,94.39);
    const passage=step(54,88.07,t), bend=step(88.07,94.39,t);
    const spill=span(t,60.23,69.81,88.07,96.2);
    const sun=span(t,52.15,59.79,71.1,87.56);
    const sx=-57+47*passage, sy=-81-47*step(53.7,66.23,t)+21*step(71,90,t);
    c.save();c.translate(X,Y);
    c.save();
    c.beginPath();c.arc(0,0,167.5,0,tau);c.clip();
    // Contour around the original brass wells and the opening. All parts
    // of the landscape are behind the mechanism, including drifting mist.
    c.beginPath();
    for(const sign of [-1,1]){
      c.moveTo(-174,sign*51);
      const edge=Math.asin(51/79);
      c.arc(0,0,79,sign*(PI-edge),sign*edge,sign>0);
      c.lineTo(174,sign*51);
      c.lineTo(174,sign*176);c.lineTo(-174,sign*176);c.closePath();
    }
    c.clip();
    wash(c,sx,sy,151,113,'#d5c6b0',sun*.84);
    wash(c,sx,sy,73,68,pearl,sun*.9);
    disc(c,sx,sy,17.5,pearl,sun);
    ring(c,sx,sy,17.8,gilt,1.15,sun);
    for(let j=0;j<3;j++){
      const reveal=step(52.4+j*2.43,61.4+j*2.5,t);
      if(!reveal)continue;
      if(!plates[j])engrave(j);
      const x=(.5-passage)*[9,25,49][j];
      const y=(1-reveal)*(1-reveal)*[38,54,47][j]+bend*bend*(18+11*j);
      c.globalAlpha=[.67,.88,.92][j]*a*reveal;
      c.drawImage(plates[j],x-200,y-191);
      wash(c,76*sin(j+.17*t),[-91,-79,-56][j],158,21-2*j,cream,a*reveal*.69);
    }
    // Two successive calls carry a bank of cloud over the saddle, then
    // its cool reflection follows the river down to the open sea.
    const cloud=span(t,69.72,74.8,81.21,87.56);
    if(cloud){
      const x=mix(-162,140,step(67.8,90,t));
      for (let i=0;i<8;i++){
        const y=-112+9*sin(i*42+.42*t),w=31+18*cos(i*54);
        wash(c,x+15*(i-4),y,w,5+5*frac(i*.58),pearl,cloud*.73);
      }
    }
    const reflected=span(t,77.21,84.53,88.07,94.39);
    const f=step(56.24,67.86,t);
    const forest=step(61.62,70.11,t);
    if(f){
      const v=f*a;
      wash(c,0,115,93,78,'#feefd8',v);
      for(let j=3;j<5;j++) {
        if(t<56.24+1.35*(j-3))continue;
        if(!plates[j])engrave(j);
        c.globalAlpha=.88*v*step(56.24+1.35*(j-3),66.23,t);
        c.drawImage(plates[j],-200+(j===3?-1:1)*(6*passage+24*(1-f)),8*(1-f)+16*(1-forest)+13*bend);
      }
      // A single stream runs through both shelves of the narrow canyon.
      c.beginPath();c.moveTo(-1,73);
      c.bezierCurveTo(-27,92,55,105,22,112);
      c.bezierCurveTo(-63,131,49,133,13,157);
      c.quadraticCurveTo(7,163,8,170);
      line(c,wood,7,v*.72);line(c,pearl,4.6,v*.96);
      if(reflected){
        c.save();
        c.setLineDash([8,3,17,3,6,4]);c.lineDashOffset=-t*19;
        line(c,'#857762',3.5,v*reflected);
        c.restore();
      }
      for(let i=0;i<41;i++){
        const u=frac(i*.618+ .44*t);
        const x=10+19*sin(i*33.54), y=143+24*u;
        disc(c,x,y,1.23,cream,spill*.78*sin(u*PI));
      }
    }
    c.restore();
    if(spill){
      const length=step(63.56,69.72,t);
      const reach=166+64*length;
      wash(c,9,166,39,29,pearl,spill*.89);
      for(let k=0;k<3;k++){
        c.beginPath();
        for(let i=k;i<17+8*q;i+=3){
          const u=frac(t*(.48+.2*frac(.77*i))+.618*i);
          const fall=(v)=>166+(reach-166)*v*v;
          const x=(v)=>8+(frac(i*.357)-.5)*(11+18*v)+v*v*(8*sin(t*1.23+i)+26*bend);
          const v=min(1,u+.32);
          c.moveTo(x(u),fall(u));c.quadraticCurveTo(x((u+v)/2),fall((u+v)/2),x(v),fall(v));
        }
        line(c,[wood,cream,pearl][k],k?2.2:1.12,(k?.91:.5)*length*spill);
        if(k===1&&reflected)line(c,'#857762',1.81,reflected*.8*spill);
      }
      wash(c,9+26*bend,reach,91,25,'#fff6d9',.72*spill);
      for(let j=0;j<4;j++){
        const r=frac(.26*t+j*.25);
        c.beginPath();c.ellipse(8+26*bend,reach,9+61*r,2+8*r,0,0,tau);
        line(c,pearl,1.48,(1-r)*spill*length);
      }
    }
    c.restore();
  };
})();

// A shoal breaks the surface, divides at the aperture and banks in the wake
// of the whale. Distance from the picture plane controls foreshortening,
// shadow, visibility through the aperture and the size of each moving fin.
const shoal=(()=>{
  const spring=[
    // time, projected position, depth (positive toward us)
    [144,461,514,-.38],[146,565,438,-.1],[148.01,695,357,.22],
    [150,816,317,-.27],[151.55,913,255,-.62],[153,924,184,-.51]
  ];
  const wake=[[181,640,304,.05],[183.54,613,366,.36],
    [185,703,401,.64],[186.13,823,447,.47],[188,948,533,.02]];
  const routes=[
    spring.concat([[155.35,793,106,-.21],[158.07,562,105,.39],
      [160.3,408,194,.58],[161.94,406,288,.37],[164.5,604,348,-.17],
      [167.44,856,352,-.42],[170.21,1112,284,-.23],
      [173.26,1222,185,.14],[176.24,998,150,.43],
      [179.76,718,242,.1]],wake),
    spring.concat([[155.35,1099,148,-.11],[158.07,1253,204,.52],
      [160.1,1265,322,.6],[161.94,1166,373,.32],[164.33,987,381,.66],
      [166.5,915,330,.94],[168.99,1087,282,.83],
      [171.56,1350,262,.11],[173.96,1439,159,-.12],
      [176.24,1305,117,-.36],[179.76,857,184,-.31]],wake)
  ];
  function pose(r,t) {
    let i=0;
    while(i+2<r.length && t>r[i+1][0])i++;
    const b=r[i],e=r[i+1],a=r[max(0,i-1)],d=r[min(i+2,r.length-1)];
    const dt=e[0]-b[0], u=unit((t-b[0])/dt), v=1-u;
    function point(k) {
      return b[k]+u*u*(3-2*u)*(e[k]-b[k])+u*v*dt*
        (v*(e[k]-a[k])/(e[0]-a[0])-u*(d[k]-b[k])/(d[0]-b[0]));
    }
    return [point(1),point(2),point(3)];
  }
  const midnight='#463925', silver='#efe3ce', bronze='#948672';
  function fish(c,f) {
    const {x,y,z,dx,dy,dz,beat,scale,alpha,lead}=f;
    const v=Math.hypot(dx,dy);
    const foreshorten=.24+.76*v/Math.hypot(v,dz,1);
    const bank=step(-.58,.58,dx/(v+1))*2-1;
    c.save();
    c.translate(x,y);c.rotate(Math.atan2(dy,dx));
    c.scale(scale*foreshorten,scale);
    const flutter=sin(beat), kick=14*flutter;
    const tilt=cos(beat*.42)*.33;
    const gleam=step(.21,.98,cos(beat*.48));
    const spread=.54+.33*bank*bank+.13*cos(beat*.74);
    function wing(far) {
      const h=(far?-1:1)*spread*(far?42:35)*(bank+tilt);
      // Keep the little fins wound in the same direction as the body.
      // Their shapes, tail and belly can then use one compound path.
      if(lead)c.beginPath();
      if(!lead && h>0) {
        c.moveTo(8,-1);
        c.quadraticCurveTo(-26,h*.28,-57,h);
        c.bezierCurveTo(-34,h*1.12,-8,h*.88,13,0);
      } else {
        c.moveTo(13,0);
        c.bezierCurveTo(-8,h*.88,-34,h*1.12,-57,h);
        c.quadraticCurveTo(-26,h*.28,8,-1);
      }
      if(!lead)return;
      fill(c,far?silver:cream,alpha*(far?.8:.93));line(c,midnight,1.4,.95*alpha);
      c.beginPath();
      for(let j=0;j<7;j++){
        const u=j/7;
        c.moveTo(11,-1);
        c.quadraticCurveTo(-16+u*11,h*(.45+u*.29),-52+44*u,h*(1-.49*u*u));
      }
      line(c,far?midnight:bronze,1.08,alpha*.73);
    }
    if(!lead)c.beginPath();
    wing(true);
    if(!lead)wing(false);
    // The longer lower lobe turns after the caudal peduncle.
    if(lead)c.beginPath();
    c.moveTo(-30,0);
    c.quadraticCurveTo(-48,kick*.44-3,-66,kick-15+bank*3);
    c.quadraticCurveTo(-64,kick-7,-54,kick*.66);
    c.quadraticCurveTo(-61,kick+8,-66,kick+15+bank*3);
    c.quadraticCurveTo(-42,kick*.41+2,-30,2);
    if(lead){fill(c,cream,alpha);line(c,midnight,1.6,alpha);c.beginPath();}
    const tail=kick*.39;
    c.moveTo(47,0);
    c.bezierCurveTo(21,-20,-4,-12,-43,tail-2);
    c.lineTo(-43,tail+2);
    c.bezierCurveTo(-12,7,16,22,47,0);
    fill(c,lead?pearl:cream,alpha);line(c,midnight,lead?1.85:1.55,alpha);
    c.beginPath(); c.moveTo(45,0);
    c.bezierCurveTo(17,-18*bank,-7,-10*bank,-43,tail-1.4*bank);
    c.quadraticCurveTo(-5,2*bank,45,0);
    fill(c,midnight,alpha*(.89-.29*gleam));
    if(lead) {
      c.beginPath();c.moveTo(24,-9*bank);
      c.quadraticCurveTo(16,-1,21,8*bank);
      for(let i=0;i<10;i++){
        const u=i/10;
        c.moveTo(12-i*4,-6.5*bank*(1-u)+tail*u*u*.62);
        c.lineTo(8-i*4,tail*u*u*.62);
      }
      line(c,bronze,1.45,alpha);
      c.beginPath(); c.moveTo(-42,tail);
      c.quadraticCurveTo(-5,-6*bank,26,-3*bank);line(c,silver,1.5,alpha);
    }
    if(lead)wing(false);
    disc(c,32,-2*bank,3.7,cream,alpha);
    disc(c,32,-2*bank,2.44,midnight,alpha);
    if(lead) {
      disc(c,33,-3*bank,1,pearl,alpha);
      spark(c,-13,-6*bank,6.9,pearl,gleam*alpha);
    }
    c.restore();
  }
  return function shoal(c,s,q) {
    const t=s.t;
    if(t<=144 || t>=191.8)return;
    const school=[];
    c.save();
    const enter=span(t,144,147.4,151,155);
    const leave=span(t,182.5,186.13,188.7,191.8);
    if(enter+leave>0){
      const fade=enter+leave;
      const cx=enter?562:808;
      wash(c,cx,433,158,61,'#e5d7bf',fade*.46);
      for(let i=0;i<5;i++){
        const r=frac(.22*t+i*.2);
        c.beginPath();c.ellipse(cx,436,13+158*r,3+22*r,-.056,0,tau);
        line(c,pearl,1.7,fade*sin(r*PI)*.85);
      }
    }
    for(let k=0;k<2;k++) {
      const r=routes[k];
      for(let j=0;j<13;j++) {
        const n=j+k*17;
        const delay=j*.348+k*.35+.13*sin(n*19.3);
        const u=t-delay, beat=t*(4.46+.43*sin(n))+n*2.713;
        if(u<144||u>=188)continue;
        const [px,py,pz]=pose(r,u);
        const [nx,ny,nz]=pose(r,u+.095), [bx,by,bz]=pose(r,u-.095);
        const dx=nx-bx,dy=ny-by,dz=180*(nz-bz);
        const side=(k?1:-1)*(.18+.82*(1-step(152.8,155.8,u)));
        const deviation=side*24+sin(j*7.91+k*2.7)*min(37,11*j)+11*sin(.87*t+n);
        const v=Math.hypot(dx,dy,2);
        const x=px-dy/v*deviation+8*sin(t*.83+n);
        const y=py+dx/v*deviation+6*cos(t*1.1+n*6.5);
        const z=pz+.14*cos(n*4.7+t*.65);
        const lead=j===0||j===4;
        const size=j===0?.85:j===4?.55:.16+.21*frac(n*.41);
        // At the whale's crest, the fish diminish into grains of light.
        const retreat=span(t,161.94,166.85,170.41,176.24);
        const scale=size*(1+.39*z)*(1-.46*retreat);
        const alpha=span(u,144.2,146.85,186.3,188)*(1-step(417,453,y))*
          (.78+.18*z)*(1-.39*retreat)*(1-step(189.15,191.76,t));
        if(alpha<.004)continue;
        school.push({x,y,z,dx,dy,dz,alpha,scale,beat,lead});
      }
    }
    school.sort((a,b)=>a.z-b.z);
    c.save();
    // The bronze bezel occludes the distant stream. Slice only the rear
    // pass, so the returning shoal can cross the foreground unbroken.
    c.beginPath();c.rect(0,0,W,H);c.moveTo(X+72,Y);c.arc(X,Y,72,0,tau);
    c.clip('evenodd');
    let behind=true;
    for(const f of school) {
      if(behind&&f.z>=0){c.restore();behind=false;}
      if(f.scale<.14&&q<.7) {
        disc(c,f.x,f.y,2,pearl,f.alpha);
      } else fish(c,f);
    }
    if(behind)c.restore();
    c.restore();
  };
})();

// On "the same", two currents assemble an orrery around the aperture. A large
// orbit on the far side and a smaller, near orbit share an apparent altitude
// just once. All geometry, including the shadow, follows the recorded time.
function armillary(c,s,q) {
  const {t}=s;
  if(t<=216.64||t>=261.9)return;
  const u=(a,b)=>step(a,b,t);
  const wake=u(216.64,220.29), start=u(218.89,226.32);
  const rise=u(222.45,232.88), fold=u(250.94,257.05);
  const body=wake*(1-u(254.73,257.05));
  const phase=t-234.58, eclipse=span(t,231.33,234.58,234.59,238);
  const dark='#31281f', copper='#756752', bronze='#a59681', skyBlue='#463925';
  const arc=wake*(1-u(250.94,258.58));
  const launch=u(257.05,260.86);
  const angle=.12*sin(phase*.3)+.37*(rise-u(232.88,234.58))-.59*u(240.05,254.73);
  const frame=1-.88*fold;
  const far=770;
  c.save();c.translate(X,Y);
  // A point on a tilted hoop, perspective projected. Positive z is near.
  function hoop(radius,tilt,roll) {
    const v=cos(tilt),h=sin(tilt),a=cos(roll),b=sin(roll);
    return (theta,dr=0)=>{
      const r=(radius+dr)*frame;
      const x=r*cos(theta), y=r*sin(theta), z=y*h, k=far/(far-z);
      return [(a*x-b*y*v)*k,(b*x+a*y*v)*k,k,z];
    };
  }
  const sunRail=hoop(109+42*start,1.09-.50*start+.49*sin(.186*phase)*start,angle);
  const moonRail=hoop(109+15*start,-.91+.3192*start+.37*sin(.242*phase)*start,
    angle-.65*sin(phase*.176)*start);
  // The two wheels slow ever so slightly as the moon catches the sun.
  const advance=.19*u(218.89,223.86)+.71*u(222.45,233.25)+.2*u(230,239.16)
    +.62*u(235.98,247.38)+.28*u(244,253.7)+.25*fold;
  const solar=-PI*.5*advance, lunar=PI-solar;
  const S=sunRail(solar), M=moonRail(lunar);
  // The fixed brass plate conceals the distant half of each rail.
  function behind() {
    c.save();
    c.beginPath();c.rect(-236,-236,472,472);
    for(const [x,r] of [[-109,42],[0,62],[109,42]]) {
      c.moveTo(x+r,0);c.arc(x,0,r,0,tau);
    }
    c.clip('evenodd');
  }
  if(arc>.001) {
    const chart=span(t,218.89,227.86,248.78,255.56);
    if(chart>.001) {
      // Meridians pivot between the two end jewels. Their tips cross the
      // frame and the reflected sky moves inside them at different speeds.
      const pole=angle+.25*sin(.24*phase);
      const r=163*frame, a=cos(pole), b=sin(pole);
      const spin=.116*phase+.18*sin(phase*.27);
      behind();
      c.beginPath();
      for(let j=0;j<7;j++){
        const l=spin+j*tau/7;
        for(let i=0;i<=32;i++) {
          const v=i*PI/32, y=-r*cos(v), x=r*sin(v)*cos(l);
          const k=far/(far-r*sin(v)*sin(l));
          if(i)c.lineTo(k*(a*x-b*y),k*(a*y+b*x));
          else c.moveTo(k*(a*x-b*y),k*(a*y+b*x));
        }
      }
      line(c,skyBlue,1.12,.45*chart);
      for(const side of [-1,1]) {
        const x=side*b*r, y=-side*a*r;
        c.beginPath();c.moveTo(x*.89,y*.89);c.lineTo(x*1.15,y*1.15);
        line(c,dark,3.35,chart);line(c,cream,1.34,chart);
        disc(c,x,y,6.7,dark,chart);disc(c,x,y,5,bronze,chart);
        disc(c,x-1.52,y-1.84,2.6,pearl,chart);
      }
      c.restore();
    }

    function belt(rail,front,blue) {
      const a=arc*(front?1:.63);
      const start=(front===blue)?PI:0;
      const extent=PI*(.03+.97*u(216.64,blue?224.78:222.45));
      const lo=start+(front?0:PI-extent);
      const thick=(blue?3.4:5.65)*(.28+.72*u(218.89,224.92));
      const face=c.createLinearGradient(-150,-82,151,49);
      const shades=blue?['#372b18','#a59681','#463925','#463925','#b5a690']:
        ['#756752','#efe3ce','#948672','#e5d7bf','#857762'];
      for(let j=0;j<5;j++)face.addColorStop(j*.25,shades[j]);
      c.beginPath();
      const count=q<.5?36:54;
      for(let j=0;j<=count;j++){
        const [x,y]=rail(lo+extent*j/count,thick);
        if(j)c.lineTo(x,y);else c.moveTo(x,y);
      }
      for(let j=count;j>=0;j--){
        const [x,y]=rail(lo+extent*j/count,-thick);
        c.lineTo(x,y);
      }
      c.closePath();
      fill(c,face,a);
      line(c,dark,1.44,a);
      // The divisions turn with the relevant hand of the instrument.
      const zero=blue?lunar:solar;
      c.beginPath();
      const n=blue?36:72;
      for(let j=0;j<n;j++){
        const p=frac((zero-lo)/tau+j/n)*tau;
        if(p>extent)continue;
        const [x,y]=rail(lo+p,.92*thick);
        const [xx,yy]=rail(lo+p,thick*(blue?-.39:j%3?.15:-.77));
        c.moveTo(x,y);c.lineTo(xx,yy);
      }
      line(c,blue?cream:dark,blue?1.11:.98,a*startMarks);
      c.beginPath();
      for(let j=0;j<=count;j++){
        const [x,y]=rail(lo+extent*j/count,-thick*.66);
        if(j)c.lineTo(x,y);else c.moveTo(x,y);
      }
      line(c,blue?'#b5a690':pearl,1.16,a*.86);
    }
    const startMarks=u(220.29,224.88);
    behind();belt(sunRail,false,false);belt(moonRail,false,true);c.restore();

    // Machined sockets at the fixed axle, seen as the spheres leave it.
    for(const side of [-1,1]){
      const x=109*side, a=arc*start;
      ring(c,x,0,19.6,copper,1.54,a);
      ring(c,x,0,15.36,dark,1.16,a);
      ring(c,x,0,7.3,dark,1.34,a*.72);disc(c,x,0,6.42,side>0?bronze:skyBlue,a*.35);
      disc(c,x-2.13,-1.88,2.18,pearl,a*.78);
    }
    belt(moonRail,true,true);belt(sunRail,true,false);
    if(body>.001) {
      // The solar plate is further away than the satellite at conjunction.
      const [x,y,k]=S, r=(12.4+13.6*start)*k*(1-.82*fold);
      wash(c,x,y,3.89*r,3.89*r,'#c5b6a0',body*(.6+.4*eclipse));
      const sun=c.createRadialGradient(x-.14*r,y-.3*r,.02*r,x,y,r);
      sun.addColorStop(0,pearl);sun.addColorStop(.55,'#efe3ce');
      sun.addColorStop(.91,'#d5c6b0');sun.addColorStop(1,'#857762');
      disc(c,x,y,r,sun,body);ring(c,x,y,r,wood,1.42,body);
      ring(c,x,y,r*1.1,cream,1.86,body);
      c.beginPath();
      for(let j=0;j<47;j++) {
        const p=tau*j/47+.065*phase;
        const h=r*(1.23+.09*cos(73*j)+.4*eclipse*(1+sin(j*3.41)));
        c.moveTo(x+r*1.1*cos(p),y+r*1.1*sin(p));
        c.lineTo(x+h*cos(p),y+h*sin(p));
      }
      line(c,pearl,1.51,body*start);
      const [mx,my,m]=M, mr=(11+8.41*start)*m*(1-.82*fold);
      // Phase is determined by the projected Sun. The far rim catches
      // the last sliver of daylight as the lunar face darkens.
      const dx=x-mx,dy=y-my, dist=max(.001,Math.hypot(dx,dy));
      c.save();c.translate(mx,my);c.scale(mr,mr);
      const ax=dx/dist,ay=dy/dist, shade=1-eclipse;
      const moon=c.createRadialGradient(ax*.86*shade,ay*.86*shade,.05,0,0,1.86);
      moon.addColorStop(0,'#f6f2d1');
      moon.addColorStop(.23,'#b5a690');moon.addColorStop(.68,skyBlue);moon.addColorStop(1,'#281f14');
      disc(c,0,0,1,moon,body);
      c.save();c.beginPath();c.arc(0,0,1,0,tau);c.clip();
      c.beginPath();
      for(let j=0;j<37;j++){
        const dx=frac(j*.61803)*2-1,dy=frac(j*.284)*2-1;
        c.moveTo(dx,dy);c.lineTo(dx+.3,dy-.11);
      }
      line(c,dark,.044,body*.42);
      disc(c,0,0,1,'#372b18',eclipse*body*.98);
      c.restore();
      ring(c,0,0,1,dark,.06,body);
      c.restore();
      if(eclipse>.005)spark(c,mx+.78*mr,my-.66*mr,12.8,pearl,eclipse);
    }
  }
  // On "free", a moving point carries the last glint back to the seed.
  if(t>254.73) {
    const light=span(t,254.73,257.05,260.35,261.9);
    const point=u=>[468*u+39*sin(PI*u),-85*u-79*sin(PI*u)+31*sin(2*PI*u)];
    const [x,y]=point(launch);
    c.beginPath();c.moveTo(x,y);
    for(let i=1;i<=21;i++){
      const [u,v]=point(max(0,launch-i*.013));
      c.lineTo(u,v);
    }
    line(c,cream,1.72,light);
    wash(c,x,y,54,54,'#d5c6b0',light*.84);
    spark(c,x,y,7+8*(1-launch),pearl,light);
  }
  c.restore();
}

// On the last, bare vocal a single tree grows out of the central opening.
// Distances along the grain determine *when* the cambium arrives. Forks
// remain attached through the wind load, including after a backwards seek.
const codaTree=(()=>{
  let limbs, crowns, structural;
  const bark='#4b3420';
  function cutWood(){
    limbs=[];
    // Curves carry half-width as a third coordinate. A new fork begins at
    // a knot along the older branch, never at the centre of the design.
    function b(start,duration,...knots){
      const p=[];
      for(let n=1;n<knots.length;n++) {
        const a=knots[max(0,n-2)],u=knots[n-1],v=knots[n],z=knots[min(knots.length-1,n+1)];
        const steps=Math.ceil(Math.hypot(v[0]-u[0],v[1]-u[1])/4);
        for(let j=0;j<steps;j++) {
          const f=j/steps,w=1-f;
          const axis=k=>mix(u[k],v[k],f*f*(3-2*f))+f*w*.5*(w*(v[k]-a[k])-f*(z[k]-u[k]));
          p.push([axis(0),axis(1),mix(u[2],v[2],f)]);
        }
      }
      p.push(knots[knots.length-1]);
      const root=p[0][1]>0 && p[0][1]<=p[p.length-1][1];
      limbs.push({start,duration,p,root});
    }
    // Submerged roots split and seek channels between the stones.
    b(261.56,4.33,[0,24,7],[-6,47,6],[-2,65,4],[-22,92,3],[-21,120,1.7],[-37,147,.2]);
    b(262.4,4.2,[-6,44,4],[14,64,3],[56,77,2],[71,98,1],[108,119,.1]);
    b(263.1,4.7,[-3,63,4],[-47,75,2.3],[-83,99,1.7],[-121,108,.98],[-165,148,.14]);
    b(263.9,4.8,[-15,83,4],[17,99,2.7],[33,147,1.6],[51,172,.1]);
    b(264.3,4.89,[38,73,2.3],[79,64,2],[127,84,1.32],[159,109,.75],[197,119,.15]);
    b(265.1,5,[-27,70,2],[-82,68,1.1],[-122,82,.78],[-177,85,.13]);
    b(265.52,4,[-72,94,1.44],[-60,118,1],[-82,142,.81],[-96,168,.18]);
    b(265.7,4,[58,80,1.83],[57,115,1.37],[84,135,.96],[127,149,.1]);
    b(266.31,4.76,[15,98,1.8],[3,128,1.34],[15,159,.75],[1,190,.15]);
    // The trunk leans into the easterly before its long leeward limb.
    b(265.15,4.58,[-14,-34,8.6],[-16,-50,9],[-13,-66,10],[9,-97,8],
      [7,-121,6.5],[33,-143,5],[36,-170,4],[56,-184,3],[69,-208,1.1],[103,-224,.18]);
    b(265.98,2.8,[-12,-37,5],[5,-45,4.6],[6,-72,4],[-2,-96,2],[7,-119,.76]);
    b(266.64,3.14,[-1,-83,6.2],[-34,-98,5],[-60,-127,4],[-97,-139,2],
      [-118,-163,1.2],[-146,-171,.1]);
    b(267.16,3.75,[9,-99,6],[40,-110,5],[83,-101,4.65],[103,-114,4],[147,-113,3.5],
      [184,-129,2.45],[227,-127,1.24],[257,-140,.14]);
    b(267.46,3.5,[-33,-97,4],[-67,-93,3],[-113,-111,2.24],[-143,-104,1.56],[-176,-113,.2]);
    b(267.85,2.69,[17,-133,4.14],[-10,-141,3.3],[-28,-166,2.6],[-59,-177,1.62],[-83,-202,.14]);
    b(268.22,2.78,[35,-150,3.83],[69,-155,3.1],[89,-176,2.43],[119,-179,1.7],[152,-205,.2]);
    b(268.49,2.81,[77,-102,3.25],[88,-134,2.96],[117,-154,2.32],[167,-156,1.63],[207,-177,.2]);
    b(268.66,2.58,[41,-176,3.26],[19,-185,2.45],[2,-204,1.35],[-28,-218,.16]);
    b(268.87,2.03,[-68,-131,2.34],[-70,-159,1.4],[-83,-176,.19]);
    b(268.92,2.32,[-103,-109,2.05],[-133,-130,1.4],[-167,-134,.72],[-193,-146,.16]);
    b(269.17,2.57,[146,-113,2.67],[186,-97,2],[225,-96,1.33],[276,-110,.15]);
    b(269.18,2.2,[91,-176,1.8],[95,-192,1.54],[129,-214,.12]);
    b(269.34,2.08,[-58,-176,1.67],[-45,-189,1.22],[-32,-207,.14]);
    b(269.81,2.17,[150,-113,2],[143,-137,1.4],[166,-155,.24]);
    b(269.78,2.21,[186,-129,1.86],[205,-147,1.3],[236,-151,.1]);
    b(269.92,2.03,[-131,-106,1.22],[-142,-82,.77],[-161,-76,.1]);
    b(270.4,1.57,[213,-96,1.45],[225,-77,1.2],[251,-68,.14]);
    // Connect the roots to the trunk along the left lip. Leave clear sky
    // above the perched bird. The small fork is part of the supporting limb.
    const innerStem=limbs.length;
    b(262.94,2.46,[-3,38,6.1],[-1,29,7],[-12,25,6.4],[-24,18,5.1],[-32,7,4.3],
      [-32,-6,5],[-25,-14,4],[-16,-26,6.4],[-14,-34,8.3],[-16,-43,4]);
    b(269.095,1.11,[-25,17,4.3],[-11,17,3.6],[2,18,2.6],[14,17,2.25],
      [23,14,1.75],[32,13,.95],[38,9,.18]);
    b(269.79,.92,[21,15,1.5],[26,19,1.1],[30,19,.69],[34,17,.1]);
    b(269.88,.69,[27,13,1.25],[29,7,.85],[33,4,.1]);
    structural=limbs.length;
    // Tiny hooked branchlets are fixed in the wood of the parent limb.
    const count=innerStem;
    for(let i=0;i<count;i++) {
      const {p,start,duration,root}=limbs[i];
      for(let k=0;k<(root?5:3);k++) {
        const key=i*31+k;
        const f=.31+.59*frac(.384*key);
        const [x,y,r]=p[floor(f*(p.length-1))];
        const d=(key%2?1:-1)*(11+20*frac(key*.81));
        const e=(root?1:-1)*(11+21*frac(key*.585));
        const width=min(r,1.13);
        b(start+duration*(f+.1),1.72,[x,y,width],[x+d*.33,y+e*.64,.6],
          [x+d*.82,y+e*.77,.44],[x+d,y+e,.11]);
      }
    }
  }

  // Hand-coloured stipple plates for the far, middle and near foliage.
  // The silhouette is cut by leaf pairs and a few dry, overhanging sprays.
  function cutLeaves(count=6){
    if(!crowns)crowns=[];
    for(let n=crowns.length;n<count;n++) {
      const stamp=document.createElement('canvas');
      stamp.width=202;stamp.height=126;
      const g=stamp.getContext('2d');
      g.translate(101,69);g.scale(2,2);
      let seed=3271+n*17;
      const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      for(let i=0;i<23;i++) {
        const x=rand()*72-36,y=rand()*16-11+5*sin(.12*x+n);
        const w=3.7+9.8*rand(),h=4+8*rand();
        g.beginPath();
        for(let j=0;j<31;j++){
          const a=tau*j/31;
          const r=.79+.35*rand();
          g.lineTo(x+w*r*cos(a),y+h*r*sin(a));
        }
        g.closePath();fill(g,i%3?'#756752':'#a59681',.82);
        line(g,bark,.91,.91);
      }
      for(let i=0;i<215;i++) {
        const x=(rand()-.5)*87, u=rand(), y=(u-.56)*(35-abs(x)*.31)+5*sin(x*.12+n);
        const h=1.8+rand()*4,d=2+rand()*5;
        g.beginPath();g.moveTo(x,y);
        g.quadraticCurveTo(x+d*.45,y-h*.1,x+d,y-h);
        g.quadraticCurveTo(x+d*.2,y-h,x,y);
        fill(g,u>.7?(i%2?wood:bark):[cream,'#c5b6a0','#948672','#e5d7bf'][i%4],.98);
        line(g,bark,.81,.89);
      }
      crowns.push(stamp);
    }
  }
  const canopy=[
    [-173,-153,.62],[-113,-181,.95],[-63,-204,.81],[6,-217,.99],[74,-220,1],
    [124,-206,.88],[161,-188,.76],[217,-159,.82],[260,-130,.73],
    [-151,-117,.77],[-95,-139,.75],[-46,-175,.61],[26,-192,.65],
    [110,-175,.88],[171,-155,.85],[229,-102,.72],[265,-92,.51],
    [-158,-80,.39],[-71,-100,.62],[69,-142,.48],[128,-135,.62],[236,-71,.39]
  ];
  prepareAt(261.56,()=>{if(!limbs)cutWood();});
  for(let i=0;i<6;i++)prepareAt(265+i*.2,()=>cutLeaves(i+1));
  return function codaTree(c,s,q) {
    const t=s.t;
    if(t<=261.56)return;
    if(!limbs)cutWood();
    if(t>264 && (!crowns||crowns.length<6))cutLeaves();
    c.save(); c.translate(X,Y);
    const bend=step(267,273.4,t);
    const sway=(x,y)=>y<0?((y+23)/202)**2*(9*(bend-1)+4.3*sin(t*1.23+x*.004)+1.7*sin(t*2.2+y*.019)):0;
    wash(c,11,-155,235,109,'#efe3ce',.53*step(266,271.8,t));
    const canopyTime=step(268.89,272.58,t);
    function leaves(from,to) {
      if(!canopyTime)return;
      for(let i=from;i<to;i++){
        const [x,y,size]=canopy[i];
        const v=step(.06+.033*i,.46+.024*i,canopyTime);
        if(!v)continue;
        c.save();c.translate(x+sway(x,y),y+1.6*sin(2*t+i));
        c.rotate(-.11+.12*sin(i*79)+.034*sin(t*2+i));
        c.globalAlpha=.93*v;
        c.drawImage(crowns[i%6],-50*size*v,-35*size*v,101*size*v,63*size*v);
        c.restore();
      }
    }
    leaves(0,9);
    let index=0;
    for(const {start,duration,p,root} of limbs){
      index++;
      if(t<=start || (q<.55&&index>structural&&index%3===0))continue;
      const a=step(start,start+duration,t);
      const n=p.length-1;
      const top=a*n;
      const width=step(0,.58,a);
      const alpha=step(0,.21,a)*(root?.74:.98);
      if(!alpha) continue;
      const fine=index>structural;
      function vein(offset) {
        c.beginPath();
        for(let j=0;j<=Math.ceil(top);j++){
          const f=min(j,top), k=min(n-1,floor(f));
          const [x0,y0,r0]=p[k],[x1,y1,r1]=p[k+1];
          const x=mix(x0,x1,f-k), y=mix(y0,y1,f-k);
          const r=mix(r0,r1,f-k)*width*unit((top-f)*.35);
          const d=r*(offset+.08*sin(f*.79+index));
          const l=sqrt((x1-x0)**2+(y1-y0)**2)||1;
          c.lineTo(x+sway(x,y)+(y1-y0)*d/l,y-(x1-x0)*d/l);
        }
      }
      if(fine) {
        vein(0);line(c,bark,.97,alpha*.87);
        continue;
      }
      vein(-1);
      for(let j=Math.ceil(top)-1;j>=0;j--){
        const [x,y,r]=p[j], [xx,yy]=p[j+1];
        const d=r*width*unit((top-j)*.35)*(1+.1*sin(j*.67+index))/(sqrt((xx-x)**2+(yy-y)**2)||1);
        c.lineTo(x+sway(x,y)+(yy-y)*d,y-(xx-x)*d);
      }
      c.closePath(); fill(c,bark,alpha);line(c,bark,1.1,alpha);
      vein(.32);line(c,'#b5a690',index<12?1.75:1.16,alpha*.93);
      if(index<=18) {vein(-.48);line(c,cream,.92,.9*alpha);}
    }
    leaves(9,canopy.length);
    c.restore();
  };
})();

// A second scale of the same landscape appears in the three wells. Keep
// their engraved edges visible. All trajectories are functions of song time.
function threeWells(c,s,q){
  const {t,air}=s;
  if(t<10.88||t>=218.89)return;
  c.save();c.translate(X,Y);
  // The crests ride up the two sides of the aperture on the inhalation.
  // The rail carries the salt glint into the centre just as the rain starts.
  if(t<27){
    const tide=span(t,10.88,14.9,16.86,21.64);
    const lift=step(10.88,16.86,t);
    for(const d of [-1,1]) {
      c.save(); c.scale(d,1);
      for(let k=0;k<3;k++){
        const r=156-k*6, a=PI*.49-lift*1.78+k*.12;
        ring(c,0,0,r,wood,2.5,.63*tide,a,a+.48);
        ring(c,0,0,r-1,pearl,1.65,.93*tide,a,a+.48);
        if(!k)spark(c,r*cos(a),r*sin(a),6+5*air,pearl,tide);
      }
      c.restore();
    }
    const salt=span(t,16.86,19,21.3,26.1);
    if(salt){
      for(let j=0;j<24;j++){
        const u=frac(j*.618), fall=step(19.6+u*3.6,21+u*4.1,t);
        const x=(j%2?-1:1)*(112+37*cos(j*7.35)*(1-fall));
        const y=(1-fall)*(-53-41*sin(j*2.3))+.7*fall;
        const a=salt*(1-fall)*step(16.86+u*2,18.5+u*2,t);
        c.beginPath();c.moveTo(x,y);c.lineTo(x-2*fall,y+4+14*fall);
        line(c,wood,2.7,a*.64);line(c,pearl,1.48,a);
      }
    }
  }
  if(t>25.9 && t<53.5){
    // A reflection of the gulls sweeps through the wells. Their silver
    // edges become the layered contours of the sleeping stone.
    const stone=span(t,27.02,30.78,33.62,39.1);
    for(let j=0;j<3;j++){
      const u=step(25.91+j*.68,31.45+j*.77,t), x=-178+356*u;
      const y=-73-54*sin(u*PI)+j*12;
      const a=sin(u*PI);
      if(a>.001){
        c.beginPath(); c.moveTo(x-67*u,y+u*19);
        c.quadraticCurveTo(x-13,y-5,x,y);
        line(c,wood,2.7,.44*a);line(c,pearl,1.56,a);
        c.beginPath(); c.moveTo(x-20,y-12);c.quadraticCurveTo(x-2,y-10,x,y);
        c.quadraticCurveTo(x+9,y-9,x+24,y-8);
        line(c,ink,3.6,.87*a);line(c,cream,1.2,a);
      }
    }
    if(stone){
      c.save();c.beginPath();c.arc(0,0,40,0,tau);c.clip();
      c.beginPath();
      for(let j=0;j<10;j++){
        const y=25-j*4+2*sin(.55*t+j*.38);
        c.moveTo(-42,y+5);c.bezierCurveTo(-10,y+12,-13,y-21,17,y-4);
        c.quadraticCurveTo(23,y+2,43,y-6);
      }
      line(c,wood,2.13,stone*.83);line(c,pearl,.68,stone);
      c.restore();
    }
    const root=span(t,32.8,36.7,44.45,51.4);
    if(root){
      // One strand splits as it descends. The rising water lifts the
      // finer ends sideways, leaving the same luminous path as the core.
      const growth=step(32.8,41.22,t), lift=step(40.75,47.89,t);
      for(let rank=0;rank<3;rank++){
        c.beginPath();
        const count=rank===0?1:rank===1?7:19;
        for(let j=0;j<count;j++){
          const k=rank===2?(j%7):j;
          const d=(k-3)/3, start=rank===0?0:rank===1?.22+.17*abs(d):.6+.18*frac(j*.383);
          const end=min(growth,rank===0?.69:rank===1?.99:1);
          if(end<=start)continue;
          for(let l=0;l<=12;l++){
            const u=mix(start,end,l/12), f=max(0,u-.22-.17*abs(d));
            const fork=rank===2?(j%2?1:-1)*(u-start):0;
            const x=5*sin(12*u)+u*4*sin(6*u+t)+
              (rank?d*(235*f+13*sin(21*f))+fork*(103+40*sin(j)):0);
            const y=71+129*u+11*sin(11*u)*u+fork*47-54*lift*u*u;
            if(l)c.lineTo(x,y);else c.moveTo(x,y);
          }
        }
        line(c,ink,[6.4,3.5,1.7][rank],.87*root);
        if(rank!==2)line(c,cream,rank?.97:2.7,.88*root);
      }
    }
    if(s.mirror)for(const d of [-1,1]){
      const u=step(44.6,49.08,t);
      const x=109*d*(1-u);
      const y=(1-u)*22*sin(PI*u);
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+17*d,7,x+35*d,1);
      line(c,wood,3,s.mirror);line(c,pearl,1.75,s.mirror);
      spark(c,x,y,9+5*air,pearl,s.mirror);
    }
  }
  if(t>54.4 && t<97.9){
    // Paired fiddleheads trace the inner wall, answering left and right.
    // Cut all leaflets of one side with a single outline and vein path.
    const a=span(t,54.4,59.79,89.1,97.9);
    for(const d of [-1,1]){
      const g=step(d<0?54.4:57.8,d<0?67.3:70.11,t);
      if(!g)continue;
      c.save();c.scale(d,1);
      const lean=.09*sin(s.flow*1.3)+d*s.tilt*.32;
      function at(u){
        const b=1.52-2.55*u+lean*u*u;
        const r=149+5*sin(6*u+t*.78)-40*u**7;
        return [r*cos(b),r*sin(b)];
      }
      c.beginPath();
      for(let i=0;i<=30;i++)c.lineTo(...at(i*g/30));
      const [x,y]=at(g);
      for(let i=1;i<=26;i++){
        const p=i/26,r=16*(1-p), b=8.7*p;
        c.lineTo(x-16+r*cos(b),y-r*sin(b));
      }
      line(c,ink,4.4,a*.89);line(c,cream,1.74,a*.92);
      const veins=new Path2D();
      c.beginPath();
      for(let k=1;k<=23;k++){
        const u=k/25, v=step(u-.05,u+.07,g);
        if(!v)break;
        const [px,py]=at(u),[xx,yy]=at(u+.04);
        const length=Math.hypot(xx-px,yy-py)||1;
        const side=k%2?-1:1, dx=(xx-px)/length,dy=(yy-py)/length;
        const b=(13+22*sin(PI*u))*v;
        const w=side*b*(.72+.08*sin(t*1.49+u*5));
        const tx=px+b*.69*dx-w*dy,ty=py+b*.69*dy+w*dx;
        c.moveTo(px,py);c.quadraticCurveTo(px+dx*b,py+dy*b,tx,ty);
        c.quadraticCurveTo(px-dy*w*.71,py+dx*w*.71,px,py);
        veins.moveTo(px,py);veins.lineTo(tx,ty);
      }
      fill(c,wood,a*.84);line(c,ink,1.4,a);
      c.globalAlpha=a*.94;c.strokeStyle=cream;c.lineWidth=1.05;c.stroke(veins);
      c.restore();
    }
  }
  if(t>99 && t<133){
    // The pine and glass stay in the emblem beneath the open sky.
    const pine=span(t,106,113.58,121.4,130);
    if(pine){
      c.save();c.translate(83,-54);c.scale(.48,.48);
      const g=step(106,114.9,t);
      c.globalAlpha=pine;
      drawTidePine(c,t,.3,g,-.19+.18*sin(s.flow));
      c.restore();
    }
    if(s.glass) {
      const k=step(108.48,112.59,t);
      ring(c,0,0,38,pearl,4.5,s.glass,-PI/2,2*PI*k-PI/2);
      spark(c,38*sin(tau*k),-38*cos(tau*k),12,pearl,s.glass);
    }
    if(s.moss){
      c.beginPath();
      for(let j=0;j<29;j++){
        const x=(j-14)*6.3,b=10+12*sin(.31*j-t*1.44)+11*air;
        const y=158-x*x/301;
        c.moveTo(x,y);c.quadraticCurveTo(x+3,y-b/2,x+6*cos(t+j),y-b);
      }
      line(c,wood,2.2,s.moss);line(c,cream,.91,s.moss);
    }
  }
  if(t>147 && t<190.5){
    // The near school crosses the same horizon in opposite directions.
    // It separates into a passage for the whale and gathers in its wake.
    const a=span(t,147,151.55,158.74,165)+span(t,174,179.76,183.54,190.5);
    if(a){
      const lift=step(151.55,155.35,t)-step(179.76,186.13,t);
      for(let row=0;row<2;row++){
        c.beginPath();
        const count=q<.5?16:24;
        for(let i=0;i<count;i++){
          const u=tau*i/count+.72*t;
          const z=cos(u), f=sin(u);
          if((z>0)!==!!row)continue;
          const k=15*sin(i*16.8+t*1.4);
          const x=(132+k)*f, y=(49+19*lift+k*.42)*sin(2*u)+6*cos(3*u+t);
          const b=Math.atan2((98+38*lift)*cos(2*u),132*z);
          const dx=cos(b),dy=sin(b), w=7+row*3, beat=2.4*sin(5.8*t+i*10.1);
          c.moveTo(x+w*dx,y+w*dy);
          c.quadraticCurveTo(x-5*dy,y+5*dx,x-w*dx,y-w*dy);
          c.lineTo(x-1.72*w*dx-(beat+4)*dy,y-1.72*w*dy+(beat+4)*dx);
          c.lineTo(x-1.72*w*dx-(beat-4)*dy,y-1.72*w*dy+(beat-4)*dx);
          c.quadraticCurveTo(x+5*dy,y-5*dx,x+w*dx,y+w*dy);
        }
        fill(c,ink,a*(row?.91:.6));line(c,cream,1.31,a*.88);
      }
    }
  }
  if(t>189.72 && t<218.89){
    // A single seed survives the flood. The first pair of leaves reuses
    // the silhouette of the eagle's wings before the eclipse takes over.
    const a=span(t,189.72,196.35,214.5,218.89), g=step(201.62,205.55,t);
    const h=step(194.33,198.08,t)-step(199.12,204.74,t);
    const r=step(210.73,216.64,t);
    const flood=span(t,189.72,195,200.2,205.55);
    if(flood){
      c.save();c.beginPath();c.arc(0,0,164,0,tau);c.clip();
      for(let k=0;k<5;k++){
        c.beginPath();
        for(let j=0;j<=42;j++){
          const x=-168+j*8;
          const y=136-151*h+12*k+11*sin(.038*x+t*2.3-.33*k)+6*cos(.061*x-t*1.57);
          c.lineTo(x,y);
        }
        line(c,ink,4.2,flood*.34);line(c,pearl,2.2,flood*.92);
      }
      c.restore();
    }
    c.save();c.translate((1-g)*13*sin(t*1.35),7-31*h+3*sin(2*t)+10*g);c.rotate(.23*sin(t*1.43)*(1-g));
    c.beginPath();c.ellipse(0,0,12-5*g,7,.17,0,tau);fill(c,wood,a);line(c,ink,2,a);
    if(g){
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(6,-9*g,-5,-22*g,0,-34*g);
      line(c,ink,4,a);line(c,cream,1.44,a);
      for(const d of [-1,1]){
        const b=step(d<0?0:.25,1,g);
        c.save();c.translate(0,-32*g);c.scale(d,1);c.rotate(.13*sin(t*1.27+d)-.48*r);
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(6*b,-20*b,31*b,-16*b);
        c.quadraticCurveTo(23*b,5*b,0,0);
        fill(c,wood,a);line(c,ink,1.49,a);
        c.beginPath();c.moveTo(0,0);c.lineTo(26*b,-14*b);line(c,cream,1.2,a);
        c.restore();
      }
    }
    c.restore();
  }
  c.restore();
}

function paint(c,s,q) {
  const {t}=s;
  const light=step(0,13.11,t);
  atmosphere(c,s,q);
  sky(c,s,q);
  c.globalAlpha=(.25+.75*light)*(1-.6*s.dusk);
  drawRidge(c,s.flow,q,s.rise,s.sun,s.night,s.shadow);
  c.globalAlpha=1;
  headland(c,s,q);
  water(c,s,q);
  riverLace(c,s,q);
  if(t<100) seaRelief(c,s,q);
  if(t>51.4 && t<96.2) innerValley(c,s,q);
  dial(c,s,q);
  threeWells(c,s,q);
  foreshore(c,s,q);
  undergrowth(c,s,q);
  if(t<100) tidemark(c,s,q);
  if(t<127) forest(c,s,q);
  inkStory(c,s,q);
  passage(c,s,q);
  bridge(c,s,q);
  if(t>67.5 && t<101.5) drawGarden(c,s,q);
  if(t>144 && t<191.8) shoal(c,s,q);
  if(t>158 && t<185.7) drawWhale(c,s,q);
  if(t>216.64 && t<261.9) armillary(c,s,q);
  if(t>228 && t<263.5) drawWings(c,s,q);
  if(t>261.56) codaTree(c,s,q);
  c.globalAlpha=1;
  drawGulls(c,t,q);
}
// The page owns the single animation clock, including retries and seeks.
document.currentScript?.mountNature?.(paint,score,prepareNext);
})();

