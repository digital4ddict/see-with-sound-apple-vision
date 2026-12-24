// SEE WITH SOUND, version 4: the solid heart of the ball. A small bright white light, icy at the outline. It is solid, so nothing in the room can be drawn over it.
// Parameters: colour (color), tint (color), tintAmount (float, 0.75), light (float, 1)
// Blend mode: opaque. Lighting: unlit. Enable Tone Mapping: off.
Surface surface(SurfaceContext context, Parameters parameters) {
  Surface surface; float facing = saturate(dot(normalize(context.normal), context.viewDirection));
  float3 icy = mix(parameters.colour.rgb, parameters.tint.rgb, 0.55 * parameters.tintAmount);
  surface.emissiveColor = mix(icy, parameters.colour.rgb, smoothstep(0.1, 0.7, facing)) * mix(1.1, 1.9, facing) * parameters.light; surface.opacity = 1.0; return surface; }
