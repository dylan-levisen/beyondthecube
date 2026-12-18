(()=>{
const $=id=>document.getElementById(id);
const REC=[{n:'Track #1',f:'audio/black_raw_snippet.wav',c:'#e0642a'},{n:'Track #2',f:'audio/raison_detre_snippet.wav',c:'#e8b44c'},{n:'Track #3',f:'audio/torridity_snippet.wav',c:'#f1dfb8'}];
const NORM=200,MAXV=800,plat=$('plat');
let ac,master,fwd=[],rev=[],last=0,cur=0;
const r={el:$('r1'),rot:0,v:0,pos:0,drag:false,lm:0,la:0,src:null,g:null,dir:0};
const clamp=v=>Math.max(-MAXV,Math.min(MAXV,v));
/* placeholder sound (an arpeggio), used only if a file fails to load */
function ph(){const sr=ac.sampleRate,n=sr*4,b=ac.createBuffer(1,n,sr),d=b.getChannelData(0),T=Math.PI*2,nt=[262,330,392,523,392,330,262,196];
for(let i=0;i<n;i++){const t=i/sr,u=t%.5,f=nt[Math.floor(t/.5)];d[i]=(Math.sin(T*f*u)+.3*Math.sin(T*2*f*u))*Math.exp(-4*u)*.4}
for(let i=0;i<sr*.02;i++){const g=i/(sr*.02);d[i]*=g;d[n-1-i]*=g}return b}
function reverse(b){const o=ac.createBuffer(b.numberOfChannels,b.length,b.sampleRate);for(let c=0;c<b.numberOfChannels;c++)o.getChannelData(c).set(b.getChannelData(c).slice().reverse());return o}
function b64buf(s){const bin=atob(s),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u.buffer}
async function load(){const bad=[];
await Promise.all(REC.map(async(x,k)=>{let buf=null;
/* 1: clip embedded in audio-data.js (works from any host, or opened from disk) */
try{if(window.AUDIO_DATA&&AUDIO_DATA[k])buf=await ac.decodeAudioData(b64buf(AUDIO_DATA[k]))}catch(e){}
/* 2: the file in the audio folder */
if(!buf){try{const res=await fetch(x.f);if(res.ok)buf=await ac.decodeAudioData(await res.arrayBuffer())}catch(e){}}
/* 3: placeholder */
if(!buf){buf=ph();bad.push(x.n)}fwd[k]=buf;rev[k]=reverse(buf)}));
if(bad.length){$('phnote').textContent='Could not load the audio for '+bad.join(', ')+', so a placeholder sound is playing. Check that audio-data.js is uploaded next to index.html.';$('phnote').hidden=false}}
function init(){if(ac){ac.resume();return}ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=.9;master.connect(ac.destination);load();requestAnimationFrame(frame)}
/* swapping records */
const picks=[...document.querySelectorAll('.pick')];
function pick(k,fade){cur=k;r.v=0;r.pos=0;r.drag=false;if(ac)stopSrc();
picks.forEach((b,i)=>b.setAttribute('aria-pressed',i===k));
const set=()=>{plat.style.setProperty('--lab',REC[k].c);$('labname').textContent=REC[k].n;plat.classList.remove('swap')};
if(fade){plat.classList.add('swap');setTimeout(set,200)}else set()}
picks.forEach((b,i)=>b.onclick=()=>{if(i===cur)return;init();pick(i,true)});
addEventListener('keydown',e=>{if(getSlide()!==3||e.ctrlKey||e.metaKey||e.altKey)return;const k='123'.indexOf(e.key);if(k>=0&&k!==cur){init();pick(k,true)}});
const ang=e=>{const b=plat.getBoundingClientRect();return Math.atan2(e.clientY-(b.top+b.height/2),e.clientX-(b.left+b.width/2))*180/Math.PI};
const el=r.el;
el.onpointerdown=e=>{init();el.setPointerCapture(e.pointerId);r.drag=true;r.la=ang(e);r.lm=performance.now();e.preventDefault()};
el.onpointermove=e=>{if(!r.drag)return;const a=ang(e),now=performance.now();let da=a-r.la;if(da>180)da-=360;if(da<-180)da+=360;const dt=Math.max(.008,(now-r.lm)/1000);r.rot+=da;r.v=clamp(.6*r.v+.4*da/dt);r.la=a;r.lm=now};
el.onpointerup=el.onpointercancel=()=>r.drag=false;
el.onkeydown=e=>{const k=e.key;if(k==='ArrowRight'||k==='ArrowUp')r.v=clamp(r.v+70);else if(k==='ArrowLeft'||k==='ArrowDown')r.v=clamp(r.v-70);else return;init();e.preventDefault();e.stopPropagation()};
function stopSrc(){if(!r.src)return;const t=ac.currentTime;r.g.gain.cancelScheduledValues(t);r.g.gain.setTargetAtTime(0,t,.02);try{r.src.stop(t+.12)}catch(e){}r.src=null;r.dir=0}
function startSrc(dir,rate){stopSrc();const b=dir>0?fwd[cur]:rev[cur],d=b.duration,p=((r.pos%d)+d)%d,s=ac.createBufferSource(),g=ac.createGain(),t=ac.currentTime;
s.buffer=b;s.loop=true;s.playbackRate.value=Math.min(4,rate);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.8,t+.03);s.connect(g);g.connect(master);s.start(0,dir>0?p:d-p);r.src=s;r.g=g;r.dir=dir}
function audio(){if(!ac||!fwd[cur])return;const rate=Math.abs(r.v)/NORM,dir=Math.sign(r.v);
if(rate<.03){stopSrc();return}if(!r.src||r.dir!==dir)startSrc(dir,rate);r.src.playbackRate.setTargetAtTime(Math.min(4,rate),ac.currentTime,.03)}
function frame(t){const dt=Math.min(.05,(t-last)/1000||0);last=t;
if(r.drag){if(performance.now()-r.lm>40)r.v*=Math.exp(-dt*20)}else{r.rot+=r.v*dt;r.v*=Math.exp(-dt/2.2);if(Math.abs(r.v)<5)r.v=0}
r.rot%=360;r.pos+=r.v/NORM*dt;el.style.transform=`rotate(${r.rot}deg)`;el.setAttribute('aria-valuenow',(r.v/NORM).toFixed(2));audio();
requestAnimationFrame(frame)}
window.speedOff=()=>{r.v=0;r.drag=false;if(ac)stopSrc()};
pick(0,false);
})();
