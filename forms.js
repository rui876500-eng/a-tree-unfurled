const cn=document.querySelector('canvas'),gl=cn.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
if(!gl){document.querySelector('#error').hidden=false;throw Error('WebGL2')}
const touch=matchMedia('(pointer:coarse)').matches, N=touch?78000:156000,TAU=Math.PI*2;
const {sin,cos,exp,sqrt,pow,max,min,abs}=Math;
function rng(k){return ()=>{k=(Math.imul(1664525,k)+1013904223)>>>0;return k/4294967296}}
const clamp=(x,a=0,b=1)=>max(a,min(x,b)),lerp=(a,b,t)=>a+(b-a)*t;
const palettes=[
[[1,.284,.034],[1,.55,.156],[1,.88,.61],[1,.94,.83]],
[[.14,.43,1],[.24,.69,1],[.52,.86,1],[.86,.97,1]],
[[.10,.47,1],[.05,1,.70],[.12,.95,.96],[.65,.28,1]]];

// Each vertex carries a local position, luminous diameter, radiance and a material tag.
// The root plane is shared by tree geometry, projection, and reflection.
const treeFoot=.405;
function makeShape(k){
 const data=new Float32Array(N*8),rand=rng(57311+k*3023),gauss=()=>rand()+rand()+rand()-1.5;
 const pick=a=>a[Math.floor(rand()*a.length)],scheme=palettes[k%3];
 const red=[1,.014,.029], ruby=[1,.028,.094],gold=[1,.54,.123],cream=[1,.847,.51],snow=[.79,.95,1],mint=[.28,1,.8];
 const white=[cream,snow,[.65,1,.96]][k%3];
 const polar=(a,r,y)=>[cos(a)*r,y,sin(a)*r];
 const jitter=(q,j)=>q.map(x=>x+j*gauss());
 const mix=(p,q,t)=>p.map((x,i)=>lerp(x,q[i],t));
 let count=0;
 function add(q,c,size,b,tag=0){
  data.set([q[0],q[1],q[2],size,c[0]*b,c[1]*b,c[2]*b,tag],8*count++)
 }
 if(k<3){
  const tiers=10, branches=[],perTier=[];
  // Whorls of parent branches, with alternating fans of secondary needles.
  for(let j=0;j<tiers;j++){
   const f=j/(tiers-1),n=7+j;
   let row=[];
   for(let h=0;h<n;h++){
    const a=TAU*(h+.13*gauss())/n+j*2.405;
    let b={a,n,f,base:.338-.531*f+.009*gauss(),len:(.041+.25*f**1.04)*(1+.107*gauss()),drop:.073+.055*f+.025*gauss(),wave:rand()*TAU};
    row.push(b);branches.push(b)
   }
   perTier.push(row)
  }
  function bough(b,t,s=0){
   let d=abs(s),a=b.a+.074*sin(b.wave+t*3)+s*(3.6/b.n)*(.43+.57*t);
   let y=b.base-b.drop*(.24*t+.88*t**.91-.18*t**6)+.005*sin(t*7+b.wave)*t;
   y+=k===1?.041*t**4:k===2?.013*sin(a*4+t*5)*t:0;
   y-=(.009+.02*b.f)*d*t;
   return polar(a,b.len*t*(1-.19*d*d),y)
  }
  for(let i=0;i<N*(k===2?.594:.704);i++){
   let b=pick(branches),s=rand()*2-1,t=rand()**.66,needle=rand(),v=rand(),q;
   if(needle<.18)s=gauss()*.035;
   else if(needle<.84){
    let start=Math.floor(t*13)/13,side=s<0?-1:1;
    t=start+(.024+.19*abs(s))*(1.1-.65*start);
    s=side*abs(s)*min(1,(1.11-t)*4.4);
   }
   q=bough(b,t,s);
   if(k===1){
    let side=s<0?-1:1;
    q[1]+=.019*side*abs(s)+.012*(v-.48)*t;
    if(needle>.82)q[1]-=.042*v**3;
   }else{
    q[1]-=(.003+.014*b.f)*v**3*t;
   }
   q=jitter(q,needle<.18?.00062:.00215);
   let size=.67+rand()**2*1.1,lum=(.19+1.01*t**1.35)*(.28+1.05*rand());
   let c=scheme[pick([0,0,0,1,1,2])];
   if(k===2)c=scheme[sin(b.a*4+t*4)>.05?1:0];
   if(needle<.18){lum*=2.35;c=scheme[t>.5?2:1];size*=1.27}
   if(rand()<.018){size=2+rand()**3*4.3;lum=1.25;c=white}
   if(rand()<.06){q=jitter(q,.011);size*=5.5;lum*=.027}
   add(q,c,size,lum,1);
  }
  // The garland follows the conical envelope, with a scalloped catenary between lights.
  const garland=(t,side,turns)=>{
   let a=turns*t*TAU+1.34+.075*sin(25*t),r=.023+.267*t**1.07;
   return polar(a,r+.006*sin(8*a)+side*.009,.33-.624*t-.012*t*sin(4*a)-side*(.008+.024*t))
  };
  if(k===2){
   for(let i=0;i<N*.111;i++){
    let t=rand()**.76,s=rand()*2-1,a=TAU*t*2.83;
    const q=garland(t,s,2.83);q[1]+=.014*sin(3*a+s*.8)*t;
    add(jitter(q,.0016),scheme[sin(a*1.4+s*1.6)>.45?3:s>.3?2:1],.75+rand(),abs(s)>.88?.85:.24,2)
   }
  }
  for(let i=0;i<N*.058;i++){
   const bead=rand()<.48,t=bead?Math.round(rand()**.69*162)/162:rand()**.69;
   let q=garland(t,0,k===2?2.83:3.64);
   if(k===2)q[1]+=.014*sin(3*TAU*t*2.83)*t;
   add(jitter(q,bead?.00152:.00064),bead?white:scheme[1],bead?1.54+rand()**6*4.45:1.13,bead?.92:.98,2)
  }
  // Real 3D pendants distributed all around the tree.
  let toys=[];
  for(let j=0;j<5;j++){
   const n=[3,4,6,7,9][j],f=(j+1)/5;
   const row=perTier[[1,3,5,7,8][j]];
   for(let h=0;h<n;h++){
    const b=row[Math.floor((h+.23*(j%2))*row.length/n)];
    const type=j>0&&h%5===j%3?2:(h+j)%2;
    const r=(.011+.01*f)*(.91+.2*rand());
    const anchor=bough(b,.95+.047*rand());
    let origin=anchor.slice();
    origin[1]-=type===2&&k===0?.002:r*(1.28+rand()*.39);
    let a=Math.atan2(origin[2],origin[0]);
    toys.push({a,origin,r,type,anchor});
   }
  }
  while(count<N*.93){
   let o=pick(toys),{a,origin,r,type,anchor}=o;
   let u=rand(),v=rand(),s=rand()<.5?-1:1,x,y,z=0,c=type===0?white:k===0?red:k===1?scheme[2]:mint;
   let strength=.73,sz=.93+rand()*.64;
   if(rand()<.062){x=gauss()*.027;y=1+u*((anchor[1]-origin[1])/r-1);c=white;strength=.42}
   else if(type===2&&k===0){
    // Folded ribbon loops, tails and knot.
    const t=u*TAU;
    x=s*(.86+.74*cos(t))*(.82+.18*v);y=.36*x*s+sin(t)*.64*(.59+.41*v);
    z=.43*sin(t)+.24*cos(t);
    if(rand()<.39){x=s*(.09+u*.73+.14*sin(4*u)+.35*(v-.5));y=-u*(1.57+.42*abs(v-.5));z=.28*sin(u*5)}
    if(rand()<.08){x=gauss()*.44;y=gauss()*.38;z=.29}
    c=rand()<.16?ruby:red;strength=.91;
   }else if(k===1&&type!==0||k===2&&type===2){
    let arms=k===1?6:5,ray=Math.floor(rand()*arms),t=ray*TAU/arms;
    if(k===1){
     let d=v<.5?u:.55+u*.38,dd=v<.5?0:s*u*.26;
     x=d*sin(t)+dd*cos(t);y=d*cos(t)-dd*sin(t);c=white
    }else{
     x=lerp(sin(t),sin(t+2*TAU/5),u);y=lerp(cos(t),cos(t+2*TAU/5),u);c=snow
    }
   }else{
    let t=TAU*u,lat=Math.PI*(v-.5);
    if(rand()<.52)t=Math.round(t*10/TAU)*TAU/10;
    else if(rand()<.54)lat=Math.round(lat*3)/3;
    x=cos(lat)*cos(t);z=cos(lat)*sin(t);y=sin(lat);
    if(y>.91){c=k===0?gold:snow;sz=1.36}
    if(k===0&&type===1){strength=.84;if(z>.45&&y>.38&&x<-.2)c=ruby}
    if(k===2)c=type===0?[.73,.33,1]:mint;
   }
   let q=[origin[0]+r*(x*sin(a)+z*cos(a)),origin[1]+y*r,origin[2]+r*(-x*cos(a)+z*sin(a))];
   add(jitter(q,.00064),c,sz,strength,3)
  }
  // Star facets are particles, so even the tree topper can disintegrate.
  while(count<N*.954){
   let a=Math.floor(rand()*10),t=rand(),P=j=>{
    let l=TAU*j/10,d=j%2?.017:.039;
    return [sin(l)*d,cos(l)*d,0]
   };
   let q=mix(P(a),P(a+1),t),f=rand()<.68?1:rand()**.59;
   if(k===1){
    let a=Math.floor(rand()*6)*TAU/6,d=rand(),s=rand()<.58?0:(rand()>.5?1:-1)*.009*d;
    if(s)d=.48+.41*d;q=[.04*sin(a)*d+s*cos(a),.04*cos(a)*d-s*sin(a),0];f=1;
   }
   add(jitter([q[0]*f,.383+q[1]*f,(1-f)*.009],.00092),rand()<.57?white:scheme[1],.91+rand()*.68,f===1?.62:.27,4)
  }
  // Slender, individually curved fibres. Use a broad root collar and an airy core.
  const strands=Array.from({length:14},(_,i)=>({
   a:TAU*(i+.22*gauss())/14,r:.019+.0035*rand(),twist:(i%3===0?-1:1)*(1.84+rand()*1.56),
   spread:.034+.101*rand(),l:.132+.073*rand(),flare:.009+.019*rand()
  }));
  const stemStart=count,samples=Math.floor((N*.979-count)/strands.length);
  while(count<stemStart+samples*strands.length){
   const i=count-stemStart,g=strands[Math.floor(i/samples)],t=(i%samples+.2*rand())/samples,h=t*g.l;
   const r=g.r*(1.+.09*cos(t*8+g.a))+g.flare*exp(-h*107)+g.spread*pow(clamp((h-.041)/(g.l-.041)),1.55);
   const angle=g.a+g.twist*(t-.32)+.13*sin(t*6+g.a);
   const q=polar(angle,r,h-treeFoot);
   const bright=rand()<.048;
   add(jitter(q,bright?.0022:.00034),rand()<.22?white:scheme[1],
    bright?1.77:.96+.51*rand(),(.46+.24*rand())*(1-.77*t*t),9)
  }
  // Hairline ice roots with secondary shoots meandering over the surface.
  const roots=[];
  for(let i=0;i<10;i++){
   const a=(i+gauss()*.48)*TAU/10,L=.079+rand()*.068;
   roots.push({a,L,bend:gauss()*.58,phase:rand()*TAU});
  }
  while(count<N*.99){
   const {a,L,bend,phase}=pick(roots);
   let t=rand(),side=rand()<.51?0:pick([-1,1]);
   let r=.019+t*L,angle=a+bend*t+.058*sin(14*t+phase);
   let q=polar(angle,r,-treeFoot);
   if(side){
    let u=rand(),base=.33+side*.157;
    q=polar(a+bend*base+.058*sin(14*base+phase),.019+base*L,-treeFoot);
    q[0]+=cos(a+side*.67+.12*sin(8*u))*L*.48*u;
    q[2]+=sin(a+side*.67+.12*sin(8*u))*L*.48*u;
    t=.37+.63*u
   }
   add(jitter(q,.00054),rand()<.16?white:scheme[1],1.01+rand()*.45,(1.-t)*.86+.024,10)
  }
  while(count<N){
   const t=rand(),a=rand()*TAU;
   let q=polar(a,(.04+.305*t)*(.91+.44*rand()),.36-t*.684);
   if(rand()<.18)q=polar(a,.155*rand()**.6,-treeFoot+.01+rand()*.067);
   if(rand()<.46){
    q=polar(a,.0004+rand()*.003,.316+rand()*.057);
    add(q,white,1.07,.62,1);continue
   }
   add(q,scheme[pick([0,1,2])],.62+rand()**6*3.8,.15+rand()*.58,5)
  }
 }else{
  const arms=[2,5,4][k-3],knots=Array.from({length:90},()=>[rand()**.8,Math.floor(rand()*arms),gauss()*.4,gauss()*.07]);
  while(count<N){
   const u=rand(), diffuse=u<.387, halo=u<.172, thread=u>.79;
   let f=rand()**.724,arm=Math.floor(rand()*arms),drift=gauss(),lift=gauss();
   if(k===4&&rand()<.42&&!diffuse){
    const node=pick(knots);
    f=abs(node[0]+gauss()*.06);arm=node[1];drift=node[2]+.16*gauss();lift=node[3]+.35*gauss()
   }
   let r=f*(.71+.082*gauss()),a=arm*TAU/arms,y=0;
   if(diffuse){r=.048+1.5*rand()**.67;f=r/.8}
   if(halo){r=1.63*rand()**.56;f=r/.8}
   let str=thread?Math.floor(rand()*18)/18:rand();
   let phase=sin(str*42.3+arm*12.1);
   a+=k===3?5.04*Math.log(1+3.46*f):k===4?5.32*f**.85:5.89*f+.46*str;
   a+=thread?phase*.142+drift*.034:drift*(diffuse?1.13:.24);
   if(halo)a+=rand()*TAU;
   y=lift*(halo?.93:diffuse?.31:thread?.013:.057)*(1-.26*min(f,1));
   if(k===5)y+=min(f,1)*(.048*sin(2.18*a+f+str)+.108*(str-.5));
   if(k===3)y+=.027*sin(3*a+f*4)*min(1,f);
   if(rand()<.032){r*=.14;y=gauss()*.056;a=rand()*TAU}
   let c=scheme[pick([0,0,1,1,2])],b=.32+rand()*.74,size=.68+rand()**2*1.27;
   if(k===5)c=scheme[sin(2.82*r+arm+str*4)>.32?3:str>.5?1:2];
   if(k===3&&rand()<.17)c=[.39,.64,1];
   if(k===4&&rand()<.16)c=[.54,.32,1];
   if(r<.145)c=rand()<.58?white:scheme[1];
   if(diffuse){b*=.64;size*=1.08}
   else b*=.64+.25*sin(f*8+str*.6)+.34*min(1,f);
   if(thread){b*=.84;size*=.89}
   if(rand()<.037){size=2.3+rand()**2*5.52;b*=1.47;if(rand()<.32)c=white}
   if(rand()<.122){size=5+rand()**1.5*21;b*=.026}
   if(halo){
    b*=1.29;
    if(rand()<.063){size=4+rand()**2*8;b=.59}
   }
   if(thread&&rand()<.43){
    a+=.05*phase;size*=1.23;
    c=k===3?[1,.77,.37]:k===4?[.34,.79,1]:[.16,.97,.93]
   }
   add(polar(a,r,y),c,size,b,halo?8:diffuse?7:6)
  }
 }
 return data
}