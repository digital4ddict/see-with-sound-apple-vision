// SEE WITH SOUND, version 2. One white ball of sound in a black room. Push it at a wall and it keeps calling from there.
//
//   PUSH A HAND OUT  = the ball flies out of your palm, and you hear it go. Either hand
//   IT HITS          = a thump with a glassy ring. It stays there, also when you pull back or walk away, and calls in beats like an Australian crossing signal
//   WALK TO IT       = the beats come faster, warmer and softer
//   PITCH            = what it hit. Floor low, wall middle, furniture higher, door and window highest. Corner or edge = a second, softer note
//   PUSH AGAIN       = it flies back to the hand that called it. Both hands must be pulled back before the next push counts
//   PINCH            = the same without pushing
//   IPHONE           = point the phone and tap anywhere to throw, tap again to call it back
// The sound is drawn too: thin white rings run from the ball over the real, scanned room. A small guide in front of you tells you what to do.
//
// SAFETY: with BLACK on you can't see real furniture, people or stairs. Clear the room first. It is an art prototype, NOT a mobility aid.
// Start it on Experience Start, in an immersive scene. It asks for hand tracking and for scanning the room.
// Without hands (Mac preview) an invisible hand plays a demo. The push and the aim come from digital4ddict/kamehameha-vision-pro (MIT).

// ---------- SETTINGS ----------
const BLACK = true;                   // true = everything black. false = you see your real room again
const COLOUR = '#FFFFFF';             // the bright parts: rings, net, ball and guide
const TINT = '#5AA9FF', TINT_AMOUNT = 0.85;    // the blue in the soft glow, trails and the ball. 0 = only white
const GRID = 0.3;                     // metres between the lines of the net
const GUIDE = true;                   // the steps in front of you. false = no text at all
const GLOW = 0.45;                    // Bloom, 0 = off
const NEAR_LINES = 0.9;               // metres. Things this close to you always show faint lines, so you don't walk into them. 0 = off
const VOLUME = 1.5;                   // 0 to 4
const SLOW = 0.52, FAST = 2.5;        // beats per second at FAR and at NEAR. 0.52 is the waiting rhythm of the real Australian button
const FAR = 6, NEAR = 0.5;            // metres from you to the ball: slowest beats here and beyond, fastest here and closer
const SETTLE = 6, SETTLED = 0.5;      // stand still next to the ball for this many seconds and the beat goes down to this loudness. It comes back when you move
const PUSH = 0.46, PUSH_BY = 0.13;    // metres: the hand is this far from your shoulder, and got this much further away in the last half second
const REST = 0.36;                    // both hands must come back to here before the next push counts
const BALL_SPEED = 3.5, BALL_SIZE = 0.05;    // metres per second, metres
const REACH = 9;                      // metres. A ball that hits nothing within this distance fades out with a low note
const PULSE_GAP = 0.38;               // seconds between two rings of light at least. Keep above 0.35: fast flashing can trigger seizures
const PULSE_SPEED = 2.5, PULSE_LIFE = 2.25;  // metres per second, seconds. Life may be at most 6 times the gap
const OUTLINE = 1, AFTERGLOW = 0.16;  // how bright the edges of the room are, and how much of the net stays round the ball
const PINCH_TOO = true;               // a pinch also throws, for people who can't or don't want to push
const PITCH = { floor: 329.6, ceiling: 440, wall: 587.3, other: 784, table: 880, seat: 880, bed: 880, cabinet: 880, stairs: 1046.5, door: 1318.5, window: 1318.5 };   // all from one scale (A minor pentatonic)
const SHADER_ROOM = '95906185-6A66-407B-A7AC-37AEBCB7AA37', SHADER_BALL = '6C8A28EB-DD8C-41F4-B7E5-6A43BF63CEA7', SHADER_GLOW = '62D93027-F567-435B-9095-8BE59619A4E0';   // Library > Shaders: See With Sound Room 2, Ball 2, Glow 2

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (dt, t) => 1 - Math.exp(-dt / t);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const arr = v => [v.x, v.y, v.z], vec = a => new Vector3(a[0], a[1], a[2]), AWAY = [0, -500, 0];

// ---------- THE SOUND ----------
const RECIPE = {
  name: 'See With Sound 2', volume: 1,
  parameters: [
    {name: 'pitch', default: 587.3, range: [100, 4000], unit: 'Hz'},
    {name: 'near', default: 0, range: [0, 1]},
    {name: 'chirp', default: 1, range: [0, 1]},
    {name: 'level', default: 1, range: [0, 1]},
    {name: 'flight', default: 0, range: [0, 1], live: true, glide: 0.06}],
  voices: [
    // BEAT: the crosswalk beat. body = the note that tells what it hit. Closer = slower attack, darker
    {id: 'body', trigger: 'beat', plays: 'onTrigger', source: {oscillator: {shape: 'triangle', frequency: {parameter: 'pitch'}}}, blocks: [{envelope: {attack: {parameter: 'near', scale: 0.008, offset: 0.004}, decay: {parameter: 'near', scale: 0.07, offset: 0.1}, sustain: 0, release: 0.03, curve: 'exponential'}}, {filter: {type: 'lowPass', cutoff: {parameter: 'near', scale: -1500, offset: 3400}, resonance: 0.71}}, {gain: {value: {parameter: 'level', scale: 0.42}}}]},
    // a second, slightly detuned layer
    {id: 'twin', trigger: 'beat', plays: 'onTrigger', source: {oscillator: {shape: 'sine', frequency: {parameter: 'pitch', scale: 1.006}}}, blocks: [{envelope: {attack: 0.008, decay: 0.17, sustain: 0, release: 0.04, curve: 'exponential'}}, {gain: {value: {parameter: 'near', scale: 0.12, offset: 0.14, times: {parameter: 'level'}}}}]},
    // the low, warm part. It gets fuller when you are close
    {id: 'warm', trigger: 'beat', plays: 'onTrigger', modulators: [{id: 'drop', envelope: {attack: 0.001, decay: 0.05, sustain: 0, release: 0.01}}], source: {oscillator: {shape: 'triangle', frequency: {parameter: 'pitch', scale: 0.25, modulate: {by: 'drop', octaves: 0.5}}}}, blocks: [{envelope: {attack: 0.005, decay: 0.13, sustain: 0, release: 0.03, curve: 'exponential'}}, {filter: {type: 'lowPass', cutoff: 700, resonance: 0.71}}, {gain: {value: {parameter: 'near', scale: 0.25, offset: 0.2, times: {parameter: 'level'}}}}]},
    // a soft touch of air: ears use the high part to find the direction
    {id: 'touch', trigger: 'beat', plays: 'onTrigger', source: {noise: {color: 'pink'}}, blocks: [{envelope: {attack: 0.002, decay: 0.03, sustain: 0, release: 0.01}}, {filter: {type: 'bandPass', cutoff: {parameter: 'near', scale: -900, offset: 3000}, resonance: 0.9}}, {gain: {value: {parameter: 'near', scale: -0.18, offset: 0.55, times: {parameter: 'level'}}}}]},
    // far away: the soft locating chirp of the real button
    {id: 'chirp', trigger: 'beat', plays: 'onTrigger', modulators: [{id: 'fall', envelope: {attack: 0.001, decay: 0.06, sustain: 0, release: 0.01}}], source: {oscillator: {shape: 'sine', frequency: {value: 1046.5, modulate: {by: 'fall', octaves: 0.12}}}}, blocks: [{envelope: {attack: 0.005, decay: 0.15, sustain: 0, release: 0.04, curve: 'exponential'}}, {gain: {value: {parameter: 'chirp', scale: 0.32, times: {parameter: 'level'}}}}]},
    // corner or edge = a second, softer note
    {id: 'edge', trigger: 'edge', plays: 'onTrigger', delay: 0.11, source: {oscillator: {shape: 'triangle', frequency: {parameter: 'pitch', scale: 1.5}}}, blocks: [{envelope: {attack: 0.005, decay: 0.11, sustain: 0, release: 0.03, curve: 'exponential'}}, {filter: {type: 'lowPass', cutoff: 2600, resonance: 0.71}}, {gain: {value: {parameter: 'level', scale: 0.22}}}]},
    // THROW: a swelling whoosh
    {id: 'whoosh', trigger: 'throw', plays: 'onTrigger', modulators: [{id: 'sweep', envelope: {attack: 0.12, decay: 0.45, sustain: 0, release: 0.05}}], source: {noise: {color: 'pink'}}, blocks: [{envelope: {attack: 0.1, decay: 0.45, sustain: 0, release: 0.08}}, {filter: {type: 'bandPass', cutoff: {value: 420, modulate: {by: 'sweep', octaves: 2.2}}, resonance: 1.1}}, {gain: {value: 0.95}}]},
    // and the falling tone of the real button
    {id: 'fallTone', trigger: 'throw', plays: 'onTrigger', modulators: [{id: 'fall', envelope: {attack: 0.001, decay: 0.5, sustain: 0, release: 0.05}}], source: {oscillator: {shape: 'triangle', frequency: {value: 293.7, modulate: {by: 'fall', octaves: 2}}}}, blocks: [{envelope: {attack: 0.03, decay: 0.48, sustain: 0, release: 0.08}}, {filter: {type: 'lowPass', cutoff: 2200, resonance: 0.71}}, {gain: {value: 0.24}}]},
    // TRAVEL: a moving hum that gets lower and darker as the ball flies away
    {id: 'hum', trigger: 'fly', plays: 'onTrigger', held: true, modulators: [{id: 'sway', lfo: {shape: 'sine', rate: 6.5}}], source: {oscillator: {shape: 'saw', frequency: {parameter: 'flight', scale: -73.4, offset: 220, modulate: {by: 'sway', octaves: 0.03}}}}, blocks: [{layer: {source: {oscillator: {shape: 'saw', frequency: {parameter: 'flight', scale: -110, offset: 331.5}}}, level: 0.6}}, {envelope: {attack: 0.08, decay: 0.1, sustain: 0.9, release: 0.12}}, {filter: {type: 'lowPass', cutoff: {parameter: 'flight', scale: -900, offset: 1700}, resonance: 1.1}}, {gain: {value: 0.2}}]},
    // with wind round it
    {id: 'air', trigger: 'fly', plays: 'onTrigger', held: true, source: {noise: {color: 'pink'}}, blocks: [{envelope: {attack: 0.08, decay: 0.1, sustain: 0.9, release: 0.12}}, {filter: {type: 'bandPass', cutoff: {parameter: 'flight', scale: -1300, offset: 2500}, resonance: 1.3}}, {gain: {value: 0.5}}]},
    // HIT: a low thump
    {id: 'thump', trigger: 'hit', plays: 'onTrigger', modulators: [{id: 'drop', envelope: {attack: 0.001, decay: 0.09, sustain: 0, release: 0.01}}], source: {oscillator: {shape: 'sine', frequency: {value: 73.4, modulate: {by: 'drop', octaves: 1.6}}}}, blocks: [{envelope: {attack: 0.003, decay: 0.38, sustain: 0, release: 0.05, curve: 'exponential'}}, {drive: {amount: 0.25}}, {gain: {value: 0.7}}]},
    // and a short glassy ring
    {id: 'ring', trigger: 'hit', plays: 'onTrigger', source: {impulse: {}}, blocks: [{resonator: {pitch: {parameter: 'pitch'}, modes: [{ratio: 1, decay: 0.7, gain: 0.32}, {ratio: 2.003, decay: 0.5, gain: 0.18}, {ratio: 3.01, decay: 0.3, gain: 0.1}, {ratio: 5.4, decay: 0.12, gain: 0.05}]}}]},
    // RETURN: the throw backwards
    {id: 'suck', trigger: 'recall', plays: 'onTrigger', modulators: [{id: 'rise', envelope: {attack: 0.42, decay: 0.12, sustain: 0, release: 0.05}}], source: {noise: {color: 'pink'}}, blocks: [{envelope: {attack: 0.42, decay: 0.12, sustain: 0, release: 0.05}}, {filter: {type: 'bandPass', cutoff: {value: 420, modulate: {by: 'rise', octaves: 2.2}}, resonance: 1.1}}, {gain: {value: 0.9}}]},
    // with a rising tone
    {id: 'riseTone', trigger: 'recall', plays: 'onTrigger', modulators: [{id: 'rise', envelope: {attack: 0.45, decay: 0.1, sustain: 0, release: 0.05}}], source: {oscillator: {shape: 'triangle', frequency: {value: 293.7, modulate: {by: 'rise', octaves: 1.5}}}}, blocks: [{envelope: {attack: 0.4, decay: 0.12, sustain: 0, release: 0.05}}, {filter: {type: 'lowPass', cutoff: 2200, resonance: 0.71}}, {gain: {value: 0.2}}]},
    // that ends in a soft catch
    {id: 'catch', trigger: 'back', plays: 'onTrigger', source: {impulse: {}}, blocks: [{resonator: {pitch: 293.7, modes: [{ratio: 0.5, decay: 0.16, gain: 0.45}, {ratio: 1, decay: 0.28, gain: 0.3}, {ratio: 1.5, decay: 0.36, gain: 0.2}, {ratio: 3, decay: 0.12, gain: 0.06}]}}]},
    // it hit nothing: a low falling note
    {id: 'gone', trigger: 'gone', plays: 'onTrigger', modulators: [{id: 'fall', envelope: {attack: 0.001, decay: 0.6, sustain: 0, release: 0.05}}], source: {oscillator: {shape: 'sine', frequency: {value: 146.8, modulate: {by: 'fall', octaves: 1}}}}, blocks: [{envelope: {attack: 0.04, decay: 0.6, sustain: 0, release: 0.08}}, {gain: {value: 0.3}}]}],
  output: [{echo: {time: 0.09, feedback: 0.25, mix: 0.1, cutoff: 2200}}, {gain: {value: 0.68}}] };

// ---------- STATE, other scripts can read it ----------
const S = globalThis.seeWithSound = { version: 2, throws: 0, hits: 0, returns: 0, misses: 0, ticks: 0, pulses: 0, ball: null, step: 'scan', scanned: 0, guide: '', hands: 'waiting', room: 'waiting', phone: false, haptics: false, demo: true, error: null, force: null };
const hand = name => ({ name, seen: false, lost: 9, p: null, out: 0, side: 0, past: [], ready: false });
const HANDS = [hand('left'), hand('right')], rings = [0, 1, 2, 3, 4, 5].map(() => ({ p: AWAY, born: -99 }));
const B = { state: 'none', p: null, dir: null, hit: null, by: null, flown: 0, start: 1, last: -99, landed: 0, fade: 0, reveal: 0, away: null, loud: 1, still: 0, spot: null, splash: null };
let now = 0, lastPulse = -99, lastGo = -99, ring = 0, everSeen = false, ringsOn = false, armed = true, core = null, halo = null, trail = null, dome = null, sound = null, shaded = false;

// ---------- THE HANDS ----------
const eye = { p: [0, 1.5, 0], f: [0, 0, -1] };
const shoulder = name => { const right = [-eye.f[2], 0, eye.f[0]]; return add(add(eye.p, [0, -0.25, 0]), right, name === 'left' ? -0.17 : 0.17); };
const at = j => { const p = j && j.worldTransform && j.worldTransform.position; return p ? arr(p) : null; };
function readHead() { const c = scene.cameraTransform, p = arr(c.position), f = arr(c.transformVector(new Vector3(0, 0, -1))), l = Math.hypot(f[0], f[2]); eye.p = S.demo && p[1] < 0.8 ? [p[0], 1.55, p[2]] : p; if (l > 1e-3) eye.f = [f[0] / l, 0, f[2] / l]; }
function readHand(h, data, dt) {
  const j = data && data.joints, w = j && at(j.wrist), k = j && at(j.middleFingerKnuckle); if (!w || !k) { h.seen = h.ready = false; h.lost += dt; h.past = []; return; }
  const i = at(j.indexFingerKnuckle), l = at(j.littleFingerKnuckle), p = i && l ? [0, 1, 2].map(n => (w[n] + i[n] + k[n] + l[n]) / 4) : [0, 1, 2].map(n => (w[n] + k[n]) / 2);
  h.p = h.seen ? add(h.p, sub(p, h.p), ease(dt, 0.03)) : p; h.seen = true; h.lost = 0;
  const o = sub(h.p, shoulder(h.name)); h.out = len(o); h.side = Math.hypot(o[0], o[2]);   // a hanging arm is long too, but not out to the front or side
  if (h.out < REST) h.ready = true;
  h.past.push([now, h.out]); while (h.past.length && now - h.past[0][0] > 0.5) h.past.shift();
}
const pushed = h => h.seen && h.ready && h.side > 0.25 && h.out > PUSH && h.out - Math.min(...h.past.map(q => q[1])) > PUSH_BY;
const rested = h => h.seen ? h.out < REST || h.side < 0.25 : h.lost > 0.3;
const aim = h => unit(sub(h.p, shoulder(h.name)));   // from the shoulder out through the palm, so it works with the palm forward and with flat fingers
let demoT = 0;
function demoHands(dt) {   // one hand throws, then the other calls it back, each time in another direction. It waits until the scan step is done
  if (S.step !== 'scan') demoT += dt; const step = Math.floor(demoT / 7), t = demoT % 7, right = step % 4 === 0 || step % 4 === 3, n = Math.floor(step / 2) % 3, k = clamp((t - 0.8) / 0.25) * (1 - clamp((t - 1.8) / 0.5)), out = 0.22 + 0.36 * k;
  const turn = [0.15, -0.6, 0.3][n], y = [0.1, 0.25, -0.5][n], c = Math.cos(turn), s = Math.sin(turn), r = [-eye.f[2], 0, eye.f[0]];
  const p = add(shoulder(right ? 'right' : 'left'), unit([eye.f[0] * c + r[0] * s, y, eye.f[2] * c + r[2] * s]), out), j = q => ({ worldTransform: { position: { x: q[0], y: q[1], z: q[2] } } }), data = { joints: { wrist: j(add(p, [0, -0.05, 0])), middleFingerKnuckle: j(add(p, [0, 0.05, 0])) } };
  return { left: right ? null : data, right: right ? data : null };
}

// ---------- WHAT IT HITS ----------
let planes = false;   // an iPhone without LiDAR: only flat surfaces, no shape of the room
function cast(from, dir) {
  if (planes) { let best = null; for (const q of scene.raycastAR(vec(from), vec(dir), 'surface', 'any') || []) { const p = arr(q.worldTransform.position), d = len(sub(p, from)); if (d > 0.02 && d < REACH && (!best || d < best.d)) best = { d, p, n: unit(arr(q.worldTransform.transformVector(new Vector3(0, 1, 0)))), kind: (q.anchor && q.anchor.classification) || 'other' }; } return best; }
  const hits = scene.raycast(vec(from), vec(dir)) || []; let best = null; for (const q of hits) if (q.type === 'sceneMesh' && q.distance > 0.02 && q.distance < REACH && (!best || q.distance < best.distance)) best = q; return best && { d: best.distance, p: arr(best.position), n: unit(arr(best.normal)), kind: best.classification || 'other' };
}
function target(from, dir) {
  const hit = cast(from, dir); if (!hit) return null; const s = unit(cross(dir, Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), u = cross(s, dir), w = Math.min(0.09, 0.12 / hit.d), round = [];
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; round.push(cast(from, unit(add(add(dir, s, w * Math.cos(a)), u, w * Math.sin(a))))); }   // six feelers about 12 cm round the spot
  // surfaces that face different ways = corner. A sudden step in depth, or nothing there = edge
  hit.edge = !planes && round.some(q => !q || dot(q.n, hit.n) < 0.5 || Math.abs(q.d - hit.d) > 0.35 + hit.d * 0.1); return hit;
}

// ---------- THE BALL ----------
const say = (name, values) => { if (sound) sound.trigger(name, values); }, hush = () => { if (sound) sound.release('fly'); }, travel = v => { if (sound) sound.setParameter('flight', clamp(v)); };
const tone = () => PITCH[B.hit && B.hit.kind] || PITCH.other;
const touch = kind => { if (S.haptics) try { scene.emitHaptic(kind); } catch (err) {} };   // iPhone only
function pulse(p) { const wait = now - lastPulse; if (wait < PULSE_GAP) return; if (lastPulse > 0) S.minGap = Math.min(S.minGap || 9, wait); lastPulse = now; rings[ring] = { p: p.slice(), born: now }; ring = (ring + 1) % rings.length; S.pulses++; }
function launch(from, dir) {
  B.dir = dir; B.p = add(from, dir, 0.1); B.hit = target(from, dir); if (B.hit) B.hit.d = Math.max(0, B.hit.d - 0.1); B.flown = B.reveal = 0; B.fade = 1; B.state = 'fly'; S.throws++; place(); travel(0); say('throw'); say('fly'); pulse(B.p); touch('impactSoft');
}
function fly(dt) {
  const end = B.hit ? B.hit.d : REACH, step = Math.min(BALL_SPEED * dt, end - B.flown); B.flown += step; B.p = add(B.p, B.dir, step); travel(B.flown / 4); if (B.flown < end - 1e-6) { pulse(B.p); return; }
  hush(); if (!B.hit) { B.state = 'fade'; S.misses++; say('gone'); return; }
  B.p = add(B.hit.p, B.hit.n, BALL_SIZE * 0.8); B.splash = { p: B.hit.p, born: now }; B.state = 'stuck'; S.hits++; B.last = B.landed = now; B.away = len(sub(B.p, eye.p)); B.loud = 1; B.still = 0; B.spot = eye.p; place(); say('hit', { pitch: tone() }); pulse(B.p); touch('impactHeavy');
}
function call(dt) {   // the crossing signal. It listens to where YOU are, so it speeds up while you walk to it
  B.away += (len(sub(B.p, eye.p)) - B.away) * ease(dt, 0.4);   // smoothed, so small head movements don't make it jitter
  const near = clamp((FAR - B.away) / (FAR - NEAR)), gap = 1 / (SLOW * Math.pow(FAST / SLOW, near));   // every metre closer is the same step faster, no rush at the end
  if (len(sub(eye.p, B.spot)) > 0.3) { B.spot = eye.p; B.still = 0; } else if (B.away < 1.1) B.still += dt; else B.still = 0;
  B.loud += ((B.still > SETTLE ? SETTLED : 1) - B.loud) * ease(dt, B.still > SETTLE ? 1.5 : 0.4);
  if (now < Math.max(B.landed + 0.8, B.last + gap)) return;
  B.last = now; S.ticks++; S.gap = gap; pulse(B.p); const v = { pitch: tone(), near, chirp: clamp(1 - near * 2.6), level: (1 - 0.3 * near) * B.loud }; S.level = v.level; say('beat', v); if (B.hit.edge) say('edge', { pitch: v.pitch, level: v.level }); touch('impactLight');
}
function comeBack(dt) {   // to the hand that called it, or to your chest when that hand is out of sight
  const h = B.by, goal = h && h.seen ? h.p : add(eye.p, [0, S.phone ? 0 : -0.35, 0]), to = sub(goal, B.p), d = len(to), step = BALL_SPEED * 1.3 * dt; travel(d / 4); if (d > step + 0.06) { B.dir = unit(to); B.p = add(B.p, B.dir, step); pulse(B.p); return; }
  hush(); B.p = goal.slice(); place(); say('back'); touch('impactMedium'); B.state = 'none'; B.hit = B.away = B.splash = null; B.fade = 0; S.returns++;
}
function go(h, from, dir) {   // the same for every hand: no ball out = throw, ball on the wall = call back, ball in the air = ignore
  armed = false; if (h) h.ready = false; if (B.state === 'none') launch(from, dir); else if (B.state === 'stuck') { B.state = 'back'; B.start = Math.max(0.5, len(sub(B.p, eye.p))); travel(B.start / 4); say('recall'); say('fly'); pulse(B.p); } else return; B.by = h; lastGo = now;
}
function press(e) {   // pinch on Vision Pro, tap on iPhone, click on the Mac
  if (e.phase !== 'ended' || e.cancelled || !core || now - lastGo < 0.6) return; everSeen = everSeen || !!e.hand; const h = e.hand ? HANDS[e.hand === 'left' ? 0 : 1] : null, ray = e.ray;
  if (S.phone || !ray) { const c = scene.cameraTransform; go(null, arr(c.position), unit(arr(c.transformVector(new Vector3(0, 0, -1))))); }   // the phone itself is the pointer, so nobody has to find a spot on the screen
  else go(h, h && h.seen ? h.p : arr(ray.origin), unit(arr(ray.direction)));
}
function act(dt) {
  if (!armed && HANDS.every(rested)) armed = true;   // two hands moving together never throw and call back in one go
  const h = HANDS.find(pushed); if (h) { if (armed) { go(h, h.p, aim(h)); return; } h.ready = false; }
  if (B.state === 'fly') fly(dt); else if (B.state === 'stuck') call(dt); else if (B.state === 'back') comeBack(dt);
}

// ---------- THE ROOM ----------
let measured = -9; const room = { known: false, mid: [0, 0, 0], h: 0, yaw: 0, x: 0, z: 0, want: null }, net = { p: [0, 0, 0], yaw: 0, fixed: false };
function measure() {   // the size and direction of the room, from Scenery's own scan. The shader draws the edges with it
  const R = scene.tracking.room, t = R.worldTransform, b = R.boundingBox; if (!t || !b || !b.extents) return; const x = arr(t.transformVector(new Vector3(1, 0, 0)));
  let yaw = Math.atan2(x[2], x[0]), w = b.extents.x / 2, d = b.extents.z / 2, turn = yaw - room.yaw, k = Math.round(turn / (Math.PI / 2)); if (k % 2) [w, d] = [d, w]; yaw -= k * Math.PI / 2;   // the scan sometimes swaps the two sides. The net must not jump then
  room.want = { mid: arr(t.position), h: b.extents.y, yaw, x: w, z: d }; if (!room.known) { Object.assign(room, room.want); room.known = true; }
}
const axisX = a => [Math.cos(a), 0, Math.sin(a)], axisZ = a => [-Math.sin(a), 0, Math.cos(a)];
function drawRoom(dt) {
  const R = scene.tracking.room, put = (n, v) => R.setMaterialParameter(n, v, { type: 'vector4' });
  if (now - measured > 1) { measured = now; try { measure(); } catch (err) {} }
  if (room.want) { const k = ease(dt, 0.8), w = room.want; room.mid = add(room.mid, sub(w.mid, room.mid), k); for (const n of ['h', 'yaw', 'x', 'z']) room[n] += (w[n] - room[n]) * k; }
  if (!net.fixed && room.known) { net.yaw = room.yaw; net.p = add(add(room.mid, axisX(room.yaw), -room.x), axisZ(room.yaw), -room.z); if (S.step !== 'scan') net.fixed = true; }   // the net starts in a corner and stays put after the scan
  rings.forEach((r, i) => { const age = now - r.born; put('ring' + i, [...r.p, age < PULSE_LIFE ? age : -1]); });
  const s = B.splash && now - B.splash.born < 1.4 ? B.splash : null; put('hitAt', s ? [...s.p, now - s.born] : [...AWAY, -1]); put('ball', [...(B.p || AWAY), B.fade * 0.85]); put('me', [...eye.p, NEAR_LINES]); put('gridAt', [...net.p, net.yaw]);
  put('roomMiddle', [...room.mid, OUTLINE && room.known ? room.h : 0]); put('roomX', [...axisX(room.yaw), room.x]); put('roomZ', [...axisZ(room.yaw), room.z]); R.setMaterialParameter('reveal', B.reveal);
}

// ---------- DRAWING THE BALL ----------
let rush = 0, tail = 0;
const place = () => { const p = vec(B.p || AWAY); core.worldPosition = p; halo.worldPosition = p; };
const set = (e, n, v) => { if (shaded) e.representation.setMaterialParameter(n, v, { type: 'float' }); };
const turnTo = d => { const q = [-d[1], d[0], 0, 1 + d[2]], l = Math.hypot(...q); return l < 1e-4 ? Rotation.quaternion(0, 1, 0, 0) : Rotation.quaternion(q[0] / l, q[1] / l, 0, q[3] / l); };   // turns the z axis into direction d
function drawBall(dt) {
  if (B.state === 'fade') { B.fade = Math.max(0, B.fade - dt * 2); if (!B.fade) { B.state = 'none'; B.hit = null; } }
  if (B.state === 'none') {   // a small ball grows in the palm of the hand that comes up
    let want = 0, best = null; if (armed && now - lastGo > 0.6) for (const h of HANDS) { const w = h.seen && h.ready && h.side > 0.15 ? clamp((h.out - 0.25) / (PUSH - 0.25)) * 0.7 : 0; if (w > want) { want = w; best = h; } }
    B.fade += (want - B.fade) * ease(dt, 0.08); if (best) B.p = add(best.p, aim(best), 0.08);
  }
  B.reveal = B.state === 'stuck' ? Math.min(6, (now - B.landed) * PULSE_SPEED) : Math.max(0, B.reveal - dt * 6);
  const moving = B.state === 'fly' || B.state === 'back', since = B.state === 'stuck' ? now - B.last : 9, swell = since < 0.4 ? Math.sin(Math.PI * since / 0.4) : 0, s = Math.max(0.0001, BALL_SIZE / 0.05 * B.fade * (1 + 0.08 * swell));
  rush += ((moving ? 1 : 0) - rush) * ease(dt, 0.12); tail += ((moving ? 1 : 0) - tail) * ease(dt, moving ? 0.15 : 0.1);
  place(); core.scale = vec([s, s, s]); halo.scale = vec([s, s, s]); set(core, 'light', clamp(B.fade * 1.3)); set(core, 'beat', since); set(core, 'rush', rush); set(halo, 'light', B.fade * (0.85 + 0.15 * swell + 0.35 * rush));
  const long = tail > 0.02 && B.dir && B.p ? Math.max(0.02, tail * (B.state === 'fly' ? Math.min(0.8, B.flown + 0.05) : 0.8)) : 0;
  if (long) { const back = [-B.dir[0], -B.dir[1], -B.dir[2]]; trail.worldPosition = vec(add(B.p, back, long / 2)); trail.worldRotation = turnTo(back); trail.scale = vec([BALL_SIZE / 0.05, BALL_SIZE / 0.05, long / 0.08]); } else trail.worldPosition = vec(AWAY);
  set(trail, 'light', tail * B.fade);
  S.ball = B.state === 'none' ? null : { state: B.state, at: B.p, kind: B.hit && B.hit.kind, edge: !!(B.hit && B.hit.edge), away: B.away };
}

// ---------- THE GUIDE: one step at a time, it moves on when you have done it ----------
const SAY = {
  scan: ['scan', 'Look around the room', 'Finding your walls'],
  push: ['push', 'Push your hand out', 'to throw a ball'], walk: ['walk', 'Walk closer', 'It beats faster'], back: ['back', 'Push again', 'to call it back'],
  done: ['done', 'That\u2019s it', 'Throw it anywhere'], hand: ['push', 'Hold your hand up', 'in front of you'], miss: ['miss', 'No wall there', 'Try another direction'],
  tap: ['tap', 'Tap to throw', 'Point at a wall first'], tapBack: ['tap', 'Tap again', 'to call it back'] };
const ICONS = { scan: 'viewfinder', push: 'hand.raised.fill', walk: 'figure.walk', back: 'arrow.uturn.backward', done: 'checkmark', miss: 'arrow.triangle.2.circlepath', tap: 'hand.tap.fill' }, STEPS = ['scan', 'throw', 'walk', 'back'], BARS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const G = { panel: null, views: {}, shown: null, small: false, alpha: 0, p: null, since: 0, far: 0, missAt: -99, idle: 0, misses: 0, probe: 0, start: -1, seen: new Set() };
function look(dt) {   // how much of the room the scan knows: nine looks from where you stand. Quiet rings show it working
  if ((G.probe -= dt) > 0) return; G.probe = 0.35; const from = eye.p; pulse2();
  for (let i = 0; i < 9; i++) { const a = i * Math.PI / 4; if (cast(from, i < 8 ? unit([Math.cos(a), -0.12, Math.sin(a)]) : [0, -1, 0])) G.seen.add(i); }
}
let quiet = 0; const pulse2 = () => { if (now - quiet > 1.4) { quiet = now; pulse(add(eye.p, [0, -1, 0])); } };
function next(step) { S.step = step; G.since = now; if (step === 'walk') G.far = B.away; }
function steps(dt) {
  if (G.start < 0) G.start = now; const t = now - G.since, misses = S.misses;
  if (misses !== G.misses) { G.misses = misses; G.missAt = now; }
  if (S.step === 'scan') { look(dt); const share = G.seen.size / 9, time = now - G.start; S.scanned = Math.min(clamp(share / 0.75), clamp(time / 3.5)); if (S.hits) next('walk'); else if ((S.scanned >= 1 || time > 18 && G.seen.size) && B.state === 'none') next('throw'); else if (S.scanned >= 1) next('throw'); }
  else if (S.step === 'throw') { if (B.state === 'stuck') next('walk'); }
  else if (S.step === 'walk') { if (B.state === 'none') next('done'); else if (B.state === 'stuck') { G.far = Math.max(G.far, B.away); if (t > 2.5 && (G.far - B.away > 0.6 || B.away < 0.9) || t > 25) next('back'); } }
  else if (S.step === 'back') { if (B.state === 'none') next('done'); }
  else if (S.step === 'done' && t > 3) next('free');
  G.idle = now - Math.max(lastGo, G.since);
}
function wanted() {   // which text belongs here right now, or null
  const noHand = !S.phone && !S.demo && S.hands === 'on' && HANDS.every(h => h.lost > 1.5), air = B.state === 'fly' || B.state === 'back', push = S.phone ? 'tap' : noHand ? 'hand' : 'push', back = S.phone ? 'tapBack' : noHand ? 'hand' : 'back';
  if (S.step === 'scan') return 'scan'; if (now - G.missAt < 3 && B.state !== 'fly') return 'miss'; if (air) return null;
  if (S.step === 'throw') return B.state === 'none' ? push : null; if (S.step === 'walk') return now - G.since < 1 ? null : 'walk'; if (S.step === 'back') return back; if (S.step === 'done') return 'done';
  const i = G.idle; return i > 20 && (i - 20) % 45 < 6 ? (B.state === 'none' ? S.phone ? 'tap' : 'push' : S.phone ? 'tapBack' : 'back') : null;   // later: a small, quiet reminder when nothing happens for a while
}
function drawGuide(dt) {
  if (!G.panel) return; const want = wanted(), small = S.step === 'free';
  if (want !== G.shown) { G.alpha = Math.max(0, G.alpha - dt / 0.2); if (!G.alpha) {
    G.shown = want; S.guide = want ? SAY[want][1] + ' ' + SAY[want][2] : ''; if (want) { const [icon, big, little] = SAY[want], v = G.views; v.big.text = big; v.little.text = little; for (const k in ICONS) v['icon_' + k].isHidden = k !== icon; v.bar.isHidden = want !== 'scan'; v.dots.isHidden = small || want === 'done'; const n = STEPS.indexOf(S.step); STEPS.forEach((q, i) => { v['dot' + i].opacity = i === n ? 1 : 0.25; }); } G.small = small; } }
  else G.alpha = clamp(G.alpha + (want ? dt / 0.35 : -dt / 0.35)); if (S.step === 'scan' && G.shown === 'scan') { const p = Math.round(S.scanned * 48) / 4; if (p !== G.bar) { G.bar = p; for (const i of BARS) G.views['bar' + i].opacity = 0.18 + 0.82 * clamp(p - i); } }
  const a = G.alpha * (G.small ? 0.6 : 1); if (a !== G.drawn) { G.drawn = a; G.panel.representation.opacity = a; } if (S.phone) return;
  // it follows slowly, a little below your eyes, and only when you have turned or walked away from it
  if (now - (G.looked || -9) > 0.2) { G.looked = now; const hit = cast(eye.p, unit([eye.f[0], -0.32, eye.f[2]])); G.room = hit ? clamp(hit.d - 0.2, 0.45, 1.3) : 1.3; } G.reach = (G.reach || 1.3) + ((G.room || 1.3) - (G.reach || 1.3)) * ease(dt, 0.2); const near = G.reach / 1.3;   // close to a wall it comes nearer and gets smaller, so the wall never hides it
  const goal = add(add(eye.p, eye.f, G.reach), [0, (G.small ? -0.55 : -0.42) * near, 0]); if (!G.p || len(sub(G.p, goal)) > 2 || !G.alpha) G.p = goal; if (len(sub(G.p, goal)) > 0.3) G.move = true; if (len(sub(G.p, goal)) < 0.04) G.move = false; if (G.move) G.p = add(G.p, sub(goal, G.p), ease(dt, 0.35));
  const to = sub(eye.p, G.p), yaw = Math.atan2(to[0], to[2]), tilt = -Math.atan2(to[1], Math.hypot(to[0], to[2])), k = (G.small ? 1.25 : 1.8) * near; G.panel.worldPosition = vec(G.p); G.panel.scale = vec([k, k, k]);
  const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cx = Math.cos(tilt / 2), sx = Math.sin(tilt / 2); G.panel.worldRotation = Rotation.quaternion(cy * sx, sy * cx, -sy * sx, cy * cx);
}
async function buildGuide() {
  const f = S.phone ? 0.56 : 1, icon = k => UI.button({ name: 'icon_' + k, icon: { systemName: { _0: ICONS[k] } }, iconPointSize: 60 * f, isHidden: k !== 'scan', sizing: [84 * f, 84 * f], padding: 0, style: { appearance: 'custom', foregroundColor: COLOUR } });
  const label = (name, text, size, weight, color) => UI.label({ name, text, lineLimit: 1, style: { font: { size: size * f, weight }, foregroundColor: color } });
  const tree = UI.vStack({ alignment: 'center', spacing: 18 * f, sizing: 'fill', padding: { horizontal: 30 * f, vertical: 24 * f }, style: { backgroundColor: '#000000', shape: 34 * f }, children: [
    UI.hStack({ alignment: 'center', spacing: 22 * f, children: [UI.zStack({ sizing: [84 * f, 84 * f], children: Object.keys(ICONS).map(icon) }), UI.vStack({ alignment: 'leading', spacing: 6 * f, children: [label('big', SAY.scan[1], 46, 'semibold', COLOUR), label('little', SAY.scan[2], 32, 'regular', COLOUR + 'D0')] })] }),
    UI.hStack({ name: 'bar', spacing: 8 * f, children: BARS.map(i => UI.shape({ name: 'bar' + i, shape: { capsule: {} }, sizing: [28 * f, 6 * f], style: { backgroundColor: COLOUR } })) }),
    UI.hStack({ name: 'dots', spacing: 12 * f, children: STEPS.map((q, i) => UI.shape({ name: 'dot' + i, shape: { circle: {} }, sizing: [10 * f, 10 * f], style: { backgroundColor: COLOUR } })) })] });
  const e = await scene.createEntity(createPanel(tree, { panelSize: [660 * f, 220 * f], material: 'transparent', cornerRadius: 34 * f }).name('See With Sound Guide').anchor(S.phone ? Anchor.screenSpace({ alignment: 'bottom', insets: 40 }) : Anchor.position(0, 1, -1.3)));
  e.representation.opacity = 0; for (const n of ['big', 'little', 'bar', 'dots', 'dot0', 'dot1', 'dot2', 'dot3', ...BARS.map(i => 'bar' + i), ...Object.keys(ICONS).map(k => 'icon_' + k)]) G.views[n] = e.representation.findView({ name: n }); G.panel = e; S.guide = SAY.scan[1] + ' ' + SAY.scan[2];
}

function frame(e) {
  const dt = clamp(e && e.deltaTime || 1 / 60, 0.001, 0.1); now += dt; readHead(); let T = null; try { T = scene.tracking.hands; } catch (err) {}
  let data = S.force || { left: T && T.left, right: T && T.right }; if (data.left || data.right) everSeen = true; S.demo = !everSeen && !S.phone && !S.force && S.hands !== 'asking' && S.hands !== 'on'; if (S.demo) data = demoHands(dt);
  for (const h of HANDS) readHand(h, data[h.name], dt); act(dt); steps(dt); drawBall(dt); if (ringsOn) drawRoom(dt); if (dome) dome.worldPosition = vec(eye.p); drawGuide(dt);
}

// ---------- START ----------
const has = f => environment.features.has(f), oops = (what, err) => { S.error = what + ' ' + String(err && err.message || err); console.error('See with sound: ' + S.error); };
const make = async (shape, name, mat) => { const e = await scene.createEntity(shape.name('See With Sound ' + name).revealAnimation(false).anchor(Anchor.position(0, -500, 0))); await e.setMaterial(mat); return e; };
S.phone = environment.deviceCategory === 'handheld'; S.haptics = has('haptics');
if (BLACK) try { dome = await make(createSphere(30, 32), 'Black', Material.unlit({ color: '#000000', disableToneMapping: true, faceCulling: 'none' })); } catch (err) { oops('The black room did not load.', err); }
if (GLOW && has('bloom')) try { scene.setBloom({ strength: GLOW, threshold: 1, blurRadius: 14, scope: 'wholeScene' }); } catch (err) { console.warn('See with sound: no Bloom here. ' + (err && err.message)); }
if (GUIDE) try { await buildGuide(); } catch (err) { oops('The guide did not load.', err); }
if (S.phone) S.hands = 'phone'; else if (has('handTracking')) { S.hands = 'asking'; try { await scene.tracking.hands.enable(); S.hands = 'on'; } catch (err) { S.hands = 'off'; console.warn('See with sound: no hands, pinch still works. ' + (err && err.message)); } } else S.hands = 'not on this device';
const mesh = has('sceneReconstruction'); planes = !mesh && S.phone && has('planeDetection');
if (!mesh && !planes) { S.room = 'not on this device'; S.error = 'This device or Scenery version cannot scan the room'; console.error('See with sound: ' + S.error); return; }
try { await scene.tracking.room.enable(); S.room = planes ? 'flat surfaces only' : 'on'; } catch (err) { S.room = 'off'; oops('No room scan.', err); return; }
const shader = (id, blend) => Material.customShader(Object.assign({ shaderLibrary: id, writesDepth: !blend }, blend ? { blendMode: blend } : {})).setParameter('colour', COLOUR, { type: 'color' }).setParameter('tint', TINT, { type: 'color' }).setParameter('tintAmount', TINT_AMOUNT);
const ballShapes = async mats => { core = await make(createSphere(0.05, 48), 'Ball', mats[0]); halo = await make(createSphere(0.17, 48), 'Glow', mats[1]); trail = await make(createSphere(0.04, 32), 'Trail', mats[2]); };
try { await ballShapes([shader(SHADER_BALL), shader(SHADER_GLOW, 'additive').setParameter('part', 0).setParameter('inner', 0.05 / 0.17), shader(SHADER_GLOW, 'additive').setParameter('part', 1)]); shaded = true; }
catch (err) { oops('The ball shaders did not load, a plain white ball is used.', err); const soft = o => Material.unlit({ color: COLOUR, disableToneMapping: true, writesDepth: false }).opacity(o).blendMode('additive'); await ballShapes([Material.unlit({ color: COLOUR, disableToneMapping: true }), soft(0.12), soft(0.2)]); }
try { sound = await core.playSound(RECIPE, {}, { gain: VOLUME }); } catch (err) { oops('The sound did not start.', err); }
if (mesh) try {
  const m = shader(SHADER_ROOM, BLACK ? null : 'transparent').blendMode(BLACK ? 'opaque' : 'transparent').setParameter('dark', BLACK ? 1 : 0).setParameter('speed', PULSE_SPEED).setParameter('life', PULSE_LIFE).setParameter('afterglow', AFTERGLOW).setParameter('outline', OUTLINE).setParameter('grid', GRID); await scene.tracking.room.setMaterial(m); ringsOn = true;
} catch (err) { oops('The room shader did not load, sound still works.', err); }
if (PINCH_TOO || S.phone) scene.on('press', press);
scene.on('render', frame);
console.log('See with sound 2: ready. Hands: ' + S.hands + ', room: ' + S.room);
