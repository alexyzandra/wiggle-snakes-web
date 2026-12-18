// Mouth anchors are local to each painted pose and follow its mirror and tilt.
// Talking (lipsync.js, s.talk): round lips for o/u, wide for i/e, a teeth slit for s/f; eating (chomp, biteReach) wins.
function paintedBite(ctx,s,x,y,width,tilt=0){
  const bite=Math.max(s.biteReach||0, Math.min(1,s.chomp*1.6)), talk=bite>.04?0:(s.talk||0)*.85;
  const open=Math.max(bite,talk);
  if(open<.04)return;
  const r=talk?(s.talkRound||0):0, w=talk?(s.talkWide||0):0, z=talk?(s.talkHiss||0):0;
  const wide=1-.32*r+.14*w, tall=talk?(1+.32*r-.3*w):1;
  ctx.save();ctx.translate(x,y);ctx.rotate(tilt);
  ctx.scale(width*wide/2,width*open*tall*.52);
  const wash=ctx.createLinearGradient(0,-.3,0,1.25);
  wash.addColorStop(0,'#36263c');wash.addColorStop(1,'#92394c');
  ctx.fillStyle=wash;ctx.beginPath();
  ctx.moveTo(-1,-.1);ctx.quadraticCurveTo(-.1,-.55,1,-.12);
  ctx.bezierCurveTo(.94,1.62,-.87,1.65,-1,-.1);
  ctx.fill();ctx.clip();
  ctx.fillStyle='#f18b87';ctx.beginPath();ctx.ellipse(-.08,1.07,.68,.42,-.1,0,Math.PI*2);ctx.fill();
  if(z>.2){ctx.globalAlpha=Math.min(1,z*1.4);ctx.fillStyle='#fff8ec';ctx.beginPath();ctx.ellipse(0,-.02,.82,.3,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
  ctx.restore();
}
// Motion study: starter and tray snakes use the same trail and collision data as usual.
const paintStudy = !CLASSIC && new URLSearchParams(location.search).get('motion') !== 'off';
const flowingPaint = new URLSearchParams(location.search).get('paint') !== 'previous';
// Round off sharp sample joints for drawing only. Never move the collision trail.
function paintedSpine(points){
  return points.map((p,i)=>{
    const a=points[i-1], b=points[i+1];
    if(!a || !b || p.under || a.under || b.under)return p;
    return Object.assign({},p,{x:p.x+.2*(a.x+b.x-2*p.x),y:p.y+.2*(a.y+b.y-2*p.y)});
  });
}
function turnFace(s,angle){
  const x=Math.cos(angle),y=Math.sin(angle);
  if(!s.view)s.view={x,y,last:time,side:x<0?-1:1,turn:0};
  const state=s.view,dt=Math.min(.08,Math.max(0,time-state.last));
  state.last=time;
  const follow=1-Math.exp(-13*dt);
  state.x+=(x-state.x)*follow;
  state.y+=(y-state.y)*follow;
  if(state.x*state.side<-.28 && !state.turn)state.turn=.18;
  if(state.turn>0){
    const before=state.turn;
    state.turn=Math.max(0,state.turn-dt);
    if(before>.09 && state.turn<=.09)state.side*=-1;
  }
  return state;
}
const watercolorSkins = ['green','blue'].map(color => {
  const head = new Image(), body = new Image();
  const skin = {head,color};
  body.onload = () => {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 192;
    const c = tile.getContext('2d');
    c.drawImage(body,0,0,192,192);
    skin.pixels = c.getImageData(0,0,192,192).data;
  };
  // Share the leaf-free silhouette. Tint only the blue pigment, preserving eyes and blush.
  if(color==='green') head.onload=()=>{
    const face=document.createElement('canvas');
    face.width=head.width; face.height=head.height;
    const c=face.getContext('2d');
    c.drawImage(head,0,0);
    const pixels=c.getImageData(0,0,face.width,face.height), d=pixels.data;
    for(let i=0;i<d.length;i+=4){
      const pigment=Math.max(0,Math.min(d[i+1],d[i+2])-d[i]);
      d[i]+=pigment*.63;
      d[i+1]+=pigment*.08;
      d[i+2]-=pigment*.85;
    }
    c.putImageData(pixels,0,0);
    skin.face=face;
  };
  head.src = 'blue-head.png';
  body.src = color+'-body.png';
  return skin;
});
// Fade only the back of the head where it actually overlaps the painted neck.
const portrait=document.createElement('canvas');
portrait.width=portrait.height=160;
const brush=portrait.getContext('2d');
function paintFace(skin,p,q,R,height,face,turn,tilt,s){
  if(R<=0)return; const scale=72/R;
  brush.setTransform(1,0,0,1,0,0);
  brush.clearRect(0,0,160,160);
  brush.save();brush.translate(80,80);
  brush.scale(face.side*(1-.12*turn),1+.035*turn);
  brush.rotate(tilt);
  brush.drawImage(skin.face||skin.head,-72,-height*scale/2,144,height*scale);
  paintedBite(brush,s,32,25,34,-.16);
  brush.restore();
  const angle=Math.atan2(q.y-p.y,q.x-p.x);
  const blend=brush.createLinearGradient(80,80,80+72*Math.cos(angle),80+72*Math.sin(angle));
  blend.addColorStop(0,'#0000');blend.addColorStop(.42,'#0000');blend.addColorStop(.86,'#000e');
  brush.globalCompositeOperation='destination-out';
  // Limit feathering to the width of the neck, including vertical turns.
  brush.globalAlpha=.95;
  brush.save();
  brush.translate(80,80);brush.rotate(angle);
  brush.beginPath();brush.ellipse(60,0,55,36,0,0,Math.PI*2);
  brush.clip();
  brush.rotate(-angle);brush.translate(-80,-80);
  brush.fillStyle=blend;brush.fillRect(0,0,160,160);
  brush.restore();brush.globalAlpha=1;brush.globalCompositeOperation='source-over';
  const extent=80/scale;
  cx.drawImage(portrait,-extent,-extent,2*extent,2*extent);
}
const ribbonCanvas = document.createElement('canvas');
const ribbonCtx = ribbonCanvas.getContext('2d');
let ribbonBuffer, nearest;
const rainbowWash=Array.from({length:360},(_,h)=>[0,4,2].map(offset=>{
  const k=(offset+h/60)%6;
  return 158-87*Math.max(-1,Math.min(k,4-k,1));
}));
function studioPattern(s,u,v){
  const colors=s.customPaint;
  switch(patAt(s,u)){
    case 0:return colors[Math.floor((u+1)/3)%2];
    case 1:return colors[((u%4-2)*.6)**2+(v-(Math.floor(u/4)%2?.28:-.28))**2<.19?1:0];
    case 2:return colors[Math.floor(u/2)%3];
    default:return rainbowWash[(Math.floor(u*16-time*90+s.id*50)%360+360)%360];
  }
}
function drawWatercolor(s,P){
  const skin = s.skin;
  if (!paintStudy || !(skin && skin.pixels) || !skin.head.naturalWidth) return false;
  const study=(angleStudy||s.customPaint) && flowingPaint && studyArt.ink && studyArt[skin.color];
  if(flowingPaint){
    P=paintedSpine(paintedSpine(P));
    for(let i=0;i<P.length;i++){
      const p=P[i];
      const t=i/(P.length-1);
      const taper=study ? (.76+.14*Math.sin(t*Math.PI))*(1-.82*t**2.5)/(1-.66*t**1.5) : .86+.13*Math.exp(-i*.34);
      P[i]=Object.assign({},p,{r:p.r*taper});
    }
  }
  const visible = P.filter(p=>!p.under);
  if (!visible.length) return true;
  const left=Math.floor(Math.min(...visible.map(p=>p.x-p.r)))-2;
  const top=Math.floor(Math.min(...visible.map(p=>p.y-p.r)))-2;
  const w=Math.ceil(Math.max(...visible.map(p=>p.x+p.r)))-left+2;
  const h=Math.ceil(Math.max(...visible.map(p=>p.y+p.r)))-top+2;
  if (!ribbonBuffer || ribbonCanvas.width<w || ribbonCanvas.height<h){
    ribbonCanvas.width=Math.max(ribbonCanvas.width,Math.ceil(w/64)*64);
    ribbonCanvas.height=Math.max(ribbonCanvas.height,Math.ceil(h/64)*64);
    ribbonBuffer=ribbonCtx.createImageData(ribbonCanvas.width,ribbonCanvas.height);
    nearest=new Float32Array(ribbonCanvas.width*ribbonCanvas.height);
  }
  const stride=ribbonCanvas.width, data=ribbonBuffer.data, ink=study?studyArt.ink:skin.pixels;
  nearest.fill(2,0,h*stride);
  data.fill(0,0,h*stride*4);
  // Project each pixel onto the nearest tapered stretch of trail. Pigment coordinates
  // follow the animal from nose to tail, even when its speed changes.
  for(let j=P.length-1;j>0;j--){
    const a=P[j-1],b=P[j];
    if(a.under || b.under)continue;
    const dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy;
    if(len2<.001)continue;
    const inv=1/Math.sqrt(len2), pad=Math.max(a.r,b.r)+1;
    const x0=Math.max(0,Math.floor(Math.min(a.x,b.x)-left-pad));
    const y0=Math.max(0,Math.floor(Math.min(a.y,b.y)-top-pad));
    const x1=Math.min(w,Math.ceil(Math.max(a.x,b.x)-left+pad));
    const y1=Math.min(h,Math.ceil(Math.max(a.y,b.y)-top+pad));
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const X=x+left-a.x+.5,Y=y+top-a.y+.5;
      const t=Math.min(1,Math.max(0,(X*dx+Y*dy)/len2));
      const r=a.r+(b.r-a.r)*t;
      const d2=(X-dx*t)**2+(Y-dy*t)**2, k=y*stride+x;
      if(d2>(r+.6)**2 || d2>=nearest[k]*r*r)continue;
      nearest[k]=d2/(r*r);
      const v=Math.max(-1,Math.min(1,(Y*dx-X*dy)*inv/r));
      const u=Math.abs(((j-1+t)/8)%2-1);
      const depth=(Y-dy*t)/r;
      const tx=study?12+356*(j-1+t)/(P.length-1):36+119*u;
      const ty=study?(skin.color==='green'?96:0)+Math.max(1,Math.min(93,43+43*v)):96+49*v;
      const row=study?384:192;
      const ix=Math.floor(tx),iy=Math.floor(ty),idx=4*(ix+row*iy);
      if(flowingPaint){
        // Interpolate the painted swatch; deepen the lower rim and pool pigment
        // in uneven bands attached to the trail instead of the screen.
        const fx=tx-ix,fy=ty-iy;

        const pigment=ink[idx+1]/255;
        const shade=study ? 1.01-.105*nearest[k]**2 : 1.018-.065*depth-.19*nearest[k]**2-.09*(1-pigment);
        for(let c=0;c<3;c++){
          const m=idx+c;
          const hi=ink[m]+fx*(ink[m+4]-ink[m]);
          const lo=ink[m+4*row]+fx*(ink[m+4*row+4]-ink[m+4*row]);
          const tint=study ? 0 : skin.color==='green' ? (c===0?-23:c===1?-6:22) : (c===0?-20:c===1?-5:0);
          const color=(hi+(lo-hi)*fy+tint)*shade;
          data[4*k+c]=study ? color : color+(color-175)*.13;
        }
        if(study && s.customPaint)tintWash(data,4*k,studioPattern(s,j-1+t,v),1);
      }else{
        for(let c=0;c<3;c++)data[4*k+c]=ink[idx+c]*(1-.14*nearest[k]**2);
      }
      data[4*k+3]=255*(r+.5-Math.sqrt(d2));
    }
  }
  ribbonCtx.putImageData(ribbonBuffer,0,0,0,0,w,h);
  cx.drawImage(ribbonCanvas,0,0,w,h,left,top,w,h);
  if(!P[0].under){
    const p=P[0], q=P[1]||p;
    const neck=Math.atan2(p.y-q.y,p.x-q.x), angle=neck-(s.faceTwist||0); // face: steadied heading; neck: real body line
    if(Math.abs(Math.cos(angle))>.24 || !s.faceSide)s.faceSide=Math.cos(angle)<0?-1:1;
    const R=p.r*1.56*(1+s.chomp*.09);
    const height=2*R*skin.head.height/skin.head.width;
    cx.save();
    cx.translate(p.x,p.y);
    if(flowingPaint){
      const face=turnFace(s,angle);
      const turn=Math.sin(Math.PI*face.turn/.18);
      if(study)studyHead(s,face,R*1.22,skin.color,neck);
      else paintFace(skin,p,q,R,height,face,turn,.62*face.y+.1*s.giggle*Math.sin(time*28),s);
    }else{
    cx.scale(s.faceSide,1);
    cx.rotate(.54*Math.sin(angle)+.1*s.giggle*Math.sin(time*28));
    cx.drawImage(skin.face || skin.head,-R,-.5*height,2*R,height);
    paintedBite(cx,s,.45*R,.23*height,.47*R,-.16);
    }
    cx.restore();
  }
  return true;
}
