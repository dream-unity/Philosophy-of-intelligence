/**
 * The six persistent channels are the body. Every visible deformation comes
 * from the engine's continuous coupling, gate, controller, or carried charge.
 * No independent decorative shape and no discrete scene replacement.
 */
import { legalAction } from './engine.mjs?v=field4';

const NS = 'http://www.w3.org/2000/svg';
const NODES = [
  {name:'Sun',key:'A',color:'#aa853c'},
  {name:'Moon',key:'F',color:'#82719d'},
  {name:'Leaf',key:'J',color:'#488465'},
  {name:'Wave',key:'L',color:'#427f96'},
];
const PAIRS = [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
const clamp = (x,a,b) => Math.max(a,Math.min(b,Number(x)||0));
const lerp = (a,b,t) => a+(b-a)*t;
const nodeOK = x => Number.isInteger(x)&&x>=0&&x<4;
const svg = (tag,attrs={}) => {
  const el=document.createElementNS(NS,tag);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));
  return el;
};
const set = (el,attrs) => {
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));
};
const poly = points => points.map((p,i)=>(i?'L ':'M ')+p.x.toFixed(2)+' '+p.y.toFixed(2)).join(' ');
const cubic = (path,t) => {
  const u=1-t;
  return {
    x:u*u*u*path.a.x+3*u*u*t*path.c1.x+3*u*t*t*path.c2.x+t*t*t*path.b.x,
    y:u*u*u*path.a.y+3*u*u*t*path.c1.y+3*u*t*t*path.c2.y+t*t*t*path.b.y,
  };
};
const tangent = (path,t) => {
  const p=cubic(path,Math.max(0,t-.002)),q=cubic(path,Math.min(1,t+.002));
  const length=Math.hypot(q.x-p.x,q.y-p.y)||1;
  return {x:(q.x-p.x)/length,y:(q.y-p.y)/length};
};
const pointAtOffset = (path,t,offset) => {
  const p=cubic(path,t),d=tangent(path,t);
  return {x:p.x-d.y*offset,y:p.y+d.x*offset};
};

export class FlowScene {
  constructor(mount,onAction=()=>{}) {
    if(!mount)throw new Error('FlowScene requires a mount.');
    this.mount=mount;this.onAction=onAction;
    this.model={state:[2,1,2,1],field:null,selected:null,goal:null,goalNodes:[],active:false,paused:false,motion:true};
    this.width=1;this.height=1;this.nodeSize=100;this.points=[];this.paths=[];
    this.lastNow=null;this.lastDraw=-1;this.lastA11y=-1;this.lastFieldProgress=null;this.particles=[];this.phaseOffsets=PAIRS.map(()=>0);
    this.reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
    this.frameElement=document.createElement('div');
    this.frameElement.className='flow-frame field-frame';
    this.frameElement.setAttribute('role','group');
    this.frameElement.setAttribute('aria-label','Continuously changing relational object');
    this.svg=svg('svg',{class:'flow-svg field-svg',role:'img','aria-labelledby':'field-title field-description'});
    this.title=svg('title',{id:'field-title'});
    this.title.textContent='Six continuously changing relationships';
    this.description=svg('desc',{id:'field-description'});
    this.defs=svg('defs');
    this.svg.append(this.title,this.description,this.defs);
    this.meshLayer=svg('g',{'data-relational-body':'','aria-hidden':'true'});
    this.controlLayer=svg('g',{'aria-hidden':'true'});
    this.actionLayer=svg('g',{'aria-hidden':'true'});
    this.svg.append(this.meshLayer,this.controlLayer,this.actionLayer);
    this.views=PAIRS.map(([a,b],i)=>this.createChannel(a,b,i));
    this.selectionPath=svg('path',{class:'field-choice-path'});
    this.selectionHead=svg('path',{class:'field-choice-head',d:'M 0 0 L -11 -6 L -8 0 L -11 6 Z'});
    this.actionLayer.append(this.selectionPath,this.selectionHead);
    this.frameElement.append(this.svg);
    this.buttons=NODES.map((node,i)=>{
      const button=document.createElement('button');
      button.type='button';button.className='reservoir field-node';button.dataset.node=String(i);
      button.style.setProperty('--node-color',node.color);button.disabled=true;
      const shell=document.createElement('span');shell.className='reservoir-shell';shell.setAttribute('aria-hidden','true');
      const fill=document.createElement('span');fill.className='reservoir-fill';
      const band=document.createElement('span');band.className='reservoir-target-band';band.hidden=true;
      shell.append(fill,band);
      const content=document.createElement('span');content.className='reservoir-content';content.setAttribute('aria-hidden','true');
      const label=document.createElement('span');label.className='reservoir-name';label.textContent=node.name;
      const level=document.createElement('span');level.className='reservoir-level';
      const count=document.createElement('span');count.className='reservoir-count';count.textContent='0.0';
      const capacity=document.createElement('small');capacity.textContent='/4';
      const trend=document.createElement('span');trend.className='reservoir-trend';trend.textContent='steady';
      level.append(count,capacity);content.append(label,level,trend);
      const key=document.createElement('span');key.className='reservoir-key';key.textContent=node.key;key.setAttribute('aria-hidden','true');
      button.append(shell,content,key);button.addEventListener('click',()=>this.onAction(i));
      this.frameElement.append(button);
      return {button,fill,band,count,trend};
    });
    mount.replaceChildren(this.frameElement);
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(mount);
    this.resize();this.setWorld(this.model);
  }

  createChannel(a,b,index) {
    const id='field-gradient-'+index;
    const gradient=svg('linearGradient',{id,gradientUnits:'userSpaceOnUse'});
    const first=svg('stop',{offset:'0%','stop-color':NODES[a].color,'stop-opacity':'.27'});
    const middle=svg('stop',{offset:'48%','stop-color':NODES[a].color,'stop-opacity':'.13'});
    const last=svg('stop',{offset:'100%','stop-color':NODES[b].color,'stop-opacity':'.28'});
    gradient.append(first,middle,last);this.defs.append(gradient);
    const group=svg('g',{'data-live-edge':index,'data-pair':a+'-'+b,class:'field-channel'});
    const title=svg('title');
    const surface=svg('path',{class:'field-ribbon',fill:'url(#'+id+')'});
    const edgeA=svg('path',{class:'field-rim'}),edgeB=svg('path',{class:'field-rim'});
    const strands=Array.from({length:7},()=>svg('path',{class:'field-strand'}));
    const ribs=Array.from({length:11},()=>svg('path',{class:'field-rib'}));
    const spine=svg('path',{class:'field-spine'});
    const packets=Array.from({length:5},(_,j)=>svg('g',{class:'field-flow-packet'}));
    packets.forEach((p,j)=>p.append(svg('circle',{r:j%2?2.2:3.5}),svg('path',{d:'M -6 -3 L 0 0 L -6 3',fill:'none','stroke-width':'1.8'})));
    group.append(title,surface,...strands,...ribs,edgeA,edgeB,spine,...packets);
    this.meshLayer.append(group);
    const control=svg('g',{class:'field-controller'});
    const tether=svg('path',{class:'field-control-tether'});
    const aperture=svg('path',{class:'field-aperture'});
    const marker=svg('path',{class:'field-control-marker',d:'M 0 -8 L 8 0 L 0 8 L -8 0 Z'});
    const caption=svg('text',{class:'field-control-caption'});
    const controlTitle=svg('title');
    control.append(controlTitle,tether,aperture,marker,caption);this.controlLayer.append(control);
    return {a,b,index,group,title,gradient,first,middle,last,surface,edgeA,edgeB,strands,ribs,spine,packets,control,tether,aperture,marker,caption,controlTitle};
  }

  resize() {
    const rect=this.mount.getBoundingClientRect();
    this.width=Math.max(1,rect.width);this.height=Math.max(1,rect.height);
    const portrait=this.width<this.height*1.07;
    this.bodyHeight=this.height-12;
    this.bodyWidth=portrait?this.width-12:Math.min(this.width-48,this.bodyHeight*1.18);
    this.nodeSize=portrait?clamp(this.bodyWidth*.22,66,104):clamp(this.bodyHeight*.175,61,112);
    this.frameElement.style.setProperty('--node-size',this.nodeSize+'px');
    set(this.svg,{viewBox:'0 0 '+this.width+' '+this.height});
    this.lastDraw=-1;this.draw(performance.now(),true);
  }

  setWorld(next={}) {
    this.model={...this.model,...next};
    const selected=this.model.selected,targets=new Set(this.model.goalNodes||[]);
    this.buttons.forEach(({button},i)=>{
      button.disabled=!this.model.active||!!this.model.paused;
      button.classList.toggle('is-selected',selected===i);
      button.classList.toggle('is-goal',targets.has(i));
      button.setAttribute('aria-pressed',String(selected===i));
    });
    this.frameElement.classList.toggle('no-motion',this.model.motion===false||this.reducedMotion||!!this.model.paused);
    this.updateBands();
    this.updateFrame(next,true);
  }

  updateBands() {
    const conditions=this.model.goal?.conditions||[];
    this.buttons.forEach(({band,button},i)=>{
      const condition=conditions.find(c=>c.node===i);
      if(!condition){band.hidden=true;button.removeAttribute('data-target-low');button.removeAttribute('data-target-high');return;}
      const low=clamp(condition.low??(condition.op==='min'?condition.value:condition.op==='max'?0:Number(condition.value)-.25),0,4);
      const high=clamp(condition.high??(condition.op==='max'?condition.value:condition.op==='min'?4:Number(condition.value)+.25),0,4);
      band.hidden=false;band.style.bottom=(low*25)+'%';band.style.height=(Math.max(.08,high-low)*25)+'%';
      button.dataset.targetLow=String(low);button.dataset.targetHigh=String(high);
    });
  }

  updateFrame(next={},force=false) {
    if(next.state)this.model.state=next.state;
    if(next.field)this.model.field=next.field;
    if(next.progress!==undefined)this.model.progress=next.progress;
    const state=this.model.state;
    this.buttons.forEach(({button,fill,count,trend},i)=>{
      const value=clamp(state?.[i],0,4),velocity=Number(this.model.field?.velocity?.[i])||0;
      const text=value.toFixed(1);
      if(count.textContent!==text)count.textContent=text;
      fill.style.height=(value*25)+'%';
      button.dataset.charge=value.toFixed(4);
      const trendText=Math.abs(velocity)<.06?'steady':velocity>0?'rising':'falling';
      if(trend.textContent!==trendText)trend.textContent=trendText;
      trend.dataset.direction=velocity>0?'up':velocity<0?'down':'neutral';
      let available=true;try{available=legalAction(state,i);}catch{}
      button.classList.toggle('is-blocked-now',!available);
    });
    this.draw(performance.now(),force);
  }

  getLinks() {
    const links=this.model.field?.links||[];
    return PAIRS.map(([a,b],i)=>links.find(l=>(l.a===a&&l.b===b)||(l.a===b&&l.b===a))||{
      id:'pair-'+a+'-'+b,a,b,signedStrength:0,flux:0,gate:1,kind:'flow'
    });
  }

  computePoints(links) {
    const cx=this.width/2,cy=this.height/2;
    const pad=this.nodeSize*.52+4;
    const rx=Math.max(20,this.bodyWidth*.5-pad),ry=Math.max(20,this.bodyHeight*.5-pad);
    // Bounded identities; deformation depends on actual charge and coupling.
    const base=[
      {x:cx-rx*.06,y:cy-ry},
      {x:cx+rx,y:cy-ry*.025},
      {x:cx+rx*.055,y:cy+ry},
      {x:cx-rx,y:cy+ry*.04},
    ];
    const tension=[0,0,0,0],drift=[0,0,0,0];
    for(const link of links){
      const s=clamp(link.signedStrength,-4.5,4.5);
      tension[link.a]+=Math.abs(s);tension[link.b]+=Math.abs(s);
      drift[link.a]-=s;drift[link.b]+=s;
    }
    const amplitude=Math.min(22,this.bodyHeight*.035,this.bodyWidth*.045);
    return base.map((p,i)=>{
      const charge=clamp(this.model.state?.[i],0,4);
      const sideways=clamp(drift[i]/6,-1,1)*amplitude;
      const radial=clamp((tension[i]-4)/7,-.5,.5)*amplitude*.55;
      const inward=1-radial/Math.max(80,this.bodyHeight);
      return {
        x:cx+(p.x-cx)*inward+((i===0||i===2)?sideways:0),
        y:cy+(p.y-cy)*inward+((i===1||i===3)?sideways:0)+(charge-1.5)*amplitude*.12,
      };
    });
  }

  connection(a,b,strength=0,index=0) {
    const p=this.points[a],q=this.points[b],cx=this.width/2,cy=this.height/2;
    const dx=q.x-p.x,dy=q.y-p.y,distance=Math.hypot(dx,dy)||1;
    const ux=dx/distance,uy=dy/distance;
    const port=this.nodeSize*.43;
    const start={x:p.x+ux*port,y:p.y+uy*port},end={x:q.x-ux*port,y:q.y-uy*port};
    const diagonal=(a===0&&b===2)||(a===1&&b===3);
    const weight=clamp(strength/4,-1,1);
    const bend=Math.min(this.bodyWidth,this.bodyHeight);
    if(diagonal){
      const side=index%2?-1:1;
      return {a:start,b:end,
        c1:{x:lerp(start.x,end.x,.33)-uy*bend*(.18*side+.105*weight),y:lerp(start.y,end.y,.33)+ux*bend*(.18*side+.105*weight)},
        c2:{x:lerp(start.x,end.x,.68)+uy*bend*(.16*side-.095*weight),y:lerp(start.y,end.y,.68)-ux*bend*(.16*side-.095*weight)}
      };
    }
    // Adjacent ribbons bow into the common body. Signed influence bends them
    // further through that body as their direction and strength change.
    const attraction=.32+.15*Math.abs(weight);
    return {a:start,b:end,
      c1:{x:lerp(start.x,end.x,.24)+(cx-lerp(start.x,end.x,.24))*attraction-uy*bend*.065*weight,
          y:lerp(start.y,end.y,.24)+(cy-lerp(start.y,end.y,.24))*attraction+ux*bend*.065*weight},
      c2:{x:lerp(start.x,end.x,.76)+(cx-lerp(start.x,end.x,.76))*attraction+uy*bend*.05*weight,
          y:lerp(start.y,end.y,.76)+(cy-lerp(start.y,end.y,.76))*attraction-ux*bend*.05*weight}
    };
  }

  halfWidth(link,t) {
    const magnitude=clamp(Math.abs(link.signedStrength)/3.6,0,1);
    const scale=Math.min(this.bodyWidth/650,this.bodyHeight/570);
    const waist=(11+51*magnitude)*Math.max(.45,scale);
    const taper=.28+.72*Math.pow(Math.sin(Math.PI*t),.62);
    const gate=clamp(link.gate??1,0,1);
    const pinch=nodeOK(link.controller)?1-(1-gate)*.88*Math.exp(-Math.pow((t-.52)/.115,2)):1;
    return waist*taper*pinch;
  }

  draw(now,force=false) {
    if(!force&&now-this.lastDraw<24)return;
    this.lastDraw=now;
    const links=this.getLinks();
    this.points=this.computePoints(links);
    this.buttons.forEach(({button},i)=>{
      button.style.left=this.points[i].x+'px';button.style.top=this.points[i].y+'px';
    });
    const progress=clamp(this.model.field?.progress??this.model.progress,0,1);
    this.frameElement.dataset.fieldProgress=progress.toFixed(5);
    this.frameElement.dataset.liveChannels=String(links.length);
    this.frameElement.dataset.activeChannels=String(links.filter(l=>Math.abs(l.signedStrength)>.2).length);
    this.frameElement.dataset.objectWidth=this.bodyWidth.toFixed(1);
    this.frameElement.dataset.objectHeight=this.bodyHeight.toFixed(1);
    const flowAdvance=this.lastFieldProgress===null?0:Math.max(0,Math.min(.1,progress-this.lastFieldProgress));
    this.lastFieldProgress=progress;
    this.views.forEach((view,i)=>this.drawChannel(view,links[i],flowAdvance));
    this.drawSelection();
    if(force||now-this.lastA11y>800){
      this.lastA11y=now;
      const summary=links.filter(l=>Math.abs(l.signedStrength)>.18).map(l=>{
        const from=l.signedStrength>=0?l.a:l.b,to=l.signedStrength>=0?l.b:l.a;
        return NODES[from].name+' influences '+NODES[to].name+(nodeOK(l.controller)?', controlled by '+NODES[l.controller].name:'');
      }).join('. ');
      this.description.textContent=summary+'. Wider channels exert stronger influence; moving points show actual flow. Relationships continuously change.';
      this.buttons.forEach(({button},i)=>{
        const v=clamp(this.model.state?.[i],0,4);
        button.setAttribute('aria-label',NODES[i].name+', '+v.toFixed(1)+' of 4 units. Send up to one unit to '+NODES[(i+1)%4].name+'. Key '+NODES[i].key+'.');
      });
    }
  }

  drawChannel(view,link,flowAdvance) {
    const s=Number(link.signedStrength)||0,flux=Number(link.flux)||0;
    const magnitude=clamp(Math.abs(s)/3.6,0,1),gate=clamp(link.gate??1,0,1);
    const path=this.connection(view.a,view.b,s,view.index);this.paths[view.index]=path;
    const color=s>=0?NODES[view.a].color:NODES[view.b].color;
    view.group.style.setProperty('--channel-color',color);
    set(view.gradient,{x1:path.a.x,y1:path.a.y,x2:path.b.x,y2:path.b.y});
    set(view.middle,{'stop-color':color,'stop-opacity':(.07+magnitude*.15).toFixed(3)});
    set(view.first,{'stop-opacity':(.09+magnitude*.28).toFixed(3)});
    set(view.last,{'stop-opacity':(.09+magnitude*.28).toFixed(3)});
    set(view.group,{
      'data-from':s>=0?view.a:view.b,'data-to':s>=0?view.b:view.a,
      'data-strength':s.toFixed(5),'data-flux':flux.toFixed(5),'data-gate':gate.toFixed(4),
      'data-kind':link.kind||'flow','data-controller':nodeOK(link.controller)?link.controller:'',
    });
    view.title.textContent=NODES[view.a].name+' / '+NODES[view.b].name+': strength '+s.toFixed(2)+', actual flow '+flux.toFixed(2)+(nodeOK(link.controller)?', controlled by '+NODES[link.controller].name:'');
    const left=[],right=[],middle=[],strandPoints=view.strands.map(()=>[]);
    for(let j=0;j<=28;j++){
      const t=j/28,width=this.halfWidth(link,t);
      left.push(pointAtOffset(path,t,-width));right.push(pointAtOffset(path,t,width));middle.push(cubic(path,t));
      for(let k=0;k<strandPoints.length;k++)strandPoints[k].push(pointAtOffset(path,t,width*((k+1)/4-1)));
    }
    set(view.surface,{d:poly(left)+' '+poly([...right].reverse()).replace(/^M /,'L ')+' Z'});
    set(view.edgeA,{d:poly(left),opacity:.22+magnitude*.46});
    set(view.edgeB,{d:poly(right),opacity:.22+magnitude*.46});
    view.strands.forEach((strand,k)=>set(strand,{d:poly(strandPoints[k]),opacity:.13+magnitude*.34}));
    view.ribs.forEach((rib,k)=>{
      const t=(k+1)/12,width=this.halfWidth(link,t);
      const p=pointAtOffset(path,t,-width),q=pointAtOffset(path,t,width);
      set(rib,{d:poly([p,q]),opacity:.1+magnitude*.18});
    });
    set(view.spine,{d:poly(middle),opacity:.15+magnitude*.6,'stroke-width':1.2+magnitude*1.5});
    // The same physical flux that changes charge advances each stream.
    if(!this.model.paused)this.phaseOffsets[view.index]+=flowAdvance*flux*1.35;
    const travelling=this.model.motion!==false&&!this.reducedMotion;
    view.packets.forEach((packet,k)=>{
      const offset=travelling?this.phaseOffsets[view.index]:0;
      const t=((k/5+.11+offset)%1+1)%1;
      const p=cubic(path,t),d=tangent(path,t);
      const angle=Math.atan2(d.y,d.x)*180/Math.PI+(flux<0?180:0);
      const opacity=clamp(Math.abs(flux)*1.1,0,.95)*Math.min(1,t*12,(1-t)*12);
      set(packet,{transform:'translate('+p.x+' '+p.y+') rotate('+angle+')',opacity});
    });
    this.drawController(view,link,path);
  }

  drawController(view,link,path) {
    const influence=clamp(link.controlAmount??1,0,1);
    const show=nodeOK(link.controller)&&influence>.001;
    view.control.style.display=show?'':'none';
    set(view.control,{opacity:influence});
    if(!show)return;
    const p=cubic(path,.52),controller=this.points[link.controller];
    const gate=clamp(link.gate??1,0,1),width=this.halfWidth(link,.52);
    const dx=p.x-controller.x,dy=p.y-controller.y,dist=Math.hypot(dx,dy)||1;
    const start={x:controller.x+dx/dist*this.nodeSize*.55,y:controller.y+dy/dist*this.nodeSize*.55};
    const control=Number(link.controlStrength)||0;
    const mid={x:(start.x+p.x)/2-dy/dist*control*17,y:(start.y+p.y)/2+dx/dist*control*17};
    set(view.tether,{d:'M '+start.x+' '+start.y+' Q '+mid.x+' '+mid.y+' '+p.x+' '+p.y,opacity:.25+.5*Math.min(1,Math.abs(control)||1-gate),'stroke-width':1.1+Math.abs(control)*1.6});
    const d=tangent(path,.52);
    const across=[{x:p.x-d.y*(width+5),y:p.y+d.x*(width+5)},{x:p.x+d.y*(width+5),y:p.y-d.x*(width+5)}];
    set(view.aperture,{d:poly(across),opacity:.25+(1-gate)*.55});
    set(view.marker,{transform:'translate('+p.x+' '+p.y+')',opacity:.6});
    // Put the threshold on the controller tether, away from the dense crossing.
    const threshold=Number(link.threshold);
    const captionX=lerp(start.x,mid.x,.58),captionY=lerp(start.y,mid.y,.58)-9;
    set(view.caption,{x:captionX,y:captionY});
    const mode=link.kind==='gate'?'gate':'↔';
    view.caption.textContent=Number.isFinite(threshold)?(mode==='gate'?Math.round(gate*100)+'% · '+String(threshold):mode+' '+String(threshold)):'control';
    view.controlTitle.textContent=NODES[link.controller].name+' changes this relationship around '+(Number.isFinite(threshold)?String(threshold):'a variable threshold')+' units. '+(link.kind==='gate'?'The gate is '+Math.round(gate*100)+' percent open.':'The controller can reverse the flow.')
  }

  drawSelection() {
    const selected=this.model.selected;
    const show=nodeOK(selected)&&this.model.active&&!this.model.paused;
    this.selectionPath.style.display=show?'':'none';this.selectionHead.style.display=show?'':'none';
    if(!show)return;
    const target=(selected+1)%4;
    const p=this.points[selected],q=this.points[target],cx=this.width/2,cy=this.height/2;
    const outward={x:(p.x+q.x)/2-cx,y:(p.y+q.y)/2-cy};
    const d=Math.hypot(outward.x,outward.y)||1;
    const control={x:(p.x+q.x)/2+outward.x/d*60,y:(p.y+q.y)/2+outward.y/d*60};
    set(this.selectionPath,{d:'M '+p.x+' '+p.y+' Q '+control.x+' '+control.y+' '+q.x+' '+q.y});
    const t=.74,u=1-t;
    const x=u*u*p.x+2*u*t*control.x+t*t*q.x,y=u*u*p.y+2*u*t*control.y+t*t*q.y;
    const angle=Math.atan2(2*u*(control.y-p.y)+2*t*(q.y-control.y),2*u*(control.x-p.x)+2*t*(q.x-control.x))*180/Math.PI;
    set(this.selectionHead,{transform:'translate('+x+' '+y+') rotate('+angle+')'});
  }

  settle(result={}) {
    // Small commitment cues do not replace or delay the evolving field.
    for(const transfer of result.transfers||[]){
      if(!nodeOK(transfer.from)||!nodeOK(transfer.to)||!(transfer.amount>0))continue;
      const button=this.buttons[transfer.to].button;
      button.classList.remove('is-arrival');
      if(this.model.motion!==false&&!this.reducedMotion){
        button.classList.add('is-arrival');
        window.setTimeout(()=>button.classList.remove('is-arrival'),650);
      }
    }
  }

  frame(now=performance.now()) {
    if(this.model.paused)return;
    this.draw(now);
  }

  destroy() {
    this.observer?.disconnect();this.mount.replaceChildren();
  }
}
export default FlowScene;
