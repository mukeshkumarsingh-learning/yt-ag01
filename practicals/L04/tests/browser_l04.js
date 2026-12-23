// Optional maintainer browser release gate, Node 22+ and an already-installed Chromium/Chrome.
// No browser installer, no network, no external npm packages.
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const root=path.join(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'l04-browser-'));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let child,ws,failures=0,passed=0;
async function eventually(fn,ms=10000){const end=Date.now()+ms;while(Date.now()<end){try{const v=await fn();if(v)return v}catch{}await wait(100)}throw Error('Timed out waiting for browser or page')}
async function main(){
 const chrome=process.env.CHROME_BIN||['google-chrome','chromium','chromium-browser'].map(x=>cp.spawnSync('which',[x],{encoding:'utf8'})).find(x=>x.status===0)?.stdout.trim();
 if(!chrome||typeof WebSocket!=='function')throw Error('BLOCKED: use Node 22+ and an existing Chrome/Chromium executable (CHROME_BIN). No installation performed.');
 child=cp.spawn(chrome,['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port=0','--user-data-dir='+tmp,'about:blank'],{stdio:['ignore','ignore','pipe']});
 let emitted='',launchError;child.stderr.on('data',x=>{emitted+=x.toString()});child.on('error',e=>launchError=e);
 const port=await eventually(()=>{if(launchError||child.exitCode!==null)return 'failed';const p=path.join(tmp,'DevToolsActivePort');return fs.existsSync(p)?fs.readFileSync(p,'utf8').split('\n')[0]:null},5000);
 if(port==='failed')throw Error('BLOCKED: existing browser launcher failed: '+(launchError?.message||emitted.slice(-500)));
 const tabs=await eventually(async()=>{const r=await fetch('http://127.0.0.1:'+port+'/json');const ts=await r.json();return ts.find(t=>t.type==='page')});
 ws=new WebSocket(tabs.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});let id=0;const pending=new Map(),errors=[];
 ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id&&pending.has(d.id)){pending.get(d.id)(d);pending.delete(d.id)}if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails.text+' '+(d.params.exceptionDetails.exception?.description||''))};
 const send=(method,params={})=>new Promise((resolve,reject)=>{const i=++id;const timer=setTimeout(()=>{pending.delete(i);reject(Error('CDP timeout '+method))},5000);pending.set(i,d=>{clearTimeout(timer);d.error?reject(Error(JSON.stringify(d.error))):resolve(d.result)});ws.send(JSON.stringify({id:i,method,params}))});
 const ev=async(expression)=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 const check=async(name,fn)=>{try{assert(await fn());console.log('PASS '+name);passed++}catch(e){console.log('FAIL '+name+' — '+e.message);failures++}};
 const click=async(sel)=>ev('document.querySelector('+JSON.stringify(sel)+').click();true');
 const select=async(id)=>ev('(()=>{const n=document.getElementById("scenario");n.value='+JSON.stringify(id)+';n.dispatchEvent(new Event("change",{bubbles:true}));return true})()');
 const why=async(str)=>ev('(()=>{const n=document.getElementById("why");n.value='+JSON.stringify(str)+';n.dispatchEvent(new Event("input",{bubbles:true}));return true})()');
 const reveal=()=>click('#reveal'),shown=()=>ev("!document.getElementById('results').hidden");
 const txt=()=>ev("document.getElementById('results').innerText");
 await send('Runtime.enable');await send('Page.enable');await send('Page.navigate',{url:pathToFileURL(path.join(root,'index.html')).href});
 await eventually(()=>ev("document.readyState==='complete'&&document.title.includes('Which records matter')"));
 await check('load renders five cards',()=>ev("document.querySelectorAll('input[name=record]').length===5"));
 await check('form.reset remains callable',()=>ev("typeof document.getElementById('form').reset==='function'"));
 await check('start hidden/budget counter/disabled',()=>ev("document.getElementById('results').hidden&&document.getElementById('reveal').disabled&&/0 of 3/.test(document.getElementById('selected').textContent)"));
 await check('three summary options and five predictions',()=>ev("document.querySelectorAll('input[name=summary]').length===3&&document.querySelectorAll('input[name=prediction]').length===5"));
 for(const v of ['A1','A2','A3'])await click('input[name=record][value='+v+']');
 await check('budget prevents fourth selection',()=>ev("document.querySelector('input[value=A4]').disabled"));
 await click('input[name=prediction][value=conditional]');await click('input[name=summary][value=preserve]');await why('x');
 await check('one-character explanation rejected',()=>ev("document.getElementById('reveal').disabled"));
 await why('                    ');
 await check('whitespace rejected',()=>ev("document.getElementById('reveal').disabled"));
 await why('A2 supports P-2; A3 expectation is not confirmation.');
 await check('valid input enables reveal',()=>ev("!document.getElementById('reveal').disabled"));
 await reveal();
 await check('result shown and heading focussed',()=>ev("!document.getElementById('results').hidden&&document.activeElement.id==='res-h'"));
 await check('prediction matched selected evidence',async()=>/prediction matched/.test(await txt()));
 await check('summary selected and specific explanation',async()=>/You selected/.test(await txt())&&/temporary configuration and distinguishes/.test(await txt()));
 await why('Changing explanation should invalidate prior display.');
 await check('editing hides stale result',async()=>!(await shown()));
 await select('A');
 await click('input[value=A4]');await click('input[value=A5]');await click('input[value=insufficient]');await click('input[value=omit]');await why('A4 concerns another entity; A5 postdates task.');await reveal();
 await check('insufficient selected records supported, full collection differs',async()=>/Selected records are not enough/.test(await txt())&&/prediction matched/.test(await txt())&&/temporary configuration P-2/.test(await txt()));
 await select('B');
 await check('scenario switch clears entries',()=>ev("document.getElementById('results').hidden&&!document.querySelector('input:checked')&&document.getElementById('why').value===''"));
 await click('input[value=B3]');await click('input[value=B4]');await click('input[value=conditional]');await click('input[value=omit]');await why('B4 reports a confirmed connector on the task date.');await reveal();
 await check('task-day confirmed, mismatch neutral',async()=>/confirmed P-4/.test(await txt())&&/prediction differed/.test(await txt()));
 await check('B summary explains lost provenance',async()=>/loses the date and previous temporary condition/.test(await txt()));
 await select('C');await click('input[value=C2]');await click('input[value=C3]');await click('input[value=unsure]');await click('input[value=preserve]');await why('C2 and C3 same date and revision disagree.');await reveal();
 await check('conflict and unsure feedback',async()=>/records disagree/.test(await txt())&&/left the prediction open/.test(await txt()));
 await click('#restart');
 await check('restart clears records and results',()=>ev("document.getElementById('results').hidden&&!document.querySelector('input:checked')&&document.getElementById('why').value===''"));
 const orders=[];for(const sc of ['A','B','C']){await select(sc);orders.push(await ev("[...document.querySelectorAll('input[name=summary]')].findIndex(x=>x.value==='preserve')"))}
 await check('preserving summary position varies',()=>JSON.stringify(orders)==='[1,2,0]');
 await check('all controls labelled',()=>ev("[...document.querySelectorAll('input,textarea,select')].every(x=>x.labels&&x.labels.length)"));
 await send('Emulation.setDeviceMetricsOverride',{width:360,height:740,deviceScaleFactor:1,mobile:true});
 await check('360px viewport no horizontal overflow',()=>ev("document.documentElement.scrollWidth<=document.documentElement.clientWidth+1"));
 await check('no uncaught JavaScript errors',()=>errors.length===0);
 console.log(passed+' passed; '+failures+' failed');if(failures)process.exitCode=1;
}
main().catch(e=>{console.error(e.message);process.exitCode=2}).finally(()=>{if(ws)ws.close();if(child&&!child.killed)child.kill();setTimeout(()=>{try{fs.rmSync(tmp,{recursive:true,force:true})}catch{}},300).unref()});
