// Each glyph is a seven-row dot matrix, with room above it for Portuguese accents.
const visor = (() => {
  const display = document.getElementById('lcd');
  const spoken = document.getElementById('spoken');
  const glyphs = {
    A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30],
    C:[15,16,16,16,16,16,15], D:[30,17,17,17,17,17,30],
    E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
    G:[15,16,16,23,17,17,15], H:[17,17,17,31,17,17,17],
    I:[7,2,2,2,2,2,7], J:[7,2,2,2,2,18,12],
    K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
    M:[17,27,21,21,17,17,17], N:[17,25,21,19,17,17,17],
    O:[14,17,17,17,17,17,14], P:[30,17,17,30,16,16,16],
    Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
    S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4],
    U:[17,17,17,17,17,17,14], V:[17,17,17,17,17,10,4],
    W:[17,17,17,21,21,21,10], X:[17,17,10,4,10,17,17],
    Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31],
    a:[0,0,14,1,15,17,15], b:[16,16,30,17,17,17,30],
    c:[0,0,7,8,8,8,7], d:[1,1,15,17,17,17,15],
    e:[0,0,14,17,31,16,14], f:[3,4,15,4,4,4,4],
    g:[0,0,15,17,17,17,15,1,14], h:[16,16,30,17,17,17,17],
    i:[1,0,1,1,1,1,1], j:[1,0,1,1,1,1,1,1,6],
    k:[8,8,9,10,12,10,9], l:[2,2,2,2,2,2,1],
    m:[0,0,26,21,21,21,21], n:[0,0,30,17,17,17,17],
    o:[0,0,14,17,17,17,14], p:[0,0,30,17,17,17,30,16,16],
    q:[0,0,15,17,17,17,15,1,1], r:[0,0,11,12,8,8,8],
    s:[0,0,15,16,14,1,30], t:[4,4,15,4,4,4,3],
    u:[0,0,17,17,17,17,15], v:[0,0,17,17,17,10,4],
    w:[0,0,17,17,21,21,10], x:[0,0,17,10,4,10,17],
    y:[0,0,17,17,17,17,15,1,14], z:[0,0,31,2,4,8,31],
    0:[14,17,17,17,17,17,14], 1:[2,6,2,2,2,2,7],
    2:[14,17,1,2,4,8,31], 3:[30,1,1,14,1,1,30],
    4:[2,6,10,18,31,2,2], 5:[31,16,16,30,1,1,30],
    6:[14,16,16,30,17,17,14], 7:[31,1,2,4,8,8,8],
    8:[14,17,17,14,17,17,14], 9:[14,17,17,15,1,1,14],
    '!':[1,1,1,1,1,0,1], ',':[0,0,0,0,0,1,1,2],
    '.':[0,0,0,0,0,0,1], ':':[0,1,1,0,1,1,0],
    '/':[1,1,2,4,8,16,16], '-':[0,0,0,7,0,0,0],
    ' ':[0]
  };
  const accents = {
    ç:['c',0,0,[2,4]], õ:['o',13,22], ã:['a',13,22],
    ó:['o',2,4], á:['a',2,4], é:['e',2,4], ê:['e',4,10],
    à:['a',8,4], í:['i',1,2], ú:['u',2,4]
  };
  const cache = new Map();
  function glyph(char) {
    if (cache.has(char)) return cache.get(char);
    const [base,top,middle,below=[]] = accents[char] || [char];
    const rows = [...(glyphs[base] || glyphs[' ']), ...below];
    const runs = [];
    if (top) runs.push([-1,top],[0,middle]);
    rows.forEach((n,y) => { if (n && !(base==='i' && top && y===0)) runs.push([y,n]); });
    const width=char===' ' ? 3 : Math.max(...runs.map(([,n])=>n.toString(2).length));
    let path='';
    for (const [y,row] of runs) {
      for (const run of row.toString(2).padStart(width,'0').matchAll(/1+/g)) {
        path+='M'+run.index+' '+y+'h'+run[0].length+'v1H'+run.index+'Z';
      }
    }
    const data={width,path}; cache.set(char,data); return data;
  }
  function widthOf(str) {
    return Math.max(0,Array.from(str).reduce((n,ch)=>n+glyph(ch).width+1,0)-1);
  }
  function type(str,x,y,scale=1,align='left',limit=99) {
    const width=widthOf(str);
    const size=Math.min(scale,limit / Math.max(width,1));
    const left=x-(align==='middle'?width*size/2:align==='right'?width*size:0);
    let offset=0, paths='';
    for (const ch of str) {
      const {path,width}=glyph(ch);
      if (path) paths+='<path transform="translate('+offset+')" d="'+path+'"/>';
      offset+=width+1;
    }
    return '<g transform="translate('+left+' '+y+') scale('+size+' '+scale+')">'+paths+'</g>';
  }
  const center=(text,y,scale=1,limit=96)=>type(text,52,y,scale,'middle',limit);
  const box=(x,y,w,h)=>'<path d="M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z"/>';
  const divider = y=>'<g opacity=".56">'+box(1,y,102,.65)+'</g>';
  const buttons=(first,last)=>divider(67.8)+type(first,2,70.5,.91,'left',54)+type(last,102,70.5,.91,'right',44);
  const status = '<path d="M2 9V7h2v2zM5 9V5h2v4zM8 9V3h2v6zM11 9V1h2v8z"/>'+
    center('20:27',2,.92)+'<path fill-rule="evenodd" d="M88 2h13v2h1v3h-1v2H88zM89 3v5h11V3zM90 4h2v3h-2zM93 4h2v3h-2zM96 4h3v3h-3z"/>';
  function show(html,description) {
    display.innerHTML=html;
    if (description && description!==spoken.textContent) spoken.textContent=description;
  }
  function mail(x,y,s=1) {
    return '<g transform="translate('+x+' '+y+') scale('+s+')">'+
      '<path fill-rule="evenodd" d="M0 0h20v14H0zM2 2v10h16V2z"/>'+
      '<path d="M1 1h2v1h2v1h1v1h2v1h1v1h2V5h1V4h2V3h1V2h2V1h2v3h-2v1h-2v1h-1v1h-2v1H8V7H6V6H5V5H3V4H1zM2 10h1V9h1V8h1V7h1v2H5v1H4v1H3v1H2zM18 10h-1V9h-1V8h-1V7h-1v2h1v1h1v1h1v1h1z"/></g>';
  }
  function home() {
    const signal='<path d="M1 3h2v2h1V2h1v3h1V3h2v2H7v1H6v1H5v4H4V7H3V6H2V5H1z"/>';
    let bars='';
    for (let i=0;i<7;i++) {
      const w=3+Math.floor((6-i)/2);
      bars+=box(2,13+i*6,w,5)+box(102-w,13+i*6,w,5);
    }
    show(signal+bars+'<path fill-rule="evenodd" d="M96 3h2V2h2v1h2v8h-6zM97 4v6h4V4z"/>'+
      mail(42,3.5,1)+center('20:27',22,2.65,77)+center('Boas festas',49,1.19,78)+buttons('Menu','Nomes'),
      'Boas festas! Uma mensagem do LAB 8792 está esperando por você.');
  }
  function received() {
    show(status+mail(37,14,1.5)+center('1 mensagem',39,1.23)+center('recebida',52,1.16)+buttons('Ler','Sair'),
      '1 mensagem recebida.');
  }
  function menu(title,items,active) {
    let content=center(title,2,1.08)+divider(12);
    items.forEach((item,i)=>{
      const y=15+17*i;
      const label=type(item,6,y+3.3,1.12,'left',90);
      content += active===i ? box(1,y-1,100,16)+'<g fill="#caf172">'+label+'</g>' : label;
    });
    show(content+buttons('Selecionar','Voltar'),title+'. '+items[active]);
  }
  function inbox() {
    show(center('Caixa de entrada',2,1.04)+divider(12)+mail(42,17)+
      center('LAB 8792',36,1.5)+center('1 de 1',53,.94)+buttons('Abrir','Voltar'),
      'Caixa de entrada. Uma mensagem do LAB 8792.');
  }
  const sms=[
    ['Obrigado pela','confiança e por','criar com a gente','em 2026.'],
    ['Que 2027 traga','novas ideias,','conquistas e','boas conexões!']
  ];
  function letter(page,characters=Infinity) {
    const lines=sms[page];
    let content=mail(3,2,.6)+type('LAB 8792',19,3,.96)+type((page+1)+'/2',101,3,.95,'right')+divider(12);
    let left=characters;
    const scale=Math.min(1.13,94/Math.max(...lines.map(widthOf)));
    for(const [i,line] of lines.entries()) {
      const y=16.5+i*12.4;
      const printed=line.slice(0,left);
      content+=type(printed,3,y,scale);
      if (left<line.length) {
        content+='<g class="cursor">'+box(4+widthOf(printed)*scale,y,1,8)+'</g>';
        break;
      }
      left-=line.length;
    }
    show(content+buttons(page===0?'Avançar':'Cartão','Voltar'),lines.join(' '));
  }
  // The five points stay separate even at the smallest handset size.
  const fir=`<g transform="translate(1 2)">
    <path class="star" d="M20 0 22.12 5.02 27.6 5.52 23.45 9.12 24.7 14.45 20 11.6 15.3 14.45 16.55 9.12 12.4 5.52 17.88 5.02Z"/>
    <path fill-rule="evenodd" d="M19 15h2v2h2v2h1v2h2v2h2v2h2v2h-5v-1h-2v2h2v2h2v2h2v2h3v2h2v2h-6v-1h-2v2h2v2h2v2h3v2h3v2h3v2h-6v1h-6v-1h-5v5h-4v-5h-5v1H7v-1H1v-2h3v-2h3v-2h3v-2h2v-2h2v-2h-2v1H6v-2h2v-2h3v-2h2v-2h2v-2h2v-2h-2v1h-5v-2h2v-2h2v-2h2v-2h1v-2h2z
      M19 20h2v2h-2z M16 23h2v2h-2z M22 24h2v2h-2z
      M18 28h2v2h-2z M23 30h2v2h-2z M14 33h2v2h-2z M19 34h2v2h-2z M26 34h2v2h-2z
      M15 38h2v2h-2z M21 39h2v2h-2z M25 42h2v2h-2z M18 43h2v2h-2z M11 44h2v2h-2z M30 45h2v2h-2z"/>
    <path class="light" d="M6 18h1v1h1v1H7v1H6v-1H5v-1h1z M33 25h1v1h1v1h-1v1h-1v-1h-1v-1h1z"/>
    <path class="light b" d="M33 14h1v1h1v1h-1v1h-1v-1h-1v-1h1z M4 29h1v1h1v1H5v1H4v-1H3v-1h1z"/>
  </g>`;
  function card() {
    show(fir+type('Feliz',44,4,1.4)+type('Natal e',44,16.2,1.4)+
      type('um ótimo',44,29,1.35,'left',58)+type('2027!',44,42,1.95,'left',58)+
      center('Com carinho, LAB 8792.',58.5,.84,98)+buttons('Repetir','Voltar'),
      'Feliz Natal e um ótimo 2027! Com carinho, LAB 8792.');
  }
  function contact() {
    const avatar='<path d="M48 16h8v2h2v8h-2v2h-8v-2h-2v-8h2zM44 30h16v2h4v5H40v-5h4z"/>';
    show(center('Contatos',2,1.08)+divider(12)+avatar+center('LAB 8792',40,1.4)+
      center('54 99702-8792',54,1.14)+buttons('WhatsApp','Voltar'),
      'LAB 8792, 54 99702-8792. Selecione para abrir o WhatsApp ou use a tecla verde para ligar.');
  }
  function snake(mode,body,food,score,best) {
    const playing=mode==='game';
    let art=type('Pts '+score,2,2,1)+type('Max '+best,102,2,1,'right');
    if (playing) {
      art+=divider(11);
      body.forEach(([x,y],i)=>{
        art+=box(2+x*5,12+y*5,i?4:5,i?4:5);
      });
      const [x,y]=food;
      art+='<g transform="translate('+(2+x*5)+' '+(12+y*5)+')">'+
        '<path class="light" d="M2 0h1v2h2v1H3v2H2V3H0V2h2z"/></g>';
    } else {
      const title={ready:'Cobrinha',paused:'Pausa',over:'Fim de jogo',won:'Você venceu!'}[mode];
      art+=divider(12)+center(title,17,1.45);
      if (mode==='ready') {
        art+='<path d="M27 34h22v8h10v-8h12v-1h6v6h-6v-1h-8v8H45v-8H27z"/>'+
          center('2  4  6  8',53,1.1);
      } else art+=center(score+(score===1?' ponto':' pontos'),37,1.25)+center('Recorde: '+best,53,1);
    }
    const action=playing?'Pausa':mode==='paused'?'Continuar':'Jogar';
    show(art+buttons(action,'Voltar'),'Cobrinha. '+score+(score===1?' ponto. ':' pontos. ')+action);
  }
  return {home,received,menu,inbox,sms,letter,card,contact,snake};
})();
