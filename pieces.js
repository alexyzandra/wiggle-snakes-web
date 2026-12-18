const flowerArt=['pink','buttercup','purple','flower','blue'];
// Keep the original pigment and outer contours of the two upper petals.
function cachePetals(name,sheet,pad){
  const yellow=name==='buttercup';
  return [0,1].map(side=>{
    const petal=document.createElement('canvas');
    petal.width=120;petal.height=124;
    const c=petal.getContext('2d');
    c.translate(60,118);
    c.rotate(side ? -1.17 : 0);
    c.translate(-128,-(yellow?126:127));
    c.drawImage(sheet,-pad,-pad);
    c.setTransform(1,0,0,1,0,0);
    c.globalCompositeOperation='destination-in';
    c.beginPath();
    c.moveTo(0,0); c.lineTo(120,0); c.lineTo(120,45);
    c.bezierCurveTo(102,62,82,97,66,111);
    c.quadraticCurveTo(59,117,51,110);
    c.bezierCurveTo(35,93,15,65,0,42);
    c.closePath();c.fill();
    return petal;
  });
}
// Remove white backing near the rim and in the gaps between rays, leaving
// the lighter paint inside the face alone. Work before spreading any pigment.
function cleanSun(paint,pad,w,h){
  const d=paint.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*((y+pad)*paint.width+x+pad);
    if(!d[i+3])continue;
    const r=Math.hypot(x/w-.5,(y/h-.508)*h/w);
    const gold=d[i]-d[i+2];
    if(r>.259){
      const a=Math.max(0,Math.min(1,(gold-17)/61));
      d[i+3]*=a;
      if(a>0 && a<1){
        d[i+1]=Math.min(d[i+1],206+35*a);
        d[i+2]=Math.min(d[i+2],85+70*a);
      }
    }else if(gold<36 && d[i+1]>222){
      d[i+1]=Math.min(226,d[i+1]);
      d[i+2]=Math.min(148,d[i+2]);
    }
  }
}
// Suppress fine marks inside washes while retaining changes between large color areas.
// Radius is relative to the artwork, independent of the resolution of the source PNG.
const detailedArt = new URLSearchParams(location.search).get('detail')==='original';
// Reveal original pigment through broken brush marks. Coordinates are relative to
// the source painting, so marks rotate with the object and stay put while it moves.
function brushMask(name,width,height,side){
  const mask=new Float32Array(width*height);
  const pad=Math.ceil(side*.065), w=width-2*pad,h=height-2*pad;
  function dab(u,v,length,breadth,angle,strength){
    const x0=pad+u*w,y0=pad+v*h,rx=length*side,ry=breadth*side;
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const reach=Math.ceil(rx*1.35);
    for(let y=Math.max(0,Math.floor(y0-reach));y<Math.min(height,y0+reach);y++)
      for(let x=Math.max(0,Math.floor(x0-reach));x<Math.min(width,x0+reach);x++){
        const a=((x-x0)*cos+(y-y0)*sin)/rx;
        const b=((y-y0)*cos-(x-x0)*sin)/ry+.14*Math.sin(5*a);
        const d=a*a+b*b+.17*Math.sin(14*a+3*b)+.12*Math.sin(9*b-6*a);
        const k=y*width+x;
        mask[k]=Math.max(mask[k],strength*Math.min(1,(1.15-d)*3));
      }
  }
  if(name==='log'){
    // Bark grain follows the tilt of the unrotated log. Keep the end rings visible.
    dab(.27,.27,.18,.025,.28,.96);
    dab(.39,.49,.23,.034,.31,.88);
    dab(.62,.53,.105,.018,.24,1);
    dab(.62,.72,.13,.028,.32,.9);
    dab(.87,.74,.145,.12,-.95,.76);
  }else if(name==='rock'){
    dab(.31,.32,.14,.075,-.83,.83);
    dab(.65,.24,.102,.084,.35,.9);
    dab(.73,.63,.15,.054,-.93,.9);
    dab(.37,.81,.19,.076,.29,.88);
  }else{
    dab(.33,.34,.135,.08,.68,.8);
    dab(.59,.57,.16,.072,-.89,.86);
    dab(.44,.8,.115,.044,.48,.74);
  }
  return mask;
}
function simplifyWashes(paint,name,longSide){
  if(detailedArt || name==='sun' || name==='moon')return;
  const heavy=['rock','log','hole'].includes(name);
  const radius=longSide*(heavy ? .031 : .022);
  const {width,height,data}=paint, source=data.slice();
  const marks=brushMask(name,width,height,longSide);
  const taps=[];
  for(let n=1;n<=40;n++){
    const a=n*2.39996,r=radius*Math.sqrt(n/40);
    taps.push([Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r),1-n/52]);
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=4*(y*width+x);
    if(!source[i+3])continue;
    let red=0,green=0,blue=0,total=0;
    for(const [dx,dy,weight] of taps){
      const j=i+4*(dx+dy*width);
      if(!source[j+3])continue;
      const delta=(source[j]-source[i])**2+(source[j+1]-source[i+1])**2+(source[j+2]-source[i+2])**2;
      const k=weight*source[j+3]/(1+(delta/18500)**2);
      red+=source[j]*k;green+=source[j+1]*k;blue+=source[j+2]*k;total+=k;
    }
    if(!total)continue;
    const mark=marks[y*width+x];
    const mix=(heavy ? .69 : .49)*(1-mark);
    const glaze=(heavy ? .105 : .045)*(1-mark*.7);
    data[i]=(source[i]*(1-mix)+red/total*mix)*(1-glaze)+250*glaze;
    data[i+1]=(source[i+1]*(1-mix)+green/total*mix)*(1-glaze)+239*glaze;
    data[i+2]=(source[i+2]*(1-mix)+blue/total*mix)*(1-glaze)+211*glaze;
  }
}
function trayArt(name){
  // A piece can finish loading before index.html has defined WD (a const, so even typeof throws): try again once the page script has run.
  try{WD();}catch(e){setTimeout(()=>trayArt(name),50);return;}
  if(CLASSIC){const food=document.getElementById('foodBtn');if(food)food.textContent=WD().icon;return;}
  const key=['berry','pearl','star'].includes(name)?'food':name;
  const button=document.querySelector('.tray [data-k="'+key+'"]');
  if(!button || (key==='food' && name!==WD().treat))return;
  const url=(pieces[name] && pieces[name].icon) || name+'.png';
  button.style.backgroundImage='url("'+url+'")';
}
const pieces = {};
// Pre-baked watercolor sheets (bake-serve.js): the treatment below takes seconds on a phone. [w, h, pad] of the source art.
const BAKED = {"log":[512,304,34],"rock":[256,220,17],"pink":[256,240,17],"purple":[256,240,17],"flower":[256,240,17],"blue":[256,240,17],"egg":[213,256,17],"berry":[215,256,17],"hole":[256,139,17],"star":[256,242,17],"pearl":[256,250,17],"sun":[256,245,17],"moon":[256,250,17],"shell":[256,234,17],"kelp":[234,256,17],"buttercup":[256,242,17],"bush":[256,244,17]};
const bakeMode = location.hash === '#bake';
function bakedPiece(name, [w, h, pad]){
  const sheet=new Image();
  sheet.onload=()=>{
    pieces[name]={sheet,aspect:h/w,dx:pad/w,dy:pad/h};
    if(flowerArt.includes(name))pieces[name].petals=cachePetals(name,sheet,pad);
    if(['log','rock','hole','egg','berry','pearl','star'].includes(name)){ pieces[name].icon=name+'-icon.png'; trayArt(name); }
  };
  sheet.onerror=()=>pieceFailed(name);
  sheet.src=name+'-wc.png';
}
// Until a piece's paint arrives, hold its place with an empty stand-in, so the original
// look's flat drawing never flashes up first. Only a missing file brings that drawing back.
function pieceWaiting(name){
  const known=BAKED[name];
  pieces[name]={waiting:true,aspect:known?known[1]/known[0]:1,dx:0,dy:0};
  setTimeout(()=>{if(pieces[name]&&pieces[name].waiting)delete pieces[name];},8000);
}
function pieceFailed(name){if(pieces[name]&&pieces[name].waiting)delete pieces[name];}
function mountPiece(name,src=name,hue=0){
  if(CLASSIC)return; // original look: every piece falls back to the flat drawing
  pieceWaiting(name);
  if(!bakeMode && !detailedArt && BAKED[name])return bakedPiece(name,BAKED[name]);
  const img=new Image();
  img.onload=()=>{
    const w=img.width,h=img.height,pad=Math.ceil(Math.max(w,h)*.065);
    const sheet=document.createElement('canvas');
    sheet.width=w+pad*2; sheet.height=h+pad*2;
    const c=sheet.getContext('2d');
    // Spread the actual pigment in isolated patches. Build once in sprite coordinates
    // so the wet edges follow a rotating flower or carried prop without flicker.
    if(hue)c.filter='hue-rotate('+hue+'deg)';
    c.drawImage(img,pad,pad);
    c.filter='none';
    const paint=c.getImageData(0,0,sheet.width,sheet.height);
    if(name==='sun')cleanSun(paint,pad,w,h);
    simplifyWashes(paint,src,Math.max(w,h));
    const srcPixels=paint.data, wet=c.createImageData(sheet.width,sheet.height);
    const dst=wet.data;
    const phase=(src.charCodeAt(0)*.71+w*.03);
    const radius=Math.max(3,Math.round(pad*.88));
    for(let y=0;y<sheet.height;y++)for(let x=0;x<sheet.width;x++){
      const i=4*(y*sheet.width+x);
      if(srcPixels[i+3]>245)continue;
      const u=(x-pad)/w,v=(y-pad)/h;
      const pools=.5+.32*Math.sin(11*u+6*v+phase)+.28*Math.cos(15*v-4*u+phase);
      if(pools<.5)continue;
      const scale=radius*(.22+.78*(pools-.5)/.6);
      const ripple=1+.16*Math.sin(x*.47+y*.24)+.11*Math.cos(y*.83-x*.37);
      let red=0,green=0,blue=0,weight=0;
      for(let k=1;k<=48;k++){
        const reach=scale*ripple*Math.sqrt(k/48);
        const sx=x+Math.round(reach*Math.cos(k*2.4)),sy=y+Math.round(reach*Math.sin(k*2.4));
        if(sx<0||sy<0||sx>=sheet.width||sy>=sheet.height)continue;
        const j=4*(sy*sheet.width+sx),a=srcPixels[j+3]/255;
        red+=a*srcPixels[j];green+=a*srcPixels[j+1];blue+=a*srcPixels[j+2];weight+=a;
      }
      if(!weight)continue;
      dst[i]=red/weight;dst[i+1]=green/weight;dst[i+2]=blue/weight;
      dst[i+3]=Math.min(155,weight*8)*Math.min(1,(pools-.5)*5);
    }
    c.putImageData(wet,0,0);
    const layer=document.createElement('canvas');
    layer.width=w;layer.height=h;
    layer.getContext('2d').putImageData(paint,-pad,-pad);
    c.drawImage(layer,pad,pad);
    pieces[name]={sheet,aspect:h/w,dx:pad/w,dy:pad/h,meta:[w,h,pad]};
    if(flowerArt.includes(name))pieces[name].petals=cachePetals(name,sheet,pad);
    if(['log','rock','hole','egg','berry','pearl','star'].includes(name)){
      const icon=document.createElement('canvas');
      icon.width=Math.round(128*w/Math.max(w,h));
      icon.height=Math.round(128*h/Math.max(w,h));
      icon.getContext('2d').drawImage(layer,0,0,icon.width,icon.height);
      pieces[name].icon=icon.toDataURL();
      trayArt(name);
    }
  };
  img.onerror=()=>pieceFailed(name);
  img.src=src+'.png';
}
for(const name of ['log','rock','flower','egg','berry','hole','star','pearl','sun','moon','shell','kelp','buttercup','bush'])mountPiece(name);
mountPiece('pink','flower',-25);
mountPiece('purple','flower',-85);
mountPiece('blue','flower',-140);
function paintedPiece(name,x,y,w,h){
  const art=pieces[name];
  if(!art)return false;
  if(art.waiting)return true; // paint still loading: draw nothing rather than the flat shape
  const {sheet,dx,dy}=art;
  cx.drawImage(sheet,x-dx*w,y-dy*h,w*(1+2*dx),h*(1+2*dy));
  return true;
}

// Bake mode: send every finished sheet to bake-serve.js.
async function bakePieces(){
  const post=(f,blob)=>fetch('bake/'+f,{method:'POST',body:blob});
  const table={};
  for(const [name,p] of Object.entries(pieces)){
    if(!p.sheet)continue;
    table[name]=p.meta;
    await post(name+'-wc.png',await new Promise(r=>p.sheet.toBlob(r,'image/png')));
    if(p.icon)await post(name+'-icon.png',await (await fetch(p.icon)).blob());
  }
  return JSON.stringify(table);
}

// Painted icons that stand in for emoji in the watercolor look (snake-art/icons.py, finish_icons.py): ic-<name>.png.
// While one loads, drawIcon() draws nothing, so the emoji never flashes first; a missing file returns false.
const iconArt = {};
function iconImage(name){
  if(CLASSIC)return null;
  let im=iconArt[name];
  if(!im){im=iconArt[name]=new Image();im.onerror=()=>{im.failed=true;};im.src='ic-'+name+'.png';}
  return im;
}
for(const name of ['crown','bow','party','flower','glasses','hand','burrow','burrow-slate','burrow-daisy','burrow-fern','zzz','choose','bridge','flag','palette','wall','water','bank','dirt1','dirt2'])iconImage(name);
// Draw icon `name` w wide, centred on x, y; anchor 'top' or true (bottom) puts that edge at y. False: use the old drawing.
function drawIcon(name,x,y,w,anchor){
  const im=iconImage(name);
  if(!im || im.failed)return false;
  if(!im.complete || !im.naturalWidth)return true;
  const h=w*im.naturalHeight/im.naturalWidth;
  cx.drawImage(im,x-w/2,anchor==='top'?y:anchor?y-h:y-h/2,w,h);
  return true;
}
// <img> for a DOM button in the watercolor look, the emoji in the Original look.
function iconTag(name,emoji,size='70%'){
  return CLASSIC ? emoji : `<img src="ic-${name}.png" alt="" style="max-width:${size};max-height:${size};pointer-events:none">`;
}
