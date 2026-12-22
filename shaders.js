const header=`#version 300 es
precision highp float;
uniform float time,ratio,px,mag,rate,spin,tilt,turn,roll,burst,facet,star,flash,inHalo,drive;
uniform vec2 res;
uniform float sea,center,portrait,foot;
uniform vec4 touchPos,flow;
uniform float dt,galaxy,wind,impact,zoom,reset,energy;
uniform vec3 tone;
const float PI=3.14159265;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float hash(vec2 p){vec3 f=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));f+=dot(f,f.yzx+33.33);return fract((f.x+f.y)*f.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float s5(float x){return x*x*x*(x*(x*6.-15.)+10.);}
`;
const quad=header+`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0,1);}`;
const vs=header+`
layout(location=0) in vec4 initial;
layout(location=1) in vec4 oldlight;
layout(location=2) in vec4 goal;
layout(location=3) in vec4 newlight;
layout(location=4) in vec4 oldSpeed;
layout(location=5) in vec4 offsetIn;
layout(location=6) in vec4 velocityIn;
out vec4 offsetOut;
out vec4 velocityOut;
out vec4 state;
out vec4 tint;
out vec4 power;
void main(){
 uint id=uint(gl_VertexID);
 float rnd=float((id*2654435761u)>>8u)/16777216.;
 float j=hash(vec2(float(gl_VertexID%997),float(gl_VertexID/997)));
 float u,v,e,pull=0.;
 if(burst==1.){
  float tRad=clamp(length(initial.xz)/.31,0.,1.);
  float stagger=(1.-tRad)*.11+.11*rnd;
  u=clamp((rate-stagger)/max(.62,1.-stagger),0.,1.);
  v=s5(u);e=sin(PI*v);
 }else if(burst<0.){
  float gRad=clamp(length(initial.xz)/1.35,0.,1.);
  float stagger=gRad*.16+.10*rnd;
  u=clamp((rate-stagger)/max(.60,1.-stagger),0.,1.);
  v=s5(u);e=sin(PI*v);
 }else{
  u=clamp((rate-.16*rnd)/.84,0.,1.);v=u*u*(3.-2.*u);e=sin(PI*v);
 }
 vec3 dest=goal.xyz;
 float family=newlight.w;
 float orbit=length(dest.xz);
 if(galaxy>.5){
  float outer=smoothstep(.48,1.38,orbit);
  float shear=.135*sin(.42*time-4.6*orbit+j*.46)+.057*sin(.6*time-9.*orbit);
  float eddy=(.025+.075*outer)*sin(.92*time+j*52.+orbit*6.);
  if(family>6.5)eddy+=time*(.048+.061*rnd)*(.88-outer);
  dest.xz=rot(spin+shear+eddy+wind*(.15+.62/(.48+orbit)))*dest.xz;
  dest.y+=sin(time*.88+orbit*12.+rnd*7.)*(.008+outer*.046);
  dest.xz*=1.+.025*sin(.45*time+orbit*21.+j)+.022*energy*sin(j*45.+time);
 }else{
  if(family!=4.)dest.xz=rot(spin+drive*.014*sin(time*1.6+dest.y*11.))*dest.xz;
  if(family==5.)dest+=.01*vec3(sin(time+rnd*87.),cos(.7*time+j*53.),sin(time+j));
  if(family==10.)dest.y=-foot-.178*dest.z;
  if(family==9.)dest.x+=.0008*sin(time*1.37+dest.y*47.)*smoothstep(-foot,-foot+.064,dest.y);
  if(family==3.)dest.x+=.0015*sin(time*1.32+dest.y*20.);
 }
 dest.yz=rot(tilt)*dest.yz;
 dest.xy=rot(roll)*dest.xy;
 if(galaxy>.5)dest.x*=1.+smoothstep(.56,1.35,orbit)*max(0.,ratio*.56-1.);
 vec3 pos=mix(initial.xyz,dest,v);
 if(burst==1.){
  pull=smoothstep(0.,.24,u)*(1.-smoothstep(.24,.56,u));
  float spread=smoothstep(.18,.66,u)*(1.-smoothstep(.60,1.,u));
  pos=mix(initial.xyz*(1.-.10*pull),dest,v);
  pos.xz=rot(e*(1.05+.55*rnd))*pos.xz;
  pos.xz*=1.+.24*spread*(.45+.55*rnd);
  pos.y+=.045*e*sin(j*19.+rnd*12.);
 }else if(burst<0.){
  pos.xz=rot(-e*(1.18+.48*rnd))*pos.xz;
  pos.xz*=1.+.18*e*(.4+.6*rnd);
  pos.y+=.042*e*cos(j*17.+length(initial.xz)*3.);
 }else{
  pos+=e*vec3(.058*sin(j*92.),.089*(rnd-.5),.06*cos(j*92.));
  pos.xz=rot(e*.12*(1.22+.6*rnd))*pos.xz;
 }
 // Start a new morph at the last drawn position, carrying through its residual momentum.
 pos+=oldSpeed.xyz*(.205*(1.-exp(-10.*rate))*(1.-v));
 vec3 shift=vec3(0.),vel=vec3(0.);
 float held=0.,torque=0.;
 if(galaxy>.5){
  shift=offsetIn.xyz*reset;vel=velocityIn.xyz*reset;held=offsetIn.w*reset;
  vec3 here=pos+shift;
  float depth=clamp(1.-here.z/5.9,.48,1.65);
  vec2 pointer=touchPos.xy*depth;
  vec2 path=(touchPos.zw-touchPos.xy)*depth;
  vec2 gap=here.xy-pointer;
  float foot=clamp(dot(gap,path)/max(1.e-7,dot(path,path)),0.,1.);
  vec2 delta=gap-path*foot;
  float dist=length(delta);
  vec2 dir=delta/(.0001+dist);
  float spreadForce=smoothstep(.24,.93,impact);
  float radius=.166+.19*spreadForce+.182*energy;
  float near=(1.-smoothstep(.015,radius,dist))*flow.z*smoothstep(.36,.94,rate);
  float capture=near*(1.-spreadForce*.93)*(1.-smoothstep(.039,.166,length(gap)));
  held=mix(held,capture,1.-exp(-dt*(capture>held?10.:4.6)));
  // Orbit a tiny distributed target. Brightness is reduced as density rises.
  float phase=6.283185*rnd+time*(1.25+.68*j);
  vec2 sphere=vec2(cos(phase),sin(phase))*(.041*sqrt(j))*depth;
  vec2 gather=(sphere-gap)*97.+flow.xy*3.95;
  vec2 kick=dir*(1.52+6.2*spreadForce+6.45*energy)+flow.xy*(2.06+spreadForce)+vec2(sin(j*67.),cos(rnd*46.))*spreadForce*3.65;
  vec2 applied=near*mix(gather,kick,spreadForce);
  applied+=held*(1.-spreadForce)*((sphere-gap)*49.+flow.xy*2.4)*flow.z;
  float drag=near*(1.-spreadForce)*11.5;
  vec3 accel=vec3(applied,near*(j-.5)*(1.1+spreadForce*6.));
  // Only the moving hand transfers net angular momentum, radial attraction stays local.
  vec2 kinetic=flow.xy*near*(2.4+spreadForce);
  // The x/z orbital basis projects clockwise onto screen x/y.
  torque=here.y*kinetic.x-here.x*kinetic.y;
  float restore=mix(7.8,2.7,energy)*(1.-.93*near);
  vel+=dt*(accel-restore*shift);
  vel*=exp(-dt*(mix(4.45,2.32,energy)+drag));
  vel*=min(1.,2.96/max(.0001,length(vel)));
  shift+=dt*vel;
  shift*=min(1.,1.6/max(.001,length(shift)));
  pos+=shift;
 }
 offsetOut=vec4(shift,held);velocityOut=vec4(vel,torque);
 state=vec4(pos,mix(initial.w,goal.w,v));tint=mix(oldlight,newlight,v);
 vec3 q=pos;
 float perspective=5.9/max(2.85,5.9-q.z);
 vec2 xy=q.xy*mag*perspective+vec2(0.,center-.5);
 gl_Position=vec4(xy*vec2(2./ratio,2.),0.,1.);
 float sz=state.w;
 float flick=.81+.19*sin(j*994.+time*(1.27+2.22*rnd));
 float glint=pow(max(0.,sin(2.5*time+j*796.)),14.);
 float diameter=max(1.06,sz*px*(.87+.13*flick)*perspective*sqrt(mag));
 gl_PointSize=diameter;
 float glintAmt=burst==0.?.91:mix(.91,.28,e);
 float gain=(sz>6.?1.32:1.)*(1.+glint*glintAmt)*flick*(.78+.43*perspective);
 gain*=min(1.,pow(max(.32,sz*px*sqrt(mag))/diameter,1.5));
 // Back branches are quieter, leaving the nearest decorations readable.
 float treeGain=mix(.25,1.06,smoothstep(-.055,.09,q.z));
 if(family==3.)treeGain=mix(.006,1.14,smoothstep(-.02,.06,q.z));
 if(family==4.)treeGain=.89;
 if(family==9.)treeGain=(.95+.83*smoothstep(-.018,.024,q.z))*(.84+.16*sin(96.*q.y-time*1.42));
 if(family==10.)treeGain=1.32+.26*sin(orbit*60.+time*.86);
 if(family==2.)treeGain*=.86+.3*sin(time*2.2+q.y*39.);
 // Snapshot the visible (including captured) radiance, not the unattenuated goal.
 tint.rgb=mix(oldlight.rgb,newlight.rgb*mix(1.,treeGain,1.-galaxy),v);
 tint.rgb=mix(tint.rgb,tint.rgb*.58+tone*.47*max(tint.r,max(tint.g,tint.b)),held)*mix(1.,.107,held);
 float sc=clamp(star,0.,1.);
 float starCurve=burst==0.?star:(sc<=0.?0.:pow(sc,burst>0.?.62:1.55));
 float transDim=burst==0.?1.-e*.26:burst>0.?(1.-.34*pull)*(1.-.24*e):1.-.34*e;
 power=vec4(tint.rgb*gain*mix(.78,.49,starCurve)*transDim,sz);
}`;
const pointfrag=header+`in vec4 power;out vec4 color;void main(){
 vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;
 float g=power.a<2.25?1.-smoothstep(.04,1.,r):exp(-r*5.3);
 if(power.a>4.9&&power.a<11.)g+=1.23*exp(-14.*min(abs(p.x),abs(p.y)))*(1.-r);
 color=vec4(g*power.rgb,1.);
}`;
const skyfrag=header+`in vec2 uv;out vec4 color;
// Portrait composition is defined in visible sky coordinates. Each folded sheet
// has a narrow lower hem and progressively cooler, soft vertical rays above it.
vec3 drape(vec2 p,float base,float depth,float drift,float strength,float seed){
 float t=time*.071;
 float h=p.y-base;
 float x=p.x+drift*h+.008*sin(p.y*14.+seed+t)+t*.037;
 float folds=noise(vec2(x*29.+seed,t*1.6))-.5;
 h+=folds*.017+.004*sin(x*94.+t*2.1);
 float a=max(0.,h/depth);
 float fine=noise(vec2(x*184.+seed,t*1.65));
 float rays=.62+.34*noise(vec2(69.*x+seed,t))+.26*fine*fine;
 float band=smoothstep(-.032,.016,h)*exp(-a*2.65)*(.82+.31*folds);
 float edge=exp(-abs(h-.009)*73.)*.5;
 float fade=.78+.49*noise(vec2(x*8.+seed,t*.89));
 vec3 tint=mix(vec3(.009,.95,.56),vec3(.025,.5,.78),smoothstep(.03,.82,a+folds*.27));
 return tint*(band+edge)*strength*rays*fade;
}
vec3 northernLights(vec2 p){
 float t=time*.088,x=p.x,y=p.y;
 float s=sin(.89*t),b=cos(t*.63);
 float left=.837+.32*x+.026*sin(8.8*x+.7*s)+.011*sin(21.*x+t*.67)+.018*b;
 float right=.798+.104*sin(9.7*x-8.46+.28*b)+.021*sin(23.*x-14.+.47*s)+.019*s;
 float L=1.-smoothstep(.19,.47,x+.018*s);
 float R=smoothstep(.595,.813,x+.022*s);
 vec3 glow=drape(p,left,.265,-.21,1.16*L,2.);
 glow+=drape(p,left+.046+.023*sin(11.*x+t),.24,-.27,.45*L,6.);
 // Edge-on fold that curtains the left corner, thinning towards the crown.
 float lx=.058+3.2*(y-.843)*(y-.843)+.23*smoothstep(.843,1.02,y)+.016*s;
 float fold=exp(-abs(x-lx)*24.)*smoothstep(.691,.875,y)*(1.-smoothstep(.856,.978,y));
 glow+=vec3(.005,.73,.57)*.44*fold;
 glow+=drape(p,right,.275,-.133,1.07*R,14.);
 glow+=drape(p,right+.062+.046*sin(10.*x+t*.6),.29,-.18,.42*R,11.);
 float cx=.681+.042*sin((y-.638)*41.+s*.51)+.018*s;
 glow+=vec3(.01,.73,.55)*.54*exp(-abs(x-cx)*29.)*smoothstep(.602,.694,y)*(1.-smoothstep(.705,.79,y));
 float tail=.537+.042*sin(x*8.4+.66*t)+.011*s;
 glow+=drape(p,tail,.094,-.22,.37*(1.-smoothstep(.08,.43,x)),8.);
 // Keep the star in a quiet pocket, even during the broadest sweep.
 float quiet=exp(-pow(abs(x-.5)*5.6,2.)-pow(abs(y-center-mag*.383)*8.,2.));
 return glow*(1.-.73*quiet*star);
}

void main(){
 vec2 p=vec2((uv.x-.5)*ratio,uv.y);
 if(portrait>.999){color=vec4(northernLights(uv),1.);return;}
 float t=time*.084;
 vec3 sum=vec3(0.);
 for(int i=0;i<20;i++){
  float k=float(i)/20.;
  float x=p.x*(1.85+k*.92)+k*1.1-.12*t;
  float arch=.648+.17*sin(x*2.4+.8*t+1.62)+.069*sin(4.04*x-t*.59)+.135*k;
  float wobble=.057*sin(x*6.42+.9*sin(x*4.9+t*.76)+t*.74)+.031*sin(x*13.1+t)+.032*noise(vec2(x*17.,k+t));
  float height=p.y-arch-wobble-.022*sin(21.*x+.94*sin(4.*x+t)+2.*t);
  float ray=.11+.84*noise(vec2(x*83.+.31*sin(p.y*9.2+t),k*1.8))+noise(vec2(18.*x,t))*1.37;
  float f=smoothstep(-.038,.0,height)*exp(-max(height,0.)*10.8)*(.16+.84*noise(vec2(x*2.6,t*.89)));
  vec3 base=mix(vec3(.008,.96,.71),vec3(.12,.29,.98),smoothstep(.01,.215,height+.10*sin(x*2.5+t)));
  base=mix(base,vec3(.43,.10,.76),smoothstep(.55,.98,k)*.74);
  sum+=base*f*ray*.085;
 }
 sum*=.135+1.36*smoothstep(.19,.645,abs(p.x));
 if(portrait>0.)sum=mix(sum,northernLights(uv),portrait);
 color=vec4(sum,1.);
}`;
const finalfrag=header+`
in vec2 uv;
out vec4 color;
uniform sampler2D cloud,land,ice,particles;
float field(vec2 at,float density,float phase){
 vec2 a=at*density;vec2 id=floor(a);float h=hash(id+.037);
 vec2 z=fract(a)-.18-.64*vec2(hash(id+5.94),hash(id+12.67));
 float v=length(z);
 float s=(.027+.035*h)*density/60.;
 float light=exp(-v*v/(s*s))+.095*exp(-v*6.);
 return light*smoothstep(.8,.986,h)*(.64+.36*sin(phase*.8+h*329.+id.x))*1.14;
}
vec3 glitter(vec2 p,vec3 hue,float amount){
 vec2 m=abs(p);
 float r=length(p);
 float axis=exp(-min(m.x,m.y)*840.)*exp(-r*39.)+exp(-abs(m.x-m.y)*684.)*exp(-r*68.);
 return hue*amount*(2.1*exp(-170.*r)+.39*exp(-r*34.)+.112*exp(-r*10.)+1.56*axis);
}
vec3 shine(vec2 p){
 vec3 s=textureLod(particles,p,0.).rgb;
 vec3 a=textureLod(particles,p,1.45).rgb;
 vec3 b=textureLod(particles,p,3.).rgb;
 vec3 c=textureLod(particles,p,4.95).rgb;
 vec3 d=textureLod(particles,p,6.35).rgb;
 return s*2.12+a*.64+b*.57+c*.76+d*.7;
}
void main(){
 vec2 p=vec2((uv.x-.5)*ratio,uv.y);
 float t=time;

 float elevation=p.y-sea;
 vec2 q=vec2(uv.x,sea+abs(elevation));
 float alt=abs(elevation);
 // Show a strip of the lake behind the near contact point on narrow screens.
 float shore=sea+portrait*.092;
 float landY=q.y-shore;
 float line=hash(vec2(floor(uv.y*res.y),2.27));
 float shift=noise(vec2(uv.x*17.,uv.y*440.-.48*t));
 float warp=(shift-.5)*.056+(line-.5)*.037;
 vec3 mountain=texture(land,vec2(q.x+min(0.,landY)*warp*4.,.892-abs(landY)*mix(2.72,2.14,portrait))).rgb;
 vec3 fog=vec3(.048,.115,.195)*exp(-alt*4.1);
 vec3 env=vec3(.004,.017,.061)+fog+vec3(.023,.058,.095)*noise(vec2(p.x*4.,p.y*4.));
 float fade=smoothstep(.063,.119,abs(landY));
 env=mix(mountain*vec3(.356,.449,.592),env,fade);
 env*=1.-.39*star*exp(-abs(p.x)*14.)*(1.-smoothstep(.04,.185,alt));
 vec3 au=texture(cloud,q).rgb;
 env+=au*smoothstep(.05,.19,landY)*.91;
 if(landY<0.){
  env*=.19+.15*shift;
  env+=vec3(.011,.067,.12)*noise(vec2(19.*uv.x,uv.y*185.))*.56;
  env+=vec3(.012,.045,.084)*(.3+.7*line);
 }
 if(elevation>0.){
  vec2 sp=vec2(p.x,uv.y);
  float stars=field(sp,49.,t)*.86+field(sp+16.5,103.,t)*.57+field(sp-32.45,187.,t)*.46;
  env+=vec3(.63,.766,1.)*stars*.64*smoothstep(.041,.143,landY);

 }else{
  float h=clamp(alt/sea,0.,1.);
  vec2 surf=vec2(.52+p.x/(.42+h*1.18),.35+h*.65);
  vec3 crystal=texture(ice,surf).rgb;
  float choppy=smoothstep(.0,.060,alt);
  float mirrorDepth=alt*mix(3.49,2.48,portrait)*mix(.64,1.,smoothstep(0.,.048,alt));
  vec2 mir=vec2(uv.x+warp*.275*choppy,sea+mirrorDepth+warp*1.37*choppy);
  vec3 reflected=textureLod(particles,mir,2.5).rgb*1.45+textureLod(particles,mir,4.1).rgb*.88;
  float rip=.19+.92*pow(shift,1.68)+.33*line;
  float fleck=smoothstep(.37,.84,shift)*smoothstep(.3,.9,line);
  env=env*.31+vec3(.006,.021,.052)+texture(cloud,mir).rgb*.29;
  env+=crystal*vec3(.56,.61,.563)*(.34+h*.67);
  env+=reflected*mix(.09,1.,star)*(2.59-h)*rip*(.51+2.64*fleck);
  env+=tone*exp(-abs(p.x+warp*.06)*64.)*.125*exp(-alt*14.);
  env+=tone*(.12+.61*fleck)*exp(-abs(p.x+warp*.21)*17.)*(1.-.62*h);
  env+=vec3(.22,.39,.57)*fleck*.39;
 }
 float space=1.-star;
 env*=mix(vec3(1.),vec3(.22,.24,.31),space);
 float ground=1.-smoothstep(.0,.055*mag,abs(elevation));
 env+=shine(uv)*(elevation>0.?1.:max(ground,smoothstep(.0,.46,space)));
 vec2 contact=vec2(p.x,elevation)/mag;
 float pool=exp(-abs(contact.y)*189.-abs(contact.x)*13.);
 env+=tone*(pool*(.39+.25*shift)+.07*exp(-length(contact)*21.))*pow(star,4.);
 vec2 d=p-vec2(0.,center+mag*.383*star);
 env+=glitter(d,tone,pow(max(star,0.),5.)*(.55+.05*sin(t*2.3)));
 if(flash>.001){
  float r=length(p-vec2(0.,.512));
  float dr=(r-(.06+.42*rate))*9.5;
  float ring=exp(-dr*dr);
  env+=tone*flash*(.065*exp(-4.8*r)+.095*ring);
 }
 if(inHalo>.001){
  float r=length(p-vec2(0.,center));
  float ringR=mix(.48,.05,smoothstep(.05,.92,rate));
  float dr=(r-ringR)*9.;
  float ring=exp(-dr*dr);
  env+=tone*inHalo*(.048*exp(-5.2*r)+.082*ring);
 }
 if(space>.005){
  vec2 spot=p-vec2(0.,center)-touchPos.xy*mag;
  float r=length(spot);
  env+=tone*(.42*exp(-r*17.)+.96*exp(-r*49.))*flow.z*space*space*(1.-.71*impact);
 }
 // sparse wind-blown pinpricks of snow
 vec2 snowpos=p+vec2(-.011*t+.008*sin(t*.75+p.y*4.),t*.025);
 env+=vec3(.7,.83,1.)*(field(snowpos,15.,t*.24)+.6*field(snowpos*1.51+12.,16.,t*.34));
 env*=1.-.33*pow(length(uv-.5)*1.31,2.);
 env+=vec3(hash(gl_FragCoord.xy)-.5)*.013;
 color=vec4(1.-exp(-max(env,vec3(0.))*1.22),1.);
}`;