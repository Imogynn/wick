// GPU side: normal-mapped lights for the world, and the final camera grade (bloom, vignette, colour, grain).
const LIT_FRAG = `
#define SHADER_NAME LIT_HD
precision highp float;
struct Light { vec2 position; vec3 color; float intensity; float radius; };
const int kMaxLights = %LIGHT_COUNT%;
uniform vec4 uCamera; uniform vec2 uResolution;
uniform sampler2D uMainSampler; uniform sampler2D uNormSampler;
uniform vec3 uAmbientLightColor; uniform Light uLights[kMaxLights];
uniform mat3 uInverseRotationMatrix; uniform int uLightCount;
varying vec2 outTexCoord; varying float outTintEffect; varying vec4 outTint;
void main () {
  vec4 tex = texture2D(uMainSampler, outTexCoord);
  if (tex.a < 0.004) { gl_FragColor = vec4(0.0); return; }
  vec4 color = tex * vec4(outTint.bgr * outTint.a, outTint.a);
  vec3 n = normalize(uInverseRotationMatrix * (texture2D(uNormSampler, outTexCoord).rgb * 2.0 - 1.0));
  vec3 lit = uAmbientLightColor * (0.72 + 0.28 * n.y), spec = vec3(0.0);
  for (int i = 0; i < kMaxLights; ++i) {
    if (i >= uLightCount) break;
    vec2 d = (uLights[i].position - gl_FragCoord.xy) / uCamera.w;
    float r = uLights[i].radius, k = 1.0 - dot(d, d) / (r * r);
    if (k <= 0.0) continue;
    vec3 L = normalize(vec3(d, 26.0));
    float diff = max(dot(n, L), 0.0);
    k *= k;
    lit += uLights[i].color * uLights[i].intensity * k * (diff * 1.25 + 0.12);
    spec += uLights[i].color * uLights[i].intensity * k * pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 26.0) * 0.16;
  }
  gl_FragColor = vec4(color.rgb * lit + spec * dot(tex.rgb, vec3(0.4)) * color.a, color.a);
}`;

const FX_HEAD = 'precision highp float; uniform sampler2D uMainSampler; varying vec2 outTexCoord;';
class GradeFX extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  constructor(game) {
    super({
      game, name: 'GradeFX', renderTarget: [{ scale: 1 }, { scale: 0.25 }, { scale: 0.25 }],
      shaders: [
        { name: 'Bright', fragShader: `${FX_HEAD} uniform vec2 uPx; void main(){ vec3 c = (texture2D(uMainSampler, outTexCoord + uPx).rgb + texture2D(uMainSampler, outTexCoord - uPx).rgb + texture2D(uMainSampler, outTexCoord + vec2(uPx.x, -uPx.y)).rgb + texture2D(uMainSampler, outTexCoord + vec2(-uPx.x, uPx.y)).rgb) * 0.25; float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.58, 1.0, m), 1.0); }` },
        { name: 'Blur', fragShader: `${FX_HEAD} uniform vec2 uDir; void main(){ vec3 c = texture2D(uMainSampler, outTexCoord).rgb * 0.19; c += (texture2D(uMainSampler, outTexCoord + uDir * 1.4).rgb + texture2D(uMainSampler, outTexCoord - uDir * 1.4).rgb) * 0.17; c += (texture2D(uMainSampler, outTexCoord + uDir * 3.3).rgb + texture2D(uMainSampler, outTexCoord - uDir * 3.3).rgb) * 0.12; c += (texture2D(uMainSampler, outTexCoord + uDir * 5.6).rgb + texture2D(uMainSampler, outTexCoord - uDir * 5.6).rgb) * 0.07; c += (texture2D(uMainSampler, outTexCoord + uDir * 8.5).rgb + texture2D(uMainSampler, outTexCoord - uDir * 8.5).rgb) * 0.045; gl_FragColor = vec4(c, 1.0); }` },
        { name: 'Grade', fragShader: `${FX_HEAD} uniform sampler2D uBloom; uniform float uTime; uniform float uHurt; uniform float uDay;
          float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
          void main(){ vec2 uv = outTexCoord, q = uv - 0.5; float d = dot(q, q);
            vec2 ca = q * d * (0.004 + uHurt * 0.06);
            vec3 c = texture2D(uMainSampler, uv).rgb; c.r = texture2D(uMainSampler, uv + ca).r; c.b = texture2D(uMainSampler, uv - ca).b;
            c += texture2D(uBloom, uv).rgb * mix(0.42, 0.1, uDay);
            float l = dot(c, vec3(0.3, 0.55, 0.15));
            c = mix(vec3(l), c, mix(0.86, 1.1, uDay));
            c += mix(vec3(0.0, 0.006, 0.028), vec3(0.022, 0.008, -0.012), smoothstep(0.1, 0.8, l)) * smoothstep(0.0, 0.12, l);
            c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);
            c *= 1.0 - d * mix(1.25, 0.5, uDay); c = mix(c, vec3(0.55, 0.02, 0.06), uHurt * d * 1.5);
            c += (rnd(uv * 900.0 + fract(uTime)) - 0.5) * 0.016;
            gl_FragColor = vec4(c, 1.0); }` },
      ],
    });
    this.hurt = this.day = 0;
  }
  onDraw(src) {
    const [bright, blur, grade] = this.shaders, a = this.renderTargets[1], b = this.renderTargets[2], gl = this.gl;
    this.set2f('uPx', 1 / src.width, 1 / src.height, bright); this.bindAndDraw(src, a, true, false, bright);
    for (let i = 0; i < 2; i++) {
      this.set2f('uDir', (1 + i * 1.6) / a.width, 0, blur); this.bindAndDraw(a, b, true, false, blur);
      this.set2f('uDir', 0, (1 + i * 1.6) / a.height, blur); this.bindAndDraw(b, a, true, false, blur);
    }
    this.set1f('uTime', this.game.loop.time / 1000 % 10, grade); this.set1f('uHurt', this.hurt, grade); this.set1f('uDay', this.day, grade); this.set1i('uBloom', 1, grade);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, a.texture.webGLTexture); gl.activeTexture(gl.TEXTURE0);
    this.bindAndDraw(src, null, true, true, grade);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
  }
}

const Gfx = {
  fancy: !/[?&]lowfx/.test(location.search),
  install(game) {
    const p = game.renderer.pipelines;
    p.add('LitHD', new Phaser.Renderer.WebGL.Pipelines.LightPipeline({ game, name: 'LitHD', fragShader: LIT_FRAG }));
    p.addPostPipeline('GradeFX', GradeFX);
  },
  grade(scene, day) { const c = scene.cameras.main; c.resetPostPipeline(true); if (this.fancy) { c.setPostPipeline('GradeFX'); const f = this.get(scene); if (f) f.day = day ? 1 : 0; } },
  get(scene) { const r = scene.cameras.main.getPostPipeline('GradeFX'); return Array.isArray(r) ? r[0] : r; },
  hurt(scene, v) { const f = this.get(scene); if (f) { f.hurt = v; scene.tweens.add({ targets: f, hurt: 0, duration: 420 }); } },
  // drop the full-screen pass if the machine can't hold a smooth frame rate
  watch(scene, delta) {
    if (!this.fancy) return;
    this.slow = delta > 26 ? (this.slow || 0) + delta : Math.max(0, (this.slow || 0) - delta * 2);
    if (this.slow > 4000 && !/[?&]debug/.test(location.search)) { this.fancy = false; this.grade(scene); }
  },
};
