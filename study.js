const angleStudy=new URLSearchParams(location.search).get('study')==='angles';
const studyArt={};
if(new URLSearchParams(location.search).get('motion')!=='off'){
  const poses=new Image();
  poses.onload=()=>{
    const pigmentSheet=new Image();
    pigmentSheet.onload=()=>{studyArt.ink=sampleSkin(pigmentSheet);};
    pigmentSheet.src='skin-source.png';
    for(const color of ['blue','green']){
      const sheet=document.createElement('canvas');
      sheet.width=768;sheet.height=768;
      const c=sheet.getContext('2d');
      c.drawImage(poses,0,0,1536,1536,0,0,768,768);
      const pixels=c.getImageData(0,0,768,768),d=pixels.data;
      for(let i=0;i<d.length;i+=4){
        const pigment=Math.max(0,Math.min(d[i+1],d[i+2])-d[i]);
        if(d[i]>238&&d[i+1]>238&&d[i+2]>238 && i%1024/4<58)d[i+3]*=.22;
        if(color==='green'){
          d[i]+=pigment*.74; d[i+1]+=pigment*.04; d[i+2]-=pigment*.91;
        }
      }
      c.putImageData(pixels,0,0);studyArt[color]=sheet;
    }
  };
  poses.src='angles.png';
}
// Compose the back from unmarked cheek washes and the dotted crown on the
// same pose sheet. The pale underside samples the chin, including its grain.
function sampleSkin(poses){
  const tile=document.createElement('canvas');
  tile.width=tile.height=512;
  const ctx=tile.getContext('2d');
  ctx.drawImage(poses,0,0,1024,1024,0,0,512,512);
  const src=ctx.getImageData(0,0,512,512).data;
  const ink=new Uint8ClampedArray(384*192*4);
  const patch=(x,y)=>4*(Math.round(x)+512*Math.round(y));
  for(let x=0;x<384;x++)for(let y=0;y<96;y++){
    const offset=4*(x+384*y);
    const wave=Math.sin(.067*x)+.52*Math.cos(.155*x);
    const v=y/95;
    // Alternate two overlapping samples of the side view. Both axes use
    // body-local distances so the grain keeps its scale on vertical runs.
    const v1=350+y*.60+wave*2;
    const u1=49+(x%92);
    const u2=49+((x+46)%92);
    const back=patch(u1,v1);
    const alt=patch(190-u2,353+y*.56-wave);
    const fade=.5-.5*Math.cos(2*Math.PI*x/92);
    const jaw=patch(128+Math.abs((x%140)-70)-35,174+(y-70)*.56+wave);
    const belly=Math.max(0,Math.min(1,(v-.63)*4+.12*wave));
    for(let c=0;c<3;c++){
      const wash=src[back+c]*fade+src[alt+c]*(1-fade);
      ink[offset+c]=wash*(1-belly)+src[jaw+c]*belly;
    }
    ink[offset+3]=255;
    const green=offset+384*96*4;
    const pigment=Math.max(0,Math.min(ink[offset+1],ink[offset+2])-ink[offset]);
    ink[green]=ink[offset]+pigment*.74;
    ink[green+1]=ink[offset+1]+pigment*.04;
    ink[green+2]=ink[offset+2]-pigment*.91;
    ink[green+3]=255;
  }
  return ink;
}
// Keep the original paper grain and shade the same pigment on cheek and trail.
const studioFaces=new Map();
function studioRGB(hex){
  const n=parseInt(hex.slice(1),16);
  return [n>>16,(n>>8)&255,n&255];
}
function useStudioPaint(s){
  s.skin=watercolorSkins[1];
  s.customPaint=[s.pal.a,s.pal.b,s.pal.c].map(studioRGB);
}
function tintWash(d,i,rgb,amount){
  const light=(d[i]+d[i+1]+d[i+2])/3;
  const density=Math.min(1,Math.max(0,(245-light)/135));
  for(let c=0;c<3;c++){
    const target=249-(249-(rgb[c]*.84+18))*density+Math.min(0,light-110)*.76;
    d[i+c]+=(target-d[i+c])*amount;
  }
}
function studioFace(s){
  if(studioFaces.has(s.pal.a))return studioFaces.get(s.pal.a);
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=768;
  const ctx=sheet.getContext('2d');
  ctx.drawImage(studyArt.blue,0,0);
  const pixels=ctx.getImageData(0,0,768,768),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
    const pigment=Math.min(d[i+1],d[i+2])-d[i];
    if(pigment>0)tintWash(d,i,s.customPaint[0],Math.max(0,Math.min(1,pigment/22,(d[i+1]-47)/42)));
  }
  ctx.putImageData(pixels,0,0);
  studioFaces.set(s.pal.a,sheet);
  return sheet;
}
const eyeAnchors=[[[-35,-2,16],[35,-2,16]],[[-24,-2,16],[44,-2,13]],[[-5,4,17],[48,-3,9]]];
function studioEyes(style,pose,blink){
  if(style==='normal')return;
  const eyes=eyeAnchors[pose];
  brush.lineCap='round';brush.lineWidth=4;brush.strokeStyle='#282739';
  // Painted sunglasses (ic-glasses.png) over both eyes when the face looks at us or turns a little.
  const shades=style==='cool' && pose<2 && iconImage('glasses');
  if(shades && shades.complete && shades.naturalWidth){
    const [a,b]=eyes, w=(b[0]-a[0])+a[2]+b[2]+16, h=w*shades.naturalHeight/shades.naturalWidth;
    brush.drawImage(shades,(a[0]+b[0])/2-w/2,(a[1]+b[1])/2-h/2-1,w,h);
    return;
  }
  if(style==='cool'){
    brush.beginPath();brush.moveTo(eyes[0][0],eyes[0][1]-5);brush.lineTo(eyes[1][0],eyes[1][1]-5);brush.stroke();
  }
  for(const [x,y,r] of eyes){
    if(style==='cool'){
      brush.fillStyle='#25283c';brush.beginPath();brush.ellipse(x,y,r+2,19,0,0,Math.PI*2);brush.fill();
      brush.strokeStyle='#accce0';brush.beginPath();brush.moveTo(x-r*.5,y-3);brush.lineTo(x,y-11);brush.stroke();
    }else{
      const top=y-14+blink*7;
      for(let j=-1;j<=1;j++){
        brush.beginPath();brush.moveTo(x+j*r*.52,top+2*j*j);brush.lineTo(x+j*r*.78,top-7+3*j*j);brush.stroke();
      }
    }
  }
}
function studyHead(s,face,R,color,angle){
  const yaw=Math.abs(face.x);
  const prev=face.pose || 0;
  const pose=yaw>(prev===2?.55:.67)?2:yaw>(prev===0?.24:.16)?1:0;
  face.pose=pose;
  const blink=s.sleep?2:s.blink<=0?0:s.blink>.107||s.blink<.042?1:2;
  const size=R*(pose===2?2.75:2.54);
  if(R<=0)return;
  brush.clearRect(0,0,160,160);
  brush.save();
  brush.translate(80,80);
  brush.scale(face.x<0&&pose!==0?-1:1,1);
  brush.rotate((pose===0?0:face.y*(pose===1?.17:.32))+.07*s.giggle*Math.sin(time*27));
  brush.drawImage(s.customPaint?studioFace(s):studyArt[color],256*pose,256*blink,256,256,-80,-80,160,160);
  if(s.customPaint)studioEyes(s.eyes,pose,blink);
  paintedBite(brush,s,[0,16,35][pose],[17,16,19][pose],pose===2?25:28,pose===2?-.15:0);
  brush.restore();
  brush.save();
  brush.translate(80,80);brush.rotate(angle+Math.PI);
  const wash=brush.createRadialGradient(53,0,3,53,0,26);
  wash.addColorStop(0,'#000d');wash.addColorStop(1,'#0000');
  brush.globalCompositeOperation='destination-out';
  brush.fillStyle=wash;brush.fillRect(24,-30,60,60);
  brush.restore();
  cx.drawImage(portrait,-size/2,-size/2,size,size);
  if(s.customPaint)drawHat(s,0,-size*(pose===2?.21:.27),size*.31);
}
