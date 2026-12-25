// Penjelajah hasil uji: grafik ikut orang (Uji 3), linimasa kunci (Uji 2).
(() => {
  const $ = id => document.getElementById(id);

  // Uji 3
  const KEEP = 1.35, STOP = 0.95, HZ = 5, H = 380, L = 40, R = 8, T = 14, B = 30;
  const fsvg = $("follow-chart"), scrub = $("scrub"), read = $("follow-read");
  const span = Math.max(...FOLLOW.map(f => f.d.length)) - 1;
  let run = 1;
  const X = i => L + (fsvg.clientWidth - L - R) * i / span, Y = m => H - B - (H - T - B) * (m - .8) / 1.6;
  $("tunings").innerHTML = FOLLOW.map(f => `<button type="button"><b>${f.name}</b> <strong>${f.err.toFixed(1)} cm</strong>
    <span>average distance error</span><span>${f.turn.toFixed(1)}° off direction</span><span>${f.swing.toFixed(1)} swings a minute</span><span>locked ${f.lock.toFixed(1)}% of the time</span></button>`).join("");
  const btns = [...$("tunings").querySelectorAll("button")];
  function cursor() {
    const i = +scrub.value, m = FOLLOW[run].d[i], g = fsvg.querySelector(".cur");
    if (g) g.innerHTML = `<path d="M${X(i)} ${T}V${H - B}" stroke="#14224f"/>` + (m == null ? "" : `<circle cx="${X(i)}" cy="${Y(m)}" r="9" fill="#fff" stroke="#22388f" stroke-width="5"/>`);
    const cm = m == null ? 0 : Math.round((m - KEEP) * 100);
    const say = m == null ? "person not locked, robot stops driving forward" : `${m.toFixed(2)} m, ` + (cm ? `${Math.abs(cm)} cm ${cm > 0 ? "too far" : "too close"}` : "exactly on target");
    read.textContent = `${(i / HZ).toFixed(1)} s: ${say}`;
    scrub.setAttribute("aria-valuetext", read.textContent);
  }
  function drawFollow() {
    if (!fsvg.clientWidth) return;
    const d = FOLLOW[run].d;
    let line = "", gaps = "", feet = "", pen = false;
    d.forEach((m, i) => {
      if (m == null) { gaps += `<rect x="${X(i - .5)}" y="${T}" width="${X(1) - X(0) + .5}" height="${H - T - B}"/>`; feet += `M${X(i - .5)} ${H - B - 2}H${X(i + .5) + .5}`; pen = false; }
      else { line += `${pen ? "L" : "M"}${X(i).toFixed(1)} ${Y(m).toFixed(1)}`; pen = true; }
    });
    fsvg.innerHTML = [1, 1.5, 2].map(v => `<path d="M${L} ${Y(v)}H${fsvg.clientWidth - R}" stroke="#14224f" stroke-opacity=".2"/><text x="${L - 8}" y="${Y(v) + 5}" text-anchor="end">${v.toFixed(1)}</text>`).join("")
      + [0, 20, 40, 60].map(s => `<text x="${X(s * HZ)}" y="${H - 8}" text-anchor="middle">${s}${s ? "" : " s"}</text>`).join("")
      + `<g fill="#fff" opacity=".6">${gaps}</g><path d="${feet}" stroke="#14224f" stroke-width="4"/>
      <path d="M${L} ${Y(KEEP)}H${fsvg.clientWidth - R}" stroke="#14224f" stroke-width="2" stroke-dasharray="8 7"/>
      <path d="M${L} ${Y(STOP)}H${fsvg.clientWidth - R}" stroke="#c8201a" stroke-width="2.5" stroke-dasharray="2 5"/>
      <path d="${line}" fill="none" stroke="#22388f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><g class="cur"></g>`;
    scrub.style.width = X(d.length - 1) - L + 16 + "px";
    cursor();
  }
  function tune(i) {
    run = i;
    btns.forEach((b, k) => { b.setAttribute("aria-pressed", k === i); });
    scrub.max = FOLLOW[i].d.length - 1;
    $("follow-title").textContent = `${FOLLOW[i].name}: distance to the person in one of ${FOLLOW[i].runs} runs`;
    drawFollow();
  }
  btns.forEach((b, i) => b.onclick = () => tune(i));
  scrub.oninput = cursor;
  const seek = e => {
    const x = e.clientX - fsvg.getBoundingClientRect().left;
    scrub.value = Math.round((x - L) / (fsvg.clientWidth - L - R) * span); cursor();
  };
  fsvg.onpointermove = seek; fsvg.onpointerdown = seek;
  scrub.max = FOLLOW[run].d.length - 1; scrub.value = 12 * HZ;
  tune(run);

  // Uji 2
  const lsvg = $("lock-chart"), lread = $("lock-read"), idle = lread.textContent;
  const NAME = ["locked", "guessing the position", "lost", "lock released"];
  const FILL = ["#22388f", "#fff", "#c8201a", "#14224f"], TALL = [24, 16, 10, 3], ROW = 62, MAX = 24;
  const U = t => 2 + (lsvg.clientWidth - 6) * t / MAX;
  function drawLocks() {
    if (!lsvg.clientWidth) return;
    lsvg.innerHTML = [0, 5, 10, 15, 20].map(s => `<path d="M${U(s)} 0V${ROW * 5 + 4}" stroke="#14224f" stroke-opacity=".2"/><text x="${U(s) + (s ? 0 : 1)}" y="${ROW * 5 + 22}" text-anchor="${s ? "middle" : "start"}">${s}${s ? "" : " s"}</text>`).join("")
      + LOCKS.map((k, r) => {
        const y = r * ROW + 44, kept = k.s[k.s.length - 1][1] === 0;
        return `<text x="${U(0)}" y="${y - 24}">Trial ${r + 1}: ${kept ? "lock kept" : "lock released"}</text>
          <path d="M${U(k.hide)} ${y - 15}H${U(k.show ?? k.end)}" stroke="#14224f" stroke-width="2" stroke-dasharray="2 4"/>`
          + k.s.map(([t, s], i) => { const e = k.s[i + 1] ? k.s[i + 1][0] : k.end; return `<rect x="${U(t)}" y="${y + 12 - TALL[s]}" width="${Math.max(U(e) - U(t), 1.5)}" height="${TALL[s]}" fill="${FILL[s]}"${s === 1 ? ' stroke="#14224f" stroke-width="1.5"' : ""}/>`; }).join("");
      }).join("");
  }
  const probe = e => {
    const b = lsvg.getBoundingClientRect(), r = Math.min(4, Math.max(0, Math.floor((e.clientY - b.top) / ROW))), k = LOCKS[r];
    const t = Math.max(0, (e.clientX - b.left - 2) / (b.width - 6) * MAX);
    if (t > k.end) return void (lread.textContent = idle);
    const s = k.s.filter(q => q[0] <= t).pop() || k.s[0];
    lread.textContent = `Trial ${r + 1}, ${t.toFixed(1)} s: ${NAME[s[1]]}${t >= k.hide && t <= (k.show ?? k.end) ? ", person blocked" : ""}`;
  };
  lsvg.onpointermove = probe; lsvg.onpointerdown = probe;
  lsvg.onpointerleave = e => { if (e.pointerType === "mouse") lread.textContent = idle; };

  lread.insertAdjacentHTML("afterend", `<details><summary>Read all five trials as text</summary><ol>${LOCKS.map(k =>
    `<li>Person blocked from ${k.hide.toFixed(1)} to ${(k.show ?? k.end).toFixed(1)} s. ${k.s.map(([t, s]) => `${t.toFixed(1)} s ${NAME[s]}`).join(", ")}. Recording ends at ${k.end.toFixed(1)} s.</li>`).join("")}</ol></details>`);

  const ro = new ResizeObserver(() => { drawFollow(); drawLocks(); });
  ro.observe(fsvg); ro.observe(lsvg);
})();

// Menu: tandai bagian yang sedang dibaca.
(() => {
  const links = [...document.querySelectorAll("nav a[href^='#']:not([href='#top'])")];
  const secs = links.map(a => document.querySelector(a.hash));
  let busy = false;
  const mark = () => {
    busy = false;
    const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    let n = -1;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) n = i; });
    if (end) n = secs.length - 1;
    links.forEach((a, i) => i === n ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  };
  addEventListener("scroll", () => { if (!busy) { busy = true; requestAnimationFrame(mark); } }, { passive: true });
  addEventListener("resize", mark);
  mark();
})();
