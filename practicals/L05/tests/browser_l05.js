// Independent L05 r01 walkthrough: real mouse and keyboard events over CDP. PAGE=<abs> PORT=<n>
const { spawn } = require('child_process'); const http = require('http'); const WebSocket = globalThis.WebSocket;
(async () => {
  const chrome = spawn('google-chrome', ['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port='+process.env.PORT,'--user-data-dir=/tmp/cprof'+process.env.PORT,'about:blank'], {stdio:'ignore'});
  const get = u => new Promise((res, rej) => http.get(u, r => { let d=''; r.on('data', c=>d+=c); r.on('end', ()=>res(JSON.parse(d))); }).on('error', rej));
  let tabs; for (let i=0;i<40;i++){ try { tabs = await get('http://127.0.0.1:'+process.env.PORT+'/json'); if (tabs.length) break; } catch(e){} await new Promise(r=>setTimeout(r,250)); }
  const ws = new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  let id=0; const pend={}; const errors=[];
  ws.onmessage = m => { const d=JSON.parse(m.data); if(d.id&&pend[d.id]){pend[d.id](d);delete pend[d.id];} if(d.method==='Runtime.exceptionThrown') errors.push(JSON.stringify(d.params.exceptionDetails.exception&&d.params.exceptionDetails.exception.description||d.params.exceptionDetails.text)); if(d.method==='Runtime.consoleAPICalled'&&d.params.type==='error') errors.push('console.error'); };
  const send=(method,params={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params}));});
  const ev=async e=>(await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true})).result.result.value;
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  await send('Runtime.enable'); await send('Page.enable'); await send('Page.navigate',{url:'file://'+process.env.PAGE}); await wait(800);
  const out=[]; const ok=(n,v)=>out.push((v?'PASS ':'FAIL ')+n);
  const mouse=async sel=>{ const r=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
    for(const t of ['mouseMoved','mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type:t,x:r[0],y:r[1],button:'left',clickCount:1}); await wait(60); };
  const key=async (k,code,vk)=>{ for(const t of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent',{type:t,key:k,code,windowsVirtualKeyCode:vk}); await wait(40); };
  const S=()=>ev("({radios:document.querySelectorAll('#cases input[type=radio]').length,res:document.getElementById('results').hidden,think:document.getElementById('think').hidden,rev:document.getElementById('reveal').disabled,body:document.body.innerText,checked:document.querySelectorAll('#cases input:checked').length,cards:document.querySelectorAll('#cards .card').length})");
  let s=await S();
  ok('page starts with visible cases: 6 cases (4+... radios present), results hidden, Reveal disabled', s.radios===6*7+2*4&&s.res&&s.think&&s.rev);
  ok('three interface cards visible', (await ev("document.querySelectorAll('#interfaces .card').length"))===3);
  ok('no reference text before reveal', !/What the record shows|Next steps this record supports|prediction matched|prediction differed|did not respond|sent no confirmation/i.test(s.body));
  ok('form.reset is a function (no shadowing)', await ev("typeof document.getElementById('exercise').reset==='function' && typeof document.getElementById('exercise').submit==='function'"));
  ok('title and h1', await ev("document.title.length>3&&!!document.querySelector('h1')"));
  // keyboard: focus first radio, arrow keys select
  await ev("document.querySelector('#cases input[type=radio]').focus()");
  await key('ArrowDown','ArrowDown',40);
  ok('keyboard arrow selects a radio', (await ev("document.querySelectorAll('#cases input:checked').length"))===1);
  await ev("[...document.querySelectorAll('#cases input:checked')].forEach(e=>e.checked=false);document.getElementById('exercise').dispatchEvent(new Event('change',{bubbles:true}))");
  ok('partial answers keep Reveal disabled and status mentions what is missing', await (async()=>{ await mouse('input[name=reply-K1][value=empty]'); const d=await ev("document.getElementById('reveal').disabled"); const n=await ev("document.getElementById('need').textContent"); return d&&/Still to do/.test(n); })());
  const pick={K1:'matches',K2:'missing_argument',K3:'saved',K4:'no_reply',K5:'unsupported_option',K6:'no_reply'};
  for(const k of Object.keys(pick)) await mouse(`input[name=reply-${k}][value=${pick[k]}]`);
  ok('book questions required before reveal (reveal still disabled)', await ev("document.getElementById('reveal').disabled"));
  await mouse('input[name=book-K3][value=saved]'); await mouse('input[name=book-K6][value=not_saved]');
  ok('all answered: Reveal enabled', !(await ev("document.getElementById('reveal').disabled")));
  await mouse('#reveal'); await wait(150); s=await S();
  ok('results and reflection shown, 6 cards', !s.res&&!s.think&&s.cards===6);
  ok('focus moved to results heading', await ev("document.activeElement.id==='res-h'"));
  const txt=s.body;
  ok('K3 vs K6: same reply text, different book', /R-31/.test(txt)&&/R-32/.test(txt)&&await ev("(()=>{const r=[...document.querySelectorAll('#pair tbody tr')];return r.length===2&&r[0].cells[1].textContent===r[1].cells[1].textContent&&r[0].cells[2].textContent!==r[1].cells[2].textContent})()"));
  ok('pair table: 1 draft found vs 0 drafts found', await ev("(()=>{const r=[...document.querySelectorAll('#pair tbody tr')];return /1 draft found/.test(r[0].cells[3].textContent)&&/0 drafts found/.test(r[1].cells[3].textContent)})()"));
  ok('feedback says differed for a wrong prediction (K1) and for book answer (K3)', /prediction differed/.test(txt)&&/answer differed/.test(txt));
  ok('no judgement words in results', !/\b(correct|incorrect|wrong|well done|good job|mistake)\b/i.test(txt.replace(/wrong_type/g,'')));
  ok('score only in the disclaimer', (txt.match(/score/gi)||[]).length===1);
  ok('events list present per case (details)', (await ev("document.querySelectorAll('#cards details').length"))===6);
  // change an input -> stale results hidden
  await mouse('input[name=reply-K1][value=empty]'); s=await S();
  ok('changing an answer hides stale results', s.res&&s.think&&s.cards===0);
  await mouse('#reveal'); await wait(100);
  ok('reveal again works', (await S()).cards===6);
  await ev("document.getElementById('notes').value='my notes'");
  await mouse('#start-again'); await wait(100); s=await S();
  ok('Start again clears selections, notes, hides results, focuses first radio', s.checked===0&&s.res&&s.think&&s.rev&&(await ev("document.getElementById('notes').value===''"))&&(await ev("document.activeElement.name==='reply-K1'")));
  ok('start again leaves form.reset callable and page working', await ev("typeof document.getElementById('exercise').reset==='function'"));
  // 'unsure' path
  for(const k of Object.keys(pick)) await mouse(`input[name=reply-${k}][value=unsure]`);
  await mouse('input[name=book-K3][value=unsure]'); await mouse('input[name=book-K6][value=unsure]'); await mouse('#reveal'); await wait(100);
  ok('all-unsure path reveals with "left this open" feedback', /left this open/.test((await S()).body));
  // perfect path
  await mouse('#start-again');
  const exp={K1:'empty',K2:'missing_argument',K3:'no_reply',K4:'no_reply',K5:'unsupported_option',K6:'no_reply'};
  for(const k of Object.keys(exp)) await mouse(`input[name=reply-${k}][value=${exp[k]}]`);
  await mouse('input[name=book-K3][value=undetermined]'); await mouse('input[name=book-K6][value=undetermined]'); await mouse('#reveal'); await wait(100);
  s=await S(); ok('matching path reports "matched" and no "differed"', (s.body.match(/matched/g)||[]).length>=8&&!/differed/.test(s.body));
  // a11y basics
  ok('every radio has an accessible label', await ev("[...document.querySelectorAll('input')].every(i=>i.closest('label')||document.querySelector('label[for=\"'+i.id+'\"]'))&&!!document.querySelector('textarea')&&!!document.querySelector('label[for=notes]')"));
  ok('every radio group has a legend', await ev("[...document.querySelectorAll('#cases fieldset')].every(f=>f.querySelector('legend'))"));
  ok('no positive tabindex; lang set', await ev("![...document.querySelectorAll('[tabindex]')].some(e=>+e.getAttribute('tabindex')>0)&&document.documentElement.lang==='en'"));
  ok('SIM-A banner visible', /SIM-A/.test(s.body)&&/not live AI inference/.test(s.body));
  for(const w of [360,768,1280]){ await send('Emulation.setDeviceMetricsOverride',{width:w,height:800,deviceScaleFactor:1,mobile:w<500}); await wait(150); ok('no horizontal overflow at '+w, await ev("document.documentElement.scrollWidth<=document.documentElement.clientWidth+1")); }
  ok('no JS errors', errors.length===0); if(errors.length) out.push('errors: '+errors.join(' | '));
  console.log(out.join('\n')); console.log(out.filter(x=>x.startsWith('FAIL')).length+' FAIL, '+out.filter(x=>x.startsWith('PASS')).length+' PASS');
  ws.close(); chrome.kill();
})();
