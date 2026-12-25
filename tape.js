// Garis di lantai: dari hero turun melewati tiap bagian. Robot kecil menyusurinya mengikuti posisi baca.
(() => {
  const page = document.getElementById("page"), svg = document.getElementById("tape"), rider = document.getElementById("rider");
  const scene = document.getElementById("scene");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const EYE = 0.66;                      // robot menuju titik ini di layar (0 = atas, 1 = bawah)
  const RAMP = 0.3;                      // jarak gulir (kali tinggi layar) saat robot masuk dan keluar di atas
  const SPEED = 1500, ACCEL = 5200, GAIN = 5;
  let pts = [], legs = [], knots = [], total = 0, homeY = 0;
  let s = 0, v = 0, yaw = 0, facing = 1, shown = false, away = 0, seen = 0, frame = 0, last = 0, view = null;

  // Titik belok: bagian .right punya jalur di kanan, .left di kiri. Ganti sisi lewat celah antarbagian.
  function measure() {
    const top = page.getBoundingClientRect().top, W = page.clientWidth, box = e => e.getBoundingClientRect();
    const wideScreen = W > 820;
    const lane = e => {
      const b = box(e), c = getComputedStyle(e), n = parseFloat(c.getPropertyValue("--lane"));
      return wideScreen && e.matches(".right") ? b.right - parseFloat(c.paddingRight) + n / 2 : b.left + parseFloat(c.paddingLeft) - n / 2;
    };
    homeY = box(scene).bottom - top;
    const y0 = homeY - 8, blocks = [...page.querySelectorAll(".right, .left")], x0 = lane(blocks[0]);
    pts = [[x0 > W / 2 ? -40 : W + 40, y0], [x0, y0]];
    blocks.forEach((b, i) => {
      const x = lane(b), was = pts[pts.length - 1][0];
      if (!i || Math.abs(x - was) < 4) return;
      const y = box(b).top - top + parseFloat(getComputedStyle(b).paddingTop) - 56;
      pts.push([was, y], [x, y]);
    });
    pts.push([pts[pts.length - 1][0], box(document.querySelector(".mail")).bottom - top + 6]);

    legs = []; knots = []; total = 0;
    pts.slice(1).forEach((p, i) => {
      const q = pts[i], len = Math.hypot(p[0] - q[0], p[1] - q[1]);
      legs.push({ q, p, len, at: total });
      total += len;
    });
    // Pasangan [y halaman, jarak di garis]. Belokan mendatar ditempuh selama 340 piksel gulir.
    legs.forEach((l, i) => {
      if (l.q[0] !== l.p[0]) return;
      knots.push([l.q[1] + 170, l.at], [l.p[1] - (i === legs.length - 1 ? 0 : 170), l.at + l.len]);
    });

    const R = wideScreen ? 64 : 24;
    const toward = (m, n) => {
      const L = Math.hypot(m[0] - n[0], m[1] - n[1]), k = Math.min(R, L / 2) / L;
      return [n[0] + (m[0] - n[0]) * k, n[1] + (m[1] - n[1]) * k];
    };
    let d = `M${pts[0]}`;
    pts.slice(1, -1).forEach((p, i) => { d += `L${toward(pts[i], p)}Q${p} ${toward(pts[i + 2], p)}`; });
    const end = pts[pts.length - 1], w = wideScreen ? 34 : 14;
    svg.setAttribute("viewBox", `0 0 ${W} ${page.offsetHeight}`);
    svg.firstElementChild.setAttribute("d", `${d}L${end}M${end[0] - w} ${end[1]}h${2 * w}`);
    if (view) view.resize();
    move();
  }

  const along = y => {
    if (y <= knots[0][0]) return knots[0][1];
    for (let i = 1; i < knots.length; i++) if (y <= knots[i][0]) {
      const a = knots[i - 1], b = knots[i];
      return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0] || 1);
    }
    return total;
  };
  const offset = () => -page.getBoundingClientRect().top;
  const enter = y => Math.min(1, Math.max(0, (y - homeY + 60) / (innerHeight * RAMP)));   // 0 = di balik tepi atas, 1 = sudah masuk
  const goal = () => {                                           // dekat akhir halaman, kejar sampai ujung garis
    const left = document.documentElement.scrollHeight - innerHeight - scrollY;
    const y = offset();
    return along(y + innerHeight * enter(y) * (EYE + (1 - EYE) * Math.max(0, 1 - left / 500)));
  };
  // Jarak di garis untuk titik setinggi y di halaman.
  const reach = y => {
    const l = legs.find(k => k.q[0] === k.p[0] && y <= k.p[1]);
    return l ? l.at + Math.max(0, y - l.q[1]) : total;
  };
  const height = () => {
    const l = legs.find(k => s <= k.at + k.len) || legs[legs.length - 1];
    return l.q[1] + (l.p[1] - l.q[1]) * (s - l.at) / l.len;
  };

  function place() {
    const l = legs.find(k => s <= k.at + k.len) || legs[legs.length - 1], k = Math.min(1, Math.max(0, (s - l.at) / l.len));
    rider.style.transform = `translate(${l.q[0] + (l.p[0] - l.q[0]) * k}px,${l.q[1] + (l.p[1] - l.q[1]) * k}px)`;
    return l;
  }
  function heading(l) {
    if (total - s < 3) return 1.1;                               // sampai: menghadap alamat email
    const a = l.p[1] !== l.q[1] ? 0.12 : l.p[0] > l.q[0] ? 1.35 : -1.35;
    return facing < 0 ? a + Math.PI : a;
  }

  function tick(now) {
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    const err = goal() - s;
    if (calm.matches) { s += err; v = 0; }
    else {
      const want = Math.max(-SPEED, Math.min(SPEED, err * GAIN));
      v += Math.max(-ACCEL * dt, Math.min(ACCEL * dt, want - v));
      s += v * dt;
    }
    s = Math.max(legs[1].at, s);                                 // jangan keluar ke lantai hero
    if (v > 30) facing = 1; else if (v < -30) facing = -1;
    const still = Math.abs(goal() - s) < 0.6 && Math.abs(v) < 12;
    if (still) v = 0;
    let turn = heading(place()) - yaw;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    yaw += turn * (calm.matches ? 1 : 1 - Math.exp(-9 * dt));
    if (view) view.draw(yaw);
    frame = still && Math.abs(turn) < 0.01 ? 0 : requestAnimationFrame(tick);
  }

  function move() {
    if (!knots.length || !view) return;
    const y = offset(), on = y > homeY - 60;                     // robot hero sudah keluar layar
    // Gulir naik di jalur pertama: ikut terbawa gulir, supaya tidak tertinggal dan bisa keluar lewat atas.
    const lift = y - seen, first = legs[1];
    seen = y;
    if (lift < 0 && !away && s > first.at && s <= first.at + first.len) {
      const to = goal(), late = s + lift - to;
      s = Math.max(first.at, late > 0 ? to + late * enter(y) : s + lift);
      facing = -1;
    }
    if (on !== shown) {
      shown = on;
      rider.classList.toggle("on", on);
      if (on && !frame && !away) { s = along(y - 10); v = 0; }
      if (!on && away) { clearTimeout(away); away = 0; s = goal(); v = 0; }
    }
    if (on) {
      // Lompat jauh (menu): tunggu gulir berhenti, lalu masuk lagi dari tepi layar.
      const h = height() - y, out = h < 0 || h > innerHeight + rider.firstChild.clientHeight;
      if (away || (out && Math.abs(goal() - s) > innerHeight)) {
        clearTimeout(away);
        away = setTimeout(land, 120);
        rider.classList.remove("on");
        cancelAnimationFrame(frame);
        frame = 0;
        return;
      }
    }
    wake();                                                      // di luar batas pun jalan terus sampai keluar layar
  }
  function wake() {
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }
  function land() {
    away = 0;
    const y = offset(), to = goal(), top = reach(y + 20), low = reach(y + innerHeight + rider.firstChild.clientHeight);
    s = calm.matches ? to : s < to ? Math.min(to, top) : Math.max(to, low);
    v = 0;
    facing = s <= to ? 1 : -1;
    yaw = heading(place());
    rider.classList.add("on");
    wake();
  }

  function start() {
    const canvas = document.createElement("canvas");
    rider.append(canvas);
    view = typeof ramaView === "function" ? ramaView(canvas) : null;
    if (!view) return void rider.remove();
    canvas.addEventListener("webglcontextlost", () => { view = null; rider.remove(); });
    view.resize();
    move();
  }
  measure();
  new ResizeObserver(measure).observe(page);
  if (document.fonts) document.fonts.ready.then(measure);
  addEventListener("scroll", move, { passive: true });
  (window.requestIdleCallback || (f => setTimeout(f, 300)))(start, { timeout: 1500 });
})();
