'use strict';
(()=>{
  const api='https://poi-alevels-access.vercel.app/api/session';
  const form=document.querySelector('form'),input=document.querySelector('input'),button=document.querySelector('button');
  const status=document.querySelector('#status'),main=document.querySelector('main');
  if(location.origin!=='https://www.philosophyofintelligence.life'){
    location.replace('https://www.philosophyofintelligence.life/a-levels/');return;
  }
  if(window!==top||!navigator.serviceWorker||!window.isSecureContext){
    status.textContent='Open this page directly in a browser that supports service workers.';return;
  }
  let session,registration,frame,timer,deadline;
  function reset(message){
    session=null;clearTimeout(timer);clearTimeout(deadline);
    frame?.remove();frame=null;input.value='';main.hidden=false;
    status.textContent=message;button.disabled=false;
  }
  async function worker(){
    const reg=await navigator.serviceWorker.register('./play/worker.js',{scope:'./play/',updateViaCache:'none'});
    if(!reg.active){
      const pending=reg.installing||reg.waiting;
      if(!pending)throw Error();
      await new Promise((resolve,reject)=>{
        const timeout=setTimeout(reject,18000);
        const check=()=>{
          if(pending.state==='activated'){clearTimeout(timeout);resolve()}
          if(pending.state==='redundant'){clearTimeout(timeout);reject()}
        };
        pending.addEventListener('statechange',check);check();
      });
    }
    return reg;
  }
  // Keep the bearer token in this page's memory. A URL or a browser storage
  // record alone never authorises a request, even after a worker restart.
  navigator.serviceWorker.addEventListener('message',event=>{
    if(!session||event.source!==registration?.active||event.data?.id!==session.id)return;
    if(event.data.type==='credentials')event.ports[0]?.postMessage(session.token);
    if(event.data.type==='expired')reset('Your session expired. Enter the password again.');
  });
  window.addEventListener('message',event=>{
    if(!frame||event.origin!==location.origin||event.source!==frame.contentWindow)return;
    if(event.data==='ready'){
      clearTimeout(deadline);frame.hidden=false;main.hidden=true;status.textContent='';
    }
    if(event.data==='lock')reset('Locked.');
  });
  function launch(data){
    session={...data,id:crypto.randomUUID()};
    frame=document.createElement('iframe');frame.title='A-Levels Relational';frame.allow='autoplay; clipboard-write; web-share';
    frame.hidden=true;
    frame.src='./play/'+session.id+'/game/';
    document.body.append(frame);
    timer=setTimeout(()=>reset('Your session expired. Enter the password again.'),8*3600000);
    deadline=setTimeout(()=>reset('The game took too long to load. Please try again.'),60000);
  }
  window.addEventListener('pagehide',()=>reset(''));
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(button.disabled)return;
    button.disabled=true;status.textContent='Checking password…';
    const body=JSON.stringify({password:input.value});input.value='';
    try{
      const response=await fetch(api,{method:'POST',mode:'cors',cache:'no-store',credentials:'omit',redirect:'error',
        referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(25000)});
      if(!response.ok){
        reset(response.status===401?'Incorrect password. Please try again.':response.status===429?'Too many attempts. Try again in 90 seconds.':'Unable to sign in. Please try again.');
        input.focus();return;
      }
      const data=await response.json();
      if(!data.token)throw Error();
      status.textContent='Opening your game…';
      registration=await worker();launch(data);
    }catch{reset('Could not connect. Check your connection and allow service workers in this browser.')}
  });
  input.disabled=false;button.disabled=false;
})();
