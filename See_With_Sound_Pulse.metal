// SEE WITH SOUND: the pulse that makes the scanned room visible.
// Parameters: ring0..ring5 (vector4: x, y, z in metres, age in seconds, -1 = off), ball0, ball1 (vector4: x, y, z, glow 0..1, left and right ball),
//             roomMiddle (vector4: middle of the floor, room height, 0 = unknown), roomX, roomZ (vector4: direction of that wall axis, half the room's size that way), outline (float, 1),
//             colour (color), speed (float, 2.5), life (float, 3), reveal0, reveal1 (float, 0: metres round the ball that keep an afterglow), afterglow (float, 0.09), dark (float, 0)
// Blend mode: transparent. Lighting: unlit. Enable Tone Mapping: off.
float2 ringLight(float3 p, float4 ring, float speed, float life) {   // x = the front of the ring, y = its tail
  if (ring.w < 0.0) return float2(0.0);
  float behind = ring.w * speed - distance(p, ring.xyz);                  // how far the front has already passed this point
  float front = exp(-behind * behind / 0.003), tail = behind > 0.0 ? exp(-behind * 2.5) : 0.0;
  return float2(front, 0.6 * tail) * pow(saturate(1.0 - ring.w / life), 1.2) * smoothstep(0.0, 0.12, ring.w); }
float lines(float x, float every) { float d = abs(fract(x / every - 0.5) - 0.5) * every, w = fwidth(x); return (1.0 - smoothstep(0.003 + w, 0.003 + 2.0 * w, d)) * saturate(1.0 - w / every * 3.0); }
Surface surface(SurfaceContext context, Parameters parameters) {
  Surface surface; float3 p = context.position, n = normalize(cross(dfdx(p), dfdy(p)));
  float2 both = ringLight(p, parameters.ring0, parameters.speed, parameters.life) + ringLight(p, parameters.ring1, parameters.speed, parameters.life)
              + ringLight(p, parameters.ring2, parameters.speed, parameters.life) + ringLight(p, parameters.ring3, parameters.speed, parameters.life)
              + ringLight(p, parameters.ring4, parameters.speed, parameters.life) + ringLight(p, parameters.ring5, parameters.speed, parameters.life);
  float light = both.x + both.y;
  float3 a = 1.0 - smoothstep(0.75, 0.98, abs(n));                        // lines every 12 cm that follow the shape, none across a flat face
  float net = max(max(lines(p.x, 0.12) * a.x, lines(p.y, 0.12) * a.y), lines(p.z, 0.12) * a.z);
  float3 q = p - parameters.roomMiddle.xyz; float h = parameters.roomMiddle.w;      // the outline: where two of the room's sides meet
  float3 e = float3(abs(parameters.roomX.w - abs(dot(q, parameters.roomX.xyz))), min(abs(q.y), abs(h - q.y)), abs(parameters.roomZ.w - abs(dot(q, parameters.roomZ.xyz))));
  float second = max(min(e.x, e.y), min(max(e.x, e.y), e.z));                        // the middle one of the three distances
  float edge = parameters.outline * step(0.1, h) * (1.0 - smoothstep(0.02, 0.05, second));
  float d0 = distance(p, parameters.ball0.xyz), d1 = distance(p, parameters.ball1.xyz);
  float near = exp(-d0 * d0 / 0.09) * parameters.ball0.w + exp(-d1 * d1 / 0.09) * parameters.ball1.w;      // the balls light up what they fly past
  float stay = parameters.afterglow * max((1.0 - smoothstep(parameters.reveal0 - 0.3, parameters.reveal0, d0)) * step(0.01, parameters.reveal0), (1.0 - smoothstep(parameters.reveal1 - 0.3, parameters.reveal1, d1)) * step(0.01, parameters.reveal1));
  float face = 0.7 + 0.3 * abs(n.y);                                      // floor and table tops a little brighter than walls
  float glow = saturate((light * (0.18 + 0.6 * net) + 0.45 * both.x + stay * net) * face + edge * (1.6 * light + 4.5 * stay) + near * (0.25 + 0.5 * net));
  float solid = max(glow, parameters.dark);                               // Scenery multiplies the colour by the opacity itself, so faint lines stay yellow instead of turning grey
  surface.emissiveColor = parameters.colour.rgb * (glow / max(solid, 0.0001)); surface.opacity = solid; return surface; }
