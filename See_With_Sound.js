// SEE WITH SOUND, version 4. One white ball of sound in a black room. Push it at a wall and it keeps calling from there.
//
//   PUSH ONE HAND OUT = hand up in front of you, arm bent, then push away from you. The ball flies out of your palm, and you hear it go
//   IT HITS          = a thump with a glassy ring. It stays there, also when you pull back or walk away, and calls in beats like an Australian crossing signal
//   WALK TO IT       = the beats come faster, warmer and softer
//   PITCH            = what it hit. Floor low, wall middle, furniture higher, door and window highest. Corner or edge = a second, softer note
//   PUSH AGAIN       = it flies back to your hand. Pull the arm back first
//   PINCH            = the same without pushing, with that hand held up in front of you
//   IPHONE           = point the phone and tap anywhere to throw, tap again to call it back
//   ONE HAND         = the hand that pushes first is the one that throws. The other one then does nothing
//   Putting a hand down, letting it hang or lifting it never fires
// The sound is drawn too: thin white rings run from the ball over the real, scanned room. One line of text at the start tells you what to do, and is gone after the first throw.
//
// SAFETY: with BLACK on you can't see real furniture, people or stairs. Clear the room first. It is an art prototype, NOT a mobility aid.
// Start it on Experience Start, in an immersive scene, after the action Set Surroundings Effect (a very dark tint, it makes your arms a silhouette). It asks for hand tracking and for scanning the room.
// Without hands (Mac preview) an invisible hand plays a demo. The push and the aim come from digital4ddict/kamehameha-vision-pro (MIT).

// ---------- SETTINGS ----------
const HAND = 'first';                  // the one hand that throws. 'first' = the hand that pushes first keeps it, or 'right' or 'left'
const HAND_AGAIN = 60;                // seconds without a ball or a throw before the other hand may take over, for the next person
const PROMPT = 'to see, stick your hand out', PROMPT_PHONE = 'to see, tap the screen';   // the only text
const BLACK = true;                   // true = everything black. false = you see your real room again
const COLOUR = '#FFFFFF';             // the bright parts: rings, net, ball and guide
const TINT = '#5AA9FF', TINT_AMOUNT = 0.85;    // the blue in the soft glow, trails and the ball. 0 = only white
const GRID = 0.3;                     // metres between the lines of the net
const GUIDE = true;                   // the text at the start. false = no text at all
const GLOW = 0.45;                    // Bloom, 0 = off
const NEAR_LINES = 0.9;               // metres. Things this close to you always show faint lines, so you don't walk into them. 0 = off
const VOLUME = 1.5;                   // 0 to 4
const SLOW = 0.52, FAST = 2.5;        // beats per second at FAR and at NEAR. 0.52 is the waiting rhythm of the real Australian button
const FAR = 6, NEAR = 0.5;            // metres from you to the ball: slowest beats here and beyond, fastest here and closer
const SETTLE = 6, SETTLED = 0.5;      // stand still next to the ball for this many seconds and the beat goes down to this loudness. It comes back when you move
const PUSH = 0.77, PUSH_BY = 0.13, PUSH_SPEED = 0.5;   // a push: the arm is at least this straight (1 = fully), got this many metres longer, at this many metres per second. Lower = easier
const BENT = 0.78;                    // the arm must first be more bent than this, and still for a moment, before a push counts
const LOWEST = -0.55, HIGHEST = 0.35;  // metres from your eyes: the hand must be between these. About your waist to a bit above your head
const DOWN = 35, UP = 55;             // degrees: how steeply down and up a push may point
const REST = 0.8;                     // seconds after a throw or a call back in which nothing can fire
const BALL_SPEED = 3.5, BALL_SIZE = 0.05;    // metres per second, metres
const REACH = 9;                      // metres. A ball that hits nothing within this distance fades out with a low note
const PULSE_GAP = 0.38;               // seconds between two rings of light at least. Keep above 0.35: fast flashing can trigger seizures
const PULSE_SPEED = 2.5, PULSE_LIFE = 2.25;  // metres per second, seconds. Life may be at most 6 times the gap
const OUTLINE = 1, AFTERGLOW = 0.16;  // how bright the edges of the room are, and how much of the net stays round the ball
const SKIRTING = 0.1, SKIRTING_LEVEL = 0.5;   // the glowing strip where walls meet the floor: height in metres (0 = off), and how bright it is when it's quiet
const DIP = 0.6, DIP_TIME = 0.55;      // the net dims this much just behind a ring, and is back after this many seconds. DIP 0 = off
const PINCH_TOO = true;               // a pinch also throws, for people who can't or don't want to push
const PITCH = { floor: 329.6, ceiling: 440, wall: 587.3, other: 784, table: 880, seat: 880, bed: 880, cabinet: 880, stairs: 1046.5, door: 1318.5, window: 1318.5 };   // all from one scale (A minor pentatonic)
const SHADER_ROOM = 'D4B34BDD-25E8-462E-A6D1-26EAA10C533F', SHADER_BALL = '0AB4E2D9-50B1-4BF9-B020-68B7FA25EB8E', SHADER_GLOW = '62D93027-F567-435B-9095-8BE59619A4E0', SHADER_HEART = '82515234-ABF9-42BF-9D1E-4616C2261FF4';   // Library > Shaders: See With Sound Room 4, Ball 3, Glow 2, Heart 4

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (dt, t) => 1 - Math.exp(-dt / t);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const arr = v => [v.x, v.y, v.z], vec = a => new Vector3(a[0], a[1], a[2]), AWAY = [0, -500, 0];

// ---------- THE SOUND ----------
const RECIPE = {
  name: 'See With Sound', volume: 1,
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
const S = globalThis.seeWithSound = { version: 4, throws: 0, hits: 0, returns: 0, misses: 0, ticks: 0, pulses: 0, ball: null, step: 'start', ready: false, hand: HAND === 'first' ? null : HAND, guide: '', hands: 'waiting', room: 'waiting', phone: false, haptics: false, demo: true, error: null, force: null };
const hand = name => ({ name, seen: false, lost: 9, p: null, elbow: null, fore: 0.34, out: 0, ext: 0, dir: null, past: [], calm: 0, cock: null, fired: 9, hadElbow: false, noElbow: 0, sure: 0 });
const HANDS = [hand('left'), hand('right')], rings = [0, 1, 2, 3, 4, 5].map(() => ({ p: AWAY, born: -99 }));
const B = { state: 'none', p: null, dir: null, hit: null, by: null, flown: 0, start: 1, last: -99, landed: 0, fade: 0, reveal: 0, away: null, loud: 1, still: 0, spot: null, splash: null };
let now = 0, lastPulse = -99, lastGo = -99, ring = 0, everSeen = false, ringsOn = false, armed = true, heart = null, core = null, halo = null, trail = null, dome = null, sound = null, shaded = false;

// ---------- THE HANDS ----------
const eye = { p: [0, 1.5, 0], f: [0, 0, -1], up: 0, body: [0, 0, -1] };
const shoulder = name => { const b = eye.body, right = [-b[2], 0, b[0]]; return add(add(add(eye.p, [0, -0.21, 0]), b, -0.07), right, name === 'left' ? -0.18 : 0.18); };   // a first guess from your head. The elbow corrects it below
const at = j => { const p = j && j.worldTransform && j.worldTransform.position; return p ? arr(p) : null; };
function readHead() { const c = scene.cameraTransform, p = arr(c.position), f = arr(c.transformVector(new Vector3(0, 0, -1))), l = Math.hypot(f[0], f[2]); eye.p = S.demo && p[1] < 0.8 ? [p[0], 1.55, p[2]] : p; eye.up = Math.asin(clamp(f[1], -1, 1)); if (l > 0.3) eye.f = [f[0] / l, 0, f[2] / l]; }   // looking straight up or down has no direction, so the last one stays
// A push is read from the arm itself, so it works the same for tall and short people, standing or sitting:
// first the arm is bent and still for a moment, then the hand moves away fast, in the direction the lower arm points.
function readHand(h, data, dt) {
  const j = data && data.joints, w = j && at(j.wrist), k = j && at(j.middleFingerKnuckle); if (!w || !k) { h.seen = false; h.lost += dt; h.past = []; h.calm = h.sure = 0; h.cock = null; return; }
  const i = at(j.indexFingerKnuckle), l = at(j.littleFingerKnuckle), p = i && l ? [0, 1, 2].map(n => (w[n] + i[n] + k[n] + l[n]) / 4) : [0, 1, 2].map(n => (w[n] + k[n]) / 2);
  h.p = h.seen ? add(h.p, sub(p, h.p), ease(dt, 0.03)) : p; let e = at(j.forearmArm); if (e) { const d = len(sub(p, e)); if (d < 0.18 || d > 0.55) e = null; }
  if (e) { h.hadElbow = true; h.noElbow = 0; } else if (h.hadElbow && (h.noElbow += dt) > 1.5) { h.hadElbow = false; h.cock = null; h.past = []; }
  h.elbow = e && (h.seen && h.elbow ? add(h.elbow, sub(e, h.elbow), ease(dt, 0.03)) : e); h.seen = true; h.lost = 0;
  let s = shoulder(h.name), full = 0.64; if (h.elbow) { h.fore += (len(sub(h.p, h.elbow)) - h.fore) * ease(dt, 0.5); const upper = 0.95 * h.fore; s = add(h.elbow, unit(sub(s, h.elbow)), upper); full = upper + h.fore; h.sh = sub(s, eye.p); }
  else if (h.hadElbow) { s = add(eye.p, h.sh); full = 1.95 * h.fore; }   // the upper arm is about as long as the lower one
  const o = sub(h.p, s), rel = sub(h.p, eye.p); h.out = len(o); h.ext = h.out / full; h.full = full; h.dir = unit(o); h.rel = rel;
  h.past.push([now, h.out, rel]); while (h.past.length > 2 && now - h.past[1][0] > 0.06) h.past.shift();
  const q = h.past[0], t = now - q[0]; if (t < 0.03) return; const v = sub(rel, q[2]), speed = len(v) / t; if (speed > 7) { h.past = [[now, h.out, rel]]; h.cock = null; h.sure = h.calm = 0; return; }   // no arm is that fast: the tracking jumped
  h.away = (h.out - q[1]) / t; h.along = dot(v, h.elbow ? unit(sub(h.p, h.elbow)) : h.dir) / (len(v) || 1);
  if (h.fired < 9) h.fired = Math.min(1, Math.max(h.fired, h.ext)); h.calm = speed < 0.4 ? h.calm + dt : 0; if (h.ext < Math.min(BENT, h.fired - 0.12) && h.calm > 0.04 && h.rel[1] > LOWEST - 0.1 && h.rel[1] < HIGHEST + 0.1 && (len(h.rel) > 0.32 || h.rel[1] < -0.08)) { h.cock = { t: now, out: h.out, rel }; h.fired = 9; } else if (h.cock && now - h.cock.t > 0.9) h.cock = null;
}
const ahead = v => dot(v, eye.body), sine = d => Math.sin(d * Math.PI / 180);
const inZone = h => h.seen && h.rel && h.rel[1] > LOWEST && h.rel[1] < HIGHEST && ahead(h.rel) > 0.12;   // up in front of you, not at your side or on your head
function isPush(h) {
  if (!h.cock || !inZone(h) || h.ext < PUSH || h.away < PUSH_SPEED || h.along < 0.5 || h.out - h.cock.out < PUSH_BY * h.full / 0.64) return false;
  const way = unit(sub(h.rel, h.cock.rel)), d = h.dir; if (d[1] < -sine(DOWN) || d[1] > sine(UP) || ahead(d) < 0.3) return false;   // where the arm points: mainly forward
  return dot(way, d) > 0.5 && way[1] > -0.6 && way[1] < 0.93 && ahead(way) > 0.3;                                               // and where the hand went: away from you, not down and not just up
}
const pushed = h => { h.sure = isPush(h) ? h.sure + 1 : 0; return h.sure > 2; };   // three pictures in a row, so one bad reading never fires
const spend = h => { h.fired = h.seen ? Math.max(PUSH, h.ext) : 9; h.cock = null; };   // the arm has to come back a good bit before it counts again
const rested = h => h.seen ? h.ext < BENT || h.calm > 1.5 : h.lost > 0.3;
const aim = h => { const a = h.cock ? sub(h.rel, h.cock.rel) : null; return a && len(a) > 0.08 ? unit(add(h.dir, unit(a), 0.6)) : h.dir; };   // where the arm points, and where the push went
let demoT = 0;
function demoHands(dt) {   // the invisible hand throws, then calls back, each time in another direction. It waits until the room is known
  if (S.ready) demoT += dt; const step = Math.floor(demoT / 7), t = demoT % 7, n = Math.floor(step / 2) % 3, k = clamp((t - 0.8) / 0.25) * (1 - clamp((t - 1.8) / 0.5)), out = 0.22 + 0.36 * k;
  const turn = [0.15, -0.6, 0.3][n], y = [0.1, 0.25, -0.4][n], c = Math.cos(turn), s = Math.sin(turn), r = [-eye.f[2], 0, eye.f[0]];
  const who = HAND === 'left' ? 'left' : 'right', p = add(shoulder(who), unit([eye.f[0] * c + r[0] * s, y, eye.f[2] * c + r[2] * s]), out), j = q => ({ worldTransform: { position: { x: q[0], y: q[1], z: q[2] } } });
  return { [who]: demoT < 2 ? null : { joints: { wrist: j(add(p, [0, -0.05, 0])), middleFingerKnuckle: j(add(p, [0, 0.05, 0])) } } };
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
const OFF = 0.09;   // metres between the surface and the middle of the ball, so a bumpy scan never swallows it
const say = (name, values) => { if (sound) sound.trigger(name, values); }, hush = () => { if (sound) sound.release('fly'); }, travel = v => { if (sound) sound.setParameter('flight', clamp(v)); };
const tone = () => PITCH[B.hit && B.hit.kind] || PITCH.other;
const touch = kind => { if (S.haptics) try { scene.emitHaptic(kind); } catch (err) {} };   // iPhone only
function pulse(p) { const wait = now - lastPulse; if (wait < PULSE_GAP) return; if (lastPulse > 0) S.minGap = Math.min(S.minGap || 9, wait); lastPulse = now; rings[ring] = { p: p.slice(), born: now }; ring = (ring + 1) % rings.length; S.pulses++; }
function launch(from, dir) {
  B.dir = dir; B.p = add(from, dir, 0.1); B.hit = target(from, dir); if (B.hit) B.hit.d = Math.max(0, B.hit.d - 0.1); B.flown = B.reveal = 0; B.fade = 1; B.state = 'fly'; S.throws++; if (B.hit) S.step = 'free'; place(); travel(0); say('throw'); say('fly'); pulse(B.p); touch('impactSoft');
}
function fly(dt) {
  const end = B.hit ? B.hit.d : REACH, step = Math.min(BALL_SPEED * dt, end - B.flown); B.flown += step; B.p = add(B.p, B.dir, step); travel(B.flown / 4); if (B.flown < end - 1e-6) { pulse(B.p); return; }
  hush(); if (!B.hit) { B.state = 'fade'; S.misses++; say('gone'); return; }
  B.p = add(B.hit.p, B.hit.n, OFF); B.splash = { p: B.hit.p, born: now }; B.state = 'stuck'; S.hits++; B.last = B.landed = now; B.away = len(sub(B.p, eye.p)); B.loud = 1; B.still = 0; B.spot = eye.p; place(); say('hit', { pitch: tone() }); pulse(B.p); touch('impactHeavy');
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
  armed = false; if (h) spend(h); if (B.state === 'none') launch(from, dir); else if (B.state === 'stuck') { B.state = 'back'; B.start = Math.max(0.5, len(sub(B.p, eye.p))); travel(B.start / 4); say('recall'); say('fly'); pulse(B.p); } else return; B.by = h; lastGo = now;
}
function press(e) {   // pinch on Vision Pro, tap on iPhone, click on the Mac
  if (e.phase !== 'ended' || e.cancelled || !core || !S.ready || now - lastGo < REST) return; const ray = e.ray;
  if (S.phone || !ray) { const c = scene.cameraTransform; go(null, arr(c.position), unit(arr(c.transformVector(new Vector3(0, 0, -1))))); return; }   // the phone itself is the pointer, so nobody has to find a spot on the screen
  everSeen = everSeen || !!e.hand; const h = e.hand ? HANDS[e.hand === 'left' ? 0 : 1] : null; if (h && S.hand && h.name !== S.hand) return;
  if (h && (S.hands === 'on' || S.force) && (!inZone(h) || !armed)) return;   // fingers that close on the way down are not a pinch
  if (h) S.hand = h.name; go(h, h && h.seen ? h.p : arr(ray.origin), unit(arr(ray.direction)));
}
function allowed() {   // once a hand has thrown, only that one counts, also when it is out of sight for a while
  if (HAND === 'first' && S.hand && B.state === 'none' && now - lastGo > HAND_AGAIN) S.hand = null; return S.hand ? HANDS.filter(h => h.name === S.hand) : HANDS;
}
function act(dt) {
  const mine = allowed(); if (!armed && mine.every(rested)) armed = true;
  const h = mine.filter(pushed).sort((a, b) => b.ext - a.ext)[0]; if (h) { if (armed && S.ready && now - lastGo > REST) { S.hand = h.name; go(h, h.p, aim(h)); return; } spend(h); }   // the first real push decides which hand it is
  if (B.state === 'fly') fly(dt); else if (B.state === 'stuck') call(dt); else if (B.state === 'back') comeBack(dt);
}

// ---------- THE ROOM ----------
let measured = -9; const room = { known: false, mid: [0, 0, 0], h: 0, yaw: 0, x: 0, z: 0, want: null }, net = { p: [0, 0, 0], yaw: 0, fixed: false };
function measure() {   // the size and direction of the room, from Scenery's own scan. The shader draws the edges with it
  const R = scene.tracking.room, t = R.worldTransform, b = R.boundingBox; if (!t || !b || !b.extents) return; const x = arr(t.transformVector(new Vector3(1, 0, 0)));
  let yaw = Math.atan2(x[2], x[0]), w = b.extents.x / 2, d = b.extents.z / 2, turn = yaw - room.yaw, k = Math.round(turn / (Math.PI / 2)); if (k % 2) [w, d] = [d, w]; yaw -= k * Math.PI / 2;   // the scan sometimes swaps the two sides. The net must not jump then
  room.want = { mid: arr(t.position), h: b.extents.y, yaw, x: w, z: d }; if (!room.known) { Object.assign(room, room.want); room.known = true; }
}
const floor = { y: 0, known: false, tries: [], next: 0, level: 0 };
function findFloor(dt) {   // looks down all around you and takes the middle of what it finds, so one bump in the scan doesn't move the band
  if ((floor.next -= dt) <= 0) { floor.next = 0.25; const a = Math.random() * 6.283, hit = cast(eye.p, unit([Math.cos(a), -0.9 - Math.random(), Math.sin(a)]));
    if (hit && hit.n[1] > 0.8 && eye.p[1] - hit.p[1] > 0.6 && (hit.kind === 'floor' || hit.kind === 'other' && (!floor.known || hit.p[1] < floor.y + 0.06))) { floor.tries.push(hit.p[1]); if (floor.tries.length > 25) floor.tries.shift(); }
    if (floor.tries.length > 3) { const y = floor.tries.slice().sort((a, b) => a - b)[floor.tries.length >> 1]; if (!floor.known) { floor.known = true; floor.y = y; } floor.want = y; } }
  if (floor.known) floor.y += (floor.want - floor.y) * ease(dt, 1); floor.level += ((floor.known ? 1 : 0) - floor.level) * ease(dt, 0.7);
}
const axisX = a => [Math.cos(a), 0, Math.sin(a)], axisZ = a => [-Math.sin(a), 0, Math.cos(a)];
function drawRoom(dt) {
  const R = scene.tracking.room, put = (n, v) => R.setMaterialParameter(n, v, { type: 'vector4' });
  if (now - measured > 1) { measured = now; try { measure(); } catch (err) {} }
  if (room.want) { const k = ease(dt, 0.8), w = room.want; room.mid = add(room.mid, sub(w.mid, room.mid), k); for (const n of ['h', 'yaw', 'x', 'z']) room[n] += (w[n] - room[n]) * k; }
  if (!net.fixed && room.known) { net.yaw = room.yaw; net.p = add(add(room.mid, axisX(room.yaw), -room.x), axisZ(room.yaw), -room.z); if (S.step !== 'start') net.fixed = true; }   // the net starts in a corner and stays put after the first throw
  findFloor(dt); put('skirt', [floor.y, SKIRTING, SKIRTING_LEVEL * floor.level, floor.known ? 1 : 0]);
  rings.forEach((r, i) => { const age = now - r.born; put('ring' + i, [...r.p, age < PULSE_LIFE ? age : -1]); });
  const s = B.splash && now - B.splash.born < 1.4 ? B.splash : null; put('hitAt', s ? [...s.p, now - s.born] : [...AWAY, -1]); put('ball', [...(B.p || AWAY), B.fade * 0.85]); put('me', [...eye.p, NEAR_LINES]); put('gridAt', [...net.p, net.yaw]);
  put('roomMiddle', [...room.mid, OUTLINE && room.known ? room.h : 0]); put('roomX', [...axisX(room.yaw), room.x]); put('roomZ', [...axisZ(room.yaw), room.z]); R.setMaterialParameter('reveal', B.reveal);
}

// ---------- DRAWING THE BALL ----------
let rush = 0, tail = 0;
const place = () => { const p = vec(B.p || AWAY); heart.worldPosition = p; core.worldPosition = p; halo.worldPosition = p; };
const set = (e, n, v) => { if (shaded) e.representation.setMaterialParameter(n, v, { type: 'float' }); };
const turnTo = d => { const q = [-d[1], d[0], 0, 1 + d[2]], l = Math.hypot(...q); return l < 1e-4 ? Rotation.quaternion(0, 1, 0, 0) : Rotation.quaternion(q[0] / l, q[1] / l, 0, q[3] / l); };   // turns the z axis into direction d
function drawBall(dt) {
  if (B.state === 'fade') { B.fade = Math.max(0, B.fade - dt * 2); if (!B.fade) { B.state = 'none'; B.hit = null; } }
  if (B.state === 'none') {   // a small ball grows in the palm of the hand that comes up
    const h = allowed().slice().sort((a, b) => (inZone(b) ? b.ext : -1) - (inZone(a) ? a.ext : -1))[0], show = S.ready && inZone(h) && h.dir[1] > -0.75 && now - lastGo > 0.5; if (show) { B.hold = now; B.p = add(h.p, h.dir, 0.12); } else if (h.seen && now - (B.hold || -9) < 0.6) B.p = add(h.p, h.dir, 0.12);   // it is there as long as your hand is up, also with the arm stretched out
    const want = show ? 0.6 + 0.2 * clamp((h.ext - 0.4) / (PUSH - 0.4)) : 0;
    B.fade += (want - B.fade) * ease(dt, 0.12);
  }
  B.reveal = B.state === 'stuck' ? Math.min(6, (now - B.landed) * PULSE_SPEED) : Math.max(0, B.reveal - dt * 6);
  const moving = B.state === 'fly' || B.state === 'back', since = B.state === 'stuck' ? now - B.last : 9, swell = since < 0.4 ? Math.sin(Math.PI * since / 0.4) : 0, s = Math.max(0.0001, BALL_SIZE / 0.05 * B.fade * (1 + 0.08 * swell));
  rush += ((moving ? 1 : 0) - rush) * ease(dt, 0.12); tail += ((moving ? 1 : 0) - tail) * ease(dt, moving ? 0.15 : 0.1);
  place(); core.scale = vec([s, s, s]); heart.scale = vec([s, s, s]); set(heart, 'light', 1 + 0.25 * swell); halo.scale = vec([s, s, s]); set(core, 'light', clamp(B.fade * 1.3)); set(core, 'beat', since); set(core, 'rush', rush); set(halo, 'light', B.fade * (0.85 + 0.15 * swell + 0.35 * rush));
  const long = tail > 0.02 && B.dir && B.p ? Math.max(0.02, tail * (B.state === 'fly' ? Math.min(0.8, B.flown + 0.05) : 0.8)) : 0;
  if (long) { const back = [-B.dir[0], -B.dir[1], -B.dir[2]]; trail.worldPosition = vec(add(B.p, back, long / 2)); trail.worldRotation = turnTo(back); trail.scale = vec([BALL_SIZE / 0.05, BALL_SIZE / 0.05, long / 0.08]); } else trail.worldPosition = vec(AWAY);
  set(trail, 'light', tail * B.fade);
  S.ball = B.state === 'none' ? null : { state: B.state, at: B.p, kind: B.hit && B.hit.kind, edge: !!(B.hit && B.hit.edge), away: B.away };
}

// ---------- THE TEXT AT THE START: one line, until the first throw that hits something ----------
const G = { panel: null, open: 0, alpha: 0, probe: 0, seen: new Set(), eye: null, yaw: 0, tilt: 0, reach: 1.25, room: 1.25, turning: false, checked: -9 };
let quiet = 0;
function look(dt) {   // waits until the scan knows some of the room. Quiet rings show the room until you throw
  if (S.step !== 'start' || (G.probe -= dt) > 0) return; G.probe = 0.35; if (now - quiet > 2.2 && B.state === 'none') { quiet = now; pulse(add(eye.p, [0, -1, 0])); }
  if (!S.ready) { for (let i = 0; i < 9; i++) { const a = i * Math.PI / 4; if (cast(eye.p, i < 8 ? unit([Math.cos(a), -0.12, Math.sin(a)]) : [0, -1, 0])) G.seen.add(i); } S.ready = G.seen.size > 2 || now > 12; }
}
function drawGuide(dt) {
  if (!G.panel) return; const fresh = !G.open, on = S.step === 'start'; G.open += dt; S.guide = on ? G.text : '';
  G.alpha = clamp(G.alpha + (on ? dt / 0.8 : -dt / 1.4)); G.panel.representation.opacity = G.alpha * G.alpha * (3 - 2 * G.alpha); if (!S.phone) hold(G.panel, dt, fresh, 0.42, 0.08, 1.65);
  if (!on && !G.alpha) { G.panel.isEnabled = false; if (!S.phone) G.panel.worldPosition = vec(AWAY); G.panel = null; }
}
const swing = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// Where a panel stands: it starts right in front of you, stays put, and glides after you when you turn or walk away
function hold(panel, dt, fresh, wide, high, size) {
  const yaw = Math.atan2(eye.f[0], -eye.f[2]), tilt = clamp(eye.up, -0.45, 0.4) * 0.7 - 0.17;
  if (fresh || !G.eye) { G.eye = eye.p; G.yaw = yaw; G.tilt = tilt; G.reach = G.room = 1.25; G.checked = -9; }
  const off = Math.max(Math.abs(swing(G.yaw, yaw)), Math.abs(tilt - G.tilt) * 1.3); if (off > 0.38) G.turning = true; else if (off < 0.04) G.turning = false;
  if (G.turning) { const k = ease(dt, 0.45); G.yaw += swing(G.yaw, yaw) * k; G.tilt += (tilt - G.tilt) * k; } G.eye = add(G.eye, sub(eye.p, G.eye), ease(dt, 0.3));
  const cy = Math.cos(G.yaw), sy = Math.sin(G.yaw), ct = Math.cos(G.tilt), st = Math.sin(G.tilt), f = [sy * ct, st, -cy * ct], r = [cy, 0, sy], u = [-sy * st, ct, cy * st];
  if (now - G.checked > 0.08) { G.checked = now; let d = 9; for (const [x, y] of [[0, 0], [-1, 1], [1, 1], [-1, -1], [1, -1]]) { const hit = cast(G.eye, unit(add(add(f, r, x * wide), u, y * high))); if (hit) d = Math.min(d, hit.d); } G.room = clamp(d - 0.15, 0.35, 1.25); }   // five looks: middle and corners. A wall, a table or a chair in the way pulls it closer, so nothing ever hides it
  G.reach += (G.room - G.reach) * ease(dt, G.room < G.reach ? 0.06 : 0.6); if (fresh) G.reach = G.room;
  const p = add(G.eye, f, G.reach), k = size * G.reach / 1.25; G.at3 = f; panel.worldPosition = vec(p); panel.scale = vec([k, k, k]);
  const a = -G.yaw / 2, b = G.tilt / 2; panel.worldRotation = Rotation.quaternion(Math.cos(a) * Math.sin(b), Math.sin(a) * Math.cos(b), -Math.sin(a) * Math.sin(b), Math.cos(a) * Math.cos(b));
}

async function buildGuide() {
  const f = S.phone ? 0.42 : 1; G.text = S.phone ? PROMPT_PHONE : PROMPT;
  const tree = UI.vStack({ alignment: 'center', sizing: 'fill', padding: 10 * f, children: [UI.label({ name: 'prompt', text: G.text, lineLimit: 1, style: { font: { size: 62 * f, weight: 'semibold' }, foregroundColor: COLOUR } })] });
  const e = await scene.createEntity(createPanel(tree, { panelSize: [860 * f, 130 * f], material: 'transparent', cornerRadius: 0 }).name('See With Sound Prompt').anchor(S.phone ? Anchor.screenSpace({ alignment: 'bottom', insets: 60 }) : Anchor.position(0, 1, -1.3)));
  e.representation.opacity = 0; G.panel = e;
}

function frame(e) {
  const dt = clamp(e && e.deltaTime || 1 / 60, 0.001, 0.1); now += dt; readHead(); { const b = add(eye.body, sub(eye.f, eye.body), ease(dt, 0.5)), l = Math.hypot(b[0], b[2]); eye.body = l > 0.1 ? [b[0] / l, 0, b[2] / l] : eye.f; } let T = null; try { T = scene.tracking.hands; } catch (err) {}
  let data = S.force || { left: T && T.left, right: T && T.right }; if (data.left || data.right) everSeen = true; S.demo = !everSeen && !S.phone && !S.force && S.hands !== 'asking' && S.hands !== 'on'; if (S.demo) data = demoHands(dt);
  for (const h of HANDS) readHand(h, data[h.name], dt); look(dt); act(dt); drawBall(dt); if (ringsOn) drawRoom(dt); if (dome) dome.worldPosition = vec(eye.p); drawGuide(dt);
}

// ---------- START ----------
const has = f => environment.features.has(f), oops = (what, err) => { S.error = what + ' ' + String(err && err.message || err); console.error('See with sound: ' + S.error); };
const make = async (shape, name, mat) => { const e = await scene.createEntity(shape.name('See With Sound ' + name).revealAnimation(false).anchor(Anchor.position(0, -500, 0))); await e.setMaterial(mat); return e; };
S.phone = environment.deviceCategory === 'handheld'; S.haptics = has('haptics');
if (BLACK) try { dome = await make(createSphere(30, 32), 'Black', Material.unlit({ color: '#000000', disableToneMapping: true, faceCulling: 'none' })); } catch (err) { oops('The black room did not load.', err); }
if (GLOW && has('bloom')) try { scene.setBloom({ strength: GLOW, threshold: 1, blurRadius: 14, scope: 'wholeScene' }); } catch (err) { console.warn('See with sound: no Bloom here. ' + (err && err.message)); }
if (GUIDE) try { await buildGuide(); } catch (err) { oops('The text did not load.', err); }
if (S.phone) S.hands = 'phone'; else if (has('handTracking')) { S.hands = 'asking'; try { await scene.tracking.hands.enable(); S.hands = 'on'; } catch (err) { S.hands = 'off'; console.warn('See with sound: no hands, pinch still works. ' + (err && err.message)); } } else S.hands = 'not on this device';
const mesh = has('sceneReconstruction'); planes = !mesh && S.phone && has('planeDetection');
if (!mesh && !planes) { S.room = 'not on this device'; S.error = 'This device or Scenery version cannot scan the room'; console.error('See with sound: ' + S.error); return; }
try { await scene.tracking.room.enable(); S.room = planes ? 'flat surfaces only' : 'on'; } catch (err) { S.room = 'off'; oops('No room scan.', err); return; }
const shader = (id, blend) => Material.customShader(Object.assign({ shaderLibrary: id, writesDepth: !blend }, blend ? { blendMode: blend } : {})).setParameter('colour', COLOUR, { type: 'color' }).setParameter('tint', TINT, { type: 'color' }).setParameter('tintAmount', TINT_AMOUNT);
const ballShapes = async mats => { heart = await make(createSphere(0.02, 32), 'Heart', mats[3]); core = await make(createSphere(0.05, 48), 'Ball', mats[0]); halo = await make(createSphere(0.17, 48), 'Glow', mats[1]); trail = await make(createSphere(0.04, 32), 'Trail', mats[2]); };
try { await ballShapes([shader(SHADER_BALL, 'additive'), shader(SHADER_GLOW, 'additive').setParameter('part', 0).setParameter('inner', 0.02), shader(SHADER_GLOW, 'additive').setParameter('part', 1), shader(SHADER_HEART)]); shaded = true; }
catch (err) { oops('The ball shaders did not load, a plain white ball is used.', err); const soft = o => Material.unlit({ color: COLOUR, disableToneMapping: true, writesDepth: false }).opacity(o).blendMode('additive'); await ballShapes([Material.unlit({ color: COLOUR, disableToneMapping: true }), soft(0.12), soft(0.2), Material.unlit({ color: COLOUR, disableToneMapping: true })]); }
try { sound = await core.playSound(RECIPE, {}, { gain: VOLUME }); } catch (err) { oops('The sound did not start.', err); }
if (mesh) try {
  const m = shader(SHADER_ROOM, BLACK ? null : 'transparent').blendMode(BLACK ? 'opaque' : 'transparent').setParameter('dark', BLACK ? 1 : 0).setParameter('speed', PULSE_SPEED).setParameter('life', PULSE_LIFE).setParameter('afterglow', AFTERGLOW).setParameter('outline', OUTLINE).setParameter('grid', GRID).setParameter('dip', DIP).setParameter('dipTime', DIP_TIME); await scene.tracking.room.setMaterial(m); ringsOn = true;
} catch (err) { oops('The room shader did not load, sound still works.', err); }
if (PINCH_TOO || S.phone) scene.on('press', press);
scene.on('render', frame);
console.log('See with sound 4: ready. Hands: ' + S.hands + ', room: ' + S.room);
