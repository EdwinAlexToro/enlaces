const $=id=>document.getElementById(id);
const SH=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],FL=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
const TUNINGS=[['Estándar',[40,45,50,55,59,64]],['Drop D',[38,45,50,55,59,64]],['Medio tono abajo',[39,44,49,54,58,63]],['DADGAD',[38,45,50,55,57,62]],['Sol abierto',[38,43,50,55,59,62]]];
// [sufijo, intervalos, grados]; el orden marca la preferencia
const CH=[['','0 4 7','1 3 5'],['m','0 3 7','1 b3 5'],['7','0 4 7 10','1 3 5 b7'],['maj7','0 4 7 11','1 3 5 7'],['m7','0 3 7 10','1 b3 5 b7'],['sus4','0 5 7','1 4 5'],['sus2','0 2 7','1 2 5'],['dim','0 3 6','1 b3 b5'],['aug','0 4 8','1 3 #5'],['m7b5','0 3 6 10','1 b3 b5 b7'],['dim7','0 3 6 9','1 b3 b5 bb7'],['6','0 4 7 9','1 3 5 6'],['m6','0 3 7 9','1 b3 5 6'],['add9','0 4 7 2','1 3 5 9'],['madd9','0 3 7 2','1 b3 5 9'],['mMaj7','0 3 7 11','1 b3 5 7'],['9','0 4 7 10 2','1 3 5 b7 9'],['5','0 7','1 5']].map(([n,i,d])=>({n,i:i.split(' ').map(Number),d:d.split(' ')}));
const IV=['P1','m2','M2','m3','M3','P4','TT','P5','m6','M6','m7','M7'];
let sel=Array(6).fill(null),tun=0,names=SH,showX=true,ctx,cache={};
const midi=(s,f)=>TUNINGS[tun][1][s]+f, pc=m=>m%12, oct=m=>Math.floor(m/12)-1;
const notes=()=>sel.flatMap((f,s)=>f===null?[]:[midi(s,f)]).sort((a,b)=>a-b);

function detect(ms){
 const set=[...new Set(ms.map(pc))],bass=pc(ms[0]),out=[];
 for(const r of set){const rel=set.map(p=>(p-r+12)%12);
  CH.forEach((c,k)=>{
   const miss=c.i.filter(i=>!rel.includes(i));
   if(!rel.every(i=>c.i.includes(i)))return;
   // solo se admite omitir la quinta en acordes con séptima
   if(miss.length&&!(miss.length===1&&miss[0]===7&&(c.i.includes(10)||c.i.includes(11))))return;
   out.push({r,c,score:(r===bass?100:0)-miss.length*150-k,omit:miss.length});
  });
 }
 return out.sort((a,b)=>b.score-a.score).slice(0,3);
}
const label=(h,bass)=>names[h.r]+h.c.n+(h.omit?' (sin 5ª)':'')+(h.r!==bass?'/'+names[bass]:'');

function analyze(ms){
 if(!ms.length)return{main:'',sub:'Toca el mástil para marcar notas.'};
 const bass=pc(ms[0]),uniq=new Set(ms.map(pc)).size;
 if(ms.length===1)return{main:names[bass]+oct(ms[0]),sub:'Nota'};
 if(ms.length===2){const d=ms[1]-ms[0];
  return{main:d&&d%12===0?'P8':IV[d%12],sub:d>12?'Intervalo compuesto':'Intervalo'};}
 if(uniq===1)return{main:names[bass],sub:'La misma nota en varias octavas'};
 const h=detect(ms);
 if(!h.length)return{main:uniq===2?IV[(pc(ms.find(m=>pc(m)!==bass))-bass+12)%12]:'?',sub:uniq===2?'Intervalo duplicado':'Sin acorde reconocido'};
 return{main:label(h[0],bass),sub:h.length>1?'También: '+h.slice(1).map(x=>label(x,bass)).join(', '):'Acorde',hit:h[0]};
}

function render(){
 const ms=notes(),a=analyze(ms);
 const deg=(h,m)=>h?h.c.d[h.c.i.indexOf((pc(m)-h.r+12)%12)]||'':'';
 const t=$('type').value,find=t===''?null:{r:+$('root').value,c:CH[+t]};
 document.querySelectorAll('.cell').forEach(el=>{
  const s=+el.dataset.s,f=+el.dataset.f,m=midi(s,f),on=sel[s]===f,g=deg(find,m);
  el.setAttribute('aria-pressed',on);
  el.setAttribute('aria-label',`Cuerda ${6-s}, traste ${f}, ${names[pc(m)]}${oct(m)}`);
  el.innerHTML=on?`<span class="dot o${oct(m)}">${names[pc(m)]}${oct(m)}<small>${deg(a.hit,m)}</small></span>`
   :g?`<span class="dot ghost o${oct(m)}">${g}</span>`
   :f?'':(showX&&ms.length&&sel[s]===null)?'<span class="x">✕</span>':'<span class="peg"></span>';
 });
 $('result').innerHTML=`<div class="main">${a.main}</div><div class="alt">${a.sub}</div><div class="chips">${ms.map(m=>`<span class="chip o${oct(m)}">${names[pc(m)]}${oct(m)} ${deg(a.hit,m)}</span>`).join('')}</div>`;
 $('status').textContent=ms.length+' de 6 cuerdas';
 try{history.replaceState(null,'',ms.length||tun?`#t=${tun}&f=${sel.map(f=>f??'x').join(',')}`:location.pathname);}catch{}
}

// Cuerda pulsada sintetizada (Karplus-Strong): sin archivos de audio
function pluck(m,delay=0){
 ctx??=new(window.AudioContext||window.webkitAudioContext)();ctx.resume();
 if(!cache[m]){
  const sr=ctx.sampleRate,N=Math.round(sr/(440*2**((m-69)/12))),buf=ctx.createBuffer(1,sr*2,sr),d=buf.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=i<N?Math.random()*2-1:.498*(d[i-N]+d[i-N+1]);
  cache[m]=buf;
 }
 const src=ctx.createBufferSource(),g=ctx.createGain(),t=ctx.currentTime+delay;
 src.buffer=cache[m];g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+1.9);
 src.connect(g).connect(ctx.destination);src.start(t);
}

// Mástil dibujado en SVG: se abre hacia los trastes agudos, como en una guitarra real
const gap=a=>14+2.6*a/16; // separación entre cuerdas (%) según la posición a lo largo del mástil
function draw(v){
 const P=(a,c)=>v?`${c},${a}`:`${a},${c}`;
 const line=(a1,c1,a2,c2,col,w,x='')=>`<path d="M${P(a1,c1)}L${P(a2,c2)}" stroke="${col}" stroke-width="${w}" ${x} vector-effect="non-scaling-stroke"/>`;
 const edge=(a,d)=>50+d*gap(a)*3.1;
 const shape=(a1,a2,col)=>`<path d="M${P(a1,edge(a1,-1))}L${P(a2,edge(a2,-1))}L${P(a2,edge(a2,1))}L${P(a1,edge(a1,1))}Z" fill="${col}"/>`;
 let h=shape(0,1,'#27170f')+shape(1,16,'#44251a');
 for(let i=0;i<34;i++){const c=(i*37%97)/97-.5;h+=line(1,50+c*gap(1)*6,16,50+c*gap(16)*6,i%3?'#1c0e09':'#6b3b28',1+i%3,'opacity=".45"')}
 for(let f=2;f<=16;f++)h+=line(f+.05,edge(f,-1),f+.05,edge(f,1),'#0009',6)+line(f,edge(f,-1),f,edge(f,1),'#d6d3cc',3);
 h+=line(1,edge(1,-1),1,edge(1,1),'#eee4ca',10);
 for(let s=0;s<6;s++){
  const k=v?s-2.5:2.5-s,w=5.4-s*.7,c=a=>50+k*gap(a),wound=s<4;
  h+=line(.45,c(.45)+.7,16,c(16)+.7,'#0008',w)+line(.45,c(.45),16,c(16),wound?'#c59a55':'#eef0f2',wound?w:1.8);
  if(wound)h+=line(.45,c(.45),16,c(16),'#6e4f22',w,'stroke-dasharray="1.5 2"');
 }
 return `<svg class="${v?'v':'h'}" viewBox="0 0 ${v?'100 16':'16 100'}" preserveAspectRatio="none" aria-hidden="true">${h}</svg>`;
}
function build(){
 let h=draw(true)+draw(false);
 for(let s=0;s<6;s++)h+=`<span class="name" style="--s:${s};--dx:${(s-2.5)*(gap(0)-100/6)*6}">${6-s}ª</span>`;
 for(let f=0;f<16;f++){
  h+=`<span class="num${[3,5,7,9,12,15].includes(f)?' mark':''}" style="--f:${f}">${f||''}</span>`;
  if([3,5,7,9,12,15].includes(f))h+=`<div class="inlay${f===12?' double':''}" style="--f:${f}"></div>`;
  for(let s=0;s<6;s++)h+=`<button class="cell${f?'':' open'}" data-s="${s}" data-f="${f}" style="--s:${s};--f:${f};--dx:${(s-2.5)*(gap(f+.5)-100/6)*6}"></button>`;
 }
 $('neck').innerHTML=h;
}
const opt=(a,first='')=>first+a.map((n,i)=>`<option value="${i}">${n}</option>`).join('');
const fill=()=>{const r=$('root').value;$('root').innerHTML=opt(names);$('root').value=r||0};
build();fill();
$('tuning').innerHTML=opt(TUNINGS.map(t=>t[0]));
$('type').innerHTML=opt(CH.map(c=>c.n||'mayor'),'<option value="">Ninguno</option>');
$('neck').onclick=e=>{const c=e.target.closest('.cell');if(!c)return;
 const s=+c.dataset.s,f=+c.dataset.f;sel[s]=sel[s]===f?null:f;if(sel[s]!==null)pluck(midi(s,f));render();};
$('play').onclick=()=>notes().forEach((m,i)=>pluck(m,i*.07));
$('clear').onclick=()=>{sel.fill(null);$('type').value='';render()};
const toggle=(id,fn)=>$(id).onclick=e=>{const on=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',on);fn(on);render()};
toggle('mute',v=>showX=v);toggle('flat',v=>{names=v?FL:SH;fill()});toggle('lefty',v=>$('neck').classList.toggle('lefty',v));
$('tuning').onchange=e=>{tun=+e.target.value;sel.fill(null);render()};
$('root').onchange=$('type').onchange=render;
$('share').onclick=async()=>{try{
 if(navigator.share)await navigator.share({title:'Diapasón',url:location.href});
 else{await navigator.clipboard.writeText(location.href);$('status').textContent='Enlace copiado'}
}catch{}};
function load(){
 const p=new URLSearchParams(location.hash.slice(1));
 tun=TUNINGS[p.get('t')]?+p.get('t'):0;$('tuning').value=tun;
 const f=(p.get('f')||'').split(',');
 sel=sel.map((_,i)=>/^(\d|1[0-5])$/.test(f[i])?+f[i]:null);render();
}
onhashchange=load;load();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
