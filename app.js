const $=id=>document.getElementById(id);
const track=$('track'),slides=[...document.querySelectorAll('.slide')],back=$('back'),next=$('next'),count=$('count');
let i=0,master=null;
function go(n,focus=true){
i=Math.max(0,Math.min(slides.length-1,n));
track.style.transform=`translateX(${-i*100}vw)`;
slides.forEach((s,k)=>{s.inert=k!==i;s.setAttribute('aria-hidden',k!==i)});
document.body.classList.toggle('show-bg',i===1);document.body.classList.toggle('warm',i===2);if(i!==2&&window.synthOff)synthOff();if(i!==3&&window.speedOff)speedOff();document.body.classList.toggle('spin',i===3);
if(i===slides.length-1)loadTL();back.hidden=i===0;next.hidden=i===slides.length-1;count.textContent=`${i+1} / ${slides.length}`;
if(master)master.gain.setTargetAtTime(i===1?1:0,ac.currentTime,.05);
const h=slides[i].querySelector('h1,h2');if(h&&focus)setTimeout(()=>h.focus({preventScroll:true}),350);
}
window.getSlide=()=>i;
/* the timeline loads the first time you reach it, sized to the screen */
function loadTL(){const f=$('tl');if(!f||f.src)return;const h=Math.max(300,Math.round(innerHeight-88));f.src=f.dataset.src.replace(/height=\d+/,'height='+h)}
next.onclick=()=>go(i+1);back.onclick=()=>go(i-1);
document.querySelectorAll('[data-next]').forEach(b=>b.onclick=()=>go(i+1));
addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(i+1);if(e.key==='ArrowLeft')go(i-1)});
let sx=null;addEventListener('touchstart',e=>sx=e.touches[0].clientX,{passive:true});
addEventListener('touchend',e=>{if(sx===null)return;const d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>60)go(i+(d<0?1:-1));sx=null});
go(0,false);

/* Room audio: microphone only */
const PRE={
chamber:{decay:.05,pre:.002,cut:14000,wet:0,dry:1},
room:{decay:.9,pre:.012,cut:6000,wet:.5,dry:.9},
cathedral:{decay:5.5,pre:.06,cut:3500,wet:.8,dry:.6}};
let mode='chamber',ac,mic,src,an,conv,lp,wet,dry,buf,raf,peak=-60,lvl=0;
function setMode(k){mode=k;document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===k));apply()}
function ir(p){const r=ac.sampleRate,n=Math.floor(r*p.decay),pd=Math.floor(r*p.pre),b=ac.createBuffer(2,n+pd,r);
for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let j=0;j<n;j++)d[pd+j]=(Math.random()*2-1)*Math.exp(-6.9*j/n)}return b}
function apply(){if(!ac)return;const p=PRE[mode],t=ac.currentTime;conv.buffer=ir(p);lp.frequency.setTargetAtTime(p.cut,t,.02);wet.gain.setTargetAtTime(p.wet,t,.05);dry.gain.setTargetAtTime(p.dry,t,.05)}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
function meter(){
const d=new Float32Array(an.fftSize);an.getFloatTimeDomainData(d);let s=0;for(const v of d)s+=v*v;
const db=Math.max(-60,20*Math.log10(Math.sqrt(s/d.length)||1e-6)),t=(db+60)/60;
lvl=t>lvl?t:lvl+(t-lvl)*.12;peak=Math.max(db,peak-.4);
$('fill').style.width=(lvl*100)+'%';$('fill').classList.toggle('hot',db>-6);
$('peak').style.left=`calc(${Math.max(0,(peak+60)/60)*100}% - 2px)`;
$('db').textContent=db<=-59?'-60 dB':Math.round(db)+' dB';$('meter').setAttribute('aria-valuenow',Math.round(db));
raf=requestAnimationFrame(meter)}
async function micOn(){
const st=$('status'),b=$('mic');
if(!navigator.mediaDevices?.getUserMedia){st.textContent='This browser cannot reach a microphone here. Open the page over HTTPS.';return}
try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}
catch(e){st.textContent='Microphone blocked. Allow access in your browser settings and try again.';return}
ac=ac||new(window.AudioContext||window.webkitAudioContext)();await ac.resume();
if(!conv){master=ac.createGain();conv=ac.createConvolver();lp=ac.createBiquadFilter();lp.type='lowpass';wet=ac.createGain();dry=ac.createGain();an=ac.createAnalyser();an.fftSize=1024;
dry.connect(master);conv.connect(lp);lp.connect(wet);wet.connect(master);master.connect(ac.destination)}
master.gain.value=i===1?1:0;src=ac.createMediaStreamSource(mic);src.connect(an);src.connect(dry);src.connect(conv);apply();
b.setAttribute('aria-pressed','true');b.textContent='Turn off microphone';st.textContent='Listening. Speak, clap or hum.';meter()}
function micOff(){cancelAnimationFrame(raf);src&&src.disconnect();mic&&mic.getTracks().forEach(t=>t.stop());mic=null;
$('mic').setAttribute('aria-pressed','false');$('mic').textContent='Turn on microphone';$('status').textContent='Microphone is off. Use headphones, or your speakers will feed back into the microphone.';
$('fill').style.width='0';$('peak').style.left='0';$('db').textContent='Off';lvl=0;peak=-60}
$('mic').onclick=()=>mic?micOff():micOn();
setMode('chamber');
