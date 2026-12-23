// Draws the live weather behind (and a little in front of) the clock.
//   sky    WebGL   (or a plain canvas where WebGL is blocked) gradient, sun/moon/stars, volumetric clouds, fog, lightning inside the clouds
//   back   canvas  rain or snow falling behind the clock, lightning bolts
//   front  canvas  what reaches the clock: splashes, settled snow, a few near flakes, low mist
// Everything stops while the tab is hidden, and holds one still frame with reduced motion.
import { moonPhase, screenWind } from "./weather-data.mjs?v=1.3.6";

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => a.map((value, i) => mix(value, b[i], t));
const random = (min, max) => min + Math.random() * (max - min);

const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAGMENT = `
precision highp float;
uniform vec2 uRes; uniform float uTime, uDrift;
uniform sampler2D uNoise;
uniform vec3 uZenith, uHorizon, uLit, uShade, uFogColor, uSunColor;
uniform float uCover, uDense, uFog, uStars, uSunPower, uMoon, uMoonPhase, uSky, uMix;
uniform vec2 uSun; uniform vec3 uFlash;

float noise(vec3 x){
  vec3 p=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  vec2 t=texture2D(uNoise,(p.xy+vec2(37.,239.)*p.z+f.xy+.5)/256.).rg;
  return mix(t.x,t.y,f.z);
}
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }

// Cloud thickness at a point in the slab (y runs 0 at the flat base to 1 at the tops).
float cloud(vec3 p, float h, bool fine){
  vec3 q=p*vec3(1.,1.35,1.)+vec3(uDrift,0.,uTime*.006);
  float big=noise(q*.42+7.);
  float n=.5*noise(q); q=q*2.03+vec3(0.,uTime*.012,3.1);
  n+=.25*noise(q); q=q*2.02+1.7;
  n+=.125*noise(q);
  if(fine){ q=q*2.04+vec3(uTime*.02,0.,0.); n+=.0625*noise(q); q*=2.1; n+=.04*noise(q); } else n+=.05;
  float shape=n*.78+big*.36;
  float edge=mix(.80,.335,uCover);
  float round=smoothstep(0.,.14,h)*(1.-smoothstep(.35,1.,h)*mix(.42,.12,uCover));
  return clamp((shape-edge)*3.4,0.,1.)*round-(1.-round)*.16;
}

void main(){
  vec2 uv=gl_FragCoord.xy/uRes; float aspect=uRes.x/uRes.y;
  vec2 sp=vec2(uv.x*aspect,uv.y);
  float rise=pow(clamp(uv.y,0.,1.),.75);
  vec3 col=mix(uHorizon,uZenith,rise);
  float alpha=uSky;

  // Stars: one per cell at most, twinkling at their own pace.
  if(uStars>.01){
    vec2 g=sp*46.; vec2 id=floor(g); float h=hash(id);
    if(h>.80){
      vec2 c=vec2(hash(id+3.1),hash(id+7.7))*.7+.15;
      float d=length(fract(g)-c), size=mix(.045,.10,pow(hash(id+1.3),6.));
      float tw=.72+.28*sin(uTime*(.5+h*1.7)+h*90.);
      float s=smoothstep(size,0.,d)*mix(.35,1.,hash(id+5.5))*tw*uStars*smoothstep(0.,.3,uv.y)*1.5;
      col+=vec3(.82,.88,1.)*s*1.5; alpha=max(alpha,s);
    }
  }

  // Sun or moon.
  vec2 toSun=sp-vec2(uSun.x*aspect,uSun.y); float ds=length(toSun);
  float halo=exp(-ds*3.2)*.42+exp(-ds*12.)*.75;
  col+=uSunColor*halo*uSunPower;
  col=mix(col,vec3(1.,.97,.9),smoothstep(.052,.012,ds)*uSunPower);
  alpha=max(alpha,halo*uSunPower);
  if(uMoon>.01){
    float r=.034, a=smoothstep(r,r-.0025,ds);
    if(a>0.){
      vec2 n=toSun/r; float z=sqrt(max(0.,1.-dot(n,n)));
      float ph=uMoonPhase*6.28318;
      float lit=smoothstep(-.08,.16,dot(vec3(n,z),vec3(sin(ph),0.,-cos(ph))));
      float seas=.80+.28*noise(vec3(n*2.2+4.,3.));
      col=mix(col,mix(uZenith*1.5+.02,vec3(.90,.92,.96)*seas,lit),a*uMoon);
      alpha=max(alpha,a*uMoon);
    }
    float full=.5-.5*cos(uMoonPhase*6.28318);
    col+=vec3(.42,.52,.72)*exp(-ds*7.)*.30*uMoon*(.25+.75*full);
  }

  // Clouds: walk a ray up through a slab of cloud overhead.
  float covered=0.; vec3 light=vec3(0.);
  if(uCover>.02){
    vec3 rd=vec3((uv.x-.5)*aspect*1.05,uv.y*.80+.17,1.);
    vec3 sunDir=normalize(vec3((uSun.x-.5)*1.4,.75,.35));
    float base=1.7, thick=1.25;
    float t0=base/rd.y, dt=(thick/rd.y)/18.;
    float haze=exp(-max(0.,t0-2.6)*.17);
    float t=t0+dt*hash(gl_FragCoord.xy)*.65;
    for(int i=0;i<18;i++){
      if(covered>.97) break;
      vec3 p=rd*t; float h=(p.y-base)/thick;
      float d=cloud(p,h,true);
      if(d>.012){
        float toward=cloud(p+sunDir*.42,clamp(h+.26,0.,1.),false);
        float open=clamp((d-toward)*.9+.42+h*.42-uDense*.20,0.,1.);
        vec3 c=mix(uShade,uLit,open*open*(3.-2.*open));
        c+=uSunColor*exp(-ds*4.5)*uSunPower*.35*(1.-d);
        // Lightning lights the cloud from the inside, around the strike.
        float fl=length(sp-vec2(uFlash.x*aspect,uFlash.y));
        c+=vec3(.62,.70,.95)*uFlash.z*exp(-fl*2.6)*(.45+d*.9);
        float a=1.-exp(-d*dt*mix(3.2,7.5,uDense));
        a*=haze;
        light+=c*a*(1.-covered); covered+=a*(1.-covered);
      }
      t+=dt;
    }
    col=col*(1.-covered)+light;
    alpha=max(alpha,covered);
  }
  col+=vec3(.35,.42,.6)*uFlash.z*.10;

  // Fog: slow, layered, thicker toward the ground.
  if(uFog>.01){
    vec3 f=vec3(sp.x*1.15+uDrift*.55,sp.y*2.7,uTime*.018);
    float n=.55*noise(f)+.3*noise(f*2.1+vec3(uDrift*.4,0.,4.))+.15*noise(f*4.3);
    float bank=smoothstep(1.05,-.1,uv.y+(n-.5)*.75);
    float a=clamp(uFog*(bank*1.05+.30*n)*smoothstep(-.1,.75,n+bank*.6),0.,.97);
    col=mix(col,uFogColor*(.86+.28*n),a); alpha=max(alpha,a);
  }
  // Fine grain hides banding in the soft gradients.
  col+=(hash(gl_FragCoord.xy+.5)-.5)*.010;
  alpha=clamp(alpha*uMix,0.,1.);
  gl_FragColor=vec4(clamp(col,0.,1.)*alpha,alpha);
}`;

/** Colors and amounts for a weather description. Numbers only, so scenes can ease into each other. */
const brightness = ([r, g, b]) => r * 0.3 + g * 0.59 + b * 0.11;
const fromHex = hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255);

export function sceneFor(weather, { strong = false, overlay = false, base = ["#212121"] } = {}) {
  const { kind, intensity, cover, sky } = weather;
  const day = sky.daylight, glow = sky.glow * (1 - cover * 0.75);
  const wet = ["rain", "drizzle", "sleet"].includes(kind), storm = kind === "storm", snow = kind === "snow";
  const gloom = storm ? 1 : wet ? 0.35 + intensity * 0.35 : snow ? 0.12 : kind === "overcast" ? 0.12 : 0;
  const gray = clamp((cover - 0.35) / 0.55);

  let zenith = mix3([0.020, 0.032, 0.075], [0.135, 0.285, 0.475], day);
  let horizon = mix3([0.070, 0.098, 0.165], [0.455, 0.610, 0.735], day);
  zenith = mix3(zenith, mix3([0.045, 0.053, 0.072], [0.300, 0.345, 0.395], day), gray);
  horizon = mix3(horizon, mix3([0.095, 0.108, 0.135], [0.520, 0.565, 0.605], day), gray);
  horizon = mix3(horizon, [0.86, 0.47, 0.30], glow * 0.62);
  zenith = mix3(zenith, [0.24, 0.20, 0.36], glow * 0.35);
  let lit = mix3([0.215, 0.245, 0.315], [0.935, 0.950, 0.965], day);
  let shade = mix3([0.052, 0.062, 0.088], [0.405, 0.460, 0.525], day);
  lit = mix3(lit, [1.0, 0.74, 0.58], glow * 0.6);
  shade = mix3(shade, [0.36, 0.27, 0.36], glow * 0.45);
  // Rain and storm skies go darker and bluer, but keep bright edges so the clouds still have shape.
  const tint = (color, amount) => color.map((value, i) => value * (1 - gloom * amount) * [1 - gloom * 0.12, 1 - gloom * 0.03, 1 + gloom * 0.07][i]);
  zenith = tint(zenith, 0.5); horizon = tint(horizon, 0.42); lit = tint(lit, 0.30); shade = tint(shade, 0.62);

  // Sun crosses left to right by day, the moon does the same by night.
  const p = clamp(sky.progress);
  const sun = [mix(0.12, 0.88, p), mix(0.30, 0.86, Math.sin(p * Math.PI))];
  const clearSky = clamp(1 - Math.max(0, cover - 0.3) * 1.5) * (kind === "fog" ? 0.25 : 1);
  const wind = screenWind(weather.windMph, weather.windFrom);
  const opacity = (strong ? 0.94 : 0.66) * (overlay ? 0.7 : 1);
  // How light the finished sky looks once it's laid over the page's own color.
  const under = base.reduce((sum, hex) => sum + brightness(fromHex(hex)), 0) / base.length;
  const looks = mix(under, brightness(mix3(zenith, horizon, 0.6)) * 0.6 + brightness(mix3(shade, lit, 0.5)) * 0.4, opacity);
  return {
    // Share of raindrops drawn dark: all on a light sky, none on a dark one, half over a photo or webpage.
    dark: overlay ? 0.5 : clamp((looks - 0.44) / 0.06),
    zenith, horizon, lit, shade, sun,
    fogColor: mix3([0.17, 0.19, 0.225], [0.78, 0.81, 0.83], day),
    sunColor: mix3([1.0, 0.86, 0.62], [1.0, 0.60, 0.34], glow),
    cover: kind === "clear" && cover < 0.05 ? 0 : clamp(cover), dense: clamp(gray * 0.55 + gloom * 0.45),
    mist: kind === "fog" ? mix(0.5, 1, intensity) : 0,
    fog: kind === "fog" ? mix(0.6, 1, intensity) : wet || snow || storm ? 0.10 + intensity * 0.22 : 0,
    stars: (1 - day) ** 2 * clearSky,
    sunPower: sky.isDay ? clearSky * mix(0.5, 1, day) : 0,
    moon: sky.isDay ? 0 : clearSky, phase: moonPhase(),
    sky: overlay ? 0 : 1, mix: opacity,
    wind, rain: kind === "drizzle" ? intensity * 0.7 : wet ? (kind === "sleet" ? intensity * 0.6 : intensity) : storm ? Math.max(0.65, intensity) : 0,
    fine: kind === "drizzle" ? 1 : 0,
    snow: snow ? intensity : kind === "sleet" ? 0.15 : 0, settle: snow ? 1 : 0,
    storm: storm ? 1 : 0, strength: strong ? 1 : 0.68, light: mix(0.55, 1, day)
  };
}

const compile = (gl, type, source) => {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source); gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || "Shader failed to compile.");
  return shader;
};

function createSky(canvas) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "low-power", preserveDrawingBuffer: false });
  if (!gl) return null;
  const uniforms = {};
  let program;
  function setup() {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "Sky failed to link.");
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const slot = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, 2, gl.FLOAT, false, 0, 0);
    // Noise tile. Green repeats red shifted by one depth step, so one lookup gives two depths.
    // Seeded, so every new tab opens on the same sky instead of a random one.
    const size = 256, red = new Uint8Array(size * size), data = new Uint8Array(size * size * 4);
    let seed = 20261223;
    for (let i = 0; i < red.length; i++) { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 1013904223 | 0; red[i] = (seed >>> 11) & 255; }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      data[i] = red[y * size + x];
      data[i + 1] = red[((y + 239) % size) * size + (x + 37) % size];
      data[i + 3] = 255;
    }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    for (const name of ["Res", "Time", "Drift", "Zenith", "Horizon", "Lit", "Shade", "FogColor", "SunColor", "Cover", "Dense", "Fog", "Stars", "SunPower", "Moon", "MoonPhase", "Sky", "Mix", "Sun", "Flash"]) uniforms[name] = gl.getUniformLocation(program, `u${name}`);
  }
  setup();
  let lost = false;
  canvas.addEventListener("webglcontextlost", event => { event.preventDefault(); lost = true; });
  canvas.addEventListener("webglcontextrestored", () => { setup(); lost = false; });
  return {
    resize(width, height) { canvas.width = Math.max(1, Math.round(width)); canvas.height = Math.max(1, Math.round(height)); },
    draw(s, time, drift, flash) {
      if (lost) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniforms.Res, canvas.width, canvas.height);
      gl.uniform1f(uniforms.Time, time); gl.uniform1f(uniforms.Drift, drift);
      for (const [name, value] of [["Zenith", s.zenith], ["Horizon", s.horizon], ["Lit", s.lit], ["Shade", s.shade], ["FogColor", s.fogColor], ["SunColor", s.sunColor], ["Flash", flash]]) gl.uniform3f(uniforms[name], ...value);
      gl.uniform2f(uniforms.Sun, ...s.sun);
      for (const [name, value] of [["Cover", s.cover], ["Dense", s.dense], ["Fog", s.fog], ["Stars", s.stars], ["SunPower", s.sunPower], ["Moon", s.moon], ["MoonPhase", s.phase], ["Sky", s.sky], ["Mix", s.mix]]) gl.uniform1f(uniforms[name], value);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
}

/**
 * The same sky without WebGL, for computers where it's blocked or missing.
 * A small picture is worked out on the processor twice a second and stretched to fit.
 */
function createPlainSky(canvas) {
  const ctx = canvas.getContext("2d"), W = 208, H = 117;
  const small = document.createElement("canvas"); small.width = W; small.height = H;
  const smallCtx = small.getContext("2d"), image = smallCtx.createImageData(W, H), px = image.data;
  const table = new Float32Array(65536);
  let seed = 20261223;
  for (let i = 0; i < table.length; i++) { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 1013904223 | 0; table[i] = ((seed >>> 11) & 255) / 255; }
  const at = (x, y, z) => table[((y + z * 239) & 255) << 8 | ((x + z * 37) & 255)];
  const noise = (x, y, z) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    let fx = x - ix, fy = y - iy, fz = z - iz;
    fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy); fz *= fz * (3 - 2 * fz);
    const layer = k => mix(mix(at(ix, iy, k), at(ix + 1, iy, k), fx), mix(at(ix, iy + 1, k), at(ix + 1, iy + 1, k), fx), fy);
    return mix(layer(iz), layer(iz + 1), fz);
  };
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const stars = Array.from({ length: 170 }, (_, i) => ({ x: (i * 0.61803) % 1, y: ((i * i * 0.137 + i * 0.317) % 1) * 0.8, size: 0.4 + (i * 0.733 % 1) ** 4 * 0.9, light: 0.25 + (i * 0.419 % 1) * 0.6 }));
  const rgba = (color, alpha) => `rgba(${color.map(value => Math.round(clamp(value) * 255))},${alpha})`;

  function density(x, y, z, h, cover, drift, fine) {
    x += drift; y *= 1.35;
    let n = 0.5 * noise(x, y, z) + 0.25 * noise(x * 2.03, y * 2.03, z * 2.03 + 3.1) + 0.125 * noise(x * 4.1 + 1.7, y * 4.1 + 1.7, z * 4.1 + 7.9);
    n += fine ? 0.09 * noise(x * 8.3, y * 8.3, z * 8.3) : 0.045;
    const shape = n * 0.78 + noise(x * 0.42 + 7, y * 0.42 + 7, z * 0.42 + 7) * 0.36;
    const round = smooth(0, 0.14, h) * (1 - smooth(0.35, 1, h) * mix(0.42, 0.12, cover));
    return clamp((shape - mix(0.80, 0.335, cover)) * 3.4) * round - (1 - round) * 0.16;
  }
  return {
    slow: true,
    resize() { canvas.width = Math.round(innerWidth); canvas.height = Math.round(innerHeight); },
    draw(s, time, drift, flash) {
      const aspect = canvas.width / canvas.height, sx = s.sun[0] * aspect, sy = s.sun[1];
      for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) {
        const u = (k + 0.5) / W, v = 1 - (j + 0.5) / H, rise = v ** 0.75;
        let r = mix(s.horizon[0], s.zenith[0], rise), g = mix(s.horizon[1], s.zenith[1], rise), b = mix(s.horizon[2], s.zenith[2], rise), alpha = s.sky;
        const ds = Math.hypot(u * aspect - sx, v - sy), halo = (Math.exp(-ds * 3.2) * 0.42 + Math.exp(-ds * 12) * 0.75) * s.sunPower;
        r += s.sunColor[0] * halo; g += s.sunColor[1] * halo; b += s.sunColor[2] * halo; alpha = Math.max(alpha, halo);
        if (s.cover > 0.02) {
          const ry = v * 0.8 + 0.17, rx = (u - 0.5) * aspect * 1.05, t0 = 1.7 / ry, dt = 1.25 / ry / 6, haze = Math.exp(-Math.max(0, t0 - 2.6) * 0.17);
          const glow = Math.hypot(u * aspect - flash[0] * aspect, v - flash[1]), bolt = flash[2] * Math.exp(-glow * 2.6);
          let covered = 0, lr = 0, lg = 0, lb = 0;
          for (let n = 0, t = t0 + dt * 0.4; n < 6 && covered < 0.97; n++, t += dt) {
            const y = ry * t, h = (y - 1.7) / 1.25, d = density(rx * t, y, t, h, s.cover, drift, true);
            if (d <= 0.012) continue;
            const toward = density(rx * t + (s.sun[0] - 0.5) * 0.6, y + 0.32, t + 0.15, Math.min(1, h + 0.26), s.cover, drift, false);
            let open = clamp((d - toward) * 0.9 + 0.42 + h * 0.42 - s.dense * 0.2); open *= open * (3 - 2 * open);
            const a = (1 - Math.exp(-d * dt * mix(3.2, 7.5, s.dense))) * haze * (1 - covered), spark = bolt * (0.45 + d * 0.9);
            lr += (mix(s.shade[0], s.lit[0], open) + spark * 0.62) * a; lg += (mix(s.shade[1], s.lit[1], open) + spark * 0.7) * a; lb += (mix(s.shade[2], s.lit[2], open) + spark * 0.95) * a;
            covered += a;
          }
          r = r * (1 - covered) + lr; g = g * (1 - covered) + lg; b = b * (1 - covered) + lb; alpha = Math.max(alpha, covered);
        }
        if (s.fog > 0.01) {
          const x = u * aspect * 1.15 + drift * 0.55, y = v * 2.7, z = time * 0.018;
          const n = 0.6 * noise(x, y, z) + 0.4 * noise(x * 2.1, y * 2.1, z + 4), bank = 1 - smooth(-0.1, 1.05, v + (n - 0.5) * 0.75);
          const a = clamp(s.fog * (bank * 1.05 + 0.3 * n) * smooth(-0.1, 0.75, n + bank * 0.6), 0, 0.97), tone = 0.86 + 0.28 * n;
          r = mix(r, s.fogColor[0] * tone, a); g = mix(g, s.fogColor[1] * tone, a); b = mix(b, s.fogColor[2] * tone, a); alpha = Math.max(alpha, a);
        }
        px[i] = r * 255; px[i + 1] = g * 255; px[i + 2] = b * 255; px[i + 3] = clamp(alpha * s.mix) * 255;
      }
      smallCtx.putImageData(image, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingQuality = "high"; ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
      const w = canvas.width, h = canvas.height;
      if (s.stars > 0.01) for (const star of stars) {
        ctx.globalAlpha = star.light * s.stars * s.mix; ctx.fillStyle = "#dbe5ff";
        ctx.beginPath(); ctx.arc(star.x * w, star.y * h, star.size, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (s.moon > 0.01) {
        const x = s.sun[0] * w, y = (1 - s.sun[1]) * h, r = h * 0.034, glow = ctx.createRadialGradient(x, y, r, x, y, r * 6), power = s.moon * s.mix;
        glow.addColorStop(0, `rgba(130,160,220,${0.2 * power})`); glow.addColorStop(1, "rgba(130,160,220,0)");
        ctx.fillStyle = glow; ctx.fillRect(x - r * 6, y - r * 6, r * 12, r * 12);
        ctx.fillStyle = rgba(s.zenith.map(value => value * 1.5 + 0.02), power); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
        // Lit part: half a disc on the bright side, finished by the curved edge of the shadow.
        const waxing = s.phase < 0.5, edge = Math.cos(s.phase * Math.PI * 2) * r;
        ctx.fillStyle = `rgba(222,227,236,${power})`; ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, !waxing);
        ctx.ellipse(x, y, Math.abs(edge), r, 0, Math.PI / 2, -Math.PI / 2, (edge > 0) === waxing); ctx.fill();
      }
    }
  };
}

function sprite(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  paint(canvas.getContext("2d"), width, height);
  return canvas;
}
function radial(ctx, size, stops) {
  const fill = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, color] of stops) fill.addColorStop(at, color);
  ctx.fillStyle = fill; ctx.fillRect(0, 0, size, size);
}

/**
 * surfaces() returns the shapes weather can land on, in CSS pixels:
 *   { type: "circle", x, y, r } or { type: "rect", x, y, w, h, radius }
 */
export function createWeatherScene({ skyCanvas, backCanvas, frontCanvas, surfaces }) {
  const back = backCanvas.getContext("2d"), front = frontCanvas.getContext("2d");
  let sky = null;
  try { sky = createSky(skyCanvas); } catch (error) { console.warn("WebGL sky failed; using the plain sky.", error); }
  if (!sky && !skyCanvas.getContext("webgl")) sky = createPlainSky(skyCanvas);
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  const makeStreak = (tail, body, head) => sprite(4, 64, (ctx, w, h) => {
    const fill = ctx.createLinearGradient(0, 0, 0, h);
    fill.addColorStop(0, tail); fill.addColorStop(0.7, body); fill.addColorStop(1, head);
    ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w, h - 2); ctx.arc(w / 2, h - 2, w / 2, 0, Math.PI); ctx.closePath(); ctx.fill();
  });
  const streak = makeStreak("rgba(196,214,230,0)", "rgba(204,221,235,.66)", "rgba(232,242,250,1)");
  const darkStreak = makeStreak("rgba(52,76,102,0)", "rgba(46,70,96,.72)", "rgba(30,50,74,1)");
  const flake = sprite(48, 48, ctx => radial(ctx, 48, [[0, "rgba(255,255,255,1)"], [0.35, "rgba(250,252,255,.92)"], [0.7, "rgba(238,245,252,.35)"], [1, "rgba(230,240,250,0)"]]));
  // Near flakes cross a pale clock face, so they carry a faint cool edge to stay visible.
  const nearFlake = sprite(64, 64, ctx => radial(ctx, 64, [[0, "rgba(255,255,255,.95)"], [0.38, "rgba(250,252,255,.8)"], [0.6, "rgba(168,188,208,.36)"], [1, "rgba(120,146,172,0)"]]));

  let width = 0, height = 0, ratio = 1, quality = 0.5;
  let target = null, scene = null, shapes = [];
  let raf = 0, lastFrame = 0, lastSky = 0, time = 0, drift = 0, slowFrames = 0, skyEvery = sky?.slow ? 500 : 64;
  let rain = [], snow = [], splashes = [], ripples = [], bolt = null, flash = null, nextStrike = 4, settled = 0;
  let shapesAt = 0, mistSprite = null, mistTone = "";

  function resize() {
    width = innerWidth; height = innerHeight; ratio = Math.min(devicePixelRatio || 1, 1.5);
    for (const canvas of [backCanvas, frontCanvas]) { canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio); }
    // Clouds are soft, so they're drawn small and stretched. That's most of the battery savings.
    const scale = Math.min(quality, 960 / width);
    sky?.resize(width * scale, height * scale);
    rain = []; snow = []; shapesAt = 0;
  }

  /** Height of the top edge of a shape at x, or null if x misses it. */
  function topAt(shape, x) {
    if (shape.type === "circle") {
      const dx = x - shape.x;
      return Math.abs(dx) < shape.r * 0.94 ? shape.y - Math.sqrt(shape.r ** 2 - dx ** 2) : null;
    }
    if (x < shape.x || x > shape.x + shape.w) return null;
    const inset = Math.max(0, shape.radius - Math.min(x - shape.x, shape.x + shape.w - x));
    return shape.y + shape.radius - Math.sqrt(Math.max(0, shape.radius ** 2 - inset ** 2));
  }
  function landingAt(x) {
    let best = null;
    for (const shape of shapes) { const y = topAt(shape, x); if (y !== null && y > 0 && (best === null || y < best)) best = y; }
    return best;
  }

  // ---- Ground mist: a few wide, soft banks sliding past the bottom of the clock ----
  const puffs = Array.from({ length: 16 }, (_, i) => ({ x: (i * 0.618) % 1, y: 0.74 + (i * 0.37 % 1) * 0.3, w: 0.34 + (i * 0.71 % 1) * 0.3, h: 0.13 + (i * 0.53 % 1) * 0.12, pace: 0.003 + (i * 0.29 % 1) * 0.006 }));
  function drawMist() {
    const tone = scene.fogColor.map(value => Math.round(value * 255));
    if (tone.join() !== mistTone) { mistTone = tone.join(); mistSprite = sprite(128, 128, ctx => radial(ctx, 128, [[0, `rgba(${mistTone},.55)`], [0.4, `rgba(${mistTone},.27)`], [0.75, `rgba(${mistTone},.06)`], [1, `rgba(${mistTone},0)`]])); }
    for (const puff of puffs) {
      const span = 1 + puff.w, x = (((puff.x + time * puff.pace * (scene.wind < 0 ? -1 : 1)) % span) + span) % span - puff.w;
      front.globalAlpha = scene.mist * scene.strength * (0.62 + 0.2 * Math.sin(time * 0.09 + puff.x * 20));
      front.drawImage(mistSprite, x * width, (puff.y - puff.h) * height, puff.w * width, puff.h * 2 * height);
    }
  }

  // ---- Rain ----
  function newDrop(drop = {}, anywhere = false) {
    drop.depth = Math.random(); drop.shade = Math.random();
    // "mid" drops share the clock's distance, so they break on it instead of passing behind.
    drop.mid = drop.depth > 0.72;
    drop.x = random(-0.3, 1.3) * width;
    drop.y = anywhere ? random(-0.1, 1) * height : random(-0.35, -0.02) * height;
    drop.end = drop.mid ? height * random(0.93, 1) : height + 40;
    return drop;
  }
  function drawRain(dt) {
    // Even light rain needs enough drops to read as rain at a glance.
    const wanted = Math.round((scene.fine ? 260 + scene.rain * 700 : 170 + scene.rain * 700) * clamp(scene.rain * 12) * clamp(width * height / 1.6e6, 0.35, 1.5));
    while (rain.length < wanted) rain.push(newDrop({}, true));
    if (rain.length > wanted) rain.length = wanted;
    const lean = scene.wind * 0.55;
    for (const drop of rain) {
      const near = 0.35 + drop.depth * 0.65;
      const speed = height * (scene.fine ? 0.55 : 1.05 + scene.rain * 0.35) * near;
      const before = drop.y;
      drop.y += speed * dt; drop.x += speed * lean * dt;
      let hit = null;
      if (drop.mid) { const top = landingAt(drop.x); if (top !== null && before <= top + 2 && drop.y >= top) hit = top; }
      if (hit !== null) {
        if (splashes.length < 90) for (let i = Math.random() < 0.5 ? 1 : 2; i--;) splashes.push({ x: drop.x, y: hit, vx: random(-34, 34) + lean * 30, vy: random(-75, -28), life: 1 });
        newDrop(drop); continue;
      }
      if (drop.y > drop.end) {
        if (drop.mid && ripples.length < 40) ripples.push({ x: drop.x, y: drop.end, life: 1, size: random(5, 13) });
        newDrop(drop); continue;
      }
      const length = (scene.fine ? 13 : 22 + scene.rain * 20) * (0.45 + near), thick = (scene.fine ? 1.35 : 1.6 + scene.rain * 0.35) * (0.45 + near * 0.75);
      const ctx = drop.mid ? front : back;
      const dark = drop.shade < scene.dark;
      ctx.globalAlpha = (0.34 + near * 0.5) * mix(0.8, 1.1, clamp((scene.strength - 0.68) / 0.32)) * mix(0.8, 1, scene.light) * (dark ? 0.92 : 1) * (scene.fine ? 0.85 : 1);
      ctx.setTransform(ratio, 0, lean * ratio, ratio, (drop.x - lean * drop.y) * ratio, 0);
      // A mid drop that's already beside or below the clock's edge must not paint over the face.
      if (drop.mid && landingAt(drop.x) !== null && drop.y > landingAt(drop.x)) { newDrop(drop); continue; }
      ctx.drawImage(dark ? darkStreak : streak, -thick / 2, drop.y - length, thick, length);
    }
    for (const ctx of [back, front]) ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  function drawSplashes(dt) {
    const ink = scene.dark > 0.5 ? "rgb(44,68,94)" : "rgb(214,228,240)";
    front.fillStyle = front.strokeStyle = ink; front.lineWidth = 0.9;
    splashes = splashes.filter(s => (s.life -= dt * 3.2) > 0);
    for (const s of splashes) {
      s.vy += 330 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      front.globalAlpha = s.life * 0.75 * scene.strength;
      front.beginPath(); front.arc(s.x, s.y, 0.95, 0, 7); front.fill();
    }
    ripples = ripples.filter(r => (r.life -= dt * 1.7) > 0);
    for (const r of ripples) {
      const grow = 1 - r.life;
      front.globalAlpha = r.life * 0.42 * scene.strength;
      front.beginPath(); front.ellipse(r.x, r.y, r.size * (0.25 + grow), r.size * (0.25 + grow) * 0.26, 0, 0, 7); front.stroke();
    }
  }

  // ---- Snow ----
  function newFlake(f = {}, anywhere = false) {
    f.depth = Math.random() ** 1.5;
    f.near = f.depth > 0.93; f.mid = !f.near && f.depth > 0.55;
    f.x = random(-0.25, 1.25) * width; f.y = anywhere ? random(-0.05, 1) * height : random(-0.12, -0.01) * height;
    f.size = f.near ? random(6, 11) : 1.7 + f.depth * 4.4;
    f.phase = random(0, 6.28); f.pace = random(0.35, 0.95); f.fall = random(0.8, 1.2);
    return f;
  }
  function drawSnow(dt) {
    const wanted = Math.round((60 + scene.snow * 620) * clamp(scene.snow * 12) * clamp(width * height / 1.6e6, 0.35, 1.5));
    while (snow.length < wanted) snow.push(newFlake({}, true));
    if (snow.length > wanted) snow.length = wanted;
    // Gusts: two slow waves, so the whole field breathes instead of sliding evenly.
    const gust = 1 + 0.45 * Math.sin(time * 0.23) + 0.3 * Math.sin(time * 0.61 + 1.7);
    for (const f of snow) {
      const near = 0.3 + f.depth * 0.7, before = f.y;
      f.y += (24 + scene.snow * 26) * (0.5 + near) * f.fall * dt * 1.25;
      f.x += (scene.wind * 190 * gust * near + Math.sin(time * f.pace + f.phase) * 13 * near) * dt;
      if (f.x > width * 1.28) f.x -= width * 1.55; else if (f.x < -width * 0.28) f.x += width * 1.55;
      if (f.mid) {
        const top = landingAt(f.x);
        if (top !== null && f.y >= top - 1) { if (before > top + 6) f.mid = false; else { newFlake(f); continue; } }
      }
      if (f.y > height + 10) { newFlake(f); continue; }
      const ctx = f.near || f.mid ? front : back;
      ctx.globalAlpha = (f.near ? 0.34 : 0.32 + near * 0.55) * scene.strength * mix(0.8, 1, scene.light) * 1.15;
      ctx.drawImage(f.near ? nearFlake : flake, f.x - f.size, f.y - f.size, f.size * 2, f.size * 2);
    }
  }
  const lumps = (x, scale) => 0.5 + 0.22 * Math.sin(x * 0.021 * scale + 1.3) + 0.16 * Math.sin(x * 0.047 * scale + 4.1) + 0.12 * Math.sin(x * 0.0093 * scale + 2.2);
  function snowFill(top, bottom) {
    const fill = front.createLinearGradient(0, top, 0, bottom), l = scene.light;
    const tone = (r, g, b) => `rgb(${r * l | 0},${g * l | 0},${b * l | 0})`;
    fill.addColorStop(0, tone(250, 252, 255)); fill.addColorStop(1, tone(196, 211, 226));
    return fill;
  }
  function drawSettledSnow() {
    if (settled < 0.02) return;
    front.globalAlpha = clamp(0.6 + scene.strength * 0.4);
    for (const shape of shapes) {
      const from = shape.type === "circle" ? shape.x - shape.r * 0.78 : shape.x + shape.radius * 0.25;
      const to = shape.type === "circle" ? shape.x + shape.r * 0.78 : shape.x + shape.w - shape.radius * 0.25;
      const deepest = Math.min(shape.type === "circle" ? shape.r * 0.10 : 20, 36) * settled;
      front.beginPath();
      const steps = 72, tops = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps, x = mix(from, to, u), y = topAt(shape, x) ?? shape.y;
        const taper = Math.sin(u * Math.PI) ** (shape.type === "circle" ? 1.15 : 0.32);
        tops.push([x, y, deepest * taper * (0.45 + 0.85 * lumps(x, 1.6))]);
      }
      tops.forEach(([x, y, h], i) => front[i ? "lineTo" : "moveTo"](x, y - h));
      for (const [x, y, h] of tops.reverse()) front.lineTo(x, y + Math.min(2.5, h * 0.25));
      front.closePath();
      const highest = Math.min(...tops.map(([, y]) => y));
      front.fillStyle = snowFill(highest - deepest, highest + deepest * (shape.type === "circle" ? 4 : 0.6)); front.fill();
    }
    // A low drift along the bottom of the window.
    const base = height * 0.034 * settled;
    front.beginPath(); front.moveTo(0, height + 2);
    for (let x = 0; x <= width + 12; x += 12) front.lineTo(x, height - base * (0.35 + 1.1 * lumps(x, 0.42)));
    front.lineTo(width + 12, height + 2); front.closePath();
    front.fillStyle = snowFill(height - base * 1.4, height + base * 0.4); front.globalAlpha *= 0.82; front.fill();
  }

  // ---- Lightning ----
  function strike() {
    const x = random(0.12, 0.88), y = random(0.62, 0.92);
    flash = { x, y, age: 0, power: random(0.65, 1) };
    // Most flashes stay inside the clouds. About a third throw a bolt.
    if (Math.random() < 0.36) {
      const branches = [];
      const grow = (px, py, angle, length, weight) => {
        const points = [[px, py]];
        while (length > 0) {
          const step = random(9, 24); length -= step;
          px += Math.sin(angle) * step + random(-9, 9); py += Math.cos(angle) * step;
          points.push([px, py]);
          if (weight > 0.6 && Math.random() < 0.1) grow(px, py, angle + random(0.4, 0.9) * (Math.random() < 0.5 ? -1 : 1), length * random(0.2, 0.45), weight * 0.45);
        }
        branches.push({ points, weight });
      };
      grow(x * width, (1 - y) * height * 0.9, random(-0.25, 0.25), height * random(0.42, 0.68), 1);
      bolt = { branches, age: 0 };
    }
  }
  function flashNow(dt) {
    if (scene.storm < 0.5) { flash = bolt = null; return [0, 0, 0]; }
    if ((nextStrike -= dt) <= 0) { strike(); nextStrike = random(7, 20); }
    if (!flash) return [0, 0, 0];
    flash.age += dt;
    // One bright pulse, one softer echo, then a slow fade. Never a strobe.
    const pulse = at => flash.age < at ? 0 : Math.exp(-(flash.age - at) * 7);
    const level = (pulse(0) + pulse(0.24) * 0.6) * flash.power * scene.strength;
    if (flash.age > 1.4) flash = null;
    return flash ? [flash.x, flash.y, level * 1.25] : [0, 0, 0];
  }
  function drawBolt(dt) {
    if (!bolt) return;
    bolt.age += dt;
    const fade = Math.exp(-bolt.age * 6.5);
    if (fade < 0.03) { bolt = null; return; }
    back.lineCap = back.lineJoin = "round";
    for (const [extra, color, alpha] of [[9, "rgb(150,175,240)", 0.10], [3.5, "rgb(185,205,255)", 0.24], [0, "rgb(240,245,255)", 0.9]]) {
      back.strokeStyle = color;
      for (const { points, weight } of bolt.branches) {
        back.globalAlpha = alpha * fade * scene.strength * weight; back.lineWidth = 1.7 * weight + extra * weight;
        back.beginPath(); points.forEach(([x, y], i) => back[i ? "lineTo" : "moveTo"](x, y)); back.stroke();
      }
    }
  }

  function ease(dt) {
    const t = 1 - Math.exp(-dt * 1.6);
    for (const [key, value] of Object.entries(target)) scene[key] = Array.isArray(value) ? mix3(scene[key], value, t) : mix(scene[key], value, t);
  }
  function drawFrame(dt, now) {
    if (now - shapesAt > 1000) { shapes = surfaces(); shapesAt = now; }
    for (const ctx of [back, front]) { ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, width, height); }
    const light = flashNow(dt);
    const active = light[2] > 0.01;
    // Clouds barely move, so 15 drawings a second is plenty (more during a lightning flash).
    if (now - lastSky > (active ? skyEvery / (sky?.slow ? 6 : 2) : skyEvery)) { sky?.draw(scene, time, drift, light); lastSky = now; }
    drawBolt(dt);
    if (scene.rain > 0.01) drawRain(dt); else rain.length = 0;
    if (splashes.length || ripples.length) drawSplashes(dt);
    if (scene.snow > 0.01) drawSnow(dt); else snow.length = 0;
    if (scene.mist > 0.01) drawMist();
    const depth = target.settle ? 0.45 + target.snow * 0.55 : 0;
    settled += clamp(depth - settled, -dt / 5, dt / 240);
    drawSettledSnow();
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const gap = (now - lastFrame) / 1000; lastFrame = now;
    // If this computer struggles, draw the clouds smaller.
    slowFrames = gap > 0.05 && gap < 1 ? slowFrames + 1 : Math.max(0, slowFrames - 0.5);
    if (slowFrames > 40 && quality > 0.22) { quality *= 0.7; slowFrames = 0; sky?.resize(width * Math.min(quality, 960 / width), height * Math.min(quality, 960 / width)); }
    // Still slow at the smallest size (no graphics chip, or a remote desktop): draw them less often too.
    else if (slowFrames > 40 && skyEvery < 1000) { skyEvery *= 2; slowFrames = 0; }
    const dt = Math.min(gap, 0.05);
    time += dt; drift += dt * (0.010 + scene.wind * 0.075) * -1;
    ease(dt); drawFrame(dt, now);
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  function start() {
    stop();
    if (!target || document.hidden) return;
    if (still.matches) {
      scene = structuredClone(target); shapesAt = lastSky = 0; settled = target.settle ? 0.5 + target.snow * 0.4 : 0;
      drawFrame(0, performance.now() + 5000);
      return;
    }
    lastFrame = performance.now(); raf = requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", start);
  still.addEventListener("change", start);
  addEventListener("resize", () => { resize(); start(); });
  resize();

  return {
    /** Shows a weather description, or clears everything when given null. */
    set(weather, options) {
      for (const canvas of [skyCanvas, backCanvas, frontCanvas]) canvas.hidden = !weather;
      if (!weather) { target = scene = null; rain = []; snow = []; settled = 0; stop(); return; }
      const next = sceneFor(weather, options);
      const first = !scene, wasSnowing = target?.settle;
      target = next; shapesAt = 0;
      if (first) { scene = structuredClone(next); time = 40 + (Date.now() / 1000) % 600; drift = -(Date.now() / 1000 % 6000) * 0.012; }
      // It has usually been snowing a while before this tab opened, so start with some on the ground.
      if (next.settle && !wasSnowing) settled = Math.max(settled, 0.3 + next.snow * 0.35);
      if (still.matches || !raf) start();
    },
    strike: () => { nextStrike = 0; },
    remeasure: () => { shapesAt = 0; }
  };
}
