// Kerbside: the ink look (shaders) and the people (one skinned mesh each, built from the wardrobe).
import * as THREE from 'three';
import { clamp } from './data.js';

THREE.ColorManagement.enabled = false;          // colours are used exactly as written
export const U = {                              // shared by every material
  uTime: { value: 0 }, uFog: { value: new THREE.Color(0xc2492f) }, uDen: { value: .0078 }, uRim: { value: new THREE.Color(0xffd23f) },
  uDot: { value: 5 }, uDim: { value: 1 }, uWet: { value: 1 },
};
export const FOG = `uniform vec3 uFog;uniform float uDen;vec3 fogged(vec3 c,float d,float y){float f=1.-exp(-pow(d*uDen,1.5));return mix(c,uFog*(1.-.35*smoothstep(0.,160.,y)),f);}`;
const DOTS = `uniform float uDot;float dots(){vec2 p=mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/uDot;return length(fract(p)-.5);}`;

/* ---------- characters ---------- */
const inkVert = `
attribute vec3 aCol;attribute vec3 aCol2;attribute vec2 aFx;uniform float uLine;
varying vec3 vC;varying vec3 vC2;varying vec2 vF;varying vec3 vN;varying vec3 vP;varying vec3 vW;
#include <common>
#include <skinning_pars_vertex>
void main(){
#include <skinbase_vertex>
#include <beginnormal_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vC=aCol;vC2=aCol2;vF=aFx;vP=position;vN=normalize(mat3(modelMatrix)*objectNormal);
vec4 w=modelMatrix*vec4(transformed,1.);
float d=distance(w.xyz,cameraPosition);w.xyz+=vN*uLine*clamp(d*.28,.55,3.2);
vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const inkFrag = `
varying vec3 vC;varying vec3 vC2;varying vec2 vF;varying vec3 vN;varying vec3 vP;varying vec3 vW;uniform vec3 uRim;${FOG}${DOTS}
float pat(float id,vec3 p){
 if(id<.5)return 0.;if(id<1.5)return step(.5,fract(p.y*11.));
 if(id<2.5)return abs(step(.5,fract(p.x*9.+.25))-step(.5,fract(p.y*9.)));
 if(id<3.5)return step(.5,fract((p.x+p.y)*7.));
 if(id<4.5)return step(.12,sin(p.x*31.+sin(p.y*23.)*1.7)*sin(p.y*27.+sin(p.z*29.+p.x*13.)*2.));
 if(id<5.5)return step(.86,fract(p.x*30.));
 return step(length(fract(vec2(p.x+p.z,p.y)*17.)-.5),.24);}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);
 vec3 c=mix(vC,vC2,pat(vF.y,vP));float L=dot(N,normalize(vec3(.4,.75,.4)+V*.75))+(dots()-.38)*.42;
 vec3 sh=c*vec3(.36,.38,.52)+vec3(.02,.03,.06);vec3 o=mix(sh,c*1.04,smoothstep(.06,.12,L));
 float r=step(.68,1.-max(dot(N,V),0.))*step(.0,dot(N,normalize(vec3(-.8,.25,-.4))));o=mix(o,uRim,r*.85);
 o=mix(o,vC*1.15,vF.x);gl_FragColor=vec4(fogged(o,distance(vW,cameraPosition),vW.y),1.);}`;
const inkMat = new THREE.ShaderMaterial({ vertexShader: inkVert, fragmentShader: inkFrag, uniforms: { ...U, uLine: { value: 0 } } });
const lineMat = new THREE.ShaderMaterial({ vertexShader: inkVert, side: THREE.BackSide, uniforms: { ...U, uLine: { value: .0085 } }, fragmentShader: `varying vec3 vW;${FOG}void main(){gl_FragColor=vec4(fogged(vec3(.03,.03,.05),distance(vW,cameraPosition),vW.y),1.);}` });

const B = { hips: 0, chest: 1, head: 2, armL: 3, foreL: 4, armR: 5, foreR: 6, legL: 7, shinL: 8, legR: 9, shinR: 10, tail: 11 };
const REST = [[0, .95, 0, -1], [0, 1.15, 0, 0], [0, 1.52, 0, 1], [.2, 1.42, 0, 1], [.25, 1.16, 0, 3], [-.2, 1.42, 0, 1], [-.25, 1.16, 0, 5], [.095, .93, 0, 0], [.11, .5, 0, 7], [-.095, .93, 0, 0], [-.11, .5, 0, 9], [0, 1.42, -.1, 1]];
const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const armX = y => y > 1.16 ? .25 - .05 * (y - 1.16) / .26 : .28 - .03 * (y - .92) / .24;
const legX = y => y > .5 ? .11 - .015 * (y - .5) / .43 : .12 - .01 * y / .5;
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

class Body {
  constructor() { this.p = []; this.n = []; this.c = []; this.d = []; this.f = []; this.si = []; this.sw = []; this.ix = []; }
  put(pos, idx, bone, col, o = {}) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); if (o.m) g.applyMatrix4(o.m);
    const flat = o.flat ? g.toNonIndexed() : g; flat.computeVertexNormals();
    const P = flat.attributes.position.array, N = flat.attributes.normal.array, base = this.p.length / 3, a = rgb(col), b = rgb(o.col2 || col);
    for (let i = 0; i < P.length; i += 3) {
      this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]); this.c.push(...a); this.d.push(...b); this.f.push(o.glow ? 1 : 0, o.pat | 0);
      const w = typeof bone === 'function' ? bone(P[i], P[i + 1], P[i + 2]) : [bone, bone, 0]; this.si.push(w[0], w[1], 0, 0); this.sw.push(1 - w[2], w[2], 0, 0);
    }
    if (o.flat) for (let i = 0; i < P.length / 3; i++) this.ix.push(base + i); else for (const i of idx) this.ix.push(base + i);
  }
  // rings from bottom to top: [x, y, z, rx, rz]
  loft(rings, bone, col, o = {}) {
    const S = o.seg || 12, q = 2 / (o.sq || 2), pos = [], ix = [], n = rings.length;
    for (const [x, y, z, rx, rz] of rings) for (let k = 0; k < S; k++) { const a = k / S * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pos.push(x + Math.sign(c) * Math.abs(c) ** q * rx, y, z + Math.sign(s) * Math.abs(s) ** q * rz); }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < S; k++) { const a = i * S + k, b = i * S + (k + 1) % S; ix.push(a, a + S, b, b, a + S, b + S); }
    const b0 = pos.length / 3; pos.push(rings[0][0], rings[0][1], rings[0][2]); const t = rings[n - 1]; pos.push(t[0], t[1], t[2]);
    for (let k = 0; k < S; k++) { const k2 = (k + 1) % S; ix.push(b0, k, k2, b0 + 1, (n - 1) * S + k2, (n - 1) * S + k); }
    this.put(pos, ix, bone, col, o);
  }
  ball(x, y, z, rx, ry, rz, bone, col, o = {}) { const R = []; for (const a of [-1, -.8, -.4, 0, .4, .8, 1]) { const k = Math.sqrt(Math.max(.02, 1 - a * a)); R.push([x, y + a * ry, z, rx * k, rz * k]); } this.loft(R, bone, col, { seg: 10, ...o }); }
  box(x, y, z, w, h, d, bone, col, o = {}) { const g = new THREE.BoxGeometry(w, h, d), m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(o.rot || [0, 0, 0]))).setPosition(x, y, z); this.put([...g.attributes.position.array], [...g.index.array], bone, col, { ...o, m, flat: true }); }
  // a spike from a point along a direction
  spike(x, y, z, dx, dy, dz, r, bone, col, o = {}) { const l = Math.hypot(dx, dy, dz), m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / l, dy / l, dz / l))).setPosition(x, y, z); this.loft([[0, 0, 0, r, r * (o.thin || 1)], [0, l * .5, 0, r * .72, r * .72 * (o.thin || 1)], [0, l, 0, r * .06, r * .06]], bone, col, { seg: 7, ...o, m }); }
  arm(s, prof, col, o = {}) { const up = s > 0 ? B.armL : B.armR, lo = up + 1; this.loft(prof.map(([y, r, rz]) => [s * armX(y), y, 0, r, rz || r]), (x, y) => [up, lo, sm((1.22 - y) / .12)], col, { seg: 10, ...o }); }
  leg(s, prof, col, o = {}) { const up = s > 0 ? B.legL : B.legR, lo = up + 1; this.loft(prof.map(([y, r, rz, z]) => [s * legX(y), y, z || 0, r, rz || r]), (x, y) => y > .84 && o.hip ? [up, B.hips, sm((y - .84) / .1)] : [up, lo, sm((.57 - y) / .14)], col, { seg: 10, ...o }); }
}
const torsoW = (x, y) => [B.hips, B.chest, sm((y - 1) / .2)];
const skirtW = (x, y) => { const t = sm((.95 - y) / .45) * .75; return [B.hips, x > 0 ? B.legL : B.legR, t * Math.min(1, Math.abs(x) * 9)]; };

export function buildPerson(L) {
  const b = new Body(), k = [.9, 1, 1.16][+L.build] || 1, pat = +L.pattern, G = L.gear, ink = '#14151c', chrome = '#a9b6bd';
  const cl = L.chrome === 'left' || L.chrome === 'both', cr = L.chrome === 'right' || L.chrome === 'both', cg = L.chrome === 'legs';
  /* flesh */
  b.loft([[0, .88, 0, .14 * k, .1 * k], [0, .98, 0, .15 * k, .108 * k], [0, 1.09, 0, .122 * k, .092 * k], [0, 1.3, .005, .165 * k, .112 * k], [0, 1.41, 0, .168 * k, .098 * k], [0, 1.47, 0, .08, .07]], torsoW, L.top === 'tank' || L.top === 'vest' ? L.topC : ink);
  b.loft([[0, 1.44, 0, .056, .056], [0, 1.58, .01, .05, .052]], (x, y) => [B.chest, B.head, sm((y - 1.47) / .08)], L.skin);
  b.loft([[0, 1.527, .035, .035, .035], [0, 1.55, .028, .068, .075], [0, 1.6, .018, .103, .115], [0, 1.67, .012, .12, .136], [0, 1.75, .004, .122, .14], [0, 1.81, 0, .098, .115], [0, 1.845, 0, .045, .055]], B.head, L.skin, { seg: 16, sq: 2.25 });
  for (const s of [1, -1]) {
    b.ball(s * .122, 1.665, 0, .018, .036, .024, B.head, L.skin);
    const metal = s > 0 ? cl : cr, c = metal ? chrome : L.skin;
    b.arm(s, [[.9, .03], [.98, .035], [1.1, .042], [1.17, .038], [1.28, .046], [1.42, .052], [1.46, .03]], c);
    b.ball(s * .286, .86, .008, .03, .055, .042, s > 0 ? B.foreL : B.foreR, c); b.ball(s * .262, .872, .04, .013, .032, .015, s > 0 ? B.foreL : B.foreR, c);
    if (metal) { b.arm(s, [[1.13, .05], [1.19, .05]], ink); b.arm(s, [[.95, .043], [.975, .043]], L.glow, { glow: 1 }); b.arm(s, [[1.33, .056], [1.37, .056]], ink); b.box(s * .305, 1.05, 0, .012, .11, .03, s > 0 ? B.foreL : B.foreR, L.glow, { glow: 1 }); }
    b.leg(s, L.legs === 'shorts' || L.legs === 'skirt' ? [[.07, .042], [.3, .055], [.5, .054], [.68, .068], [.74, .06]] : [[.07, .042], [.3, .05], [.42, .046]], cg ? chrome : L.legs === 'hakama' ? ink : L.skin);
    if (cg) { b.ball(s * .11, .5, .035, .05, .055, .045, B[s > 0 ? 'shinL' : 'shinR'], ink); b.leg(s, [[.2, .062], [.23, .064]], L.glow, { glow: 1 }); }
  }
  /* face */
  const eye = L.face !== 'visor' && L.face !== 'shades' && L.face !== 'goggles';
  if (eye) for (const s of [1, -1]) {
    b.ball(s * .046, 1.672, .134, .026, .0165, .014, B.head, '#f4f1de'); b.ball(s * .043, 1.671, .144, .0125, .0145, .007, B.head, L.chrome === 'none' ? ink : L.glow, { glow: L.chrome !== 'none' });
    b.box(s * .047, 1.688, .142, .058, .009, .016, B.head, ink, { rot: [0, s * .22, s * .1] }); b.box(s * .049, 1.712, .138, .056, .011, .014, B.head, L.hair === 'bald' ? ink : L.hairC, { rot: [0, s * .25, s * .16] });
  }
  b.spike(0, 1.62, .13, 0, .05, .012, .016, B.head, L.skin); b.ball(0, 1.626, .143, .015, .012, .015, B.head, L.skin); b.box(0, 1.582, .131, .046, .007, .01, B.head, '#5a2028');
  if (L.face === 'shades') { b.box(0, 1.678, .135, .21, .045, .035, B.head, ink); for (const s of [1, -1]) b.box(s * .115, 1.685, .07, .012, .014, .14, B.head, ink); }
  if (L.face === 'visor') { b.loft([[0, 1.645, .02, .132, .148], [0, 1.705, .015, .134, .15]], B.head, L.glow, { glow: 1, seg: 16, sq: 2.3 }); b.loft([[0, 1.705, .012, .137, .153], [0, 1.72, .012, .137, .153]], B.head, G, { seg: 16 }); }
  if (L.face === 'goggles') { b.loft([[0, 1.66, .01, .128, .143], [0, 1.695, .01, .13, .146]], B.head, G, { seg: 16 }); for (const s of [1, -1]) { b.ball(s * .05, 1.677, .142, .044, .04, .035, B.head, G); b.ball(s * .05, 1.677, .162, .031, .028, .02, B.head, L.glow, { glow: 1 }); } }
  if (L.face === 'paint') b.loft([[0, 1.655, .013, .1215, .1375], [0, 1.695, .011, .1235, .1395]], B.head, L.glow, { seg: 16, sq: 2.25 });
  if (L.face === 'mask' || L.face === 'resp' || L.face === 'oni') {
    b.loft([[0, 1.53, .045, .05, .05], [0, 1.56, .035, .086, .098], [0, 1.615, .025, .113, .128], [0, 1.642, .022, .119, .13]], B.head, L.face === 'mask' ? L.top2 : G, { seg: 16, sq: 2.2 });
    if (L.face === 'resp') for (const s of [1, -1]) { b.ball(s * .07, 1.575, .13, .038, .038, .035, B.head, chrome); b.ball(s * .076, 1.573, .154, .023, .023, .014, B.head, L.glow, { glow: 1 }); }
    if (L.face === 'oni') { for (const x of [-.045, -.015, .015, .045]) b.spike(x, 1.6, .148, 0, Math.abs(x) > .03 ? .045 : .026, .008, .012, B.head, '#f4f1de'); b.box(0, 1.565, .147, .1, .01, .01, B.head, L.glow, { glow: 1 }); }
  }
  /* hair */
  const H = L.hairC, covered = ['beanie', 'cap', 'bucket', 'kasa'].includes(L.head), cap = (lift, low, back = 0) => b.loft([[0, low, -.03, .121 + lift, .112 + lift], [0, 1.75, -.014, .125 + lift, .138 + lift], [0, 1.815, -.006, .102 + lift, .12 + lift], [0, 1.855 + lift, -.004 - back, .05, .062]], B.head, H, { seg: 16, sq: 2.2 });
  const hs = L.hair; if (hs !== 'bald') cap(hs === 'buzz' ? .003 : hs === 'mohawk' || hs === 'undercut' ? .002 : .016, hs === 'mohawk' ? 1.74 : 1.7);
  if (hs === 'crop') for (const x of [-.07, -.03, .01, .05, .08]) b.spike(x, 1.79, .1, .015, -.035, .045, .03, B.head, H);
  if (hs === 'shag') for (let i = 0; i < 15; i++) { const a = i / 15 * Math.PI * 2, f = Math.sin(a); b.spike(Math.cos(a) * .11, f > .5 ? 1.8 : 1.74, f * .12, Math.cos(a) * .05, f > .5 ? -.07 : -.15, f * .05, .036, B.head, H); }
  if (hs === 'bob') { b.loft([[0, 1.55, -.035, .148, .115], [0, 1.6, -.035, .152, .125], [0, 1.74, -.025, .143, .137]], B.head, H, { seg: 16, sq: 2.6 }); b.box(0, 1.765, .125, .2, .055, .035, B.head, H, { rot: [-.2, 0, 0] }); }
  if (hs === 'mohawk' && !covered) for (let i = 0; i < 8; i++) { const a = -.5 + i * .36; b.spike(0, 1.75 + Math.cos(a) * .08, Math.sin(-a + .4) * .13, 0, Math.cos(a - .3) * .19, -Math.sin(a - .3) * .13, .04, B.head, H, { thin: 1.2 }); }
  if (hs === 'spikes' && !covered) for (let i = 0; i < 20; i++) { const a = i * 2.4, h = i / 20, r = Math.sqrt(1 - h * h); b.spike(Math.cos(a) * .09 * r, 1.76 + h * .08, Math.sin(a) * .1 * r - .01, Math.cos(a) * .13 * r, .05 + h * .13, Math.sin(a) * .12 * r - .03, .036, B.head, H); }
  if (hs === 'undercut') { b.loft([[.03, 1.78, .01, .115, .135], [.05, 1.83, .02, .1, .13], [.05, 1.875, .03, .06, .09]], B.head, H, { seg: 12 }); for (let i = 0; i < 5; i++) b.spike(.06 + i * .012, 1.83 - i * .012, .12 - i * .045, .07, -.13, .03, .042, B.head, H); }
  if (hs === 'long') { b.loft([[0, 1.18, -.13, .1, .035], [0, 1.35, -.12, .13, .05], [0, 1.55, -.075, .143, .085], [0, 1.74, -.03, .141, .132]], (x, y) => [B.tail, B.head, sm((y - 1.35) / .22)], H, { seg: 14, sq: 2.4 }); for (const s of [1, -1]) b.loft([[s * .13, 1.32, .05, .018, .025], [s * .13, 1.55, .06, .024, .035], [s * .095, 1.79, .085, .03, .035]], B.head, H, { seg: 8 }); }
  if (hs === 'bun' && !covered) { b.ball(0, 1.905, -.05, .06, .055, .06, B.head, H); b.loft([[0, 1.85, -.045, .045, .045], [0, 1.868, -.045, .045, .045]], B.head, L.glow, { glow: 1, seg: 10 }); }
  if (hs === 'tails') for (const s of [1, -1]) { b.ball(s * .135, 1.77, -.04, .045, .045, .045, B.head, L.glow, { glow: 1 }); b.loft([[s * .25, 1.22, -.1, .008, .008], [s * .24, 1.42, -.09, .042, .042], [s * .2, 1.65, -.07, .05, .05], [s * .15, 1.78, -.045, .032, .032]], (x, y) => [B.tail, B.head, sm((y - 1.4) / .25)], H, { seg: 9 }); }
  if (hs === 'locs') for (let i = 0; i < 17; i++) { const a = Math.PI * (.93 + i / 16 * 1.14), l = .28 + (i * 7 % 5) * .035; b.loft([[Math.cos(a) * .165, 1.74 - l, Math.sin(a) * .15, .013, .013], [Math.cos(a) * .15, 1.68, Math.sin(a) * .14, .019, .019], [Math.cos(a) * .09, 1.81, Math.sin(a) * .1, .019, .019]], (x, y) => [B.head, B.tail, sm((1.62 - y) / .15) * .5], H, { seg: 6 }); }
  if (hs === 'afro') { if (covered) b.ball(0, 1.68, -.05, .185, .1, .15, B.head, H); else b.ball(0, 1.8, -.03, .2, .175, .19, B.head, H, { seg: 14 }); }
  /* headwear */
  const hd = L.head;
  if (hd === 'beanie') { b.loft([[0, 1.74, -.005, .143, .158], [0, 1.785, -.007, .143, .158]], B.head, L.top2, { seg: 16 }); b.loft([[0, 1.78, -.008, .136, .151], [0, 1.85, -.015, .115, .13], [0, 1.905, -.03, .05, .06]], B.head, G, { seg: 16 }); }
  if (hd === 'cap') { b.loft([[0, 1.755, -.005, .14, .154], [0, 1.83, -.008, .13, .145], [0, 1.885, -.01, .06, .07]], B.head, G, { seg: 16 }); b.loft([[0, 1.755, .17, .1, .085], [0, 1.768, .165, .104, .09]], B.head, L.top2, { seg: 14, sq: 2.6 }); }
  if (hd === 'phones') { b.loft([[0, 1.86, -.01, .1, .022], [0, 1.885, -.01, .07, .022]], B.head, G); for (const s of [1, -1]) { b.box(s * .125, 1.79, -.01, .02, .17, .035, B.head, G, { rot: [0, 0, s * .28] }); b.ball(s * .148, 1.675, 0, .032, .06, .055, B.head, G); b.ball(s * .173, 1.675, 0, .012, .035, .032, B.head, L.glow, { glow: 1 }); } }
  if (hd === 'bucket') { b.loft([[0, 1.735, 0, .215, .23], [0, 1.785, 0, .147, .162], [0, 1.87, 0, .12, .135], [0, 1.878, 0, .1, .11]], B.head, G, { seg: 16, pat, col2: L.top2 }); }
  if (hd === 'kasa') { b.loft([[0, 1.76, 0, .37, .37], [0, 1.775, 0, .37, .37], [0, 1.94, 0, .03, .03]], B.head, G, { seg: 18 }); b.loft([[0, 1.752, 0, .374, .374], [0, 1.76, 0, .374, .374]], B.head, L.glow, { seg: 18, glow: 1 }); }
  if (hd === 'ears') for (const s of [1, -1]) { b.spike(s * .085, 1.83, 0, s * .06, .17, 0, .05, B.head, G, { thin: .5 }); b.spike(s * .09, 1.845, .014, s * .042, .115, .004, .026, B.head, L.glow, { glow: 1, thin: .5 }); }
  if (hd === 'horns') for (const s of [1, -1]) { b.spike(s * .08, 1.79, .07, s * .07, .07, .045, .032, B.head, G); b.spike(s * .137, 1.85, .11, s * .012, .12, -.015, .021, B.head, L.glow, { glow: 1 }); }
  if (hd === 'halo') { const g = new THREE.TorusGeometry(.17, .011, 6, 28); g.rotateX(1.35); g.translate(0, 1.98, -.04); b.put([...g.attributes.position.array], [...g.index.array], B.head, L.glow, { glow: 1 }); }
  /* legs */
  const lc = L.legsC, lg = (prof, o) => { for (const s of [1, -1]) b.leg(s, prof, lc, { hip: 1, pat: L.legs === 'slim' ? 0 : pat && L.pattern === '4' ? 4 : 0, col2: L.top2, ...o }); };
  const seat = () => b.loft([[0, .85, 0, .15 * k, .112 * k], [0, .95, 0, .163 * k, .12 * k], [0, 1.03, 0, .143 * k, .108 * k]], torsoW, lc);
  if (L.legs !== 'skirt') seat(); b.loft([[0, 1.005, 0, .15 * k, .115 * k], [0, 1.04, 0, .144 * k, .11 * k]], torsoW, G);
  if (L.legs === 'slim') lg([[.1, .056], [.3, .065], [.5, .063], [.7, .083], [.94, .095]]);
  if (L.legs === 'cargo' || L.legs === 'plated') { lg([[.09, .07], [.15, .095], [.32, .093], [.5, .085], [.7, .1], [.94, .102]]); for (const s of [1, -1]) { b.box(s * .205, .66, 0, .045, .15, .11, s > 0 ? B.legL : B.legR, lc); b.box(s * .215, .73, 0, .04, .03, .118, s > 0 ? B.legL : B.legR, L.top2); } }
  if (L.legs === 'plated') for (const s of [1, -1]) { b.ball(s * .115, .5, .06, .068, .085, .05, s > 0 ? B.shinL : B.shinR, G); b.box(s * .115, .33, .088, .08, .22, .03, s > 0 ? B.shinL : B.shinR, G); b.box(s * .115, .34, .106, .012, .17, .01, s > 0 ? B.shinL : B.shinR, L.glow, { glow: 1 }); }
  if (L.legs === 'wide') lg([[.035, .145], [.3, .125], [.5, .11], [.7, .108], [.94, .102]]);
  if (L.legs === 'shorts') lg([[.44, .118], [.5, .115], [.7, .11], [.94, .102]]);
  if (L.legs === 'strap') { lg([[.09, .055], [.13, .08], [.34, .078], [.5, .075], [.7, .096], [.94, .1]]); for (const s of [1, -1]) { for (const y of [.26, .62, .74]) b.leg(s, [[y, .1 - (y < .5 ? .014 : 0)], [y + .025, .1 - (y < .5 ? .014 : 0)]], G); b.box(s * .22, .56, -.02, .02, .3, .025, s > 0 ? B.legL : B.legR, L.glow, { glow: 1 }); } }
  if (L.legs === 'skirt') { b.loft([[0, .68, 0, .235 * k, .2 * k], [0, .74, 0, .222 * k, .185 * k], [0, .9, 0, .175 * k, .135 * k], [0, 1.03, 0, .14 * k, .105 * k]], skirtW, lc, { seg: 20, pat, col2: L.top2 }); for (const s of [1, -1]) b.leg(s, [[.1, .054], [.5, .062], [.64, .074]], ink); }
  if (L.legs === 'hakama') b.loft([[0, .1, 0, .3 * k, .24 * k], [0, .4, 0, .25 * k, .2 * k], [0, .8, 0, .18 * k, .145 * k], [0, 1.04, 0, .145 * k, .11 * k]], skirtW, lc, { seg: 22, pat: 5, col2: ink });
  /* shoes */
  for (const s of [1, -1]) {
    const x = s * .122, bn = s > 0 ? B.shinL : B.shinR, c = L.feetC, f = L.feet, lift = f === 'platform' ? .075 : 0;
    b.loft([[x, .0, .045, .062, .145], [x, .035, .045, .064, .148]], bn, f === 'sneaker' ? L.top2 : ink, { sq: 3 });
    if (lift) b.loft([[x, .03, .045, .066, .15], [x, .1, .04, .066, .148]], bn, L.glow, { sq: 3, glow: 1 });
    b.loft([[x, .033 + lift, .045, .06, .143], [x, .075 + lift, .035, .058, .13], [x, .12 + lift, -.002, .055, .082], [x, .17 + lift, -.012, .05, .058]], bn, c, { sq: 2.4 });
    if (f === 'boot') { b.loft([[x, .14, -.005, .067, .072], [x, .29, 0, .07, .074], [x, .305, 0, .062, .066]], bn, c); b.box(x, .2, .065, .05, .12, .015, bn, L.top2); }
    if (f === 'high' || f === 'platform') { b.loft([[x, .14, -.004, .066, .07], [x, .3, 0, .074, .08], [x, f === 'high' ? .47 : .34, 0, .08, .084]], bn, c); if (f === 'high') for (const y of [.2, .3, .4]) b.loft([[x, y, 0, .08, .087], [x, y + .022, 0, .082, .089]], bn, G); }
    if (f === 'split') { b.box(x + s * .012, .06, .19, .008, .06, .03, bn, ink); b.loft([[x, .15, -.004, .058, .062], [x, .32, 0, .062, .066]], bn, c); }
  }
  /* tops */
  const T = L.topC, T2 = L.top2, tp = L.top, P = { pat, col2: T2 };
  const trunk = (lo, r, o = {}) => b.loft([[0, lo, 0, (.158 + r) * k, (.115 + r) * k], [0, Math.max(lo + .05, 1.1), 0, (.142 + r) * k, (.105 + r) * k], [0, 1.3, .004, (.172 + r) * k, (.118 + r) * k], [0, 1.4, 0, (.178 + r * .8) * k, (.106 + r * .8) * k], [0, 1.465, -.004, .105, .085], [0, 1.485, -.006, .075, .072]], o.w || torsoW, o.c || T, { seg: 16, sq: 2.3, ...P, ...o });
  const sleeves = (y0, r, o = {}) => { for (const s of [1, -1]) b.arm(s, [[y0, r], [Math.max(y0 + .02, 1.14), r + .006], [1.3, r + .008], [1.41, r + .012], [1.465, r * .55]], o.c || T, { ...P, ...o }); };
  const cuff = (y, r, c) => { for (const s of [1, -1]) b.arm(s, [[y, r], [y + .035, r]], c || T2); };
  if (tp === 'tee') { trunk(.93, .028); sleeves(1.2, .082); b.box(0, 1.27, .15 * k, .13, .11, .012, B.chest, T2); }
  if (tp === 'tank') { trunk(1.0, .008); }
  if (tp === 'hoodie') { trunk(.92, .036); sleeves(.95, .064); cuff(.93, .05); b.loft([[0, .9, 0, .185 * k, .142 * k], [0, .94, 0, .192 * k, .15 * k]], torsoW, T2, { seg: 16 }); b.loft([[0, 1.42, -.05, .11, .09], [0, 1.47, -.075, .135, .1], [0, 1.53, -.095, .115, .075]], B.chest, T, { seg: 12 }); b.box(0, 1.05, .14 * k, .19, .12, .03, B.hips, T); for (const s of [1, -1]) b.box(s * .035, 1.36, .137 * k, .009, .15, .009, B.chest, T2); }
  if (tp === 'bomber') { trunk(1.06, .05); sleeves(.97, .078); cuff(.94, .056); b.loft([[0, 1.03, 0, .182 * k, .14 * k], [0, 1.075, 0, .192 * k, .152 * k]], torsoW, T2, { seg: 16 }); b.loft([[0, 1.45, -.004, .1, .088], [0, 1.505, -.008, .088, .082]], B.chest, T2); b.box(0, 1.26, .167 * k, .016, .34, .014, B.chest, T2); b.box(.105 * k, 1.33, .15 * k, .07, .03, .02, B.chest, L.glow, { glow: 1, rot: [0, .35, 0] }); for (const s of [1, -1]) b.arm(s, [[1.27, .092], [1.33, .094]], T2); }
  if (tp === 'raincoat') { b.loft([[0, .62, 0, .265 * k, .225 * k], [0, .9, 0, .215 * k, .172 * k], [0, 1.1, 0, .19 * k, .15 * k], [0, 1.3, 0, .2 * k, .145 * k], [0, 1.41, 0, .196 * k, .125 * k], [0, 1.49, -.005, .085, .08]], (x, y) => y < .95 ? skirtW(x, y) : torsoW(x, y), T, { seg: 18, ...P }); sleeves(.94, .072); cuff(.93, .078, L.glow); b.loft([[0, .612, 0, .27 * k, .23 * k], [0, .635, 0, .27 * k, .23 * k]], skirtW, L.glow, { seg: 18, glow: 1 }); b.loft([[0, 1.43, -.05, .115, .095], [0, 1.5, -.08, .14, .1], [0, 1.55, -.1, .11, .07]], B.chest, T); b.box(0, 1.15, .165 * k, .02, .5, .015, B.chest, T2); }
  if (tp === 'puffer') { for (const [y, r] of [[.98, .075], [1.09, .08], [1.2, .092], [1.31, .1], [1.41, .07]]) b.loft([[0, y - .062, 0, (.135 + r * .75) * k, (.1 + r * .75) * k], [0, y - .03, 0, (.15 + r) * k, (.112 + r) * k], [0, y + .03, 0, (.15 + r) * k, (.112 + r) * k], [0, y + .062, 0, (.135 + r * .7) * k, (.1 + r * .7) * k]], torsoW, T, { seg: 16, sq: 2.4, ...P }); for (const s of [1, -1]) for (const y of [.97, 1.06, 1.15, 1.24, 1.33, 1.42]) b.arm(s, [[y - .048, .066], [y - .02, .088], [y + .02, .088], [y + .048, .066]], T, P); b.loft([[0, 1.45, -.004, .125, .115], [0, 1.5, -.006, .14, .128], [0, 1.555, -.01, .115, .11]], B.chest, T2, { seg: 14 }); b.box(0, 1.22, .21 * k, .02, .46, .015, B.chest, T2); }
  if (tp === 'wrap') { trunk(.9, .034); for (const s of [1, -1]) b.arm(s, [[.99, .125, .095], [1.02, .125, .095], [1.16, .096], [1.3, .08], [1.41, .076], [1.46, .04]], T, P); for (const s of [1, -1]) b.box(s * .052, 1.33, .142 * k, .05, .27, .02, B.chest, T2, { rot: [-.08, 0, -s * .42] }); b.loft([[0, 1.02, 0, .186 * k, .146 * k], [0, 1.12, 0, .184 * k, .145 * k]], torsoW, T2, { seg: 16 }); b.loft([[0, 1.055, 0, .19 * k, .15 * k], [0, 1.075, 0, .19 * k, .15 * k]], torsoW, L.glow, { seg: 16, glow: 1 }); b.loft([[0, .78, 0, .215 * k, .172 * k], [0, 1.02, 0, .183 * k, .142 * k]], skirtW, T, { seg: 16, ...P }); }
  if (tp === 'vest') { trunk(1.04, .036, { c: T2, pat: 0 }); b.box(0, 1.3, .14 * k, .23 * k, .19, .05, B.chest, T); b.box(0, 1.12, .135 * k, .2 * k, .12, .045, B.chest, T); b.box(0, 1.25, -.145 * k, .24 * k, .26, .04, B.chest, T); b.box(.06, 1.35, .17 * k, .07, .022, .01, B.chest, L.glow, { glow: 1 }); for (const s of [1, -1]) { b.box(s * .115 * k, 1.44, 0, .06, .035, .2, B.chest, T); b.ball(s * .215, 1.43, 0, .075, .055, .08, s > 0 ? B.armL : B.armR, T); b.box(s * .055, 1.06, .155 * k, .07, .08, .045, B.hips, G); } }
  if (tp === 'trench') { b.loft([[0, .3, -.03, .27 * k, .23 * k], [0, .6, -.02, .23 * k, .19 * k], [0, .95, 0, .175 * k, .138 * k], [0, 1.08, 0, .165 * k, .13 * k], [0, 1.3, 0, .2 * k, .146 * k], [0, 1.42, 0, .205 * k, .125 * k], [0, 1.485, 0, .09, .08]], (x, y) => { if (y >= .95) return torsoW(x, y); const w = skirtW(x, y); w[2] = Math.min(.95, w[2] * 1.28); return w; }, T, { seg: 18, sq: 2.3, ...P }); sleeves(.94, .068); cuff(.99, .078); b.loft([[0, 1.02, 0, .176 * k, .14 * k], [0, 1.065, 0, .174 * k, .138 * k]], torsoW, T2, { seg: 18 }); b.box(.02, 1.043, .145 * k, .05, .06, .02, B.hips, L.glow, { glow: 1 }); for (const s of [1, -1]) { b.box(s * .075, 1.38, .125 * k, .085, .17, .022, B.chest, T2, { rot: [-.12, s * .3, -s * .3] }); b.box(s * .075, 1.51, -.01, .022, .11, .17, B.chest, T, { rot: [0, 0, -s * .22] }); } b.box(0, .62, .21 * k, .02, .62, .02, B.hips, ink, { rot: [-.13, 0, 0] }); }
  if (tp === 'poncho') { trunk(.98, .012, { c: ink, pat: 0 }); b.loft([[.06, .86, 0, .3 * k, .22 * k], [.03, 1.08, 0, .315 * k, .215 * k], [0, 1.3, 0, .27 * k, .17 * k], [0, 1.43, 0, .2 * k, .125 * k], [0, 1.51, 0, .095, .09]], (x, y) => [B.chest, x > 0 ? B.armL : B.armR, Math.min(.4, Math.abs(x) * 1.2) * sm((1.45 - y) / .2)], T, { seg: 18, ...P }); b.loft([[.062, .85, 0, .306 * k, .226 * k], [.058, .885, 0, .306 * k, .226 * k]], (x) => [B.chest, x > 0 ? B.armL : B.armR, Math.min(.4, Math.abs(x) * 1.2)], T2, { seg: 18 }); b.loft([[0, 1.46, 0, .12, .11], [0, 1.54, 0, .125, .115], [0, 1.565, 0, .1, .095]], B.chest, T2, { seg: 14 }); }
  /* neck and back */
  if (L.neck === 'scarf') { b.loft([[0, 1.45, .005, .115, .11], [0, 1.49, .008, .13, .125], [0, 1.545, .008, .115, .11]], B.chest, T2, { seg: 12 }); b.loft([[.08, 1.05, -.2, .05, .014], [.07, 1.3, -.17, .045, .016], [.05, 1.49, -.1, .04, .025]], (x, y) => [B.tail, B.chest, sm((y - 1.35) / .12)], T2, { seg: 8 }); }
  if (L.neck === 'chain') for (let i = 0; i < 13; i++) { const a = Math.PI * i / 12; b.ball(Math.cos(a) * .1, 1.46 - Math.sin(a) * .15, .06 + Math.sin(a) * .12 * k, .015, .015, .012, B.chest, '#c9a36a', { seg: 6 }); }
  if (L.neck === 'collar') b.loft([[0, 1.5, .006, .075, .075], [0, 1.53, .008, .075, .075]], (x, y) => [B.chest, B.head, .5], L.glow, { glow: 1, seg: 12 });
  const back = -(.15 + (tp === 'puffer' ? .07 : tp === 'poncho' ? .05 : .03)) * k;
  if (L.back === 'sling') { b.box(-.03, 1.18, back - .03, .24, .17, .08, B.chest, G, { rot: [0, 0, .5] }); b.box(0, 1.27, .172 * k + (tp === 'puffer' ? .05 : 0), .035, .46, .012, B.chest, G, { rot: [-.05, 0, -.72] }); }
  if (L.back === 'pack') { b.box(0, 1.23, back - .06, .28, .38, .15, B.chest, G); b.box(0, 1.44, back - .06, .3, .06, .17, B.chest, T2); b.box(0, 1.16, back - .145, .19, .15, .03, B.chest, T2); b.box(0, 1.33, back - .14, .16, .018, .012, B.chest, L.glow, { glow: 1 }); for (const s of [1, -1]) b.box(s * .1 * k, 1.31, .16 * k + (tp === 'puffer' ? .05 : 0), .035, .25, .012, B.chest, G); }
  if (L.back === 'tube') { b.box(.02, 1.3, back - .04, .07, .68, .07, B.chest, G, { rot: [0, 0, -.6] }); b.box(.235, 1.612, back - .04, .05, .14, .05, B.chest, L.glow, { glow: 1, rot: [0, 0, -.6] }); }
  if (L.back === 'cape') b.loft([[.03, .5, back - .1, .25, .03], [.02, .9, back - .06, .22, .03], [0, 1.42, back + .03, .17, .03], [0, 1.47, back + .06, .12, .03]], (x, y) => [B.tail, B.chest, sm((y - 1.2) / .25)], T2, { seg: 14, sq: 3 });
  if (L.back === 'rig') { b.box(0, 1.25, back - .035, .2, .26, .09, B.chest, G); for (const [x, h] of [[-.08, .5], [0, .7], [.08, .42]]) { b.box(x, 1.36 + h / 2, back - .05, .012, h, .012, B.chest, chrome); b.ball(x, 1.37 + h, back - .05, .018, .018, .018, B.chest, L.glow, { glow: 1 }); } b.box(0, 1.24, back - .085, .12, .05, .012, B.chest, L.glow, { glow: 1 }); }

  /* one geometry, one skeleton, two draws (ink line, then colour) */
  const g = new THREE.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
  F('position', b.p, 3); F('normal', b.n, 3); F('aCol', b.c, 3); F('aCol2', b.d, 3); F('aFx', b.f, 2); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(b.si, 4)); F('skinWeight', b.sw, 4); g.setIndex(b.ix);
  const bones = REST.map(() => new THREE.Bone()); REST.forEach(([x, y, z, p], i) => { if (p < 0) bones[i].position.set(x, y, z); else { bones[i].position.set(x - REST[p][0], y - REST[p][1], z - REST[p][2]); bones[p].add(bones[i]); } });
  const group = new THREE.Group(); group.add(bones[0]); group.updateMatrixWorld(true); const sk = new THREE.Skeleton(bones), sph = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.5);
  for (const m of [inkMat, lineMat]) { const s = new THREE.SkinnedMesh(g, m); s.boundingSphere = sph; group.add(s); s.bind(sk, new THREE.Matrix4()); }
  const shadow = new THREE.Mesh(shadowGeo, shadowMat); shadow.position.y = .02; shadow.renderOrder = 3; group.add(shadow);
  const hipY = .95 + (L.feet === 'platform' ? .03 : 0);
  let ph = Math.random() * 6, blend = 0, wave = 0;
  return {
    group, bones, geo: g,
    // speed in metres a second; mood 'talk' moves the hands
    animate(dt, speed, mood) {
      const run = clamp((speed - 2.4) / 3, 0, 1), mv = clamp(speed / 1.1, 0, 1); blend += (mv - blend) * Math.min(1, dt * 9); wave += ((mood === 'talk' ? 1 : 0) - wave) * Math.min(1, dt * 6);
      ph += dt * (speed > .1 ? 4.6 + speed * 1.15 : 1.6); const s = Math.sin(ph), c = Math.cos(ph), m = blend, R = bones, st = .5 + run * .45, t = ph;
      R[7].rotation.x = -s * st * m - run * .12 * m; R[9].rotation.x = s * st * m - run * .12 * m;
      R[8].rotation.x = (Math.max(0, c) * (.75 + run * .85) + .06) * m; R[10].rotation.x = (Math.max(0, -c) * (.75 + run * .85) + .06) * m;
      const idle = (1 - m) * Math.sin(t) * .02;
      R[3].rotation.set(s * (.42 + run * .5) * m - wave * (.45 + Math.sin(t * 2.1) * .22) + idle, 0, .07 + run * .1 * m); R[5].rotation.set(-s * (.42 + run * .5) * m - wave * (.2 + Math.sin(t * 1.7 + 1) * .15) - idle, 0, -.07 - run * .1 * m);
      R[4].rotation.x = -.15 - (run * 1.25 + .15) * m - wave * (.9 + Math.sin(t * 2.6) * .35); R[6].rotation.x = -.15 - (run * 1.25 + .15) * m - wave * (.6 + Math.sin(t * 2.2) * .3);
      R[0].position.y = hipY + Math.abs(c) * (.022 + run * .045) * m - .012 * m; R[0].rotation.y = s * .1 * m; R[1].rotation.set(.03 + run * .2 * m + idle, -s * .17 * m, 0); R[2].rotation.set(-run * .13 * m + wave * Math.sin(t * 2.3) * .05, wave * Math.sin(t * .9) * .1, wave * Math.sin(t * 1.3) * .05);
      R[11].rotation.x = (.1 + run * .75) * m + Math.abs(s) * .1 * m + Math.abs(idle) * 2;
    },
    dispose() { g.dispose(); sk.dispose(); },
  };
}
const shadowGeo = new THREE.CircleGeometry(.42, 18).rotateX(-Math.PI / 2);
const shadowMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){gl_FragColor=vec4(0.,0.,.02,.55*smoothstep(.5,.3,length(u)));}' });
