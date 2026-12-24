// Does a push count at every height, and does everything else NOT count? A pretend body with real arm lengths throws in every direction.
// node tools/test_reach.js See_With_Sound.js            (add noelbow to hide the elbow, as if the headset doesn't give it)
const noElbow=process.argv.includes('noelbow');
eval(require('fs').readFileSync(__dirname+'/test_script.js','utf8').split('\n(async()=>')[0].replace(/\b(const|let) /g,'var ').replace(/^class Vector3/m,'var Vector3=class Vector3'));
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647-.5};
const say0=console.log;console.log=(...a)=>/ready\. Hands/.test(a[0])||say0(...a);
const A={add:(a,b,s=1)=>a.map((v,i)=>v+b[i]*s),sub:(a,b)=>a.map((v,i)=>v-b[i]),dot:(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),len:a=>Math.hypot(...a),mul:(a,s)=>a.map(v=>v*s)};A.unit=a=>A.mul(a,1/(A.len(a)||1));
const j=a=>({worldTransform:{position:new Vector3(...a.map(v=>v+rnd()*.003))}}),ease=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const F=Object.getPrototypeOf(async()=>{}).constructor;
async function body(height,seated){   // a person: eyes, shoulders and arm lengths from the usual body proportions
  hands.left=hands.right=null;const eyeY=(seated?.52:.936)*height+(seated?.42*0+.28*height:0),cam=g.scene.cameraTransform;let look=[0,0,-1];cam.position=new Vector3(0,eyeY,0);cam.transformVector=()=>new Vector3(...look);
  await new F(...Object.keys(g),src)(...Object.values(g));const S=globalThis.seeWithSound;if(taps.start){for(let i=0;i<180;i++)frame({deltaTime:1/90});tapOn('start')}const U=.186*height,L=.196*height;
  const shoulder=n=>[(n==='left'?-.105:.105)*height,cam.position.y-.118*height,.045*height];
  const arm=(n,p)=>{   // the elbow hangs down and a bit out, as it does on a real arm
    const s=shoulder(n),max=(U+L)*.995,d0=A.sub(p,s);let d=A.len(d0);if(d>max){p=A.add(s,A.unit(d0),max);d=max}const u=A.unit(A.sub(p,s)),x=(U*U-L*L+d*d)/(2*d),r=Math.sqrt(Math.max(0,U*U-x*x));
    let pole=[n==='left'?-.35:.35,-1,.15];pole=A.unit(A.sub(pole,A.mul(u,A.dot(pole,u))));return joints(A.add(A.add(s,u,x),pole,r),p)};
  const joints=(e,p)=>{const f=A.unit(A.sub(p,e)),o={wrist:j(A.add(p,f,-.04)),middleFingerKnuckle:j(A.add(p,f,.04)),indexFingerKnuckle:j(A.add(p,f,.04)),littleFingerKnuckle:j(A.add(p,f,.04))};o.wrist=j(A.add(p,f,-.12));if(!noElbow)o.forearmArm=j(e);return{joints:o}};
  // the arm by its angles: up (0 = hanging, 90 = level, 180 = overhead) and bend of the elbow (0 = straight). For movements that are not pushes
  const angles=(n,up,bend)=>{const a=up*Math.PI/180,b=(up+bend)*Math.PI/180,s=shoulder(n),e=A.add(s,[0,-Math.cos(a)*U,-Math.sin(a)*U]);return joints(e,A.add(e,[0,-Math.cos(b)*L,-Math.sin(b)*L]))};
  const run=(n,sec,f)=>{for(let i=0;i<sec*90;i++){hands[n]=f?f(i/90/sec):null;frame({deltaTime:1/90})}};
  // look round, so the first step of the guide is done
  for(let i=0;i<9*90;i++){const a=i/90*1.2;look=[Math.sin(a),0,-Math.cos(a)];frame({deltaTime:1/90})}look=[0,0,-1];run('right',2,()=>angles('right',5,10));
  return{S,U,L,shoulder,arm,angles,run,look:d=>{look=d},full:U+L,cam};
}
const clear=async(b,n)=>{hands.left=hands.right=null;for(let k=0;k<3&&b.S.ball;k++){b.run(n,1);if(b.S.ball)press({phase:'ended',hand:n,ray:{origin:new Vector3(0,1.5,0),direction:new Vector3(0,0,-1)}});b.run(n,4)}};
const DIRS={'up to the ceiling':[0,1,-.25],'high':[.1,.8,-1],'a bit up':[0,.35,-1],'level':[0,0,-1],'level, sideways':[.9,0,-.5],'a bit down':[0,-.4,-1],'low':[.1,-.9,-.9],'down to the floor':[.05,-1,-.35]};
(async()=>{const table={};let pushes=0,good=0,worst=0,count=0;
for(const[h,seated]of[[1.5],[1.65],[1.8],[1.95],[1.75,true]]){const b=await body(h,seated);
  for(const n of['left','right'])for(const[d,dir0]of Object.entries(DIRS))for(const[size,time]of[[.95,.28],[.85,.4]]){   // a full push and a relaxed one
    const dir=A.unit([n==='left'?-dir0[0]:dir0[0],dir0[1],dir0[2]]),s=b.shoulder(n),rest=A.add(s,A.unit([n==='left'?.1:-.1,-.35,-1]),b.full*.5),from=mix(rest,A.add(s,dir,b.full*.5),.6),to=A.add(s,dir,b.full*size),t0=b.S.throws;
    b.look(A.unit([0,dir[1]*.7,-1]));b.run(n,.5,k=>b.arm(n,mix(rest,from,ease(k))));b.run(n,.25,()=>b.arm(n,from));b.run(n,time,k=>b.arm(n,mix(from,to,ease(k))));b.run(n,.3,()=>b.arm(n,to));
    const made=b.S.throws-t0;let off=null;if(made===1&&b.S.ball){}b.run(n,.45,k=>b.arm(n,mix(to,rest,ease(k))));b.run(n,.4,()=>b.arm(n,rest));
    pushes++;count++;const row=table[d]=table[d]||[0,0];row[1]++;if(made===1){good++;row[0]++}
    b.look([0,0,-1]);b.run(n,2.5);if(b.S.ball&&b.S.ball.at&&b.S.ball.state==='stuck'){const a=A.unit(A.sub(b.S.ball.at,s));off=Math.acos(Math.min(1,A.dot(a,dir)))*57.3;worst=Math.max(worst,off);(table.offs=table.offs||[]).push(off)}await clear(b,n);}
}
const offs=(table.offs||[]).sort((a,b)=>a-b);delete table.offs;for(const k in table)console.log(k.padEnd(22),table[k].join(' / '));console.log('PUSHES THAT COUNT',good,'/',pushes,'  aim off by',offs.length?offs[offs.length>>1].toFixed(0)+' degrees usually, '+worst.toFixed(0)+' at most':'-');
// none of these is a push
const NOT={
  'raise a straight arm':(b,n)=>b.run(n,.8,k=>b.angles(n,5+165*ease(k),8)),
  'raise it bent, then up':(b,n)=>b.run(n,1,k=>b.angles(n,5+150*ease(k),12+90*Math.sin(Math.PI*ease(k)))),
  'raise it slowly':(b,n)=>b.run(n,2.5,k=>b.angles(n,5+150*ease(k),12+90*Math.sin(Math.PI*ease(k)))),
  'hold it up for 5 seconds':(b,n)=>b.run(n,5,k=>b.angles(n,150+4*Math.sin(k*20),20+5*Math.sin(k*13))),
  'wave with it up':(b,n)=>b.run(n,4,k=>b.angles(n,110,50+25*Math.sin(k*40))),
  'scratch your head':(b,n)=>{b.run(n,.8,k=>b.angles(n,5+95*ease(k),10+125*ease(k)));b.run(n,2,k=>b.angles(n,100,135+5*Math.sin(k*60)));b.run(n,.8,k=>b.angles(n,100-95*ease(k),135-125*ease(k)))},
  'bent arm drops down':(b,n)=>{b.run(n,1,()=>b.angles(n,15,100));b.run(n,.4,k=>b.angles(n,15-10*ease(k),100-90*ease(k)))},
  'lower it slowly':(b,n)=>b.run(n,3,k=>b.angles(n,150-145*ease(k),20)),
  'arms hanging':(b,n)=>b.run(n,4,k=>b.angles(n,4+2*Math.sin(k*9),12)),
  'walk, arms swinging':(b,n)=>b.run(n,6,k=>{b.cam.position=new Vector3(0,b.cam.position.y,0);return b.angles(n,25*Math.sin(k*36),18+10*Math.sin(k*36))}),
  'hand creeping forward':(b,n)=>{const s=b.shoulder(n);b.run(n,4,k=>b.arm(n,A.add(s,[0,-.1,-1],b.full*(.4+.55*k))))},
  'talk with your hands':(b,n)=>{const s=b.shoulder(n);b.run(n,6,k=>b.arm(n,A.add(s,[(n==='left'?-.1:.1)+.08*Math.sin(k*50),-.25+.07*Math.sin(k*37),-.3+.04*Math.sin(k*43)])))}};
let wrong=0,tries=0;for(const[k,f]of Object.entries(NOT)){let bad=0,all=0;for(const[h,seated]of[[1.5],[1.65],[1.8],[1.95],[1.75,true]]){const b=await body(h,seated);for(const n of['left','right']){const t0=b.S.throws+b.S.returns;f(b,n);b.run(n,.5);await 0;all++;if(b.S.throws+b.S.returns>t0||b.S.ball)bad++;await clear(b,n)}}wrong+=bad;tries+=all;console.log(k.padEnd(26),bad?'FIRED '+bad+' / '+all:'quiet '+all+' / '+all)}
console.log('FALSE THROWS',wrong,'/',tries,'ERRORS',[...new Set(errs)]);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
