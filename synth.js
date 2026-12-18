(()=>{
const $=id=>document.getElementById(id);
const W=['sine','triangle','sawtooth','square'],OCT=[['Low',48],['Mid',60],['High',72]];
const S={tim:0,fil:1,oct:1,gl:0,fd:0,fp:.4,atk:0,lfo:0};
let ac,filt,fbp,fg,cur=null,held=[];
const cut=()=>150*Math.pow(8000/150,S.fil),fpf=()=>300*Math.pow(10,S.fp),atk=()=>.005*Math.pow(160,S.atk),vib=()=>Math.round(S.lfo*80);
const val=(i,t)=>$('v'+i).textContent=t;
function init(){if(ac){ac.resume();return}ac=new(window.AudioContext||window.webkitAudioContext)();
filt=ac.createBiquadFilter();filt.type='lowpass';filt.Q.value=4;fbp=ac.createBiquadFilter();fbp.type='bandpass';fbp.Q.value=6;fg=ac.createGain();
filt.connect(ac.destination);filt.connect(fbp);fbp.connect(fg);fg.connect(ac.destination);setF();setFm()}
function setF(){if(filt)filt.frequency.setTargetAtTime(cut(),ac.currentTime,.02)}
function setFm(){if(!ac)return;fbp.frequency.setTargetAtTime(fpf(),ac.currentTime,.02);fg.gain.setTargetAtTime(S.fd*2,ac.currentTime,.02)}
function knob(id,steps,init,cb){const el=$(id),h=el.firstElementChild;let v=init,y=null,v0;
function set(n){n=Math.max(0,Math.min(1,n));if(steps)n=Math.round(n*(steps-1))/(steps-1);v=n;h.style.transform=`rotate(${-135+n*270}deg)`;el.setAttribute('aria-valuenow',Math.round(n*100));cb(n)}
el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);y=e.clientY;v0=v;e.preventDefault()};
el.onpointermove=e=>{if(y!==null)set(v0+(y-e.clientY)/150)};el.onpointerup=el.onpointercancel=()=>y=null;
el.onkeydown=e=>{const d=steps?1/(steps-1):.05,k=e.key;if(k==='ArrowUp'||k==='ArrowRight')set(v+d);else if(k==='ArrowDown'||k==='ArrowLeft')set(v-d);else return;e.preventDefault();e.stopPropagation()};set(init)}
knob('k1',4,0,n=>{S.tim=Math.round(n*3);if(cur)cur.o.type=W[S.tim];const t=W[S.tim];val(1,t[0].toUpperCase()+t.slice(1))});
knob('k2',0,1,n=>{S.fil=n;setF();val(2,Math.round(cut())+' Hz')});
knob('k3',3,.5,n=>{S.oct=Math.round(n*2);val(3,OCT[S.oct][0])});
knob('k4',0,0,n=>{S.gl=Math.round(n*500);val(4,S.gl?S.gl+' ms':'Off')});
knob('k7',0,0,n=>{S.atk=n;val(7,Math.round(atk()*1000)+' ms')});
knob('k8',0,0,n=>{S.lfo=n;if(cur)cur.lg.gain.setTargetAtTime(vib(),ac.currentTime,.05);val(8,vib()?vib()+' cents':'Off')});
knob('k5',0,0,n=>{S.fd=n;setFm();val(5,Math.round(n*100)+'%')});
knob('k6',0,.4,n=>{S.fp=n;setFm();val(6,Math.round(fpf())+' Hz')});
function on(m){init();const f=440*Math.pow(2,(OCT[S.oct][1]+ +m-69)/12),t=ac.currentTime;
if(!cur){const o=ac.createOscillator(),e=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();o.type=W[S.tim];o.frequency.value=f;l.frequency.value=5.5;lg.gain.value=vib();l.connect(lg);lg.connect(o.detune);
e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(.35,t+atk());o.connect(e);e.connect(filt);o.start();l.start();cur={o,e,l,lg}}
else{cur.o.frequency.cancelScheduledValues(t);S.gl?cur.o.frequency.setTargetAtTime(f,t,S.gl/3000):cur.o.frequency.setValueAtTime(f,t)}}
function stop(){if(!cur)return;const t=ac.currentTime,c=cur;c.e.gain.cancelScheduledValues(t);c.e.gain.setTargetAtTime(0,t,.04);c.o.stop(t+.3);c.l.stop(t+.3);cur=null}
function down(m){if(held.includes(m))return;held.push(m);on(m);mark(m,1)}
function up(m){held=held.filter(x=>x!==m);mark(m,0);held.length?on(held[held.length-1]):stop()}
window.synthOff=()=>{held.forEach(m=>mark(m,0));held=[];stop()};
const els={},KM={},K=$('keys');function mark(m,s){const e=els[m];if(e)e.classList.toggle('on',!!s)}
/* 1.5 octave keyboard: C up to the F an octave and a half above */
const wo=[0,2,4,5,7,9,11,12,14,16,17],bo=[[1,0],[3,1],[6,3],[8,4],[10,5],[13,7],[15,8]],wk="asdfghjkl;'",bk="wetyuop",ww=100/11;
function key(cls,off,x,w,lab,k){const d=document.createElement('div');d.className=cls;d.style.left=x+'%';d.style.width=w+'%';d.textContent=lab;
d.onpointerdown=e=>{e.preventDefault();d.setPointerCapture(e.pointerId);down(off+'')};d.onpointerup=d.onpointercancel=()=>up(off+'');K.appendChild(d);els[off]=d;KM[k]=off}
wo.forEach((o,i)=>key('w',o,i*ww,ww,wk[i].toUpperCase(),wk[i]));bo.forEach(([o,i],j)=>key('b',o,(i+1)*ww-ww*.3,ww*.6,bk[j].toUpperCase(),bk[j]));
addEventListener('keydown',e=>{if(getSlide()!==2||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const m=KM[e.key.toLowerCase()];if(m!==undefined){e.preventDefault();down(m+'')}});
addEventListener('keyup',e=>{const m=KM[e.key.toLowerCase()];if(m!==undefined&&held.includes(m+''))up(m+'')});
})();
