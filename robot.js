// Hero interaktif: foto bisa digeser, robot mengejar lalu berhenti di jarak yang dijaga.
// Simulasi sederhana, dipercepat dari robot asli. Seperti follower.py di rama_follow,
// robot tidak pernah mundur, karena kameranya hanya menghadap depan.
(() => {
  const KEEP = 1.35;      // jarak yang dijaga (meter)
  const MAX_SPEED = 3.2;  // kecepatan tertinggi robot (meter/detik)
  const MAX_ACCEL = 9;    // percepatan tertinggi robot
  const GAIN = 3.5;       // makin besar, makin agresif mengejar
  const WALK = 3;         // kecepatan jalan foto saat lantai diklik atau tombol panah ditekan
  const STEP = 0.4;       // jarak satu kali tekan tombol panah

  const BODY_YAW = 0.7;   // arah badan robot saat diam (radian dari depan)
  const DRIVE_YAW = 0.35; // tambahan belok badan saat melaju

  const scene = document.getElementById("scene");
  const robot = document.getElementById("robot");
  const target = document.getElementById("target");
  const beam = document.getElementById("beam");
  const readout = document.getElementById("distance");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  let W, rw, tw, ppm;              // lebar arena, robot, foto (piksel), dan piksel per meter
  let rx = 0, tx = 0, goal = 0;    // posisi kiri robot, posisi kiri foto, tujuan foto
  let v = 0, face = 1;             // kecepatan robot, arah hadap (1 = kanan)
  let drag = null, last = 0, frame = 0;
  let body = BODY_YAW;                    // arah badan sekarang
  let pose = 0;                           // putaran dari tombol "Turn the robot", hilang saat robot jalan lagi
  let spin = 0, twist = null;             // putaran tambahan saat robot digeser pengunjung

  const turn = document.getElementById("turn");

  // Model 3D. Kalau WebGL tidak ada, gambar robot.webp tetap dipakai.
  const canvas = document.createElement("canvas");
  let view = typeof ramaView === "function" ? ramaView(canvas) : null;
  if (view) {
    const still = robot.querySelector("img");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", still.alt);
    robot.append(canvas);
    robot.classList.add("solid");
    canvas.addEventListener("webglcontextlost", () => { view = null; turn.hidden = true; canvas.remove(); robot.classList.remove("solid"); });
  }

  const gapOn = (side, r) => side > 0 ? tx - r - rw : r - tx - tw;
  const spotOn = side => clamp(side > 0 ? tx - KEEP * ppm - rw : tx + tw + KEEP * ppm, 0, W - rw);

  function chooseSide() {
    // Foto sudah lewat ke belakang robot: robot berbalik di tempat.
    if ((tx + tw / 2 - rx - rw / 2) * face < -4) { face = -face; v = 0; }
  }

  function render() {
    const gap = Math.max(0, gapOn(face, rx));
    const tilt = calm.matches ? 0 : clamp(v / ppm, -3, 3) * 0.6;
    robot.style.transform = `translateX(${rx}px) rotate(${tilt}deg)`;
    robot.classList.toggle("back", face < 0);
    target.style.transform = `translateX(${tx}px)`;
    const from = face > 0 ? rx + rw : tx + tw;
    beam.style.clipPath = `inset(-4px ${W - from - gap}px 0 ${from}px)`;
    if (view) view.draw(body + spin + pose);
    readout.textContent = `${(gap / ppm).toFixed(2)} m`;
  }

  function describe() {
    target.setAttribute("aria-valuemax", ((W - tw) / ppm).toFixed(1));
    target.setAttribute("aria-valuenow", (goal / ppm).toFixed(1));
    target.setAttribute("aria-valuetext", `${(goal / ppm).toFixed(1)} metres from the left` + (frame ? "" : `, robot ${readout.textContent} away`));
  }

  function tick(now) {
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    const walk = WALK * ppm * dt;
    tx = drag || calm.matches ? goal : tx + clamp(goal - tx, -walk, walk);
    chooseSide();
    const err = face * Math.max(0, gapOn(face, rx) - KEEP * ppm);   // hanya maju
    const want = clamp(err * GAIN, -MAX_SPEED * ppm, MAX_SPEED * ppm);
    v += clamp(want - v, -MAX_ACCEL * ppm * dt, MAX_ACCEL * ppm * dt);
    rx = clamp(rx + (calm.matches ? err : v * dt), 0, W - rw);
    const bodyTo = face * (BODY_YAW + DRIVE_YAW * Math.min(1, Math.abs(v) / ppm / 2));
    const ease = rate => calm.matches ? 1 : 1 - Math.exp(-rate * dt);
    body += (bodyTo - body) * ease(7);
    if (!twist) spin -= spin * ease(4);
    const turned = Math.abs(bodyTo - body) + (twist ? 0 : Math.abs(spin)) < 0.004;
    const settled = turned && Math.abs(err) < 0.4 && Math.abs(v) < 3 && tx === goal;
    if (settled) { rx += err; v = 0; }
    render();
    if (settled) { frame = 0; describe(); }
    else frame = requestAnimationFrame(tick);
  }

  function wake() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function moveTo(x) {
    goal = clamp(x, 0, W - tw);
    if (pose) { spin = Math.atan2(Math.sin(spin + pose), Math.cos(spin + pose)); pose = 0; }   // kembali menghadap foto
    wake();
  }

  function measure() {
    const old = W ? tx / (W - tw || 1) : null;
    W = scene.clientWidth; rw = robot.offsetWidth; tw = target.offsetWidth;
    ppm = clamp(W * 0.1, 40, 124);
    if (view) view.resize();
    if (old === null) return;
    tx = goal = old * (W - tw);
    v = 0;
    chooseSide();
    rx = spotOn(face);
    render();
    describe();
    wake();
  }

  target.addEventListener("pointerdown", e => {
    if (e.button) return;
    drag = { id: e.pointerId, grab: e.clientX - tx };
    goal = tx;
    target.setPointerCapture(e.pointerId);
    target.classList.add("held");
  });
  target.addEventListener("pointermove", e => {
    if (drag && e.pointerId === drag.id) moveTo(e.clientX - drag.grab);
  });
  const release = e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    target.classList.remove("held");
  };
  target.addEventListener("pointerup", release);
  target.addEventListener("pointercancel", release);

  // Geser robot untuk memutarnya. Setelah dilepas, ia kembali menghadap foto.
  robot.addEventListener("pointerdown", e => {
    if (e.button || !view) return;
    spin = Math.atan2(Math.sin(spin), Math.cos(spin));
    twist = { id: e.pointerId, from: e.clientX, spin };
    robot.setPointerCapture(e.pointerId);
  });
  robot.addEventListener("pointermove", e => {
    if (!twist || e.pointerId !== twist.id) return;
    spin = twist.spin + (e.clientX - twist.from) / rw * 2.4;
    if (!frame) render();
  });
  const letGo = e => {
    if (!twist || e.pointerId !== twist.id) return;
    twist = null;
    spin = Math.atan2(Math.sin(spin), Math.cos(spin));
    wake();
  };
  robot.addEventListener("pointerup", letGo);
  robot.addEventListener("pointercancel", letGo);

  target.addEventListener("keydown", e => {
    const to = {
      ArrowLeft: goal - STEP * ppm, ArrowDown: goal - STEP * ppm,
      ArrowRight: goal + STEP * ppm, ArrowUp: goal + STEP * ppm,
      Home: 0, End: W - tw
    }[e.key];
    if (to === undefined || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    moveTo(to);
    describe();
  });

  scene.addEventListener("click", e => {
    if (target.contains(e.target) || robot.contains(e.target)) return;
    moveTo(e.clientX - scene.getBoundingClientRect().left - tw / 2);
  });

  turn.hidden = !view;
  turn.addEventListener("click", () => { pose += Math.PI / 4; if (!frame) render(); });

  // Mulai: foto berjalan ke kanan, robot ikut, supaya pengunjung langsung paham.
  measure();
  scene.classList.add("live");
  target.tabIndex = 0;
  target.setAttribute("role", "slider");
  target.setAttribute("aria-label", "Photo of Oryza, position in front of the robot");
  target.setAttribute("aria-valuemin", "0");
  document.getElementById("hint").hidden = false;
  const start = Math.max((W - tw) * 0.72, Math.min(W - tw, rw + KEEP * ppm));
  tx = goal = calm.matches ? start : Math.min(start, rw + KEEP * ppm);
  rx = spotOn(1);
  render();
  describe();
  if (!calm.matches) setTimeout(() => { if (!drag && goal === tx) moveTo(start); }, 500);
  new ResizeObserver(() => { if (scene.clientWidth !== W || robot.offsetWidth !== rw || target.offsetWidth !== tw) measure(); }).observe(scene);
})();
