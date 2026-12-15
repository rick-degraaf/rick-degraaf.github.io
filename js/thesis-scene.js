'use strict';
const embedded = new URLSearchParams(location.search).has('embed');
document.documentElement.classList.toggle('embed', embedded);

const canvas = document.querySelector('canvas');
const screenContext = canvas.getContext('2d');
const stage = document.querySelector('#stage');
const scrub = document.querySelector('input');
const play = document.querySelector('#play');
const time = document.querySelector('time');

const paper = getComputedStyle(document.body).getPropertyValue('--paper').trim();
const rust = '#bc603d';
const width = 1680, height = 1080;
const layers = {};
let ctx, mode, seed;
const images = {};
const random = () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296;
const clamp = x => Math.max(0, Math.min(1,x));
function ease(x) {
  x = clamp(x);
  return x*x*(3-2*x);
}

// Orthographic projection. The road follows u, cross-street distance is v.
let yaw = Math.PI / 4;
function project(u,v,z=0) {
  const x = Math.cos(yaw), y = Math.sin(yaw);
  return [877 + 22.05*(u*x + (v-7.5)*y), 612.5 + 12.73*(u*y - (v-7.5)*x) - z*18];
}
function layer(name) {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  ctx = surface.getContext('2d');
  layers[name] = surface;
  mode = name;
  seed = 891;
  ctx.lineJoin = 'round';
}
function path(points, closed=true) {
  ctx.beginPath();
  points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  if (closed) ctx.closePath();
}
function line(points,color,weight=1) {
  path(points,false);
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.stroke();
}
function dot(x,y,r,color) {
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fillStyle = color;
  ctx.fill();
}
function texture(image, rect, a,b,d,alpha=1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],...a);
  ctx.drawImage(image,...rect,0,0,1,1);
  ctx.restore();
}
const classes = {
  road:'#804080', walk:'#f423e8', building:'#464646', vegetation:'#6b8e23',
  grass:'#98fb98', car:'#00008e', pole:'#999', sign:'#dcdc00', wall:'#66669c'
};
function meshShade(vertices,category) {
  const [a,b,c] = vertices;
  if (a[2] === b[2] && b[2] === c[2]) {
    return category === 'road' ? '#c1c9ca' : '#e1e6e4';
  }
  return a[0] === b[0] ? '#89979b' : '#b0bdbc';
}
function face(vertices,color,category) {
  const pts=vertices.map(p=>project(...p));
  const [a,b,c,d]=pts;
  path(pts);
  ctx.fillStyle = mode==='semantic' ? classes[category] : mode==='outline' ? paper :
    mode==='mesh' ? meshShade(vertices,category) : color;
  ctx.fill();
  if (mode==='outline' || mode==='mesh') {
    ctx.strokeStyle=mode==='mesh'?'#405458':'#acb2aa';
    ctx.lineWidth=mode==='mesh'?1.25:1;
    ctx.stroke();
    if (mode==='mesh') {
      // Keep triangle topology fixed in world space throughout the orbit.
      const divisions=([x,y,z])=>Math.ceil(Math.hypot(x-vertices[0][0],y-vertices[0][1],z-vertices[0][2])/2.35);
      const steps=divisions(vertices[1]), rows=divisions(vertices[3]);
      const dx=(b[0]-a[0])/steps, dy=(b[1]-a[1])/steps;
      const ex=(d[0]-a[0])/rows, ey=(d[1]-a[1])/rows;
      ctx.beginPath();
      for(let i=0;i<steps;i++) for(let j=0;j<rows;j++) {
        const x=a[0]+i*dx+j*ex, y=a[1]+i*dy+j*ey;
        ctx.moveTo(x+dx,y+dy);
        ctx.lineTo(x,y);
        ctx.lineTo(x+ex,y+ey);
        if((i+j)%2) {
          ctx.moveTo(x,y);
          ctx.lineTo(x+dx+ex,y+dy+ey);
        } else ctx.lineTo(x+dx,y+dy);
      }
      ctx.strokeStyle='#42565e88';
      ctx.lineWidth=1;
      ctx.stroke();
    }
  }
}
function ground(u,v,w,d,z,color,category) {
  face([[u,v,z],[u+w,v,z],[u+w,v+d,z],[u,v+d,z]],color,category);
}
function box(u,v,w,d,z,h,color,category,top=color,side=color) {
  face([[u,v,z+h],[u+w,v,z+h],[u+w,v,z],[u,v,z]],color,category);
  face([[u+w,v,z+h],[u+w,v+d,z+h],[u+w,v+d,z],[u+w,v,z]],side,category);
  ground(u,v,w,d,z+h,top,category);
}
function facade(u,v,w,h) {
  box(u,v,w,9,0,h,'#d7d4ca','building','#555762','#a0a5ae');
  for(let floor=0;floor<3;floor++) {
    const z=1+floor*3.1;
    face([[u,v,z+2],[u+w,v,z+2],[u+w,v,z],[u,v,z]],['#35454c','#52636e','#63747e'][floor],'building');
    if(mode!=='semantic') {
      for(let i=0;i<w;i+=1.38) {
        line([project(u+i,v,z),project(u+i,v,z+2)],mode==='photo'?'#a0a6a4':'#949f97',1.25);
      }
    }
    if(mode==='photo') {
      line([project(u,v,z),project(u+w,v,z)],'#858982',2);
      line([project(u,v,z+1.9),project(u+w,v,z+1.9)],'#202d35',2);
      line([project(u,v,z+.42),project(u+w,v,z+.42)],'#ffffff38',1);
    }
    for(let i=1;i<8;i+=2) box(u+w,v+i,.03,1.3,z,1.55,'#455363','building');
  }
  box(u-.2,v-.25,w+.4,9.5,h,.2,'#eeece3','building','#515663','#9c9fa0');
  ground(u,v,w,9,h+.22,'#515663','building');
  box(u+1,v+2,w-2,4,h+.23,.52,'#333943','building','#717584','#3b4148');
  for(let i=2;i<w-1;i+=3) box(u+i,v+6.6,1,.75,h+.22,.45,'#999fa2','building','#c1c6c6');
}
const crowns=new Map();
function tree(u,v,r) {
  box(u,v,.24,.25,0,3,'#63574a','vegetation');
  const [cx,cy]=project(u,v,3.8);
  const key=[mode,u,v,r].join('/');
  if(!crowns.has(key)) {
    const sprite=document.createElement('canvas');
    sprite.width=sprite.height=120;
    const target=ctx;
    ctx=sprite.getContext('2d');
    ctx.lineJoin='round';
    drawCrown(60,60,r*18);
    ctx=target;
    crowns.set(key,sprite);
  }
  ctx.drawImage(crowns.get(key),cx-60,cy-60);
}
function drawCrown(x,y,radius) {
  for(let i=0;i<65;i++) {
    const angle=random()*6.283,dist=Math.sqrt(random())*radius*.78;
    const px=x+Math.cos(angle)*dist,py=y+Math.sin(angle)*dist;
    const size=radius*(.21+random()*.18);
    const shade=random();
    if(mode==='photo') {
      const foliage=ctx.createRadialGradient(px-size*.3,py-size*.35,0,px,py,size);
      foliage.addColorStop(0,shade>.5?'#86975d':'#647e56');
      foliage.addColorStop(1,py>y?'#304736':'#486044');
      dot(px,py,size,foliage);
    } else if(mode==='semantic') dot(px,py,size,classes.vegetation);
    else if(i%4===0) {
      const ring=Array.from({length:7},(_,k)=>[px+size*Math.cos(k*.898),py+size*Math.sin(k*.898)]);
      path(ring);
      ctx.fillStyle=paper;
      ctx.fill();
      line([...ring,ring[0]],'#97a397',1);
      if(mode==='mesh') line([ring[1],ring[4],ring[6],ring[2]],'#7c897c',.9);
    }
  }
}
function acquisitionEV6(u,v) {
  const at=(x,y,z)=>project(u+x,v+y,z);
  const panel=(vertices,fill)=>{
    path(vertices.map(p=>at(...p)));
    ctx.fillStyle=fill;
    ctx.fill();
  };
  const beam=(a,b,color,size)=>line([at(...a),at(...b)],color,size);
  // EV6 longitudinal stations: position, half-width, shoulder and roof heights.
  const stations=[
    [-2.34,.73,.68,.72],[-2.08,.88,.79,.87],[-1.42,.94,.93,.97],
    [-.56,.94,.99,1.48],[.28,.94,1.01,1.55],[1.13,.92,1.07,1.48],
    [1.73,.9,1.13,1.34],[2.25,.84,1.01,1.05],[2.34,.76,.88,.92]
  ];
  const shoulder=([x,w,h],side)=>[x,w*side,h];
  const roof=([x,w,h,z],side)=>[x,w*side*.82,z];
  panel([[-2.4,-1.05,.03],[2.3,-1.05,.03],[2.5,.9,.03],[-2.2,.9,.03]],'#19263238');
  for(let i=1;i<stations.length;i++) {
    const a=stations[i-1],b=stations[i];
    panel([[a[0],-a[1],.27],[b[0],-b[1],.27],shoulder(b,-1),shoulder(a,-1)],'#192e50');
    panel([shoulder(a,-1),shoulder(b,-1),roof(b,-1),roof(a,-1)],i>=3&&i<=6?'#384d5a':'#385078');
    panel([roof(a,-1),roof(b,-1),roof(b,1),roof(a,1)],i===3||i===7?'#41586a':'#273e65');
    beam(shoulder(a,-1),shoulder(b,-1),'#7389a0',.7);
  }
  for(const i of [3,4,5,6]) beam(shoulder(stations[i],-1),roof(stations[i],-1),'#101d2d',1.8);
  panel([[2.34,-.76,.88],[2.34,.76,.88],[2.28,.8,.28],[2.28,-.8,.28]],'#11233d');
  beam([2.31,-.77,.87],[2.31,.77,.87],'#ce4249',1.6);
  beam([1.62,-.91,1.14],[2.31,-.77,.87],'#ce4249',1.4);
  beam([2.35,-.3,.46],[2.35,.3,.46],'#f4f4ed',2.2);
  for(const y of [-.46,0,.46]) {
    panel([[1.84,y-.13,1.29],[2.14,y-.13,1.12],[2.14,y+.13,1.12],[1.84,y+.13,1.29]],'#55cabe');
  }
  beam([-1.9,-.94,.37],[1.8,-.94,.37],'#b3c4cf',1.2);
  for(const x of [-1.46,1.44]) {
    ctx.save();
    ctx.transform(.86,.5,0,1,...at(x,-.97,.38));
    dot(0,0,7.5,'#121923');
    dot(0,0,5,'#778694');
    dot(0,0,4,'#202a35');
    for(let i=0;i<8;i++) line([[0,0],[4.7*Math.cos(i*.785),4.7*Math.sin(i*.785)]],'#bdcad2',.72);
    ctx.restore();
  }
  ctx.save();
  ctx.transform(.86,.5,0,1,...at(-.92,-.97,.74));
  ctx.fillStyle='white';
  ctx.font='600 4px "DM Sans",sans-serif';
  ctx.fillText('SIEMENS',0,0);
  ctx.restore();
  for(const y of [-.73,.73]) {
    for(const x of [-.58,1.04]) beam([x,y,1.46],[x,y,1.87],'#192633',2.8);
    beam([-.95,y,1.87],[1.32,y,1.87],'#abb8c0',2.2);
  }
  for(const x of [-.9,.2,1.28]) {
    beam([x,-.96,1.88],[x,.96,1.88],'#d2d8d8',2.6);
    for(const y of [-.89,.89]) dot(...at(x,y,1.97),2.3,'#151e29');
  }
  for(const x of [-.27,.61]) beam([x,0,1.9],[.16,0,2.4],'#83959f',2.2);
  dot(...at(.16,0,2.42),2.4,'#263848');
  dot(...at(1,.5,1.99),2.4,'#edf2f2');
}
function vehicle(u,v) {
  const body='#62717a';
  ground(u-2.1,v-1.1,4.7,2.1,.02,'#272c3244','car');
  for(const x of [-1.4,1.4]) {
    const p=project(u+x,v-.95,.41);
    dot(...p,8,mode==='semantic'?classes.car:'#22292d');
    if(mode!=='semantic') dot(...p,4,'#adb3b5');
  }
  box(u-2.25,v-.93,4.5,1.86,.39,.68,body,'car','#526779','#344854');
  box(u-1.26,v-.82,2.94,1.64,1.07,.62,'#18262e','car',body,'#223541');
  face([[u-1.26,v-.82,1.69],[u-1.26,v+.82,1.69],[u-1.92,v+.82,1.07],[u-1.92,v-.82,1.07]],'#536c7d','car');
  if(mode==='photo') {
    for(const y of [-.78,.53]) box(u+2.25,v+y,.035,.28,.8,.14,'#b73729','car');
    for(const x of [-1.4,1.4]) {
      const p=project(u+x,v-.97,.41);
      ctx.save();
      ctx.translate(...p);
      ctx.transform(.85,.45,0,1,0,0);
      dot(0,0,7.6,'#1f2223');
      dot(0,0,4.7,'#adb3b5');
      dot(0,0,2.5,'#505861');
      ctx.restore();
    }
  }
  for(const x of [-.24,.72]) box(u+x,v-.84,.08,.04,1.08,.61,body,'car');
}
function street() {
  ground(-31,-10,62,35,0,'#a1a077','grass');
  ground(-31,-6,62,10,.01,'#8e8d88','road');
  for(const v of [-7,4]) {
    ground(-31,v,62,1,.02,'#af7768','walk');
    ground(-31,v+1,62,.13,.025,'#d4cbbd','walk');
  }
  ground(-31,5,62,1.4,.02,'#c7c3b9','walk');
  ground(-31,9,62,6,.03,'#babbb7','walk');
  for(let u=-30;u<30;u+=4) ground(u,-.17,1.65,.12,.04,'#f8f6df','road');
  for(let u=-29;u<30;u+=2.6) ground(u,9,.065,4,.06,'#f8f5e8','walk');
  for(const u of [-23,-17,5,11,23]) vehicle(u,-4.65);
  if(mode==='photo') {
    for(const u of [-24,-13,15,25,-28,-22,-17,23,27]) {
      const [x,y]=project(u-1,u>=-24 && [-24,-13,15,25].includes(u)?-8.4:18);
      ctx.beginPath();
      ctx.ellipse(x,y,56,22,.24,0,2*Math.PI);
      ctx.fillStyle='#18261f42';
      ctx.fill();
    }
    face([[-14,15,0],[19,15,0],[14,10,0],[-19,10,0]],'#17213638','walk');
  }
  for(const u of [-28,-22,-17]) tree(u,18,2.6);
  ground(-14,12,35,12,.06,'#00000026','walk');
  facade(-14,15,12,9.5);
  box(-2,16,5,8,0,9.3,'#39505a','building','#686d70');
  facade(3,15,16,9.5);
  // These two trees stand in front of the east wall from this viewing quadrant.
  for(const u of [23,27]) tree(u,18,2.6);
  for(const u of [-19,0,21]) ground(u-2,4,4,11,.12,'#c8c6bf','walk');
  for(const u of [-15,-10,7,13,16]) box(u,7,2.6,.72,0,.75,'#617342','vegetation');
  for(const u of [-27,-8,18,27]) {
    box(u,5.75,.11,.11,0,6,'#75797a','pole');
    box(u,4.25,.12,1.6,6,.1,'#858988','pole');
  }
  box(4,5.3,.42,6,0,1.2,'#bbbcb6','wall');
  box(4,5.3,.42,6,1.2,1.75,'#d6d9d4','sign','#eee','#fff');
  if(mode==='photo' || mode==='outline') {
    ctx.save();
    const left = project(4.43,5.56,1.65);
    const right = project(4.43,11.04,1.65);
    ctx.transform((right[0]-left[0])/85,(right[1]-left[1])/85,0,1,...left);
    ctx.fillStyle='#008f92';
    ctx.textAlign='left';
    ctx.font='600 18px "DM Sans",sans-serif';
    ctx.fillText('SIEMENS',0,0,85);
    ctx.restore();
  }
  for(const u of [-24,-13,15,25]) tree(u,-8.4,2.1);
}
// A fixed sample set keeps features in place as the reconstruction densifies.
const splats=[];
const atlas=document.createElement('canvas');
const tile=24, columns=128;
const results={
  photo:'3dgs-digital-twin',
  mesh:'geometry-digital-twin',
  semantic:'semantic-digital-twin'
};
function buildLayers() {
  // Fit each render into its corresponding comparison slot without stretching.
  for(const name of Object.keys(results)) {
    const image=images[name];
    layer(name+'Result');
    const inset=12;
    const sourceWidth=image.width-2*inset;
    const h=image.height-2*inset;
    const scale=Math.min(1570/sourceWidth,1020/h);
    const w=sourceWidth*scale;
    ctx.drawImage(image,inset,inset,sourceWidth,h,877-w/2,585-h*scale/2,w,h*scale);
  }
  for (const name of ['outline','photo','mesh','semantic']) {
    layer(name);
    street();
  }
  prepareTransitions();
  layer('cameras');
  for(const station of stations) capture(station,1);
  layer('work');
  prepareSplats();
  layer('sparse');
  drawSplats(ctx,0);
  // Cache intermediate states so playback and scrubbing only blend two frames.
  splatFrames.push(layers.sparse);
  for(let i=1;i<=20;i++) {
    const frame=document.createElement('canvas');
    frame.width=width/2;
    frame.height=height/2;
    const target=frame.getContext('2d');
    const t=i/8;
    drawSplats(target,t,.5);
    if(t>.85) {
      // Flat road surfaces resolve first, fine foliage and vehicles last.
      for(let j=0;j<arrival.length;j++) {
        const delay=.85+.32*arrival[j];
        coverage.data[j*4+3]=255*ease((t-delay)/.86);
      }
      paint.putImageData(coverage,0,0);
      const detail=layers.work.getContext('2d');
      detail.clearRect(0,0,width,height);
      detail.drawImage(layers.photo,0,0,frame.width,frame.height);
      detail.globalCompositeOperation='destination-in';
      detail.drawImage(paintMask,0,0,frame.width,frame.height);
      detail.globalCompositeOperation='source-over';
      target.globalCompositeOperation='destination-out';
      target.globalAlpha=ease((t-1.98)/.62);
      target.fillRect(0,0,frame.width,frame.height);
      target.globalAlpha=1;
      target.globalCompositeOperation='source-over';
      target.drawImage(layers.work,0,0);
    }
    splatFrames.push(frame);
  }
  splatFrames.push(layers.photo);
  atlas.width=0;
  splats.length=0;
}

// A single colour per radial kernel, sampled without reading photo pixels.
// This also works when the standalone file is opened directly from disk.
function prepareSplats() {
  seed=238;
  atlas.width=columns*tile;
  const samples=[];
  const eastWall=project(19,15)[0];
  function sample(x,y,index) {
    const sx=index%columns*tile, sy=Math.floor(index/columns)*tile;
    samples.push({x,y,sx,sy});
    return {sx,sy};
  }
  for(let i=0;i<9000;i++) {
    const x=random()*width,y=random()*height;
    const k=4*(Math.floor(y/3)*paintMask.width+Math.floor(x/3));
    if(!coverage.data[k+3]) continue;
    const rgb=coverage.data[k]*65536+coverage.data[k+1]*256+coverage.data[k+2];
    const foliage=rgb===0x6b8e23, building=rgb===0x464646;
    const size=.7+.6*random();
    const angle=foliage ? random()*Math.PI :
      building && random()<.24 ? Math.PI/2 : (x>eastWall && building ? -1 : 1)*Math.PI/6;
    const dx=Math.cos(angle)*12*size,dy=Math.sin(angle)*12*size;
    const n=splats.length*3;
    splats.push({x,y,size,angle,dx,dy,tilt:random()-.5,
      delay:random()*.19,split:.73+random()*.64,prune:random()<.055,
      parent:sample(x,y,n),left:sample(x-dx,y-dy,n+1),right:sample(x+dx,y+dy,n+2)});
  }
  atlas.height=Math.ceil(samples.length/columns)*tile;
  const colors=atlas.getContext('2d');
  colors.imageSmoothingEnabled=false;
  for(const {x,y,sx,sy} of samples) {
    colors.drawImage(layers.photo,Math.floor(x),Math.floor(y),1,1,sx,sy,tile,tile);
  }
  colors.globalCompositeOperation='destination-in';
  colors.fillStyle=colors.createPattern(kernel,'repeat');
  colors.fillRect(0,0,atlas.width,atlas.height);
}
const kernel=document.createElement('canvas');
kernel.width=kernel.height=tile;
const brush=kernel.getContext('2d');
const gradient=brush.createRadialGradient(12,12,0,12,12,12);
gradient.addColorStop(0,'#000');
gradient.addColorStop(.45,'#000c');
gradient.addColorStop(1,'#0000');
brush.fillStyle=gradient;
brush.fillRect(0,0,tile,tile);

const directions=['front','front-right','back-right','back','back-left','front-left'];
const stations=[25,15,5,-5,-15,-25];
function capture(u,opacity) {
  const origin=project(u,1.8,2.5);
  ctx.save();
  ctx.globalAlpha=opacity;
  directions.forEach((key,i)=>{
    const angle=i*Math.PI/3;
    const dx=-Math.cos(angle),dy=Math.sin(angle);
    const center=project(u+dx*4,1.8+dy*4,2.5);
    const horizontal=[15.59*(dy-dx),9*(dy+dx)];
    // Tilt almost edge-on plates slightly towards the observer.
    if(Math.abs(horizontal[0])<12) horizontal[0]=Math.sign(horizontal[0])*12;
    if(horizontal[0]<0) { horizontal[0]*=-1;horizontal[1]*=-1; }
    const corner=(s,z)=>[center[0]+s*horizontal[0]*1.17,center[1]+s*horizontal[1]*1.17+z*16];
    const corners=[corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1)];
    for(const point of corners) line([origin,point],'#535c5890',1.1);
    const image=images[key];
    texture(image,[0,0,image.width,image.height],corners[0],corners[1],corners[3]);
    line([...corners,corners[0]],'#3c4745',1.25);
  });
  dot(...origin,4,rust);
  ctx.restore();
}
// Project travel onto the road axis, with a soft band for overlapping views.
function revealPoints(progress) {
  const work=layers.work.getContext('2d');
  const [x,y]=project(32-11.6*progress,7.5);
  const mask=work.createLinearGradient(x-45,y-78,x+45,y+78);
  mask.addColorStop(0,'transparent');
  mask.addColorStop(1,'black');
  work.clearRect(0,0,width,height);
  work.drawImage(layers.sparse,0,0);
  work.globalCompositeOperation='destination-in';
  work.fillStyle=mask;
  work.fillRect(0,0,width,height);
  work.globalCompositeOperation='source-over';
  show('work');
}

// The same SfM seeds grow, flatten and split in place. The two children
// inherit the parent's axis and settle on adjacent surface samples.
const splatFrames=[];
function drawSplats(target,t,scale=1) {
  function stamp(sprite,x,y,a,b,alpha) {
    if(alpha<=0) return;
    target.globalAlpha=alpha;
    target.setTransform(c*a*scale,s*a*scale,-s*b*scale,c*b*scale,x*scale,y*scale);
    target.drawImage(atlas,sprite.sx,sprite.sy,tile,tile,-1,-1,2,2);
  }
  let c,s;
  target.save();
  for(const p of splats) {
    const grow=ease((t-p.delay)/.61);
    const align=ease((t-p.delay)/1.32);
    const split=ease((t-p.split)/.54);
    const theta=p.angle+p.tilt*(1-align);
    c=Math.cos(theta);
    s=Math.sin(theta);
    const radius=p.size*(2.4+30*grow);
    const minor=radius*(1-.59*align);
    const opacity=1-.31*grow;
    if(p.prune) {
      stamp(p.parent,p.x,p.y,radius,minor,opacity*(1-split));
      continue;
    }
    stamp(p.parent,p.x,p.y,radius,minor,opacity*(1-.88*split));
    if(split>0) {
      const dx=p.dx*split,dy=p.dy*split;
      const a=radius*(.76-.22*split),b=minor*.84;
      stamp(p.left,p.x-dx,p.y-dy,a,b,.85*split);
      stamp(p.right,p.x+dx,p.y+dy,a,b,.85*split);
    }
  }
  target.restore();
}

function refineSplats(t) {
  if(t>=2.625) return show('photo');
  const frame=t*8;
  const index=Math.floor(frame);
  ctx.save();
  ctx.globalAlpha=1-(frame-index);
  ctx.drawImage(splatFrames[index],0,0,width,height);
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=frame-index;
  ctx.drawImage(splatFrames[index+1],0,0,width,height);
  ctx.restore();
}

function show(name,alpha=1) {
  if(alpha<=0) return;
  ctx.globalAlpha=clamp(alpha);
  ctx.drawImage(layers[name],0,0);
  ctx.globalAlpha=1;
}
// Use the flat semantic pass to schedule brush strokes independently of the
// photographs. Only the small timing mask changes during playback.
const paintMask=document.createElement('canvas');
const paint=paintMask.getContext('2d');
let arrival, coverage;
function prepareTransitions() {
  layer('edges');
  ctx.drawImage(layers.mesh,0,0);
  const edges=ctx.getImageData(0,0,width,height);
  const pixels=edges.data;
  // Isolate dark triangle strokes from the light shaded faces.
  for(let i=0;i<pixels.length;i+=4) {
    pixels[i+3]*=clamp((155-pixels[i+1])/32);
    pixels[i]=255;
    pixels[i+1]=111;
    pixels[i+2]=27;
  }
  ctx.putImageData(edges,0,0);

  const w=paintMask.width=width/3, h=paintMask.height=height/3;
  paint.imageSmoothingEnabled=false;
  paint.drawImage(layers.semantic,0,0,w,h);
  coverage=paint.getImageData(0,0,w,h);
  arrival=new Float32Array(w*h);
  const delays={road:0,walk:.33,building:.69,grass:1.04,vegetation:1.28,
    wall:1.53,pole:1.58,sign:1.65,car:1.83};
  const starts=new Map(Object.entries(delays).map(([key,t])=>[parseInt(classes[key].slice(1),16),t]));
  for(let i=0;i<arrival.length;i++) {
    const x=i%w,y=Math.floor(i/w),k=i*4;
    const rgb=coverage.data[k]*65536+coverage.data[k+1]*256+coverage.data[k+2];
    const across=(x/w+y/h)/2;
    const grain=.026*Math.sin(y*.34-x*.19)+.014*Math.sin(y*1.52-x*.86)+.009*random();
    // Antialiasing mixes neighbouring class colours along object edges.
    if(!starts.has(rgb)) {
      let best=Infinity, delay=0;
      for(const [key,value] of Object.entries(delays)) {
        const color=parseInt(classes[key].slice(1),16);
        const distance=(coverage.data[k]-(color>>16))**2+
          (coverage.data[k+1]-((color>>8)&255))**2+(coverage.data[k+2]-(color&255))**2;
        if(distance<best) { best=distance; delay=value; }
      }
      starts.set(rgb,delay);
    }
    arrival[i]=starts.get(rgb)+.87*(1-across)+grain;
  }
}

// Complementary masks remove the previous silhouette even where the new
// tree crowns leave transparent gaps.
function maskedPass(name,mask,operation) {
  const work=layers.work.getContext('2d');
  work.clearRect(0,0,width,height);
  work.drawImage(layers[name],0,0);
  work.globalCompositeOperation=operation;
  if(mask===paintMask) work.drawImage(mask,0,0,width,height);
  else {
    work.fillStyle=mask;
    work.fillRect(0,0,width,height);
  }
  work.globalCompositeOperation='source-over';
  show('work');
}
function revealSurface(from,to,mask) {
  maskedPass(from,mask,'destination-out');
  ctx.globalCompositeOperation='lighter';
  maskedPass(to,mask,'destination-in');
  ctx.globalCompositeOperation='source-over';
}
function triangulate(t) {
  if(t>=2.65) return show('mesh');
  const [x,y]=project(53-116*ease(t/2.65),7.5);
  const work=layers.work.getContext('2d');
  const fill=work.createLinearGradient(x-38,y-66,x+38,y+66);
  fill.addColorStop(0,'transparent');
  fill.addColorStop(1,'black');
  revealSurface('photo','mesh',fill);
  // A wider band traces orange triangles ahead of the shaded mesh.
  const trace=work.createLinearGradient(x-116,y-201,x+58,y+100);
  trace.addColorStop(0,'transparent');
  trace.addColorStop(.24,'black');
  trace.addColorStop(.65,'black');
  trace.addColorStop(1,'transparent');
  maskedPass('edges',trace,'destination-in');
}
function paintClasses(t) {
  if(t>=2.9) return show('semantic');
  for(let i=0;i<arrival.length;i++) {
    coverage.data[i*4+3]=255*ease((t-arrival[i])/.16);
  }
  paint.putImageData(coverage,0,0);
  revealSurface('mesh','semantic',paintMask);
}
// Reproject the same 3D surfaces for each view. Limit yaw to the visible
// facade quadrant, keeping the roadside entrance in view throughout.
function comparison(t) {
  ctx.setTransform(1,0,0,1,0,0);
  const enter = ease(t / 1.1);
  const orbit = clamp((t-1.1)/7.2);
  yaw = Math.PI/4 + .49*Math.sin(2*Math.PI*orbit);
  const narrow = !embedded && canvas.clientWidth<760;
  const factor = Math.min(canvas.width/3380,canvas.height/2650);
  const cx = canvas.width/2, cy = canvas.height/2;
  const views = [['photo',0,-650,'Gaussian splatting'],['mesh',-820,585,'Geometry'],['semantic',820,585,'Semantics']];
  for (const [index,[name,x,y,label]] of views.entries()) {
    ctx.save();
    const original = Math.min(canvas.width/width,canvas.height/(height+(narrow?190:0)));
    const scale = name==='semantic' ? original*(1-enter)+factor*enter : factor*enter;
    const shift = name==='semantic' ? (1-enter)*original : 0;
    ctx.setTransform(scale,0,0,scale,cx+x*factor*enter+37*shift,cy+y*factor*enter+(narrow?60:0)*shift);
    ctx.translate(-877,-540);
    mode=name;
    seed=891;
    if (scale>.001) {
      // After the orbit, sweep through each pair in reading order.
      const reveal=ease((t-8.5-index*.22)/1.35);
      if(reveal===1) show(name+'Result');
      else if(reveal>0) {
        const edge=-340+2360*reveal;
        const mask=layers.work.getContext('2d').createLinearGradient(edge-170,485,edge+170,595);
        mask.addColorStop(0,'black');
        mask.addColorStop(1,'transparent');
        revealSurface(name,name+'Result',mask);
      } else if(orbit===0 || orbit===1) show(name);
      else street();
      if(name==='semantic' && enter<1) show('cameras',1-ease(t/.5));
    }
    ctx.restore();
    if (enter===1) {
      ctx.fillStyle='#525952';
      ctx.textAlign='center';
      ctx.font='600 '+(Math.max(10,Math.min(14,canvas.clientWidth/85))*canvas.width/canvas.clientWidth)+'px "DM Sans",sans-serif';
      ctx.fillText(label,cx+x*factor,cy+(y-530)*factor);
    }
  }
  ctx.textAlign="left";
  yaw=Math.PI/4;
}
const duration=Number(scrub.max);
const stages=['Data acquisition','Structure from Motion','Gaussian splatting','Wireframe mesh','Semantic segmentation','Digital twin','Reconstruction results'];
function render(ms) {
  const t=ms/1000;
  ctx=screenContext;
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const narrow=!embedded && canvas.clientWidth<760;
  const scale=Math.min(canvas.width/width,canvas.height/(height+(narrow?190:0)));
  ctx.setTransform(scale,0,0,scale,(canvas.width-width*scale)/2,(canvas.height-height*scale)/2+(narrow?60:0)*scale);
  const phase=t>=23.5 ? 6 : Math.min(5,Math.floor(t/3));
  document.querySelector('.caption').hidden = t>=15;
  mode='photo';
  if(stage.textContent!==stages[phase]) stage.textContent=stages[phase];
  const clock=String(Math.floor(t)).padStart(2,'0')+' / '+duration/1000+' s';
  if(time.textContent!==clock) time.textContent=clock;
  scrub.value=ms;
  if(t<6) {
    show('outline',1-.84*ease((t-3)/2));
    const u=32-64*clamp(t/3);
    const progress=(t-3)/.43;
    if(t>3) revealPoints(progress);
    line([project(31,1.8,.18),project(u,1.8,.18)],'rgba(188,96,61,'+.65*(1-ease(progress/6))+')',2);
    if(t<3) {
      ctx.save();
      ctx.globalAlpha=ease(t/.18)*ease((3-t)/.18);
      ctx.translate(...project(u,1.8,0));
      ctx.scale(1.62,1.62);
      ctx.translate(...project(u,1.8,0).map(x=>-x));
      acquisitionEV6(u,1.8);
      ctx.restore();
    }
    stations.forEach((station,index)=>{
      const local=progress-index;
      if(station<=u) return;
      if(local>0 && local<1.35) {
        const strength=Math.sin(local/1.35*Math.PI);
        for(let i=0;i<16;i++) {
          const target=project(station+Math.sin(i*17)*6,i%3===0?-5:15,i%3===0?1:1+i%8);
          line([project(station,1.8,2.5),target],'rgba(188,96,61,'+.45*strength+')',1);
          dot(...target,2.8,'rgba(188,96,61,'+strength+')');
        }
      }
      if(t<3) capture(station,ease((station-u)/2.5));
    });
  } else if(t<9) {
    show('outline',.16*(1-ease(t-6)));
    refineSplats(t-6);
  } else if(t<12) {
    triangulate(t-9);
  } else if(t<15) {
    paintClasses(t-12);
  } else {
    comparison(t-15);
    if (playing && ms>duration-500) {
      ctx.setTransform(1,0,0,1,0,0);
      ctx.fillStyle=paper;
      ctx.globalAlpha=ease((ms-duration+500)/500);
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.globalAlpha=1;
    }
  }
  if(t>=3 && t<15) show('cameras');
}
let elapsed=0, last=0, frame=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let playing=!reduced.matches, inView=!embedded;
function resize() {
  const ratio=Math.min(devicePixelRatio,2);
  canvas.width=Math.round(canvas.clientWidth*ratio);
  canvas.height=Math.round(canvas.clientHeight*ratio);
  render(elapsed);
}
function tick(now) {
  if(last) elapsed=(elapsed+now-last)%duration;
  last=now;
  render(elapsed);
  frame=requestAnimationFrame(tick);
}
function playback() {
  cancelAnimationFrame(frame);
  play.classList.toggle('is-paused', !playing);
  play.setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
  last=0;
  if(playing && inView && !document.hidden) frame=requestAnimationFrame(tick);
}
async function start() {
  const sources={};
  for(const [key,file] of Object.entries(results)) sources[key]='../assets/thesis/'+file+'.webp';
  for(const key of directions) sources[key]='../assets/thesis/'+key+'.webp';
  await Promise.all(Object.entries(sources).map(async ([key,url])=>{
    const image=new Image();
    await new Promise((resolve,reject)=>{
      image.onload=resolve;
      image.onerror=reject;
      image.src=url;
    });
    images[key]=image;
  }));
  await document.fonts.load('600 18px "DM Sans"').catch(()=>{});
  buildLayers();
  if(reduced.matches) elapsed=8500;
  resize();
  playback();
  if(embedded) {
    new IntersectionObserver(([entry])=>{
      inView=entry.isIntersecting;
      playback();
    }).observe(canvas);
  }
  play.disabled = scrub.disabled = false;
  play.onclick = () => {
    playing = !playing;
    if (playing && elapsed >= duration) elapsed = 0;
    playback();
  };
  scrub.oninput=()=>{
    playing=false;
    playback();
    elapsed=Number(scrub.value);
    render(elapsed);
  };
  addEventListener('resize',resize);
  document.addEventListener('visibilitychange',playback);
  reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;playback();}});
}
start().catch(error=>{stage.textContent='Scene could not load';console.error(error);});
