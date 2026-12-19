'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { turn, watchHands } from '../lib/showcase-motion';
import { initialLevels, ShowcaseFaders, ShowcaseWheel } from './showcase-controls';

const motifs = ['wheel', 'watch', 'audio', 'docs'] as const;

const vertex = `
attribute vec2 p;
void main() { gl_Position = vec4(p,0.,1.); }
`;

const fragment = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 size;
uniform float kind, time, rotation;
uniform vec3 hands;
uniform float watchLight;
uniform float levels[6];
#define PI 3.14159265
float ink(float d, float w) { return 1. - smoothstep(w, w + .006, abs(d)); }
float disk(float d) { return 1. - smoothstep(0., .006, d); }
float box(vec2 p, vec2 b) { vec2 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x,q.y),0.); }
vec3 gold(float reflection) {
  vec3 dark = vec3(.21,.105,.046);
  vec3 warm = vec3(.73,.49,.24);
  vec3 champagne = vec3(1.,.93,.72);
  float t = clamp(reflection,0.,1.);
  return mix(mix(dark,warm,smoothstep(.02,.58,t)),champagne,smoothstep(.52,1.,t));
}
float squared(float v) { return v*v; }
float roundedBox(vec2 p, vec2 b, float radius) {
  return box(p,b-vec2(radius))-radius;
}
vec3 polishedHand(vec3 base, vec2 p, float angle, float reach, float tail, float width) {
  vec2 axis = vec2(sin(angle),cos(angle));
  vec2 local = vec2(dot(p,axis),dot(p,vec2(-axis.y,axis.x)));
  float taper = mix(1.,.35,smoothstep(reach*.68,reach,local.x));
  float silhouette = disk(box(local-vec2((reach-tail)*.5,0.),vec2((reach+tail)*.5,width*taper)));
  float bevel = .18 + .7*smoothstep(-.17,.21,local.y/(width*taper));
  bevel += .13*pow(max(0.,cos(angle-watchLight-.63)),12.);
  return mix(base,gold(bevel),silhouette);
}
float segment(vec2 p, vec2 a, vec2 b) {
  vec2 path=b-a;
  return length(p-a-path*clamp(dot(p-a,path)/dot(path,path),0.,1.));
}
vec3 documentPlate(vec3 base, vec2 p, vec2 extent, vec3 low, vec3 high) {
  float signedSurface=roundedBox(p,extent,.022);
  float shadow=roundedBox(p+vec2(-.007,.014),extent,.022);
  base *= 1.-.30*exp(-max(0.,shadow)*49.);
  float glaze=smoothstep(-extent.y,extent.y,p.y);
  vec3 face=mix(low,high,glaze);
  vec3 c=mix(base,face,disk(signedSurface));
  return mix(c,mix(high,vec3(.82,.73,.91),.55),ink(signedSurface,.0005)*(.32+glaze*.38));
}
void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec2 p = (uv-vec2(.5,.58)) * size / min(size.x,size.y);
  float r = length(p), a = atan(p.y,p.x);
  float light = max(0., 1. - length((uv-vec2(.62,.76))*vec2(1.,.9)));
  float grain = fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*4378.55)*.028;
  vec3 c;
  if (kind < .5) {
    c = mix(vec3(.045,.068,.13),vec3(.24,.32,.54),light*light);
    float dial = disk(r-.285);
    c = mix(c, mix(vec3(.14,.19,.32),vec3(.66,.74,.89),.46+.33*sin(a+rotation)), dial);
    c = mix(c, vec3(.085,.119,.215), disk(r-.185));
    c += vec3(.62,.74,.99)*(ink(r-.279,.004)+.5*ink(r-.186,.003));
    c += vec3(.49,.57,.77)*step(.968,cos((a+rotation)*36.))*smoothstep(.21,.22,r)*(1.-smoothstep(.243,.25,r));
    float sweep = step(.88, cos(a+rotation+1.57)) * ink(r-.269,.009);
    c += vec3(.52,.65,.88)*sweep;
  } else if (kind < 1.5) {
    // Soft studio light on the backing, then the shadow under the raised case.
    float studio = exp(-2.4*length((uv-vec2(.27,.81))*vec2(1.,.77)));
    c = mix(vec3(.055,.043,.039),vec3(.30,.225,.157),studio);
    float caseShadow = exp(-dot(p-vec2(.024,-.048),p-vec2(.024,-.048))*11.);
    c *= 1.-.48*caseShadow;
    // A polished sidewall and grooved crown, not a flat stroke.
    vec2 lug = vec2(abs(p.x)-.111,abs(p.y)-.266);
    lug.x += lug.y*.23;
    float lugStep = disk(roundedBox(lug,vec2(.037,.055),.015));
    float lugFace = .31 + .36*smoothstep(-.032,.023,lug.x) + .28*pow(max(0.,cos(lug.y*36.-.25)),9.);
    c = mix(c,gold(lugFace),lugStep*.95);
    float crownStem = disk(roundedBox(p-vec2(.3,0.),vec2(.021,.013),.004));
    c = mix(c,gold(.40+.35*smoothstep(-.01,.014,p.y)),crownStem);
    vec2 crown = p-vec2(.322,0.);
    float crownBody = disk(roundedBox(crown,vec2(.027,.025),.007));
    float knurl = .13*cos(crown.y*920.);
    float crownGlint = pow(max(0.,cos((crown.y-.005)*85.)),8.);
    c = mix(c,gold(.29+.32*crownGlint+knurl+.19*smoothstep(0.,.022,crown.x)),crownBody);

    float theta = a + watchLight;
    float key = pow(max(0.,cos(theta-2.07)),9.);
    float rimLight = pow(max(0.,cos(theta+.78)),12.);
    float bounce = pow(max(0.,cos(theta-.52)),3.);
    float broad = .31+.33*key+.21*rimLight+.15*bounce;
    // The radial profile models the face and both sloped bevels. Each bevel
    // bends the reflection differently, creating the contrasting metal bands.
    float body = disk(length(p-vec2(0.,-.007))-.299);
    c = mix(c,gold(.20+.44*rimLight+.22*bounce),body);
    float bezel = disk(r-.300);
    float outer = smoothstep(.286,.299,r);
    float inner = 1.-smoothstep(.270,.285,r);
    float crest = exp(-squared((r-.288)/.0034));
    float brushed = .042*cos(r*1580.) + .023*cos(r*4120.+sin(theta*7.));
    float glint = pow(max(0.,cos(theta-2.05)),28.) + .70*pow(max(0.,cos(theta+.86)),29.);
    vec3 ring = gold(broad + .24*crest + .25*glint - .32*outer - .22*inner + brushed);
    c = mix(c,ring,bezel);
    c = mix(c,gold(.43+.51*key+.22*rimLight),ink(r-.296,.0007)*.68);
    c = mix(c,gold(.52+.36*rimLight+.24*key),ink(r-.272,.0008)*.76);
    // Midnight enamel with subtle radial brushing under the crystal.
    float faceLight = max(0.,.68+.34*cos(theta-1.8));
    float rays = (.45*cos(a*115.)+.28*cos(a*217.)+.15*cos(a*341.))*smoothstep(.008,.13,r);
    vec3 enamel = mix(vec3(.043,.060,.046),vec3(.112,.142,.105),faceLight*.78+rays*.13);
    c = mix(c,enamel,disk(r-.266));
    c = mix(c,gold(.48+.21*key),ink(r-.252,.0005)*.44);
    float minute = smoothstep(.84,.96,cos(a*60.)) * smoothstep(.237,.240,r) * (1.-smoothstep(.248,.251,r));
    float hour = smoothstep(.94,.984,cos(a*12.)) * smoothstep(.216,.220,r) * (1.-smoothstep(.246,.250,r));
    float cardinal = smoothstep(.997,.999,cos(a*4.)) * smoothstep(.218,.222,r) * (1.-smoothstep(.245,.250,r));
    c = mix(c,gold(.57+.18*cos(theta-2.)),minute*.79);
    c = mix(c,gold(.74+.20*cos(theta-2.)),max(hour,cardinal));
    c = polishedHand(c,p,hands.x,.149,.021,.010);
    c = polishedHand(c,p,hands.y,.211,.027,.0066);
    float seconds = disk(box(vec2(dot(p,vec2(sin(hands.z),cos(hands.z))),dot(p,vec2(-cos(hands.z),sin(hands.z))))-vec2(.084,0.),vec2(.147,.0016)));
    c = mix(c,vec3(.92,.49,.30),seconds*.97);
    c = mix(c,gold(.37),disk(r-.015));
    c = mix(c,gold(.81),disk(r-.009));
    // A faint broad reflection finishes the crystal without veiling the dial.
    float crystal = exp(-squared((p.y-p.x*.62-.14)/.047))*disk(r-.258);
    c += vec3(.055,.047,.033)*crystal;
  } else if (kind < 2.5) {
    // Brushed chassis, inset fader rails and peak-style level ladders.
    float bloom = exp(-3.7*length((uv-vec2(.53,.78))*vec2(1.,.83)));
    c = mix(vec3(.036,.049,.043),vec3(.19,.29,.22),bloom);
    vec2 chassis = p - vec2(0.,-.026);
    float rim = roundedBox(chassis,vec2(.386,.328),.064);
    float rimShadow = roundedBox(chassis+vec2(-.008,.019),vec2(.392,.331),.064);
    c *= 1.-.56*exp(-max(0.,rimShadow)*42.);
    float brush = .017*cos(p.y*1800.) + .009*cos(p.y*3430.);
    float panelLight = smoothstep(-.35,.32,chassis.y);
    vec3 plate = mix(vec3(.047,.069,.057),vec3(.15,.21,.163),panelLight)+brush*.35;
    c = mix(c,plate,disk(rim));
    c = mix(c,mix(vec3(.16,.23,.178),vec3(.49,.61,.49),panelLight),ink(rim,.0016)*.88);
    c = mix(c,vec3(.023,.035,.029),ink(roundedBox(chassis,vec2(.374,.314),.053),.0013)*.72);
    float col = clamp(floor((p.x+.315)/.105), 0., 5.);
    float x = p.x+.2625-col*.105;
    float level = 0.;
    for (int i=0; i<6; i++) if (abs(float(i)-col)<.1) level=levels[i];
    float y = (level-.5)*.51;

    // Scale graduations and a separate, segmented visual meter per channel.
    float ticks = step(.81,cos((p.y+.255)*123.2))*disk(box(vec2(x+.024,p.y),vec2(.006,.254)));
    c += vec3(.22,.32,.26)*ticks*.77;
    float meterPos=clamp((p.y+.255)/.51,0.,1.);
    float led=step(.26,fract(meterPos*17.))*disk(box(vec2(x-.036,p.y),vec2(.0058,.255)));
    float lit=step(meterPos,level);
    vec3 ledColor=mix(vec3(.48,.88,.64),vec3(.98,.66,.27),smoothstep(.72,.94,meterPos));
    c += led*mix(vec3(.105,.15,.111),ledColor,lit)*.83;

    float rail=roundedBox(vec2(x,p.y),vec2(.009,.263),.007);
    c=mix(c,vec3(.027,.042,.033),disk(rail));
    c=mix(c,vec3(.32,.40,.34),ink(rail,.0011)*.52);
    float travel = disk(box(vec2(x,p.y-(y-.255)*.5),vec2(.0024,(y+.255)*.5)));
    c+=vec3(.23,.47,.32)*travel;
    vec2 cap=vec2(x,p.y-y);
    float capShadow=roundedBox(cap+vec2(-.002,.007),vec2(.026,.018),.006);
    c*=1.-.65*disk(capShadow);
    float capEdge=roundedBox(cap,vec2(.027,.018),.005);
    vec3 capMetal=mix(vec3(.16,.23,.18),vec3(.74,.82,.75),smoothstep(-.018,.018,cap.y));
    c=mix(c,capMetal+brush*.75,disk(capEdge));
    c=mix(c,vec3(.76,.93,.82),ink(capEdge,.0009)*smoothstep(-.008,.018,cap.y)*.71);
    c=mix(c,vec3(.09,.14,.11),disk(box(cap,vec2(.020,.0014)))*.86);  } else {
    // Real labels on three shader plates; a split path animates the publication.
    vec3 halo=vec3(.32,.24,.45)*exp(-4.2*length((p-vec2(0.,.12))*vec2(.93,1.12)));
    c=vec3(.071,.058,.096)+halo;
    float link=segment(p,vec2(0.,.117),vec2(0.,.016));
    link=min(link,segment(p,vec2(-.192,.016),vec2(.192,.016)));
    link=min(link,segment(p,vec2(-.192,.016),vec2(-.192,-.056)));
    link=min(link,segment(p,vec2(.192,.016),vec2(.192,-.056)));
    c+=vec3(.24,.15,.40)*exp(-link*42.)*.68;
    c=mix(c,vec3(.64,.48,.84),disk(link-.0028)*.86);
    float progress=fract(time*.70);
    float tx=max(0.,progress-.30)/.57*.192;
    float ty=progress<.30 ? mix(.116,.016,progress/.30) : .016;
    if(progress>.87) { tx=.192; ty=mix(.016,-.054,(progress-.87)/.13); }
    float signal=length(vec2(abs(p.x)-tx,p.y-ty));
    c+=vec3(.63,.43,.95)*exp(-signal*101.)*.94;
    c=documentPlate(c,p-vec2(0.,.186),vec2(.175,.08),vec3(.25,.185,.355),vec3(.43,.31,.57));
    c=documentPlate(c,p-vec2(-.192,-.139),vec2(.175,.092),vec3(.20,.155,.277),vec3(.35,.27,.47));
    c=documentPlate(c,p-vec2(.192,-.139),vec2(.175,.092),vec3(.19,.14,.267),vec3(.31,.23,.43));
  }
  gl_FragColor = vec4(clamp(c + grain,0.,1.),1.);
}
`;

function shader(gl: WebGLRenderingContext, type: number, source: string) {
  const compiled = gl.createShader(type);
  if (!compiled) return null;
  gl.shaderSource(compiled, source);
  gl.compileShader(compiled);
  if (gl.getShaderParameter(compiled, gl.COMPILE_STATUS)) return compiled;
  gl.deleteShader(compiled);
  return null;
}

type Scene = { rotation: number; levels: Float32Array };
type InteractiveScene = { kind: number; slot: Element; scene: Scene; refresh: () => void; rotate: (angle: number, settle: boolean) => void; grab: () => number };


function mount(canvas: HTMLCanvasElement, kind: number, motion: MediaQueryList, scene: Scene) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return { refresh: () => {}, rotate: (angle: number) => { scene.rotation = angle; }, grab: () => scene.rotation, dispose: () => {} };
  const vs = shader(gl, gl.VERTEX_SHADER, vertex);
  const fs = shader(gl, gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return { refresh: () => {}, rotate: (angle: number) => { scene.rotation = angle; }, grab: () => scene.rotation, dispose: () => {} };
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return { refresh: () => {}, rotate: (angle: number) => { scene.rotation = angle; }, grab: () => scene.rotation, dispose: () => {} };
  }

  const buffer = gl.createBuffer();
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const size = gl.getUniformLocation(program, 'size');
  const time = gl.getUniformLocation(program, 'time');
  const rotation = gl.getUniformLocation(program, 'rotation');
  const hands = gl.getUniformLocation(program, 'hands');
  const watchLight = gl.getUniformLocation(program, 'watchLight');
  const levels = gl.getUniformLocation(program, 'levels[0]');
  gl.uniform1f(gl.getUniformLocation(program, 'kind'), kind);

  let snapFrame = 0;
  let frame = 0, elapsed = 0, last: number | undefined;
  let hovered = false, focused = false, lightAngle = 0;
  const tile = canvas.parentElement!;
  function draw() {
    const dpr = Math.min(devicePixelRatio, 1.5);
    const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl!.viewport(0, 0, width, height);
    gl!.uniform2f(size, width, height);
    gl!.uniform1f(time, elapsed);
    gl!.uniform1f(rotation, scene.rotation % turn);
    if (kind === 1) {
      gl!.uniform3f(hands, ...watchHands(elapsed));
      gl!.uniform1f(watchLight, lightAngle);
    }
    gl!.uniform1fv(levels, scene.levels);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    if (!gl!.isContextLost()) canvas.dataset.rendered = '';
  }
  function tick(now: number) {
    if (last !== undefined) elapsed += Math.min(0.05, (now - last) / 1000);
    last = now;
    draw();
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    if ((kind === 1 || kind === 3) && (hovered || focused) && !motion.matches && !document.hidden && !gl!.isContextLost()) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      last = undefined;
    }
  }
  const enter = () => { hovered = true; sync(); };
  const leave = () => { hovered = false; sync(); };
  const relight = (event: PointerEvent) => {
    if (kind !== 1 || motion.matches) return;
    const bounds = tile.getBoundingClientRect();
    lightAngle = ((event.clientX-bounds.left)/bounds.width-.5)*.72;
  };
  const focus = () => { focused = true; sync(); };
  const blur = () => { focused = false; sync(); };
  const lost = () => { delete canvas.dataset.rendered; sync(); };
  const resize = new ResizeObserver(draw);
  resize.observe(canvas);
  tile.addEventListener('pointerenter', enter);
  tile.addEventListener('pointerleave', leave);
  if (kind === 1) tile.addEventListener('pointermove', relight);
  tile.addEventListener('focusin', focus);
  tile.addEventListener('focusout', blur);
  canvas.addEventListener('webglcontextlost', lost);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  draw();
  function rotate(angle: number, settle: boolean) {
    cancelAnimationFrame(snapFrame);
    const start = scene.rotation;
    if (!settle || motion.matches || Math.abs(angle-start) < .001) {
      scene.rotation = angle;
      draw();
      return;
    }
    const begun = performance.now();
    function snap(now: number) {
      const delta = Math.min(1, (now-begun)/135);
      scene.rotation = start + (angle-start) * (1 - (1-delta)**3);
      draw();
      if (delta < 1) snapFrame = requestAnimationFrame(snap);
    }
    snapFrame = requestAnimationFrame(snap);
  }
  return { refresh: draw, rotate, grab: () => { cancelAnimationFrame(snapFrame); return scene.rotation; }, dispose: () => {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(snapFrame);
    resize.disconnect();
    tile.removeEventListener('pointerenter', enter);
    tile.removeEventListener('pointerleave', leave);
    if (kind === 1) tile.removeEventListener('pointermove', relight);
    tile.removeEventListener('focusin', focus);
    tile.removeEventListener('focusout', blur);
    canvas.removeEventListener('webglcontextlost', lost);
    document.removeEventListener('visibilitychange', sync);
    motion.removeEventListener('change', sync);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    delete canvas.dataset.rendered;
  } };
}

export function LandingShaders() {
  const [interactive, setInteractive] = useState<InteractiveScene[]>([]);
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const scenes: InteractiveScene[] = [];
    const cleanups = Array.from(document.querySelectorAll<HTMLCanvasElement>('.resource-showcase canvas'), (canvas) => {
      const tile = canvas.parentElement!;
      const kind = motifs.findIndex((value) => value === tile.dataset.motif);
      const scene = { rotation: 0, levels: new Float32Array(initialLevels.map((level) => level / 100)) };
      const { dispose, refresh, rotate, grab } = mount(canvas, kind, motion, scene);
      const slot = tile.querySelector('.showcase-interaction-slot');
      if (slot) scenes.push({ kind, slot, scene, refresh, rotate, grab });
      return dispose;
    });
    setInteractive(scenes);
    return () => cleanups.forEach((dispose) => dispose());
  }, []);
  return interactive.map(({ kind, slot, scene, refresh, rotate, grab }) => createPortal(kind === 0
    ? <ShowcaseWheel onChange={rotate} onGrab={grab} />
    : <ShowcaseFaders onChange={(channel, value) => {
      scene.levels[channel] = value / 100;
      refresh();
    }} />,
    slot, motifs[kind]));
}
