(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const start=byId('start'), again=byId('again'), screen=byId('screen');
  const phone=document.querySelector('.phone'), sound=byId('sound'), hint=byId('hint');
  const firstLabel=start.textContent, firstHint=hint.textContent;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let state='home', sequence=0, page=0, quiet=false, audio;
  const keys={};
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function beep(freq=820,duration=.065,level=.035) {
    if (quiet) return;
    try {
      audio ??= new (window.AudioContext||window.webkitAudioContext)();
      if (audio.state==='suspended') audio.resume().catch(()=>{});
      const osc=audio.createOscillator(), gain=audio.createGain(), at=audio.currentTime;
      osc.frequency.value=freq;
      gain.gain.setValueAtTime(.00001,at);
      gain.gain.linearRampToValueAtTime(level,at+.006);
      gain.gain.exponentialRampToValueAtTime(.00001,at+duration);
      osc.connect(gain).connect(audio.destination);
      osc.start(at); osc.stop(at+duration);
    } catch { /* The card works on browsers without web audio. */ }
  }
  function light(key,ms=140) {
    const el=keys[key];
    if (!el) return;
    clearTimeout(el.dim);
    el.classList.add('lit');
    el.dim=setTimeout(()=>el.classList.remove('lit'),ms);
  }
  function key(name,label,x,y,w,h,tilt,act) {
    const el=document.createElement('button');
    el.className='key'; el.type='button'; el.setAttribute('aria-label',label);
    el.style.cssText='left:'+x/1024*100+'%;top:'+y/1536*100+'%;width:'+w/1024*100+'%;height:'+h/1536*100+'%;--tilt:'+tilt+'deg';
    el.addEventListener('click',()=>{ light(name);act(); });
    byId('keypad').appendChild(el); keys[name]=el;
  }
  function focusPhone() {
    const rect=screen.getBoundingClientRect();
    if (rect.top<12 || rect.bottom>innerHeight-18 || matchMedia('(max-width:700px)').matches) {
      phone.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'center',inline:'nearest'});
    }
  }
  const explore=byId('explore'), forward=byId('forward');
  const menus={
    menu:['Contatos','Mensagens','Cobrinha'],
    messages:['Caixa de entrada','Encaminhar'],
    share:['WhatsApp',navigator.share?'Compartilhar':'Copiar mensagem']
  };
  const titles={menu:'Menu',messages:'Mensagens',share:'Encaminhar'};
  const url='https://www.lab8792.com.br/natal/';
  const greeting=visor.sms.map(lines=>lines.join(' ')).join('\n')+'\nFeliz Natal e um ótimo 2027! 🎄\nCom carinho, LAB 8792.';
  const message=greeting+'\n\n'+url;
  const directions={'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1]};
  const gameModes=['ready','game','paused','over','won'];
  const gaming=()=>gameModes.includes(state);
  let directContact=false, manualRead=false, selected=0, origin='home', returnTo='home', timer, body, food, direction, turns, score, best=0;
  try { best=Number(localStorage.getItem('lab8792.snake'))||0; } catch {}
  function controls() {
    clearTimeout(timer);
    explore.hidden=!['home','read','card'].includes(state);
    forward.hidden=!['read','card'].includes(state);
    keys.call.setAttribute('aria-label',state==='contact'?'Ligar para o LAB 8792':state==='home'?'Abrir mensagem':'Confirmar');
    for (const [n,label] of Object.entries({2:'cima',4:'esquerda',6:'direita',8:'baixo',5:'jogar ou pausar'})) {
      keys[n].setAttribute('aria-label',gaming()?n+' '+label:names[Number(n)-1]);
    }
  }
  function openView(view,index=0) {
    sequence++; state=view; selected=index;
    phone.classList.add('awake'); again.hidden=true; controls();
    let action='Selecionar';
    let tip='Use as setas do celular e confirme na tecla esquerda ou no 5.';
    if (menus[state]) {
      visor.menu(titles[state],menus[state],selected);
      action=menus[state][selected];
    } else if (state==='contact') {
      visor.contact(); action='WhatsApp';
      tip='Tecla verde para ligar • Tecla esquerda para abrir o WhatsApp';
    } else if (state==='inbox') {
      visor.inbox(); action='Abrir SMS';
    } else if (gaming()) {
      action=state==='game'?'Pausa':state==='paused'?'Continuar':'Jogar';
      tip='2 ↑  4 ←  6 →  8 ↓  •  5 pausa  •  Pegue as estrelas!';
      visor.snake(state,body,food,score,best);
    }
    start.textContent=action; hint.textContent=tip;
    for (const el of [screen,keys.left]) el.setAttribute('aria-label',action);
    keys.right.setAttribute('aria-label','Voltar');
  }
  function restore(view) {
    if (view==='card') finish(false);
    else if (view==='read') read(page);
    else reset();
  }
  function menu(index=0) {
    directContact=false; origin=state; openView('menu',index); focusPhone();
  }
  function share() {
    returnTo=state; openView('share'); focusPhone();
  }
  async function send() {
    if (!selected) {
      window.open('https://wa.me/?text='+encodeURIComponent(message),'_blank','noopener');
      return;
    }
    const ticket=sequence;
    try {
      if (navigator.share) await navigator.share({title:'Natal LAB 8792',text:greeting,url});
      else {
        await navigator.clipboard.writeText(message);
        if (sequence===ticket) hint.textContent='Mensagem e link copiados!';
      }
    } catch (error) {
      if (sequence===ticket && error.name!=='AbortError') window.prompt('Copie a mensagem com o link',message);
    }
  }
  function move(delta) {
    if (!menus[state]) return;
    const count=menus[state].length;
    beep(725); openView(state,(selected+delta+count)%count);
  }
  function prepare() {
    score=0; body=[[6,5],[5,5],[4,5]]; food=[13,5]; direction='6'; turns=[];
    openView('ready');
  }
  function schedule() {
    timer=setTimeout(tick,Math.max(110,315-score*9));
  }
  function tick() {
    if (state!=='game') return;
    direction=turns.shift()||direction;
    const [dx,dy]=directions[direction];
    const x=body[0][0]+dx, y=body[0][1]+dy;
    const ate=x===food[0] && y===food[1];
    if (!ate) body.pop();
    if (x<0 || x>=20 || y<0 || y>=11 || body.some(([a,b])=>a===x && b===y)) {
      beep(180,.35); openView('over'); return;
    }
    body.unshift([x,y]);
    if (ate) {
      beep(1250,.12); score++;
      if (score>best) {
        best=score;
        try { localStorage.setItem('lab8792.snake',String(best)); } catch {}
      }
      const free=[];
      for (let a=0;a<20;a++) for (let b=0;b<11;b++) {
        if (!body.some(([u,v])=>u===a && v===b)) free.push([a,b]);
      }
      if (!free.length) { openView('won'); return; }
      food=free[Math.floor(Math.random()*free.length)];
    }
    visor.snake(state,body,food,score,best); schedule();
  }
  function turn(n) {
    if (state==='ready') next();
    if (state!=='game' || turns.length>=2) return;
    const last=turns[turns.length-1]||direction;
    if (last!==n && Number(last)+Number(n)!==10) turns.push(n);
  }
  function arrow(n) {
    if (gaming()) turn(n);
    else if (menus[state]) move(n==='2'||n==='4'?-1:1);
    else if (state==='home') menu(n==='2'?2:0);
    else if (state==='card' && n==='8') menu();
    else if (n==='2' && ['read','card'].includes(state)) back();
    else if (state==='read'||state==='playing') next();
  }
  function number(n) {
    if (gaming() && directions[n]) turn(n);
    else if (n==='5') state==='home'?menu():next();
    else if (menus[state] && directions[n]) arrow(n);
    else if (n==='0' && state!=='home') back();
  }
  function reset() {
    sequence++; state='home'; directContact=false; manualRead=false; controls(); page=0; phone.classList.remove('awake');
    start.textContent=firstLabel; hint.textContent=firstHint; again.hidden=true;
    screen.setAttribute('aria-label','Abrir mensagem de Natal');
    keys.right.setAttribute('aria-label','Nomes');
    keys.left.setAttribute('aria-label','Menu');
    visor.home();
  }
  function finish(withTune=true) {
    const ticket=++sequence;
    state='card'; controls(); phone.classList.add('awake');
    visor.card();
    keys.left.setAttribute('aria-label','Repetir mensagem');
    keys.right.setAttribute('aria-label','Voltar ao SMS');
    screen.setAttribute('aria-label','Feliz Natal e um ótimo 2027! Repetir mensagem');
    start.textContent='Receber de novo';
    hint.textContent='Em 2027, vamos criar novas histórias juntos.';
    again.hidden=false;
    if (withTune) [659,831,988,1319].forEach((note,i)=>{
      setTimeout(()=>{ if (sequence===ticket) beep(note,.29,.036); },i*170);
    });
  }
  function read(p=0) {
    sequence++; page=p; state='read'; controls(); phone.classList.add('awake');
    visor.letter(p);
    start.textContent=p===0?'Avançar':'Ver cartão';
    hint.textContent='Mensagem do LAB 8792 • '+(p+1)+' de 2';
    screen.setAttribute('aria-label',start.textContent);
    keys.left.setAttribute('aria-label',start.textContent);
    keys.right.setAttribute('aria-label','Voltar');
    again.hidden=true;
  }
  function next() {
    if (state==='menu') {
      beep(); [()=>openView('contact'),()=>openView('messages'),prepare][selected](); return;
    }
    if (state==='messages') { selected?share():openView('inbox'); return; }
    if (state==='share') { send(); return; }
    if (state==='contact') { window.open('https://wa.me/5554997028792','_blank','noopener'); return; }
    if (state==='inbox') { manualRead=true; read(0); return; }
    if (state==='game') { openView('paused'); return; }
    if (gaming()) {
      if (state!=='ready' && state!=='paused') prepare();
      openView('game'); schedule(); return;
    }
    if (state==='playing') { finish(); return; }
    if (state==='read') { beep(); page===0?read(1):finish(false); return; }
    play();
  }
  function back() {
    beep(610);
    if (state==='menu') restore(origin);
    else if (state==='messages') openView('menu',1);
    else if (state==='inbox') openView('messages');
    else if (state==='contact') directContact?reset():openView('menu');
    else if (state==='share') returnTo==='messages'?openView('messages',1):restore(returnTo);
    else if (gaming()) openView('menu',2);
    else if (state==='card') read(1);
    else if (state==='read' && page===1) read(0);
    else if (state==='read' && manualRead) openView('inbox');
    else if (state==='home') { directContact=true; origin='home'; openView('contact'); focusPhone(); }
    else reset();
  }
  async function play() {
    const ticket=++sequence;
    state='playing'; manualRead=false; controls(); phone.classList.add('awake');
    start.textContent='Ver cartão agora'; again.hidden=true;
    hint.textContent='Chegou uma mensagem especial…';
    screen.setAttribute('aria-label','Pular para o cartão de Natal');
    keys.left.setAttribute('aria-label','Ver cartão agora'); keys.right.setAttribute('aria-label','Voltar');
    focusPhone(); beep(1100,.16); visor.received();
    // A new action cancels pending frames even if the previous tone is still fading.
    const pause=async ms=>{ await wait(ms); return sequence===ticket; };
    if (!await pause(190)) return;
    beep(1450,.21);
    if (!await pause(855)) return;
    const entries=['Contatos','Mensagens','Cobrinha'];
    const steps=[
      ['left',()=>visor.menu('Menu',entries,0),470],
      ['down',()=>visor.menu('Menu',entries,1),780],
      ['left',()=>visor.menu('Mensagens',menus.messages,0),880],
      ['left',()=>visor.inbox(),915]
    ];
    for (const [name,show,ms] of steps) {
      light(name); beep(name==='down'?725:895); show();
      if (!await pause(ms)) return;
    }
    for (const [p,lines] of visor.sms.entries()) {
      page=p; light('left'); beep(900);
      const total=lines.join('').length;
      if (!reduced.matches) {
        for(let n=0;n<total;n++) {
          visor.letter(p,n);
          if (n%4===1) beep(650,.035,.017);
          if (!await pause(32)) return;
        }
      }
      visor.letter(p);
      if (!await pause(reduced.matches?3100:1700)) return;
    }
    light('left'); finish();
  }
  // The hit areas follow the sculpted rows in the original photograph.
  key('left','Menu',368,814,160,82,23,()=>state==='home'?menu():next());
  key('right','Nomes',656,814,160,82,-23,back);
  key('up','Subir',512,850,137,80,0,()=>arrow('2'));
  key('down','Descer',512,933,143,77,0,()=>arrow('8'));
  key('call','Abrir mensagem',336,895,176,100,25,()=>{ if (state==='contact') location.href='tel:+5554997028792'; else next(); });
  key('end','Voltar ao início',688,895,176,100,-25,()=>{ beep(560);reset(); });
  const names=['1','2 ABC','3 DEF','4 GHI','5 JKL','6 MNO','7 PQRS','8 TUV','9 WXYZ','*','0','#'];
  const outerY=[1025,1141,1251,1359], innerY=[1053,1158,1266,1374];
  names.forEach((label,i)=>{
    const row=Math.floor(i/3), col=i%3-1;
    const x=512+col*[181,175,167,156][row], y=col===0?innerY[row]:outerY[row];
    key(label[0],label,x,y,141-row*5,101,-col*[17,13,11,13][row],()=>{
      beep([697,770,852,941][row],.125,.037);
      beep([1209,1336,1477][col+1],.125,.025);
      number(label[0]);
    });
  });
  explore.onclick=()=>menu();
  forward.onclick=share;
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden && state==='game') openView('paused');
  });
  window.addEventListener('blur',()=>{ if (state==='game') openView('paused'); });
  sound.onclick=()=>{
    quiet=!quiet;
    sound.textContent=quiet?'Som desligado':'Som ligado ♪';
    sound.setAttribute('aria-pressed',String(!quiet));
    if (!quiet) beep(1050);
  };
  start.onclick=next; screen.onclick=next;
  again.onclick=()=>{ read(0); focusPhone(); beep(); };
  document.addEventListener('keydown',event=>{
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const n={ArrowUp:'2',ArrowDown:'8',ArrowLeft:'4',ArrowRight:'6'}[event.key];
    if (n || /^[0-9]$/.test(event.key)) {
      event.preventDefault();
      if (!event.repeat) { light(n||event.key); n?arrow(n):number(event.key); }
      return;
    }
    if (event.key==='Backspace' && state!=='home') { event.preventDefault(); back(); }
    if ((event.key==='Enter'||event.key===' ') && (event.target===document.body ||
        (gaming() && event.key===' ' && event.target!==sound))) {
      event.preventDefault(); if (!event.repeat) state==='home'?menu():next();
    }
    if (event.key==='Escape' && state!=='home') { reset(); start.focus({preventScroll:true}); }
  });
  for(let i=0;i<18;i++) {
    const dot=document.createElement('span'); dot.className='spark';
    dot.textContent=i%3?'·':'✦';
    dot.style.cssText='left:'+Math.random()*100+'%;top:-25px;animation-duration:'+(12+Math.random()*18)+'s;animation-delay:-'+Math.random()*25+'s;font-size:'+(9+Math.random()*9)+'px';
    byId('sky').append(dot);
  }
  reset();
})();
