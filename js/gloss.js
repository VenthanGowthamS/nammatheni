// Shiny paint, glass and chrome: the sky, the skyline and the road seen in the surface, stronger at a slant like real clear coat.
// One small sum per pixel and no extra pictures to load. The colours follow the fog, so rain, evening and night look right too.
export function gloss(m, { base = .05, k = .9, glass = 0 } = {}) {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
    #ifdef USE_FOG
    { vec3 gN = normalize(normal), gV = normalize(vViewPosition); float gF = ${base.toFixed(3)} + ${(1 - base).toFixed(3)} * pow(1. - clamp(dot(gN, gV), 0., 1.), 5.);
      vec3 gR = inverseTransformDirection(reflect(-gV, gN), viewMatrix); float gA = atan(gR.x, gR.z), gT = .06 + .05 * sin(gA * 7.) + .03 * sin(gA * 17. + 1.);
      vec3 gS = mix(fogColor * 1.05, fogColor * vec3(.46, .68, 1.02), smoothstep(.12, .8, gR.y)), gG = mix(fogColor * vec3(.42, .39, .34), fogColor * vec3(.2, .2, .205), smoothstep(.02, -.3, gR.y));
      vec3 gE = mix(gG, gS, smoothstep(gT - .03, gT + .03, gR.y)); gF *= ${k.toFixed(3)};
      outgoingLight = mix(outgoingLight, gE, gF);${glass ? ' diffuseColor.a = clamp(diffuseColor.a + gF * 1.2, 0., .94);' : ''} }
    #endif
    #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `gloss${base},${k},${glass}`; return m;
}
