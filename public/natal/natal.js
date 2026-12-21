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
  function reset() {
    sequence++; state='home'; page=0; phone.classList.remove('awake');
    start.textContent=firstLabel; hint.textContent=firstHint; again.hidden=true;
    screen.setAttribute('aria-label','Abrir mensagem de Natal');
    keys.right.setAttribute('aria-label','Nomes');
    keys.left.setAttribute('aria-label','Menu');
    visor.home();
  }
  function finish(withTune=true) {
    const ticket=++sequence;
    state='card'; phone.classList.add('awake');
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
    sequence++; page=p; state='read'; phone.classList.add('awake');
    visor.letter(p);
    start.textContent=p===0?'Avançar':'Ver cartão';
    hint.textContent='Mensagem do LAB 8792 • '+(p+1)+' de 2';
    screen.setAttribute('aria-label',start.textContent);
    keys.left.setAttribute('aria-label',start.textContent);
    keys.right.setAttribute('aria-label','Voltar');
    again.hidden=true;
  }
  function next() {
    if (state==='playing') { finish(); return; }
    if (state==='read') { beep(); page===0?read(1):finish(false); return; }
    play();
  }
  function back() {
    beep(610);
    if (state==='card') read(1);
    else if (state==='read' && page===1) read(0);
    else if (state==='home') { visor.inbox(); state='inbox'; keys.right.setAttribute('aria-label','Voltar'); }
    else reset();
  }
  async function play() {
    const ticket=++sequence;
    state='playing'; phone.classList.add('awake');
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
    const entries=['Contatos','Mensagens','Configurações'];
    const steps=[
      ['left',()=>visor.menu('Menu',entries,0),470],
      ['down',()=>visor.menu('Menu',entries,1),780],
      ['left',()=>visor.menu('Mensagens',['Caixa de entrada','Escrever SMS','Enviadas'],0),880],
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
  key('left','Menu',368,814,160,82,23,next);
  key('right','Nomes',656,814,160,82,-23,back);
  key('up','Subir',512,850,137,80,0,()=>state==='read'||state==='card'?back():next());
  key('down','Descer',512,933,143,77,0,next);
  key('call','Abrir mensagem',336,895,176,100,25,next);
  key('end','Voltar ao início',688,895,176,100,-25,()=>{ beep(560);reset(); });
  const names=['1','2 ABC','3 DEF','4 GHI','5 JKL','6 MNO','7 PQRS','8 TUV','9 WXYZ','*','0','#'];
  const outerY=[1025,1141,1251,1359], innerY=[1053,1158,1266,1374];
  names.forEach((label,i)=>{
    const row=Math.floor(i/3), col=i%3-1;
    const x=512+col*[181,175,167,156][row], y=col===0?innerY[row]:outerY[row];
    key(label[0],label,x,y,141-row*5,101,-col*[17,13,11,13][row],()=>{
      beep([697,770,852,941][row],.125,.037);
      beep([1209,1336,1477][col+1],.125,.025);
    });
  });
  sound.onclick=()=>{
    quiet=!quiet;
    sound.textContent=quiet?'Som desligado':'Som ligado ♪';
    sound.setAttribute('aria-pressed',String(!quiet));
    if (!quiet) beep(1050);
  };
  start.onclick=next; screen.onclick=next;
  again.onclick=()=>{ read(0); focusPhone(); beep(); };
  document.addEventListener('keydown',event=>{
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
