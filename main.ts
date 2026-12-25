// A tiny scanline painter. Coordinates stay in illustration space until fill time.
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const scale = 3, width = 1024, size = width * scale
const canvas = new Uint32Array(size * size)
let matrix = [1,0,0,1,0,0]
function group(x,y,deg,draw,sx=1,sy=1) {
  const old=matrix, [a,b,c,d,e,f]=old
  const r=deg*Math.PI/180, u=Math.cos(r), v=Math.sin(r)
  matrix=[(a*u+c*v)*sx,(b*u+d*v)*sx,(c*u-a*v)*sy,(d*u-b*v)*sy,a*x+c*y+e,b*x+d*y+f]
  draw()
  matrix=old
}
function fill(color,points) {
  const [a,b,c,d,e,f]=matrix, ink=parseInt(color,16)
  const rows=[]
  let low=size, high=0, X,Y
  for(let i=0;i<=points.length;i+=2){
    const x=points[i%points.length],y=points[(i+1)%points.length]
    const A=(a*x+c*y+e)*scale, B=(b*x+d*y+f)*scale
    if(i && Y!==B){
      const start=Math.max(0,Math.ceil(Math.min(Y,B)-.5))
      const end=Math.min(size,Math.ceil(Math.max(Y,B)-.5))
      low=Math.min(low,start); high=Math.max(high,end)
      for(let j=start;j<end;j++) (rows[j]??=[]).push(X+(A-X)*(j+.5-Y)/(B-Y))
    }
    X=A; Y=B
  }
  for(let j=low;j<high;j++){
    const row=rows[j].sort((x,y)=>x-y)
    for(let k=0;k<row.length;k+=2){
      const l=Math.max(0,Math.ceil(row[k]-.5)), h=Math.min(size,Math.ceil(row[k+1]-.5))
      if(h>l) canvas.fill(ink,j*size+l,j*size+h)
    }
  }
}
function poly(c,...p){fill(c,p)}
function ellipse(c,x,y,w,h=w){
  const p=[], n=Math.max(20,Math.ceil(6*Math.sqrt(Math.max(w,h))))
  for(let i=0;i<n;i++){
    const t=2*Math.PI*i/n
    p.push(x+w*Math.cos(t),y+h*Math.sin(t))
  }
  fill(c,p)
}
// Absolute line and cubic Bezier segments
function curve(s){
  const t=s.match(/[CL]|-?[\d.]+/g), p=[+t.shift(),+t.shift()]
  while(t.length){
    if(t.shift()==='L') p.push(+t.shift(),+t.shift())
    else {
      const [a,b,c,d,e,f]=t.splice(0,6).map(Number), x=p.at(-2), y=p.at(-1)
      for(let i=1;i<=30;i++){
        const v=i/30,u=1-v
        p.push(u**3*x+3*u*u*v*a+3*u*v*v*c+v**3*e,u**3*y+3*u*u*v*b+3*u*v*v*d+v**3*f)
      }
    }
  }
  return p
}
function path(c,s){fill(c,curve(s))}
function stroke(c,w,...p){
  for(let i=0;i<p.length;i+=2){
    const x=p[i],y=p[i+1],r=w/2
    ellipse(c,x,y,r)
    if(i){
      const a=p[i-2],b=p[i-1],len=Math.hypot(x-a,y-b)||1
      const u=(y-b)*r/len,v=(a-x)*r/len
      poly(c,a+u,b+v,x+u,y+v,x-u,y-v,a-u,b-v)
    }
  }
}
function line(c,w,s){stroke(c,w,...curve(s))}
const dark='2a2033', navy='233451', cream='fff2cf', white='fffbed', gold='ffbe39',
  coral='ff6460', pink='ff92a4', mint='63debd', teal='158e90', plum='622c41',
  peach='ffb078', tan='d97445', brown='a54934', blush='f57957', red='ce3549'
function star(x,y,r,c=cream){
  poly(c,x,y-r,x+r*.24,y-r*.23,x+r*.78,y,x+r*.24,y+r*.23,x,y+r,x-r*.24,y+r*.23,x-r*.78,y,x-r*.24,y-r*.23)
}
function hat(x,y,angle,s,c,trim){
  group(x,y,angle,()=>{
    path(c,'-48 0 L0 -109 L48 0 C30 14 -30 14 -48 0')
    poly(trim,-36,-27,31,-39,21,-62,-23,-55)
    line(trim,9,'-46 0 C-30 10 30 10 46 0')
    ellipse(trim,0,-110,14)
    ellipse(white,-4,-115,4)
  },s,s)
}
poly('236469',0,0,1024,0,1024,1024,0,1024)
ellipse('307679',508,564,596,588)
poly('164d56',0,800,1024,800,1024,855,0,855)
poly('b56349',0,842,1024,842,1024,1024,0,1024)
ellipse('853e40',512,939,625,112)
ellipse('e89761',512,941,598,101)
ellipse('ffc57c',512,941,555,86)
ellipse('ad5349',529,927,453,56)
line(cream,5,'-10 -26 C300 108 735 108 1034 -26')
for(let i=0;i<11;i++){
  const x=52+i*92
  group(x,74-.00037*(x-512)**2,(512-x)*.043,()=>{
    poly([coral,gold,mint,pink,cream][i%5],-39,0,39,0,0,69)
  })
}
function balloon(x,y,r,c,glint){
  group(x,y,r,()=>{
    line('c2e4cc',3,'0 83 C-35 157 35 173 0 272')
    poly(c,-10,95,0,71,10,95)
    path(c,'0 85 C-54 78 -105 -67 -9 -80 C96 -93 63 70 0 85')
    line(glint,12,'-38 -20 C-38 -35 -31 -48 -20 -53')
  })
}
balloon(91,78,12,gold,'ffe890')
balloon(12,155,-20,coral,'ffb295')
balloon(948,87,-12,pink,'ffd3bf')
balloon(1023,172,25,mint,'c4ffe2')
for(const [x,y,r] of [[268,143,14],[423,194,12],[666,142,15],[756,237,10],[120,161,10],[48,324,13],[265,332,13],[713,294,12],[967,348,14],[222,574,16],[799,548,15]]) star(x,y,r,gold)
for(const [x,y,r,c] of [[288,81,40,pink],[391,154,-30,mint],[521,165,38,coral],[679,225,-31,pink],[752,110,22,gold],[268,254,34,gold],[977,274,34,cream],[83,271,-25,mint],[309,234,-18,coral],[223,445,-24,gold],[37,616,30,cream],[804,477,32,pink]]) group(x,y,r,()=>poly(c,-5,-10,5,-10,5,10,-5,10))

function palm(x,y,r,skin){
  group(x,y,r,()=>{
    ellipse(skin,0,0,23,26)
    for(const [x,y] of [[-28,-32],[-10,-43],[12,-42],[31,-28],[36,2]]) stroke(skin,13,x*.42,y*.32,x,y)
  })
}
function mouth(x,y,w,h){
  group(x,y,0,()=>{
    ellipse(dark,0,0,25,33)
    path(coral,'-18 20 C-12 7 7 5 18 20 C10 34 -9 36 -18 20')
  },w/25,h/33)
}
function cheer(x,y,flip,skin,hair,shirt,female){
  group(x,y,0,()=>{
    if(female) for(const [a,b] of [[-51,-11],[49,8],[-36,-54],[14,-66],[60,-38],[58,53],[-48,54]]) ellipse(hair,a,b,46)
    for(const side of [-1,1]){
      const a=side<0? -148:118,b=side<0?-62:-106
      stroke(skin,34,side*108,86,a,b)
      stroke(shirt,57,side*44,132,side*110,82,side*126,28)
      palm(a,b,side*24,skin)
    }
    poly(navy,-90,324,94,324,103,547,-90,547)
    path(shirt,'-100 330 L-79 138 C-77 45 67 36 81 137 L108 330')
    ellipse(skin,0,73,31,35)
    group(0,0,-9,()=>{
      ellipse(skin,0,0,75,86)
      for(const side of [-1,1]){
        ellipse(skin,side*72,9,16,20)
        ellipse(female?'d75b44':blush,side*49,24,15,10)
        line(dark,8,side<0?'-43 3 C-39 -12 -23 -12 -19 2':'16 2 C21 -12 37 -12 41 2')
      }
      mouth(0,40,26,30)
      if(female){
        ellipse(gold,-78,29,9)
        ellipse(gold,78,29,9)
      } else path(cream,'-17 20 C-11 9 11 9 17 20 C11 26 -11 26 -17 20')
      path(hair,'-73 8 C-107 -85 -40 -112 27 -90 C77 -90 94 -49 71 4 L53 -38 C27 -29 -6 -42 -19 -53 C-21 -27 -57 -21 -61 -23')
      if(!female) ellipse(hair,-42,-72,54,32)
      hat(4,-78,9,.86,female?mint:coral,female?gold:cream)
    })
  },flip,1)
}
cheer(184,287,1,peach,'552b39','9970b9',false)
cheer(850,289,-1,tan,dark,'f96962',true)
// Armchair
for(const x of [347,708]) stroke(dark,57,x,857,x,912)
path('90243e','284 726 C295 482 183 276 373 269 C474 224 607 231 693 278 C854 277 749 516 770 711 L765 838 C757 936 293 921 283 845')
path('f45046','305 688 C308 500 181 255 389 279 C450 233 610 239 676 282 C854 261 751 515 755 707')
path(red,'325 678 C331 515 217 272 396 301 C472 257 587 253 678 302 C818 295 733 492 738 681')
path('aa2542','340 696 C365 568 303 320 408 316 C527 290 652 287 699 375 L723 708')
for(const x of [320,735]){
  ellipse('ad293b',x,485,11,15)
  ellipse('f45649',x,490,7,9)
}
stroke('bb2c40',124,357,798,699,798)
stroke('ea443e',79,343,775,719,775)
for(const x of [320,737]){
  stroke('d23442',144,x,661,x,793)
  ellipse('fb5b47',x,654,83,80)
  ellipse('e5433c',x,663,70,65)
}
// Knit cardigan and sleeves
const wool='ffb832',shade='dd7026'
stroke(shade,92,447,569,366,617,324,622)
stroke(wool,82,442,554,367,601,321,608)
path(shade,'370 715 C354 578 392 489 490 486 C635 453 721 570 674 739 C608 793 403 775 370 715')
path(wool,'366 703 C352 578 389 485 502 486 C612 449 695 572 658 705 C599 743 412 745 366 703')
poly(cream,433,514,502,665,568,507)
line(shade,11,'427 518 L503 663 L575 513')
stroke(shade,9,503,657,503,729)
ellipse(plum,518,694,8)
ellipse(plum,518,662,8)
stroke(shade,89,644,568,690,622,618,660)
stroke(wool,80,642,546,690,608,617,642)
group(622,641,-19,()=>stroke(shade,26,0,-32,0,29))
group(575,646,-12,()=>{
  ellipse(peach,0,0,42,30)
  stroke(peach,22,-20,-13,-41,-4)
  stroke(peach,22,-23,-4,-46,9)
  stroke(peach,21,-20,8,-39,22)
  stroke(peach,19,-10,16,-25,31)
  stroke(peach,20,-5,-14,-24,-26)
})
group(310,621,14,()=>{
  stroke(shade,25,-31,-23,31,-23)
  ellipse(peach,0,16,35,37)
  for(let i=-1;i<=1;i++) stroke(peach,21,i*21,24,i*22,57-9*Math.abs(i))
  stroke(peach,19,22,7,40,28)
})
// Trousers, socks and loose slippers
stroke(navy,103,429,760,606,760)
for(const side of [-1,1]){
  group(524+side*84,764,-side*11,()=>{
    stroke('263a58',128,0,6,0,94)
    stroke('395676',112,-4,0,-4,73)
    stroke('4b6984',17,-30,-24,-33,13)
    stroke(cream,74,0,100,0,148)
    stroke(navy,36,-51,78,51,78)
    stroke(teal,7,-33,111,33,111)
    stroke(teal,7,-33,124,33,124)
    group(0,157,-side*19,()=>{
      ellipse(plum,0,17,66,40)
      ellipse('784050',0,-1,68,41)
      ellipse(dark,0,-16,49,24)
      ellipse(cream,0,-19,35,19)
      path('169d98','-68 1 C-72 -71 72 -71 68 1 C59 42 -60 42 -68 1')
      line(mint,13,'-62 -14 C-39 9 37 9 62 -14')
      line('fee3ad',7,'-32 -30 L-16 -18 L0 -30 L16 -18 L32 -30')
    })
  })
}
// Grandpa, chin up
const snow='fff6da', shadow='e8c8a4'
group(529,404,17,()=>{
  for(const [x,y,r] of [[-102,-24,40],[-96,-62,38],[95,-61,47],[120,-16,44],[114,35,40]]) ellipse(shadow,x,y,r)
  ellipse(peach,0,-6,119,124)
  ellipse('ffc58c',-7,-25,107,103)
  ellipse('ffda9f',-40,-95,25,9)
  for(const [x,y,r] of [[84,-78,35],[109,-50,35],[122,-8,33],[-107,-49,29],[-117,-14,28]]) ellipse(snow,x,y,r)
  ellipse(peach,114,26,29,33)
  line(blush,8,'110 25 C118 6 138 24 121 37')
  for(const [x,y,r] of [[-95,52,36],[-72,89,45],[-26,111,48],[31,106,52],[70,81,46],[90,49,35]]) ellipse(shadow,x,y,r)
  ellipse(snow,-4,74,102,67)
  for(const [x,y,r] of [[-91,48,36],[-68,84,42],[-28,106,42],[25,99,47],[68,73,43],[89,43,34]]) ellipse(snow,x,y,r)
  ellipse(blush,-91,22,19,12)
  ellipse(blush,65,23,24,14)
  mouth(-21,68,49,57)
  line(white,14,'-96 -46 C-87 -61 -68 -64 -55 -59')
  line(white,15,'-1 -59 C16 -68 42 -61 50 -50')
  line(dark,9,'-88 -35 C-81 -23 -63 -23 -55 -35')
  line(dark,9,'-4 -29 C6 -15 27 -15 36 -30')
  // Slipped round spectacles
  group(-29,17,7,()=>{
    stroke(navy,7,83,0,144,-20)
    stroke(navy,7,-83,0,-100,-12)
    stroke(navy,7,-21,0,21,0)
    for(const x of [-49,49]){
      ellipse(navy,x,0,36,33)
      ellipse('ffcc99',x,0,29,26)
      line(white,5,`${x-19} 0 C${x-17} -8 ${x-14} -12 ${x-8} -15`)
    }
  })
  path(shadow,'-29 28 C-74 10 -72 64 -108 52 C-93 84 -46 79 -24 51 C0 83 60 82 76 42 C41 66 16 5 -29 28')
  path(white,'-29 22 C-74 4 -72 56 -112 45 C-91 76 -47 68 -24 43 C0 73 60 73 76 34 C41 58 16 -3 -29 22')
  ellipse('f77e54',-33,8,37,25)
  ellipse('ff9768',-37,2,33,21)
  ellipse('ffc590',-48,-5,11,6)
  hat(23,-118,14,.86,coral,gold)
})
// A clear sleep bubble catches the light at the corner of his mouth.
for(let y=474*scale;y<518*scale;y++){
  for(let x=506*scale;x<550*scale;x++){
    const radius=Math.hypot((x+.5)/scale-528,(y+.5)/scale-496)
    if(radius>22) continue
    const i=y*size+x, under=canvas[i]
    const tint=radius>19.5 ? .94 : .36
    const mix=(shift,channel)=>Math.round(((under>>>shift)&255)*(1-tint)+channel*tint)
    canvas[i]=(mix(16,107)<<16)|(mix(8,207)<<8)|mix(0,226)
  }
}
line(white,5,'515 491 C516 487 520 484 524 483')
ellipse(white,539,505,3)
// Three soft snore marks
for(const [x,y,s] of [[374,355,.51],[338,301,.7],[363,230,.93]]) group(x,y,-11,()=>stroke(cream,11,-21,-22,19,-22,-19,22,22,22),s,s)
// The hush brigade
function hush(x,y,flip,skin,hair,shirt){
  group(x,y,0,()=>{
    stroke(navy,49,-36,266,-53,374)
    stroke(navy,49,34,266,45,374)
    for(const i of [-1,1]){
      ellipse(dark,i*49+9,381,42,22)
      stroke(cream,7,i*49-24,396,i*49+40,396)
    }
    path(shirt,'-104 298 L-88 130 C-88 46 74 41 77 128 L88 298 C37 315 -62 314 -104 298')
    poly(cream,-57,83,-16,120,4,91,28,119,56,86)
    ellipse(skin,0,74,30,28)
    group(0,0,flip*6,()=>{
      ellipse(hair,-6,-6,94,98)
      if(flip>0) ellipse(hair,-72,-59,47)
      ellipse(skin,4,4,78,84)
      ellipse(skin,-70,17,19,21)
      ellipse(skin,79,11,15,19)
      path(hair,'-85 9 C-104 -113 89 -126 86 -26 C62 -24 40 -36 27 -54 C18 -25 -24 -6 -63 -9 L-67 14')
      for(const i of [-1,1]){
        ellipse(blush,12+i*49,32,14,9)
        ellipse(dark,19+i*30,9,7,12)
      }
      line(dark,6,'-28 -14 L-7 -23')
      line(dark,6,'37 -23 L57 -15')
      ellipse(plum,17,51,14,16)
      hat(-27,-78,-13,.8,flip>0?mint:gold,flip>0?gold:red)
    })
    stroke(shirt,54,51,126,71,171)
    const edge=flip>0?'ce6245':'c1563c'
    stroke(edge,26,19,91,15,33)
    ellipse(edge,33,96,27,30)
    stroke(edge,34,71,166,40,108)
    stroke(skin,29,71,166,40,108)
    ellipse(skin,33,96,24,27)
    stroke(skin,20,19,91,15,33)
    stroke(edge,22,30,76,47,78)
    stroke(edge,22,30,86,53,90)
    stroke(edge,22,31,98,53,103)
    stroke(skin,17,24,75,47,78)
    stroke(skin,17,28,86,53,90)
    stroke(skin,17,31,98,53,103)
    stroke(edge,3,40,84,50,85)
    stroke(edge,3,41,96,53,97)
  },flip,1)
}
hush(90,493,1,peach,plum,'15999c')
hush(917,545,-1,'ff9963','703144','60d5bb')
// Folded paper horn pinched between finger and thumb
stroke('60d5bb',51,866,712,809,759)
stroke('ff9963',30,809,755,779,691)
group(774,675,-22,()=>{
  stroke(navy,20,0,0,62,0)
  stroke(gold,9,60,-10,60,10)
  poly(gold,-94,-36,0,-4,0,4,-94,36)
  poly(red,-74,-29,-57,-23,-57,23,-74,29)
  poly(red,-41,-18,-30,-14,-30,14,-41,18)
  ellipse(cream,-94,0,15,40)
  ellipse(plum,-95,0,10,33)
  ellipse(dark,-98,0,6,24)
  ellipse('ff9963',4,24,24,24)
  stroke('ff9963',19,18,24,26,-17,10,-21,0,-12)
  stroke('ff9963',19,-8,23,-14,14,0,11)
  stroke('ffbf8a',6,-5,10,0,9)
})
// Cake bearer, one shoe off the ground
ellipse('8e4341',178,967,155,15)
stroke(tan,35,121,856,94,910,55,881)
stroke(tan,35,174,851,203,943)
stroke(navy,53,116,843,99,877)
stroke(navy,54,171,844,181,883)
function shoe(x,y,r){
  group(x,y,r,()=>{
    stroke(cream,39,0,-21,0,-3)
    stroke(red,37,-3,0,36,0)
    stroke(cream,10,-19,13,49,13)
    stroke(cream,6,13,-12,13,-4)
  })
}
shoe(46,882,-64)
shoe(208,947,21)
path('ff8976','84 847 L107 772 C132 736 187 748 202 789 L220 856 C175 870 121 862 84 847')
stroke(tan,24,192,784,243,804,354,804)
group(148,710,9,()=>{
  ellipse(dark,-9,-7,90,83)
  ellipse(tan,9,1,76,72)
  ellipse(tan,-60,19,18)
  for(const [x,y,r] of [[-66,-33,38],[-26,-60,35],[9,-67,31],[40,-59,26]]) ellipse(dark,x,y,r)
  ellipse('b54a37',-5,33,15,10)
  ellipse(dark,21,4,7,12)
  ellipse(dark,68,-2,6,11)
  ellipse(dark,50,32,10,13)
  line(dark,5,'6 -13 L24 -23')
  hat(-60,-63,-67,.68,pink,cream)
})
// A gust and three flames streaming in the same direction
line('ffe8bb',6,'413 500 C388 510 366 563 313 555 C284 551 291 521 310 530')
line(cream,5,'418 524 C411 541 384 566 358 575')
line('ffe8bb',5,'383 502 C365 516 353 523 337 524')
ellipse('80504e',335,804,120,12)
ellipse(tan,349,814,24,10)
stroke(cream,14,219,800,452,800)
path('99403c','234 708 L438 708 L438 788 C421 808 251 808 234 788')
path('ffac61','234 754 C260 768 416 768 438 754 L438 773 C412 789 260 789 234 773')
path('ff8aa0','231 706 L441 706 L441 736 C441 753 416 753 416 736 C416 728 401 727 401 743 C401 768 371 765 371 744 C371 735 354 735 354 752 C354 773 323 770 323 751 C323 736 305 737 305 744 C305 765 274 764 274 744 C274 730 260 731 260 739 C260 753 231 750 231 737')
ellipse(cream,336,706,105,21)
for(const x of [272,335,398]){
  const y=x===335?617:630
  stroke(x===335?coral:teal,18,x,y+13,x,704)
  for(let j=y+22;j<704;j+=24) stroke(white,6,x-6,j+3,x+6,j-4)
  stroke(dark,4,x,y+6,x-4,y-4)
  group(x,y,0,()=>{
    path('ff692d','0 0 C-35 1 -32 -28 -51 -45 C-28 -37 20 -37 9 -8 C7 -4 4 -1 0 0')
    path('ffe84e','0 0 C-19 -1 -15 -16 -29 -28 C-15 -22 17 -19 0 0')
  })
}
stroke('ff8976',44,138,793,175,827)
stroke(tan,27,171,826,217,845,266,822)
ellipse(tan,277,816,25,13)
stroke(tan,13,269,815,288,804)
// Average samples in each pixel and write unfiltered RGB scanlines.
const pixels=Buffer.alloc((width*3+1)*width)
let offset=0
for(let y=0;y<size;y+=scale){
  offset++
  for(let x=0;x<size;x+=scale){
    let r=0,g=0,b=0
    for(let j=0;j<scale;j++) for(let i=0;i<scale;i++){
      const rgb=canvas[(y+j)*size+x+i]
      r+=rgb>>>16; g+=(rgb>>>8)&255; b+=rgb&255
    }
    for(const v of [r,g,b]) pixels[offset++]=Math.round(v/(scale*scale))
  }
}
function chunk(name,data){
  const buffer=Buffer.alloc(data.length+12)
  buffer.writeUInt32BE(data.length)
  buffer.write(name,4)
  data.copy(buffer,8)
  let crc=-1
  for(const byte of buffer.subarray(4,-4)){
    crc^=byte
    for(let bit=0;bit<8;bit++) crc=(crc>>>1)^((crc&1)?0xedb88320:0)
  }
  buffer.writeUInt32BE(~crc>>>0,buffer.length-4)
  return buffer
}
const header=Buffer.alloc(13)
header.writeUInt32BE(width)
header.writeUInt32BE(width,4)
header[8]=8
header[9]=2
const dir=process.env.OUTPUT_DIR||'/output'
mkdirSync(dir,{recursive:true})
writeFileSync(join(dir,'entry.png'),Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
  chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))
]))
