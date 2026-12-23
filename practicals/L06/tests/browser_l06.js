// Independent L06 r02 walkthrough: real mouse and keyboard events over CDP. PAGE=<abs> PORT=<n>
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
  const S=()=>ev("({radios:document.querySelectorAll('#cases input[type=radio]').length,res:document.getElementById('results').hidden,think:document.getElementById('think').hidden,simb:document.getElementById('simb').hidden,rev:document.getElementById('reveal').disabled,body:document.body.innerText,checked:document.querySelectorAll('#cases input:checked').length,cards:document.querySelectorAll('#cards .card').length})");
  const cases=['D1','D2','D3','D4','D5','D6'];
  const radios=await ev("document.querySelectorAll('#cases input[type=radio]').length");
  let s=await S();
  ok('page starts with visible cases (6 x 5 reply options + decision options), results/think/SIM-B hidden, Reveal disabled', radios>40&&s.res&&s.think&&s.simb&&s.rev);
  ok('three interface cards visible', (await ev("document.querySelectorAll('#interfaces .card').length"))===3);
  ok('no reference text before reveal', !/What the record shows|Next steps the record supports|prediction matched|prediction differed|did not respond|sent no confirmation/i.test(s.body));
  ok('D6 hidden S-3 draft not shown on load', !/D-3/.test(s.body));
  ok('form.reset and form.submit are functions (no shadowing)', await ev("typeof document.getElementById('exercise').reset==='function' && typeof document.getElementById('exercise').submit==='function'"));
  await ev("document.querySelector('#cases input[type=radio]').focus()"); await key('ArrowDown','ArrowDown',40);
  ok('keyboard arrow selects a radio', (await ev("document.querySelectorAll('#cases input:checked').length"))===1);
  await ev("[...document.querySelectorAll('#cases input:checked')].forEach(e=>e.checked=false);document.getElementById('exercise').dispatchEvent(new Event('change',{bubbles:true}))");
  await mouse('input[name=reply-D1][value=ok]');
  ok('partial answers keep Reveal disabled; status says what is missing', (await ev("document.getElementById('reveal').disabled"))&&/Still to do/.test(await ev("document.getElementById('need').textContent")));
  const reply={D1:'ok',D2:'ok',D3:'ok',D4:'no_reply',D5:'not_found',D6:'no_reply'}; const dec={D1:'repeat_same',D2:'repeat_same',D3:'create_new',D4:'create_new',D5:'create_new',D6:'create_new'};
  for(const c of cases){ await mouse(`input[name=reply-${c}][value=${reply[c]}]`); }
  ok('replies alone do not enable Reveal (next steps required)', await ev("document.getElementById('reveal').disabled"));
  for(const c of cases){ await mouse(`input[name=decide-${c}][value=${dec[c]}]`); }
  ok('all answered: Reveal enabled', !(await ev("document.getElementById('reveal').disabled")));
  await mouse('#reveal'); await wait(150); s=await S();
  ok('results, reflection and SIM-B shown; 6 cards', !s.res&&!s.think&&!s.simb&&s.cards===6);
  ok('focus moved to results heading', await ev("document.activeElement.id==='res-h'"));
  ok('D1 repeat leaves two S-1 lines (shown)', /D-1 S-1 x10; D-2 S-1 x10/.test(s.body));
  ok('D2 repeat leaves one S-2 line (shown)', /after your step[^\n]*: D-1 S-2 x5\./.test(s.body));
  ok('D6 duplicate S-3 shown only after reveal', /D-3 S-3 x10; D-4 S-3 x10/.test(s.body));
  ok('feedback uses matched/differed', /prediction matched/.test(s.body)&&/prediction differed/.test(s.body));
  ok('no judgement words in results', !/\b(correct|incorrect|wrong|well done|good job|mistake|unsafe)\b/i.test(s.body.replace(/wrong_type/g,'')));
  ok('score only in the disclaimer', (s.body.match(/score/gi)||[]).length===1);
  ok('events details per case', (await ev("document.querySelectorAll('#cards details').length"))===6);
  // SIM-B
  await ev("document.getElementById('seed').scrollIntoView()");
  await mouse('#run-seed'); await wait(100);
  ok('SIM-B runs both policies for seed 1 with two tables', (await ev("document.querySelectorAll('#simb-out table').length"))===2);
  const t1=await ev("document.getElementById('simb-out').innerText");
  await ev("(()=>{const s=document.getElementById('seed');s.value='3';s.dispatchEvent(new Event('change',{bubbles:true}))})()"); await mouse('#run-seed'); await wait(100);
  const t3=await ev("document.getElementById('simb-out').innerText");
  ok('seed 3 output differs from seed 1; changing seed does not hide reveal results', t1!==t3 && !(await S()).res);
  await mouse('#run-seed'); await wait(80); ok('same seed rerun is identical (reproducible)', t3===await ev("document.getElementById('simb-out').innerText"));
  { const sb=await ev("document.getElementById('simb-out').innerText"); ok('SIM-B shows per-phase retry note, policy phase text, belief coverage and creates/reads column', /each lookup phase, not once per item/.test(sb)&&/two creates and four reads per item/.test(sb)&&/no third create/.test(sb)&&/What that belief covers/.test(sb)&&/Creates \/ reads used/.test(sb)&&/does not know how many lines/.test(sb)); }
  ok('SIM-B four-read seed/item shows 2 / 4 and unresolved (seed 1, S-1, P2)', await (async()=>{ await ev("(()=>{const s=document.getElementById('seed');s.value='1';s.dispatchEvent(new Event('change',{bubbles:true}))})()"); await mouse('#run-seed'); await wait(100); return ev("[...document.querySelectorAll('#simb-out table')].some(t=>/S-1[\\s\\S]*?unresolved[\\s\\S]*?2 \\/ 4/.test(t.innerText))"); })());
  ok('after-step statement and first-reply list labels shown in results', /After your chosen step/.test(s.body)&&/From the first reply and task context: what the record shows/.test(s.body)&&/not updated by your step/.test(s.body));
  ok('SIM-B states it is not a failure rate; no percentages shown', /not a failure rate/.test((await S()).body)&&!/%/.test(await ev("document.getElementById('simb').innerText")));
  // stale
  await mouse('input[name=reply-D1][value=no_reply]'); s=await S();
  ok('changing an answer hides stale results and SIM-B', s.res&&s.think&&s.simb&&s.cards===0);
  await mouse('#reveal'); await wait(100); ok('reveal again works', (await S()).cards===6);
  { const d2={D1:'look_up',D2:'look_up',D3:'repeat_same',D4:'repeat_same',D5:'look_up',D6:'repeat_same'};
    for(const c of cases) await mouse(`input[name=decide-${c}][value=${d2[c]}]`);
    await mouse('#reveal'); await wait(150); const s2=await S();
    const card=id=>ev(`(()=>{const c=[...document.querySelectorAll('#cards .card')].find(x=>x.innerText.indexOf('${id}')>-1&&true);return c?c.innerText:''})()`);
    const cards=await ev("[...document.querySelectorAll('#cards .card')].map(c=>c.innerText)");
    const by=i=>cards[i];
    ok('D1 lookup: settled wording, S-1 line shown as observed', /settled by what that step returned/.test(by(0))&&/shows one S-1 line/.test(by(0)));
    ok('D2 lookup: settled wording, no S-2 line', /settled by what that step returned/.test(by(1))&&/shows no S-2 line/.test(by(1)));
    ok('D3 repeated update: settled wording, D-1 at 20 only one line', /settled by what that step returned/.test(by(2))&&/D-1 at 20/.test(by(2)));
    ok('D6 two timeouts: still open and unresolved for the caller, actual hidden line shown only as simulated list', /still open after that step/.test(by(5))&&/unresolved for the caller/.test(by(5)));
    ok('first-reply lists still labelled separately after a settling step', /From the first reply and task context: what it does not show/.test(by(0)));
  }
  await ev("document.getElementById('notes').value='my notes'");
  await mouse('#start-again'); await wait(100); s=await S();
  ok('Start again clears selections, notes, hides results, focuses first radio', s.checked===0&&s.res&&s.think&&s.simb&&s.rev&&(await ev("document.getElementById('notes').value===''"))&&(await ev("document.activeElement.name==='reply-D1'")));
  ok('form.reset still callable after restart', await ev("typeof document.getElementById('exercise').reset==='function'"));
  for(const c of cases){ await mouse(`input[name=reply-${c}][value=unsure]`); await mouse(`input[name=decide-${c}][value=unsure]`); }
  await mouse('#reveal'); await wait(100); ok('all-unsure path reveals with "left this open" and no further requests', /left this open/.test((await S()).body)&&/left the next step open/.test((await S()).body));
  ok('every input labelled; every group has a legend', await ev("[...document.querySelectorAll('input')].every(i=>i.closest('label')||document.querySelector('label[for=\"'+i.id+'\"]'))&&[...document.querySelectorAll('#cases fieldset')].every(f=>f.querySelector('legend'))&&!!document.querySelector('label[for=notes]')&&!!document.querySelector('label[for=seed]')"));
  ok('no positive tabindex; lang set', await ev("![...document.querySelectorAll('[tabindex]')].some(e=>+e.getAttribute('tabindex')>0)&&document.documentElement.lang==='en'"));
  ok('SIM-A/B banner visible', /SIM-A/.test(s.body)&&/not live AI inference/.test(s.body));
  for(const w of [360,768,1280]){ await send('Emulation.setDeviceMetricsOverride',{width:w,height:800,deviceScaleFactor:1,mobile:w<500}); await wait(150); ok('no horizontal overflow at '+w, await ev("document.documentElement.scrollWidth<=document.documentElement.clientWidth+1")); }
  ok('no JS errors', errors.length===0); if(errors.length) out.push('errors: '+errors.join(' | '));
  console.log(out.join('\n')); console.log(out.filter(x=>x.startsWith('FAIL')).length+' FAIL, '+out.filter(x=>x.startsWith('PASS')).length+' PASS');
  ws.close(); chrome.kill();
})();
