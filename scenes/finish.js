/* The film-like finish of the hero and the film scene: bloom on the lantern, fine grain and a slight focus blur on large screens. */
import { BloomEffect, DepthOfFieldEffect, Effect, EffectComposer, EffectPass, RenderPass } from 'postprocessing';
import { THREE, phone } from './engine.js';

/* Fine grain, strongest in the middle tones. It also closes the range, so the bright lantern stays white. */
class Grain extends Effect {
  constructor(amount) {
    super('Grain', /* glsl */`
      uniform float amount;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        float top = max(inputColor.r, max(inputColor.g, inputColor.b));
        vec3 c = clamp(top > 1.0 ? mix(inputColor.rgb / top, vec3(1.0), smoothstep(1.2, 4.0, top)) : inputColor.rgb, 0.0, 1.0);
        float n = rand(uv * (1.0 + fract(time * 0.37))) - 0.5;
        float light = dot(c, vec3(0.3, 0.59, 0.11));
        outputColor = vec4(max(c + n * amount * sqrt(max(light, 0.0)) * (1.0 - light), 0.0), inputColor.a);
      }`, { uniforms: new Map([['amount', new THREE.Uniform(amount)]]) });
  }
}

export function finish(renderer, scene, camera, { bloom = 1, grain = 0.09, focus = null }) {
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: phone.matches ? 0 : 2 });
  composer.addPass(new RenderPass(scene, camera));
  const effects = [];
  let blur = null;
  if (focus && !phone.matches) {
    blur = new DepthOfFieldEffect(camera, { worldFocusDistance: focus.distance, worldFocusRange: focus.range, bokehScale: 0, resolutionScale: 0.5 });
    effects.push(blur);
  }
  // Only the lantern is brighter than white, so only the lantern glows.
  effects.push(new BloomEffect({ luminanceThreshold: 1, luminanceSmoothing: 0.25, mipmapBlur: true, intensity: bloom, radius: 0.72 }));
  effects.push(new Grain(grain));
  composer.addPass(new EffectPass(camera, ...effects));
  return { composer, blur };
}
