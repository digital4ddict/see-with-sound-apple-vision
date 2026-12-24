// SEE WITH SOUND, version 4. Push a ball of sound at the room. It sticks where it lands and keeps calling from there.
//
//   PUSH A HAND OUT  = a ball flies out of your palm, like a one-handed Kamehameha, and you hear it go
//   IT HITS          = a knock, and it stays there, also when you pull back or walk away. From there it buzzes in beats, like an Australian crossing signal
//   WALK TO IT       = the buzzes come faster the closer you are
//   PITCH            = what it hit. Floor low, wall middle, furniture higher, door and window highest. Corner or edge = double buzz
//   SAME HAND AGAIN  = push it out once more and its ball flies back to you, with its sound
//   PINCH, OR IPHONE  = the same without pushing. Pinch with a hand to throw or call back. On iPhone point the phone and tap: left half of the screen = left ball, right half = right ball
//   TWO HANDS        = two balls. The left one sounds a little lower, so you can tell them apart
// All of it is drawn too: the flight, the knock and the buzzing send sonar rings over the real, scanned room and outline it, so people watching a video see what you hear.
//
// Start it on Experience Start, in an immersive scene. It asks for hand tracking and for scanning the room.
// It is an art and research prototype, NOT a mobility aid. Glass, mirrors, thin things and moving people are often missing from a room scan.
// Without hands (Mac preview) an invisible hand throws balls as a demo.
// The push and the aim come from digital4ddict/kamehameha-vision-pro (MIT).

// ---------- SETTINGS ----------
const SHADER = '2A6A4CE2-F120-4A90-BF73-A7B1CA73C17A';                    // id of the shader "See With Sound Pulse" in the library
const VOLUME = 1.5;                   // 0 to 4
const PUSH = 0.46, PUSH_BY = 0.13;    // metres: the hand is this far from your shoulder, and got this much further away in the last half second
const REST = 0.36;                    // the hand must come back to here before it can throw again
const LEFT_TONE = 0.75;                // pitch of the left ball next to the right one
const BALL_SPEED = 3.5, BALL_SIZE = 0.05;    // metres per second, metres
const REACH = 9;                      // metres. A ball that hits nothing within this distance fades out with a low note
const FAR = 6, NEAR = 0.5;            // metres from you to the ball: slowest buzzes here and beyond, fastest here and closer
const SLOW = 0.52, FAST = 8.3;        // beats per second at FAR and at NEAR. These are the two rhythms of the real Australian button: wait and walk
const LOCATE = 1;                     // slower than this many beats a second = the soft 1000 Hz locating chirp, faster = the 50 Hz walk pulse
const PULSE_GAP = 0.5;                // seconds between two pulses of light at least. Keep above 0.34: fast flashing can trigger seizures
const PULSE_SPEED = 2.5, PULSE_LIFE = 3;     // metres per second, seconds. Life may be at most 6 times the gap
const OUTLINE = 1;                    // how bright the edges of the room are, where walls, floor and ceiling meet. 0 = off
const AFTERGLOW = 0.09;               // how much of the net stays visible where a pulse has been. 0 = nothing
const PINCH_TOO = true;               // a pinch or a tap also throws, for people who can't or don't want to push
const DARK = 0;                       // 0 = you see your real room. Up to 1 = room blacked out, only sound and pulses. Only use that seated
const COLOUR = '#FFD400';             // the yellow of tactile paving
const PITCH = { floor: 330, ceiling: 440, wall: 620, table: 880, seat: 880, bed: 880, cabinet: 880, stairs: 1100, door: 1320, window: 1320, other: 740 };

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const arr = v => [v.x, v.y, v.z], vec = a => new Vector3(a[0], a[1], a[2]), AWAY = [0, -500, 0];

// ---------- THE SOUND ----------
const RECIPE = {
  name: 'See With Sound', volume: 1,
  parameters: [{ name: 'pitch', default: 620, range: [100, 6000], unit: 'Hz' }],
  voices: [
    // WALK: the real button plays a 50 Hz pulse, 8.3 times a second. The knock on top tells what it hit
    { id: 'buzz', trigger: 'tick', plays: 'onTrigger', source: { oscillator: { shape: 'saw', frequency: 50 } },
      blocks: [{ envelope: { attack: 0.002, decay: 0.08, sustain: 0, release: 0.01 } }, { filter: { type: 'lowPass', cutoff: 4000, resonance: 0.71 } }, { gain: { value: 0.55 } }] },
    { id: 'body', trigger: 'tick', plays: 'onTrigger', source: { impulse: {} },
      blocks: [{ resonator: { pitch: { parameter: 'pitch' }, modes: [{ ratio: 1, decay: 0.05, gain: 0.35 }, { ratio: 2.76, decay: 0.03, gain: 0.2 }] } }] },
    // WAIT: the locating chirp, about 1000 Hz, every 1.9 seconds
    { id: 'locate', trigger: 'locate', plays: 'onTrigger', source: { oscillator: { shape: 'triangle', frequency: { parameter: 'pitch' } } },
      blocks: [{ envelope: { attack: 0.002, decay: 0.09, sustain: 0, release: 0.02 } }, { gain: { value: 0.4 } }] },
    // CHANGE: the 'piew' that starts at 2000 Hz and falls to 500 Hz. Here it is the ball leaving your hand
    { id: 'piew', trigger: 'throw', plays: 'onTrigger', modulators: [{ id: 'fall', envelope: { attack: 0.001, decay: 0.35, sustain: 0, release: 0.05 } }], source: { oscillator: { shape: 'triangle', frequency: { value: 500, modulate: { by: 'fall', octaves: 2 } } } },
      blocks: [{ envelope: { attack: 0.002, decay: 0.4, sustain: 0, release: 0.05 } }, { gain: { value: 0.35 } }] },
    // the short hiss has all high tones in it, that is what ears use to tell where a sound comes from
    { id: 'snap', trigger: 'tick', plays: 'onTrigger', source: { noise: { color: 'white' } },
      blocks: [{ envelope: { attack: 0.001, decay: 0.014, sustain: 0, release: 0.004 } }, { filter: { type: 'highPass', cutoff: 2500, resonance: 0.71 } }, { gain: { value: 0.22 } }] },
    { id: 'edge', trigger: 'edge', plays: 'onTrigger', delay: 0.055, source: { oscillator: { shape: 'saw', frequency: { parameter: 'pitch', scale: 0.625 } } },
      blocks: [{ envelope: { attack: 0.002, decay: 0.05, sustain: 0, release: 0.01 } }, { gain: { value: 0.2 } }] },
    // the ball in the air: rushing wind that moves away from you
    { id: 'fly', trigger: 'fly', plays: 'onTrigger', held: true, source: { noise: { color: 'white' } },
      blocks: [{ envelope: { attack: 0.03, decay: 0.1, sustain: 0.8, release: 0.06 } }, { filter: { type: 'bandPass', cutoff: 1400, resonance: 2 } }, { gain: { value: 0.35 } }] },
    { id: 'hit', trigger: 'hit', plays: 'onTrigger', source: { impulse: {} },
      blocks: [{ resonator: { pitch: { parameter: 'pitch', scale: 0.5 }, modes: [{ ratio: 1, decay: 0.45, gain: 0.7 }, { ratio: 2.76, decay: 0.2, gain: 0.3 }, { ratio: 5.4, decay: 0.09, gain: 0.2 }] } }] },
    { id: 'back', trigger: 'back', plays: 'onTrigger', source: { impulse: {} },   // the ball is back in your hand: a small rising double note
      blocks: [{ resonator: { pitch: { parameter: 'pitch' }, modes: [{ ratio: 1, decay: 0.12, gain: 0.4 }, { ratio: 1.5, decay: 0.2, gain: 0.35 }] } }] },
    { id: 'gone', trigger: 'gone', plays: 'onTrigger', source: { oscillator: { shape: 'sine', frequency: 165 } },
      blocks: [{ envelope: { attack: 0.03, decay: 0.4, sustain: 0, release: 0.05 } }, { gain: { value: 0.2 } }] }],
  output: [{ gain: { value: 0.7 } }] };

// ---------- STATE, other scripts can read it ----------
const S = globalThis.seeWithSound = { throws: 0, hits: 0, returns: 0, ticks: 0, pulses: 0, left: null, right: null, hands: 'waiting', room: 'waiting', phone: false, haptics: false, demo: true, error: null, force: null };
const hand = name => ({ name, seen: false, p: null, out: 0, side: 0, past: [], ready: false,
  ball: { name, state: 'none', p: null, dir: null, hit: null, flown: 0, next: 0, last: 0, landed: 0, beat: 0, fade: 0, reveal: 0, core: null, halo: null, sound: null } });
const HANDS = [hand('left'), hand('right')], rings = [0, 1, 2, 3, 4, 5].map(() => ({ p: AWAY, born: -99 }));
let now = 0, lastPulse = -99, lastBall = null, ring = 0, everSeen = false, ringsOn = false;

// ---------- THE HANDS ----------
const shoulder = name => { const right = [-eye.f[2], 0, eye.f[0]]; return add(add(eye.p, [0, -0.25, 0]), right, name === 'left' ? -0.17 : 0.17); };
const at = j => { const p = j && j.worldTransform && j.worldTransform.position; return p ? arr(p) : null; };
const eye = { p: [0, 1.5, 0], f: [0, 0, -1] };
function readHead() { const c = scene.cameraTransform, p = arr(c.position), f = arr(c.transformVector(new Vector3(0, 0, -1))), l = Math.hypot(f[0], f[2]); eye.p = S.demo && p[1] < 0.8 ? [p[0], 1.55, p[2]] : p; if (l > 1e-3) eye.f = [f[0] / l, 0, f[2] / l]; }
function readHand(h, data, dt) {
  const j = data && data.joints, w = j && at(j.wrist), k = j && at(j.middleFingerKnuckle); if (!w || !k) { h.seen = h.ready = false; h.past = []; return; }
  const i = at(j.indexFingerKnuckle), l = at(j.littleFingerKnuckle), p = i && l ? [0, 1, 2].map(n => (w[n] + i[n] + k[n] + l[n]) / 4) : [0, 1, 2].map(n => (w[n] + k[n]) / 2);
  h.p = h.seen ? add(h.p, sub(p, h.p), 1 - Math.exp(-dt / 0.03)) : p; h.seen = true;
  h.out = len(sub(h.p, shoulder(h.name))); const o = sub(h.p, shoulder(h.name)); h.side = Math.hypot(o[0], o[2]);   // a hanging arm is long too, but not out to the front or side
  if (h.out < REST) h.ready = true;
  h.past.push([now, h.out]); while (h.past.length && now - h.past[0][0] > 0.5) h.past.shift();
}
const pushed = h => h.seen && h.ready && h.side > 0.25 && h.out > PUSH && h.out - Math.min(...h.past.map(q => q[1])) > PUSH_BY;
// from the shoulder out through the palm, so it works with the palm forward and with flat fingers
const aim = h => unit(sub(h.p, shoulder(h.name)));
function demoHands() {   // right hand throws, left hand throws, right one comes back, left one comes back, each time in other directions
  const step = Math.floor(now / 4), t = now % 4, right = step % 2 === 0, n = Math.floor(step / 4) % 3, k = clamp((t - 0.8) / 0.25) * (1 - clamp((t - 1.8) / 0.5)), out = 0.22 + 0.36 * k;
  const turn = right ? [0.15, 0.6, 0.3][n] : [-0.6, -0.25, -0.9][n], y = right ? [0.1, 0.35, -0.5][n] : [-0.4, 0.05, 0.1][n], c = Math.cos(turn), s = Math.sin(turn), r = [-eye.f[2], 0, eye.f[0]];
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

// ---------- THE BALLS, one for each hand ----------
const say = (b, name, values) => { if (b.sound) b.sound.trigger(name, values); }, hush = b => { if (b.sound) b.sound.release('fly'); };
const tone = b => ({ pitch: (PITCH[b.hit && b.hit.kind] || PITCH.other) * (b.name === 'left' ? LEFT_TONE : 1) });
function pulse(b, always) {
  const wait = now - lastPulse; if (wait < (always ? 0.35 : PULSE_GAP)) return;   // both balls together: never more than 3 a second
  if (!always && lastBall === b && wait < PULSE_GAP * 2 && HANDS.some(h => h.ball !== b && h.ball.state === 'stuck')) return;   // two balls take turns
  S.minGap = Math.min(S.minGap || 9, wait); lastPulse = now; lastBall = b; rings[ring] = { p: b.p.slice(), born: now }; ring = (ring + 1) % rings.length; S.pulses++;
}
function launch(b, from, dir) {
  b.dir = dir; b.p = add(from, dir, 0.1); b.hit = target(from, dir); if (b.hit) b.hit.d = Math.max(0, b.hit.d - 0.1); b.flown = b.reveal = 0; b.fade = 1; b.state = 'fly'; S.throws++; place(b); say(b, 'throw'); say(b, 'fly'); pulse(b, true); touch('impactSoft');
}
function fly(b, dt) {
  const end = b.hit ? b.hit.d : REACH, step = Math.min(BALL_SPEED * dt, end - b.flown); b.flown += step; b.p = add(b.p, b.dir, step); if (b.flown < end - 1e-6) { pulse(b); return; }
  hush(b); if (!b.hit) { b.state = 'fade'; say(b, 'gone'); return; }
  b.p = b.hit.p.slice(); b.state = 'stuck'; S.hits++; b.last = b.landed = now; b.next = now + 0.5; b.beat = 1; place(b); say(b, 'hit', tone(b)); pulse(b, true); touch('impactHeavy');
}
function call(b) {   // the crossing signal. It listens to where YOU are, so it speeds up while you walk to it
  const d = b.away = len(sub(b.p, eye.p)), gap = 1 / (SLOW * Math.pow(FAST / SLOW, 1 - clamp((d - NEAR) / (FAR - NEAR)))); b.next = Math.min(b.next, Math.max(b.landed + 0.5, b.last + gap)); if (now < b.next) return;
  b.last = now; b.next = now + gap; b.beat = 1; S.ticks++; pulse(b);
  if (1 / gap < LOCATE) say(b, 'locate', { pitch: 1000 * (b.name === 'left' ? LEFT_TONE : 1) }); else { say(b, 'tick', tone(b)); if (b.hit.edge) say(b, 'edge', tone(b)); }
  if (!HANDS.some(h => h.ball !== b && h.ball.state === 'stuck' && h.ball.away < d)) touch('impactLight');   // only the nearest ball is felt, two at once is confusing
}
function comeBack(h, dt) {   // to the palm, or to your chest when the hand is out of sight
  const b = h.ball, goal = h.seen ? h.p : add(eye.p, [0, S.phone ? 0 : -0.35, 0]), to = sub(goal, b.p), d = len(to), step = BALL_SPEED * 1.3 * dt; if (d > step + 0.06) { b.p = add(b.p, unit(to), step); pulse(b); return; }
  hush(b); b.p = goal.slice(); place(b); say(b, 'back', tone(b)); touch('impactMedium'); b.state = 'none'; b.hit = b.away = null; b.fade = 0; S.returns++;
}
const touch = kind => { if (S.haptics) try { scene.emitHaptic(kind); } catch (err) {} };   // iPhone only
function go(h, from, dir) { const b = h.ball; if (b.state === 'none') launch(b, from, dir); else if (b.state === 'stuck') { b.state = 'back'; say(b, 'fly'); pulse(b, true); } else return false; return true; }
function press(e) {   // pinch on Vision Pro, tap on iPhone, click on the Mac
  if (e.phase !== 'ended' || e.cancelled || !HANDS[0].ball.core) return; const x = e.position ? e.position.x : 1, h = HANDS[(e.hand ? e.hand === 'left' : x < 0.5) ? 0 : 1], ray = e.ray; everSeen = true;
  if (S.phone || !ray) { const c = scene.cameraTransform; go(h, arr(c.position), unit(arr(c.transformVector(new Vector3(0, 0, -1))))); }   // the phone itself is the pointer, so nobody has to find a spot on the screen
  else go(h, h.seen ? h.p : arr(ray.origin), unit(arr(ray.direction)));
}
function act(h, dt) {
  const b = h.ball; if (pushed(h) && go(h, h.p, aim(h))) { h.ready = false; return; }
  if (b.state === 'fly') fly(b, dt); else if (b.state === 'stuck') call(b); else if (b.state === 'back') comeBack(h, dt);
}
function place(b) { const p = b.p || AWAY; b.core.worldPosition = vec(p); b.halo.worldPosition = vec(p); }
let measured = -9;
function measure(put) {   // the size and direction of the room, from Scenery's own scan. The shader draws the outline with it
  const R = scene.tracking.room, t = R.worldTransform, b = R.boundingBox; if (!OUTLINE || !t || !b || !b.extents) { put('roomMiddle', [0, 0, 0, 0]); return; }
  const x = unit(arr(t.transformVector(new Vector3(1, 0, 0)))), z = unit(arr(t.transformVector(new Vector3(0, 0, 1)))); put('roomMiddle', [...arr(t.position), b.extents.y]); put('roomX', [...x, b.extents.x / 2]); put('roomZ', [...z, b.extents.z / 2]);
}
function drawBall(h, i, put, dt) {
  const b = h.ball; b.beat *= Math.exp(-dt * 7); if (b.state === 'fade') { b.fade = Math.max(0, b.fade - dt * 2); if (!b.fade) { b.state = 'none'; b.p = null; } }
  if (b.state === 'none') { const want = h.seen && h.ready && h.side > 0.15 ? clamp((h.out - 0.25) / (PUSH - 0.25)) * 0.7 : 0; b.fade = want; b.p = want > 0.02 ? add(h.p, aim(h), 0.08) : null; }   // a small ball grows in the palm while the hand comes up
  b.reveal = b.state === 'stuck' ? Math.min(PULSE_SPEED * PULSE_LIFE, (now - b.landed) * PULSE_SPEED) : Math.max(0, b.reveal - dt * 6);
  const s = BALL_SIZE / 0.05 * b.fade * (1 + 0.35 * b.beat); place(b); b.core.scale = vec([s, s, s]); b.halo.scale = vec([s, s, s]);
  if (ringsOn) { put('ball' + i, [...(b.p || AWAY), b.fade * (0.7 + 0.3 * b.beat)]); scene.tracking.room.setMaterialParameter('reveal' + i, b.reveal); }
  S[h.name] = b.state === 'none' ? null : { state: b.state, at: b.p, kind: b.hit && b.hit.kind, edge: !!(b.hit && b.hit.edge), away: b.away };
}
function draw(dt) {
  const put = (n, v) => scene.tracking.room.setMaterialParameter(n, v, { type: 'vector4' }); HANDS.forEach((h, i) => drawBall(h, i, put, dt)); if (!ringsOn) return;
  rings.forEach((r, i) => { const age = now - r.born; put('ring' + i, [...r.p, age < PULSE_LIFE ? age : -1]); }); if (now - measured > 1) { measured = now; try { measure(put); } catch (err) {} }
}
function frame(e) {
  const dt = clamp(e && e.deltaTime || 1 / 60, 0.001, 0.1); now += dt; readHead(); let T = null; try { T = scene.tracking.hands; } catch (err) {}
  let data = S.force || { left: T && T.left, right: T && T.right }; if (data.left || data.right) everSeen = true; S.demo = !everSeen && !S.phone && S.hands !== 'asking' && S.hands !== 'on'; if (S.demo) data = demoHands();
  for (const h of HANDS) { readHand(h, data[h.name], dt); act(h, dt); } draw(dt);
}

// ---------- START ----------
const has = f => environment.features.has(f);
S.phone = environment.deviceCategory === 'handheld'; S.haptics = has('haptics');
if (S.phone) S.hands = 'phone'; else if (has('handTracking')) { S.hands = 'asking'; try { await scene.tracking.hands.enable(); S.hands = 'on'; } catch (err) { S.hands = 'off'; console.warn('See with sound: no hands, pinch still works. ' + (err && err.message)); } } else S.hands = 'not on this device';
const mesh = has('sceneReconstruction'); planes = !mesh && S.phone && has('planeDetection');
if (!mesh && !planes) { S.room = 'not on this device'; S.error = 'This device or Scenery version cannot scan the room'; console.error('See with sound: ' + S.error); return; }
try { await scene.tracking.room.enable(); S.room = planes ? 'flat surfaces only' : 'on'; } catch (err) { S.room = 'off'; S.error = String(err && err.message || err); console.error('See with sound: no room scan. ' + S.error); return; }
const orb = async (r, name, mat) => { const e = await scene.createEntity(createSphere(r, 24).name('See With Sound ' + name).anchor(Anchor.position(0, -500, 0))); await e.setMaterial(mat); return e; };
for (const h of HANDS) {
  const b = h.ball; b.core = await orb(0.05, 'Ball ' + h.name, Material.unlit({ color: '#FFFBE0', disableToneMapping: true })); b.halo = await orb(0.085, 'Glow ' + h.name, Material.unlit({ color: COLOUR, disableToneMapping: true, writesDepth: false }).opacity(0.35).blendMode('additive'));
  try { b.sound = await b.core.playSound(RECIPE, {}, { gain: VOLUME }); } catch (err) { S.error = String(err && err.message || err); console.error('See with sound: the sound did not start. ' + S.error); }
}
if (SHADER && mesh) try {
  await scene.tracking.room.setMaterial(Material.customShader({ shaderLibrary: SHADER, writesDepth: false }).setParameter('colour', COLOUR, { type: 'color' }).setParameter('speed', PULSE_SPEED).setParameter('life', PULSE_LIFE).setParameter('afterglow', AFTERGLOW).setParameter('outline', OUTLINE).setParameter('dark', DARK)); ringsOn = true;
} catch (err) { S.error = String(err && err.message || err); console.error('See with sound: the pulse shader did not load, sound still works. ' + S.error); }
if (PINCH_TOO || S.phone) scene.on('press', press);
scene.on('render', frame);
console.log('See with sound: ready. Hands: ' + S.hands + ', room: ' + S.room);
