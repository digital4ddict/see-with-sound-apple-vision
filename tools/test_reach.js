// Does a push away from you count, and does everything else NOT count? A pretend body with real arm lengths, tall, short and sitting, both hands.
// node tools/test_reach.js See_With_Sound.js            (add noelbow: the headset never gives the elbow. lost: the elbow comes and goes. noisy: shaky tracking)
const noElbow=process.argv.includes('noelbow'),lostElbow=process.argv.includes('lost'),noisy=process.argv.includes('noisy');let tick=0;
eval(require('fs').readFileSync(__dirname+'/test_script.js','utf8').split('\n(async()=>')[0].replace(/\b(const|let) /g,'var ').replace(/^class Vector3/m,'var Vector3=class Vector3'));
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647-.5};
const say0=console.log;console.log=(...a)=>/ready\. Hands/.test(a[0])||say0(...a);
const A={add:(a,b,s=1)=>a.map((v,i)=>v+b[i]*s),sub:(a,b)=>a.map((v,i)=>v-b[i]),dot:(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),len:a=>Math.hypot(...a),mul:(a,s)=>a.map(v=>v*s)};A.unit=a=>A.mul(a,1/(A.len(a)||1));
const j=a=>({worldTransform:{position:new Vector3(...a.map(v=>v+rnd()*(noisy?.016:.003)))}}),ease=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const F=Object.getPrototypeOf(async()=>{}).constructor;
async function body(height,seated){globalThis.seeWithSound=null;   // a person: eyes, shoulders and arm lengths from the usual body proportions
  hands.left=hands.right=null;const eyeY=(seated?.52:.936)*height+(seated?.42*0+.28*height:0),cam=g.scene.cameraTransform;let look=[0,0,-1];cam.position=new Vector3(0,eyeY,0);cam.transformVector=()=>new Vector3(...look);
  await new F(...Object.keys(g),src)(...Object.values(g));const S=globalThis.seeWithSound;if(taps.start){for(let i=0;i<180;i++)frame({deltaTime:1/90});tapOn('start')}const U=.186*height,L=.196*height;
  const shoulder=n=>[(n==='left'?-.105:.105)*height,cam.position.y-.118*height,.045*height];
  const arm=(n,p)=>{   // the elbow hangs down and a bit out, as it does on a real arm
    const s=shoulder(n),max=(U+L)*.995,d0=A.sub(p,s);let d=A.len(d0);if(d>max){p=A.add(s,A.unit(d0),max);d=max}const u=A.unit(A.sub(p,s)),x=(U*U-L*L+d*d)/(2*d),r=Math.sqrt(Math.max(0,U*U-x*x));
    let pole=[n==='left'?-.35:.35,-1,.15];pole=A.unit(A.sub(pole,A.mul(u,A.dot(pole,u))));return joints(A.add(A.add(s,u,x),pole,r),p)};
  const joints=(e,p)=>{const f=A.unit(A.sub(p,e)),o={wrist:j(A.add(p,f,-.04)),middleFingerKnuckle:j(A.add(p,f,.04)),indexFingerKnuckle:j(A.add(p,f,.04)),littleFingerKnuckle:j(A.add(p,f,.04))};o.wrist=j(A.add(p,f,-.12));tick++;if(!noElbow&&!(lostElbow&&tick%70<18))o.forearmArm=j(e);return{joints:o}};
  // the arm by its angles: up (0 = hanging, 90 = level, 180 = overhead) and bend of the elbow (0 = straight). For movements that are not pushes
  const angles=(n,up,bend)=>{const a=up*Math.PI/180,b=(up+bend)*Math.PI/180,s=shoulder(n),e=A.add(s,[0,-Math.cos(a)*U,-Math.sin(a)*U]);return joints(e,A.add(e,[0,-Math.cos(b)*L,-Math.sin(b)*L]))};
  const run=(n,sec,f)=>{for(let i=0;i<sec*90;i++){hands[n]=f?f(i/90/sec):null;frame({deltaTime:1/90})}};
  // look round, so the first step of the guide is done
  for(let i=0;i<9*90;i++){const a=i/90*1.2;look=[Math.sin(a),0,-Math.cos(a)];frame({deltaTime:1/90})}look=[0,0,-1];run('right',2,()=>angles('right',5,10));
  return{S,U,L,shoulder,arm,angles,run,look:d=>{look=d},full:U+L,cam};
}
const total=S=>S.throws+S.returns,fire=(b,n)=>{const s=b.shoulder(n),at=k=>b.arm(n,A.add(s,[0,-.1,-1],b.full*k));b.look([0,0,-1]);b.run(n,1,null);b.run(n,.8,()=>at(.5));b.run(n,.28,t=>at(.5+.45*ease(t)));b.run(n,.4,()=>at(.95));b.run(n,2.5,null)};
const want=(b,n,out)=>{if('hand'in b.S)b.S.hand=null;b.run(n,1,null);for(let i=0;i<6&&!!b.S.ball!==out;i++)fire(b,n);if('hand'in b.S)b.S.hand=null;if(!!b.S.ball!==out)errs.push('test could not prepare the ball')};
const DIRS={'45 up':[0,1,-1],'high':[.1,.55,-1],'a bit up':[0,.3,-1],'level':[0,0,-1],'level, sideways':[.8,0,-.7],'level, across':[-.4,0,-1],'a bit down':[0,-.3,-1],'low':[.1,-.55,-1]};
(async()=>{const table={};let pushes=0,good=0,worst=0,count=0;
for(const[h,seated]of[[1.5],[1.65],[1.8],[1.95],[1.75,true]]){const b=await body(h,seated);
  for(const n of['left','right'])for(const[d,dir0]of Object.entries(DIRS))for(const[size,time]of[[.95,.28],[.85,.4]]){   // a full push and a relaxed one
    want(b,n,false);
    const dir=A.unit([n==='left'?-dir0[0]:dir0[0],dir0[1],dir0[2]]),s=b.shoulder(n),rest=A.add(s,A.unit([n==='left'?.1:-.1,-.35,-1]),b.full*.5),from=mix(rest,A.add(s,dir,b.full*.5),.6),to=A.add(s,dir,b.full*size),t0=total(b.S);
    b.look(A.unit([0,dir[1]*.7,-1]));b.run(n,.5,k=>b.arm(n,mix(rest,from,ease(k))));b.run(n,.25,()=>b.arm(n,from));b.run(n,time,k=>b.arm(n,mix(from,to,ease(k))));b.run(n,.3,()=>b.arm(n,to));
    let off=null;b.run(n,.45,k=>b.arm(n,mix(to,rest,ease(k))));b.run(n,.4,()=>b.arm(n,rest));const made=total(b.S)-t0;
    pushes++;count++;const row=table[d]=table[d]||[0,0];row[1]++;if(made===1){good++;row[0]++}
    b.look([0,0,-1]);b.run(n,2.5);if(b.S.ball&&b.S.ball.at&&b.S.ball.state==='stuck'){const a=A.unit(A.sub(b.S.ball.at,s));off=Math.acos(Math.min(1,A.dot(a,dir)))*57.3;worst=Math.max(worst,off);(table.offs=table.offs||[]).push(off)}}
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
  'put it down after holding it out':(b,n)=>{const s=b.shoulder(n),o=A.add(s,[0,-.05,-1],b.full*.9);b.run(n,1,()=>b.arm(n,o));for(const v of[.35,.7])b.run(n,v,k=>b.arm(n,mix(o,A.add(s,[0,-1,-.1],b.full*.93),ease(k))));},
  'put it down from bent in front':(b,n)=>{const s=b.shoulder(n),o=A.add(s,[0,-.25,-1],b.full*.5);for(const v of[.3,.5,1]){b.run(n,.8,()=>b.arm(n,o));b.run(n,v,k=>b.arm(n,mix(o,A.add(s,[0,-1,-.1],b.full*.93),ease(k))));b.run(n,.5,()=>b.arm(n,A.add(s,[0,-1,-.1],b.full*.93)))}},
  'put it down in a forward curve':(b,n)=>{const s=b.shoulder(n),o=A.add(s,[0,-.1,-1],b.full*.5);b.run(n,.8,()=>b.arm(n,o));b.run(n,.6,k=>{const a=-.1-1.45*ease(k);return b.arm(n,A.add(s,[0,Math.sin(a),-Math.cos(a)],b.full*(.5+.45*ease(k))))})},
  'put it down from overhead':(b,n)=>{b.run(n,1,()=>b.angles(n,165,20));b.run(n,.6,k=>b.angles(n,165-160*ease(k),20-10*ease(k)))},
  'put it down from your head':(b,n)=>{b.run(n,1,()=>b.angles(n,95,130));b.run(n,.5,k=>b.angles(n,95-90*ease(k),130-120*ease(k)))},
  'drop it on the table':(b,n)=>{const s=b.shoulder(n),o=A.add(s,[0,-.2,-1],b.full*.45);b.run(n,.8,()=>b.arm(n,o));b.run(n,.4,k=>b.arm(n,mix(o,A.add(s,[0,-.85,-.5],b.full*.8),ease(k))))},
  'lift it to the front':(b,n)=>{const s=b.shoulder(n);b.run(n,.8,()=>b.angles(n,5,10));b.run(n,.7,k=>b.angles(n,5+80*ease(k),10))},
  'lift it bent':(b,n)=>{b.run(n,.8,()=>b.angles(n,5,10));b.run(n,.7,k=>b.angles(n,5+30*ease(k),10+80*ease(k)));b.run(n,1,()=>b.angles(n,35,90))},
  'stretch up':(b,n)=>{const s=b.shoulder(n);b.run(n,.8,()=>b.arm(n,A.add(s,[0,.2,-1],b.full*.45)));b.run(n,.4,k=>b.arm(n,A.add(s,A.unit([0,.2+3*ease(k),-1+.8*ease(k)]),b.full*(.45+.5*ease(k)))))},
  'pull it back':(b,n)=>{const s=b.shoulder(n);for(let i=0;i<3;i++){b.run(n,.8,()=>b.arm(n,A.add(s,[0,-.05,-1],b.full*.92)));b.run(n,.3,k=>b.arm(n,A.add(s,[0,-.05,-1],b.full*(.92-.42*ease(k)))));b.run(n,1.5,()=>b.arm(n,A.add(s,[0,-.6,-1],b.full*.4)));b.run(n,2.5,k=>b.arm(n,A.add(s,[0,-.05,-1],b.full*(.4+.52*ease(k)))))}},
  'fix the headset':(b,n)=>{const s=b.shoulder(n),o=A.add(s,[0,-1,-.1],b.full*.93),q=[s[0]*.7,b.cam.position.y+.02,-.12];b.run(n,.7,k=>b.arm(n,mix(o,q,ease(k))));b.run(n,1,()=>b.arm(n,q));b.run(n,.6,k=>b.arm(n,mix(q,o,ease(k))))},
  'turn round with a bent arm':(b,n)=>{const s=b.shoulder(n);b.run(n,2,k=>{const a=3*ease(k);b.look([Math.sin(a),0,-Math.cos(a)]);return b.arm(n,A.add(s,[0,-.4,-1],b.full*.5))});b.look([0,0,-1])},
  'hand comes into view stretched out':(b,n)=>{const s=b.shoulder(n);for(let i=0;i<4;i++){b.run(n,.6,null);b.run(n,.8,()=>b.arm(n,A.add(s,[0,-.1,-1],b.full*.9)))}},
  'tracking blinks while bent and stretched':(b,n)=>{const s=b.shoulder(n);for(let i=0;i<4;i++){b.run(n,.5,()=>b.arm(n,A.add(s,[0,-.2,-1],b.full*.5)));b.run(n,.1,null);b.run(n,.5,()=>b.arm(n,A.add(s,[0,-.1,-1],b.full*.9)));b.run(n,.1,null)}},
  'talk with your hands':(b,n)=>{const s=b.shoulder(n);b.run(n,6,k=>b.arm(n,A.add(s,[(n==='left'?-.1:.1)+.08*Math.sin(k*50),-.25+.07*Math.sin(k*37),-.3+.04*Math.sin(k*43)])))}};
let wrong=0,tries=0;for(const[k,f]of Object.entries(NOT)){let bad=0,all=0;for(const[h,seated]of[[1.5],[1.65],[1.8],[1.95],[1.75,true]]){const b=await body(h,seated);for(const n of['left','right'])for(const out of[false,true]){   // once with no ball out (would throw), once with a ball on the wall (would call it back)
  want(b,n,out);
  const t0=b.S.throws+b.S.returns;f(b,n);b.run(n,.5);b.run(n,2.5,null);all++;if(b.S.throws+b.S.returns>t0||(b.S.ball&&b.S.ball.state==='back'))bad++}}wrong+=bad;tries+=all;console.log(k.padEnd(42),bad?'FIRED '+bad+' / '+all:'quiet '+all+' / '+all)}
console.log('FALSE THROWS',wrong,'/',tries,'ERRORS',[...new Set(errs)]);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
