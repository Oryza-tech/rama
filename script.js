// Proyek dengan dua gambar tampil besar, sisanya di grid kecil.
const card = p => {
  const big = p.images.length > 1;
  return `<article class="p ${big ? "big" : ""}">
    <div class="pics ${p.images[0].src.includes("prime") ? "two" : ""}">${p.images.map(i => `<img src="${i.src}" alt="${i.alt}" loading="lazy">`).join("")}</div>
    <div><h3>${p.title}</h3><p class="meta">${p.meta}</p><p>${p.text}</p><p class="tech">${p.tech.join(", ")}</p></div>
  </article>`;
};
document.getElementById("big").innerHTML = PROJECTS.filter(p => p.images.length > 1).map(card).join("");
document.getElementById("small").innerHTML = PROJECTS.filter(p => p.images.length < 2).map(card).join("");

// Grafik kalibrasi, data Uji 1 skripsi (meter).
const TRUE_M = [0.5, 1, 1.5, 2, 2.5, 3];
const BEFORE = [0.62, 1.15, 1.73, 2.28, 2.75, 3.58];
const AFTER = [0.52, 0.98, 1.47, 1.93, 2.42, 3.01];
const svg = document.getElementById("chart");
function draw() {
  const W = svg.clientWidth, H = 340, L = 44, R = 16, T = 16, B = 44;
  const x = v => L + (W - L - R) * v / 3.3, y = v => H - B - (H - T - B) * v / 3.8;
  const path = a => a.map((v, i) => `${i ? "L" : "M"}${x(TRUE_M[i])} ${y(v)}`).join("");
  const dots = (a, c) => a.map((v, i) => `<circle cx="${x(TRUE_M[i])}" cy="${y(v)}" r="5" fill="${c}"/>`).join("");
  const grid = [0, 1, 2, 3].map(v => `<path d="M${L} ${y(v)}H${W - R}" stroke="#5468bb"/>
    <text x="${L - 10}" y="${y(v) + 5}" text-anchor="end">${v}</text><text x="${x(v)}" y="${H - B + 22}" text-anchor="middle">${v}</text>`).join("");
  svg.innerHTML = `${grid}
    <path d="M${x(0)} ${y(0)}L${x(3.25)} ${y(3.25)}" stroke="#fff" stroke-dasharray="5 6" opacity=".8"/>
    <path d="${path(BEFORE)}" fill="none" stroke="#ff9d5c" stroke-width="3"/>${dots(BEFORE, "#ff9d5c")}
    <path d="${path(AFTER)}" fill="none" stroke="#1fe532" stroke-width="3"/>${dots(AFTER, "#1fe532")}
    <text x="${x(1.9)}" y="${y(2.75)}" text-anchor="end">Before calibration</text>
    <text x="${x(2.1)}" y="${y(1.5)}">After calibration</text>
    <text x="${W - R}" y="${H - 4}" text-anchor="end">True distance (m)</text>`;
}
const ro = new ResizeObserver(draw);
ro.observe(svg);
