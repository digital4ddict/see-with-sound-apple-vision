// SEE WITH SOUND, version 2: the ball itself. A white ball of energy: bright middle, light flowing inside, a blue-white rim, and a sonar band that runs over it with each beat.
// Parameters: colour (color), tint (color), tintAmount (float, 0.75), light (float, 1), beat (float: seconds since the last beat, 9 = none), rush (float, 0..1: how fast it is moving)
// Blend mode: opaque. Lighting: unlit. Enable Tone Mapping: off.
float bump(float x, float wide) { x /= wide; return exp(-x * x); }
float3 cool(float3 white, float3 tint, float amount, float heat) {   // heat 1 = white, then icy blue, then a deeper electric blue where the light fades
  float3 icy = mix(white, tint, 0.6), deep = tint * float3(0.25, 0.72, 1.25); return mix(white, mix(deep, icy, smoothstep(0.0, 0.7, heat)), amount * (1.0 - smoothstep(0.55, 1.0, heat))); }
Surface surface(SurfaceContext context, Parameters parameters) {
  Surface surface; float3 m = normalize(context.modelPosition); float facing = saturate(dot(normalize(context.normal), context.viewDirection)), t = context.time;
  float3 q = m * 1.9 + float3(0.0, t * 0.22, t * 0.13);                                         // slow flow: noise that is bent by other noise
  float3 bend = float3(perlinNoise(q), perlinNoise(q + 7.3), perlinNoise(q + 15.1));
  float a = perlinNoise(m * 2.6 + bend * 1.5 - float3(t * 0.17, 0.0, t * 0.11)), b = perlinNoise(m * 5.2 + bend * 2.4 + float3(0.0, t * 0.3, 0.0));
  float veins = pow(saturate(1.0 - abs(a) * 3.4), 3.0), fine = pow(saturate(1.0 - abs(b) * 3.8), 3.0), cloud = saturate(0.5 + 0.9 * a);
  float middle = pow(facing, 12.0), rim = pow(1.0 - facing, 2.4);
  float out = acos(facing) / 1.5708, run = parameters.beat * 1.9;                               // the band starts in the middle and runs to the rim
  float band = parameters.beat < 0.6 ? (bump(out - run, 0.07) + 0.45 * bump(out - run + 0.2, 0.05)) * smoothstep(0.0, 0.08, parameters.beat) * (1.0 - smoothstep(0.35, 0.6, parameters.beat)) : 0.0;
  float hot = 0.85 * veins * veins + 0.75 * middle + 0.55 * pow(1.0 - facing, 6.0) + 0.8 * band;                                // white: the threads, the middle, the outline, the band
  float soft = 0.07 + 0.3 * cloud * cloud + 0.4 * veins * (1.0 - veins) + 0.35 * fine + 0.9 * rim + 0.25 * parameters.rush;       // blue: the flowing energy between them and the rim
  float3 light = hot * parameters.colour.rgb + soft * cool(parameters.colour.rgb, parameters.tint.rgb, parameters.tintAmount, saturate(0.12 + 0.42 * cloud));
  surface.emissiveColor = light * (min(hot + soft, 1.9) / max(hot + soft, 0.0001)) * parameters.light; surface.opacity = 1.0; return surface; }
