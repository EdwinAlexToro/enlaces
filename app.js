const $=id=>document.getElementById(id);
const SHARP=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const FLAT=['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
// cuerdas de la 6ª a la 1ª (MIDI)
const TUNINGS={'Estándar':[40,45,50,55,59,64],'Drop D':[38,45,50,55,59,64],'Medio tono abajo':[39,44,49,54,58,63],'DADGAD':[38,45,50,55,57,62],'Sol abierto':[38,43,50,55,59,62]};
const LABEL=['1','♭9','9','♭3','3','11','♭5','5','♯5','13','♭7','7'];
const COLOR=['#7c6cf0','#64748b','#64748b','#0f9d76','#0f9d76','#64748b','#c27a0e','#c27a0e','#c27a0e','#d4537e','#d85a30','#d85a30'];
const CHORDS={'Ninguno':[],'maj':[4,7],'m':[3,7],'dim':[3,6],'aug':[4,8],'sus2':[2,7],'sus4':[5,7],'6':[4,7,9],'maj7':[4,7,11],'7':[4,7,10],'m7':[3,7,10],'m7♭5':[3,6,10],'dim7':[3,6,9],'m(maj7)':[3,7,11],'9':[4,7,10,2],'maj9':[4,7,11,2],'m9':[3,7,10,2]};
const FRETS=15;
const S={tuning:'Estándar',root:0,chord:'maj7',on:new Set([4,7,11]),pos:{s:2,f:10},sel:{},mute:true,flat:false,names:false,links:true,lefty:false};

const open=()=>TUNINGS[S.tuning];
const pc=(s,f)=>(open()[s]+f)%12;
const semi=(s,f)=>(pc(s,f)-S.root+12)%12;
const name=n=>(S.flat?FLAT:SHARP)[n%12];
const stringNo=s=>6-s;
const label=i=>i===9&&S.chord==='dim7'?'𝄫7':i===9&&S.chord==='6'?'6':LABEL[i];

function placeRoot(s){ S.pos={s,f:(S.root-open()[s]%12+12)%12}; S.sel={}; }
// cada cambio descarta las notas que ya no pertenecen al acorde
function prune(){ for(const s in S.sel) if(!S.on.has(semi(+s,S.sel[s]))) delete S.sel[s]; }

function fill(el,items,value){ items.forEach(([v,t])=>el.add(new Option(t,v))); el.value=value; }
function setup(){
  load();
  fill($('tuning'),Object.keys(TUNINGS).map(k=>[k,k]),S.tuning);
  fill($('root'),SHARP.map((n,i)=>[i,n===FLAT[i]?n:n+' / '+FLAT[i]]),S.root);
  fill($('chord'),Object.keys(CHORDS).map(k=>[k,k]),S.chord);
  if(!$('chord').value) $('chord').selectedIndex=-1;
  for(let i=1;i<12;i++){
    const b=document.createElement('button'); b.textContent=LABEL[i]; b.dataset.i=i;
    b.onclick=()=>{ S.on.has(i)?S.on.delete(i):S.on.add(i); $('chord').selectedIndex=-1; S.chord=''; prune(); draw(); };
    $('ints').appendChild(b);
  }
  $('tuning').onchange=e=>{ S.tuning=e.target.value; placeRoot(S.pos.s); draw(); };
  $('root').onchange=e=>{ S.root=+e.target.value; placeRoot(S.pos.s); draw(); };
  $('chord').onchange=e=>{ S.chord=e.target.value; S.on=new Set(CHORDS[S.chord]); prune(); draw(); };
  for(const k of ['mute','flat','names','links','lefty']) $(k).onclick=()=>{ S[k]=!S[k]; draw(); };
  $('clear').onclick=()=>{ S.sel={}; draw(); };
  $('play').onclick=play;
  $('share').onclick=share;
  new ResizeObserver(draw).observe($('board'));
}

function draw(){
  const box=$('board'), W=box.clientWidth, H=box.clientHeight;
  if(!W||!H) return;
  const left=22, right=6, openH=Math.max(24,H*0.055), top=openH+5;
  // trastes algo más estrechos hacia arriba, sin llegar a ser ilegibles
  const weights=Array.from({length:FRETS},(_,i)=>Math.pow(2,-i/36));
  const unit=(H-top-4)/weights.reduce((a,b)=>a+b,0);
  const lines=[top]; weights.forEach(w=>lines.push(lines[lines.length-1]+w*unit));
  const neck=W-left-right, gap=neck/6;
  const X=s=>left+gap*((S.lefty?5-s:s)+.5);
  const Y=f=>f===0?openH/2:(lines[f-1]+lines[f])/2;
  const R=Math.max(8,Math.min(17,unit*weights[FRETS-1]*.48,gap*.4));

  let o=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Diapasón">
  <defs><linearGradient id="wood" x1="0" x2="1"><stop offset="0" stop-color="#2a160f"/><stop offset=".25" stop-color="#4a2a1c"/><stop offset=".55" stop-color="#3b2116"/><stop offset=".8" stop-color="#4d2c1d"/><stop offset="1" stop-color="#2a160f"/></linearGradient></defs>
  <rect x="${left}" y="${top}" width="${neck}" height="${lines[FRETS]-top}" fill="url(#wood)"/>`;
  for(let i=1;i<14;i++){ const x=left+neck*i/14; o+=`<path d="M${x} ${top}C${x+4} ${H*.35},${x-5} ${H*.65},${x+2} ${lines[FRETS]}" stroke="#000" stroke-opacity=".18" fill="none"/>`; }
  for(const f of [3,5,7,9,12,15]){
    const xs=f===12?[left+gap*2,left+gap*4]:[left+gap*3];
    xs.forEach(x=>o+=`<circle cx="${x}" cy="${Y(f)}" r="${R*.42}" fill="#eee6d2" opacity=".75"/>`);
  }
  for(let f=1;f<=FRETS;f++){
    o+=`<rect x="${left}" y="${lines[f]-2}" width="${neck}" height="3" fill="#b9bec6"/><rect x="${left}" y="${lines[f]-2}" width="${neck}" height="1" fill="#fff"/>`;
    o+=`<text x="11" y="${Y(f)+4}" text-anchor="middle" font-size="11" fill="${[3,5,7,9,12,15].includes(f)?'#fff':'#7f93b3'}">${f}</text>`;
  }
  o+=`<rect x="${left}" y="${top-6}" width="${neck}" height="7" rx="2" fill="#efe6cc"/>`;
  for(let s=0;s<6;s++){
    const w=s<4?3.4-s*.5:1.5-(s-4)*.3;
    o+=`<line x1="${X(s)}" y1="${top}" x2="${X(s)}" y2="${lines[FRETS]}" stroke="${s<4?'#c79a55':'#dfe3ea'}" stroke-width="${w}"/>`;
    if(s<4) o+=`<line x1="${X(s)}" y1="${top}" x2="${X(s)}" y2="${lines[FRETS]}" stroke="#5c421f" stroke-width="${w}" stroke-dasharray="1 2"/>`;
  }

  const {s:rs,f:rf}=S.pos, notes=[];
  let links='';
  for(let s=0;s<6;s++) for(let f=0;f<=FRETS;f++){
    const i=semi(s,f), isPos=s===rs&&f===rf, isRoot=i===0;
    if(!isRoot&&(s===rs||!S.on.has(i))) continue;
    const picked=isPos||S.sel[s]===f, near=Math.abs(f-rf)<=3;
    if(S.links&&!isRoot&&(near||picked))
      links+=`<line x1="${X(rs)}" y1="${Y(rf)}" x2="${X(s)}" y2="${Y(f)}" stroke="${COLOR[i]}" stroke-width="${picked?4:1.5}" opacity="${picked?1:.7}"/>`;
    notes.push({s,f,i,picked,isPos,dim:!picked&&!near});
  }
  o+=links;
  for(const n of notes){
    const text=S.names?name(pc(n.s,n.f)):label(n.i);
    o+=`<g data-s="${n.s}" data-f="${n.f}" role="button" tabindex="0" aria-pressed="${n.picked}" aria-label="cuerda ${stringNo(n.s)}, traste ${n.f}, ${label(n.i)}" opacity="${n.dim?.45:1}">
    <circle cx="${X(n.s)}" cy="${Y(n.f)}" r="${n.isPos?R+1:R}" fill="${n.picked?COLOR[n.i]:'#101828'}" stroke="${n.isPos?'#fff':COLOR[n.i]}" stroke-width="2"/>
    <text x="${X(n.s)}" y="${Y(n.f)+4}" text-anchor="middle" font-size="${Math.min(13,R+2)}" font-weight="600" fill="#fff">${text}</text></g>`;
  }
  if(S.mute) for(let s=0;s<6;s++)
    if(s!==rs&&S.sel[s]===undefined&&!notes.some(n=>n.s===s&&n.f===0))
      o+=`<text x="${X(s)}" y="${openH/2+5}" text-anchor="middle" font-size="15" fill="#7f93b3">✕</text>`;
  box.innerHTML=o+'</svg>';
  box.querySelectorAll('g[role=button]').forEach(g=>{
    const go=()=>tap(+g.dataset.s,+g.dataset.f);
    g.onclick=go;
    g.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); go(); } };
  });
  sync();
}

function tap(s,f){
  if(semi(s,f)===0){ S.pos={s,f}; S.sel={}; }        // tocar una raíz la mueve
  else if(S.sel[s]===f) delete S.sel[s];
  else S.sel[s]=f;                                    // una nota por cuerda
  draw();
}

const voicing=()=>[0,1,2,3,4,5].map(s=>s===S.pos.s?S.pos.f:S.sel[s]);
function sync(){
  for(const k of ['mute','flat','names','links','lefty']) $(k).setAttribute('aria-pressed',S[k]);
  [...$('ints').children].forEach(b=>b.setAttribute('aria-pressed',S.on.has(+b.dataset.i)));
  const have=new Set(voicing().map((f,s)=>f===undefined?null:semi(s,f)));
  const miss=[...S.on].filter(i=>!have.has(i)).map(label);
  const bass=voicing().map((f,s)=>f===undefined?null:open()[s]+f).filter(v=>v!==null).reduce((a,b)=>Math.min(a,b));
  const chord=S.chord&&S.chord!=='Ninguno'?' '+(S.chord==='maj'?'':S.chord):'';
  $('info').innerHTML=`<b>${name(S.root)}${chord}</b> · ${voicing().map(f=>f??'x').join(' ')} · bajo ${name(bass)}<br>${miss.length?'Falta: '+miss.join(', '):S.on.size?'Acorde completo':'Activa intervalos arriba'}`;
  save();
}

let ctx;
function play(){
  ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
  ctx.resume();
  voicing().map((f,s)=>f===undefined?null:open()[s]+f).filter(v=>v!==null).forEach((m,k)=>{
    const t=ctx.currentTime+k*.07, o=ctx.createOscillator(), g=ctx.createGain();
    o.type='triangle'; o.frequency.value=440*Math.pow(2,(m-69)/12);
    g.gain.setValueAtTime(.18,t); g.gain.exponentialRampToValueAtTime(.001,t+1.6);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t+1.7);
  });
}

const dump=()=>JSON.stringify({...S,on:[...S.on]});
function save(){ try{ localStorage.setItem('mastil',dump()); }catch(e){} }
function load(){
  try{
    const raw=location.hash.length>1?decodeURIComponent(location.hash.slice(1)):localStorage.getItem('mastil');
    if(!raw) return;
    const d=JSON.parse(raw);
    const int=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
    if(!Object.hasOwn(TUNINGS,d.tuning)||!int(d.root,11)||!int(d.pos?.s,5)||!int(d.pos?.f,FRETS)) return;
    S.tuning=d.tuning; S.root=d.root; S.pos={s:d.pos.s,f:d.pos.f};
    if((semi(S.pos.s,S.pos.f))!==0) placeRoot(S.pos.s);
    S.chord=Object.hasOwn(CHORDS,d.chord)?d.chord:'';
    S.on=new Set(d.on.filter(i=>int(i,11)&&i>0));
    S.sel={};
    for(const [k,f] of Object.entries(d.sel||{})) if(int(+k,5)&&+k!==S.pos.s&&int(f,FRETS)) S.sel[+k]=f;
    prune();
    for(const k of ['mute','flat','names','links','lefty']) S[k]=!!d[k];
  }catch(e){}
}
async function share(){
  const url=location.origin+location.pathname+'#'+encodeURIComponent(dump());
  try{
    if(navigator.share) await navigator.share({title:'Mástil',url});
    else { await navigator.clipboard.writeText(url); $('info').textContent='Enlace copiado'; }
  }catch(e){}
}

setup();
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
