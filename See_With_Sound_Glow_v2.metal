// SEE WITH SOUND, version 2: the soft light round the ball (part 0) and the trail behind it (part 1).
// Parameters: colour (color), tint (color), tintAmount (float, 0.75), light (float, 1), part (float, 0), inner (float, 0.3: how big the ball is inside this glow)
// Blend mode: additive. Lighting: unlit. Enable Tone Mapping: off.
float3 cool(float3 white, float3 tint, float amount, float heat) {   // heat 1 = white, then icy blue, then a deeper electric blue where the light fades
  float3 icy = mix(white, tint, 0.6), deep = tint * float3(0.25, 0.72, 1.25); return mix(white, mix(deep, icy, smoothstep(0.0, 0.7, heat)), amount * (1.0 - smoothstep(0.55, 1.0, heat))); }
Surface surface(SurfaceContext context, Parameters parameters) {
  Surface surface; float facing = saturate(dot(normalize(context.normal), context.viewDirection)), glow = 0.0;
  if (parameters.part < 0.5) {
    float out = sqrt(saturate(1.0 - facing * facing)), away = max(out - parameters.inner, 0.0);            // 0 in the middle, 1 at the outline
    glow = (0.6 * exp(-away * 9.0) + 0.16 * exp(-away * 3.0)) * (1.0 - smoothstep(0.55, 1.0, out)) * smoothstep(parameters.inner * 0.55, parameters.inner, out);
  } else {
    float along = saturate(0.5 - 0.5 * context.modelPosition.z / max(context.object.size.z * 0.5, 0.0001));   // 0 at the far end, 1 at the ball
    glow = pow(facing, 2.2) * pow(along, 1.8) * 0.75;
  }
  surface.emissiveColor = cool(parameters.colour.rgb, parameters.tint.rgb, parameters.tintAmount, saturate(glow * 1.3)) * glow * parameters.light; surface.opacity = 1.0; return surface; }
