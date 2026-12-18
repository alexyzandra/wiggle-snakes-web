/* Paint once at layout time to cache the landscape. */
const cloudPaint = document.createElement('canvas');
const sceneryPaper = document.createElement('canvas');
const meadow = document.createElement('canvas');
function paintLandscape() {
  let seed = 839;
  const rand = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296;
  const jitter = () => rand()+rand()-1;
  meadow.width = W;
  meadow.height = H;
  const b = meadow.getContext('2d');
  const wash=washBrush(rand);
  cloudPaint.width=200; cloudPaint.height=120;
  const cloud=cloudPaint.getContext('2d');
  for(const [x,y,w,h] of [[100,71,66,20],[60,62,28,21],[92,47,32,30],[130,53,25,21],[150,69,26,14]])
    wash(cloud,x,y,w,h,'#fffdf5',1.25,9);
  const top=H*.36;
  b.fillStyle='#fffae9'; b.fillRect(0,0,W,H);
  for(let i=0;i<65;i++) wash(b,rand()*W,rand()*top,180*S,68*S,i%3?'#63b6ce':'#698ec1',.17);
  for(let layer=0;layer<3;layer++){
    b.save(); b.beginPath(); b.moveTo(0,H);
    for(let x=0;x<=W+2;x+=2)
      b.lineTo(x,top+S*(layer*34-49+32*Math.sin(x/W*9+layer*2)+4*Math.cos(x*.052)+jitter()*5));
    b.lineTo(W,H); b.clip();
    b.globalAlpha=.78; b.fillStyle=['#a2c9b0','#cada89','#c9da94'][layer]; b.fillRect(0,0,W,H);
    for(let i=0;i<95;i++) wash(b,W*rand(),top-80*S+rand()*(H-top+80*S),S*(60+rand()*170),S*(24+rand()*65),['#388b7d','#fff4a3','#568b42','#fffce0'][i%4],.23);
    b.restore();
  }
  for(let i=0;i<160;i++){
    const x=rand()*W,y=top+rand()*(H-top);
    if(x>W*.12 && x<W*.88 && y<H*.89) continue;
    wash(b,x,y,24*S,35*S,rand()<.5?'#25766c':'#789832',.29,3);
    for(let j=0;j<8;j++){
      b.fillStyle=['#fffcde','#e6a04b','#528459'][j%3];
      b.beginPath(); b.arc(x+jitter()*32*S,y+jitter()*35*S,rand()*3*S,0,TAU); b.fill();
    }
  }

  // Cache paper separately so it covers moving clouds but never the play pieces.
  sceneryPaper.width=W;
  sceneryPaper.height=H;
  const p=sceneryPaper.getContext('2d');
  const grain=p.createImageData(W,H);
  const pixels=grain.data;
  for(let i=0;i<pixels.length;i+=4){
    const v=jitter();
    pixels[i]=v>0?255:69;
    pixels[i+1]=v>0?248:46;
    pixels[i+2]=v>0?219:29;
    pixels[i+3]=v>0?65*v:-44*v;
  }
  p.putImageData(grain,0,0);
  for(let i=0;i<240;i++) wash(p,rand()*W,rand()*H,rand()*92*S,rand()*60*S,i%3?'#fffae8':'#573541',.064,3);
}

function washBrush(rand){
  const jitter=()=>rand()+rand()-1;
  // Successive wet edges share a silhouette but dry at different distances.
  function wash(ctx,x,y,w,h,color,opacity,layers=5){
    const edge = Array.from({length:18},()=>1+jitter()*.26);
    ctx.fillStyle=ctx.strokeStyle=color;
    for(let k=0;k<layers;k++){
      ctx.beginPath();
      for(let i=0;i<180;i++){
        const a=TAU*i/180, j=Math.floor(i/10), t=i%10/10;
        const r=edge[j]*(1-t)+edge[(j+1)%18]*t+jitter()*.055+k*.035;
        ctx.lineTo(x+w*r*Math.cos(a),y+h*r*Math.sin(a));
      }
      ctx.closePath(); ctx.globalAlpha=opacity/layers; ctx.fill();
      ctx.globalAlpha=opacity*.18; ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  return wash;
}

// Reuse the meadow brush. Dry the pigment once so it stays still under moving icons.
const gardenTiles = {};
function gardenTile(key,w,h,draw){
  if(gardenTiles[key])return gardenTiles[key];
  const tile=document.createElement('canvas');
  tile.width=w;tile.height=h;
  let state=417;
  const random=()=> (state=Math.imul(state,1664525)+1013904223>>>0)/4294967296;
  const ctx=tile.getContext('2d');
  draw(ctx,washBrush(random),random);
  const pixels=ctx.getImageData(0,0,w,h), d=pixels.data;
  for(let i=0;i<d.length;i+=4){
    const grain=(random()-.5)*24;
    for(let j=0;j<3;j++)d[i+j]+=grain;
  }
  ctx.putImageData(pixels,0,0);
  return gardenTiles[key]=tile;
}
function gardenDab(key,x,y,w,h){
  const tile=gardenTile(key,240,240,(c,wash)=>{
    const rim={path:'#ca8535',free:'#de746b',locked:'#748479',cream:'#fffbed',light:'#ffed87'}[key];
    wash(c,120,120,88,86,rim,2.6,8);
    if(key==='cream'||key==='light')return;
    wash(c,120,117,78,77,key==='locked'?'#e1e4d7':'#fff7d8',3.4,10);
    wash(c,109,93,61,53,'#fffef3',1.4,7);
  });
  cx.drawImage(tile,x-w*.63,y-h*.63,w*1.26,h*1.26);
}
function riverWash(st){
  const top=gTop()-18*S, h=H-top, w=st.x1-st.x0;
  const tile=gardenTile('water',320,1280,(c,wash,rand)=>{
    for(let y=26;y<1360;y+=18){
      const x=160+9*Math.sin(y*.022)+4*Math.sin(y*.071);
      for(const sign of [-1,1]){
        wash(c,x+sign*104,y,28,44,rand()<.5?'#869952':'#497e59',.68);
        wash(c,x+sign*118,y,18,29,'#d9da7d',.55);
      }
      wash(c,x,y,100,57,'#3189a7',1.22);
      wash(c,x-5,y,79,46,rand()<.5?'#7ad9d2':'#8ad0ee',1.18);
      wash(c,x+rand()*120-60,y,24,28,'#e0ffed',.34);
    }
    const fade=c.createLinearGradient(0,0,0,104);
    fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
    c.globalCompositeOperation='destination-in';c.fillStyle=fade;c.fillRect(0,0,320,1280);
  });
  cx.drawImage(tile,st.x0-w*.3,top,w*1.6,h);
  cx.save();
  for(let i=0;i<16;i++){
    const t=(i*.619+time*48*S/h)%1;
    cx.globalAlpha=.72*Math.sin(Math.PI*t);
    gardenDab('cream',st.x0+w*(.2+(i*.37)%.6),top+h*t,16*S,3*S);
  }
  cx.restore();
}
