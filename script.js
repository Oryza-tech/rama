// Proyek dari data.js: yang pertama tampil lebar, yang kedua bisa dibuka-tutup, sisanya berjajar.
const pic = i => `<img src="${i.src}" alt="${i.alt}" width="${i.w}" height="${i.h}" loading="lazy">`;
const title = t => t.replace(/\b(MACS|PRIME|UPAFOAM)\b/, '<span translate="no">$1</span>');   // nama jangan ikut diterjemahkan
const words = p => `<h3>${title(p.title)}</h3><p class="meta">${p.meta}</p><p>${p.text}</p>${p.role ? `<p class="role"><b>My part:</b> ${p.role}</p>` : ""}<p class="tech">${p.tech.join(", ")}</p>`;
const [wide, hand, ...rest] = PROJECTS;
document.getElementById("work").innerHTML = `
  <article class="wide"><div class="pics">${wide.images.map(pic).join("")}</div><div class="txt">${words(wide)}</div></article>
  <article class="hand"><div class="glove">${hand.images.map(pic).join("")}<button type="button" id="grip">Close the hand</button></div><div class="txt">${words(hand)}</div></article>
  <div class="rest">${rest.map(p => `<article>${pic(p.images[0])}<div>${words(p)}</div></article>`).join("")}</div>`;
const grip = document.getElementById("grip");
grip.onclick = () => { grip.textContent = grip.parentNode.classList.toggle("shut") ? "Open the hand" : "Close the hand"; };

// Grafik kalibrasi, data Uji 1 skripsi (meter).
const TRUE_M = [0.5, 1, 1.5, 2, 2.5, 3];
const BEFORE = [0.62, 1.15, 1.73, 2.28, 2.75, 3.58];
const AFTER = [0.52, 0.98, 1.47, 1.93, 2.42, 3.01];
const svg = document.getElementById("chart");
function draw() {
  const W = svg.clientWidth, H = 336, L = 44, R = 16, T = 16, B = 44;
  const x = v => L + (W - L - R) * v / 3.3, y = v => H - B - (H - T - B) * v / 3.8;
  const path = a => a.map((v, i) => `${i ? "L" : "M"}${x(TRUE_M[i])} ${y(v)}`).join("");
  const dots = (a, c) => a.map((v, i) => `<circle cx="${x(TRUE_M[i])}" cy="${y(v)}" r="5" fill="${c}"/>`).join("");
  const grid = [0, 1, 2, 3].map(v => `<path d="M${L} ${y(v)}H${W - R}" stroke="#14224f" stroke-opacity=".2"/>
    <text x="${L - 10}" y="${y(v) + 5}" text-anchor="end">${v}</text><text x="${x(v)}" y="${H - B + 22}" text-anchor="middle">${v}</text>`).join("");
  const tail = W < 300 ? "" : " calibration";
  svg.innerHTML = `${grid}
    <path d="M${x(0)} ${y(0)}L${x(3.25)} ${y(3.25)}" stroke="#14224f" stroke-width="2" stroke-dasharray="5 6"/>
    <path d="${path(BEFORE)}" fill="none" stroke="#c8201a" stroke-width="5"/>${dots(BEFORE, "#c8201a")}
    <path d="${path(AFTER)}" fill="none" stroke="#22388f" stroke-width="5"/>${dots(AFTER, "#22388f")}
    <text x="${x(1.9)}" y="${y(2.75)}" text-anchor="end">Before${tail}</text>
    <text x="${W - R}" y="${y(W < 300 ? .7 : 1.4)}" text-anchor="end">After${tail}</text>
    <text x="${W - R}" y="${H - 4}" text-anchor="end">True distance (m)</text>`;
}
const ro = new ResizeObserver(draw);
ro.observe(svg);
