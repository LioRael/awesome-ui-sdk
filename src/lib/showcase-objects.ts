type Vec = readonly [number, number, number];
type Quat = readonly [number, number, number, number];
export type Basis = readonly [Vec, Vec, Vec];
const phi = (1 + Math.sqrt(5)) / 2;
const normalized = ([x, y, z]: Vec): Vec => {
  const n = Math.hypot(x, y, z);
  return [x/n,y/n,z/n];
};
const cross = ([a,b,c]: Vec, [d,e,f]: Vec): Vec => [b*f-c*e,c*d-a*f,a*e-b*d];
export const directionDot = ([a,b,c]: Vec, [d,e,f]: Vec) => a*d+b*e+c*f;

const signs = [-1, 1] as const;
const normals: Vec[] = [];
for (const x of signs) for (const y of signs) for (const z of signs) normals.push(normalized([x,y,z]));
for (const a of signs) for (const b of signs) {
  normals.push(normalized([0,a/phi,b*phi]), normalized([a/phi,b*phi,0]), normalized([a*phi,0,b/phi]));
}
export const diceNormals = normals as readonly Vec[];

export function faceBasis(face: number): Basis {
  const n = diceNormals[face-1];
  const helper: Vec = Math.abs(n[1]) > .89 ? [0,0,1] : [0,1,0];
  const t = normalized(cross(helper,n));
  const u = cross(n,t);
  // Leave several adjacent faces in view, without hiding the selected face.
  const view = normalized([n[0] + .26*t[0] + .17*u[0],n[1] + .26*t[1] + .17*u[1],n[2] + .26*t[2] + .17*u[2]]);
  const right = normalized(cross(helper,view));
  return [right,cross(view,right),view];
}

export function flattenBasis(basis: Basis) {
  return new Float32Array(basis.flat());
}

function quaternion([x,y,z]: Basis): Quat {
  const a=x[0],b=y[1],c=z[2],trace=a+b+c;
  if(trace>0){const s=Math.sqrt(trace+1)*2;return [(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4];}
  if(a>b&&a>c){const s=Math.sqrt(1+a-b-c)*2;return [s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s];}
  if(b>c){const s=Math.sqrt(1+b-a-c)*2;return [(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s];}
  const s=Math.sqrt(1+c-a-b)*2;return [(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s];
}

function fromQuaternion([x,y,z,w]: Quat): Basis {
  return [
    [1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)],
    [2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)],
    [2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)],
  ];
}

function blend(a: Quat,b: Quat,t: number): Quat {
  let cosine=a.reduce((dot,v,i)=>dot+v*b[i],0);
  const sign=cosine<0?-1:1;
  cosine=Math.abs(cosine);
  const angle=Math.acos(Math.min(1,cosine));
  const s=Math.sin(angle);
  const left=angle<.001?1-t:Math.sin((1-t)*angle)/s;
  const right=sign*(angle<.001?t:Math.sin(t*angle)/s);
  const [x,y,z,w]=a.map((v,i)=>v*left+b[i]*right);
  const norm=Math.hypot(x,y,z,w);
  return [x/norm,y/norm,z/norm,w/norm];
}

function multiply([ax,ay,az,aw]: Quat,[bx,by,bz,bw]: Quat): Quat {
  return [aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz];
}

export function diceTumble(from: Basis,to: Basis,t: number): Basis {
  const angle=2*Math.PI*(1-(1-t)**2.4);
  // Multiply by a whole turn around a tilted camera axis; its endpoint is
  // the same orientation as the chosen result, not an unrelated face.
  const half=Math.sin(angle/2), axis=normalized([.76,.57,.30]);
  return fromQuaternion(multiply(blend(quaternion(from),quaternion(to),t),[axis[0]*half,axis[1]*half,axis[2]*half,Math.cos(angle/2)]));
}

export const maxLensOffset = .16;
export function clampLens(offset: number) {
  return Math.max(-maxLensOffset,Math.min(maxLensOffset,offset));
}
