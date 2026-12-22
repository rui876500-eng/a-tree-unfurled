const G=gl;
function program(vertex,fragment,feedback=false){
 const p=G.createProgram();
 for(const [type,src] of [[G.VERTEX_SHADER,vertex],[G.FRAGMENT_SHADER,fragment]]){
  const sh=G.createShader(type);G.shaderSource(sh,src);G.compileShader(sh);
  if(!G.getShaderParameter(sh,G.COMPILE_STATUS))throw Error(G.getShaderInfoLog(sh));
  G.attachShader(p,sh)
 }
 if(feedback)G.transformFeedbackVaryings(p,['state','tint','offsetOut','velocityOut'],G.INTERLEAVED_ATTRIBS);
 G.linkProgram(p);if(!G.getProgramParameter(p,G.LINK_STATUS))throw Error(G.getProgramInfoLog(p));
 const loc={};for(let i=0;i<G.getProgramParameter(p,G.ACTIVE_UNIFORMS);i++){
  const n=G.getActiveUniform(p,i).name;loc[n]=G.getUniformLocation(p,n)
 }
 return {p,loc}
}
function tex(mips){
 const q=G.createTexture();G.bindTexture(G.TEXTURE_2D,q);
 for(const k of [G.TEXTURE_WRAP_S,G.TEXTURE_WRAP_T])G.texParameteri(G.TEXTURE_2D,k,G.CLAMP_TO_EDGE);
 G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,G.LINEAR);
 G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,mips?G.LINEAR_MIPMAP_LINEAR:G.LINEAR);
 return q
}
async function imageSource(url){
 const im=new Image();im.src=url;await im.decode();let q=tex(true);
 G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,im);G.generateMipmap(G.TEXTURE_2D);return q
}
const points=program(vs,pointfrag,true),sky=program(quad,skyfrag),compose=program(quad,finalfrag),empty=G.createVertexArray();
function target(mips){
 let texture=tex(mips),f=G.createFramebuffer();
 return {texture,resize(x,y){
  this.x=x;this.y=y;
  G.bindTexture(G.TEXTURE_2D,texture);G.texImage2D(G.TEXTURE_2D,0,G.RGBA8,x,y,0,G.RGBA,G.UNSIGNED_BYTE,null);
  G.bindFramebuffer(G.FRAMEBUFFER,f);G.framebufferTexture2D(G.FRAMEBUFFER,G.COLOR_ATTACHMENT0,G.TEXTURE_2D,texture,0);
 },bind(){G.bindFramebuffer(G.FRAMEBUFFER,f);G.viewport(0,0,this.x,this.y)}}
}
const layer=target(true),curtain=target(false);
let W=0,H=0,A=1,bg,iceimg,frame=0;
function resize(){
 const width=cn.clientWidth,height=cn.clientHeight;
 if(!width||!height)return;
 const scale=min(devicePixelRatio||1,(touch?1620:2210)/max(width,height),width<height?2.75:2);
 const w=Math.round(width*scale),h=Math.round(height*scale);
 if(W===w&&H===h)return;
 if(drag)stopInput();
 W=cn.width=w;H=cn.height=h;A=W/H;
 layer.resize(W,H);curtain.resize(Math.ceil(W/(A<1?2:3)),Math.ceil(H/3));frame=0
}
function buffer(data){
 let b=G.createBuffer();G.bindBuffer(G.ARRAY_BUFFER,b);G.bufferData(G.ARRAY_BUFFER,data,typeof data==='number'?G.DYNAMIC_COPY:G.STATIC_DRAW);return b
}
// Keep one frozen source and alternate the other two buffers for live motion.
const shapes=[],saved=Array.from({length:3},()=>buffer(N*64)),vao=G.createVertexArray();
const shape=i=>shapes[i]||(shapes[i]=buffer(makeShape(i)));
let current=0,kind=0,from=shape(0),live=null,reset=0;
function linkPoints(){
 G.bindVertexArray(vao);
 function attrib(i,b,offset,stride=64){
  if(!b){G.disableVertexAttribArray(i);G.vertexAttrib4f(i,0,0,0,0);return}
  G.bindBuffer(G.ARRAY_BUFFER,b);G.vertexAttribPointer(i,4,G.FLOAT,false,stride,offset);G.enableVertexAttribArray(i)
 }
 let frozen=saved.includes(from);
 attrib(0,from,0,frozen?64:32);attrib(1,from,16,frozen?64:32);
 attrib(2,shape(current),0,32);attrib(3,shape(current),16,32);
 attrib(4,frozen?from:null,48);
 attrib(5,live,32);attrib(6,live,48)
}
const colours=[[1,.522,.144],[.32,.705,1],[.26,1,.785],[1,.46,.078],[.25,.59,1],[.502,.91,1]];
let values={time:0,drive:0,spin:.12,tilt:0,roll:0,rate:1,burst:0,star:1,turn:0,flash:0,inHalo:0,tone:colours[0]};
function use(pr){
 G.useProgram(pr.p);
 for(const [name,u] of Object.entries(pr.loc)){
  if(name==='flow'||name==='touchPos')G.uniform4fv(u,values[name]);
  else if(name==='tone')G.uniform3fv(u,values.tone);
  else if(name==='res')G.uniform2f(u,W,H);
  else if(values[name]!=null)G.uniform1f(u,values[name])
 }
}
// Read a small, uniformly random sample of actual particle torque without blocking on a draw.
const sampleCount=1536, probe=buffer(sampleCount*64),sample=new Float32Array(sampleCount*16);
let fence=null,sampleTime=0,stampProbe=0,epoch=0,sampledEpoch=0;
let yaw=.48,omega=0,wind=0,angular=0,swirl=0;
function observeMomentum(){
 if(fence){
  let status=G.clientWaitSync(fence,0,0);
  if(status===G.TIMEOUT_EXPIRED)return;
  G.deleteSync(fence);fence=null;
  if(sampledEpoch===epoch&&status!==G.WAIT_FAILED){
   G.bindBuffer(G.COPY_READ_BUFFER,probe);
   G.getBufferSubData(G.COPY_READ_BUFFER,0,sample);
   let total=0;
   for(let j=15;j<sample.length;j+=16)total+=sample[j];
   let torque=total/sampleCount;
   angular=clamp(angular+torque*sampleTime*23,-1.32,1.32);
  }
 }
 if(current<3||weight<.015||time-stampProbe<.031)return;
 G.bindBuffer(G.COPY_READ_BUFFER,live);G.bindBuffer(G.COPY_WRITE_BUFFER,probe);
 G.copyBufferSubData(G.COPY_READ_BUFFER,G.COPY_WRITE_BUFFER,0,0,sample.byteLength);
 G.bindBuffer(G.COPY_WRITE_BUFFER,null);G.bindBuffer(G.COPY_READ_BUFFER,null);
 fence=G.fenceSync(G.SYNC_GPU_COMMANDS_COMPLETE,0);sampleTime=min(.075,time-stampProbe);stampProbe=time;sampledEpoch=epoch
}
let oldMag=1,start=-10,duration=1,oldStar=1,oldTone=colours[0],last=0,time=0,slow=matchMedia('(prefers-reduced-motion: reduce)').matches;
const buttons=['gold','frost','silk','spiral'].map(n=>document.getElementById(n));
let drag=null,ready=false,weight=0,zoom=0,energy=0,impact=0,tap=0,px0=0,py0=0,px1=0,py1=0,vx=0,vy=0,handT=0;
function stopInput(){
 if(drag&&cn.hasPointerCapture(drag.id))cn.releasePointerCapture(drag.id);
 drag=null;tap=weight=vx=vy=energy=impact=zoom=0;epoch++;
}
function change(k){
 if(!ready)return;
 if(k===3&&current>=3){angular=energy=0;epoch++;return}
 if(k===current)return;
 stopInput();
 const galaxy=k===3,was=current>=3;
 from=live;reset=0;
 if(!galaxy)kind=k;
 current=galaxy?3+kind:kind;
 shape(current);
 oldMag=values.mag;oldStar=values.star;oldTone=values.tone.slice();start=time;
 duration=slow?.68:galaxy?2.95:was?2.8:1.87;values.rate=0;values.burst=galaxy?1:was?-1:0;
 omega=angular=wind=swirl=0;
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===(galaxy?3:kind))));
 buttons[3].setAttribute('aria-label',galaxy?'平息星流':'展开银河');
 chime(current)
}
function draw(stamp){
 requestAnimationFrame(draw);
 if(document.hidden){last=0;return}
 const dt=last?min(.05,(stamp-last)/1000):0;last=stamp;time+=dt;
 let g=current>=3,x=clamp((time-start)/duration),v=values.burst?x*x*x*(x*(x*6-15)+10):x*x*(3-2*x);
 if(!g&&!drag){
  omega*=exp(-dt*3.26);yaw+=dt*((slow?0:.083)+omega)
 }
 if(g){
  angular*=exp(-dt*.61);
  swirl+=dt*angular;
  wind+=dt*(angular*.67-wind*.42);
  energy*=exp(-dt*1.17);impact*=exp(-dt*5.8);
  tap=max(0,tap-dt);
  weight=lerp(weight,drag||tap>0?1:0,1-exp(-dt*(drag?13:8)));
  zoom=lerp(zoom,drag&&time-drag.start>.09?1:0,1-exp(-dt*3.4));
  if(stamp-handT>27){vx*=exp(-dt*17);vy*=exp(-dt*17)}
 }
 let star=lerp(oldStar,g?0:1,v);
 let angle=g?[.513,.617,.476][kind]:0;
 // Crossfade by aspect, so desktop windows and mobile browsers use the same layout.
 const narrow=clamp((1.1-A)/.46),portrait=narrow*narrow*(3-2*narrow);
 const sea=.161+portrait*(.036+.045*clamp((.56-A)/.15));
 let fitT=min((.962-.075*portrait-sea)/(.424+treeFoot),A*1.421),fitG=min(1.18,max(.72,A*.694))*(1+zoom*(slow?.04:.16));
 const mag=lerp(oldMag,g?fitG:fitT,v);
 const center=lerp(.512,sea+treeFoot*fitT,star);
 const coord=(a,b)=>[a/mag,(b+.5-center)/mag];
 Object.assign(values,{time:time*(slow?.38:1),dt,reset,center,sea,portrait,foot:treeFoot,galaxy:g?1:0,wind,zoom,energy,impact,
  touchPos:[...coord(px1,py1),...coord(px0,py0)],flow:[vx/mag,vy/mag,weight,0],
  spin:g?swirl+time*(slow?.017:.086):yaw,tilt:angle,drive:current===2||current===5?1:0,
  roll:g?[.197,-.165,.208][kind]:0,star,rate:x,ratio:A,mag,
  px:clamp(H/840,.55,2.47)*(touch?1.19:1),tone:oldTone.map((f,j)=>lerp(f,colours[current][j],v)),flash:values.burst===1?sin(Math.PI*x)*exp(-((x-.34)**2)*24):0,inHalo:values.burst===-1?sin(Math.PI*x)*exp(-((x-.54)**2)*20):0});
 px0=px1;py0=py1;
 if(frame++%3===0){
  curtain.bind();use(sky);G.bindVertexArray(empty);G.drawArrays(G.TRIANGLES,0,3)
 }
 layer.bind();G.clearColor(0,0,0,0);G.clear(G.COLOR_BUFFER_BIT);G.enable(G.BLEND);G.blendFunc(G.ONE,G.ONE);
 use(points);linkPoints();
 const out=saved.find(b=>b!==live&&b!==from);
 G.bindBufferBase(G.TRANSFORM_FEEDBACK_BUFFER,0,out);
 G.beginTransformFeedback(G.POINTS);G.drawArrays(G.POINTS,0,N);G.endTransformFeedback();
 G.bindBufferBase(G.TRANSFORM_FEEDBACK_BUFFER,0,null);
 G.disable(G.BLEND);live=out;reset=1;
 if(fence||g&&weight>.012)observeMomentum();
 G.bindFramebuffer(G.FRAMEBUFFER,null);G.viewport(0,0,W,H);G.bindVertexArray(empty);
 use(compose);
 for(const [j,[n,tex]] of Object.entries([['land',bg],['ice',iceimg],['cloud',curtain.texture],['particles',layer.texture]])){
  G.activeTexture(G.TEXTURE0+Number(j));G.bindTexture(G.TEXTURE_2D,tex);G.uniform1i(compose.loc[n],Number(j));
  if(n==='particles')G.generateMipmap(G.TEXTURE_2D)
 }
 G.drawArrays(G.TRIANGLES,0,3);
 ready=true
}
function locate(e){
 const box=cn.getBoundingClientRect();
 px1=(e.clientX-box.left-box.width*.5)/box.height;
 py1=.5-(e.clientY-box.top)/box.height;
}
cn.addEventListener('pointerdown',e=>{
 if(drag||e.button!==0)return;
 cn.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,path:0,t:e.timeStamp,start:time,down:e.timeStamp};
 if(current<3)omega=0;
 else{
  locate(e);px0=px1;py0=py1;weight=max(.47,weight);handT=e.timeStamp;vx=vy=impact=0;tap=.15
 }
});
cn.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.path+=Math.hypot(dx,dy);
 let elapsed=clamp((e.timeStamp-drag.t)*.001,.005,.066);
 let h=cn.clientHeight;
 if(current>=3){
  locate(e);handT=e.timeStamp;
  const a=1-exp(-elapsed*35);
  vx=lerp(vx,clamp(dx/h/elapsed,-4,4),a);
  vy=lerp(vy,clamp(-dy/h/elapsed,-4,4),a);
  let speed=Math.hypot(vx,vy);
  impact=max(impact,clamp((speed-.44)/1.67));
  energy=clamp(energy+Math.hypot(dx,dy)/h*impact*.77)
 }else if(drag.path>4){
  let da=-dx*5.7/min(innerHeight,innerWidth);
  yaw+=da;omega=clamp(da/elapsed,-3.9,3.9)
 }
 Object.assign(drag,{x:e.clientX,y:e.clientY,t:e.timeStamp})
});
function release(e){
 if(!drag||drag.id!==e.pointerId)return;
 if(e.type==='pointerup'&&drag.path<7&&e.timeStamp-drag.down<260&&document.body.classList.contains('clean'))hide(false);
 if(e.timeStamp-drag.t>95||slow)omega=0;
 drag=null
}
cn.oncontextmenu=e=>e.preventDefault();
addEventListener('blur',()=>{drag=null;vx=vy=0});
for(const name of ['pointerup','pointercancel','lostpointercapture'])cn.addEventListener(name,release);
function hide(b){
 document.body.classList.toggle('clean',b);
 for(const ui of document.querySelectorAll('nav,.solo'))ui.inert=b
}
buttons.forEach((b,i)=>b.onclick=()=>change(i));
document.querySelector('#fold').onclick=()=>hide(true);
addEventListener('keydown',e=>{
 if(e.key==='Escape')hide(false);
 if(e.key.toLowerCase()==='h')hide(!document.body.classList.contains('clean'));
 if('1234'.includes(e.key)&&e.key.length===1)change(Number(e.key)-1);
 if(current<3&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))yaw+=e.key==='ArrowLeft'?-.15:.15
});
const sound=document.querySelector('#sound'),music=new Audio(tune);music.loop=true;music.volume=.38;
let ctx=null,autoStart=true;
function playMusic(){
 if(music.paused)music.play()?.catch(()=>{}); // Gesture required on some browsers.
}
function enableChimes(){
 try{
  ctx??=new AudioContext();
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
 }catch{} // Background music works independently of Web Audio.
}
const gestures=['pointerdown','touchend','click','keydown'];
function unlockAudio(e){
 if(sound.contains(e.target))return;
 if(autoStart)playMusic();
 if(!music.paused)enableChimes();
 if(!autoStart&&ctx?.state==='running')clearGestures()
}
function clearGestures(){
 for(const type of gestures)removeEventListener(type,unlockAudio,true)
}
music.onplaying=()=>{
 if(music.paused)return;
 autoStart=false;
 sound.setAttribute('aria-pressed','true');
 if(ctx?.state==='running')clearGestures()
};
music.onpause=music.onerror=()=>sound.setAttribute('aria-pressed','false');
sound.onclick=()=>{
 autoStart=false;
 clearGestures();
 if(!music.paused){music.pause();return}
 playMusic();enableChimes()
};
for(const type of gestures)addEventListener(type,unlockAudio,{capture:true,passive:true});
document.addEventListener('WeixinJSBridgeReady',()=>{if(autoStart)playMusic()},{once:true});
playMusic();
function chime(k){
 if(!ctx||music.paused)return;
 const at=ctx.currentTime;
 (k>2?[587.33,440,293.66,220]:[293.66,440,587.33,880]).forEach((hz,i)=>{
 let o=ctx.createOscillator(),gain=ctx.createGain(),t=at+i*.121;
 o.frequency.value=hz;gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.032,t+.051);gain.gain.exponentialRampToValueAtTime(.0001,t+1.74);
 o.connect(gain).connect(ctx.destination);o.start(t);o.stop(t+1.8)
 })
}
cn.addEventListener('webglcontextrestored',()=>location.reload());
resize();addEventListener('resize',resize);
if(window.ResizeObserver)new ResizeObserver(resize).observe(cn);
Promise.all(imgs.map(imageSource)).then(arr=>{[bg,iceimg]=arr;requestAnimationFrame(draw)});