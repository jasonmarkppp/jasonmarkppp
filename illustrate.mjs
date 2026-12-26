// Campus evenings — original pixel scenes for jasonmarkppp. Run with Node 22+.
import fs from 'node:fs';
import {deflateSync,crc32} from 'node:zlib';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
// Regenerate all five SVGs locally with node illustrate.mjs. No network or dependencies.
const assetDir='./assets';
fs.mkdirSync(assetDir,{recursive:true});
let seed=5;
function rand(){seed^=seed<<13; seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}
const int=(a,b)=>Math.floor(rand()*(b-a+1))+a, pick=a=>a[int(0,a.length-1)],clamp=(t)=>Math.min(1,Math.max(0,t));
const C=s=>typeof s=='number'?s:parseInt(s.replace('#',''),16);
const mix=(a,b,t)=>{a=C(a);b=C(b);t=clamp(t);return (Math.round((a>>16)*(1-t)+(b>>16)*t)<<16)+(Math.round((a>>8&255)*(1-t)+(b>>8&255)*t)<<8)+Math.round((a&255)*(1-t)+(b&255)*t)};
const rgb=c=>'#'+C(c).toString(16).padStart(6,'0');
function buf(v){let b=Buffer.alloc(4);b.writeUInt32BE(v);return b}
function chunk(type,data){let s=Buffer.concat([Buffer.from(type),data]);return Buffer.concat([buf(data.length),s,buf(crc32(s))])}
class Canvas{
  constructor(w,h){this.w=w;this.h=h;this.pix=new Int32Array(w*h).fill(-1)}
  get(x,y){return this.pix[Math.round(y)*this.w+Math.round(x)]}
  dot(x,y,c,alpha=1){x=Math.round(x);y=Math.round(y);if(x<0||x>=this.w||y<0||y>=this.h)return;
    let i=y*this.w+x;this.pix[i]=alpha===1||this.pix[i]<0?C(c):mix(this.pix[i],c,alpha)}
  rect(x,y,w,h,c,a=1){for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.dot(x+i,y+j,c,a)}
  line(x,y,u,v,c,a=1){let n=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y)))||1;for(let i=0;i<=n;i++)this.dot(x+(u-x)*i/n,y+(v-y)*i/n,c,a)}
  chain(points,c,a=1){for(let i=2;i<points.length;i+=2)this.line(...points.slice(i-2,i+2),c,a)}
  poly(v,c,a=1){let miny=this.h,maxy=0;
   for(let k=1;k<v.length;k+=2){miny=Math.min(miny,v[k]);maxy=Math.max(maxy,v[k])}
   for(let y=miny;y<=maxy;y++){
    let xx=[];
    for(let i=0;i<v.length;i+=2){let j=(i+2)%v.length, y1=v[i+1],y2=v[j+1];
      if((y1<=y&&y2>y)||(y2<=y&&y1>y))xx.push(v[i]+(v[j]-v[i])*(y-y1)/(y2-y1))}
    xx.sort((a,b)=>a-b);for(let i=0;i<xx.length;i+=2)this.rect(Math.ceil(xx[i]),y,Math.floor(xx[i+1])-Math.ceil(xx[i])+1,1,c,a)
   }}
  ellipse(x,y,rx,ry,c,a=1){for(let j=-ry;j<=ry;j++){let d=Math.round(rx*Math.sqrt(1-(j/ry)**2));this.rect(x-d,y+j,d*2+1,1,c,a)}}
  bloom(x,y,rx,ry,c,alpha=1,power=2){
    for(let j=Math.max(0,y-ry);j<=Math.min(this.h-1,y+ry);j++){
      for(let i=Math.max(0,x-rx);i<=Math.min(this.w-1,x+rx);i++){
        let d=1-Math.sqrt(((i-x)/rx)**2+((j-y)/ry)**2);if(d>0)this.dot(i,j,c,alpha*d**power)
      }}}
  sky(stops){for(let i=0;i<stops.length-1;i++){let [y1,c1]=stops[i],[y2,c2]=stops[i+1];for(let y=y1;y<y2;y++)this.rect(0,y,this.w,1,mix(c1,c2,(y-y1)/(y2-y1)))}}
  stamp(other,x=0,y=0){for(let j=0;j<other.h;j++)for(let i=0;i<other.w;i++){let cc=other.get(i,j);if(cc>=0)this.dot(x+i,y+j,cc)}}
  png(scale=3){
    let w=this.w*scale,h=this.h*scale,len=w*4+1,b=Buffer.alloc(len*h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      let n=this.get(Math.floor(x/scale),Math.floor(y/scale));
      if(n>=0)b.writeUInt32BE(n*256+255,y*len+1+x*4);
    }
    return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([buf(w),buf(h),Buffer.from([8,6,0,0,0])])),chunk('IDAT',deflateSync(b,{level:9})),chunk('IEND',Buffer.alloc(0))])
  }
  img(x=0,y=0,scale=3){return '<image x="'+x+'" y="'+y+'" width="'+this.w+'" height="'+this.h+'" xlink:href="data:image/png;base64,'+this.png(scale).toString('base64')+'"/>'}
}
function drawOn(cv){return ['dot','rect','line','chain','poly','ellipse','bloom'].map(k=>cv[k].bind(cv))}
function star(cv,x,y,s,c='fff8d8'){cv.line(x-s,y,x+s,y,c);cv.line(x,y-s-1,x,y+s+1,c);if(s>1)cv.rect(x-1,y-1,3,3,c)}
const font={
 j:'001/000/001/001/001/001/001/101/110',a:'00000/00000/01110/00001/01111/10001/01111',
 s:'00000/00000/01111/10000/01110/00001/11110',o:'00000/00000/01110/10001/10001/10001/01110',
 n:'00000/00000/11110/10001/10001/10001/10001',m:'0000000/0000000/1110110/1001001/1001001/1001001/1001001',
 r:'0000/0000/1011/1100/1000/1000/1000', k:'10000/10000/10001/10010/11100/10010/10001',
 p:'00000/00000/11110/10001/10001/10001/11110/10000/10000',
 A:'01110/10001/10001/11111/10001/10001/10001',B:'11110/10001/10001/11110/10001/10001/11110',
 C:'01111/10000/10000/10000/10000/10000/01111',D:'11110/10001/10001/10001/10001/10001/11110',E:'11111/10000/10000/11110/10000/10000/11111',
 F:'11111/10000/10000/11110/10000/10000/10000',G:'01111/10000/10000/10111/10001/10001/01110',H:'10001/10001/10001/11111/10001/10001/10001',
 I:'111/010/010/010/010/010/111', J:'00111/00010/00010/00010/00010/10010/01100',
 K:'10001/10010/10100/11000/10100/10010/10001', L:'10000/10000/10000/10000/10000/10000/11111',
 M:'10001/11011/10101/10101/10001/10001/10001',N:'10001/11001/11001/10101/10011/10011/10001',
 O:'01110/10001/10001/10001/10001/10001/01110',P:'11110/10001/10001/11110/10000/10000/10000',
 Q:'01110/10001/10001/10001/10101/10010/01101',R:'11110/10001/10001/11110/10100/10010/10001',
 S:'01111/10000/10000/01110/00001/00001/11110',T:'11111/00100/00100/00100/00100/00100/00100',
 U:'10001/10001/10001/10001/10001/10001/01110',V:'10001/10001/10001/10001/10001/01010/00100',
 W:'10001/10001/10001/10101/10101/11011/10001',X:'10001/10001/01010/00100/01010/10001/10001',
 Y:'10001/10001/01010/00100/00100/00100/00100',Z:'11111/00001/00010/00100/01000/10000/11111',
 '0':'01110/10001/10011/10101/11001/10001/01110','1':'010/110/010/010/010/010/111',
 '2':'01110/10001/00001/00010/00100/01000/11111','3':'11110/00001/00001/01110/00001/00001/11110',
 '4':'00010/00110/01010/10010/11111/00010/00010',
 '/':'00001/00001/00010/00100/01000/10000/10000','+':'00000/00100/00100/11111/00100/00100/00000',
 ' ':'000', '.':'00/00/00/00/00/11/11','-':'0000/0000/0000/1111/0000/0000/0000',
};
function words(txt,x,y,s,c,space=1,b=0){
  let d='',px=0;
  for(let k of txt){
    let rows=font[k].split('/');
    rows.forEach((r,j)=>{for(const m of r.matchAll(/1+/g))d+='M'+(px+m.index)+' '+j+'h'+(m[0].length+b)+'v1h-'+(m[0].length+b)+'Z'});
    px+=rows[0].length+space;
  }
  return '<path fill="'+rgb(c)+'" transform="translate('+x+' '+y+') scale('+s+')" d="'+d+'"/>'
}
const svg=(w,h,title,styles,layers,scale=3)=>`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w*scale}" height="${h*scale}" viewBox="0 0 ${w} ${h}" role="img">
<title>${title}</title>
<style>
${styles}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
${layers}
</svg>\n`;
function save(file,data){fs.writeFileSync(assetDir+'/'+file+'.svg',data);console.log(file,Math.ceil(Buffer.byteLength(data)/1024)+' kB')}


function bank(cv,x,y,rx,ry,colors,alpha=1){
  const [dot,rect,line,chain,poly,ellipse]=drawOn(cv);
  let knobs=Array.from({length:25},()=>[rand()*1.8-.9,rand()*.40+.15,rand()*.65+.33]);
  let top=[];
  for(let i=-rx;i<=rx;i++){
    let u=i/rx,h=0;
    for(let [cx,r,m] of knobs){
      let t=(u-cx)/r;
      if(Math.abs(t)<1)h=Math.max(h,Math.sqrt(1-t*t)*m*(1-cx*cx))
    }
    top.push(Math.round(h*ry*(1-u*u)**.6));
  }
  for(let i=-rx;i<=rx;i++){
    let h=top[i+rx],i0=x+i;
    if(!h)continue;
    let target=i/rx;
    let btm=Math.round((Math.sin(i*.12)+1)*ry*.08);
    for(let k=0;k<h+btm;k++){
      let u=k/h;
      let body=mix(colors[2],colors[1],u*.88);
      let d=h-(top[i+rx+2]||0);
      if(k<h*.26+Math.cos(i*.2)*h*.13)body=colors[2];
      if(k===0||d>k)body=colors[0];
      dot(i0,y-h+k,body,alpha)
    }
  }
  for(let i=0;i<rx/3;i++){
    let xp=int(-rx-7,rx-1);rect(x+xp,y+int(-1,3),int(1,13),1,pick(colors),alpha*(rand()*.35+.3))
  }
}
function mountains(cv,base,height,c,rock){
 let z=rand()*9,t=rand()*22,k=0;
 for(let x=0;x<cv.w;x++){
   k=clamp(k*.84+rand()*.28);
   let y=Math.round(base+height*(Math.sin(x*.034+z)*.38+Math.sin(x*.087+z*2)*.12+Math.cos(x*.16+t)*.06+Math.sin(x*.018+t)*.54)+k*3);
   cv.rect(x,y,1,cv.h-y,c);
   if(rand()>.41)cv.rect(x,y,1,int(1,3),rock,.58)
 }
}
function skyline(cv,night){
  const [dot,rect,line,chain,poly,ellipse,bloom]=drawOn(cv);
  const N=(d,l)=>night?d:l;
  cv.sky(night?[[0,'0a1237'],[28,'17265f'],[57,'284898'],[78,'6368c1'],[97,'cc86cb'],[110,'ffa4a6'],[126,'ffceaf'],[168,'7c6ea8']]:
    [[0,'2e2780'],[32,'5c4da7'],[63,'ad6fb8'],[87,'ef8d9a'],[110,'ffbc82'],[130,'ffe5a4'],[168,'d08799']]);
  bloom(349,73,206,132,N('2986ef','ff9861'),.7,1.6);
  bloom(340,95,110,101,N('f886da','ffbc57'),.76,1.44);
  bloom(111,45,204,85,N('0c174d','38328d'),.64,1.16);
  for(let j=0;j<250;j++){
    let x=int(0,479),y=int(0,96);
    if(x>19&&x<294&&y>20&&y<94&&rand()<.93)continue;
    let cc=pick(['fff4d6','aedefe','ffa8e7','ffefc3']);
    dot(x,y,cc,.25+.65*rand())
  }
  let cols=N(['e795d0','5465bf','4753a2'],['ffc19e','ed8da0','cb74aa']);
  bank(cv,443,61,83,37,cols);
  bank(cv,486,49,72,32,cols);
  bank(cv,4,100,42,21,cols,.86);
  bank(cv,307,85,54,14,cols,.87);
  bank(cv,271,97,98,13,cols,.73);
  bank(cv,52,104,76,11,cols,.74);
  let mx=349,my=60;
  bloom(mx,my,79,70,N('94dcff','ffe080'),.98,2.6);
  bloom(mx,my,37,36,N('aeecff','ffed86'),.72,1.9);
  ellipse(mx,my,23,23,N('b4eaff','ffda82'));
  ellipse(mx,my,22,22,N('fffdeb','fff5bb'));
  if(night){
    for(let k=0;k<30;k++){
      let x=int(-17,17),y=int(-17,17);
      if(x*x+y*y>276||x<0&&y<6)continue;
      ellipse(mx+x,my+y,int(1,3),int(1,2),'9adec9',.18)
    }
  }else{ellipse(mx,my-1,21,20,'fffad9')}
  let low=N(['ffd0df','c788d1','8874c6'],['fff9b9','ffb674','fb9474']);
  bank(cv,402,94,68,29,low);
  bank(cv,454,94,82,43,cols);
  bank(cv,302,94,49,18,low);
  bank(cv,326,80,33,7,low);
  for(let [x,y,w] of [[308,63,28],[314,66,32],[354,72,42],[373,70,30],[284,89,52],[224,98,42],[158,102,30],[70,103,21],[378,36,28],[392,33,43]]){
    rect(x,y,w,1,low[0],.87);rect(x+5,y+1,w-7,1,low[1],.65);
    rect(x-6,y,4,1,low[0],.83)
  }
  bloom(347,99,91,38,'ffbf9a',.74,1.05);
  mountains(cv,110,13,N('8368ac','cc7898'),N('ad84bf','ec9a82'));
  mountains(cv,116,12,N('4c518f','935e90'),N('7664a5','be7291'));
  mountains(cv,123,9,N('343f77','624577'),N('404c8b','8f5486'));
  // distant lights
  for(let i=0;i<280;i++){
    let x=int(0,478),y=int(111,138),d=cv.get(x,y);
    if(d===C(N('8368ac','cc7898'))||d===C(N('4c518f','935e90'))||d===C(N('343f77','624577')))rect(x,y,int(1,2),1,'ffeab3',rand()*.78+.1);
  }
  for(let x=-10;x<480;){
    let w=int(6,19),y=int(111,132);
    rect(x,y,w,36,N('3d4480','735081'));rect(x+1,y-1,w-2,1,N('a099d0','ffb091'));
    if(rand()>.52)rect(x+2,y-int(2,5),3,5,N('3d4480','735081'));
    for(let j=y+2;j<146;j+=4)for(let i=x+2;i<x+w-1;i+=3)if(rand()>.39)rect(i,j,1,2,pick(['ffca88','ffe6a2','eeacc5','99bffb']),.73);
    x+=w+int(0,3)
  }
  const lights=['ffb673','ffd38c','fff0b6','86e1ff','d4e8ff','ec94a9'];
  function campus(x,y,w,h,side,roof=true){
    let sideC=N('181f4a','3c2a59'),wall=N('39417b','80507e'),crown=N('a795ce','ffab92'),trim=N('7376af','cb7690');
    rect(x,y,w,h,wall);rect(x+w,y,side,h,sideC);
    if(roof){
      rect(x+4,y-3,w-8,3,sideC);rect(x+4,y-3,w-9,1,trim);
      rect(x+w-15,y-7,10,6,wall);rect(x+w-5,y-7,3,6,sideC);
      rect(x+w-16,y-8,15,1,crown);
      rect(x+w-12,y-6,5,2,sideC);
      line(x+w-9,y-8,x+w-9,y-17,sideC);
      line(x+w-10,y-12,x+w-7,y-12,sideC);dot(x+w-9,y-17,'ff6080');bloom(x+w-9,y-17,3,3,'ff5673',.67);
    }
    rect(x-2,y-2,w+side+4,2,sideC);rect(x-2,y-2,w+2,1,crown);
    rect(x-1,y-1,w+1,1,trim);
    for(let j=y+1;j<y+h-4;j+=7){
      rect(x,j,w,1,sideC);rect(x,j+5,w,1,trim);
      rect(x+w,j+5,side,1,wall);
      for(let i=x+2;i<x+w-2;i+=5){
        rect(i,j+1,4,4,sideC); if(rand()>.36){
          let c=pick(lights);
          rect(i,j+1,3,3,c);rect(i+1,j+1,1,3,wall,.58);rect(i,j+3,3,1,'ffc689',.61);
          bloom(i+1,j+2,6,5,c,.37,2.6)
        }else rect(i,j+2,3,2,'505a9a',.61)
      }
      for(let i=x+w+1;i<x+w+side-2;i+=4)rect(i,j+1,2,3,rand()>.73?pick(lights):wall,.79)
    }
    for(let i=x;i<x+w;i+=15){rect(i,y,1,h,trim);rect(i+1,y,1,h,sideC)}
  }
  campus(12,119,45,37,14);campus(68,128,45,29,12,false);
  campus(119,120,64,39,12);campus(158,134,60,22,16,false);
  campus(249,119,74,37,13,false);
  campus(296,104,43,52,13);campus(344,131,51,25,17,false);campus(420,115,52,43,12);
  return cv
}
function bush(cv,x,y,r,colors,sc=1){
  const [dot,rect,line,chain,poly,ellipse]=drawOn(cv);
  let [base,mid,hi,shine]=colors;
  ellipse(x,y,r,Math.ceil(r*.69),base);
  for(let n=0;n<r*2;n++){
    let dx=int(-r,r),dy=Math.round(-Math.sqrt(r*r-dx*dx)*.64)+int(-2,2);
    ellipse(x+dx,y+dy,int(1,3)*sc,int(1,2)*sc,base)
  }
  for(let n=0;n<r*3;n++){
    let dx=int(-r,r),dy=Math.round(-Math.sqrt(r*r-dx*dx)*.64)+int(-2,Math.round(r*.6));
    let c=pick([mid,mid,mid,base,hi]);rect(x+dx,y+dy,int(1,3)*sc,sc,c);
    if(rand()>.5)rect(x+dx-1,y+dy+1,int(1,2)*sc,sc,c);
    if(rand()>.88)dot(x+dx-1,y+dy-1,shine);
  }
}
function avenue(cv,night){
  let [dot,rect,line,chain,poly,ellipse,bloom]=drawOn(cv);
  const N=(d,l)=>night?d:l;
  let front=night?['101a39','172958','203b73','457ca2']:['21193e','382052','60386d','bf638a'];
  let back=night?['1d2951','2a4276','305f89','53a0b1']:['3f295e','543069','834875','ea877f'];
  for(let i=0;i<490;i+=5)bush(cv,i,int(137,145),int(4,11),back);
  // campus entrance, lit from the inside
  let x=187,y=132;
  rect(x,y,77,17,'212354');rect(x,y-2,77,2,'aca7db');rect(x,y-3,77,1,'ffdcc0');rect(x,y,77,1,'ff8f71');
  rect(x+2,y+1,73,1,'ffe9b1');rect(x+5,y+3,67,12,'4a446d');
  for(let k=0;k<9;k++){rect(x+6+k*8,y+4,6,6,'ffbc8f');rect(x+6+k*8,y+4,6,2,'fff5cb');rect(x+8+k*8,y+5,1,6,'8c5b7c');bloom(x+8+k*8,y+4,9,7,'ffcb77',.52)}
  for(let k=0;k<4;k++){let lx=x+1+k*23;rect(lx,y+2,5,16,'77668e');rect(lx,y+2,2,16,'ffb886')}
  for(let i=0;i<480;i+=6)bush(cv,i,int(149,155),int(6,14),front);
  for(let [x,y] of [[57,134],[107,140],[145,132],[191,137],[257,137],[278,124],[345,132],[423,139]]){
    rect(x,y,1,25,'12183a');rect(x-1,y-1,3,3,'ffce7d');bloom(x,y,10,10,'ffaa53',.83,1.5);rect(x-1,y,3,1,'fff4cd')
  }
  for(let i=0;i<5;i++)bush(cv,5+i*8,130+i*5,19,front);
  return front
}


function balcony(cv,night){
 const [dot,rect,line,chain,poly,ellipse,bloom]=drawOn(cv);
 const dark='100e27', shade='1e1c3d', ledge=night?'605c91':'a45a80',lit=night?'fca5c1':'ffbd83';
 rect(0,149,480,19,dark);rect(0,149,480,6,ledge);rect(0,149,480,1,lit);rect(0,151,480,1,'30224e',.4);
 for(let x=0;x<480;x+=61){line(x,150,x-7,155,'171932');line(x+1,150,x-6,155,lit,.54);rect(x-7,156,1,15,'3a2453')}
 for(let i=0;i<128;i++){rect(int(0,479),int(150,154),int(1,17),1,pick([dark,lit]),.38)}
 rect(0,156,480,2,'262043');rect(0,159,480,1,'352247');
 ellipse(399,152,45,2,shade);
 // Coffee cup with a tiny heart.
 ellipse(440,152,14,2,dark);rect(442,139,10,9,dark);rect(443,140,8,7,lit);
 rect(443,142,6,4,'312047');rect(431,137,16,14,dark);rect(432,138,14,12,'977da2');
 rect(432,138,11,12,'fcc7ae');rect(432,139,2,10,'fff4c9');rect(433,150,12,1,shade);rect(433,138,12,1,'692f55');
 rect(432,137,14,1,'fff8de');
 rect(436,142,2,2,'dc5068');rect(439,142,2,2,'dc5068');rect(437,143,3,2,'dc5068');dot(438,145,'dc5068');
 // Backlit black cat, seen from the back.
 const fur='101027',purple=night?'282655':'362044',highlight=night?'65528c':'864870',rim=night?'ffb1c3':'ffbb7b';
 poly([369,149,369,142,371,136,375,130,377,124,378,113,371,108,368,103,368,96,370,91,371,78,373,78,382,86,388,85,396,86,405,77,407,78,408,94,410,98,409,106,405,111,400,115,402,124,405,131,409,137,411,145,410,151,406,153,371,153],fur);
 ellipse(388,102,20,13,fur);
 ellipse(389,141,19,10,fur);
 poly([371,87,372,79,381,88,377,90,373,95],highlight);
 poly([372,82,377,88,373,91],night?'ed80a0':'ff9870');
 poly([399,87,405,79,407,92,405,89],highlight);
 chain([371,91,371,79,373,79,380,86,391,85],rim);chain([370,92,368,98,368,103,371,108,375,111],rim);
 chain([372,94,370,99,371,104,376,109],highlight);
 chain([397,86,405,78,406,79,407,93],night?'7871bb':'b95c76');
 chain([377,121,375,130,370,138,369,145,370,149],rim);
 line(370,101,362,99,fur);line(370,103,361,104,fur);line(371,104,364,108,fur);
 line(406,100,416,98,fur);line(406,102,417,103,fur);line(406,104,414,107,fur);
 poly([375,100,379,92,387,88,396,89,403,94,402,97,399,95,398,97,393,93,388,94,389,96,382,95,382,97],purple);
 poly([372,146,373,138,377,131,379,121,392,120,384,125,384,128,381,127,382,132,376,138,379,138],purple);
 chain([372,143,373,137,377,131,379,124],highlight);
 chain([402,125,404,132,409,139,410,146],purple);
 // scarf, streak of light
 poly([374,113,386,115,397,114,403,112,404,117,400,120,390,122,375,120,373,119],'832145');
 poly([374,113,386,115,397,114,403,112,402,116,393,119,383,119,374,118],'ef4055');
 chain([374,113,386,115,397,114,403,112],'ff8e61');rect(374,114,3,4,'ffad68');rect(378,115,2,3,'ffce82');
 poly([377,115,373,118,364,120,358,118,349,116,339,118,344,120,340,124,348,122,358,125,368,126,377,121],'b73454');
 poly([375,116,371,119,365,120,351,116,342,117,345,119,357,121,364,124,371,123,376,119],'ff5457');
 chain([376,115,369,119,364,119,352,116,343,117],'ffb278');
 chain([354,118,352,122],'ffcf7a');chain([351,118,349,121],'ffce74');
 // Greenery and boughs.
 let foliage=night?['0e1231','1c2655','334579','7286b9']:['1b1434','35214a','5d305c','bc5980'];
 for(let j=0;j<14;j++){let x=int(-10,51),y=Math.round(113+x*.92)+int(-8,12);bush(cv,x,y,int(9,18),foliage)}
 for(let j=0;j<8;j++)bush(cv,int(459,483),int(143,170),int(6,15),foliage);
 for(let i=0;i<7;i++){
   let x=int(0,49),y=int(130,166);
   rect(x,y,3,2,'ff8aa5');rect(x+1,y-1,1,4,'ff759c');dot(x+1,y,'ffed9d');
 }
 let flower=night?['241839','492456','973b76','ff8aa8']:['491d46','832658','d34074','ff9f92'];
 poly([477,0,480,0,480,79,475,61,470,39,462,23,446,15,415,8,404,4,438,5],dark);
 chain([478,47,458,22,443,14,429,15,412,19,407,23],dark);
 chain([478,45,457,21,445,14,430,14,418,17],dark);chain([470,25,453,18,432,24,428,27],dark);
 for(let x=398;x<500;x+=7)bush(cv,x,Math.round((x-400)*.27)-3,int(9,19),flower);
 for(let i=0;i<8;i++)bush(cv,int(455,482),int(14,40),int(6,11),flower);
 for(let j=0;j<52;j++){
   let x=int(405,482),y=Math.round((x-406)*.27)+int(-14,14);
   if(![...flower,dark].map(C).includes(cv.get(x,y)))continue;
   rect(x,y,3,2,'eb598a');rect(x+1,y-1,1,4,'ff92a5');dot(x+1,y,'ffd299')
 }
}
function tail(n,night){
  let cv=new Canvas(46,30);
  let [dot,rect,line,chain,poly,ellipse,bloom]=drawOn(cv);
  let points=[];
  for(let t=0;t<32;t++){
    let x=3+Math.round(t*1.02+Math.sin(t*.125)*4)-Math.round(Math.max(0,t-25)**2*(.12-n*.018));
    let y=Math.round(6+Math.sin(t*.15-1.1)*2+Math.max(0,t-20)**1.52*.44+.16*n*Math.max(0,t-18));
    points.push([x,y]);
    ellipse(x,y,t<9?5:3,t<9?4:3,'101027')
  }
  for(let i=4;i<31;i++){
    let [x,y]=points[i];let c=night?'464176':'6a3b68';rect(x,y-3,2,1,c);
    if(i===13||i===20||i===26)rect(x,y-2,2,3,c)
  }
  return cv.img(394,143)
}
const styles=`
@keyframes shine{0%,100%{opacity:.35}38%{opacity:1}56%{opacity:.75}73%{opacity:1}}
@keyframes flash{0%,55%{opacity:1}56%,99%{opacity:0}}
@keyframes trail{0%{opacity:0;transform:translate(0,0)}3%{opacity:1}13%{opacity:0;transform:translate(-70px,35px)}100%{opacity:0;transform:translate(-70px,35px)}}
@keyframes drift{0%{opacity:0;transform:translate(0,0)}14%{opacity:1}45%{transform:translate(-28px,19px)}75%{opacity:.91}100%{opacity:0;transform:translate(-39px,53px)}}
@keyframes steam{0%{opacity:0;transform:translateY(0)}30%{opacity:.82}100%{opacity:0;transform:translateY(-9px)}}
@keyframes twitch{0%,84%,100%{opacity:1}85%,99%{opacity:0}}
@keyframes flick{0%,84%,100%{opacity:0}85%,99%{opacity:1}}
`;
function starPath(x,y,s,c,t,off){
  return `<path fill="#${c}" transform="translate(${x} ${y}) scale(${s})" style="animation:shine ${t}s steps(6) -${off}s infinite" d="M-2 0h2v-3h1v3h2v1H1v3H0V1h-2z"/>`
}
function hero(night){
 seed=147896;
 let cv=skyline(new Canvas(480,168),night);
 avenue(cv,night);balcony(cv,night);
 let parts=[cv.img()];
 for(let [x,y,s] of [[23,55,.7],[93,17,.72],[184,29,.55],[256,15,.72],[289,53,.55],[301,40,1],[333,17,.59],[379,25,.75],[315,82,.58],[122,97,.54],[450,105,.82],[71,111,.55]]){
   parts.push(starPath(x,y,s,pick(['fff7dd','ffdea9','e2faff']),int(2,4),int(1,7)*.72))
 }
 for(let [x,y,t,off] of [[330,7,8,.4],[219,3,13,7],[406,12,9,4]]){
   parts.push(`<g transform="translate(${x} ${y})"><g opacity="0" style="animation:trail ${t}s steps(64) -${off}s infinite"><path d="M0 0L26 -13" stroke="#ffe5da" opacity=".48" stroke-width=".7"/><path d="M0 0L12 -6" stroke="#fff8d3"/><path d="M-2 0h4v1h-4zM0 -2h1v5H0z" fill="#fffcec"/></g></g>`)
 }
 for(let j=0;j<14;j++){
   let x=int(400,491),y=int(9,83);
   parts.push(`<g transform="translate(${x} ${y})"><path fill="${pick(['#ff8aa8','#ffb398','#ef6993'])}" style="animation:drift ${int(6,12)}s steps(30) -${j*1.34}s infinite" d="M0 1h2V0h1v2H0Z"/></g>`)
 }
 for(let x of [435,440])parts.push(`<g transform="translate(${x} 135)"><path d="M0 0v-2h1v-2H0v-2" fill="none" stroke="#ffe2d2" stroke-width="1" style="animation:steam 3s steps(9) -${x===435?1:2.6}s infinite"/></g>`)
 parts.push('<g style="animation:twitch 5s steps(1) infinite">'+tail(1,night)+'</g><g opacity="0" style="animation:flick 5s steps(1) infinite">'+tail(-1,night)+'</g>');
 for(let j=0;j<3;j++){
   let heart=new Canvas(13,12);
   ['.###..###.','##########','##########','##########','.########.','..######..','...####...','....##....'].forEach((r,y)=>[...r].forEach((u,x)=>{if(u==='#'){heart.dot(x,y+1,'572357');heart.dot(x,y,y>4?'f54369':'ff647d')}}));
   heart.rect(1,1,2,1,'ffdfbc');heart.dot(1,2,'ffdfbc');
   parts.push(heart.img(34+j*14,27));
 }
 let fg='fff8df',shadow=night?'10103a':'59215b',accent=night?'8eece9':'ffdf96';
 parts.push(words('jasonmarkppp',31.8,47,3.24,shadow,1.38,.31));
 parts.push(words('jasonmarkppp',31,44.4,3.24,fg,1.38,.31));
 parts.push('<path fill="'+rgb(accent)+'" d="M278 64h12v3h-12z" style="animation:flash 1.3s steps(1) infinite"/>');
 let subtitle='WEB 3D  /  AI TOOLS';
 parts.push(words(subtitle,34,85,1.23,shadow,1.8,.17));
 parts.push(words(subtitle,34,83.65,1.23,fg,1.8,.17));
 save(night?'campus-night':'campus-sunset',svg(480,168,'jasonmarkppp · Web 3D / AI Tools — '+(night?'月色':'晚霞')+'下的校园',styles,parts.join('\n')))
}
hero(true);hero(false);



function gateway(cv){
 let [dot,rect,line,chain,poly,ellipse,bloom]=drawOn(cv);
 cv.sky([[0,'2783e7'],[36,'65d4ff'],[57,'ffe7ac'],[102,'fff2bb']]);
 bloom(123,29,49,55,'fffbae',.7,1.5);
 let clouds=['fffee2','d4eeff','fffdf0'];
 bank(cv,133,31,53,28,clouds);bank(cv,48,28,37,16,clouds);bank(cv,99,20,21,6,clouds);
 mountains(cv,48,11,'45a6c1','84dadc');mountains(cv,49,8,'307e9d','68bfc1');
 // Academic buildings and windows.
 for(let [x,y,w] of [[10,45,29],[40,47,52],[84,42,31],[114,46,26]]){
   rect(x,y,w,19,'fff4d9');rect(x+1,y-3,w-5,3,'b2d7e0');rect(x+w-6,y-2,6,17,'7294bd');
   for(let i=0;i<3;i++){
    rect(x,y+1+i*5,w-5,3,'4561a1');
    for(let k=x+1;k<x+w-6;k+=4)rect(k,y+1+i*5,1,3,'f7e7c3')
   }
 }
 let leaf=['0b5065','138078','38a779','bdda76'];
 for(let i=0;i<160;i+=6)bush(cv,i,int(54,61),int(5,10),leaf);
 rect(0,60,160,37,'4d9676');
 poly([68,59,91,59,177,91,-20,91],'747699');poly([68,59,73,59,26,89,4,89],'fae1bc');
 poly([89,59,92,59,154,89,134,89],'fae1bc');
 poly([78,63,79,63,77,78,72,78],'fbe2b4');
 for(let i=0;i<7;i++){poly([62+i*5,67,65+i*5,67,62+i*6,70,58+i*6,70],'e6d3b6')}
 // Gate piers and guardhouse.
 for(let x of [33,112]){
  rect(x,38,14,25,'415384');rect(x,41,10,22,'c1ced6');rect(x,50,8,13,'fff1c9');rect(x,45,10,3,'8498bf');
  rect(x-1,62,16,2,'354c6c');rect(x+2,50,1,11,'ffffff')
 }
 rect(28,34,104,8,'394966');rect(29,33,102,6,'ffefcb');rect(28,34,104,2,'fffcdf');
 rect(29,37,102,1,'deb9aa');rect(29,39,102,2,'8297b5');
 rect(31,41,98,2,'525588');rect(32,41,96,1,'e3e0cb');
 for(let x=49;x<112;x+=8)rect(x,42,2,1,'fff1ae');
 rect(84,43,23,18,'293e69');rect(85,47,20,12,'4581a5');rect(85,55,20,4,'5baec6');
 rect(88,48,4,10,'7ed2dd');rect(84,45,22,1,'ff9f60');
 for(let x=85;x<107;x+=5)rect(x,47,1,12,'253a64');
 rect(49,56,35,1,'fffbe6');rect(49,56,2,6,'2c4654');
 for(let x=51;x<83;x+=5)rect(x,56,2,1,'fa5960');
 for(let x of [32,128]){line(x,21,x,33,'244271');rect(x-2,20,5,2,'fffcce');rect(x-1,22,3,1,'3b598d')}
 line(76,16,76,32,'374976');rect(76,17,9,6,'ff4952');rect(84,18,5,6,'e92d56');rect(78,18,2,2,'ffe073');
 // Treetops frame the entrance.
 for(let [x,y] of [[7,33],[22,48],[145,40],[155,23]]){
   rect(x-1,y,3,30,'283752');line(x,y+10,x+8,y+3,'202d48');line(x,y+6,x-7,y,'202d48');
   bush(cv,x,y,int(10,16),leaf);bush(cv,x-7,y+6,9,leaf)
 }
 let deep=['102748','154367','136b71','58aa70'];
 for(let x=0;x<49;x+=9)bush(cv,x,58+Math.floor(x*.35),14,deep);
 for(let x=113;x<162;x+=9)bush(cv,x,62+Math.floor((160-x)*.27),14,deep);
 for(let i=0;i<25;i++)rect(pick([int(0,23),int(136,160)]),int(55,69),2,1,pick(['ff7c87','ffd46d']));
 chain([54,16,57,18,60,15],'284371');chain([63,11,65,12,67,10],'284371');
}
function digest(cv){
 let [dot,rect,line,chain,poly,ellipse,bloom]=drawOn(cv);
 cv.sky([[0,'8346ae'],[25,'dd76b2'],[62,'ffb5a5'],[98,'c25289']]);
 bloom(85,34,70,56,'ffdbb9',.87,1.5);
 let cloud=['fff3bd','ffb9b7','ffcec9'];
 bank(cv,16,45,44,27,cloud);bank(cv,149,38,51,28,cloud);bank(cv,145,52,51,12,cloud);
 bank(cv,11,64,50,20,['ffd0bd','ed91ac','f9adbb']);
 let ink='342254',dark='4c2a6b';
 // Analogue television.
 for(let [x,y] of [[57,9],[88,9]]){
   for(let i=-1;i<2;i++)line(72+i,23,x+i,y,ink);
   line(72,23,x,y,'ffe5aa');ellipse(x,y,3,3,ink);ellipse(x,y-1,2,2,'ff95ad');dot(x-1,y-2,'fff1c9')
 }
 for(let x of [45,97]){rect(x,58,9,8,ink);rect(x+1,60,3,5,'f56786')}
 rect(36,22,76,38,ink);rect(39,19,70,44,ink);rect(37,21,74,40,ink);
 rect(38,23,72,36,'b44078');rect(40,21,68,40,'b44078');
 rect(38,23,68,33,'ff628e');rect(40,21,64,37,'ff83a2');rect(40,22,63,2,'ffced2');
 rect(39,24,2,15,'fff2dd');rect(48,22,12,1,'fff2dd');
 rect(43,27,47,27,ink);rect(45,25,43,31,ink);rect(45,28,43,25,'233665');rect(47,27,39,27,'264170');
 for(let i=0;i<11;i++)rect(46,29+i*2,41,1,'5e6cac',.35);
 rect(47,28,38,1,'6384b1');rect(46,30,1,16,'8accdb');rect(48,30,7,1,'6da6d5');
 for(let x of [97])for(let y of [30,41]){ellipse(x,y,4,4,ink);ellipse(x,y,3,3,'ffcd79');line(x+1,y-2,x-1,y+1,'ea6b5e')}
 for(let i=0;i<3;i++)rect(94,48+i*2,7,1,dark);
 poly([61,32,76,40,61,49],'ff7685');poly([60,31,75,39,60,48],'fff1c4');
 bloom(65,39,20,19,'ffbe84',.25);
 // A small ring-bound notebook.
 rect(91,40,32,26,ink);rect(93,38,28,30,ink);rect(93,40,28,25,'ffb169');rect(93,40,25,23,'fff8da');
 for(let x=96;x<=116;x+=5){rect(x,36,2,7,ink);rect(x,37,1,4,'ffcf85')}
 for(let y=46;y<=58;y+=4){rect(96,y,2,2,'ec6280');rect(100,y,13,1,'776e98')}
 poly([108,63,110,55,127,38,134,44,116,62],ink);poly([110,61,111,56,116,60],'f9d5a3');
 for(let i=0;i<11;i++)line(112+Math.floor(i/2),55+Math.ceil(i/2),127+Math.floor(i/2),40+Math.ceil(i/2),i<3?'fff480':i<8?'ffb549':'ed7054');
 for(let i=0;i<6;i++)line(126+Math.floor(i/2),41-Math.ceil(i/2),131+Math.floor(i/2),46-Math.ceil(i/2),'ff7488');
 for(let [x,y] of [[21,16],[127,13],[139,49],[24,54],[105,10]])star(cv,x,y,2,'fff2bd');
}


function aurora(cv){
 let [dot,rect,line,chain,poly,ellipse,bloom]=drawOn(cv);
 cv.sky([[0,'071537'],[33,'123970'],[60,'35649d'],[78,'797bba'],[98,'242a6d']]);
 for(let x=0;x<160;x++){
   let y=32+Math.sin(x*.057)*7+Math.cos(x*.099)*4-15*x/160,
       t=rand()*.25+.68;
   for(let j=-38;j<14;j++){
      let a=(j<0?1+j/38:1-j/14)**1.85;
      dot(x,y+j,mix('26f6c8','90a6ff',.5+Math.cos(x*.062)*.55),a*.82*t)
   }
 }
 for(let i=0;i<122;i++)dot(int(0,159),int(0,65),'dbffff',rand()*.69+.28);
 mountains(cv,56,10,'385398','b0deff');mountains(cv,64,9,'253875','8ca3da');
 for(let i=0;i<30;i++){
    let x=int(0,160),y=int(44,64);
    poly([x,y,x-6,y+23,x+6,y+23],'1c2c56')
 }
 cv.ellipse(83,79,96,15,'719acf');bloom(81,44,57,57,'39f2d7',.55);
 for(let k=0;k<4;k++){
   let x=82,y=14+k*9,w=14+6*k;
   poly([x,y,x-w,y+22,x,y+25,x+w+1,y+22],'0d3952');
   poly([x,y,x-w+2,y+21,x,y+23,x+w,y+20],'11616b');
   for(let i=0;i<86;i++){
     let tx=int(-w,w),ty=Math.ceil(Math.abs(tx)*19/w);
     rect(x+tx,y+int(ty,21),int(1,2),1,pick(['0c4b5f','308c81','117073','4ec5aa']))
   }
   for(let tx=-w;tx<=w;tx++){
     let ty=y+Math.round(18-7*(tx/w)**2-4*tx/w);
     dot(x+tx,ty,'ffe5a5');bloom(x+tx,ty,4,4,'ffb346',.32);
     if((tx+w)%5===0){let c=pick(['ff7565','fdd76b','ffe384','ff789b']);ellipse(x+tx,ty,1,1,c);dot(x+tx,ty,'fffed4');bloom(x+tx,ty,5,5,c,.75)}
   }
 }
 bloom(82,14,20,20,'ffca67',.91,1.8);star(cv,82,14,5,'ffcb61');star(cv,82,14,3,'fffacd');
 for(let [x,y] of [[54,39],[86,30],[101,48],[71,52]]){
    rect(x,y,10,11,'152d51');rect(x,y,9,10,'fff3d7');rect(x+1,y+1,7,6,'739cce');rect(x+1,y+5,7,2,'629d8e');
    rect(x+2,y+2,2,2,'ffebb3');poly([x+5,y+3,x+3,y+6,x+7,y+6],'356090');rect(x+3,y-1,2,3,'ff8967')
 }
 for(let [x,y] of [[38,37],[119,27],[22,58],[133,51],[64,15]])star(cv,x,y,1,'fff4c5');
}
function project(id,name,title,make){
 seed=731+id;
 let cv=new Canvas(160,94);make(cv);
 for(let y=48;y<94;y++)cv.rect(0,y,160,1,'090e29',Math.min(.96,(y-48)/39)**1.25);
 let ink='121433';
 cv.rect(8,9,21,11,ink);cv.rect(9,8,19,13,ink);
 let pieces=[cv.img(),words('0'+id,13,11,1,'fff7dd',1,.07)];
 // A text label remains readable when the motion preference is reduced.
 const label=(x,y,fill)=>`<text x="${x}" y="${y}" font-family="PingFang SC, Microsoft YaHei, Noto Sans CJK SC, system-ui, sans-serif" font-weight="700" font-size="14" letter-spacing=".6" fill="${fill}">${title}</text>`;
 pieces.push(label(11,84,'#10122f'),label(11,83,'#fff8ec'));
 pieces.push('<path fill="#fff8ea" d="M139 71h10v10h-2v-6h-2v2h-2v2h-2v2h-2v2h-2v-2h2v-2h2v-2h2v-2h2v-2h-6z"/>');
 save(name,svg(160,94,title,'',pieces.join('\n')))
}
project(1,'walk','校园漫游',gateway);
project(2,'digest','B 站笔记',digest);
project(3,'album','极光相册',aurora);
