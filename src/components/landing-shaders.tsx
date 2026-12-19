'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { turn, watchHands } from '../lib/showcase-motion';
import { ShowcaseModel, ShowcaseReader, ShowcaseWheel } from './showcase-controls';

const motifs = ['wheel', 'watch', 'reader', 'map'] as const;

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
uniform float readMode, modelRotation;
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
vec3 reader(vec2 p) {
  float studio=exp(-length((p-vec2(-.19,.19))*vec2(1.1,.92))*3.7);
  vec3 c=mix(vec3(.061,.076,.103),vec3(.24,.29,.37),studio);
  vec2 shell=p+vec2(0.,-.006);
  float body=roundedBox(shell,vec2(.313,.306),.057);
  float shadow=roundedBox(shell+vec2(-.01,.024),vec2(.317,.309),.058);
  c*=1.-.60*exp(-max(0.,shadow)*38.);
  float grain=.016*cos(shell.y*1900.)+.007*cos(shell.y*3400.);
  float foilBand=exp(-squared((shell.y+shell.x*.66-.173)/.085));
  vec3 rim=mix(vec3(.29,.35,.46),vec3(.83,.86,.94),.42+.48*smoothstep(-.28,.30,shell.y))+grain;
  c=mix(c,rim,disk(body));
  c=mix(c,vec3(.93,.95,1.),ink(body,.0008)*(.3+.4*foilBand));
  float bezel=roundedBox(shell,vec2(.301,.293),.047);
  c=mix(c,mix(vec3(.105,.13,.18),vec3(.245,.29,.37),foilBand),disk(bezel));
  float screen=roundedBox(p-vec2(0.,.068),vec2(.267,.200),.019);
  c=mix(c,vec3(.049,.071,.106),ink(screen,.003)*.82);
  vec3 web=mix(vec3(.77,.81,.86),vec3(.91,.93,.95),smoothstep(-.12,.26,p.y));
  vec3 markdown=mix(vec3(.095,.126,.171),vec3(.179,.226,.29),smoothstep(-.12,.26,p.y));
  c=mix(c,mix(web,markdown,readMode),disk(screen));
  float line=ink(roundedBox(shell,vec2(.296,.288),.044),.001);
  c+=vec3(.16,.21,.29)*line*foilBand*.67;
  return c;
}
vec2 rotateMap(vec2 p,float a) {
  return vec2(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y);
}
void slab(vec3 ro,vec3 rd,vec3 center,vec3 halfSize,float material,inout float best,inout vec3 normal,inout float shade) {
  vec3 v=sign(rd+vec3(.000001))/max(abs(rd),vec3(.00001));
  vec3 a=(center-halfSize-ro)*v,b=(center+halfSize-ro)*v;
  vec3 enter=min(a,b),leave=max(a,b);
  float hit=max(enter.x,max(enter.y,enter.z));
  if(hit<0.||hit>=best||hit>min(leave.x,min(leave.y,leave.z)))return;
  vec3 q=(ro+rd*hit-center)/halfSize;
  vec3 m=abs(q);
  normal=m.x>m.y&&m.x>m.z?vec3(sign(q.x),0.,0.):m.y>m.z?vec3(0.,sign(q.y),0.):vec3(0.,0.,sign(q.z));
  // A narrow chamfer lets the thin rails catch the same light as the chassis.
  vec3 bevel=sign(q)*smoothstep(vec3(.84),vec3(1.),m);
  normal=normalize(normal+bevel*.43);
  best=hit; shade=material;
}
float line2(vec2 p,vec2 start,vec2 end) {
  vec2 d=end-start;
  return length(p-start-d*clamp(dot(p-start,d)/dot(d,d),0.,1.));
}
vec3 levelModel(vec2 p) {
  float key=exp(-3.5*length((p-vec2(-.18,.16))*vec2(1.,1.21)));
  vec3 c=mix(vec3(.073,.051,.05),vec3(.279,.204,.153),key);
  c*=1.-.45*exp(-7.*length((p-vec2(.026,-.08))*vec2(.91,1.4)));
  vec3 rd=vec3(.0001,.73,-.68345);
  vec3 ro=-rd*1.12+vec3(p.x,p.y*.68345,p.y*.73);
  ro.xy=rotateMap(ro.xy,-.32+modelRotation);
  rd.xy=rotateMap(rd.xy,-.32+modelRotation);
  float hit=3.,mat=0.;
  vec3 n=vec3(0.,0.,1.);
  slab(ro,rd,vec3(0.,0.,-.095),vec3(.299,.257,.032),1.,hit,n,mat);
  slab(ro,rd,vec3(0.,0.,-.052),vec3(.287,.244,.014),2.,hit,n,mat);
  // Rooms and corridors, with deliberate openings along the walkable route.
  slab(ro,rd,vec3(-.108,.045,-.021),vec3(.144,.137,.019),3.,hit,n,mat);
  slab(ro,rd,vec3(.121,-.062,-.019),vec3(.135,.105,.021),3.,hit,n,mat);
  slab(ro,rd,vec3(.137,.119,-.021),vec3(.114,.068,.019),3.,hit,n,mat);
  slab(ro,rd,vec3(-.10,-.160,-.023),vec3(.072,.073,.017),3.,hit,n,mat);
  slab(ro,rd,vec3(-.248,.055,.038),vec3(.016,.129,.054),4.,hit,n,mat);
  slab(ro,rd,vec3(-.127,.177,.038),vec3(.125,.015,.054),4.,hit,n,mat);
  slab(ro,rd,vec3(.018,.123,.032),vec3(.016,.063,.047),4.,hit,n,mat);
  slab(ro,rd,vec3(-.203,-.081,.022),vec3(.050,.015,.035),4.,hit,n,mat);
  slab(ro,rd,vec3(.235,-.059,.025),vec3(.017,.102,.040),4.,hit,n,mat);
  slab(ro,rd,vec3(.152,-.158,.025),vec3(.083,.015,.040),4.,hit,n,mat);
  slab(ro,rd,vec3(.101,.182,.024),vec3(.080,.015,.039),4.,hit,n,mat);
  slab(ro,rd,vec3(.238,.115,.024),vec3(.017,.080,.039),4.,hit,n,mat);
  slab(ro,rd,vec3(-.161,-.173,.013),vec3(.015,.057,.029),4.,hit,n,mat);
  slab(ro,rd,vec3(-.088,-.222,.013),vec3(.072,.012,.029),4.,hit,n,mat);
  if (mat==0.)return c;
  vec3 point=ro+rd*hit;
  vec3 sun=normalize(vec3(-.45,-.53,.73));
  float diffuse=.34+.66*max(0.,dot(n,sun));
  if(mat<1.5){
    float stripes=.020*cos(point.z*2400.);
    return mix(vec3(.20,.13,.11),vec3(.58,.40,.30),diffuse)+stripes;
  }
  if(mat<2.5) return vec3(.13,.105,.098)*diffuse;
  if(mat<3.5) {
    float grid=min(abs(fract(point.x*46.+.5)-.5),abs(fract(point.y*46.+.5)-.5));
    float track=min(line2(point.xy,vec2(-.109,.064),vec2(-.109,-.046)),line2(point.xy,vec2(-.109,-.046),vec2(.092,-.046)));
    track=min(track,line2(point.xy,vec2(.092,-.046),vec2(.14,.126)));
    vec3 basalt=vec3(.32,.256,.193)*diffuse+vec3(.043,.033,.021)*(1.-smoothstep(.01,.11,grid));
    return mix(basalt,vec3(.77,.73,.42),disk(track-.0022)*smoothstep(.85,1.,n.z));
  }
  float shimmer=.012*cos(point.x*430.+point.z*650.);
  return mix(vec3(.39,.25,.176),vec3(.84,.72,.55),diffuse)+shimmer;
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
    c=reader(p);
  } else {
    c=levelModel(p);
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

type Scene = { rotation: number; markdown: boolean; model: number };
type InteractiveScene = { kind: number; slot: Element; scene: Scene; refresh: () => void; rotate: (angle: number, settle: boolean) => void; grab: () => number };


function mount(canvas: HTMLCanvasElement, kind: number, motion: MediaQueryList, scene: Scene) {
  const fallback = {
    refresh: () => {}, rotate: (angle: number) => { scene.rotation = angle; },
    grab: () => scene.rotation, dispose: () => {},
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
  const readMode = gl.getUniformLocation(program, 'readMode');
  const modelRotation = gl.getUniformLocation(program, 'modelRotation');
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
    if (kind === 2) gl!.uniform1f(readMode, Number(scene.markdown));
    if (kind === 3) gl!.uniform1f(modelRotation, scene.model);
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
      const scene = { rotation: 0, markdown: false, model: 0 };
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
    : kind === 2
      ? <ShowcaseReader onChange={(markdown) => { scene.markdown=markdown; refresh(); }} />
      : <ShowcaseModel onChange={(angle)=>{scene.model=angle; refresh();}} />,
    slot, motifs[kind]));
}
