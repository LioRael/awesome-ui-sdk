'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { turn, watchHands } from '../lib/showcase-motion';
import { diceNormals, diceTumble, faceBasis, flattenBasis, type Basis } from '../lib/showcase-objects';
import { ShowcaseDie, ShowcaseLens, ShowcaseWheel } from './showcase-controls';

const motifs = ['wheel', 'watch', 'glass', 'dice'] as const;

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
uniform float lensOffset, dieLift;
uniform mat3 dieBasis;
uniform vec3 dieNormals[20];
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
vec3 foil(vec2 p) {
  float line=p.x*.76+p.y*.62+.124*sin(4.8*p.y-5.*p.x);
  float w=clamp(line+.50,0.,1.);
  vec3 c=mix(vec3(.028,.082,.135),vec3(.042,.295,.328),w);
  float ribbon=sin((line+.08*sin(7.*p.y))*27.);
  c=mix(c,vec3(.11,.55,.55),smoothstep(.34,.89,ribbon)*.66);
  float coral=sin((line-.048)*12.0);
  c=mix(c,vec3(.94,.38,.27),smoothstep(.79,.99,coral)*smoothstep(.04,.37,p.y+.21));
  float gilded=exp(-squared((ribbon-.92)/.12));
  return c+vec3(.36,.50,.45)*gilded*.28;
}
vec3 glassLens(vec2 p) {
  vec3 c=foil(p);
  vec2 q=p-vec2(lensOffset,0.);
  float rad=.242,r=length(q);
  float shade=exp(-length(q+vec2(-.015,.021))*9.2);
  c*=1.-.46*shade;
  float height=sqrt(max(0.,1.-squared(r/rad)));
  vec3 n=normalize(vec3(q/rad,max(.001,height)));
  vec2 bent=vec2(lensOffset,0.)+q*(.59+.21*height);
  vec2 disperse=normalize(q+vec2(.0001))*.025*pow(1.-height,1.8);
  vec3 inner=vec3(foil(bent+disperse).r,foil(bent).g,foil(bent-disperse*.95).b);
  float fresnel=pow(1.-height,2.15);
  vec3 env=mix(vec3(.16,.40,.51),vec3(.82,.985,1.),smoothstep(-.7,.85,dot(n,normalize(vec3(-.6,.7,.25)))));
  vec3 sheen=mix(inner*1.13+vec3(.03,.064,.074),env,fresnel*.77);
  float studio=pow(max(0.,dot(n,normalize(vec3(-.58,.72,.49)))),28.);
  sheen+=vec3(.66,.83,.84)*studio*.75;
  sheen+=vec3(.065,.17,.20)*height;
  c=mix(c,sheen,disk(r-rad));
  float angle=atan(q.y,q.x);
  float glint=pow(max(0.,cos(angle-2.28)),14.)+.65*pow(max(0.,cos(angle+.67)),21.);
  c=mix(c,mix(vec3(.31,.64,.73),vec3(.95,1.,1.),glint),ink(r-rad,.0006)*(.27+.54*glint));
  return c;
}
float lineSegment(vec2 p,vec2 a,vec2 b) {
  vec2 ab=b-a;
  return length(p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.,1.));
}
float sevenBits(float value) {
  if(value<.5)return 63.; if(value<1.5)return 6.;
  if(value<2.5)return 91.; if(value<3.5)return 79.;
  if(value<4.5)return 102.; if(value<5.5)return 109.;
  if(value<6.5)return 125.; if(value<7.5)return 7.;
  if(value<8.5)return 127.; return 111.;
}
float partOn(float bits,float place){return mod(floor(bits/place),2.);}
float numeral(vec2 p,float value) {
  float bits=sevenBits(value);
  vec2 lt=vec2(-.018,.035),rt=vec2(.018,.035);
  vec2 lm=vec2(-.018,0.),rm=vec2(.018,0.);
  vec2 lb=vec2(-.018,-.035),rb=vec2(.018,-.035);
  float d=lineSegment(p,lt,rt)+(1.-partOn(bits,1.));
  d=min(d,lineSegment(p,rt,rm)+(1.-partOn(bits,2.)));
  d=min(d,lineSegment(p,rm,rb)+(1.-partOn(bits,4.)));
  d=min(d,lineSegment(p,lb,rb)+(1.-partOn(bits,8.)));
  d=min(d,lineSegment(p,lm,lb)+(1.-partOn(bits,16.)));
  d=min(d,lineSegment(p,lt,lm)+(1.-partOn(bits,32.)));
  d=min(d,lineSegment(p,lm,rm)+(1.-partOn(bits,64.)));
  return 1.-smoothstep(.003,.005,d);
}
vec3 metalDie(vec2 p,vec3 base) {
  float drop=length((p-vec2(.037,-.157))*vec2(.96,1.25));
  base*=1.-.63*exp(-drop*8.2)*(1.-.55*dieLift);
  vec3 ro=dieBasis*vec3(p-vec2(0.,dieLift*.09),.86);
  vec3 rd=dieBasis*vec3(0.,0.,-1.);
  const float thickness=.238;
  float nearT=0.,farT=2.,face=0.;
  vec3 n=vec3(0.,0.,1.);
  for(int i=0;i<20;i++) {
    vec3 plane=dieNormals[i];
    float margin=thickness-dot(plane,ro), denom=dot(plane,rd);
    if(abs(denom)<.00002){if(margin<0.)return base;}
    else {
      float at=margin/denom;
      if(denom<0. && at>nearT){nearT=at;n=plane;face=float(i+1);}
      if(denom>0.)farT=min(farT,at);
    }
  }
  if(nearT>=farT||face<.5)return base;
  vec3 hit=ro+rd*nearT;
  float clearance=1.;
  vec3 other=n;
  for(int i=0;i<20;i++){
    vec3 candidate=dieNormals[i];
    float away=thickness-dot(hit,candidate);
    if(dot(n,candidate)<.998 && away<clearance){clearance=away;other=candidate;}
  }
  float bevel=1.-smoothstep(0.,.010,clearance);
  vec3 bevelNormal=normalize(mix(n,normalize(n+other),bevel*.92));
  vec3 cam=vec3(dot(dieBasis[0],bevelNormal),dot(dieBasis[1],bevelNormal),dot(dieBasis[2],bevelNormal));
  vec3 reflection=reflect(vec3(0.,0.,-1.),cam);
  float key=pow(max(0.,dot(reflection,normalize(vec3(-.60,.67,.52)))),14.);
  float rim=pow(max(0.,dot(reflection,normalize(vec3(.64,-.34,.68)))),13.);
  float soft=max(0.,dot(cam,normalize(vec3(-.42,.56,.71))));
  vec3 helper=abs(n.y)>.89?vec3(0.,0.,1.):vec3(0.,1.,0.);
  vec3 tangent=normalize(cross(helper,n));
  vec2 at=vec2(dot(hit,tangent),dot(hit,cross(n,tangent)));
  float brush=(.04*cos(at.y*1800.+sin(at.x*41.))+.012*cos(at.y*3870.));
  vec3 c=mix(vec3(.129,.101,.174),vec3(.55,.50,.66),soft*.73+.13+brush);
  c+=vec3(.71,.69,.81)*key*.81+vec3(.64,.49,.68)*rim*.7;
  c=mix(c,c*.54+vec3(.34,.31,.43),bevel*.79);
  float engraving=face<9.5?numeral(at,face):max(numeral(at+vec2(.026,0.),floor(face/10.)),numeral(at-vec2(.026,0.),mod(face,10.)));
  c=mix(c,vec3(.088,.062,.117)+.28*c,engraving*(1.-bevel)*.88);
  return c;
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
    c=glassLens(p);
  } else {
    vec3 halo=vec3(.28,.208,.34)*exp(-3.5*length((p-vec2(.02,.11))*vec2(.92,1.06)));
    c=metalDie(p,vec3(.065,.047,.091)+halo);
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

type Scene = { rotation: number; lens: number; basis: Basis; lift: number };
type InteractiveScene = { kind: number; slot: Element; scene: Scene; refresh: () => void; rotate: (angle: number, settle: boolean) => void; grab: () => number; roll: (face: number, done: () => void) => void };


function mount(canvas: HTMLCanvasElement, kind: number, motion: MediaQueryList, scene: Scene) {
  const fallback = {
    refresh: () => {}, rotate: (angle: number) => { scene.rotation = angle; },
    grab: () => scene.rotation, roll: (_face: number, done: () => void) => done(), dispose: () => {},
  };
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return fallback;
  const vs = shader(gl, gl.VERTEX_SHADER, vertex);
  const fs = shader(gl, gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return fallback;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return fallback;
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
  const lens = gl.getUniformLocation(program, 'lensOffset');
  const dieBasis = gl.getUniformLocation(program, 'dieBasis');
  const dieLift = gl.getUniformLocation(program, 'dieLift');
  if (kind === 3) gl.uniform3fv(gl.getUniformLocation(program, 'dieNormals[0]'), new Float32Array(diceNormals.flat()));
  gl.uniform1f(gl.getUniformLocation(program, 'kind'), kind);

  let snapFrame = 0, rollFrame = 0;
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
    if (kind === 2) gl!.uniform1f(lens, scene.lens);
    if (kind === 3) {
      gl!.uniformMatrix3fv(dieBasis, false, flattenBasis(scene.basis));
      gl!.uniform1f(dieLift, scene.lift);
    }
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
    if (kind === 1 && (hovered || focused) && !motion.matches && !document.hidden && !gl!.isContextLost()) {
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
  function roll(face: number, done: () => void) {
    cancelAnimationFrame(rollFrame);
    const to=faceBasis(face), from=scene.basis;
    if (motion.matches || gl!.isContextLost()) {
      scene.basis=to; draw(); done(); return;
    }
    const start=performance.now();
    function toss(now:number) {
      const t=Math.min(1,(now-start)/620);
      scene.lift=Math.sin(t*Math.PI)*.9;
      scene.basis=diceTumble(from,to,t);
      draw();
      if(t<1)rollFrame=requestAnimationFrame(toss);
      else done();
    }
    rollFrame=requestAnimationFrame(toss);
  }
  return { refresh: draw, rotate, roll, grab: () => { cancelAnimationFrame(snapFrame); return scene.rotation; }, dispose: () => {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(snapFrame);
    cancelAnimationFrame(rollFrame);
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
      const scene = { rotation: 0, lens: 0, basis: faceBasis(20), lift: 0 };
      const { dispose, refresh, rotate, grab, roll } = mount(canvas, kind, motion, scene);
      const slot = tile.querySelector('.showcase-interaction-slot');
      if (slot) scenes.push({ kind, slot, scene, refresh, rotate, grab, roll });
      return dispose;
    });
    setInteractive(scenes);
    return () => cleanups.forEach((dispose) => dispose());
  }, []);
  return interactive.map(({ kind, slot, scene, refresh, rotate, grab, roll }) => createPortal(kind === 0
    ? <ShowcaseWheel onChange={rotate} onGrab={grab} />
    : kind === 2
      ? <ShowcaseLens onChange={(offset) => { scene.lens=offset; refresh(); }} />
      : <ShowcaseDie roll={roll} />,
    slot, motifs[kind]));
}
