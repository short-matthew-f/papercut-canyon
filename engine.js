// Papercut Canyon renderer. Two kinds of paper:
//  sheets  = the level itself: real flat panels with real thickness (ground, cliffs, buildings, guns, confetti)
//  stacks  = props and goblins: photographed from the angle you see them, cut into flat one-color sheets, stood up facing that angle, and recut when the angle changes
{
const FR=`#version 300 es
precision highp float;precision highp int;`;
const PACK=`
uvec4 packA(uint id,uint col,float tone,uint fl,uint kz,vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);uvec2 q=uvec2(clamp(e*.5+.5,0.,1.)*255.+.5);
 return uvec4(id,(col&511u)|(uint(clamp(floor(tone/.0375+7.5),0.,15.))<<9)|(fl<<13),kz,q.x|(q.y<<8));}`;
// ---- sheets
const VG=`#version 300 es
layout(location=0) in vec3 pos;layout(location=1) in vec2 uv;layout(location=2) in vec4 nor;layout(location=3) in uvec2 idc;
layout(location=4) in vec4 m0;layout(location=5) in vec4 m1;layout(location=6) in vec4 m2;layout(location=7) in uvec2 over;
uniform mat3 view;uniform vec3 eye;uniform vec4 pr;flat out vec3 vN;out vec2 vU;flat out uvec4 vI;flat out float vT;
void main(){vec4 p=vec4(pos,1.);vec3 w=vec3(dot(m0,p),dot(m1,p),dot(m2,p)),n=normalize(vec3(dot(m0.xyz,nor.xyz),dot(m1.xyz,nor.xyz),dot(m2.xyz,nor.xyz)));vec3 q=(w-eye)*view;vN=n*view;vU=uv;
 vI=uvec4((idc.x+over.x*131u)&65535u,(over.y&1023u)>0u?(over.y&1023u)-1u:idc.y,over.y>>12,0u);vT=nor.w;gl_Position=vec4(q.x*pr.x,q.y*pr.y,q.z*pr.z+pr.w,q.z);}`;
const FG=FR+`flat in vec3 vN;in vec2 vU;flat in uvec4 vI;flat in float vT;layout(location=0) out uvec4 A;layout(location=1) out uvec2 B;`+PACK+`
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;A=packA(max(vI.x,1u),vI.y,vT*.12,vI.z,0u,n);B=uvec2(ivec2(floor(vU*512.))&65535);}`;
const VSM=`#version 300 es
layout(location=0) in vec3 pos;uniform mat4 sm;uniform vec4 inst;uniform vec2 turn;void main(){vec3 p=vec3(pos.x*turn.x-pos.y*turn.y,pos.x*turn.y+pos.y*turn.x,pos.z)*inst.w+inst.xyz;gl_Position=sm*vec4(p,1.);}`;
const FSM=FR+`void main(){}`;
// ---- cutting a stack
const VQ=`#version 300 es
layout(location=0) in vec2 pos;out vec2 q;void main(){q=pos*.5+.5;gl_Position=vec4(pos,0.,1.);}`;
const TV=`#version 300 es
layout(location=0) in vec3 pos;layout(location=1) in vec2 uv;layout(location=2) in vec2 pc;uniform mat3 rot;uniform vec3 mid;uniform float hs,ps,key[96];out vec2 vU;flat out float vP,vC;out float vZ;
void main(){vec3 q=rot*(pos*ps-mid);vU=uv;vP=pc.x;vC=pc.y;vZ=q.z;float k=key[int(vP+.5)];gl_Position=vec4(q.xy/hs,-(k+.30*(q.z-k))*.03,1.);}`;
const TF=FR+`in vec2 vU;flat in float vP,vC;in float vZ;uniform sampler2D lab;uniform float base[96],skin,cadd;out vec4 A;
void main(){float c=vC,pt=0.;if(skin>.5){if(vC<.5){c=floor(texture(lab,vU).r*255./16.);pt=abs(c-base[int(vP+.5)])>.5?1.:0.;c+=cadd;}else c-=1.;}A=vec4(vP+1.,c+1.,vZ,pt);}`;
const TM=FR+`uniform sampler2D A;uniform float rad;in vec2 q;out vec4 o;
void main(){vec4 s[17];s[0]=texture(A,q);for(int i=0;i<16;i++){float a=float(i)*.7854+(i<8?0.:.39);s[i+1]=texture(A,q+vec2(cos(a),sin(a))*rad*(i<8?.5:1.));}
 o=s[0];bool same=true;for(int i=1;i<17;i++)if(abs(s[i].x-o.x)>.5||abs(s[i].y-o.y)>.5)same=false;if(same)return;float best=-1.;for(int i=0;i<17;i++){float n=i==0?.5:0.;for(int j=0;j<17;j++)if(abs(s[i].x-s[j].x)<.5&&abs(s[i].y-s[j].y)<.5)n+=1.;if(n>best){best=n;o=s[i];}}}`;
const TB=FR+`uniform sampler2D A;uniform vec2 dir;in vec2 q;out vec4 o;
void main(){vec4 a=texture(A,q);float z=a.z,w=1.;for(int i=-9;i<=9;i++){if(i==0)continue;vec4 s=texture(A,q+dir*float(i)/9.);if(abs(s.x-a.x)<.5){float k=exp(-float(i*i)/34.);z+=s.z*k;w+=k;}}o=vec4(a.xy,z/w,a.w);}`;
const TL=FR+`uniform sampler2D A;uniform float zt[96],zd[96],num[96],top[96];in vec2 q;out vec4 o;
void main(){vec4 a=texture(A,q);if(a.x<.5){o=vec4(0);return;}int p=int(a.x-.5);float n=num[p],l=clamp(floor(n*(1.-sqrt(clamp((zt[p]-a.z)/zd[p],0.,1.)))+.35),0.,n-1.),t=a.w>.5?1.:0.;o=vec4(a.x,a.y,max(1.,top[p]-(n-1.)+l+t),l+t*8.+16.*n)/255.;}`;
// ---- standing a stack up
const VS=`#version 300 es
layout(location=0) in vec4 i0;layout(location=1) in vec4 i1;layout(location=2) in vec4 i2;layout(location=3) in vec4 i3;layout(location=4) in vec4 i4;layout(location=5) in vec4 i5; // one row per sheet of a stack
uniform mat3 view;uniform vec3 eye,sun;uniform vec4 pr;uniform mat4 sm;uniform highp sampler2D shadow;out vec2 vQ;flat out float vL;out vec3 vV;flat out vec3 nv;flat out vec4 j3,j4;flat out vec3 j5;
void main(){vec2 c=mix(i1.xy,i1.zw,vec2(gl_VertexID&1,gl_VertexID>>1));vQ=c;c=c*2.-1.;float s=sin(i2.x),k=cos(i2.x),e=sin(i2.y),a=cos(i2.y);vec3 X=vec3(k,s,0.),Y=vec3(-s*e,k*e,a),Z=vec3(s*a,-k*a,e),w=i0.xyz+X*c.x*i0.w+Y*c.y*i0.w+Z*(i3.x-i2.w)*i2.z,q=(w-eye)*view;vV=q;nv=Z*view;j3=i3;j4=i4;j5=vec3(i5.xy,i0.w);
 float l=0.;for(int i=0;i<4;i++){vec4 t=sm*vec4(i0.xyz+sun*i4.z+vec3(float(i&1)-.5,float(i>>1)-.5,0.)*1.2,1.);l+=textureLod(shadow,t.xy*.5+.5,0.).r<t.z*.5+.5-.002?0.:1.;}vL=l;gl_Position=vec4(q.x*pr.x,q.y*pr.y,q.z*pr.z+pr.w,q.z);}`;
const FS=FR+`precision highp sampler2DArray;in vec2 vQ;flat in float vL;in vec3 vV;flat in vec3 nv;flat in vec4 j3,j4;flat in vec3 j5;uniform sampler2DArray plan;uniform mat3 view;uniform vec3 eye;uniform vec4 pr;layout(location=0) out uvec4 A;layout(location=1) out uvec2 B;`+PACK+`
vec4 own(){ivec3 n=textureSize(plan,0);vec2 u=vQ*vec2(n.xy)-.5,f=fract(u);ivec2 i=ivec2(floor(u)),m=n.xy-1;int s=int(j3.z+.5);
 vec4 a=texelFetch(plan,ivec3(clamp(i,ivec2(0),m),s),0),b=texelFetch(plan,ivec3(clamp(i+ivec2(1,0),ivec2(0),m),s),0),c=texelFetch(plan,ivec3(clamp(i+ivec2(0,1),ivec2(0),m),s),0),d=texelFetch(plan,ivec3(clamp(i+ivec2(1,1),ivec2(0),m),s),0);
 if(a!=b||a!=c||a!=d){float A=(1.-f.x)*(1.-f.y),B=f.x*(1.-f.y),C=(1.-f.x)*f.y,D=f.x*f.y,wa=A+(b==a?B:0.)+(c==a?C:0.)+(d==a?D:0.),wb=B+(a==b?A:0.)+(c==b?C:0.)+(d==b?D:0.),wc=C+(a==c?A:0.)+(b==c?B:0.)+(d==c?D:0.),wd=D+(a==d?A:0.)+(b==d?B:0.)+(c==d?C:0.);if(wb>wa){a=b;wa=wb;}if(wc>wa){a=c;wa=wc;}if(wd>wa)a=d;}
 return floor(a*255.+.5);}
void main(){float vK=j3.x,stride=j3.y,oid=j3.w,gnd=j4.x,flash=j4.y,hs=j5.z;vec3 cx=vec3(j5.xy,j4.w);vec4 t=own();if(t.x<.5||t.z<vK-.5)discard;float d=vV.z,rz=dot(vec3(vV.xy/d,1.),vec3(view[0].z,view[1].z,view[2].z));
 if(rz<-.001){float g=(gnd+.04-eye.z)/rz;if(g>.3&&d>g-.02)d=g-.02;}
 gl_FragDepth=(pr.z+pr.w/d)*.5+.5;float l=mod(t.w,8.),n=floor(t.w/16.),pt=mod(floor(t.w/8.),2.),side=step(stride-.01,t.z-vK);
 uint c=uint(t.y-.5);if(float(c)>=cx.x&&float(c)<cx.x+cx.y)c+=uint(cx.z);uint fl=1u;if(vL<1.5)fl|=2u;if(flash>.5){c=2u;fl|=4u;}
 A=packA(1u+(uint(oid)*577u+uint(t.x)*17u+uint(l+pt*8.))%65500u,c,side>.5?.31:(l-(n-1.)*.5)*.075,fl,(uint(oid)%255u)<<8|uint(min(t.z,250.)),nv);vec2 u=vQ*hs*2.+vec2(oid*3.1+t.x*1.7,l*.9);B=uvec2(ivec2(floor(u*512.))&65535);}`;
const VK=`#version 300 es
uniform mat3 view;uniform vec3 eye,org,ax,sd;uniform vec4 pr,box;out vec2 vQ;void main(){vec2 c=mix(box.xy,box.zw,vec2(gl_VertexID&1,gl_VertexID>>1));vQ=c;vec3 w=org+ax*(c.x*2.-1.)+sd*((c.y-box.y)/(box.w-box.y)),q=(w-eye)*view;gl_Position=vec4(q.x*pr.x,q.y*pr.y,q.z*pr.z+pr.w,q.z);}`;
const FK=FR+`precision highp sampler2DArray;in vec2 vQ;uniform sampler2DArray plan;uniform float slot;out vec4 o;void main(){if(texture(plan,vec3(vQ,slot)).x<.002)discard;o=vec4(1.);}`;
// ---- shading: flat tones, cut edges, sheet shadows, fibre
const FC=FR+`precision highp usampler2D;uniform usampler2D A,B;uniform sampler2D D,K,shadow,pal,fib;uniform vec2 px;uniform vec4 pr;uniform mat3 view;uniform vec3 eye,sun,sunv;uniform mat4 sm;uniform float time,fine;in vec2 q;out vec4 o;
struct S{uint id;int col;int tone;int fl;int k;int ob;float d;vec3 n;};
float lin(float z){return pr.w/((z*2.-1.)-pr.z);}
ivec2 lim(vec2 p){return ivec2(clamp(p,vec2(0),px-1.));}
S at(vec2 p){ivec2 i=lim(p);uvec4 a=texelFetch(A,i,0);S s;s.id=a.x;s.col=int(a.y&511u);s.tone=int((a.y>>9)&15u);s.fl=int(a.y>>13);s.k=int(a.z&255u);s.ob=int(a.z>>8);s.d=a.x==0u?1e4:lin(texelFetch(D,i,0).r);vec2 e=vec2(a.w&255u,a.w>>8)/255.*2.-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);s.n=normalize(n);return s;}
vec3 V(vec2 p,float d){return vec3((p/px*2.-1.)/pr.xy,1.)*d;}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
const vec2 L=vec2(-.62,.78);
float rise(S s,vec2 ps,S a,vec3 Pa){if(s.id==0u)return -9.;if((s.fl&a.fl&1)==1&&s.ob==a.ob)return float(s.k-a.k)*.13;if((a.fl&1)==1)return a.d-s.d;return dot(V(ps,s.d)-Pa,a.n);}
vec3 ink(int c){return texelFetch(pal,ivec2(c,0),0).rgb;}
float wav(float a,float s){return sin(a*3.+s)*.5+sin(a*7.+s*2.3)*.3+sin(a*13.+s*4.1)*.2;}
float fibre(vec2 u,float U){return textureLod(fib,u/4.5,max(0.,log2(512./4.5/U)+.25)).r;}
// the sky is a stack of paper strips with a paper sun
vec3 sky(vec2 p){vec3 r=normalize(view*V(p,1.));float a=atan(r.x,r.y),e=r.z/length(r.xy),g=fibre(vec2(a*14.,e*14.),px.y*.05);int k=0;float lo=9.;float E[6]=float[6](.02,.13,.27,.44,.66,.95);for(int i=0;i<6;i++){float b=E[i]+wav(a,float(i)*1.7)*(.012+.012*float(i));if(e>b)k=i+1;else{lo=min(lo,b-e);}}
 vec3 C[7]=vec3[7](vec3(.99,.90,.74),vec3(.99,.85,.66),vec3(.97,.80,.64),vec3(.80,.84,.80),vec3(.62,.82,.84),vec3(.48,.74,.82),vec3(.40,.66,.78));vec3 c=C[k];float s=k<6?smoothstep(.030,.0,lo)*.20:0.;
 vec3 sd=normalize(vec3(sun.xy*vec2(-1.,-1.),.36));float m=acos(clamp(dot(r,sd),-1.,1.));float w=.004*sin(atan(r.z-sd.z,r.x-sd.x)*24.);
 if(m<.235+w*2.){c=mix(c,vec3(1.,.93,.70),.75);s*=.4;}if(m<.180+w){c=vec3(.99,.84,.47);s=0.;}if(m<.130){c=vec3(.97,.70,.31);s=0.;}float ed=min(min(abs(m-.235-w*2.),abs(m-.180-w)),abs(m-.130));if(m<.27)s=max(s,smoothstep(.012,.0,ed)*.16);
 return c*(1.-s)*(1.+(g-.5)*.10);}
void main(){vec2 p=gl_FragCoord.xy;S a=at(p);if(a.id==0u){o=vec4(sky(p),0.);return;}
 float U=px.y*.5*pr.y/a.d,Ue=max(U,30.*smoothstep(260.,90.,a.d));vec3 P=V(p,a.d);float side=0.;S me=a;vec2 mp=p;
 for(int i=1;i<=3;i++){vec2 d=vec2(-.010,.016)*float(i)*Ue;S s=at(p+d);if(s.id!=a.id&&s.id>0u&&s.d<a.d+.6&&rise(s,p+d,a,P)>.04){side=1.;me=s;mp=p+d;break;}}
 vec3 col=ink(me.col);bool st=(me.fl&1)==1,glow=(me.fl&4)==4;vec2 uv=vec2(texelFetch(B,lim(mp),0).xy)/512.;
 float rnd=hash(p+fract(time)*0.),fogd=a.d;vec3 W=eye+view*P;
 float g=fibre(uv,U),gv=(g-fibre(uv+L*.9/max(U,24.),U));
 if(glow){col=min(col*1.08+.04,1.);col*=1.+(g-.5)*.08;}
 else{float shade=0.,lit=1.;
  if(st){if((me.fl&2)==2)lit=0.;}
  else{float nl=dot(me.n,sunv);if(nl<.02)lit=0.;else{vec3 wn=view*me.n;vec4 s=sm*vec4(W+wn*(.10+.10*(1.-nl))+sun*.05,1.);float c=0.;float an=rnd*6.2832;for(int i=0;i<4;i++){float t=an+float(i)*1.5708;vec2 u=s.xy*.5+.5+vec2(cos(t),sin(t))*(.45+.5*float(i&1))/4096.;c+=texture(shadow,u).r<s.z*.5+.5-.0006?0.:.25;}lit=c;
    if(U*1.2>2.){float h=0.,rs=.16;for(int i=0;i<6;i++){float t=(float(i)+rnd)/6.;vec3 r=P+me.n*.012+sunv*t*t*1.3;vec2 pp=(r.xy/r.z*pr.xy*.5+.5)*px;S s=at(pp);float dz=r.z-s.d;if(s.id!=me.id&&dz>.012+.002*r.z&&dz<rs+1.0*t)h=max(h,1.-t*t*.6);}lit=min(lit,1.-h*smoothstep(1.,4.,U));}}
   lit*=1.-texelFetch(K,lim(p),0).r;}
  if(st&&side<.5){float sh=0.,W0=0.;vec2 N=vec2(L.y,-L.x);int n=U*.46<3.?0:9;for(int i=0;i<n;i++){float t=(float(i)+rnd)/9.,w=1.-t*.75;vec2 d=(L*t*.46+N*(hash(p.yx+float(i))-.5)*.10*t)*U;S s=at(p+d);W0+=w;if(s.id!=a.id&&s.id>0u){float dh=min(rise(s,p+d,a,P),1.5);if(dh>.03&&a.d-s.d<9.)sh+=w*smoothstep(-.10,.06,dh*1.5-t*.46);}}if(n>0)lit=min(lit,1.-smoothstep(0.,.42,sh/W0)*.92);}
  float ao=0.;float ar=st?.12:.62;if(ar*U>1.5){for(int i=0;i<6;i++){float t=(float(i)+rnd)*1.0472;vec2 d=vec2(cos(t),sin(t))*ar*U*(st?1.:.35+.65*hash(p+float(i)));S s=at(p+d);if(s.id!=a.id&&s.id>0u){float h=rise(s,p+d,a,P);if(h>.03&&(st?h<9.:h<2.4&&abs(s.d-a.d)<2.2))ao+=.1667;}}}
  if(!st&&side<.5){float up=(view*me.n).z,sx=(view*me.n).x;col*=up>.5?1.0:.965+.035*sx;if(up<-.4)lit=0.;}
  vec2 el=L*max(.016*U,1.);S e=at(p+el);float rim=e.id!=a.id&&(e.id==0u||rise(e,p+el,a,P)<-.03)?1.:0.;
  if(side>.5)col*=.66;else if(me.tone==15)col*=.70;else col*=1.+float(me.tone-7)*.0375;
  col*=1.+(g-.5)*.13*fine+gv*.24*fine;
  vec3 dark=st?vec3(.63,.58,.64):vec3(.63,.59,.67);col*=mix(dark,vec3(1),lit);col*=1.-(st?.28:.30)*ao;if(side<.5)col=mix(col,min(vec3(1),col*1.14+.05),rim*(.25+.75*lit)*.8*smoothstep(8.,24.,U));}
 float f=1.-exp(-max(0.,fogd-55.)/330.);vec3 r=normalize(view*P);vec3 fc=mix(vec3(.98,.86,.70),vec3(.80,.86,.84),clamp(r.z*3.+.25,0.,1.));col=mix(col,fc,min(f,.86)*(glow?.3:1.));
 o=vec4(clamp(col,0.,1.),1.);}`;
const FD=FR+`uniform sampler2D A;uniform vec2 px;uniform vec4 fx;in vec2 q;out vec4 o;
float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){vec2 d=1./px;vec3 c=texture(A,q).rgb,n=texture(A,q+vec2(0,d.y)).rgb,s=texture(A,q-vec2(0,d.y)).rgb,e=texture(A,q+vec2(d.x,0)).rgb,w=texture(A,q-vec2(d.x,0)).rgb;float a=lu(c),b=lu(n),f=lu(s),g=lu(e),h=lu(w),mx=max(a,max(max(b,f),max(g,h))),mn=min(a,min(min(b,f),min(g,h)));
 if(mx-mn>max(.035,mx*.09)){vec2 r=vec2(-(b-f),g-h);r=vec2(b-f,-(g-h));float l=max(abs(r.x),abs(r.y));if(l>.001){r=clamp(r/l,-1.,1.)*d;c=.5*c+.25*(texture(A,q+r*.7).rgb+texture(A,q-r*.7).rgb);}else c=(c*2.+n+s+e+w)/6.;}
 vec2 v=q-.5;float vg=dot(v,v);c*=1.-.26*vg;c=mix(c,vec3(.80,.16,.12),clamp(fx.x*smoothstep(.10,.55,vg)*1.3,0.,.8));c=mix(c,vec3(.27,.23,.25),fx.y*smoothstep(.06,.5,vg));c=mix(c,vec3(1.,.97,.88),fx.z);o=vec4(c,1.);}`;

const R16=(a,n)=>{while(a.length<n)a.push(0);return a};
const img=async u=>{const r=await fetch(u);if(!r.ok)throw Error('picture '+r.status);const o=URL.createObjectURL(await r.blob());return new Promise((y,n)=>{const i=new Image;i.onload=()=>y(i);i.onerror=()=>n(Error('picture '+u));i.src=o})};
class Paper{
 constructor(cv,small){this.cv=cv;this.small=small;const g=this.g=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:!!self.KEEP,powerPreference:'high-performance'});if(!g)throw Error('This browser cannot draw WebGL2.');
  if(!g.getExtension('EXT_color_buffer_float')&&!g.getExtension('EXT_color_buffer_half_float'))throw Error('This graphics chip has no float pictures.');
  const P=(v,f)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h)+s.slice(0,90));g.attachShader(p,h)}g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));const u={};return{p,u:n=>n in u?u[n]:u[n]=g.getUniformLocation(p,n)}};
  this.pg=P(VG,FG);this.psm=P(VSM,FSM);this.tv=P(TV,TF);this.tm=P(VQ,TM);this.tb=P(VQ,TB);this.tl=P(VQ,TL);this.ps=P(VS,FS);this.pk=P(VK,FK);this.pc=P(VQ,FC);this.pd=P(VQ,FD);
  this.ev=g.createVertexArray();this.qv=g.createVertexArray();g.bindVertexArray(this.qv);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
  this.pools=(small?[[256,96],[512,40],[768,6]]:[[256,320],[512,110],[1024,12]]).map(([n,d])=>({n,tex:this.array(n,d),slots:Array.from({length:d},(_,i)=>({i,key:null,used:-1})),map:new Map,bench:this.bench(n)}));
  this.frame=0;this.near=.25;this.far=900;this.fov=62;this.stats={built:0,stacks:0};this.fib=this.fibreTex();this.models={};this.objs=[];this.oid=1;this.sun=[-.44,-.42,.794];this.noShadow=g.createTexture()}
 tex(n,h,f,near=1){const g=this.g,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,f,n,h);this.par(g.TEXTURE_2D,near);return t}
 par(k,near){const g=this.g;for(const x of[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(k,x,near?g.NEAREST:g.LINEAR);for(const x of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(k,x,g.CLAMP_TO_EDGE)}
 array(n,d){const g=this.g,t=g.createTexture();g.bindTexture(g.TEXTURE_2D_ARRAY,t);g.texStorage3D(g.TEXTURE_2D_ARRAY,1,g.RGBA8,n,n,d);this.par(g.TEXTURE_2D_ARRAY,1);return t}
 bench(n){const g=this.g,T=[0,1].map(()=>this.tex(n,n,g.RGBA16F)),rb=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,rb);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,n,n);const fb=T.map((t,i)=>{const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);if(!i)g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,rb);return f});return{n,T,fb,out:g.createFramebuffer()}}
 // tiling paper fibre, made once
 fibreTex(){const g=this.g,N=512,a=new Float32Array(N*N);let s=9;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;const add=(c,k)=>{const G=Float32Array.from({length:c*c},rnd);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*c,v=y/N*c,i=u|0,j=v|0;let f=u-i,h=v-j;f=f*f*(3-2*f);h=h*h*(3-2*h);const A=G[j*c+i],B=G[j*c+(i+1)%c],C=G[(j+1)%c*c+i],D=G[(j+1)%c*c+(i+1)%c];a[y*N+x]+=k*((A*(1-f)+B*f)*(1-h)+(C*(1-f)+D*f)*h)}};add(8,.16);add(90,.40);add(204,.28);add(256,.16);
  for(let i=0;i<900;i++){let x=rnd()*N,y=rnd()*N,t=rnd()*6.28,k=(rnd()-.45)*.30;for(let j=0;j<10+rnd()*18;j++){a[((y|0)+N)%N*N+((x|0)+N)%N]+=k;x+=Math.cos(t);y+=Math.sin(t);t+=(rnd()-.5)*.35;x=(x+N)%N;y=(y+N)%N}}
  const b=new Uint8Array(N*N*4);for(let i=0;i<N*N;i++)b[i*4]=b[i*4+1]=Math.max(0,Math.min(255,a[i]*255));const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,N,N,0,g.RGBA,g.UNSIGNED_BYTE,b);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);return t}
 async load(base,say){const[J,buf]=await Promise.all([fetch(base+'assets.json'+(self.VER||'')).then(r=>r.json()),fetch(base+'assets.bin'+(self.VER||'')).then(r=>{if(!r.ok)throw Error('assets '+r.status);return r.arrayBuffer()})]);this.J=J;const g=this.g,V=(T,[o,n])=>new T(buf,o,n);
  this.pal=new Uint8Array(512*4);J.pal.forEach((c,i)=>this.pal.set([c[0],c[1],c[2],255],i*4));this.ptex=g.createTexture();
  const buff=d=>{const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,d,g.STATIC_DRAW);return b};
  for(const n in J.props){const p=J.props[n],P=V(Int16Array,p.pos),pt=V(Uint8Array,p.part),cl=V(Uint8Array,p.col),N=p.n*3,F=new Float32Array(N*3),Q=new Uint8Array(N*2);for(let i=0;i<F.length;i++)F[i]=P[i]/1000;for(let i=0;i<N;i++){Q[i*2]=pt[i/3|0];Q[i*2+1]=cl[i/3|0]}
   const m=this.models[n]={name:n,skin:0,P:F,Q,qs:2,ranges:[[0,N]],np:p.np,mid:[0,0,p.h/2],r:p.r,h:p.h,hx:p.hx,hy:p.hy,ps:1,va:g.createVertexArray(),n:N,trim:.05};g.bindVertexArray(m.va);buff(F);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,0,0);buff(Q);g.enableVertexAttribArray(2);g.vertexAttribPointer(2,2,g.UNSIGNED_BYTE,false,0,0);g.vertexAttrib2f(1,0,0)}
  for(const n in J.chars){const c=J.chars[n],tri=V(Uint16Array,c.tri),uv=V(Uint16Array,c.uv),pt=V(Uint8Array,c.part),cl=V(Uint8Array,c.col),fr=V(Int16Array,c.frames),N=c.n*3,S=new Int16Array(N*3*c.nf),Q=new Uint8Array(N*2);
   for(let f=0;f<c.nf;f++)for(let i=0;i<N;i++){const s=(f*c.nv+tri[i])*3,d=(f*N+i)*3;S[d]=fr[s];S[d+1]=fr[s+1];S[d+2]=fr[s+2]}for(let i=0;i<N;i++){Q[i*2]=pt[i/3|0];Q[i*2+1]=cl[i/3|0]}
   const lab=g.createTexture(),im=await img(base+n+'_lab.png');g.bindTexture(g.TEXTURE_2D,lab);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,im);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);this.par(g.TEXTURE_2D,1);
   const m=this.models[n]={name:n,skin:1,S,Q,qs:2,np:c.np,mid:[0,0,3.4],r:c.r,h:c.h,top:c.top,ps:1/2000,n:N,va:g.createVertexArray(),lab,base:Float32Array.from(R16(c.base.slice(),96)),pb:c.pal,npal:c.npal,anims:c.anims,rng:c.rng,trim:.05,pbuf:null};
   g.bindVertexArray(m.va);m.pbuf=buff(S);g.enableVertexAttribArray(0);buff(uv);g.enableVertexAttribArray(1);g.vertexAttribPointer(1,2,g.UNSIGNED_SHORT,true,0,0);buff(Q);g.enableVertexAttribArray(2);g.vertexAttribPointer(2,2,g.UNSIGNED_BYTE,false,0,0);say&&say(n)}}
 setPalette(cols,vars){cols.forEach((c,i)=>{for(let k=0;k<3;k++)this.pal[i*4+k]=parseInt(c.slice(1+k*2,3+k*2),16)});for(const v of vars||[])v.c.forEach((c,i)=>{for(let k=0;k<3;k++)this.pal[(v.at+i)*4+k]=c[k]});const g=this.g;g.bindTexture(g.TEXTURE_2D,this.ptex);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,512,1,0,g.RGBA,g.UNSIGNED_BYTE,this.pal);this.par(g.TEXTURE_2D,1)}
 // mesh = {pos,uv,nor(4: xyz,tone/.12),idc} typed arrays
 mesh(m){const g=this.g,va=g.createVertexArray();g.bindVertexArray(va);const b=(l,d,s,t,nm,int)=>{g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,d,g.STATIC_DRAW);g.enableVertexAttribArray(l);int?g.vertexAttribIPointer(l,s,t,0,0):g.vertexAttribPointer(l,s,t,nm,0,0)};b(0,m.pos,3,g.FLOAT);b(1,m.uv,2,g.FLOAT);b(2,m.nor,4,g.BYTE,true);b(3,m.idc,2,g.UNSIGNED_SHORT,false,1);return va}
 setLevel(m,chunks){this.lv=this.mesh(m);this.lvn=m.pos.length/3;this.chunks=chunks;this.smDirty=1}
 setShapes(m,ranges){this.sv=this.mesh(m);this.shapes=ranges;const g=this.g;g.bindVertexArray(this.sv);this.ib=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.ib);this.iN=1400;g.bufferData(g.ARRAY_BUFFER,this.iN*52,g.DYNAMIC_DRAW);for(let i=0;i<4;i++){g.enableVertexAttribArray(4+i);g.vertexAttribDivisor(4+i,1)}this.iF=new ArrayBuffer(this.iN*52);this.if32=new Float32Array(this.iF);this.iu16=new Uint16Array(this.iF)}
 // ---- the sun's view of everything that stands still
 shadowMap(things,b){const g=this.g,N=this.small?2048:4096;if(!this.st){this.st=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.st);g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,N,N);this.par(g.TEXTURE_2D,1);this.sf=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.sf);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,this.st,0);g.drawBuffers([g.NONE])}
  const s=this.sun,l=Math.hypot(s[0],s[1]),X=[-s[1]/l,s[0]/l,0],Y=[-s[0]*s[2]/l,-s[1]*s[2]/l,l],lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<8;i++){const p=[i&1?b[3]:b[0],i&2?b[4]:b[1],i&4?b[5]:b[2]];[X,Y,s].forEach((a,k)=>{const v=a[0]*p[0]+a[1]*p[1]+a[2]*p[2];lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v)})}
  const row=(a,k,f)=>{const c=2/(hi[k]-lo[k])*f;return[a[0]*c,a[1]*c,a[2]*c,-(hi[k]+lo[k])/(hi[k]-lo[k])*f]},A=row(X,0,1),B=row(Y,1,1),C=row(s,2,-1);this.sm=[A[0],B[0],C[0],0,A[1],B[1],C[1],0,A[2],B[2],C[2],0,A[3],B[3],C[3],1];
  g.bindFramebuffer(g.FRAMEBUFFER,this.sf);g.viewport(0,0,N,N);g.disable(g.STENCIL_TEST);g.enable(g.DEPTH_TEST);g.depthMask(true);g.clear(g.DEPTH_BUFFER_BIT);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.2,2);const p=this.psm;g.useProgram(p.p);g.uniformMatrix4fv(p.u('sm'),false,this.sm);g.uniform4f(p.u('inst'),0,0,0,1);g.uniform2f(p.u('turn'),1,0);g.bindVertexArray(this.lv);g.drawArrays(g.TRIANGLES,0,this.lvn);
  for(const t of things){const m=this.models[t.m];if(!m||m.skin||t.gone||t.air)continue;const a=t.face*Math.PI/180;g.uniform4f(p.u('inst'),t.x,t.y,t.z,t.s||1);g.uniform2f(p.u('turn'),Math.cos(a),Math.sin(a));g.bindVertexArray(m.va);g.drawArrays(g.TRIANGLES,0,m.n)}g.disable(g.POLYGON_OFFSET_FILL);this.smDirty=0}
 // ---- cut a fresh stack
 plan(pi,key){const p=this.pools[pi],i=p.map.get(key);if(i===undefined)return null;const s=p.slots[i];s.used=this.frame;return s}
 slot(pi){let b=null;for(const s of this.pools[pi].slots){if(s.key===null){b=s;break}if(s.used<this.frame-1&&(!b||s.used<b.used))b=s}return b}
 build(m,pi,key,yaw,el,fr,grp){const pool=this.pools[pi],o=this.slot(pi);if(!o)return null;if(o.key!==null)pool.map.delete(o.key);const g=this.g,rad=Math.PI/180,c=Math.cos(yaw*rad),s=Math.sin(yaw*rad),ce=Math.cos(el*rad),se=Math.sin(el*rad),R=[c,-s*se,s*ce,s,c*se,-c*ce,0,ce,se],np=m.np,M=m.mid,ps=m.ps,Q=m.Q,ranges=m.skin?[0,...grp].filter(k=>m.rng[k]).map(k=>[m.rng[k][0]*3,m.rng[k][1]*3]):m.ranges,P=m.skin?m.S:m.P,off=m.skin?fr*m.n*3:0;
  const B=this.B||(this.B=new Float64Array(96*8));for(let i=0;i<np;i++){const k=i*8;B[k]=B[k+2]=B[k+4]=1e9;B[k+1]=B[k+3]=B[k+5]=-1e9;B[k+6]=B[k+7]=0}
  for(const[a,n]of ranges)for(let i=a;i<a+n;i++){const j=off+i*3,x=P[j]*ps-M[0],y=P[j+1]*ps-M[1],z=P[j+2]*ps-M[2],u=R[0]*x+R[3]*y,v=R[1]*x+R[4]*y+R[7]*z,w=R[2]*x+R[5]*y+R[8]*z,k=Q[i*2]*8;if(u<B[k])B[k]=u;if(u>B[k+1])B[k+1]=u;if(v<B[k+2])B[k+2]=v;if(v>B[k+3])B[k+3]=v;if(w<B[k+4])B[k+4]=w;if(w>B[k+5])B[k+5]=w;B[k+6]+=w;B[k+7]++}
  const A=()=>new Float32Array(96),K=A(),zt=A(),zd=A(),num=A(),top=A(),ord=[];let l0=1e9,l1=-1e9,l2=1e9,l3=-1e9;for(let i=0;i<np;i++){const k=i*8;if(!B[k+7])continue;ord.push(i);const S=Math.sqrt((B[k+1]-B[k])*(B[k+3]-B[k+2]));K[i]=B[k+5]*.5+B[k+6]/B[k+7]*.5;zt[i]=B[k+5];zd[i]=(B[k+5]-B[k+4])*.55+.02;num[i]=Math.max(1,Math.min(4,Math.round(S*(m.skin?1.5:.95))));l0=Math.min(l0,B[k]);l1=Math.max(l1,B[k+1]);l2=Math.min(l2,B[k+2]);l3=Math.max(l3,B[k+3])}
  const hs=Math.max(-l0,l1,-l2,l3)+.14;ord.sort((a,b)=>K[a]-K[b]||a-b);let H=0,last=null;for(const i of ord){H=last===null?num[i]:Math.max(H+1,num[i]);top[i]=H;last=i}
  const f01=v=>Math.max(0,Math.min(1,(v/hs+1)/2)),pad=.12;Object.assign(o,{key,used:this.frame,hs,K:H+1,yaw,el,box:[f01(l0-pad),f01(l2-pad),f01(l1+pad),f01(l3+pad)],lo:l2,pi,born:this.frame});pool.map.set(key,o.i);
  const b=pool.bench,n=b.n,q=(p,t,rd)=>{g.useProgram(p.p);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t);g.uniform1i(p.u('A'),0);g.uniform1f(p.u('rad'),rd/(2*hs));g.bindVertexArray(this.qv);g.drawArrays(g.TRIANGLES,0,3)};
  g.viewport(0,0,n,n);g.disable(g.STENCIL_TEST);g.bindFramebuffer(g.FRAMEBUFFER,b.fb[0]);g.depthMask(true);g.clearBufferfv(g.COLOR,0,[0,0,0,0]);g.clearBufferfv(g.DEPTH,0,[1]);g.enable(g.DEPTH_TEST);
  const p=this.tv;g.useProgram(p.p);g.uniformMatrix3fv(p.u('rot'),false,R);g.uniform3f(p.u('mid'),...M);g.uniform1f(p.u('hs'),hs);g.uniform1f(p.u('ps'),ps);g.uniform1fv(p.u('key'),K);g.uniform1f(p.u('skin'),m.skin);g.uniform1f(p.u('cadd'),m.pb||0);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,m.lab||null);if(m.skin)g.uniform1fv(p.u('base'),m.base);g.uniform1i(p.u('lab'),0);g.bindVertexArray(m.va);if(m.skin){g.bindBuffer(g.ARRAY_BUFFER,m.pbuf);g.vertexAttribPointer(0,3,g.SHORT,false,0,off*2)}for(const[a,k]of ranges)g.drawArrays(g.TRIANGLES,a,k);
  g.disable(g.DEPTH_TEST);const X0=Math.floor(o.box[0]*n),Y0=Math.floor(o.box[1]*n);g.bindFramebuffer(g.FRAMEBUFFER,b.fb[1]);g.clearBufferfv(g.COLOR,0,[0,0,0,0]);g.enable(g.SCISSOR_TEST);g.scissor(X0,Y0,Math.ceil(o.box[2]*n)-X0,Math.ceil(o.box[3]*n)-Y0);q(this.tm,b.T[0],m.trim);g.bindFramebuffer(g.FRAMEBUFFER,b.fb[0]);q(this.tm,b.T[1],m.trim*.6);
  const bl=(m.skin?.30:.26)/(2*hs);g.useProgram(this.tb.p);g.uniform2f(this.tb.u('dir'),bl,0);g.bindFramebuffer(g.FRAMEBUFFER,b.fb[1]);q(this.tb,b.T[0],0);g.uniform2f(this.tb.u('dir'),0,bl);g.bindFramebuffer(g.FRAMEBUFFER,b.fb[0]);q(this.tb,b.T[1],0);
  g.disable(g.SCISSOR_TEST);g.bindFramebuffer(g.FRAMEBUFFER,b.out);g.framebufferTextureLayer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,pool.tex,0,o.i);g.clearBufferfv(g.COLOR,0,[0,0,0,0]);const l=this.tl;g.useProgram(l.p);g.uniform1fv(l.u('zt'),zt);g.uniform1fv(l.u('zd'),zd);g.uniform1fv(l.u('num'),num);g.uniform1fv(l.u('top'),top);q(l,b.T[0],0);this.stats.built++;return o}
 size(w,h,ss){const g=this.g;if(this.w===w&&this.h===h&&this.ss===ss)return;this.w=w;this.h=h;this.ss=ss;this.cv.width=w;this.cv.height=h;const W=this.W=Math.round(w*ss),H=this.H=Math.round(h*ss);for(const t of this.T||[])g.deleteTexture(t);for(const f of this.F||[])g.deleteFramebuffer(f);
  const A=this.tex(W,H,g.RGBA16UI),B=this.tex(W,H,g.RG16UI),D=this.tex(W,H,g.DEPTH24_STENCIL8),K=this.tex(W,H,g.R8),C=this.tex(W,H,g.RGBA8,0);this.T=[A,B,D,K,C];const F=(d,...x)=>{const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);x.forEach((y,i)=>g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0+i,g.TEXTURE_2D,y,0));if(d)g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_STENCIL_ATTACHMENT,g.TEXTURE_2D,D,0);g.drawBuffers(x.map((_,i)=>g.COLOR_ATTACHMENT0+i));if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('framebuffer');return f};this.fb=F(1,A,B);this.fk=F(1,K);this.fc=F(0,C);this.F=[this.fb,this.fk,this.fc]}
 basis(cam){const y=cam.yaw*Math.PI/180,p=cam.pitch*Math.PI/180,s=Math.sin(y),c=Math.cos(y),sp=Math.sin(p),cp=Math.cos(p),ro=(cam.roll||0)*Math.PI/180,r=[c,-s,0],u=[-s*sp,-c*sp,cp],f=[s*cp,c*cp,sp],a=Math.cos(ro),b=Math.sin(ro);return{r:r.map((v,i)=>v*a+u[i]*b),u:u.map((v,i)=>v*a-r[i]*b),f}}
 // a point in the world -> picture (0..1, from top left) and depth
 project(p){const c=this.cam,b=this.bs,x=p[0]-c.x,y=p[1]-c.y,z=p[2]-c.z,d=x*b.f[0]+y*b.f[1]+z*b.f[2],u=(x*b.r[0]+y*b.r[1]+z*b.r[2])*this.pr[0]/d,v=(x*b.u[0]+y*b.u[1]+z*b.u[2])*this.pr[1]/d;return[u*.5+.5,.5-v*.5,d]}
 dyn(list,pg){const g=this.g;if(!list.length)return;const by={};for(const d of list)(by[d.k]||(by[d.k]=[])).push(d);let n=0;const F=this.if32,U=this.iu16,runs=[];for(const k in by){const s=this.shapes[k];if(!s)throw Error('no shape '+k);const a=n;for(const d of by[k]){if(n>=this.iN)break;F.set(d.m,n*13);U[n*26+24]=d.id&65535;U[n*26+25]=(d.c===undefined?0:d.c+1)|((d.glow?4:0)<<12);n++}runs.push([s,a,n-a])}
  g.bindVertexArray(this.sv);g.bindBuffer(g.ARRAY_BUFFER,this.ib);g.bufferSubData(g.ARRAY_BUFFER,0,F,0,n*13);for(const[s,a,c]of runs){for(let i=0;i<3;i++)g.vertexAttribPointer(4+i,4,g.FLOAT,false,52,a*52+i*16);g.vertexAttribIPointer(7,2,g.UNSIGNED_SHORT,52,a*52+48);g.drawArraysInstanced(g.TRIANGLES,s[0],s[1],c)}}
 // things: [{m,x,y,z,face,s,fr,grp,cv,flash}]   dyn: [{k,m(12),c,id,glow}]   gun: like dyn, always on top
 draw(cam,things,dyn,gun,fx=[0,0,0,0]){const g=this.g,{W,H}=this;this.frame++;this.stats.built=0;this.stats.stacks=0;this.cam=cam;const b=this.bs=this.basis(cam),N=this.near,F=this.far,fy=1/Math.tan((cam.fov||this.fov)*Math.PI/360),pr=this.pr=[fy*H/W,fy,(F+N)/(F-N),-2*F*N/(F-N)],view=[...b.r,...b.u,...b.f],sun=this.sun,sv=[0,1,2].map(i=>sun[0]*view[i*3]+sun[1]*view[i*3+1]+sun[2]*view[i*3+2]);g.disable(g.BLEND);g.disable(g.CULL_FACE);
  if(this.smDirty)this.shadowMap(things,this.bounds);
  // which stacks are in view, and which need a fresh cut
  const kx=Math.hypot(1,1/pr[0]),ky=Math.hypot(1,1/pr[1]),see=(x,y,z,r)=>{x-=cam.x;y-=cam.y;z-=cam.z;const d=x*b.f[0]+y*b.f[1]+z*b.f[2],u=x*b.r[0]+y*b.r[1],v=x*b.u[0]+y*b.u[1]+z*b.u[2];return d>-r&&Math.abs(u+z*b.r[2])<d/pr[0]+r*kx&&Math.abs(v)<d/pr[1]+r*ky?d:null},vis=[],want=[];
  for(const t of things){if(t.gone||t.hide)continue;const m=this.models[t.m],s=t.s||1,cz=t.z+m.mid[2]*s,rr=Math.max(m.r,m.h/2+.6)*s*1.15,d=see(t.x,t.y,cz,rr);if(d===null)continue;const dx=cam.x-t.x,dy=cam.y-t.y,dz=cam.z-cz,D=Math.hypot(dx,dy,dz);if(D<.6||D>(m.skin?400:70+rr*46))continue;
   const px=H*.5*pr[1]*2*rr/D,pi=px>(this.small?620:760)?2:px>190?1:0,yaw=Math.atan2(dx,-dy)*180/Math.PI-t.face,el=Math.max(-40,Math.min(64,Math.asin(dz/D)*180/Math.PI));t.oid=t.oid||this.oid++;
   const dyw=((yaw-(t.yi===undefined?1e4:t.yi*22.5)+72000180)%360)-180;if(t.yi===undefined||Math.abs(dyw)>12.8)t.yi=((Math.round(yaw/22.5)%16)+16)%16;if(t.ei===undefined||Math.abs(el-t.ei*10)>6)t.ei=Math.round(el/10);
   const key=(t.fr||0)+'|'+t.m+(t.grp?'g'+t.grp.join(''):'')+'|'+t.yi+'|'+t.ei;t.want=pi;let pl=this.plan(pi,key);if(!pl){for(const k of[1,2,0])if(k!==pi&&(pl=this.plan(k,key)))break;want.push([(t.pl?0:1e6)+px*(pl?.12:1)*(m.skin?1.6:1),t,m,pi,key,pl])}if(pl){if(t.pl!==pl&&t.pl&&t.pl.key&&(t.pl.yaw!==pl.yaw))t.pop=1;t.pl=pl;t.pk=key}else if(t.pl&&(t.pl.key!==t.pk))t.pl=null;else if(t.pl)t.pl.used=this.frame;vis.push([D,t,m,s,cz,px])}
  want.sort((a,b)=>b[0]-a[0]);let cost=0;const lim=this.budget||5;for(const[w,t,m,pi,key,pl]of want){if(cost>=lim)break;const have=this.plan(pi,key);const o=have||this.build(m,pi,key,t.yi*22.5,t.ei*10,t.fr||0,t.grp||[]);if(!have)cost+=[.45,1,3][pi];if(o){if(t.pl&&t.pl.yaw!==o.yaw)t.pop=1;t.pl=o;t.pk=key}}this.waiting=want.length;
  // sheets
  g.viewport(0,0,W,H);g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.depthMask(true);g.stencilMask(255);g.clearBufferuiv(g.COLOR,0,[0,0,0,0]);g.clearBufferuiv(g.COLOR,1,[0,0,0,0]);g.clearBufferfi(g.DEPTH_STENCIL,0,1,0);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.enable(g.STENCIL_TEST);
  const cm=p=>{g.useProgram(p.p);g.uniformMatrix3fv(p.u('view'),false,view);g.uniform3f(p.u('eye'),cam.x,cam.y,cam.z);g.uniform4f(p.u('pr'),...pr)};cm(this.pg);
  g.stencilFunc(g.ALWAYS,1,255);g.stencilOp(g.KEEP,g.KEEP,g.REPLACE);this.dyn(gun||[]);g.stencilFunc(g.NOTEQUAL,1,255);g.stencilOp(g.KEEP,g.KEEP,g.KEEP);
  g.bindVertexArray(this.lv);g.vertexAttrib4f(4,1,0,0,0);g.vertexAttrib4f(5,0,1,0,0);g.vertexAttrib4f(6,0,0,1,0);g.vertexAttribI4ui(7,0,0,0,0);let a0=-1,a1=-1;for(const c of this.chunks){if(see(c[2],c[3],c[4],c[5])===null)continue;if(c[0]===a1)a1+=c[1];else{if(a1>a0)g.drawArrays(g.TRIANGLES,a0,a1-a0);a0=c[0];a1=c[0]+c[1]}}if(a1>a0)g.drawArrays(g.TRIANGLES,a0,a1-a0);
  this.dyn(dyn);
  // stacks
  const p=this.ps;cm(p);g.uniform3f(p.u('sun'),...sun);g.uniformMatrix4fv(p.u('sm'),false,this.sm);g.uniform1i(p.u('plan'),0);g.uniform1i(p.u('shadow'),1);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.st);g.activeTexture(g.TEXTURE0);vis.sort((a,b)=>a[0]-b[0]);const rad=Math.PI/180;
  if(!this.pv){this.pN=4096;this.pf=new Float32Array(this.pN*24);this.pv=g.createVertexArray();this.pb=g.createBuffer();g.bindVertexArray(this.pv);g.bindBuffer(g.ARRAY_BUFFER,this.pb);g.bufferData(g.ARRAY_BUFFER,this.pf.byteLength,g.DYNAMIC_DRAW);for(let i=0;i<6;i++){g.enableVertexAttribArray(i);g.vertexAttribDivisor(i,1)}}
  const Fp=this.pf,runs=[];let n=0;for(let pi=0;pi<3;pi++){const a0=n;for(const[D,t,m,s,cz,px]of vis){const o=t.pl;if(!o||o.pi!==pi)continue;this.stats.stacks++;t.pop=Math.max(0,(t.pop||0)-(this.dt||.016)*4.5);const gp=Math.min(.13,(m.skin?.95:1.5)/o.K)*s*(1+t.pop*t.pop*1.6),J=Math.min(o.K,px>420?(m.skin?12:7):px>130?5:px>46?3:1),sd=o.K/J,rr=(m.r+.8)*s/.68;
    for(let i=0;i<J+(sd>1?1:0)&&n<this.pN;i++,n++){const k=n*24;Fp[k]=t.x;Fp[k+1]=t.y;Fp[k+2]=cz;Fp[k+3]=o.hs*s;Fp[k+4]=o.box[0];Fp[k+5]=o.box[1];Fp[k+6]=o.box[2];Fp[k+7]=o.box[3];Fp[k+8]=(o.yaw+t.face)*rad;Fp[k+9]=o.el*rad;Fp[k+10]=gp;Fp[k+11]=o.K*.5;Fp[k+12]=Math.max(1,o.K-i*sd);Fp[k+13]=sd;Fp[k+14]=o.i;Fp[k+15]=t.oid;Fp[k+16]=t.air?-1e4:t.z;Fp[k+17]=t.flash>0?1:0;Fp[k+18]=rr;Fp[k+19]=t.cv||0;Fp[k+20]=m.pb||0;Fp[k+21]=m.npal||0}}if(n>a0)runs.push([pi,a0,n-a0])}
  g.bindVertexArray(this.pv);g.bindBuffer(g.ARRAY_BUFFER,this.pb);if(n)g.bufferSubData(g.ARRAY_BUFFER,0,Fp,0,n*24);this.stats.planes=n;for(const[pi,a,c]of runs){for(let i=0;i<6;i++)g.vertexAttribPointer(i,4,g.FLOAT,false,96,a*96+i*16);g.bindTexture(g.TEXTURE_2D_ARRAY,this.pools[pi].tex);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,c)}
  // moving things lay their cut-out shadow on the ground
  g.bindFramebuffer(g.FRAMEBUFFER,this.fk);g.clearBufferfv(g.COLOR,0,[0,0,0,0]);g.depthMask(false);const k=this.pk;cm(k);g.bindVertexArray(this.ev);g.uniform1i(k.u('plan'),0);const sl=Math.hypot(sun[0],sun[1]);for(const[D,t,m,s,cz]of vis){const o=t.pl;if(!o||!(m.skin||t.cast)||D>190)continue;const z=(t.gz===undefined?t.z:t.gz),up=t.z-z,L=(o.box[3]-o.box[1])*2*o.hs*s/sun[2],ox=-sun[0]/sun[2]*up,oy=-sun[1]/sun[2]*up;g.uniform3f(k.u('org'),t.x+ox,t.y+oy,z+.07);g.uniform3f(k.u('ax'),-sun[1]/sl*o.hs*s,sun[0]/sl*o.hs*s,0);g.uniform3f(k.u('sd'),-sun[0]*L,-sun[1]*L,0);g.uniform4f(k.u('box'),...o.box);g.uniform1f(k.u('slot'),o.i);g.bindTexture(g.TEXTURE_2D_ARRAY,this.pools[o.pi].tex);g.drawArrays(g.TRIANGLE_STRIP,0,4)}
  // shade, then smooth to the screen
  g.disable(g.STENCIL_TEST);g.disable(g.DEPTH_TEST);g.bindVertexArray(this.qv);const c=this.pc;g.bindFramebuffer(g.FRAMEBUFFER,this.fc);cm(c);[['A',this.T[0]],['B',this.T[1]],['D',this.T[2]],['K',this.T[3]],['shadow',this.st],['pal',this.ptex],['fib',this.fib]].forEach(([n,t],i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);g.uniform1i(c.u(n),i)});g.uniform2f(c.u('px'),W,H);g.uniform3f(c.u('sun'),...sun);g.uniform3f(c.u('sunv'),...sv);g.uniformMatrix4fv(c.u('sm'),false,this.sm);g.uniform1f(c.u('time'),0);g.uniform1f(c.u('fine'),1);g.drawArrays(g.TRIANGLES,0,3);
  const d=this.pd;g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,this.w,this.h);g.useProgram(d.p);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.T[4]);g.uniform1i(d.u('A'),0);g.uniform2f(d.u('px'),W,H);g.uniform4f(d.u('fx'),...fx);g.drawArrays(g.TRIANGLES,0,3)}
}
self.Paper=Paper;
}
