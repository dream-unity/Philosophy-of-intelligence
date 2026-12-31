'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const source=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const bridge=source('android/bridge.js');
const inject=window=>vm.runInNewContext(bridge,{window,queueMicrotask});
function phone(){
  const device={
    id:0,played:0,transient:0,reads:0,probes:0,queue:[],closed:[],finished:[],levels:[],masters:[],
    open(title,volume){this.title=title;this.volume=volume;this.played=0;return ++this.id},
    submit(token,text){
      this.queue.push({token,size:text.length,...JSON.parse(text)});
      return !this.reject;
    },
    frames(token){this.reads++;return token===this.id?this.played:-1},
    bytes(){this.probes++;return this.transient},
    master(token,value){this.masters.push([token,value])},
    level(token,value){this.levels.push([token,value])},
    close(token){this.closed.push(token)},
    finish(token){this.finished.push(token)}
  };
  const host={WorldsAndroid:device,btoa};
  host.top=host;
  const child={top:host};
  inject(host);inject(child);
  return {host,child,device,send:host.WorldsPhone.receive};
}
module.exports={phone,inject};
