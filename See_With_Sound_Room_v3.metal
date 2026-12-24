// SEE WITH SOUND, version 3: the room as white lines on black, with blue in the light that fades.
// Parameters: ring0..ring5 (vector4: x, y, z in metres, age in seconds, -1 = off), ball (vector4: x, y, z, light 0..1),
//   hitAt (vector4: x, y, z, seconds since the hit, -1 = off), me (vector4: your head, metres round you where things show up faintly, 0 = off),
//   gridAt (vector4: a corner of the net, and its turn in radians), roomMiddle (vector4: middle of the floor, room height, 0 = unknown),
//   roomX, roomZ (vector4: direction of that wall axis, half the room's size that way), colour (color), tint (color), tintAmount (0.75), speed (2.5), life (2.25),
//   reveal (metres round the ball that keep an afterglow), afterglow (0.16), outline (1), grid (0.3), dark (1 = black walls, 0 = see-through),
//   dip (0.6: how much the net dims just behind a ring), dipTime (0.55: seconds until it is back),
//   skirt (vector4: height of the floor, height of the band on the foot of the walls, its steady brightness, 1 = floor known)
// Blend mode: Set in Material (the script picks opaque for the black room, transparent for the real one). Lighting: unlit. Enable Tone Mapping: off.
float3 cool(float3 white, float3 tint, float amount, float heat) {   // heat 1 = white, then icy blue, then a deeper electric blue where the light fades
  float3 icy = mix(white, tint, 0.6), deep = tint * float3(0.25, 0.72, 1.25); return mix(white, mix(deep, icy, smoothstep(0.0, 0.7, heat)), amount * (1.0 - smoothstep(0.55, 1.0, heat))); }
float3 ringLight(float3 p, float4 ring, float speed, float life) {   // x = the thin bright front, y = the trail behind it, z = the soft glow round the front
  if (ring.w < 0.0) return float3(0.0);
  float behind = ring.w * speed - distance(p, ring.xyz);
  float front = exp(-behind * behind / 0.0003), wide = exp(-behind * behind / 0.014), trail = behind > 0.0 ? exp(-behind * 1.5) : 0.0;
  return float3(front, trail, wide) * pow(saturate(1.0 - ring.w / life), 1.3) * smoothstep(0.0, 0.15, ring.w); }
float wake(float3 p, float4 ring, float speed, float life, float back) {   // how much the net sinks away just behind this ring: quickly down, slowly up again, like water behind a wave
  if (ring.w < 0.0) return 0.0; float since = ring.w - distance(p, ring.xyz) / speed;
  return smoothstep(0.02, 0.12, since) * (1.0 - smoothstep(0.14, back, since)) * saturate((life - ring.w) / 0.5); }
float lineAt(float x, float every) {                                 // a 4 mm line with a soft glow round it, steady from far away
  float d = abs(fract(x / every - 0.5) - 0.5) * every, w = max(fwidth(x), 0.00001), thick = max(0.002, 0.6 * w);
  float core = (1.0 - smoothstep(thick, thick + 1.2 * w, d)) * max(0.35, 0.002 / thick);
  return (core + 0.2 * exp(-d / 0.014)) * saturate(1.3 - 4.0 * w / every); }
Surface surface(SurfaceContext context, Parameters parameters) {
  Surface surface; float3 p = context.position, n = normalize(cross(dfdx(p), dfdy(p)));
  float speed = parameters.speed, life = parameters.life;
  float3 light = ringLight(p, parameters.ring0, speed, life) + ringLight(p, parameters.ring1, speed, life) + ringLight(p, parameters.ring2, speed, life)
               + ringLight(p, parameters.ring3, speed, life) + ringLight(p, parameters.ring4, speed, life) + ringLight(p, parameters.ring5, speed, life);
  light = min(light, float3(1.2)); float back = max(parameters.dipTime, 0.15), sink = 0.0;
  sink = max(max(max(wake(p, parameters.ring0, speed, life, back), wake(p, parameters.ring1, speed, life, back)), max(wake(p, parameters.ring2, speed, life, back), wake(p, parameters.ring3, speed, life, back))), max(wake(p, parameters.ring4, speed, life, back), wake(p, parameters.ring5, speed, life, back)));
  float stand = 1.0 - saturate(parameters.dip) * sink, after = 1.0 - saturate(parameters.dip * 1.6) * sink;   // what is left of the net here, and of the ring's trail on it: the trail has to go first, or it hides the dip
  float c = cos(parameters.gridAt.w), s = sin(parameters.gridAt.w); float3 g = p - parameters.gridAt.xyz;   // the net is turned with the walls, so no double lines
  float3 at = float3(c * g.x + s * g.z, g.y, c * g.z - s * g.x), face = abs(float3(c * n.x + s * n.z, n.y, c * n.z - s * n.x));
  float3 show = 1.0 - smoothstep(0.72, 0.95, face);
  float net = max(max(lineAt(at.x, parameters.grid) * show.x, lineAt(at.y, parameters.grid) * show.y), lineAt(at.z, parameters.grid) * show.z);
  // the skirting band: a solid white strip on the foot of everything upright, with a bright line on the seam. Always there, also when it is quiet. An open doorway has no wall, so no band
  float side = parameters.roomMiddle.w > 0.1 ? min(abs(parameters.roomX.w - abs(dot(p - parameters.roomMiddle.xyz, parameters.roomX.xyz))), abs(parameters.roomZ.w - abs(dot(p - parameters.roomMiddle.xyz, parameters.roomZ.xyz)))) : 0.0;
  float isWall = 1.0 - smoothstep(0.3, 0.45, side), tall = parameters.skirt.y * mix(0.45, 1.0, isWall), up = p.y - parameters.skirt.x, soft1 = max(fwidth(p.y), 0.0005);   // things that stand free in the room get a thinner, dimmer one
  float upright = (1.0 - smoothstep(0.45, 0.7, abs(n.y))) * step(0.5, parameters.skirt.w) * step(0.001, parameters.skirt.y) * step(-0.12, up);
  float band = upright * (1.0 - smoothstep(tall - soft1, tall + soft1, up)), seam = upright * (1.0 - smoothstep(0.014, 0.014 + 2.0 * soft1, up));
  float under = upright * step(tall, up) * exp(-(up - tall) / 0.035) * isWall; net *= 1.0 - band;            // the soft light just above it, and no grid through it
  float strip = mix(0.55, 1.0, isWall) * (band * parameters.skirt.z * (1.0 + 0.45 * light.y) + seam * parameters.skirt.z * 0.7 + band * 0.6 * light.x);
  float3 q = p - parameters.roomMiddle.xyz; float h = parameters.roomMiddle.w;                 // the edges: where two of the room's sides meet
  float3 e = float3(abs(parameters.roomX.w - abs(dot(q, parameters.roomX.xyz))), min(abs(q.y), abs(h - q.y)), abs(parameters.roomZ.w - abs(dot(q, parameters.roomZ.xyz))));
  float second = max(min(e.x, e.y), min(max(e.x, e.y), e.z));
  float edge = parameters.outline * step(0.1, h) * ((1.0 - smoothstep(0.006, 0.022, second)) + 0.25 * exp(-second / 0.03));
  float far = distance(p, parameters.ball.xyz), stay = parameters.reveal > 0.01 ? parameters.afterglow * (1.0 - smoothstep(parameters.reveal - 0.5, parameters.reveal, far)) * (0.35 + 0.65 * exp(-far * 0.5)) : 0.0;
  float near = parameters.ball.w * (0.55 * exp(-far * far / 0.018) + 0.12 * exp(-far * far / 0.1));           // the ball lights what it flies past
  float splash = 0.0, age = parameters.hitAt.w;
  if (age >= 0.0 && age < 1.4) { float r = 0.6 * (1.0 - exp(-3.2 * age)), d = distance(p, parameters.hitAt.xyz), fade = smoothstep(0.0, 0.08, age) * pow(1.0 - age / 1.4, 2.0);
    splash = fade * (0.9 * exp(-(d - r) * (d - r) / 0.00025) + 0.35 * exp(-(d - r * 0.55) * (d - r * 0.55) / 0.00015) + 0.5 * exp(-d * d / 0.03)); }
  float close = 0.0;
  if (parameters.me.w > 0.01) { float2 away = p.xz - parameters.me.xz; close = 0.3 * (1.0 - smoothstep(0.5 * parameters.me.w, parameters.me.w, length(away))) * smoothstep(0.15, 0.35, p.y - parameters.gridAt.y); }
  float line = smoothstep(0.35, 1.0, net), rim = 1.0 - smoothstep(0.006, 0.022, second), edges = parameters.outline * step(0.1, h);
  float hot = light.x * (0.62 + 1.2 * net * line) + net * line * (0.35 * light.y * after + 0.5 * (stay + close) * stand) + edges * rim * (0.035 + 1.0 * light.x + 0.35 * light.y * stand) * (1.0 - band) + splash + strip;                      // the white part: ring fronts, edges, the hit
  float soft = 0.3 * parameters.skirt.z * under + light.z * (0.05 + 0.7 * net) + light.y * (0.002 + 0.35 * net * after) + net * (1.0 - 0.5 * line) * stand * (stay + close) + edge * (0.05 + 0.2 * light.x + (0.4 * light.y + 1.6 * stay) * stand) + near * (0.3 + 1.1 * net);   // the blue part: glow, trails, afterglow
  float shimmer = 0.5 + 0.5 * perlinNoise(p * 1.3 + float3(0.0, context.time * 0.15, context.time * 0.1));                              // the blue drifts slowly through the room
  float glow = max(hot + soft, 0.0), heat = saturate(soft * 0.75 + 0.25 * shimmer - 0.05);
  float3 bright = cool(parameters.colour.rgb, parameters.tint.rgb, parameters.tintAmount * 0.7, saturate(0.35 + hot * 1.3));   // white, and only a fading ring turns icy
  float3 colour = (hot * bright + soft * cool(parameters.colour.rgb, parameters.tint.rgb, parameters.tintAmount, heat)) / max(glow, 0.0001);
  float solid = max(saturate(glow), parameters.dark);                       // Scenery multiplies the colour by the opacity itself. Above 1 is what the Bloom picks up
  surface.emissiveColor = colour * (min(glow, 2.2) / max(solid, 0.0001)); surface.opacity = solid; return surface; }
