'use strict';
const canvas = document.getElementById('robot');
// Original isometric point cloud, joint geometry and inverse kinematics.
const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false});
const V=(x=0,y=0,z=0)=>[x,y,z],add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const UP=V(0,1,0),yaw=Math.PI/4,pitch=Math.atan(1/Math.sqrt(2)),RIGHT=V(Math.cos(yaw),0,-Math.sin(yaw)),VIEW=V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)),CAMUP=cross(VIEW,RIGHT);
let seed=92031;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const TAU=Math.PI*2;const groups=[];let total=0;
function part(name){const p={name,data:[],origin:V(),axes:[V(1,0,0),UP,V(0,0,1)]};groups.push(p);return p}
function point(p,pos,n,shade=1){p.data.push(...pos,...n,shade*(.78+rnd()*.22),.7+rnd()*.55);total++}
// A surface of revolution sampled by area, with a lightly stratified scan pattern.
function lathe(p,profile,density,shade=1,axis='y',offset=V()){
 for(let k=0;k<profile.length-1;k++){
  const [y0,r0]=profile[k],[y1,r1]=profile[k+1],dy=y1-y0,dr=r1-r0,sl=Math.hypot(dy,dr);if(sl<1e-6)continue;
  const area=TAU*(r0+r1)*.5*sl, n=Math.max(8,Math.round(area*density));
  const rows=Math.max(1,Math.round(sl*Math.sqrt(density))),cols=Math.max(5,Math.round(n/rows));
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const t=(j+.15+.7*rnd())/rows,r=r0+dr*t,a=TAU*(i+.33*(j%2)+.55*rnd())/cols;
   const cs=Math.cos(a),sn=Math.sin(a),pos=V(r*cs,y0+dy*t,r*sn),normal=unit(V(dy*cs,-dr,dy*sn));
   const convert=v=>axis==='z'?V(v[0],-v[2],v[1]):axis==='x'?V(v[1],v[0],-v[2]):v;
   point(p,add(convert(pos),offset),convert(normal),shade);
  }
 }
}
function cyl(p,r,h,d,shade=1,axis='y',off=V()){
 const bevel=Math.min(h*.18,r*.16);lathe(p,[[0,0],[0,r-bevel],[bevel,r],[h-bevel,r],[h,r-bevel],[h,0]],d,shade,axis,off);
}
function box(p,c,s,d,shade=1){for(let a=0;a<3;a++)for(let sign of [-1,1]){const u=(a+1)%3,v=(a+2)%3,n=Math.max(5,Math.round(s[u]*s[v]*d));for(let i=0;i<n;i++){let pos=c.slice(),normal=V();pos[a]+=sign*s[a]/2;pos[u]+=(rnd()-.5)*s[u];pos[v]+=(rnd()-.5)*s[v];normal[a]=sign;point(p,pos,normal,shade)}}}
function boltCircle(p,r,y,n,axis='y',offset=V()){for(let i=0;i<n;i++){const a=i*TAU/n;const o=axis==='z'?V(r*Math.cos(a),r*Math.sin(a),y):V(r*Math.cos(a),y,r*Math.sin(a));cyl(p,.027,.022,1650,.64,axis,add(o,offset))}}
const base=part('base'),turret=part('turret'),upper=part('upper'),fore=part('forearm'),wrist=part('wrist'),claw=part('gripper');
// Low, layered mounting base and rotating shoulder pedestal.
cyl(base,.63,.115,1150,.85);cyl(base,.55,.09,1150,.95,'y',V(0,.115,0));cyl(base,.475,.14,1300,.9,'y',V(0,.205,0));boltCircle(base,.54,.116,8);
lathe(turret,[[.345,0],[.345,.43],[.38,.46],[.55,.46],[.66,.35],[.75,.28],[.75,0]],1250,.91);cyl(turret,.37,.065,1300,.7,'y',V(0,.40,0));
// Upper link: a long tapered industrial casing with concentric joint covers.
const L1=1.55,L2=1.74, SHOULDER=V(0,.78,0);
function motor(p,y,r,w,d=1500){cyl(p,r,w,d,.94,'z',V(0,y,-w/2));for(let side of [-1,1]){let z=side>0?w/2:-w/2-.045;cyl(p,r*.84,.045,d,.77,'z',V(0,y,z));cyl(p,r*.52,.025,d,.96,'z',V(0,y,side>0?z+.045:z-.025));boltCircle(p,r*.68,side>0?z+.045:z-.016,6,'z',V(0,y,0));}}
motor(upper,0,.37,.58);lathe(upper,[[.16,.19],[.24,.235],[.35,.245],[.52,.217],[1.16,.163],[1.31,.20],[1.45,.22],[1.55,.19]],1550,.99);cyl(upper,.224,.042,1600,.7,'y',V(0,.48,0));
// A second independent joint and a narrower forearm.
motor(fore,0,.28,.48);lathe(fore,[[.10,.17],[.24,.187],[.42,.176],[.94,.118],[1.08,.14],[1.15,.135]],1750,.98);cyl(fore,.157,.045,1600,.68,'y',V(0,.88,0));
motor(wrist,0,.17,.30,1800);cyl(wrist,.127,.20,1750,.95,'y',V(0,.02,0));cyl(wrist,.145,.07,1800,.72,'y',V(0,.19,0));
// Two open fingers, not a featureless endpoint. The tool tip is at local y=.33.
box(claw,V(0,.035,0),V(.31,.10,.20),1750,.94);for(let s of [-1,1]){box(claw,V(s*.126,.16,0),V(.065,.19,.15),1800,.95);box(claw,V(s*.10,.285,0),V(.115,.065,.14),1800,.83);box(claw,V(s*.067,.32,0),V(.045,.065,.11),1800,.9)}
let W=0,H=0,dpr=1,scale=1,anchor=[0,0],pointSize=1,active=false,px=0,py=0,last=0,clock=0,requested=V(1.70,2.10,-.28),smoothed=requested.slice(),tip=V(),heading=V(1,0,0),elbow=V();let fallback=null,program=null,uniforms={};
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
if(gl){try{
 const vs=shader(gl.VERTEX_SHADER,`attribute vec3 aPos;attribute vec3 aNormal;attribute vec2 aStyle;uniform mat3 uAxes;uniform vec3 uOrigin,uRight,uUp,uView;uniform vec2 uAnchor,uSize;uniform float uScale,uPoint;varying float vAlpha;void main(){vec3 p=uAxes*aPos+uOrigin;vec3 n=uAxes*aNormal;vec2 q=uAnchor+vec2(dot(p,uRight),-dot(p,uUp))*uScale;gl_Position=vec4(q.x/uSize.x*2.0-1.0,1.0-q.y/uSize.y*2.0,0.0,1.0);gl_PointSize=uPoint*aStyle.y;float light=.5+.5*dot(n,normalize(vec3(-.6,.8,.7)));float facing=abs(dot(n,uView));vAlpha=(.23+.46*light+.10*facing)*aStyle.x;}`);
 const fs=shader(gl.FRAGMENT_SHADER,`precision mediump float;varying float vAlpha;void main(){float r=length(gl_PointCoord-.5);float a=1.0-smoothstep(.22,.50,r);gl_FragColor=vec4(.13,.16,.15,vAlpha*a);}`);
 program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);for(const n of ['uAxes','uOrigin','uRight','uUp','uView','uAnchor','uSize','uScale','uPoint'])uniforms[n]=gl.getUniformLocation(program,n);
 for(const p of groups){p.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,p.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(p.data),gl.STATIC_DRAW)}
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
 }catch(e){console.warn('WebGL setup failed',e);program=null}}
if(!program){const replacement=document.createElement('canvas');canvas.replaceWith(replacement);replacement.id='robot';fallback=replacement.getContext('2d');}

const field = document.getElementById('field').getContext('2d');

function drawBaseRings() {
  field.canvas.width = Math.round(W * dpr);
  field.canvas.height = Math.round(H * dpr);
  field.setTransform(dpr, 0, 0, dpr, 0, 0);
  field.lineWidth = 0.8;
  field.strokeStyle = 'rgba(102, 110, 101, 0.28)';
  const [x, y] = project(V(0, -0.015, 0));
  for (const radius of [0.86, 1.10, 1.55]) {
    field.beginPath();
    field.ellipse(x, y, radius * scale, radius * scale * Math.sin(pitch), 0, 0, TAU);
    field.stroke();
  }
  field.beginPath();
  for (let i = 0; i < 48; i++) {
    const angle = i * TAU / 48;
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const outer = 1.55 + (i % 4 === 0 ? 0.075 : 0.03);
    field.moveTo(...project(V(1.55 * dx, -0.015, 1.55 * dz)));
    field.lineTo(...project(V(outer * dx, -0.015, outer * dz)));
  }
  field.stroke();
}

function resize() {
  W = innerWidth;
  H = innerHeight;
  dpr = Math.min(devicePixelRatio || 1, 2);
  scale = Math.min(W / 5.65, H / 4.2);
  anchor = [W * 0.48, H * 0.755];
  drawBaseRings();
  pointSize = 0.85;
  const surface = program ? canvas : fallback.canvas;
  surface.width = Math.round(W * dpr);
  surface.height = Math.round(H * dpr);
  if (program) gl.viewport(0, 0, surface.width, surface.height);
  else fallback.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();
function project(p){return [anchor[0]+dot(p,RIGHT)*scale,anchor[1]-dot(p,CAMUP)*scale]}
function setPose(p,origin,y,z){let x=unit(cross(y,z));z=unit(cross(x,y));p.origin=origin;p.axes=[x,y,z]}
function solve(target,dt){
 // A spatial target with variable camera depth. The two main links solve analytic IK.
 // Clamp unreachable targets without stretching the robot or crossing its floor.
 let t=target.slice();t[1]=Math.max(.38,t[1]);let delta=sub(t,SHOULDER),d=len(delta);if(d<.40){delta=mul(unit(add(delta,V(.001,0,0))),.40);d=.40}let reach=L1+L2-.035;if(d>reach){delta=mul(delta,reach/d);d=reach}tip=add(SHOULDER,delta);
 let horiz=V(delta[0],0,delta[2]);if(len(horiz)>.07)heading=unit(mix(heading,unit(horiz),1-Math.exp(-dt*12)));let h=unit(horiz);if(len(horiz)<.07)h=heading;
 const dir=unit(delta);let bend=unit(sub(UP,mul(dir,dot(UP,dir))));if(len(bend)<.01)bend=mul(h,-1);
 // Maintain a high elbow; soften the singularity when the target is directly overhead.
 if(Math.abs(dot(dir,UP))>.985)bend=unit(mix(bend,mul(heading,-1),clamp((Math.abs(dot(dir,UP))-.985)/.015,0,1)));
 const along=(L1*L1-L2*L2+d*d)/(2*d),height=Math.sqrt(Math.max(0,L1*L1-along*along));elbow=add(SHOULDER,add(mul(dir,along),mul(bend,height)));
 const a=unit(sub(elbow,SHOULDER)),b=unit(sub(tip,elbow));let hinge=unit(cross(a,b));if(len(hinge)<.001)hinge=unit(cross(heading,UP));
 setPose(turret,V(),UP,hinge);setPose(upper,SHOULDER,a,hinge);setPose(fore,elbow,b,hinge);setPose(wrist,add(elbow,mul(b,1.15)),b,hinge);setPose(claw,add(elbow,mul(b,L2-.3525)),b,hinge);
}

function render(){if(program){gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);gl.uniform3fv(uniforms.uRight,RIGHT);gl.uniform3fv(uniforms.uUp,CAMUP);gl.uniform3fv(uniforms.uView,VIEW);gl.uniform2fv(uniforms.uAnchor,anchor);gl.uniform2f(uniforms.uSize,W,H);gl.uniform1f(uniforms.uScale,scale);gl.uniform1f(uniforms.uPoint,pointSize*dpr);const pLoc=gl.getAttribLocation(program,'aPos'),nLoc=gl.getAttribLocation(program,'aNormal'),sLoc=gl.getAttribLocation(program,'aStyle');for(const p of groups){gl.bindBuffer(gl.ARRAY_BUFFER,p.buffer);for(const [loc,n,offset] of [[pLoc,3,0],[nLoc,3,12],[sLoc,2,24]]){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,32,offset)}gl.uniformMatrix3fv(uniforms.uAxes,false,p.axes.flat());gl.uniform3fv(uniforms.uOrigin,p.origin);gl.drawArrays(gl.POINTS,0,p.data.length/8)}}else{fallback.clearRect(0,0,W,H);for(const p of groups){const a=p.axes;for(let i=0;i<p.data.length;i+=8){const v=p.data;const x=v[i],y=v[i+1],z=v[i+2];const q=project([p.origin[0]+a[0][0]*x+a[1][0]*y+a[2][0]*z,p.origin[1]+a[0][1]*x+a[1][1]*y+a[2][1]*z,p.origin[2]+a[0][2]*x+a[1][2]*y+a[2][2]*z]);fallback.fillStyle='rgba(33,40,38,'+(.34*v[i+6])+')';let s=pointSize*v[i+7]*.75;fallback.fillRect(q[0],q[1],s,s)}}}}
function targetFromPointer(){
 const sx=(px-anchor[0])/scale,sy=(anchor[1]-py)/scale;
 // A curved 3D working surface, not a screen-parallel plane. Lateral motion
 // rotates the pedestal while vertical motion also changes the reach in depth.
 const horizontalDepth=.76+.54*Math.tanh(sx*.72)+.30*Math.tanh((1.45-sy)*.85);
 let depth=(Math.max(.22,horizontalDepth)+sy*Math.sin(pitch))/Math.cos(pitch);
 // The pointer ray retains its exact screen projection at any depth. Choose
 // the nearest feasible depth when the preferred point exceeds the arm's reach.
 const reach=L1+L2-.035, offsetY=sy-dot(SHOULDER,CAMUP);
 const radial=reach*reach-sx*sx-offsetY*offsetY;
 if(radial>=0){
  const half=Math.sqrt(radial),center=dot(SHOULDER,VIEW);
  const low=Math.max(center-half,(.38-sy*CAMUP[1])/VIEW[1]),high=center+half;
  if(low<=high)depth=clamp(depth,low,high);
 }
 return add(add(mul(RIGHT,sx),mul(CAMUP,sy)),mul(VIEW,depth));
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let visible = true;
let pending = 0;

function schedule() {
  if (visible && !pending) pending = requestAnimationFrame(frame);
}

function frame(now) {
  pending = 0;
  if (!visible) return;
  const dt = last ? Math.min(0.045, (now - last) / 1000) : 1 / 60;
  last = now;
  clock += dt;
  const idle = reduced.matches ? 0 : 1;
  requested = active ? targetFromPointer() : V(
    1.7 + idle * 0.18 * Math.sin(clock * 0.58),
    2.1 + idle * 0.11 * Math.sin(clock * 0.74),
    -0.28 + idle * 0.18 * Math.sin(clock * 0.41)
  );
  smoothed = mix(smoothed, requested, 1 - Math.exp(-dt * 8));
  solve(smoothed, dt);
  render();
  if ((!active && idle) || len(sub(smoothed, requested)) > 0.001) schedule();
}

addEventListener('message', event => {
  if (event.source !== parent || event.data?.type !== 'arm-pointer') return;
  active = event.data.active;
  if (active) {
    // Compress distant targets so movement across the page still turns the arm.
    px = anchor[0] + scale * 2.7 * event.data.x;
    py = anchor[1] - scale * (1.45 + 1.7 * event.data.y);
  }
  schedule();
});
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  schedule();
}).observe(document.body);
addEventListener('resize', schedule);
reduced.addEventListener('change', schedule);
schedule();
