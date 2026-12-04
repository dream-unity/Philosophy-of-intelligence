/**
 * The continuous flow display. Logical values come only from the session.
 * Ambient movement never changes an action, a position, or a relationship.
 * Real transfers are rendered independently, without blocking the next trial.
 */
import { stepWorld, HOLD, legalAction } from './engine.mjs?v=flow2';

const NS = 'http://www.w3.org/2000/svg';
const NODES = [
  {name:'Sun',key:'A',color:'#b48a45',x:400,y:120},
  {name:'Moon',key:'F',color:'#8585ac',x:660,y:300},
  {name:'Leaf',key:'J',color:'#698b73',x:400,y:480},
  {name:'Wave',key:'L',color:'#618b9b',x:140,y:300},
];
const clamp = (n,a,b) => Math.max(a,Math.min(b,Number(n)||0));
const svg = (tag,attrs={}) => {
  const element=document.createElementNS(NS,tag);
  for(const [key,value] of Object.entries(attrs))element.setAttribute(key,String(value));
  return element;
};
const curve = (from,to,kind='relation') => {
  const a=NODES[from],b=NODES[to];
  if(kind==='action')return {a,b,c:{x:from===0||from===1?660:140,y:from===0||from===3?120:480}};
  const dx=b.x-a.x,dy=b.y-a.y,distance=Math.hypot(dx,dy)||1;
  const bend=(from+to)%2===0?48:28;
  return {a,b,c:{x:(a.x+b.x)/2-dy/distance*bend,y:(a.y+b.y)/2+dx/distance*bend}};
};
const point=(path,t)=>({x:(1-t)**2*path.a.x+2*(1-t)*t*path.c.x+t*t*path.b.x,y:(1-t)**2*path.a.y+2*(1-t)*t*path.c.y+t*t*path.b.y});
const pathData=path=>`M ${path.a.x} ${path.a.y} Q ${path.c.x} ${path.c.y} ${path.b.x} ${path.b.y}`;
const tangent=(p,t)=>Math.atan2(2*(1-t)*(p.c.y-p.a.y)+2*t*(p.b.y-p.c.y),2*(1-t)*(p.c.x-p.a.x)+2*t*(p.b.x-p.c.x))*180/Math.PI;
const validNode=id=>Number.isInteger(id)&&id>=0&&id<4;

export class FlowScene {
  constructor(mount,onAction=()=>{}) {
    if(!mount)throw new Error('FlowScene requires a mount element.');
    this.mount=mount;
    this.onAction=onAction;
    this.model={state:[2,1,2,1],active:false,motion:true,paused:false,selected:null};
    this.time=0;this.lastNow=null;this.particles=[];this.lastLattice=-1;this.lastState=[2,1,2,1];
    this.reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
    this.frameElement=document.createElement('div');this.frameElement.className='flow-frame';
    this.svg=svg('svg',{viewBox:'0 0 800 600',class:'flow-svg','aria-hidden':'true'});
    const defs=svg('defs');
    const glow=svg('radialGradient',{id:'xy-flow-glow'});
    glow.append(svg('stop',{offset:'0%','stop-color':'#bca66d','stop-opacity':'.14'}),svg('stop',{offset:'100%','stop-color':'#bca66d','stop-opacity':'0'}));
    const glass=svg('radialGradient',{id:'xy-glass',cx:'35%',cy:'26%',r:'70%'});
    glass.append(svg('stop',{offset:'0%','stop-color':'#fffefa','stop-opacity':'.55'}),svg('stop',{offset:'55%','stop-color':'#d1cfb2','stop-opacity':'.04'}),svg('stop',{offset:'100%','stop-color':'#a7ad8a','stop-opacity':'.15'}));
    defs.append(glow,glass);this.svg.append(defs);
    this.svg.append(svg('ellipse',{cx:400,cy:300,rx:300,ry:222,fill:'url(#xy-flow-glow)'}));
    this.orbits=svg('g');
    this.orbits.append(svg('ellipse',{cx:400,cy:300,rx:269,ry:187,class:'orbit-line'}),svg('ellipse',{cx:400,cy:300,rx:300,ry:215,class:'orbit-line','stroke-dasharray':'1 13'}));
    this.svg.append(this.orbits);
    this.lattice=svg('g');this.shell=svg('path',{class:'flow-glass'});this.lattice.append(this.shell);
    this.latticePaths=Array.from({length:21},()=>svg('path',{class:'lattice-path'}));
    this.lattice.append(...this.latticePaths);this.svg.append(this.lattice);
    this.links=svg('g');this.actionPaths=[];this.actionHeads=[];
    for(let i=0;i<4;i++){
      const p=curve(i,(i+1)%4,'action');
      const line=svg('path',{d:pathData(p),class:'clockwise-link'});
      const q=point(p,.66),angle=tangent(p,.66);
      const arrow=svg('path',{d:'M -8 -5 L 0 0 L -8 5',fill:'none',stroke:'var(--gold)','stroke-width':'1.6',opacity:'.55',transform:`translate(${q.x} ${q.y}) rotate(${angle})`});
      this.actionPaths.push(line);this.actionHeads.push(arrow);this.links.append(line,arrow);
    }
    this.svg.append(this.links);
    this.remembered=svg('g');this.remembered.style.display='none';this.svg.append(this.remembered);
    this.transfers=svg('g');this.svg.append(this.transfers);
    this.frameElement.append(this.svg);
    this.buttons=NODES.map((node,index)=>{
      const button=document.createElement('button');button.type='button';button.className='reservoir';button.dataset.node=String(index);button.style.left=`${node.x/8}%`;button.style.top=`${node.y/6}%`;button.style.setProperty('--node-color',node.color);button.disabled=true;
      const shell=document.createElement('span');shell.className='reservoir-shell';shell.setAttribute('aria-hidden','true');
      const fill=document.createElement('span');fill.className='reservoir-fill';shell.append(fill);
      const content=document.createElement('span');content.className='reservoir-content';content.setAttribute('aria-hidden','true');
      const name=document.createElement('span');name.className='reservoir-name';name.textContent=node.name;
      const level=document.createElement('span');level.className='reservoir-level';const count=document.createElement('span');count.className='reservoir-count';count.textContent='0';const capacity=document.createElement('small');capacity.textContent='/4';level.append(count,capacity);
      const key=document.createElement('span');key.className='reservoir-key';key.textContent=node.key;key.setAttribute('aria-hidden','true');
      content.append(name,level);button.append(shell,content,key);button.addEventListener('click',()=>this.onAction(index));this.frameElement.append(button);return {button,fill,count};
    });
    mount.replaceChildren(this.frameElement);
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(mount);
    this.resize();this.setWorld(this.model);this.drawLattice(0);
  }

  resize(){
    const rect=this.mount.getBoundingClientRect();
    const width=Math.max(1,Math.min(rect.width,rect.height*4/3));
    this.frameElement.style.width=`${width}px`;this.frameElement.style.height=`${width*.75}px`;this.frameElement.style.setProperty('--board-width',`${width}px`);
  }

  setWorld(next={}){
    this.model={...this.model,...next};
    const state=Array.isArray(this.model.state)?this.model.state:[0,0,0,0];
    const selected=Number.isInteger(this.model.selected)?this.model.selected:null;
    const goalNodes=new Set(Array.isArray(this.model.goalNodes)?this.model.goalNodes:[]);
    const goal=this.model.goal;
    if(Array.isArray(goal?.targets))for(const target of goal.targets){const id=typeof target==='object'?target.node:null;if(validNode(id))goalNodes.add(id);}
    if(Array.isArray(goal?.target))goal.target.forEach((value,index)=>{if(value!==null&&value!==undefined)goalNodes.add(index);});
    if(validNode(goal?.node))goalNodes.add(goal.node);
    const moving=this.model.motion!==false&&!this.reducedMotion;
    this.frameElement.classList.toggle('no-motion',!moving||!!this.model.paused);
    this.buttons.forEach(({button,fill,count},index)=>{
      const value=clamp(state[index],0,4);
      count.textContent=String(value);fill.style.height=`${value*25}%`;
      const available=legalAction(state,index);
      button.disabled=!this.model.active||!!this.model.paused||!available;
      button.classList.toggle('is-unavailable',!available);
      button.classList.toggle('is-selected',selected===index);
      button.classList.toggle('is-goal',goalNodes.has(index));
      button.setAttribute('aria-pressed',String(selected===index));
      const actionDescription=available?`Send 1 to ${NODES[(index+1)%4].name}. Key ${NODES[index].key}.`:value===0?'Cannot send: this reservoir is empty.':`Cannot send: ${NODES[(index+1)%4].name} is full.`;
      button.setAttribute('aria-label',`${NODES[index].name}, ${value} of 4 units. ${actionDescription}`);
      this.actionPaths[index].classList.toggle('is-selected',selected===index&&!!this.model.active);
      this.actionHeads[index].setAttribute('stroke',selected===index?'var(--green)':'var(--gold)');
      this.actionHeads[index].setAttribute('opacity',selected===index?'1':'.55');
    });
    this.lastState=state.slice();
    const relation=this.model.relation;
    const from=relation?.from??relation?.source,to=relation?.to??relation?.target;
    const visible=!!this.model.showRelation&&validNode(from)&&validNode(to)&&from!==to&&!this.model.paused;
    // This is an explicitly assisted preview. Ordinary play neither simulates
    // the concealed relation here nor leaves its geometry in the document.
    this.remembered.replaceChildren();
    this.remembered.style.display=visible?'':'none';
    if(visible){
      const preview=stepWorld(state,validNode(selected)?selected:HOLD,relation,this.model.modifier);
      const flows=preview.flows.filter(flow=>flow.kind!=='action');
      for(const [index,flow] of flows.entries()){
        const p=curve(flow.from,flow.to),q=point(p,.72),label=point(p,.5);
        const group=svg('g',{'data-preview-flow':index});
        const title=svg('title');title.textContent=`${index+1}. ${NODES[flow.from].name} sends ${flow.amount} to ${NODES[flow.to].name}${flow.kind==='feedback'?' in feedback':''}.`;
        const line=svg('path',{class:'memory-link',d:pathData(p)});
        const head=svg('path',{d:'M -11 -7 L 0 0 L -11 7',fill:'none',stroke:'var(--violet)','stroke-width':'2.4',transform:`translate(${q.x} ${q.y}) rotate(${tangent(p,.72)})`});
        const amount=svg('text',{'text-anchor':'middle',fill:'var(--violet)','font-family':'var(--sans)','font-size':18,'paint-order':'stroke',stroke:'var(--bg)','stroke-width':5,x:label.x,y:label.y-8});
        amount.textContent=flows.length>1?`${index+1}: ${flow.amount}`:String(flow.amount);
        group.append(title,line,head,amount);this.remembered.append(group);
      }
      if(!flows.length){
        const note=svg('text',{'text-anchor':'middle',fill:'var(--violet)','font-family':'var(--sans)','font-size':18,'paint-order':'stroke',stroke:'var(--bg)','stroke-width':5,x:400,y:306});
        note.textContent='No automatic flow';this.remembered.append(note);
      }
    }
    if(!moving)this.drawLattice(0);
  }

  settle(result={}){
    this.transfers.replaceChildren();this.particles=[];
    this.buttons.forEach(({button})=>button.classList.remove('is-arrival','is-departure'));
    const flows=Array.isArray(result.transfers)?result.transfers:[];
    if(this.model.motion===false||this.reducedMotion)return;
    const began=performance.now();
    let offset=0;
    for(const transfer of flows){
      const from=transfer.from,to=transfer.to,amount=clamp(transfer.amount,0,4);
      if(!validNode(from)||!validNode(to)||from===to||amount<=0)continue;
      const kind=transfer.kind==='action'?'action':'relation';
      const p=curve(from,to,kind);const color=kind==='action'?NODES[from].color:'var(--violet)';
      const trail=svg('path',{d:pathData(p),class:'transfer-trail',stroke:color});this.transfers.append(trail);
      const count=Math.min(8,Math.max(1,Math.ceil(amount)*2));
      for(let i=0;i<count;i++){
        const dot=svg('circle',{r:i%2===0?6.5:3.5,fill:color,class:'transfer-particle',opacity:0});dot.style.color=color;this.transfers.append(dot);
        this.particles.push({dot,path:p,start:began+offset+i*48,duration:520,trail,from,to,arrived:false});
      }
      this.buttons[from].button.classList.add('is-departure');offset+=170;
    }
  }

  drawLattice(time){
    const turn=time*.12,tilt=.34+Math.sin(time*.16)*.16;
    const sy=Math.sin(turn),cy=Math.cos(turn),sx=Math.sin(tilt),cx=Math.cos(tilt);
    const project=(latitude,longitude)=>{
      const c=Math.cos(latitude),wave=1+.10*Math.sin(longitude*3+time*.31)*c+.055*Math.sin(latitude*4-time*.24);
      let x=150*c*Math.cos(longitude)*wave,y=160*Math.sin(latitude)*(1+.06*Math.sin(time*.21)),z=150*c*Math.sin(longitude)*wave;
      const x2=x*cy+z*sy,z2=-x*sy+z*cy;
      const y2=y*cx-z2*sx,z3=y*sx+z2*cx;
      const perspective=1/(1-z3/900);
      return [400+x2*perspective,300+y2*perspective];
    };
    let slot=0;
    for(let i=0;i<12;i++){
      const longitude=i*Math.PI/6;let d='';
      for(let j=0;j<=32;j++){const p=project(-Math.PI/2+j*Math.PI/32,longitude);d+=`${j?'L':'M'}${p[0].toFixed(1)},${p[1].toFixed(1)} `;}
      this.latticePaths[slot++].setAttribute('d',d);
    }
    for(let i=1;i<=9;i++){
      const latitude=-Math.PI/2+i*Math.PI/10;let d='';
      for(let j=0;j<=40;j++){const p=project(latitude,j*Math.PI/20);d+=`${j?'L':'M'}${p[0].toFixed(1)},${p[1].toFixed(1)} `;}
      this.latticePaths[slot++].setAttribute('d',d);
    }
    const radiusX=153+8*Math.sin(time*.23),radiusY=163+8*Math.sin(time*.19+.8);
    this.shell.setAttribute('d',`M ${400-radiusX},300 a ${radiusX},${radiusY} 0 1,0 ${radiusX*2},0 a ${radiusX},${radiusY} 0 1,0 ${-radiusX*2},0`);
  }

  frame(now=performance.now()){
    const delta=this.lastNow===null?0:Math.min(80,Math.max(0,now-this.lastNow));this.lastNow=now;
    const moving=this.model.motion!==false&&!this.reducedMotion&&!this.model.paused;
    if(moving){
      this.time+=delta/1000;
      if(now-this.lastLattice>32){this.drawLattice(this.time);this.lastLattice=now;}
    }
    if(this.model.paused){for(const particle of this.particles)particle.start+=delta;return;}
    let alive=false;
    for(const particle of this.particles){
      const t=(now-particle.start)/particle.duration;
      if(t<0){alive=true;continue;}
      if(t>=1){
        particle.dot.setAttribute('opacity','0');
        if(!particle.arrived){particle.arrived=true;this.buttons[particle.to].button.classList.add('is-arrival');}
        continue;
      }
      alive=true;const eased=t*t*(3-2*t),q=point(particle.path,eased);
      particle.dot.setAttribute('cx',q.x.toFixed(2));particle.dot.setAttribute('cy',q.y.toFixed(2));particle.dot.setAttribute('opacity',String(Math.min(1,t*8,(1-t)*8)));
      particle.trail.setAttribute('opacity',String(.23*(1-t)));
    }
    if(this.particles.length&&!alive){this.transfers.replaceChildren();this.particles=[];}
  }

  destroy(){this.observer?.disconnect();this.mount.replaceChildren();this.particles=[];}
}

export default FlowScene;
