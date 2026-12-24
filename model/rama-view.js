// Menggambar model RAMA (rama-model.js) di <canvas> dengan WebGL, tanpa library.
// ramaView(canvas) mengembalikan { resize, draw(yaw) }, atau null kalau WebGL tidak ada.
function ramaView(canvas) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) return null;

  const PITCH = 0.28, DIST = 5;        // kamera melihat sedikit dari atas
  const HEIGHT = 1.77, BOTTOM = -0.125; // tinggi bidang pandang dan batas bawahnya (meter)

  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, `
    attribute vec3 pos, nor;
    uniform vec2 yaw; uniform vec2 pitch; uniform vec4 fit;
    varying vec3 n; varying float side;
    vec3 turn(vec3 v, vec2 r) { return vec3(r.x * v.x + r.y * v.z, v.y, r.x * v.z - r.y * v.x); }
    vec3 look(vec3 v) { return vec3(v.x, v.y * pitch.x - v.z * pitch.y, v.y * pitch.y + v.z * pitch.x); }
    void main() {
      vec3 p = look(turn(pos, yaw)) - vec3(0.0, fit.z, 0.0);   // titik mata sejajar tengah gambar
      n = turn(nor, yaw);
      side = dot(look(n), vec3(0.0, 0.0, fit.w) - p);   // negatif = terlihat dari belakang
      float w = 1.0 - p.z / fit.w;
      gl_Position = vec4(p.x * fit.x, p.y * fit.y, -p.z * 0.4 * w, w);
    }`));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    varying vec3 n; varying float side; uniform vec3 color; uniform float rough;
    void main() {
      vec3 N = normalize(n);
      if (side < 0.0) N = -N;   // pelat tipis di CAD terlihat dari dua sisi
      vec3 key = normalize(vec3(-0.35, 0.75, 0.75)), fill = normalize(vec3(0.9, 0.25, 0.3));
      vec3 V = normalize(vec3(0.0, 0.28, 1.0));
      float light = 0.34 + 0.16 * N.y + 0.72 * max(dot(N, key), 0.0) + 0.22 * max(dot(N, fill), 0.0);
      float shine = pow(max(dot(N, normalize(key + V)), 0.0), mix(90.0, 14.0, rough)) * (1.0 - rough) * 0.22;
      gl_FragColor = vec4(pow(color * light + shine, vec3(1.0 / 2.2)), 1.0);
    }`));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const at = {}, un = {};
  for (const k of ["pos", "nor"]) gl.enableVertexAttribArray(at[k] = gl.getAttribLocation(prog, k));
  for (const k of ["yaw", "pitch", "fit", "color", "rough"]) un[k] = gl.getUniformLocation(prog, k);

  // Baca GLB: 12 byte kepala, potongan JSON, lalu potongan data biner.
  const raw = Uint8Array.from(atob(RAMA_GLB), c => c.charCodeAt(0));
  const jsonLength = new DataView(raw.buffer).getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(raw.subarray(20, 20 + jsonLength)));
  const upload = (id, target) => {
    const view = gltf.bufferViews[gltf.accessors[id].bufferView], start = 28 + jsonLength + view.byteOffset;
    const buffer = gl.createBuffer();
    gl.bindBuffer(target, buffer);
    gl.bufferData(target, raw.subarray(start, start + view.byteLength), gl.STATIC_DRAW);
    return buffer;
  };
  const items = gltf.nodes.flatMap(node => gltf.meshes[node.mesh].primitives.map(prim => ({
    pos: upload(prim.attributes.POSITION, gl.ARRAY_BUFFER), nor: upload(prim.attributes.NORMAL, gl.ARRAY_BUFFER),
    idx: upload(prim.indices, gl.ELEMENT_ARRAY_BUFFER), count: gltf.accessors[prim.indices].count,
    color: gltf.materials[prim.material].pbrMetallicRoughness.baseColorFactor.slice(0, 3),
    rough: gltf.materials[prim.material].pbrMetallicRoughness.roughnessFactor
  })));
  gl.enable(gl.DEPTH_TEST);

  return {
    resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(yaw) {
      const sy = 2 / HEIGHT, sx = sy * canvas.height / canvas.width;
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(un.pitch, Math.cos(PITCH), Math.sin(PITCH));
      gl.uniform4f(un.fit, sx, sy, BOTTOM + HEIGHT / 2, DIST);
      gl.uniform2f(un.yaw, Math.cos(yaw), Math.sin(yaw));
      for (const m of items) {
        gl.uniform3fv(un.color, m.color);
        gl.uniform1f(un.rough, m.rough);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.pos); gl.vertexAttribPointer(at.pos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.nor); gl.vertexAttribPointer(at.nor, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.idx);
        gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
      }
    }
  };
}
