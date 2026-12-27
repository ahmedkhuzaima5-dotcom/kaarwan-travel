import { asset } from '@/lib/asset';

/**
 * The real Earth on one WebGL quad: NASA's Blue Marble by day, city lights by night,
 * drifting clouds, sunlit seas and a glowing atmosphere. The projection is the same
 * orthographic one the pins and flight arcs use, so everything on top lines up exactly.
 */
export interface EarthFrame {
  readonly cx: number;
  readonly cy: number;
  readonly radius: number;
  readonly yaw: number;
  readonly pitch: number;
  readonly timeSec: number;
}

export interface EarthRenderer {
  /** 0 until the pictures have arrived, then fades up to 1. */
  readonly draw: (frame: EarthFrame) => number;
  readonly resize: (width: number, height: number, scale: number) => void;
  readonly dispose: () => void;
}

const VERT = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uSize, uCenter, uRot;
uniform float uRadius, uTime, uReveal, uScale;
uniform sampler2D uDay, uLights, uClouds;
out vec4 color;

const vec3 SUN = normalize(vec3(-.76, .50, .385));
const vec3 GOLD = vec3(1., .70, .33);

vec3 toGlobe(vec3 v){
  float cp = cos(uRot.y), sp = sin(uRot.y), cy = cos(uRot.x), sy = sin(uRot.x);
  float y = v.y * cp + v.z * sp, z1 = v.z * cp - v.y * sp;
  return vec3(v.x * cy + z1 * sy, y, z1 * cy - v.x * sy);
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main(){
  vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uScale;
  vec2 p = vec2(px.x - uCenter.x, uCenter.y - px.y) / uRadius;
  float r2 = dot(p, p), r = sqrt(r2);
  vec2 sunDir = normalize(SUN.xy);

  // The sphere. z is kept above zero so the lookups stay smooth right up to the edge.
  vec3 n = vec3(p, sqrt(max(1. - r2, .0006)));
  vec3 g = toGlobe(normalize(n));
  vec2 uv = vec2(atan(g.x, g.z) / 6.28318531 + .5, .5 - asin(clamp(g.y, -1., 1.)) / 3.14159265);
  vec2 wrapped = vec2(fract(uv.x + .5), uv.y);
  vec2 dx = dFdx(uv), dy = dFdy(uv), wx = dFdx(wrapped), wy = dFdy(wrapped);
  if (abs(wx.x) + abs(wy.x) < abs(dx.x) + abs(dy.x)) { dx = wx; dy = wy; }
  vec3 day = textureGrad(uDay, uv, dx, dy).rgb;
  float lights = textureGrad(uLights, uv, dx, dy).r;
  float halo = textureGrad(uLights, uv, dx * 9., dy * 9.).r;
  vec2 cuv = uv + vec2(uTime * .00022, 0.);
  float cloud = smoothstep(.16, 1., textureGrad(uClouds, cuv, dx, dy).r);
  float shade = smoothstep(.16, 1., textureGrad(uClouds, cuv + vec2(-.0035, -.0035), dx, dy).r);

  float ndl = dot(n, SUN);
  float sun = smoothstep(-.10, .62, ndl);
  float dusk = smoothstep(-.20, .06, ndl) * (1. - smoothstep(.06, .46, ndl));

  // Seas keep their real depth, in our own Aegean blue. Land is the real picture, a little warmer.
  float sea = smoothstep(.0, .055, day.b - max(day.r, day.g * .86));
  float depth = smoothstep(.04, .56, day.b);
  vec3 water = mix(vec3(.012, .070, .115), vec3(.030, .315, .400), pow(depth, 1.3));
  vec3 land = pow(day, vec3(.98)) * vec3(1.14, 1.01, .84);
  vec3 ground = mix(land, water, sea);

  vec3 lit = ground * (.16 + 1.22 * sun) * mix(vec3(1.), vec3(1.05, 1., .93), sun);
  lit += ground * dusk * vec3(.62, .27, .08);
  lit *= 1. - .42 * shade * (1. - cloud) * sun;
  vec3 hv = normalize(SUN + vec3(0., 0., 1.));
  float gl = max(dot(n, hv), 0.);
  lit += sea * (1. - cloud) * (vec3(1., .86, .62) * pow(gl, 90.) * .62 + vec3(.30, .52, .56) * pow(gl, 9.) * .17) * sun;

  // Night: cities in gold, with a soft glow around the big ones.
  float night = 1. - smoothstep(-.16, .34, ndl);
  vec3 dark = ground * vec3(.10, .15, .21) + vec3(.004, .012, .020);
  vec3 col = mix(lit, dark, night);
  float city = smoothstep(.04, .62, lights);
  col += (GOLD * city * 1.95 + vec3(1., .93, .78) * pow(city, 4.) * .9 + GOLD * halo * 1.9) * (night * .96 + .04) * (1. - cloud * .55);

  vec3 white = mix(vec3(.10, .13, .17), vec3(1.06, 1.02, .96), sun) + dusk * vec3(.42, .20, .08);
  col = mix(col, white, cloud * .74);

  // Air: thin blue over the day side, amber where the sun goes down.
  float rim = pow(1. - n.z, 2.6);
  vec3 air = mix(vec3(.20, .62, .74), vec3(1., .62, .30), clamp(dusk * .85, 0., 1.));
  col += air * rim * (.10 + 1.15 * smoothstep(-.35, .55, ndl));
  col *= mix(1., .62, smoothstep(.72, 1., r) * (1. - sun) * .8);
  col = col / (1. + max(col - .82, 0.) * .55);

  // Outside: the halo of the atmosphere and the sun coming over the edge.
  float d = max(r - 1., 0.);
  float side = smoothstep(-.75, 1., dot(p / max(r, .001), sunDir));
  vec3 halo3 = vec3(.16, .56, .70) * exp(-d * 8.5) * (.07 + .66 * side);
  halo3 += vec3(.62, .92, .98) * exp(-d * 34.) * (.05 + .62 * side);
  vec2 q = p - sunDir * 1.006;
  float qq = dot(q, q);
  vec3 flare = vec3(1., .80, .50) * (.0066 / (qq + .0044)) + vec3(1., .58, .26) * exp(-qq * 7.) * .30;
  flare += vec3(1., .82, .56) * exp(-abs(q.y) * 95.) * exp(-abs(q.x) * 2.6) * .55;
  flare *= .90 + .10 * sin(uTime * .7);

  float px1 = 1.2 / (uRadius * uScale);
  float inside = 1. - smoothstep(1. - px1, 1. + px1, r);
  vec3 outer = halo3 + flare;
  vec2 e = min(gl_FragCoord.xy, uSize - gl_FragCoord.xy) / uSize;
  float edge = smoothstep(0., .16, e.x) * smoothstep(0., .16, e.y);
  outer *= edge;
  float oa = clamp(max(outer.r, max(outer.g, outer.b)), 0., 1.);
  vec3 inner = col + flare * smoothstep(.70, 1., r) * .5;
  vec4 c = mix(vec4(min(outer, vec3(1.)), oa), vec4(min(inner, vec3(1.)), 1.), inside);
  c.rgb += (hash(gl_FragCoord.xy) - .5) / 255. * c.a;
  color = c * uReveal;
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('No shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader failed');
  }
  return shader;
}

async function loadPicture(path: string): Promise<ImageBitmap | HTMLImageElement> {
  const img = new Image();
  img.decoding = 'async';
  img.src = asset(path);
  await img.decode();
  return img;
}

/** Returns null where WebGL2 is missing; the drawn atlas then stays in view. */
export function createEarthRenderer(canvas: HTMLCanvasElement, small: boolean): EarthRenderer | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    powerPreference: 'high-performance',
  });
  if (!gl) return null;

  let program: WebGLProgram;
  try {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? 'Link failed');
    }
  } catch (err) {
    console.warn('[globe] falling back to the drawn atlas:', err);
    return null;
  }
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const at = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    size: at('uSize'),
    center: at('uCenter'),
    rot: at('uRot'),
    radius: at('uRadius'),
    time: at('uTime'),
    reveal: at('uReveal'),
    scale: at('uScale'),
  };

  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const big = !small && Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) >= 4096;
  let gone = false;
  let ready = false;
  let revealFrom = 0;
  let scale = 1;

  const upload = (unit: number, name: string, img: TexImageSource, single: boolean) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    if (single) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.uniform1i(at(name), unit);
  };

  Promise.all([
    loadPicture(big ? '/globe/earth-4096.webp' : '/globe/earth-2048.webp'),
    loadPicture('/globe/lights-3072.webp'),
    loadPicture('/globe/clouds-2048.webp'),
  ])
    .then(([day, lights, clouds]) => {
      if (gone) return;
      upload(0, 'uDay', day, false);
      upload(1, 'uLights', lights, true);
      upload(2, 'uClouds', clouds, true);
      ready = true;
    })
    .catch((err: unknown) => console.warn('[globe] pictures did not load, the drawn atlas stays:', err));

  const onLost = (e: Event) => {
    e.preventDefault();
    ready = false;
  };
  canvas.addEventListener('webglcontextlost', onLost);

  return {
    resize(width, height, nextScale) {
      scale = nextScale;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(f) {
      if (!ready || gone) return 0;
      const now = performance.now();
      if (!revealFrom) revealFrom = now;
      const reveal = Math.min(1, (now - revealFrom) / 900);
      gl.uniform2f(u.size, canvas.width, canvas.height);
      gl.uniform2f(u.center, f.cx, f.cy);
      gl.uniform2f(u.rot, f.yaw, f.pitch);
      gl.uniform1f(u.radius, f.radius);
      gl.uniform1f(u.time, f.timeSec);
      gl.uniform1f(u.reveal, reveal);
      gl.uniform1f(u.scale, scale);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return reveal;
    },
    dispose() {
      gone = true;
      canvas.removeEventListener('webglcontextlost', onLost);
    },
  };
}
