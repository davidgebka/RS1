// Formen-Baukasten: setzt aus einfachen Körpern ein einziges Netz mit Farben zusammen.
// Der Wert "g" (Leuchten) steuert Sonderverhalten im Material:
//   0 nichts | 1 leuchtet nachts | 2,3,4 Ampel rot/gelb/grün | 5 Laub | 6 wenig Schnee | 10..11 Fenster
const _col = new Map();
function lin(hex) {
  let c = _col.get(hex);
  if (!c) { c = new THREE.Color(hex); _col.set(hex, c); }
  return c;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const _prim = {};
function prim(key, make) { return _prim[key] || (_prim[key] = (g => g.index ? g.toNonIndexed() : g)(make())); }
const _v = new THREE.Vector3(), _nm = new THREE.Matrix3();

class Geo {
  constructor(seed = 1) { this.p = []; this.n = []; this.c = []; this.g = []; this.m = new THREE.Matrix4(); this.rnd = rng(seed); }
  // fn wird in einem verschobenen/gedrehten Koordinatensystem ausgeführt
  at(x, y, z, ry, fn, rx = 0, rz = 0) {
    const old = this.m.clone();
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    fn(this); this.m = old; return this;
  }
  add(geom, local, col, g = 0) {
    const M = this.m.clone().multiply(local), P = geom.attributes.position, Q = geom.attributes.normal, c = lin(col);
    _nm.getNormalMatrix(M);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(M); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(Q, i).applyMatrix3(_nm).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(c.r, c.g, c.b); this.g.push(g);
    }
    return this;
  }
  _l(x, y, z, sx, sy, sz, ry = 0) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz)); }
  // y ist immer die Unterkante
  box(x, y, z, w, h, d, c, g = 0, ry = 0) { return this.add(prim('box', () => new THREE.BoxGeometry(1, 1, 1)), this._l(x, y + h / 2, z, w, h, d, ry), c, g); }
  cyl(x, y, z, r, h, c, g = 0, rt = r, seg = 10) {
    const k = Math.round(rt / r * 1000) / 1000;
    return this.add(prim('cyl' + seg + '_' + k, () => new THREE.CylinderGeometry(k, 1, 1, seg)), this._l(x, y + h / 2, z, r, h, r), c, g);
  }
  ball(x, y, z, r, c, g = 0, sy = 1, det = 1) { return this.add(prim('ball' + det, () => new THREE.IcosahedronGeometry(1, det)), this._l(x, y, z, r, r * sy, r, x * 3 + z), c, g); }
  ring(x, y, z, r, tube, c, g = 0, seg = 24) { return this.add(prim('ring' + seg + (tube / r).toFixed(3), () => new THREE.TorusGeometry(1, tube / r, 6, seg)), this._l(x, y, z, r, r, r), c, g); }
  // ebenes Vieleck, Punkte gegen den Uhrzeigersinn von außen gesehen
  poly(pts, c, g = 0) {
    const a = pts.map(q => new THREE.Vector3(q[0], q[1], q[2]).applyMatrix4(this.m)), k = lin(c);
    const n = new THREE.Vector3().crossVectors(a[1].clone().sub(a[0]), a[2].clone().sub(a[0])).normalize();
    for (let i = 1; i < a.length - 1; i++) for (const v of [a[0], a[i], a[i + 1]]) { this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(k.r, k.g, k.b); this.g.push(g); }
    return this;
  }
  // senkrechtes Rechteck nach +z, y = Unterkante
  pane(x, y, z, w, h, c, g = 0) { const a = x - w / 2, b = x + w / 2; return this.poly([[a, y, z], [b, y, z], [b, y + h, z], [a, y + h, z]], c, g); }
  // liegendes Rechteck
  flat(x, y, z, w, d, c, g = 0) { const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2; return this.poly([[a, y, f], [b, y, f], [b, y, e], [a, y, e]], c, g); }
  build() {
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    b.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    b.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    b.setAttribute('aG', new THREE.Float32BufferAttribute(this.g, 1));
    b.computeBoundingBox(); b.computeBoundingSphere();
    return b;
  }
}

// ---------- Material ----------
const U = { uNight: { value: 0 }, uLit: { value: .6 }, uSnow: { value: 0 }, uSeason: { value: 1 }, uTime: { value: 0 } };
function makeMat(opts = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...opts });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aG; varying float vG; varying float vH; varying float vAx; varying float vUp;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 instM = mat4(1.);
      #ifdef USE_INSTANCING
        instM = instanceMatrix;
      #endif
      vec4 oW = modelMatrix * instM[3];
      vG = aG; vH = fract(sin(dot(floor(oW.xz * 2.), vec2(12.9898, 78.233))) * 43758.5453);
      vAx = abs(instM[0].x) > .7 * length(instM[0].xyz) ? 0. : 1.;
      vUp = normalize(mat3(modelMatrix) * mat3(instM) * normal).y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vG; varying float vH; varying float vAx; varying float vUp;
      uniform float uNight, uLit, uSnow, uSeason, uTime;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (vG > 4.5 && vG < 5.5) {
        float l = dot(diffuseColor.rgb, vec3(.3, .6, .1)) * 5.;
        if (uSeason < .5) { if (vH < .22) diffuseColor.rgb = vec3(.85, .42, .52) * (.6 + l * .4); else diffuseColor.rgb *= vec3(1.25, 1.2, .9); }
        else if (uSeason > 2.5) diffuseColor.rgb = vec3(.2, .16, .12) * (.6 + l * .5);
        else if (uSeason > 1.5) diffuseColor.rgb = mix(mix(vec3(.62, .13, .03), vec3(.8, .33, .03), smoothstep(0., .5, vH)), vec3(.8, .55, .07), smoothstep(.5, 1., vH)) * (.55 + l * .5);
      }
      float sn = uSnow * smoothstep(.35, .8, vUp) * (vG > 5.5 && vG < 6.5 ? .3 : 1.);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.82, .87, .93), sn);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (vG > 9.5) {
        float r = fract(vG - 10. + vH);
        if (r < uLit) totalEmissiveRadiance += mix(vec3(1., .55, .2), vec3(.85, .85, .7), step(.8, fract(r * 7.))) * uNight * .85;
      } else if (vG > .5 && vG < 1.5) totalEmissiveRadiance += diffuseColor.rgb * uNight * 1.7;
      else if (vG > 1.5 && vG < 4.5) {
        float ph = mod(uTime + vAx * 8., 16.);
        float on = vG < 2.5 ? step(8., ph) : vG < 3.5 ? step(7., ph) * step(ph, 8.) : step(ph, 7.);
        totalEmissiveRadiance += diffuseColor.rgb * on * 1.8;
        diffuseColor.rgb *= .25 + on;
      }`);
  };
  return m;
}
