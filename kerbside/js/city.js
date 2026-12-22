// Kerbside: the city. Blocks are built from their coordinates, so the same corner is always the same corner.
import * as THREE from 'three';
import { U, FOG } from './art.js';
import { DISTRICTS, districtOf, PITCH, HALF, KERB, RADIUS, SHOPS, hash, rng, pick, clamp } from './data.js';

const col = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const HASHG = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;

/* ---------- solid things: walls with windows, props ---------- */
const wallMat = new THREE.ShaderMaterial({
  uniforms: U,
  vertexShader: `attribute vec3 aCol;attribute vec2 aUv;attribute vec4 aBox;varying vec3 vC;varying vec2 vU;varying vec4 vB;varying vec3 vN;varying vec3 vW;void main(){vC=aCol;vU=aUv;vB=aBox;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec3 vC;varying vec2 vU;varying vec4 vB;varying vec3 vN;varying vec3 vW;uniform vec3 uRim;uniform float uDot;uniform float uDim;${HASHG}${FOG}
  void main(){vec3 N=normalize(vN);float d=distance(vW,cameraPosition),sd=floor(vB.w*4.+.5)*.25;
  if(vB.z<-.5){gl_FragColor=vec4(fogged(vC*(1.1),d*.8,vW.y),1.);return;}
  vec2 dp=mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/uDot;float ht=(length(fract(dp)-.5)-.38)*smoothstep(90.,20.,d);
  float side=N.x*.62+N.z*.38+N.y*.8;vec3 c=vC*mix(vec3(.27,.4,.56),vec3(1.),smoothstep(-.02,.04,side+ht*.5));
  c+=uRim*.17*exp(-vW.y*.16)*(.62+ht);
  if(vB.z>.5&&abs(N.y)<.5){vec2 cs=vB.z<1.5?vec2(2.5,3.1):vB.z<2.5?vec2(6.4,3.5):vB.z<3.5?vec2(1.9,9.):vec2(3.05,2.75);
   vec2 g=vU/cs,id=floor(g),f=fract(g);float fw=max(fwidth(g.x),fwidth(g.y));vec2 hw=vB.z<1.5?vec2(.27,.27):vB.z<2.5?vec2(.45,.2):vB.z<3.5?vec2(.2,.46):vec2(.3,.24);
   vec2 q=abs(f-.5)-hw;float m=1.-smoothstep(-fw,fw,max(q.x,q.y));float fr=1.-smoothstep(-fw,fw,max(q.x,q.y)-.05);float hs=h1(floor(id+.5)*.37+sd*.713),k=h1(floor(id+.5)*.61+sd*.291);
   float lit=step(vB.z>1.5&&vB.z<3.5?.52:.66,hs)*uDim;vec3 w=k<.45?vec3(1.,.78,.42):k<.7?vec3(.97,.93,.78):k<.86?uRim:vec3(.5,.9,.9);
   vec3 on=w*(.62+.5*k)*(1.-.35*step(.62,fract(f.y*3.+k*3.))*step(.5,k)),off=c*.42;vec3 far=mix(c,w*.75,.34*lit);
   float keep=step(4.2,vU.y)*step(vU.y,vB.y-1.);vec3 win=mix(off,on,lit);c=mix(c,vec3(.03,.03,.05),fr*keep*(1.-smoothstep(.1,.4,fw)));c=mix(c,win,m*keep*(1.-smoothstep(.35,1.,fw)));c=mix(c,far,keep*smoothstep(.35,1.,fw)*.7);}
  vec2 e=min(vU,vB.xy-vU);float ed=min(e.x,e.y),aw=fwidth(ed),lw=vB.y>4.?.09:.028;c=mix(c,vec3(.03,.03,.05),(1.-smoothstep(lw,lw+aw*1.4,ed))*smoothstep(130.,40.,d));
  gl_FragColor=vec4(fogged(c,d,vW.y),1.);}`,
});
class Solid {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.b = []; this.ix = []; }
  quad(P, N, w, h, c, style, seed) { const i = this.p.length / 3; for (const q of P) this.p.push(...q); for (let k = 0; k < 4; k++) { this.n.push(...N); this.c.push(...c); this.b.push(w, h, style, seed); } this.u.push(0, 0, w, 0, w, h, 0, h); this.ix.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  box(x, y, z, w, h, d, c, style = 0, seed = 0, rot = 0) {      // centre x,z; base y
    c = typeof c === 'number' ? col(c) : c; const a = w / 2, b = d / 2, C = Math.cos(rot), S = Math.sin(rot), v = (X, Y, Z) => [x + X * C + Z * S, y + Y, z - X * S + Z * C], n = (X, Z) => [X * C + Z * S, 0, -X * S + Z * C];
    this.quad([v(-a, 0, b), v(a, 0, b), v(a, h, b), v(-a, h, b)], n(0, 1), w, h, c, style, seed); this.quad([v(a, 0, -b), v(-a, 0, -b), v(-a, h, -b), v(a, h, -b)], n(0, -1), w, h, c, style, seed + 1);
    this.quad([v(a, 0, b), v(a, 0, -b), v(a, h, -b), v(a, h, b)], n(1, 0), d, h, c, style, seed + 2); this.quad([v(-a, 0, -b), v(-a, 0, b), v(-a, h, b), v(-a, h, -b)], n(-1, 0), d, h, c, style, seed + 3);
    this.quad([v(-a, h, b), v(a, h, b), v(a, h, -b), v(-a, h, -b)], [0, 1, 0], w, d, c, style < 0 ? style : 0, seed); if (y > .4) this.quad([v(-a, 0, -b), v(a, 0, -b), v(a, 0, b), v(-a, 0, b)], [0, -1, 0], w, d, c, style < 0 ? style : 0, seed);
  }
  drum(x, y, z, r, h, c, r2 = r, style = 0) { c = typeof c === 'number' ? col(c) : c; const S = 14; for (let k = 0; k < S; k++) { const a = k / S * 6.2832, b = (k + 1) / S * 6.2832, m = (a + b) / 2, A = [Math.cos(b), Math.sin(b)], Bb = [Math.cos(a), Math.sin(a)]; this.quad([[x + A[0] * r, y, z + A[1] * r], [x + Bb[0] * r, y, z + Bb[1] * r], [x + Bb[0] * r2, y + h, z + Bb[1] * r2], [x + A[0] * r2, y + h, z + A[1] * r2]], [Math.cos(m), 0, Math.sin(m)], 99, h, c, style, 0); this.quad([[x, y + h, z], [x + A[0] * r2, y + h, z + A[1] * r2], [x + Bb[0] * r2, y + h, z + Bb[1] * r2], [x, y + h, z]], [0, 1, 0], 99, 99, c, style, 0); } }
  mesh() { const g = new THREE.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); F('position', this.p, 3); F('normal', this.n, 3); F('aCol', this.c, 3); F('aUv', this.u, 2); F('aBox', this.b, 4); g.setIndex(this.ix); return new THREE.Mesh(g, wallMat); }
}

/* ---------- signs: one painted sheet. 0-15 tall, 16-31 wide; wide 0-5 are the shops, 10-15 carry today's adverts ---------- */
const TALL = ['らーめん', 'PAWN', 'KOPI', '電気', 'NOVA', 'TEETH', '質屋', 'LOANS', 'MANDI', '薬局', 'VAT 9', 'HOTEL', 'KARAOKE', '修理', 'OPAL', 'EELS'];
const WIDE = ['NOODLE', 'THREADS', 'CLINIC', 'WE BUY', 'CAPSULE', 'ASK OTTO', 'HALLORAN-VOSS', 'TESSERA', 'SUNDA BIO', 'MAKO CIVIL'];
export const DEFAULT_ADS = ['SLEEP LESS', 'OWE LESS*', 'SMILE: IT SEES', 'NEW LUNGS', 'BE LEASED', 'EAT GREY'];
const INKS = [['#ff4a2e', '#ffe9c9'], ['#ffd23f', '#14151c'], ['#14151c', '#5ee6f2'], ['#f4f1de', '#b5232f'], ['#14675c', '#d8f03c'], ['#ff3d6e', '#14151c'], ['#14151c', '#ffd23f'], ['#22315e', '#ff8a3c']];
const sheet = document.createElement('canvas'); sheet.width = 2048; sheet.height = 1024;
const sheetTex = new THREE.CanvasTexture(sheet); sheetTex.anisotropy = 4;
export function paintSigns(ads = DEFAULT_ADS) {
  const g = sheet.getContext('2d'), F = s => `400 ${s}px "Dela Gothic One","Arial Black",Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const panel = (x, y, w, h, k) => { const [bg, fg] = INKS[k % INKS.length]; g.fillStyle = bg; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = fg; g.globalAlpha = .2; if (k % 3 === 0) for (let a = 0; a < w + h; a += 14) for (let b = 0; b < h; b += 14) { g.beginPath(); g.arc(x + a, y + b, 5 * b / h, 0, 7); g.fill(); } if (k % 3 === 1) { g.beginPath(); g.arc(x + w * .8, y + h * .3, Math.min(w, h) * .7, 0, 7); g.fill(); } g.globalAlpha = 1; g.restore(); g.strokeStyle = fg; g.lineWidth = 7; g.strokeRect(x + 7, y + 7, w - 14, h - 14); g.fillStyle = fg; };
  TALL.forEach((t, i) => { const x = i * 128; panel(x, 0, 128, 512, i * 3 + 1); const ch = [...t], s = Math.min(98, 440 / ch.length); g.font = F(s); ch.forEach((c, k) => g.fillText(c, x + 64, 256 + (k - (ch.length - 1) / 2) * s * 1.06, 100)); });
  for (let i = 0; i < 16; i++) { const x = (i % 4) * 512, y = 512 + (i >> 2) * 128; panel(x, y, 512, 128, i * 5 + 1); const t = String(i < 10 ? WIDE[i] : ads[i - 10] || DEFAULT_ADS[i - 10]).toUpperCase().slice(0, 18); g.font = F(74); g.fillText(t, x + 256, y + 68, 464); }
  sheetTex.needsUpdate = true;
}
const signVert = `attribute vec2 aUv;attribute vec2 aQ;attribute float aSeed;varying vec2 vU;varying vec2 vQ;varying float vS;varying vec3 vW;void main(){vU=aUv;vQ=aQ;vS=aSeed;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const signFrag = mir => `uniform sampler2D uMap;uniform float uTime;uniform float uWet;varying vec2 vU;varying vec2 vQ;varying float vS;varying vec3 vW;${HASHG}${FOG}void main(){vec2 u=vU;if(!gl_FrontFacing)u.x+=(1.-2.*vQ.x)*(vU.y>.5?.0625:.25);${mir ? 'u.x+=(vn(vec2(vW.x+vW.z,vW.y*2.2+uTime*1.6))-.5)*.02;' : ''}vec3 c=texture2D(uMap,u${mir ? ',3.4' : ''}).rgb;float fl=vS>.86?step(.25,h1(vec2(floor(uTime*9.),vS))):1.;c*=(.22+.98*fl);${mir ? 'float wv=(vn(vec2((vW.x+vW.z)*1.5,vW.y*3.+uTime*2.))-.5)*.35;vec2 e=smoothstep(vec2(.0),vec2(.3),min(vQ,1.-vQ)+wv);float k=e.x*e.y*exp(vW.y*.1)*uWet;c=mix(uFog*.13+vec3(.01,.015,.03),c,k);' : ''}gl_FragColor=vec4(fogged(c,distance(vW,cameraPosition)*${mir ? '1.' : '.72'},abs(vW.y)),1.);}`;
const signU = { ...U, uMap: { value: sheetTex } };
const signMat = new THREE.ShaderMaterial({ uniforms: signU, vertexShader: signVert, fragmentShader: signFrag(false), side: THREE.DoubleSide });
const mirrorMat = new THREE.ShaderMaterial({ uniforms: signU, vertexShader: signVert, fragmentShader: signFrag(true), side: THREE.DoubleSide });
class Signs {
  constructor() { this.p = []; this.u = []; this.s = []; this.q = []; this.ix = []; }
  // centre, size, facing (angle about y), cell
  add(x, y, z, w, h, rot, cell, seed) { const C = Math.cos(rot) * w / 2, S = -Math.sin(rot) * w / 2, i = this.p.length / 3, k = cell - 16, u = cell < 16 ? [cell / 16, .5, (cell + 1) / 16, 1] : [(k % 4) / 4, .5 - ((k >> 2) + 1) / 8, (k % 4 + 1) / 4, .5 - (k >> 2) / 8]; this.p.push(x - C, y - h / 2, z - S, x + C, y - h / 2, z + S, x + C, y + h / 2, z + S, x - C, y + h / 2, z - S); this.u.push(u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]); this.q.push(0, 0, 1, 0, 1, 1, 0, 1); for (let q = 0; q < 4; q++) this.s.push(seed); this.ix.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  geo() { const g = new THREE.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); F('position', this.p, 3); F('aUv', this.u, 2); F('aQ', this.q, 2); F('aSeed', this.s, 1); g.setIndex(this.ix); return g; }
}

/* ---------- light on the ground and in the air ---------- */
const glowMat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: `attribute vec3 aCol;attribute vec2 aUv;varying vec3 vC;varying vec2 vU;varying float vD;void main(){vC=aCol;vU=aUv;vec4 w=modelMatrix*vec4(position,1.);vD=distance(w.xyz,cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `varying vec3 vC;varying vec2 vU;varying float vD;void main(){float a=max(0.,1.-length(vU));gl_FragColor=vec4(vC*a*a*exp(-vD*.012),1.);}` });
class Glows {
  constructor() { this.p = []; this.u = []; this.c = []; this.ix = []; }
  floor(x, z, rx, rz, c, k = .5) { this.q([[x - rx, .035, z + rz], [x + rx, .035, z + rz], [x + rx, .035, z - rz], [x - rx, .035, z - rz]], c, k); }
  wall(x, y, z, w, h, rot, c, k) { const C = Math.cos(rot) * w, S = -Math.sin(rot) * w; this.q([[x - C, y - h, z - S], [x + C, y - h, z + S], [x + C, y + h, z + S], [x - C, y + h, z - S]], c, k); }
  q(P, c, k) { const i = this.p.length / 3; for (const v of P) { this.p.push(...v); this.c.push(...col(c).map(n => n * k)); } this.u.push(-1, -1, 1, -1, 1, 1, -1, 1); this.ix.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  mesh() { const g = new THREE.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); F('position', this.p, 3); F('aUv', this.u, 2); F('aCol', this.c, 3); g.setIndex(this.ix); const m = new THREE.Mesh(g, glowMat); m.renderOrder = 2; return m; }
}

/* ---------- places: where each shop stands ---------- */
export const PLACES = [];
{
  const by = {}; for (let i = -RADIUS; i <= RADIUS; i++) for (let j = -RADIUS; j <= RADIUS; j++) (by[districtOf(i, j)] ||= []).push([i, j]);
  for (const d in DISTRICTS) {
    const L = by[d].filter(([i, j]) => Math.hypot(i, j) < 8.5).sort((a, b) => hash(a[0], a[1], 77) - hash(b[0], b[1], 77)); let n = 0;
    for (const kind of ['noodle', 'threads', 'clinic', 'pawn', 'hotel', 'fixer', 'noodle']) { const [i, j] = L[n++ % L.length], off = (hash(i, j, 5) % 24) - 12; PLACES.push({ id: `${d}-${kind}-${n}`, kind, district: d, i, j, x: i * PITCH + off, z: j * PITCH + 22.6, name: SHOPS[kind].name }); }
  }
  // the start: the shops you need first stand together on two neighbouring blocks of Rustmarket
  PLACES.filter(p => p.district === 'rust').forEach((p, k) => { p.i = 3 + k % 2; p.j = 3 + (k >> 2); p.x = p.i * PITCH + [-13, -12, 4, 5, -12, 6, 13][k]; p.z = p.j * PITCH + 22.6; });
}
export const START = { x: 3 * PITCH + 2, z: 3 * PITCH + 29 };

/* ---------- one block ---------- */
export function buildBlock(i, j, blackout) {
  const r = rng(hash(i, j, 31)), dk = districtOf(i, j), D = DISTRICTS[dk], X = i * PITCH, Z = j * PITCH, s = new Solid(), sg = new Signs(), gl = new Glows(), boxes = [], spots = [], group = new THREE.Group();
  const neon = () => pick(r, D.neon), solid = (x, z, w, d, h) => boxes.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2, h]);
  const FACES = [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]];
  function dress(x, z, w, d, h) {      // the street face of a building: shopfronts, awnings, signs
    for (const [nx, nz, rot] of FACES) {
      const fx = x + nx * w / 2, fz = z + nz * d / 2; if (Math.max(Math.abs(fx - X), Math.abs(fz - Z)) < HALF - .6) continue; const len = nx ? d : w, ax = nz ? 1 : 0, az = nx ? 1 : 0;
      for (let o = -len / 2 + 2.6; o < len / 2 - 1.6; o += 4.4 + r() * 1.6) {
        const px = fx + ax * o, pz = fz + az * o, q = r(), c = neon();
        if (q < .62) { s.box(px + nx * .06, .5, pz + nz * .06, ax ? 3.2 : .16, 2.3, az ? 3.2 : .16, blackout ? 0x1d1d24 : c, blackout ? 0 : -1); for (const m of [-.8, .8]) s.box(px + ax * m + nx * .13, .5, pz + az * m + nz * .13, ax ? .1 : .08, 2.3, az ? .1 : .08, 0x14151c); s.box(px + nx * .7, 2.95, pz + nz * .7, ax ? 3.7 : 1.4, .16, az ? 3.7 : 1.4, pick(r, [0xb5232f, 0x14675c, 0xc9a36a, 0x22315e, 0xff8a3c])); gl.floor(px + nx * 3, pz + nz * 3, ax ? 3.4 : 4.6, az ? 3.4 : 4.6, c, .34); }
        else { s.box(px + nx * .06, 0, pz + nz * .06, ax ? 2.6 : .14, 2.9, az ? 2.6 : .14, 0x2b2c35); for (let y = .4; y < 2.7; y += .42) s.box(px + nx * .12, y, pz + nz * .12, ax ? 2.5 : .06, .07, az ? 2.5 : .06, 0x14151c); if (q > .82) spots.push({ kind: 'shutter', x: px + nx * 1, z: pz + nz * 1, n: spots.length }); }
        if (r() < .34 && h > 9) { const H = Math.min(h - 4, 4 + r() * 5), y = 4 + H / 2 + r() * Math.max(0, Math.min(9, h - H - 5)); sg.add(px + nx * 1.1, y, pz + nz * 1.1, H / 4, H, rot + Math.PI / 2, Math.floor(r() * 16), r()); s.box(px + nx * .5, y + H / 2 - .3, pz + nz * .5, ax ? .1 : 1.1, .1, az ? .1 : 1.1, 0x14151c); gl.floor(px + nx * 4, pz + nz * 4, 5, 5, c, .3); }
        else if (r() < .3 && h > 6) { const W = Math.min(5.4, len - 2); sg.add(px + nx * .24, 4.1, pz + nz * .24, W, W / 4, rot, 22 + Math.floor(r() * 10), r()); }
      }
      for (let k = 0; k < Math.min(9, h / 3); k++) if (r() < .55) { const o = (r() - .5) * (len - 2), y = 4.5 + r() * Math.min(h - 6, 16); if (y > h - 1.5) continue; const px = fx + nx * .35 + ax * o, pz = fz + nz * .35 + az * o; if (r() < .7) { s.box(px, y, pz, ax ? 1.1 : .7, .8, az ? 1.1 : .7, 0x8d949c); s.box(px + nx * .36, y + .15, pz + nz * .36, ax ? .7 : .04, .5, az ? .7 : .04, 0x14151c); } else { s.box(px, y, pz, ax ? 2.6 : .9, .12, az ? 2.6 : .9, 0x14151c); for (const m of [-1.2, -.4, .4, 1.2]) s.box(px + ax * m + nx * .4, y, pz + az * m + nz * .4, .06, .95, .06, 0x14151c); s.box(px - ax * .5, y + .12, pz - az * .5, .5, .5, .5, pick(r, [0xff4a2e, 0x4fae5a, 0xffd23f, 0xf4f1de])); } }
      if (h > 26 && r() < .42) { const W = Math.min(len * .82, 17), y = 12 + r() * (h * .4); sg.add(fx + nx * .4, y, fz + nz * .4, W, W / 4, rot, 22 + Math.floor(r() * 10), r() * .85); gl.wall(fx + nx * .3, y, fz + nz * .3, W * .85, W * .5, rot, neon(), .22); }
    }
  }
  function roof(x, y, z, w, d) { for (let k = 0; k < 3; k++) { const q = r(), px = x + (r() - .5) * w * .6, pz = z + (r() - .5) * d * .6; if (q < .4) s.box(px, y, pz, 1.6 + r() * 2, 1 + r(), 1.6, 0x2b2c35); else if (q < .65) s.drum(px, y, pz, 1.1 + r() * .7, 2.2 + r(), pick(r, D.wall)); else { s.box(px, y, pz, .12, 4 + r() * 6, .12, 0x14151c); } } }
  function tower(x, z, w, d, h, style, seed) {
    const c = col(pick(r, D.wall)); solid(x, z, w, d, h); let y = 0, W = w, Dd = d; const steps = h > 40 ? 3 : h > 22 ? 2 : 1;
    for (let k = 0; k < steps; k++) { const hh = k === steps - 1 ? h - y : h * (k ? .3 : .42); s.box(x, y, z, W, hh, Dd, c, style, seed + k * 11); y += hh; if (k < steps - 1) { s.box(x, y - .4, z, W + .7, .6, Dd + .7, c.map(v => v * .6)); W *= .78; Dd *= .78; } }
    if (h > 60 && !blackout) { s.box(x, y - 1.2, z, W + .25, .5, Dd + .25, neon(), -1); } roof(x, y, z, W, Dd); dress(x, z, w, d, Math.min(h, h > 40 ? h * .42 : h > 22 ? h * .42 : h));
    if (r() < .6) { const px = x + (r() - .5) * w * .7; s.box(px, 0, z + d / 2 + .12, .22, Math.min(h * .4, 14), .22, 0x1d1d24); }
  }
  const type = dk === 'spindle' ? (r() < .7 ? 'tower' : 'lots') : r() < .16 && !(i === 3 && j === 3) ? 'open' : dk === 'salt' && r() < .55 ? 'stack' : dk === 'vat' && r() < .45 ? 'vats' : 'lots';
  const H = () => D.h[0] + (D.h[1] - D.h[0]) * r() ** 2.1;
  if (type === 'tower') { tower(X, Z, 34, 34, 90 + r() * 110, 2 + Math.floor(r() * 2), r() * 90); }
  else if (type === 'lots') { const nx = r() < .5 ? 2 : 3, nz = 2, gap = 3.2, w = (HALF * 2 - gap * (nx - 1)) / nx, d = (HALF * 2 - gap * (nz - 1)) / nz; for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const tall = r() < .08; tower(X - HALF + w / 2 + a * (w + gap), Z - HALF + d / 2 + b * (d + gap), w, d, tall ? D.h[1] * 1.2 : H(), 1 + Math.floor(r() * 3), r() * 90); } }
  else if (type === 'stack') { const cs = [0xb5432f, 0x2f7f86, 0xc9a36a, 0x4a5a63, 0x73412f, 0xf2f0c2]; for (const [a, b] of [[-10.6, -10.6], [10.6, -10.6], [-10.6, 10.6], [10.6, 10.6]]) { const n = 4 + Math.floor(r() * 9); solid(X + a, Z + b, 19, 19, n * 2.75); for (let k = 0; k < n; k++) for (const m of [-1, 0, 1]) { const turn = (k + (m & 1)) % 2, o = (r() - .5) * 1.6; if (k > n - 3 && r() < .3) continue; s.box(X + a + (turn ? o : m * 6.3), k * 2.75, Z + b + (turn ? m * 6.3 : o), turn ? 18.2 : 6.1, 2.72, turn ? 6.1 : 18.2, pick(r, cs), k ? 4 : 0, r() * 90); } dress(X + a, Z + b, 19.4, 19.4, n * 2.75); roof(X + a, n * 2.75, Z + b, 14, 14); } }
  else if (type === 'vats') { for (const [a, b] of [[-11, -11], [11, -11], [-11, 11]]) { const R = 7.5 + r() * 2, h = 14 + r() * 16, c = pick(r, D.wall); s.drum(X + a, 0, Z + b, R, h, c); s.drum(X + a, h, Z + b, R, 3, c, R * .4); for (let y = 4; y < h; y += 5) s.drum(X + a, y, Z + b, R + .25, .5, y < 8 && !blackout ? neon() : 0x1d1d24, R + .25, y < 8 && !blackout ? -1 : 0); solid(X + a, Z + b, R * 1.75, R * 1.75, h); gl.floor(X + a, Z + b, R * 2, R * 2, D.neon[0], .3); } s.box(X, 11, Z - 11, 9, 1, 1, 0x2b2c35); s.box(X - 11, 9, Z, 1, 1, 9, 0x2b2c35); tower(X + 11, Z + 11, 18, 18, 14 + r() * 20, 1, r() * 90); }
  else { for (let a = -15; a <= 15; a += 7.5) for (let b = -14; b <= 14; b += 9) { if (r() < .3) continue; const c = neon(), x = X + a, z = Z + b; s.box(x, 0, z, 3.6, .95, 1.5, pick(r, [0x6d3b2c, 0x2b2c35, 0x4a4f3a])); for (const m of [-1.75, 1.75]) s.box(x + m, 0, z - .65, .08, 2.6, .08, 0x14151c); s.box(x, 2.55, z, 4.2, .12, 2.6, pick(r, [0xff4a2e, 0xffd23f, 0x14675c, 0xf4f1de, 0xff3d6e])); if (!blackout) s.box(x, 2.42, z + 1.1, 3.6, .07, .07, c, -1); solid(x, z, 3.6, 1.5, 1); for (let k = 0; k < 4; k++) s.box(x - 1.3 + k * .85, .95, z, .5, .18 + r() * .3, .7, pick(r, [0xff8a3c, 0xf7a8b8, 0xd8f03c, 0xc9a36a, 0xb5232f])); gl.floor(x, z + 1.5, 3.8, 3.8, c, .42); } }
  /* pavement things */
  for (const p of PLACES) if (p.i === i && p.j === j) {
    const S = SHOPS[p.kind], c = neon(), x = p.x, z = p.z; s.box(x, 0, z + 1.05, 4.4, 1.05, .6, pick(r, [0xb5232f, 0x14675c, 0x22315e])); s.box(x, 1.05, z + 1.05, 4.6, .08, .85, 0xc9a36a); for (const m of [-2.2, 2.2]) s.box(x + m, 0, z - .2, .12, 3.1, 2.4, 0x2b2c35); s.box(x, 3.1, z + .2, 4.9, .16, 3.3, 0x14151c); s.box(x, 2.98, z + 1.7, 4.6, .1, .1, c, -1);
    sg.add(x, 3.85, z + 1.8, 4.9, 1.25, 0, 16 + S.sign, 0); s.box(x, 3.2, z + 1.7, 4.9, 1.3, .1, 0x14151c); gl.floor(x, z + 3.6, 5.4, 4.6, c, .7); boxes.push([x - 2.3, z - 1.6, x + 2.3, z + 1.4, 3]);
    if (p.kind === 'noodle') for (const m of [-1.4, 0, 1.4]) { s.drum(x + m, 0, z + 2.1, .06, .62, 0x14151c); s.drum(x + m, .62, z + 2.1, .22, .08, 0xb5232f); } if (p.kind === 'threads') for (let k = 0; k < 6; k++) s.box(x - 1.7 + k * .36, 1.75, z - .8, .26, .95, .3, pick(r, [0xff4a2e, 0xffd23f, 0x5ee6f2, 0xf4f1de, 0xff3d6e, 0x4a4f3a]));
  }
  const clearOf = (x, z) => !PLACES.some(p => p.i === i && p.j === j && Math.hypot(p.x - x, p.z + 1 - z) < 5.5);
  for (const [nx, nz] of FACES) {
    for (const o of [-17, 17]) { const x = X + nx * 24 + (nz ? o : 0), z = Z + nz * 24 + (nx ? o : 0), c = D.neon[0]; s.box(x, 0, z, .16, 6.4, .16, 0x14151c); s.box(x + nx * .8, 6.4, z + nz * .8, nx ? 2 : .3, .14, nz ? 2 : .3, 0x14151c); if (!blackout) { s.box(x + nx * 1.2, 6.3, z + nz * 1.2, nx ? 1 : .24, .09, nz ? 1 : .24, 0xfff2cf, -1); gl.floor(x + nx * 2.4, z + nz * 2.4, 6.5, 6.5, 0xffe2a8, .36); } boxes.push([x - .1, z - .1, x + .1, z + .1, 6]); }
    for (const o of [-9 + r() * 5, 4 + r() * 6]) {
      const x = X + nx * 22.2 + (nz ? o : 0), z = Z + nz * 22.2 + (nx ? o : 0), rot = nx ? Math.PI / 2 : 0, q = r(); if (!clearOf(x, z)) continue; const W = nz ? 1 : 0;
      if (q < .3) { s.box(x, .12, z, 2, 1.15, 1.05, pick(r, [0x14675c, 0x4a5a63, 0x73412f]), 0, 0, rot); s.box(x, 1.27, z, 2.1, .1, 1.15, 0x14151c, 0, 0, rot); solid(x, z, W ? 2 : 1.05, W ? 1.05 : 2, 1.3); spots.push({ kind: 'dumpster', x, z, n: spots.length }); }
      else if (q < .48) { const c = neon(); s.box(x, 0, z, 1.1, 2, .85, 0x2b2c35, 0, 0, rot); s.box(x + nx * .44, .7, z + nz * .44, .85, 1.1, .04, blackout ? 0x1d1d24 : c, blackout ? 0 : -1, 0, rot); for (let k = 0; k < 3; k++) s.box(x + nx * .47, .8 + k * .33, z + nz * .47, .8, .05, .05, 0x14151c, 0, 0, rot); solid(x, z, 1.1, 1.1, 2); gl.floor(x + nx * 1.4, z + nz * 1.4, 2.6, 2.6, c, .5); spots.push({ kind: 'vending', x, z, n: spots.length }); }
      else if (q < .6) { s.box(x, 0, z, .7, 1.7, .4, 0x4a5a63, 0, 0, rot); s.box(x + nx * .21, 1.05, z + nz * .21, .55, .45, .03, blackout ? 0x1d1d24 : 0x5ee6f2, blackout ? 0 : -1, 0, rot); solid(x, z, .7, .7, 1.7); spots.push({ kind: 'terminal', x, z, n: spots.length }); }
      else if (q < .7) { s.box(x, 0, z, .9, .7, .6, 0x6d3b2c, 0, 0, rot); s.box(x, .7, z, .6, .6, .4, 0xb5232f, 0, 0, rot); s.box(x, 1.3, z, .9, .12, .7, 0xffd23f, 0, 0, rot); for (const m of [-.3, 0, .3]) s.box(x + (W ? m : nx * .36), .7, z + (W ? nz * .36 : m), .05, .12, .05, 0xff8a3c, -1); solid(x, z, .9, .9, 1.4); gl.floor(x + nx, z + nz, 2, 2, 0xff8a3c, .6); spots.push({ kind: 'shrine', x, z, n: spots.length }); }
      else if (q < .86) for (let k = 0; k < 3; k++) { const a = x + (r() - .5) * 1.6, b = z + (r() - .5) * .8; s.box(a, k === 2 ? .62 : 0, b, .7 + r() * .3, .6, .7, pick(r, [0xc9a36a, 0x73412f, 0x4a5a63]), 0, 0, r()); }
    }
    if (r() < .5) { const o = (r() - .5) * 26, x = X + nx * 26.4 + (nz ? o : 0), z = Z + nz * 26.4 + (nx ? o : 0), rot = nx ? Math.PI / 2 : 0, c = pick(r, [0xff4a2e, 0xf4f1de, 0x14675c, 0xffd23f, 0x22315e, 0x8d949c]), a = nz ? 1 : 0, b = nx ? 1 : 0; if (clearOf(x, z - 2)) { s.box(x, .32, z, 4.3, .62, 1.85, c, 0, 0, rot); s.box(x, .94, z, 2.5, .55, 1.6, 0x14151c, 0, 0, rot); s.box(x, 1.45, z, 2.1, .08, 1.5, c, 0, 0, rot); for (const m of [-1.35, 1.35]) for (const n of [-.85, .85]) s.box(x + a * m + b * n, 0, z + b * m + a * n, .72, .64, .3, 0x0c0c10, 0, 0, rot); s.box(x + a * 2.16, .6, z + b * 2.16, .06, .1, 1.6, 0xff3d2e, blackout ? 0 : -1, 0, rot); s.box(x - a * 2.16, .6, z - b * 2.16, .06, .1, 1.6, 0xfff2cf, blackout ? 0 : -1, 0, rot); solid(x, z, a ? 4.3 : 1.85, a ? 1.85 : 4.3, 1.5); spots.push({ kind: 'car', x, z, n: spots.length }); } }
  }
  if (type !== 'tower') for (let k = 0; k < 3; k++) { const o = -18 + r() * 36, y = 7 + r() * 5; s.box(X + o, y, Z + 32, .06, .06, 22, 0x14151c); if (dk === 'rust' || dk === 'salt') for (let q = -4; q < 5; q++) if (r() < .5) s.box(X + o, y - .5, Z + 32 + q * 2, .5, .45, .05, pick(r, [0xff4a2e, 0xffd23f, 0xf4f1de, 0x5ee6f2]), blackout ? 0 : -1); }
  const mesh = s.mesh(), sGeo = sg.geo(), signs = new THREE.Mesh(sGeo, signMat), mir = new THREE.Mesh(sGeo, mirrorMat), glow = gl.mesh(); mir.scale.y = -1; mir.renderOrder = -1; signs.visible = mir.visible = !blackout; glow.visible = !blackout; group.add(mesh, signs, mir, glow);
  if (sg.p.length) { mir.geometry = sGeo; } else { signs.visible = mir.visible = false; }
  spots.forEach(p => { p.id = `${i},${j},${p.kind},${p.n}`; p.district = dk; });
  return { i, j, dk, group, boxes, spots, dispose() { mesh.geometry.dispose(); sGeo.dispose(); glow.geometry.dispose(); } };
}

/* ---------- ground, sky, rain, far towers, flying traffic ---------- */
export function buildWorld(scene) {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: U, transparent: true, vertexShader: `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vW;uniform vec3 uRim;uniform float uTime;uniform float uWet;uniform float uDot;${HASHG}${FOG}
    void main(){vec2 p=vW.xz,q=abs(mod(p+32.,64.)-32.);float m=max(q.x,q.y),d=distance(vW,cameraPosition);float road=step(25.,m),n=vn(p*.32)+vn(p*1.3)*.35;
    vec3 c=mix(vec3(.21,.23,.29),vec3(.075,.09,.135),road);c*=.86+.28*vn(p*2.7);
    vec2 t=fract(p/2.);float jt=min(min(t.x,1.-t.x),min(t.y,1.-t.y));float fw=fwidth(p.x)+fwidth(p.y);c=mix(c,vec3(.05,.05,.07),(1.-road)*(1.-smoothstep(.012,.012+fw*.5,jt))*smoothstep(1.,.2,fw)*.8);
    float k=1.-smoothstep(.16,.16+fw,abs(m-25.));c=mix(c,vec3(.03,.03,.05),k);c=mix(c,vec3(.55,.5,.46),1.-smoothstep(.09,.09+fw,abs(m-24.7)));
    float lane=min(abs(q.x-32.),abs(q.y-32.)),al=q.x>q.y?p.y:p.x,mn=min(q.x,q.y);if(mn<24.)c=mix(c,vec3(.8,.62,.2),(1.-smoothstep(.09,.09+fw,lane))*step(.5,fract(al/5.))*.8);
    float z=step(21.6,mn)*step(mn,24.4)*road;c=mix(c,vec3(.68,.66,.6),z*step(.5,fract((q.x>q.y?p.x:p.y)/1.5))*.75);
    float pud=smoothstep(.62,.66,n)*uWet;float rip=vn(p*7.+uTime*1.4)*.5;c=mix(c,uFog*.26+vec3(.02,.05,.08)+uRim*.06*rip,pud*.75);
    float a=mix(mix(.84,.66,road),.42,pud);a=mix(1.,a,uWet*smoothstep(75.,25.,d));gl_FragColor=vec4(fogged(c,d,0.),a);}`,
  })); ground.renderOrder = 0; scene.add(ground);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U, uSky: { value: new THREE.Color(0x34161f) } }, vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 vD;uniform vec3 uSky;uniform vec3 uRim;uniform float uTime;${HASHG}${FOG}void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uFog,uSky,smoothstep(.0,.55,y));vec2 q=d.xz/(d.y+.22)*2.2;float n=vn(q+uTime*.012)*.6+vn(q*2.7-uTime*.02)*.4;float b=smoothstep(.5,.53,n);c=mix(c,mix(uFog,uSky,.42)*1.1,b*.55*smoothstep(.02,.2,y));vec3 md=normalize(vec3(.62,.42,.66));float mo=dot(d,md);c=mix(c,uRim,smoothstep(.9905,.991,mo)*(1.-b*.7)*step(.12,fract(d.y*46.)+step(.44,d.y)));if(d.y<0.)c=uFog*.13+vec3(.01,.015,.03);gl_FragColor=vec4(c,1.);}` })); sky.renderOrder = -5; sky.frustumCulled = false; scene.add(sky);
  /* far landmarks, seen through the smog */
  const far = new Solid(), r = rng(5); far.drum(0, 0, 0, 15, 330, 0x1c3f4b, 9, 0); for (let y = 60; y < 330; y += 34) far.drum(0, y, 0, 18 - y * .02, 2.4, y % 68 ? 0x9be8e0 : 0xffd23f, 18 - y * .02, -1); far.drum(0, 330, 0, 26, 9, 0x27505a, 16); far.drum(0, 339, 0, 1.5, 70, 0x14151c, .3);
  const E = (RADIUS + .5) * PITCH + 4; for (const [x, z, w, d] of [[0, E, E * 2, 8], [0, -E, E * 2, 8], [E, 0, 8, E * 2], [-E, 0, 8, E * 2]]) { far.box(x, 0, z, w, 30, d, 0x31424c); far.box(x, 27, z, w + .3, .7, d + .3, 0xff4a2e, -1); }
  for (let k = 0; k < 60; k++) { const a = r() * 6.28, R = E + 60 + r() * 260, h = 60 + r() * 190; far.box(Math.cos(a) * R, 0, Math.sin(a) * R, 26 + r() * 40, h, 26 + r() * 40, pick(r, [0x2b2c35, 0x31424c, 0x43232b]), 2, r() * 99); }
  const farMesh = far.mesh(); farMesh.frustumCulled = false; scene.add(farMesh);
  /* rain */
  const N = 900, rp = [], rs = []; for (let k = 0; k < N; k++) { const x = r() * 36, y = r() * 18, z = r() * 36, sd = r(); rp.push(x, y, z, x, y, z); rs.push(sd, 0, sd, 1); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('aS', new THREE.Float32BufferAttribute(rs, 2));
  const rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ uniforms: { ...U, uRain: { value: .5 } }, transparent: true, depthWrite: false, vertexShader: `attribute vec2 aS;uniform float uTime;uniform float uRain;varying float vA;void main(){vec3 c=cameraPosition;vec3 p=position;p.y-=uTime*(17.+aS.x*6.);p.x+=uTime*1.6;vec3 o=c-vec3(18.,7.,18.);p=o+mod(p-o,vec3(36.,18.,36.));p.y+=aS.y*(.45+aS.x*.35);p.x-=aS.y*.05;vA=step(aS.x,uRain)*(.3+.3*aS.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `varying float vA;uniform vec3 uFog;void main(){if(vA<.01)discard;gl_FragColor=vec4(mix(vec3(.85,.92,.95),uFog,.25),vA);}` })); rain.frustumCulled = false; rain.renderOrder = 5; scene.add(rain);
  /* flying traffic: every car is one instance on a street lane, moved in the shader */
  const box = new THREE.BoxGeometry(2, .9, 4.6), M = 170, fly = new THREE.InstancedBufferGeometry(); fly.index = box.index; fly.setAttribute('position', box.attributes.position); fly.setAttribute('normal', box.attributes.normal);
  const la = [], lb = []; for (let k = 0; k < M; k++) { la.push((Math.floor(r() * 21) - 10.5) * PITCH + (r() < .5 ? 3 : -3), 22 + Math.floor(r() * 5) * 9 + r() * 2, r() * 1400, 13 + r() * 15); lb.push(r() < .5 ? 0 : 1, r() < .5 ? 1 : -1, r()); }
  fly.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(la), 4)); fly.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(lb), 3));
  const flyM = new THREE.Mesh(fly, new THREE.ShaderMaterial({ uniforms: U, vertexShader: `attribute vec4 aA;attribute vec3 aB;uniform float uTime;varying vec3 vC;varying vec3 vW;void main(){vec3 p=position;p.y*=1.-.35*step(1.,abs(p.z))*step(0.,p.y);float s=mod(aA.z+uTime*aA.w,1400.)-700.;p.z=p.z+s;p.z*=aB.y;p.x+=aA.x;p.y+=aA.y;if(aB.x>.5)p=vec3(p.z,p.y,p.x);vC=abs(normal.z)>.5?(normal.z>0.?vec3(1.,.95,.8):vec3(1.,.2,.14)):mix(vec3(.12,.13,.18),vec3(.7,.3,.2),step(.7,aB.z));vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: `varying vec3 vC;varying vec3 vW;${FOG}void main(){gl_FragColor=vec4(fogged(vC,distance(vW,cameraPosition)*.7,vW.y),1.);}` })); flyM.frustumCulled = false; scene.add(flyM);
  return { ground, sky, rain, setSky(c) { sky.material.uniforms.uSky.value.lerp(c, .04); }, follow(x, z) { ground.position.set(x, 0, z); sky.position.set(x, 0, z); } };
}

/* ---------- the loaded blocks round the player ---------- */
export class City {
  constructor(scene) { this.scene = scene; this.live = new Map(); this.dark = null; }
  update(x, z, R, budget = 1) {
    const ci = Math.round(x / PITCH), cj = Math.round(z / PITCH), want = []; for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const i = ci + a, j = cj + b; if (Math.abs(i) <= RADIUS && Math.abs(j) <= RADIUS && a * a + b * b <= R * R + 1 && !this.live.has(i + ',' + j)) want.push([a * a + b * b, i, j]); }
    want.sort((p, q) => p[0] - q[0]); for (const [, i, j] of want.slice(0, budget)) { const b = buildBlock(i, j, this.dark === districtOf(i, j)); this.live.set(i + ',' + j, b); this.scene.add(b.group); }
    for (const [k, b] of this.live) if (Math.max(Math.abs(b.i - ci), Math.abs(b.j - cj)) > R + 1) { this.scene.remove(b.group); b.dispose(); this.live.delete(k); }
    return want.length;
  }
  reset() { for (const b of this.live.values()) { this.scene.remove(b.group); b.dispose(); } this.live.clear(); }
  near(x, z) { const o = [], ci = Math.round(x / PITCH), cj = Math.round(z / PITCH); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = this.live.get((ci + a) + ',' + (cj + b)); if (k) o.push(k); } return o; }
  // push a circle out of every wall; returns the corrected spot
  collide(x, z, rad) { const L = (RADIUS + .5) * PITCH - 1; x = clamp(x, -L, L); z = clamp(z, -L, L); for (let pass = 0; pass < 2; pass++) for (const b of this.near(x, z)) for (const [x0, z0, x1, z1] of b.boxes) { const qx = clamp(x, x0, x1), qz = clamp(z, z0, z1), dx = x - qx, dz = z - qz, d = Math.hypot(dx, dz); if (d >= rad) continue; if (d > 1e-5) { x = qx + dx / d * rad; z = qz + dz / d * rad; } else { const e = [x - x0, x1 - x, z - z0, z1 - z], m = Math.min(...e); if (m === e[0]) x = x0 - rad; else if (m === e[1]) x = x1 + rad; else if (m === e[2]) z = z0 - rad; else z = z1 + rad; } } return [x, z]; }
  blocked(x, z, rad = .1, h = 0) { for (const b of this.near(x, z)) for (const [x0, z0, x1, z1, hh] of b.boxes) if (hh > h && x > x0 - rad && x < x1 + rad && z > z0 - rad && z < z1 + rad) return true; return false; }
}
