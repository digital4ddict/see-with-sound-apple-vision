// SEE WITH SOUND, version 3: the ball as pure light. No skin, no rim, no bands: a bright middle and threads of light that float inside, fading to nothing before the outline.
// Parameters: colour (color), tint (color), tintAmount (float, 0.75), light (float, 1), beat (float: seconds since the last beat, 9 = none), rush (float, 0..1: how fast it is moving)
// Blend mode: additive. Lighting: unlit. Enable Tone Mapping: off.
float3 cool(float3 white, float3 tint, float amount, float heat) {   // heat 1 = white, then icy blue, then a deeper electric blue where the light fades
  float3 icy = mix(white, tint, 0.6), deep = tint * float3(0.25, 0.72, 1.25); return mix(white, mix(deep, icy, smoothstep(0.0, 0.7, heat)), amount * (1.0 - smoothstep(0.55, 1.0, heat))); }
Surface surface(SurfaceContext context, Parameters parameters) {
  Surface surface; float3 m = normalize(context.modelPosition), view = context.viewDirection; float facing = saturate(dot(normalize(context.normal), view)), t = context.time;
  float out = sqrt(saturate(1.0 - facing * facing)), threads = 0.0, mist = 0.0;                  // out: 0 in the middle, 1 at the outline
  for (int i = 0; i < 4; i++) {                                                                 // four looks along the line of sight, so the threads really float inside
    float3 q = m - view * facing * (0.35 + 0.43 * float(i)); float deep = saturate(1.0 - dot(q, q)); if (deep <= 0.0) continue;
    float3 bend = float3(perlinNoise(q * 1.9 + float3(0.0, t * 0.22, t * 0.13)), perlinNoise(q * 1.9 + 7.3 + float3(t * 0.12, 0.0, t * 0.2)), perlinNoise(q * 1.9 + 15.1 - float3(0.0, t * 0.16, 0.0)));
    float a = perlinNoise(q * 2.8 + bend * 1.5 - float3(t * 0.17, 0.0, t * 0.11));
    float vein = pow(saturate(1.0 - abs(a) * 4.2), 3.0); threads += vein * vein * deep; mist += (0.35 + 0.65 * saturate(0.5 + 0.9 * a)) * deep; }
  float swell = parameters.beat < 0.6 ? smoothstep(0.0, 0.1, parameters.beat) * (1.0 - smoothstep(0.1, 0.6, parameters.beat)) : 0.0;   // each beat makes the light breathe
  float fade = pow(saturate(1.0 - out * out), 1.6);                                             // soft all the way out: this is why there is no edge
  float hot = (0.6 * threads * fade + (1.0 + 0.35 * swell) * exp(-out * out / 0.035) + 0.3 * exp(-out * out / 0.14));
  float soft = fade * (0.16 * mist + 0.22 * threads + 0.3 * swell + 0.25 * parameters.rush);
  float3 light = hot * parameters.colour.rgb + soft * cool(parameters.colour.rgb, parameters.tint.rgb, parameters.tintAmount, saturate(0.15 + 0.25 * mist * fade));
  surface.emissiveColor = light * (min(hot + soft, 1.9) / max(hot + soft, 0.0001)) * parameters.light; surface.opacity = 1.0; return surface; }
