/**
 * Inline SVG scenes used only for owner-only template previews (see samples.ts). Each one is a small illustration that reads as its subject
 * (a building elevation, a room, album art, a stage, a portrait, a garment, a makeup palette) so a preview of a template looks like a real page for
 * that profession. Nothing is uploaded or fetched, and nothing here is ever stored or shown on a live page.
 */
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const pick = <T,>(a: T[], n: number, k = 0): T => a[((n >>> k) % a.length)];
const uri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
const wrap = (w: number, h: number, body: string, defs = "") => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${body}</svg>`);
const lin = (id: string, a: string, b: string, v = false) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 1}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

const SKY: [string, string][] = [["#f6c89f", "#e07a5f"], ["#bcd4e6", "#6b9ac4"], ["#f3e2c7", "#c9a27a"], ["#d9e4dd", "#7aa095"], ["#e8d5e8", "#9a7bb0"]];
const WALL = ["#e9dfd3", "#d8e0d6", "#e7d6cf", "#d6dde6", "#ece4d0"];
const VIVID: [string, string][] = [["#ff2e88", "#6a3cff"], ["#ffb020", "#ff2e88"], ["#18c3ff", "#6a3cff"], ["#2ee6a6", "#0b6e99"], ["#ff7a30", "#c2185b"]];
const SKIN = ["#8d5a3b", "#c68a64", "#5b3a29", "#e2b48f", "#a66d4a", "#3f2a1f"];
const BACK: [string, string][] = [["#f2c6b4", "#c4796a"], ["#cfd8e3", "#6f86a3"], ["#e9d9a6", "#b08a3c"], ["#c9e0d3", "#5f8f7a"], ["#e6c5dc", "#a15f8f"], ["#d9d4cf", "#6b625b"]];
const FAB = ["#b5533c", "#2f4a6d", "#d9a441", "#4f7a5a", "#7a3b69", "#1f1f1f", "#e8d8c3"];

function arch(seed: string, w: number, h: number) {
  const n = hash(seed); const [s1, s2] = pick(SKY, n); const dark = pick(["#2b2f36", "#3b3330", "#27353a", "#2f2b3a"], n, 3); const mid = pick(["#f2eee7", "#d9cfc0", "#c9d3d6", "#e8dccd"], n, 5);
  const floors = 3 + (n % 3); const bw = w * 0.52, bx = w * (0.14 + ((n >>> 4) % 16) / 100), fh = h * 0.13, base = h * 0.82; let b = "";
  for (let i = 0; i < floors; i++) { const y = base - (i + 1) * fh; const off = i % 2 ? w * 0.05 : 0; const ww = bw - (i === floors - 1 ? w * 0.08 : 0);
    b += `<rect x="${bx + off}" y="${y}" width="${ww}" height="${fh - 4}" fill="${i % 2 ? dark : mid}"/>`;
    for (let k = 0; k < 6; k++) b += `<rect x="${bx + off + 10 + k * (ww - 20) / 6}" y="${y + 10}" width="${(ww - 20) / 6 - 8}" height="${fh - 24}" fill="${i % 2 ? "#ffd98e" : "#5d7487"}" opacity="${i % 2 ? .85 : .7}"/>`; }
  b += `<rect x="${bx + bw}" y="${base - fh * 1.7}" width="${w * 0.2}" height="${fh * 1.7}" fill="${mid}"/><rect x="${bx + bw + 14}" y="${base - fh * 1.3}" width="${w * 0.2 - 28}" height="${fh * 0.9}" fill="#5d7487" opacity=".7"/>`;
  b += `<rect x="0" y="${base}" width="${w}" height="${h - base}" fill="#3a3d40"/><rect x="0" y="${base}" width="${w}" height="6" fill="#8a8f93"/>`;
  for (let k = 0; k < 4; k++) { const x = w * (0.05 + k * 0.27 + ((n >>> k) % 5) / 100); b += `<rect x="${x}" y="${base - h * 0.07}" width="4" height="${h * 0.07}" fill="#4a3b2c"/><circle cx="${x + 2}" cy="${base - h * 0.09}" r="${h * 0.05}" fill="#4f7a5a"/>`; }
  return wrap(w, h, `<rect width="${w}" height="${h}" fill="url(#s)"/><circle cx="${w * 0.8}" cy="${h * 0.22}" r="${h * 0.09}" fill="#fff6dc" opacity=".9"/>${b}`, lin("s", s1, s2, true));
}
function interior(seed: string, w: number, h: number) {
  const n = hash(seed); const wall = pick(WALL, n); const sofa = pick(FAB, n, 4); const floor = pick(["#b08b64", "#9a7a56", "#c9b79c", "#7d6a55"], n, 2); const fy = h * 0.68; let b = "";
  b += `<rect width="${w}" height="${fy}" fill="${wall}"/><rect y="${fy}" width="${w}" height="${h - fy}" fill="${floor}"/><rect y="${fy - 6}" width="${w}" height="6" fill="#00000022"/>`;
  b += `<rect x="${w * 0.58}" y="${h * 0.12}" width="${w * 0.3}" height="${h * 0.42}" fill="url(#win)"/><path d="M${w * 0.73} ${h * 0.12}V${h * 0.54}M${w * 0.58} ${h * 0.33}H${w * 0.88}" stroke="${wall}" stroke-width="7"/>`;
  b += `<polygon points="${w * 0.58},${fy} ${w * 0.88},${fy} ${w * 0.98},${h} ${w * 0.5},${h}" fill="#fff6dc" opacity=".22"/>`;
  b += `<rect x="${w * 0.08}" y="${h * 0.42}" width="${w * 0.46}" height="${h * 0.26}" rx="${h * 0.03}" fill="${sofa}"/><rect x="${w * 0.05}" y="${h * 0.5}" width="${w * 0.1}" height="${h * 0.18}" rx="${h * 0.03}" fill="${sofa}"/><rect x="${w * 0.47}" y="${h * 0.5}" width="${w * 0.1}" height="${h * 0.18}" rx="${h * 0.03}" fill="${sofa}"/><rect x="${w * 0.12}" y="${h * 0.66}" width="6" height="${h * 0.04}" fill="#2b2b2b"/><rect x="${w * 0.48}" y="${h * 0.66}" width="6" height="${h * 0.04}" fill="#2b2b2b"/>`;
  b += `<ellipse cx="${w * 0.4}" cy="${h * 0.84}" rx="${w * 0.2}" ry="${h * 0.05}" fill="${pick(FAB, n, 8)}" opacity=".55"/><rect x="${w * 0.3}" y="${h * 0.73}" width="${w * 0.2}" height="${h * 0.05}" rx="4" fill="#3a2f27"/>`;
  b += `<line x1="${w * 0.2}" y1="0" x2="${w * 0.2}" y2="${h * 0.22}" stroke="#2b2b2b" stroke-width="3"/><path d="M${w * 0.14} ${h * 0.3}Q${w * 0.2} ${h * 0.18} ${w * 0.26} ${h * 0.3}Z" fill="#d9a441"/>`;
  b += `<rect x="${w * 0.91}" y="${h * 0.6}" width="${w * 0.05}" height="${h * 0.12}" fill="#8a5a3c"/><ellipse cx="${w * 0.935}" cy="${h * 0.52}" rx="${w * 0.04}" ry="${h * 0.1}" fill="#4f7a5a"/>`;
  return wrap(w, h, b, `<linearGradient id="win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe6f5"/><stop offset="1" stop-color="#fbf3dc"/></linearGradient>`);
}
function cover(seed: string, w: number, h: number) {
  const n = hash(seed); const [a, b2] = pick(VIVID, n); const dark = pick(["#120a1f", "#0b1620", "#1c0d0d", "#0d1a14"], n, 3); const kind = n % 3; let b = "";
  if (kind === 0) { for (let i = 7; i > 0; i--) b += `<circle cx="${w / 2}" cy="${h * 0.55}" r="${i * w * 0.07}" fill="${i % 2 ? a : b2}" opacity="${0.35 + i * 0.09}"/>`; b += `<circle cx="${w / 2}" cy="${h * 0.55}" r="${w * 0.04}" fill="${dark}"/>`; }
  else if (kind === 1) { b += `<circle cx="${w / 2}" cy="${h * 0.58}" r="${w * 0.3}" fill="${a}"/>`; for (let i = 0; i < 6; i++) b += `<rect x="0" y="${h * (0.5 + i * 0.07)}" width="${w}" height="${h * (0.012 + i * 0.006)}" fill="${dark}"/>`; }
  else { for (let i = 0; i < 9; i++) b += `<rect x="${w * (0.08 + i * 0.1)}" y="${h * (0.75 - ((n >>> i) % 40) / 100)}" width="${w * 0.07}" height="${h * 0.9}" rx="${w * 0.035}" fill="${i % 2 ? a : b2}"/>`; }
  b += `<rect x="${w * 0.07}" y="${h * 0.07}" width="${w * 0.34}" height="${h * 0.012}" fill="#ffffffcc"/><rect x="${w * 0.07}" y="${h * 0.1}" width="${w * 0.2}" height="${h * 0.01}" fill="#ffffff80"/>`;
  return wrap(w, h, `<rect width="${w}" height="${h}" fill="${dark}"/><rect width="${w}" height="${h}" fill="url(#g)" opacity=".8"/>${b}`, lin("g", a, dark));
}
function stage(seed: string, w: number, h: number) {
  const n = hash(seed); const c1 = pick(["#ff2e88", "#6a3cff", "#18c3ff", "#ffb020"], n); const c2 = pick(["#6a3cff", "#ff2e88", "#ffb020", "#18c3ff"], n, 3); let b = `<rect width="${w}" height="${h}" fill="#08070d"/>`;
  [0.2, 0.5, 0.8].forEach((x, i) => { b += `<polygon points="${w * x - 10},0 ${w * x + 10},0 ${w * (x + (i - 1) * 0.35 + 0.15)},${h * 0.85} ${w * (x + (i - 1) * 0.35 - 0.2)},${h * 0.85}" fill="${i % 2 ? c2 : c1}" opacity=".28"/>`; });
  b += `<rect y="${h * 0.8}" width="${w}" height="${h * 0.2}" fill="#14111c"/><ellipse cx="${w / 2}" cy="${h * 0.8}" rx="${w * 0.4}" ry="${h * 0.04}" fill="${c1}" opacity=".35"/>`;
  b += `<circle cx="${w / 2}" cy="${h * 0.42}" r="${h * 0.07}" fill="#050409"/><path d="M${w / 2 - w * 0.1} ${h * 0.82}Q${w / 2} ${h * 0.5} ${w / 2 + w * 0.1} ${h * 0.82}Z" fill="#050409"/><rect x="${w / 2 + w * 0.05}" y="${h * 0.38}" width="4" height="${h * 0.2}" fill="#050409"/>`;
  for (let i = 0; i < 18; i++) { const x = (i + 0.5) * w / 18; b += `<circle cx="${x}" cy="${h * (0.93 + ((n >>> i) % 4) / 100)}" r="${h * 0.04}" fill="#030206"/>`; }
  return wrap(w, h, b);
}
function portrait(seed: string, w: number, h: number, look = 0) {
  const n = hash(seed); const [a, b2] = pick(BACK, n, 2); const skin = pick(SKIN, n, 5); const cloth = pick(FAB, n, 7); const hair = pick(["#1a1210", "#2b1b14", "#4a2c1d", "#0f0f12"], n, 9); const cx = w / 2; const hy = h * 0.36;
  const style = (n >>> 11) % 3; let b = `<rect width="${w}" height="${h}" fill="url(#bk)"/>`;
  if (look === 1) b += `<circle cx="${cx}" cy="${h * 0.45}" r="${w * 0.42}" fill="#ffffff" opacity=".12"/>`;
  b += style === 0 ? `<ellipse cx="${cx}" cy="${hy}" rx="${w * 0.2}" ry="${h * 0.14}" fill="${hair}"/><rect x="${cx - w * 0.2}" y="${hy}" width="${w * 0.4}" height="${h * 0.22}" rx="${w * 0.1}" fill="${hair}"/>` : style === 1 ? `<circle cx="${cx}" cy="${hy - h * 0.1}" r="${w * 0.1}" fill="${hair}"/><ellipse cx="${cx}" cy="${hy}" rx="${w * 0.17}" ry="${h * 0.12}" fill="${hair}"/>` : `<ellipse cx="${cx}" cy="${hy - h * 0.01}" rx="${w * 0.17}" ry="${h * 0.12}" fill="${hair}"/>`;
  b += `<rect x="${cx - w * 0.05}" y="${hy + h * 0.1}" width="${w * 0.1}" height="${h * 0.14}" fill="${skin}"/><path d="M${w * 0.06} ${h}Q${w * 0.1} ${h * 0.6} ${cx} ${h * 0.56}Q${w * 0.9} ${h * 0.6} ${w * 0.94} ${h}Z" fill="${cloth}"/><path d="M${cx - w * 0.12} ${h * 0.575}Q${cx} ${h * 0.7} ${cx + w * 0.12} ${h * 0.575}" fill="${skin}"/>`;
  b += `<ellipse cx="${cx}" cy="${hy + h * 0.02}" rx="${w * 0.145}" ry="${h * 0.115}" fill="${skin}"/>`;
  if (style !== 2) b += `<path d="M${cx - w * 0.15} ${hy - h * 0.02}Q${cx} ${hy - h * 0.16} ${cx + w * 0.15} ${hy - h * 0.02}Q${cx} ${hy - h * 0.07} ${cx - w * 0.15} ${hy - h * 0.02}Z" fill="${hair}"/>`;
  b += `<circle cx="${cx - w * 0.055}" cy="${hy + h * 0.015}" r="${w * 0.011}" fill="#1b1210"/><circle cx="${cx + w * 0.055}" cy="${hy + h * 0.015}" r="${w * 0.011}" fill="#1b1210"/><path d="M${cx - w * 0.04} ${hy + h * 0.065}Q${cx} ${hy + h * 0.09} ${cx + w * 0.04} ${hy + h * 0.065}" stroke="#8a3b3b" stroke-width="${w * 0.008}" fill="none" stroke-linecap="round"/>`;
  return wrap(w, h, b, lin("bk", a, b2, true));
}
function garment(seed: string, w: number, h: number) {
  const n = hash(seed); const [a, b2] = pick(BACK, n); const f = pick(FAB, n, 3); const f2 = pick(FAB, n, 6); const cx = w / 2; const pat = (n >>> 9) % 3; let b = `<rect width="${w}" height="${h}" fill="url(#bk)"/><ellipse cx="${cx}" cy="${h * 0.93}" rx="${w * 0.3}" ry="${h * 0.025}" fill="#00000030"/>`;
  const dress = `M${cx - w * 0.1} ${h * 0.24}L${cx - w * 0.07} ${h * 0.4}Q${cx - w * 0.2} ${h * 0.55} ${cx - w * 0.3} ${h * 0.9}L${cx + w * 0.3} ${h * 0.9}Q${cx + w * 0.2} ${h * 0.55} ${cx + w * 0.07} ${h * 0.4}L${cx + w * 0.1} ${h * 0.24}Q${cx} ${h * 0.3} ${cx - w * 0.1} ${h * 0.24}Z`;
  b += `<path d="M${cx} ${h * 0.1}v${h * 0.04}M${cx - w * 0.12} ${h * 0.2}L${cx} ${h * 0.14}L${cx + w * 0.12} ${h * 0.2}" stroke="#3a2f27" stroke-width="${w * 0.008}" fill="none"/><clipPath id="cl"><path d="${dress}"/></clipPath><path d="${dress}" fill="${f}"/>`;
  b += `<g clip-path="url(#cl)">${pat === 0 ? Array.from({ length: 10 }, (_, i) => `<rect x="${cx - w * 0.3 + i * w * 0.065}" y="0" width="${w * 0.022}" height="${h}" fill="${f2}" opacity=".55"/>`).join("") : pat === 1 ? Array.from({ length: 24 }, (_, i) => `<circle cx="${cx - w * 0.3 + ((i * 53) % 100) * w * 0.006}" cy="${h * 0.3 + Math.floor(i / 4) * h * 0.1}" r="${w * 0.016}" fill="${f2}" opacity=".7"/>`).join("") : Array.from({ length: 8 }, (_, i) => `<path d="M${cx - w * 0.1 + i * w * 0.03} ${h * 0.4}Q${cx - w * 0.3 + i * w * 0.08} ${h * 0.65} ${cx - w * 0.3 + i * w * 0.085} ${h * 0.9}" stroke="#00000030" stroke-width="2" fill="none"/>`).join("")}</g>`;
  b += `<path d="M${cx - w * 0.095} ${h * 0.4}Q${cx} ${h * 0.43} ${cx + w * 0.095} ${h * 0.4}" stroke="${f2}" stroke-width="${h * 0.012}" fill="none"/>`;
  return wrap(w, h, b, lin("bk", a, b2, true));
}
function beauty(seed: string, w: number, h: number) {
  const n = hash(seed); const [a, b2] = pick(BACK, n); const skin = pick(SKIN, n, 5); const lip = pick(["#a3263d", "#c4564a", "#7a1f3d", "#d0707a"], n, 3); const cx = w / 2; let b = `<rect width="${w}" height="${h}" fill="url(#bk)"/>`;
  b += `<ellipse cx="${cx}" cy="${h * 0.48}" rx="${w * 0.3}" ry="${h * 0.34}" fill="${skin}"/><path d="M${cx - w * 0.3} ${h * 0.45}Q${cx - w * 0.28} ${h * 0.1} ${cx} ${h * 0.12}Q${cx + w * 0.28} ${h * 0.1} ${cx + w * 0.3} ${h * 0.45}Q${cx + w * 0.22} ${h * 0.25} ${cx} ${h * 0.26}Q${cx - w * 0.22} ${h * 0.25} ${cx - w * 0.3} ${h * 0.45}Z" fill="#1a1210"/>`;
  [-1, 1].forEach((s) => { b += `<path d="M${cx + s * w * 0.06} ${h * 0.43}Q${cx + s * w * 0.14} ${h * 0.39} ${cx + s * w * 0.22} ${h * 0.43}Q${cx + s * w * 0.14} ${h * 0.47} ${cx + s * w * 0.06} ${h * 0.43}Z" fill="${pick(FAB, n, 6 + (s > 0 ? 1 : 0))}" opacity=".85"/><circle cx="${cx + s * w * 0.14}" cy="${h * 0.432}" r="${w * 0.016}" fill="#1b1210"/>`; });
  b += `<path d="M${cx - w * 0.11} ${h * 0.66}Q${cx - w * 0.03} ${h * 0.62} ${cx} ${h * 0.645}Q${cx + w * 0.03} ${h * 0.62} ${cx + w * 0.11} ${h * 0.66}Q${cx} ${h * 0.74} ${cx - w * 0.11} ${h * 0.66}Z" fill="${lip}"/>`;
  b += Array.from({ length: 5 }, (_, i) => `<circle cx="${w * (0.14 + i * 0.18)}" cy="${h * 0.92}" r="${w * 0.055}" fill="${pick(FAB.concat(["#e0917c", "#c4564a"]), n, i * 3)}" stroke="#ffffff90" stroke-width="3"/>`).join("");
  return wrap(w, h, b, lin("bk", a, b2, true));
}

const DUSK: [string, string][] = [["#0d2b3a", "#e58a4b"], ["#1a1233", "#f2a65a"], ["#0b2b2a", "#d9c27a"], ["#2a1520", "#e8744f"], ["#101a2e", "#8fb7d6"]];
/** A cinematic still: a low sun, a ridge line, a city at dusk or a boat on open water, with a dark foreground. */
function film(seed: string, w: number, h: number) {
  const n = hash(seed); const [a, b2] = pick(DUSK, n); const k = n % 3; const hz = h * (0.6 + ((n >>> 4) % 10) / 100); const sx = w * (0.2 + ((n >>> 6) % 55) / 100);
  let b = `<rect width="${w}" height="${h}" fill="url(#sk)"/><circle cx="${sx}" cy="${hz - h * 0.1}" r="${h * 0.2}" fill="#fff1d6" opacity=".22"/><circle cx="${sx}" cy="${hz - h * 0.1}" r="${h * 0.075}" fill="#fff6e4" opacity=".92"/>`;
  if (k === 0) for (let i = 0; i < 3; i++) b += `<path d="M0 ${hz}L0 ${hz - h * (0.12 + i * 0.05)}Q${w * 0.25} ${hz - h * (0.3 + i * 0.04)} ${w * (0.5 - i * 0.1)} ${hz - h * (0.14 + i * 0.03)}T${w} ${hz - h * (0.1 + i * 0.06)}L${w} ${hz}Z" fill="#05080c" opacity="${0.35 + i * 0.25}"/>`;
  else if (k === 1) for (let i = 0; i < 16; i++) { const bh = h * (0.12 + ((n >>> i) % 30) / 100); const bw = w / 16; b += `<rect x="${i * bw}" y="${hz - bh}" width="${bw - 3}" height="${bh}" fill="#06090d"/>`; for (let j = 0; j < 4; j++) if ((n >>> (i + j)) % 3 === 0) b += `<rect x="${i * bw + 4}" y="${hz - bh + 8 + j * 14}" width="${bw * 0.25}" height="5" fill="#ffd9a0" opacity=".85"/>`; }
  else { for (let i = 0; i < 5; i++) b += `<rect y="${hz + i * h * 0.05}" width="${w}" height="${h * 0.012}" fill="#fff1d6" opacity="${0.18 - i * 0.03}"/>`; b += `<path d="M${w * 0.58} ${hz - h * 0.02}L${w * 0.64} ${hz - h * 0.2}L${w * 0.7} ${hz - h * 0.02}Z" fill="#06090d"/><rect x="${w * 0.52}" y="${hz - h * 0.02}" width="${w * 0.24}" height="${h * 0.025}" rx="3" fill="#06090d"/>`; }
  b += `<rect y="${hz}" width="${w}" height="${h - hz}" fill="#05080c" opacity="${k === 2 ? 0.55 : 0.88}"/><rect y="${hz - 2}" width="${w}" height="3" fill="#fff1d6" opacity=".22"/>`;
  return wrap(w, h, b, lin("sk", a, b2, true));
}

const PEARL: [string, string][] = [["#f4ece4", "#d3bfae"], ["#e8eef1", "#a7bdc9"], ["#f0e6ea", "#c5a5b4"], ["#e9eee6", "#a5b89d"], ["#f3e9d8", "#c9a877"]];
/** A wedding portrait: a couple in soft light, sometimes under a flowered arch, with out-of-focus lights behind them. */
function wedding(seed: string, w: number, h: number) {
  const n = hash(seed); const [a, b2] = pick(PEARL, n); const s1 = pick(SKIN, n, 5), s2 = pick(SKIN, n, 8); const cx = w / 2; const suit = pick(["#1d2733", "#2b2a33", "#33302a", "#223a37"], n, 3);
  const s = Math.min(w, h * 0.8); const bx = cx - s * 0.12, gx = cx + s * 0.12, hy = h * 0.46, fy = h * 0.98, my = (hy + fy) / 2;
  let b = `<rect width="${w}" height="${h}" fill="url(#bk)"/>`;
  for (let i = 0; i < 9; i++) b += `<circle cx="${w * (((n >>> i) % 90) + 5) / 100}" cy="${h * (((n >>> (i + 3)) % 60) + 5) / 100}" r="${h * (0.03 + ((n >>> (i + 5)) % 6) / 100)}" fill="#ffffff" opacity=".22"/>`;
  if (n % 3 === 0) { b += `<path d="M${w * 0.18} ${h}V${h * 0.38}A${w * 0.32} ${w * 0.32} 0 0 1 ${w * 0.82} ${h * 0.38}V${h}" fill="none" stroke="#ffffff" stroke-opacity=".75" stroke-width="${w * 0.018}"/>`; for (let i = 0; i < 12; i++) { const ang = Math.PI * (1 - i / 11); b += `<circle cx="${cx + Math.cos(ang) * w * 0.32}" cy="${h * 0.38 - Math.sin(ang) * w * 0.32}" r="${w * 0.028}" fill="${pick(["#f6d6d0", "#ffffff", "#e9b8b0", "#c8d8bf"], n, i)}"/>`; } }
  b += `<ellipse cx="${cx}" cy="${fy}" rx="${s * 0.42}" ry="${s * 0.025}" fill="#00000026"/>`;
  b += `<path d="M${bx - s * 0.05} ${hy + s * 0.08}Q${bx - s * 0.2} ${my} ${bx - s * 0.3} ${fy}L${bx + s * 0.3} ${fy}Q${bx + s * 0.2} ${my} ${bx + s * 0.05} ${hy + s * 0.08}Z" fill="#fffaf2"/><rect x="${bx - s * 0.045}" y="${hy - s * 0.005}" width="${s * 0.09}" height="${s * 0.1}" fill="${s2}"/><circle cx="${bx}" cy="${hy - s * 0.02}" r="${s * 0.05}" fill="${s2}"/><path d="M${bx - s * 0.055} ${hy - s * 0.04}Q${bx} ${hy - s * 0.12} ${bx + s * 0.055} ${hy - s * 0.04}Q${bx} ${hy - s * 0.07} ${bx - s * 0.055} ${hy - s * 0.04}Z" fill="#1a1210"/><path d="M${bx - s * 0.05} ${hy - s * 0.06}Q${bx - s * 0.2} ${my} ${bx - s * 0.26} ${fy}L${bx - s * 0.2} ${fy}Q${bx - s * 0.12} ${my} ${bx - s * 0.02} ${hy - s * 0.06}Z" fill="#ffffff" opacity=".7"/>`;
  b += `<path d="M${gx - s * 0.09} ${hy + s * 0.1}L${gx - s * 0.1} ${fy}L${gx + s * 0.1} ${fy}L${gx + s * 0.09} ${hy + s * 0.1}Q${gx} ${hy + s * 0.06} ${gx - s * 0.09} ${hy + s * 0.1}Z" fill="${suit}"/><rect x="${gx - s * 0.04}" y="${hy}" width="${s * 0.08}" height="${s * 0.1}" fill="${s1}"/><circle cx="${gx}" cy="${hy - s * 0.02}" r="${s * 0.05}" fill="${s1}"/><path d="M${gx - s * 0.05} ${hy - s * 0.03}Q${gx} ${hy - s * 0.1} ${gx + s * 0.05} ${hy - s * 0.03}Q${gx} ${hy - s * 0.06} ${gx - s * 0.05} ${hy - s * 0.03}Z" fill="#14100e"/><path d="M${gx} ${hy + s * 0.09}L${gx - s * 0.015} ${hy + s * 0.2}L${gx} ${hy + s * 0.24}L${gx + s * 0.015} ${hy + s * 0.2}Z" fill="#ffffff"/>`;
  b += `<circle cx="${bx + s * 0.07}" cy="${hy + s * 0.3}" r="${s * 0.05}" fill="${pick(["#e9a3a0", "#f2c6b4", "#c9a0c4"], n, 9)}"/><circle cx="${bx + s * 0.06}" cy="${hy + s * 0.29}" r="${s * 0.02}" fill="#ffffff" opacity=".8"/>`;
  return wrap(w, h, b, lin("bk", a, b2, true));
}

const GOU: string[][] = [["#f2c14e", "#2f8f5b", "#e4572e", "#2b2d7a", "#f7e7ce"], ["#ff8fab", "#3a86ff", "#ffbe0b", "#1b4332", "#fdf0d5"], ["#e07a5f", "#3d405b", "#81b29a", "#f2cc8f", "#f4f1de"], ["#9b5de5", "#00bbf9", "#fee440", "#f15bb5", "#fff8e7"]];
/** Flat, painterly illustration: a sun disc, soft blobs, leaves and speckle in a four-colour palette. */
function gouache(seed: string, w: number, h: number) {
  const n = hash(seed); const P = pick(GOU, n); const s = Math.min(w, h);
  let b = `<rect width="${w}" height="${h}" fill="${P[4]}"/><circle cx="${w * 0.5}" cy="${h * 0.42}" r="${s * 0.34}" fill="${P[(n >>> 3) % 4]}"/>`;
  for (let i = 0; i < 4; i++) { const x = w * (0.12 + ((n >>> (i * 3)) % 76) / 100), y = h * (0.45 + ((n >>> (i * 3 + 1)) % 45) / 100), r = s * (0.12 + ((n >>> (i * 3 + 2)) % 14) / 100); b += `<path d="M${x - r} ${y}Q${x - r} ${y - r * 1.3} ${x} ${y - r * 1.1}Q${x + r} ${y - r * 1.4} ${x + r} ${y}Q${x + r * 0.6} ${y + r * 0.9} ${x} ${y + r * 0.7}Q${x - r * 0.9} ${y + r * 0.8} ${x - r} ${y}Z" fill="${P[(i + 1 + (n % 3)) % 4]}"/>`; }
  for (let i = 0; i < 7; i++) { const x = w * (0.08 + i * 0.13), y = h * (0.93 - ((n >>> i) % 14) / 100); b += `<path d="M${x} ${h}Q${x - s * 0.05} ${y} ${x + s * 0.02} ${y - s * 0.16}Q${x + s * 0.09} ${y} ${x} ${h}Z" fill="${P[(i + 2) % 4]}" opacity=".92"/>`; }
  for (let i = 0; i < 26; i++) b += `<circle cx="${w * (((n >>> (i % 20)) * (i + 3)) % 97) / 100}" cy="${h * (((n >>> ((i + 5) % 20)) * (i + 7)) % 89) / 100}" r="${s * 0.006}" fill="${P[4]}" opacity=".55"/>`;
  return wrap(w, h, b);
}

const HUE: [string, string][] = [["#00a389", "#0c1a2b"], ["#ff4f64", "#3a1156"], ["#4a6bff", "#0c1a2b"], ["#ffb02e", "#7a1c3b"], ["#12c2a0", "#143a5c"]];
/** Vertical social content: a talking-head video frame, a growth chart or a carousel slide, each with a caption bar. */
function social(seed: string, w: number, h: number) {
  const n = hash(seed); const [a, b2] = pick(HUE, n); const k = n % 3; const cx = w / 2;
  let b = `<rect width="${w}" height="${h}" fill="url(#bg)"/>`;
  if (k === 0) b += `<circle cx="${cx}" cy="${h * 0.4}" r="${w * 0.27}" fill="#ffffff" opacity=".14"/><circle cx="${cx}" cy="${h * 0.38}" r="${w * 0.14}" fill="${pick(SKIN, n, 5)}"/><path d="M${cx - w * 0.3} ${h * 0.7}Q${cx} ${h * 0.5} ${cx + w * 0.3} ${h * 0.7}L${cx + w * 0.3} ${h * 0.76}L${cx - w * 0.3} ${h * 0.76}Z" fill="#ffffff" opacity=".92"/><circle cx="${w * 0.84}" cy="${h * 0.09}" r="${w * 0.05}" fill="#ffffff"/><path d="M${w * 0.825} ${h * 0.075}L${w * 0.86} ${h * 0.09}L${w * 0.825} ${h * 0.105}Z" fill="${b2}"/>`;
  else if (k === 1) { for (let i = 0; i < 5; i++) { const bh = h * (0.12 + i * 0.11); b += `<rect x="${w * (0.12 + i * 0.16)}" y="${h * 0.72 - bh}" width="${w * 0.11}" height="${bh}" rx="${w * 0.015}" fill="#ffffff" opacity="${0.45 + i * 0.12}"/>`; } b += `<rect x="${w * 0.12}" y="${h * 0.1}" width="${w * 0.5}" height="${h * 0.022}" rx="4" fill="#ffffff"/><rect x="${w * 0.12}" y="${h * 0.15}" width="${w * 0.34}" height="${h * 0.016}" rx="4" fill="#ffffff" opacity=".6"/>`; }
  else b += `<path d="M${w * 0.1} ${h * 0.66}L${w * 0.3} ${h * 0.55}L${w * 0.48} ${h * 0.6}L${w * 0.68} ${h * 0.38}L${w * 0.9} ${h * 0.22}" fill="none" stroke="#ffffff" stroke-width="${w * 0.018}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${w * 0.9}" cy="${h * 0.22}" r="${w * 0.03}" fill="#ffffff"/><path d="M${w * 0.1} ${h * 0.66}L${w * 0.3} ${h * 0.55}L${w * 0.48} ${h * 0.6}L${w * 0.68} ${h * 0.38}L${w * 0.9} ${h * 0.22}V${h * 0.74}H${w * 0.1}Z" fill="#ffffff" opacity=".14"/>`;
  b += `<rect x="${w * 0.1}" y="${h * 0.84}" width="${w * 0.62}" height="${h * 0.022}" rx="4" fill="#ffffff" opacity=".9"/><rect x="${w * 0.1}" y="${h * 0.89}" width="${w * 0.4}" height="${h * 0.016}" rx="4" fill="#ffffff" opacity=".55"/>`;
  return wrap(w, h, b, lin("bg", a, b2, true));
}

const BOOK: [string, string, string][] = [["#1d3b53", "#f2c14e", "#f4efe6"], ["#7a1f2b", "#f2d7b6", "#fbeee0"], ["#2f5d50", "#e9e2c8", "#f5f1e3"], ["#e9dcc3", "#c0392b", "#2a1a12"], ["#111827", "#6ee7b7", "#e5e7eb"], ["#f4d35e", "#0d3b66", "#0d3b66"]];
/** A book cover: a colour field with a bold shape (sun, arches or ruled lines), a title block and a shaded spine. */
function book(seed: string, w: number, h: number) {
  const n = hash(seed); const [bg, fg, tx] = pick(BOOK, n); const k = (n >>> 5) % 3; let b = `<rect width="${w}" height="${h}" fill="${bg}"/>`;
  if (k === 0) { b += `<circle cx="${w / 2}" cy="${h * 0.38}" r="${w * 0.28}" fill="${fg}"/>`; for (let i = 0; i < 3; i++) b += `<rect x="${w * 0.1}" y="${h * (0.58 + i * 0.03)}" width="${w * 0.8}" height="${h * 0.012}" fill="${fg}" opacity="${0.9 - i * 0.25}"/>`; }
  else if (k === 1) for (let i = 0; i < 4; i++) { const r = w * (0.34 - i * 0.07); b += `<path d="M${w / 2 - r} ${h * 0.64}V${h * 0.36}A${r} ${r} 0 0 1 ${w / 2 + r} ${h * 0.36}V${h * 0.64}Z" fill="${i % 2 ? bg : fg}" opacity="${i % 2 ? 1 : 0.9}"/>`; }
  else for (let i = 0; i < 9; i++) b += `<rect x="${w * 0.1}" y="${h * (0.1 + i * 0.065)}" width="${w * (0.3 + ((n >>> i) % 50) / 100)}" height="${Math.max(3, h * 0.006)}" fill="${fg}" opacity=".85"/>`;
  b += `<rect x="${w * 0.1}" y="${h * 0.74}" width="${w * 0.7}" height="${h * 0.042}" fill="${tx}"/><rect x="${w * 0.1}" y="${h * 0.8}" width="${w * 0.46}" height="${h * 0.03}" fill="${tx}" opacity=".8"/><rect x="${w * 0.1}" y="${h * 0.91}" width="${w * 0.28}" height="${h * 0.02}" fill="${tx}" opacity=".6"/>`;
  b += `<rect width="${w * 0.05}" height="${h}" fill="#000000" opacity=".2"/><rect x="${w * 0.05}" width="${w * 0.008}" height="${h}" fill="#ffffff" opacity=".25"/>`;
  return wrap(w, h, b);
}

const AGENCY: [string, string, string][] = [["#1b1bff", "#ffd9e6", "#ffffff"], ["#ff7a45", "#1a1a1a", "#fff1e6"], ["#0f3d2e", "#c8f0d6", "#ffffff"], ["#f5b700", "#101010", "#ffffff"], ["#ff6fa5", "#2b0f3a", "#ffffff"]];
/** A campaign visual: a bold poster with a giant shape, a second colour block and a headline. */
function campaign(seed: string, w: number, h: number) {
  const n = hash(seed); const [a, b2, c] = pick(AGENCY, n); const k = (n >>> 4) % 3; let b = `<rect width="${w}" height="${h}" fill="${a}"/>`;
  if (k === 0) b += `<circle cx="${w * 0.7}" cy="${h * 0.45}" r="${h * 0.42}" fill="${b2}"/><rect x="${w * 0.08}" y="${h * 0.58}" width="${w * 0.46}" height="${h * 0.3}" fill="${c}"/>`;
  else if (k === 1) { for (let i = 0; i < 7; i++) b += `<rect x="${w * i * 0.15}" y="0" width="${w * 0.07}" height="${h}" fill="${b2}" opacity=".9"/>`; b += `<circle cx="${w * 0.5}" cy="${h * 0.5}" r="${h * 0.3}" fill="${c}"/>`; }
  else { for (let i = 0; i < 5; i++) b += `<rect x="${w * 0.08}" y="${h * (0.1 + i * 0.16)}" width="${w * (0.4 + ((n >>> i) % 45) / 100)}" height="${h * 0.11}" rx="${h * 0.055}" fill="${i % 2 ? c : b2}"/>`; }
  b += `<rect x="${w * 0.08}" y="${h * 0.9}" width="${w * 0.38}" height="${h * 0.028}" fill="${k === 2 ? c : b2}" opacity=".9"/>`;
  return wrap(w, h, b);
}

const ACC = ["#e11d74", "#2f6bff", "#0ea5a4", "#7c3aed", "#f59e0b"];
/** An app screen: a dashboard on wide frames, a mobile list screen on tall ones. `wire` draws the same layout as a grey, dashed wireframe. */
function ui(seed: string, w: number, h: number, wire: boolean) {
  const n = hash(seed); const ac = wire ? "#b0b0b0" : pick(ACC, n); const bg = wire ? "#f2f2f2" : "#f4f6fa"; const card = wire ? "#fafafa" : "#ffffff"; const bar = wire ? "#cfcfcf" : "#cdd3df"; const dark = wire ? "#d9d9d9" : "#14151a"; const edge = wire ? ' stroke="#b8b8b8" stroke-width="2" stroke-dasharray="7 5"' : "";
  const box = (x: number, y: number, ww: number, hh: number, r: number, f = card) => `<rect x="${x}" y="${y}" width="${ww}" height="${hh}" rx="${r}" fill="${f}"${edge}/>`;
  const line = (x: number, y: number, ww: number, o = 1) => `<rect x="${x}" y="${y}" width="${ww}" height="${Math.max(6, Math.min(w, h) * 0.014)}" rx="3" fill="${bar}" opacity="${o}"/>`;
  let b = `<rect width="${w}" height="${h}" fill="${bg}"/>`;
  if (w >= h) {
    b += box(0, 0, w * 0.18, h, 0, dark); for (let i = 0; i < 5; i++) b += `<rect x="${w * 0.025}" y="${h * (0.14 + i * 0.07)}" width="${w * 0.11}" height="${h * 0.022}" rx="4" fill="${i === 0 ? ac : wire ? "#bdbdbd" : "#3a3d48"}"/>`;
    b += box(w * 0.21, h * 0.04, w * 0.4, h * 0.07, h * 0.035) + `<circle cx="${w * 0.94}" cy="${h * 0.075}" r="${h * 0.04}" fill="${ac}"/>`;
    for (let i = 0; i < 3; i++) { const x = w * (0.21 + i * 0.265); b += box(x, h * 0.16, w * 0.25, h * 0.16, h * 0.02) + line(x + w * 0.018, h * 0.2, w * 0.08) + `<rect x="${x + w * 0.018}" y="${h * 0.245}" width="${w * 0.1}" height="${h * 0.04}" rx="4" fill="${ac}"/>`; }
    b += box(w * 0.21, h * 0.36, w * 0.5, h * 0.56, h * 0.02); for (let i = 0; i < 10; i++) { const bh = h * (0.12 + ((n >>> i) % 30) / 100); b += `<rect x="${w * (0.235 + i * 0.045)}" y="${h * 0.88 - bh}" width="${w * 0.028}" height="${bh}" rx="4" fill="${wire ? "#d0d0d0" : ac}" opacity="${0.5 + (i % 4) * 0.12}"/>`; }
    b += box(w * 0.74, h * 0.36, w * 0.23, h * 0.56, h * 0.02); for (let i = 0; i < 5; i++) b += `<circle cx="${w * 0.765}" cy="${h * (0.43 + i * 0.09)}" r="${h * 0.025}" fill="${ac}" opacity=".7"/>` + line(w * 0.8, h * (0.415 + i * 0.09), w * 0.13) + line(w * 0.8, h * (0.445 + i * 0.09), w * 0.08, 0.6);
  } else {
    b += `<rect x="${w * 0.07}" y="${h * 0.045}" width="${w * 0.22}" height="${h * 0.012}" rx="4" fill="${dark}" opacity=".7"/>` + line(w * 0.07, h * 0.08, w * 0.5) + `<circle cx="${w * 0.88}" cy="${h * 0.075}" r="${w * 0.05}" fill="${ac}"/>`;
    b += box(w * 0.07, h * 0.12, w * 0.86, h * 0.24, w * 0.05, wire ? "#e4e4e4" : ac) + `<rect x="${w * 0.12}" y="${h * 0.16}" width="${w * 0.4}" height="${h * 0.02}" rx="4" fill="#ffffff" opacity=".9"/><rect x="${w * 0.12}" y="${h * 0.2}" width="${w * 0.28}" height="${h * 0.014}" rx="4" fill="#ffffff" opacity=".6"/><rect x="${w * 0.12}" y="${h * 0.28}" width="${w * 0.24}" height="${h * 0.04}" rx="${h * 0.02}" fill="#ffffff"/>`;
    for (let i = 0; i < 4; i++) { const y = h * (0.4 + i * 0.1); b += box(w * 0.07, y, w * 0.86, h * 0.085, w * 0.035) + `<circle cx="${w * 0.15}" cy="${y + h * 0.0425}" r="${w * 0.045}" fill="${ac}" opacity="${0.35 + i * 0.15}"/>` + line(w * 0.25, y + h * 0.026, w * 0.4) + line(w * 0.25, y + h * 0.05, w * 0.24, 0.6); }
    b += box(w * 0.07, h * 0.82, w * 0.86, h * 0.065, h * 0.0325, wire ? "#dcdcdc" : ac) + box(0, h * 0.925, w, h * 0.075, 0, card) + [0, 1, 2, 3].map((i) => `<circle cx="${w * (0.14 + i * 0.24)}" cy="${h * 0.9625}" r="${w * 0.028}" fill="${i === 0 ? ac : bar}"/>`).join("");
  }
  return wrap(w, h, b);
}

const SALON: [string, string][] = [["#161a24", "#2b3550"], ["#1c1713", "#4a3626"], ["#10181a", "#27474d"], ["#1a1420", "#463057"]];
/** A barbershop corner: a lit mirror, a leather chair, a striped pole and a shelf of bottles. */
function salon(seed: string, w: number, h: number) {
  const n = hash(seed); const [a, b2] = pick(SALON, n); const cx = w / 2; const lg = pick(["#d9402f", "#c9a24a", "#e0e0e0"], n, 3); const bl = pick(["#2a56d0", "#1f7a5a", "#7a3fb0"], n, 5);
  let b = `<rect width="${w}" height="${h}" fill="url(#bk)"/><rect y="${h * 0.8}" width="${w}" height="${h * 0.2}" fill="#0b0c10" opacity=".7"/>`;
  b += `<rect x="${w * 0.3}" y="${h * 0.1}" width="${w * 0.4}" height="${h * 0.52}" rx="${w * 0.02}" fill="#dfe7ee" opacity=".88"/><rect x="${w * 0.3}" y="${h * 0.1}" width="${w * 0.4}" height="${h * 0.52}" rx="${w * 0.02}" fill="none" stroke="${lg}" stroke-width="${w * 0.012}"/><path d="M${w * 0.34} ${h * 0.55}L${w * 0.5} ${h * 0.14}L${w * 0.54} ${h * 0.14}L${w * 0.38} ${h * 0.55}Z" fill="#ffffff" opacity=".35"/>`;
  b += `<rect x="${cx - w * 0.09}" y="${h * 0.5}" width="${w * 0.18}" height="${h * 0.24}" rx="${w * 0.03}" fill="#1b1d24"/><rect x="${cx - w * 0.07}" y="${h * 0.44}" width="${w * 0.14}" height="${h * 0.08}" rx="${w * 0.03}" fill="#262932"/><rect x="${cx - w * 0.15}" y="${h * 0.7}" width="${w * 0.3}" height="${h * 0.06}" rx="${w * 0.02}" fill="#1b1d24"/><rect x="${cx - w * 0.02}" y="${h * 0.76}" width="${w * 0.04}" height="${h * 0.08}" fill="#8a8f9a"/><ellipse cx="${cx}" cy="${h * 0.85}" rx="${w * 0.12}" ry="${h * 0.02}" fill="#8a8f9a"/>`;
  b += `<rect x="${w * 0.08}" y="${h * 0.2}" width="${w * 0.07}" height="${h * 0.5}" rx="${w * 0.035}" fill="#f2f2f2"/>`; for (let i = 0; i < 6; i++) b += `<path d="M${w * 0.08} ${h * (0.24 + i * 0.075)}L${w * 0.15} ${h * (0.2 + i * 0.075)}L${w * 0.15} ${h * (0.235 + i * 0.075)}L${w * 0.08} ${h * (0.275 + i * 0.075)}Z" fill="${i % 2 ? bl : lg}" opacity=".9"/>`;
  b += `<rect x="${w * 0.76}" y="${h * 0.34}" width="${w * 0.17}" height="${h * 0.012}" fill="#8a8f9a"/>`; for (let i = 0; i < 4; i++) b += `<rect x="${w * (0.775 + i * 0.038)}" y="${h * (0.26 + (i % 2) * 0.02)}" width="${w * 0.026}" height="${h * (0.08 - (i % 2) * 0.02)}" rx="3" fill="${i % 2 ? lg : "#e8e3d6"}" opacity=".9"/>`;
  return wrap(w, h, b, lin("bk", a, b2, true));
}

const HOUSE_SKY: [string, string][] = [["#9ec9e8", "#eaf4fb"], ["#f6c28b", "#fbe9d3"], ["#a9b8d6", "#e7ecf6"], ["#8fd0c0", "#e9f6f1"]];
/** A property exterior: a pitched-roof house, a modern box house or an apartment block, with a lawn and a tree. */
function property(seed: string, w: number, h: number) {
  const n = hash(seed); const [a, b2] = pick(HOUSE_SKY, n); const k = n % 3; const cx = w / 2; const gy = h * 0.72; const wall = pick(["#f2ece1", "#e8dccb", "#d9d3c8", "#efe9e1"], n, 3); const roof = pick(["#5b4636", "#3b3f4a", "#7a4a3a", "#2f3b36"], n, 5); const win = "#8fb4cc";
  let b = `<rect width="${w}" height="${h}" fill="url(#sk)"/><circle cx="${w * 0.82}" cy="${h * 0.16}" r="${h * 0.07}" fill="#fff6e0" opacity=".85"/><rect y="${gy}" width="${w}" height="${h - gy}" fill="${pick(["#8fae72", "#7d9d68", "#9bb37d"], n, 7)}"/><path d="M${cx - w * 0.06} ${h}L${cx - w * 0.02} ${gy}L${cx + w * 0.02} ${gy}L${cx + w * 0.12} ${h}Z" fill="#d6d0c4"/>`;
  if (k === 0) { b += `<rect x="${w * 0.2}" y="${h * 0.4}" width="${w * 0.6}" height="${gy - h * 0.4}" fill="${wall}"/><path d="M${w * 0.15} ${h * 0.42}L${cx} ${h * 0.2}L${w * 0.85} ${h * 0.42}Z" fill="${roof}"/>`; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (!(i === 0 && j === 1)) b += `<rect x="${w * (0.25 + j * 0.38)}" y="${h * (0.46 + i * 0.12)}" width="${w * 0.12}" height="${h * 0.08}" fill="${win}"/>`; b += `<rect x="${cx - w * 0.04}" y="${h * 0.58}" width="${w * 0.08}" height="${gy - h * 0.58}" fill="${roof}"/>`; }
  else if (k === 1) { b += `<rect x="${w * 0.14}" y="${h * 0.46}" width="${w * 0.72}" height="${gy - h * 0.46}" fill="${wall}"/><rect x="${w * 0.3}" y="${h * 0.28}" width="${w * 0.46}" height="${h * 0.18}" fill="#4a4f58"/><rect x="${w * 0.1}" y="${h * 0.44}" width="${w * 0.8}" height="${h * 0.02}" fill="${roof}"/><rect x="${w * 0.18}" y="${h * 0.52}" width="${w * 0.34}" height="${h * 0.14}" fill="${win}"/><rect x="${w * 0.34}" y="${h * 0.32}" width="${w * 0.34}" height="${h * 0.1}" fill="${win}"/><rect x="${w * 0.6}" y="${h * 0.54}" width="${w * 0.07}" height="${gy - h * 0.54}" fill="${roof}"/>`; }
  else { b += `<rect x="${w * 0.25}" y="${h * 0.12}" width="${w * 0.5}" height="${gy - h * 0.12}" fill="${wall}"/>`; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) b += `<rect x="${w * (0.29 + j * 0.15)}" y="${h * (0.16 + i * 0.1)}" width="${w * 0.09}" height="${h * 0.06}" fill="${win}"/><rect x="${w * (0.28 + j * 0.15)}" y="${h * (0.225 + i * 0.1)}" width="${w * 0.11}" height="${h * 0.008}" fill="${roof}"/>`; b += `<rect x="${cx - w * 0.07}" y="${gy - h * 0.1}" width="${w * 0.14}" height="${h * 0.1}" fill="${roof}"/>`; }
  b += `<rect x="${w * 0.88}" y="${h * 0.5}" width="${w * 0.015}" height="${gy - h * 0.5}" fill="#5b4636"/><circle cx="${w * 0.8925}" cy="${h * 0.48}" r="${w * 0.07}" fill="#4f7a4a"/><circle cx="${w * 0.2}" cy="${gy}" r="${w * 0.04}" fill="#4f7a4a"/><circle cx="${w * 0.27}" cy="${gy + 4}" r="${w * 0.035}" fill="#5f8a58"/>`;
  return wrap(w, h, b, lin("sk", a, b2, true));
}

const EVT: [string, string][] = [["#1b1320", "#3b2540"], ["#14202a", "#2d4a5c"], ["#241616", "#5a2d2d"], ["#162019", "#2f4b38"]];
/** An event set-up: warm string lights over round tables with candles and flowers, or balloons or stage beams. */
function event(seed: string, w: number, h: number) {
  const n = hash(seed); const [a, b2] = pick(EVT, n); const k = n % 3; const cx = w / 2; const fl = pick(["#f6d6d0", "#f2c14e", "#e9b8b0", "#c8d8bf"], n, 3);
  let b = `<rect width="${w}" height="${h}" fill="url(#bk)"/>`;
  if (k === 2) for (let i = 0; i < 3; i++) b += `<path d="M${w * (0.2 + i * 0.3)} 0L${w * (0.1 + i * 0.3)} ${h * 0.8}L${w * (0.3 + i * 0.3)} ${h * 0.8}Z" fill="#fff4d6" opacity=".12"/>`;
  else { b += `<path d="M0 ${h * 0.16}Q${cx} ${h * 0.34} ${w} ${h * 0.16}" fill="none" stroke="#ffffff" stroke-opacity=".25" stroke-width="2"/>`; for (let i = 0; i < 11; i++) { const t = i / 10; const x = w * t; const y = h * 0.16 + Math.sin(Math.PI * t) * h * 0.09; b += `<circle cx="${x}" cy="${y}" r="${w * 0.03}" fill="#ffe2a8" opacity=".22"/><circle cx="${x}" cy="${y}" r="${w * 0.009}" fill="#fff1cc"/>`; } }
  if (k === 1) for (let i = 0; i < 7; i++) b += `<path d="M${w * (0.12 + i * 0.12)} ${h * 0.55}Q${w * (0.12 + i * 0.12) + 6} ${h * 0.65} ${w * (0.12 + i * 0.12)} ${h * 0.75}" stroke="#ffffff" stroke-opacity=".4" fill="none"/><ellipse cx="${w * (0.12 + i * 0.12)}" cy="${h * (0.4 + (i % 3) * 0.05)}" rx="${w * 0.045}" ry="${w * 0.055}" fill="${pick(["#f6d6d0", "#f2c14e", "#9ec9e8", "#e9b8b0", "#c8d8bf"], n, i)}" opacity=".95"/>`;
  b += `<rect y="${h * 0.8}" width="${w}" height="${h * 0.2}" fill="#0b0a10" opacity=".55"/>`;
  [[0.3, 0.74], [0.7, 0.74]].forEach(([x, y]) => { b += `<ellipse cx="${w * x}" cy="${h * y}" rx="${w * 0.17}" ry="${h * 0.05}" fill="#f6f1ea"/><rect x="${w * x - w * 0.012}" y="${h * y}" width="${w * 0.024}" height="${h * 0.12}" fill="#d9d2c6"/><rect x="${w * x - w * 0.006}" y="${h * y - h * 0.09}" width="${w * 0.012}" height="${h * 0.09}" fill="#e8dcc0"/><circle cx="${w * x}" cy="${h * y - h * 0.1}" r="${w * 0.012}" fill="#ffd27a"/><circle cx="${w * x - w * 0.05}" cy="${h * y - h * 0.02}" r="${w * 0.025}" fill="${fl}"/><circle cx="${w * x + w * 0.05}" cy="${h * y - h * 0.02}" r="${w * 0.022}" fill="${fl}" opacity=".85"/>`; });
  return wrap(w, h, b, lin("bk", a, b2, true));
}

const SLATE = ["#15171c", "#1b1714", "#14191a", "#1a141c"]; const JUS = ["#c0492b", "#7a8f3a", "#e0b04a", "#5b2a3a", "#3b5a3c"];
/** A plated dish seen from above on a dark table: a sauce swoosh, a protein, a puree or a stack, and a scatter of herbs. */
function dish(seed: string, w: number, h: number) {
  const n = hash(seed); const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.42; const k = (n >>> 4) % 3; const sc = pick(JUS, n, 3), sc2 = pick(JUS, n, 6);
  let b = `<rect width="${w}" height="${h}" fill="${pick(SLATE, n)}"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="#f4f1ea"/><circle cx="${cx}" cy="${cy}" r="${R * 0.86}" fill="#ebe6da"/><circle cx="${cx}" cy="${cy}" r="${R * 0.7}" fill="#f8f5ef" stroke="#e1dccf" stroke-width="2"/>`;
  b += `<path d="M${cx - R * 0.45} ${cy + R * 0.12}Q${cx} ${cy - R * 0.5} ${cx + R * 0.5} ${cy - R * 0.05}Q${cx} ${cy + R * 0.12} ${cx - R * 0.45} ${cy + R * 0.12}Z" fill="${sc}" opacity=".85"/>`;
  if (k === 0) b += `<ellipse cx="${cx - R * 0.05}" cy="${cy + R * 0.02}" rx="${R * 0.3}" ry="${R * 0.19}" fill="#b86a3b"/><path d="M${cx - R * 0.25} ${cy - R * 0.04}L${cx + R * 0.15} ${cy + R * 0.08}M${cx - R * 0.2} ${cy + R * 0.06}L${cx + R * 0.2} ${cy + R * 0.16}" stroke="#5a2f17" stroke-width="${R * 0.02}" stroke-linecap="round" opacity=".7"/>`;
  else if (k === 1) for (let i = 0; i < 3; i++) b += `<path d="M${cx - R * 0.35 + i * R * 0.22} ${cy + R * 0.05}Q${cx - R * 0.25 + i * R * 0.22} ${cy - R * 0.32} ${cx - R * 0.05 + i * R * 0.22} ${cy + R * 0.08}Q${cx - R * 0.2 + i * R * 0.22} ${cy - R * 0.05} ${cx - R * 0.35 + i * R * 0.22} ${cy + R * 0.05}Z" fill="#e9a07a"/><circle cx="${cx + R * 0.1 + i * R * 0.05}" cy="${cy + R * 0.28}" r="${R * 0.07}" fill="${sc2}"/>`;
  else for (let i = 0; i < 3; i++) b += `<rect x="${cx - R * (0.28 - i * 0.04)}" y="${cy - R * 0.2 + i * R * 0.13}" width="${R * (0.56 - i * 0.08)}" height="${R * 0.12}" rx="${R * 0.05}" fill="${i === 1 ? sc2 : i === 0 ? "#c9a36a" : "#6a4a2c"}"/>`;
  for (let i = 0; i < 10; i++) b += `<circle cx="${cx + Math.cos(i * 2.1 + n) * R * 0.5}" cy="${cy + Math.sin(i * 2.1 + n) * R * 0.4}" r="${R * 0.025}" fill="#4f8a4a" opacity=".9"/>`;
  b += `<rect x="${w * 0.04}" y="${h * 0.2}" width="${w * 0.022}" height="${h * 0.6}" rx="${w * 0.011}" fill="#9aa0a6" opacity=".6"/><rect x="${w * 0.94}" y="${h * 0.25}" width="${w * 0.022}" height="${h * 0.5}" rx="${w * 0.011}" fill="#9aa0a6" opacity=".6"/>`;
  return wrap(w, h, b);
}

const SPA: [string, string][] = [["#dfe8dc", "#b8c9b4"], ["#efe6d8", "#d3bfa0"], ["#e4e9ec", "#b4c4cc"], ["#ece0e0", "#cfb3b0"]];
/** A wellness still life: stacked stones with a candle, rolled towels with eucalyptus, or a bowl of water with petals. */
function spa(seed: string, w: number, h: number) {
  const n = hash(seed); const [a, b2] = pick(SPA, n); const k = (n >>> 3) % 3; const cx = w / 2; const gy = h * 0.72;
  let b = `<rect width="${w}" height="${h}" fill="url(#bk)"/><rect y="${gy}" width="${w}" height="${h - gy}" fill="#000000" opacity=".08"/>`;
  if (k === 0) { [[0.2, 0.15, "#8d8a85"], [0.15, 0.12, "#a39f98"], [0.1, 0.1, "#bcb7ae"]].forEach(([rx, ry, f], i) => { b += `<ellipse cx="${cx - w * 0.12}" cy="${gy - h * (0.04 + [0, 0.11, 0.21][i])}" rx="${w * (rx as number)}" ry="${h * (ry as number) * 0.55}" fill="${f}"/>`; }); b += `<rect x="${cx + w * 0.2}" y="${gy - h * 0.14}" width="${w * 0.1}" height="${h * 0.14}" rx="${w * 0.01}" fill="#f6f1e7"/><path d="M${cx + w * 0.25} ${gy - h * 0.2}Q${cx + w * 0.22} ${gy - h * 0.16} ${cx + w * 0.25} ${gy - h * 0.145}Q${cx + w * 0.28} ${gy - h * 0.16} ${cx + w * 0.25} ${gy - h * 0.2}Z" fill="#ffc86b"/><ellipse cx="${cx + w * 0.25}" cy="${gy}" rx="${w * 0.15}" ry="${h * 0.02}" fill="none" stroke="#ffffff" stroke-opacity=".5"/>`; }
  else if (k === 1) { for (let i = 0; i < 3; i++) b += `<rect x="${w * (0.16 + i * 0.22)}" y="${gy - h * 0.16}" width="${w * 0.2}" height="${h * 0.16}" rx="${h * 0.04}" fill="#faf7f1"/><circle cx="${w * (0.16 + i * 0.22) + w * 0.02}" cy="${gy - h * 0.08}" r="${h * 0.05}" fill="#e9e3d6"/>`; b += `<path d="M${w * 0.1} ${h * 0.3}Q${cx} ${h * 0.2} ${w * 0.9} ${h * 0.36}" stroke="#5f7d63" stroke-width="3" fill="none"/>`; for (let i = 0; i < 9; i++) { const t = i / 8; b += `<ellipse cx="${w * (0.1 + 0.8 * t)}" cy="${h * (0.3 - 0.1 * Math.sin(Math.PI * t) + 0.06 * t)}" rx="${w * 0.04}" ry="${w * 0.016}" transform="rotate(${i % 2 ? -35 : 35} ${w * (0.1 + 0.8 * t)} ${h * (0.3 - 0.1 * Math.sin(Math.PI * t) + 0.06 * t)})" fill="#6f9172" opacity=".9"/>`; } }
  else { b += `<ellipse cx="${cx}" cy="${gy - h * 0.05}" rx="${w * 0.32}" ry="${h * 0.1}" fill="#f4efe6"/><ellipse cx="${cx}" cy="${gy - h * 0.07}" rx="${w * 0.28}" ry="${h * 0.075}" fill="#a9c8cf"/>`; for (let i = 0; i < 7; i++) b += `<ellipse cx="${cx + Math.cos(i * 1.9 + n) * w * 0.17}" cy="${gy - h * 0.07 + Math.sin(i * 1.9 + n) * h * 0.04}" rx="${w * 0.03}" ry="${w * 0.016}" transform="rotate(${i * 40} ${cx + Math.cos(i * 1.9 + n) * w * 0.17} ${gy - h * 0.07 + Math.sin(i * 1.9 + n) * h * 0.04})" fill="${pick(["#f2b8c0", "#f7d6dc", "#ffffff"], n, i)}"/>`; }
  return wrap(w, h, b, lin("bk", a, b2, true));
}

const FWALL: [string, string][] = [["#e9e3d8", "#cfc4b2"], ["#dfe3e0", "#b9c3bd"], ["#ece0d6", "#d1b8a5"], ["#e4e1ea", "#bdb6c9"]]; const FWOOD = ["#8a5a3b", "#5b3a29", "#b88a5a", "#3c3a36", "#6b7a63", "#c9a36a"];
/** A furniture vignette against a studio wall: an armchair, a floor lamp, a side table with a vase, or a bookshelf. */
function furniture(seed: string, w: number, h: number) {
  const n = hash(seed); const [a, b2] = pick(FWALL, n); const FV = ["chair", "lamp", "table", "shelf", "sofa"]; const tag = seed.match(/^(\w+)\|/)?.[1]; const k = tag && FV.includes(tag) ? FV.indexOf(tag) : ((n >>> 3) + (n >>> 9) + (n >>> 15)) % 5; const col = pick(FWOOD, n, 5), col2 = pick(FWOOD, n, 9); const gy = h * 0.78; const cx = w / 2;
  let b = `<rect width="${w}" height="${h}" fill="url(#bk)"/><rect y="${gy}" width="${w}" height="${h - gy}" fill="#000" opacity=".1"/><ellipse cx="${cx}" cy="${gy + (h - gy) * 0.45}" rx="${w * 0.34}" ry="${(h - gy) * 0.3}" fill="${col2}" opacity=".35"/><ellipse cx="${cx}" cy="${gy + h * 0.01}" rx="${w * 0.22}" ry="${h * 0.02}" fill="#000" opacity=".18"/>`;
  if (k === 0) b += `<rect x="${cx - w * 0.17}" y="${h * 0.4}" width="${w * 0.34}" height="${h * 0.28}" rx="${w * 0.06}" fill="${col}"/><rect x="${cx - w * 0.2}" y="${h * 0.62}" width="${w * 0.4}" height="${h * 0.12}" rx="${w * 0.03}" fill="${col}" opacity=".92"/><rect x="${cx - w * 0.24}" y="${h * 0.55}" width="${w * 0.07}" height="${h * 0.19}" rx="${w * 0.03}" fill="${col}"/><rect x="${cx + w * 0.17}" y="${h * 0.55}" width="${w * 0.07}" height="${h * 0.19}" rx="${w * 0.03}" fill="${col}"/><rect x="${cx - w * 0.17}" y="${h * 0.74}" width="${w * 0.02}" height="${h * 0.05}" fill="#2a2420"/><rect x="${cx + w * 0.15}" y="${h * 0.74}" width="${w * 0.02}" height="${h * 0.05}" fill="#2a2420"/>`;
  else if (k === 1) b += `<rect x="${cx - 3}" y="${h * 0.3}" width="6" height="${gy - h * 0.3}" fill="#2a2420"/><ellipse cx="${cx}" cy="${gy}" rx="${w * 0.07}" ry="${h * 0.012}" fill="#2a2420"/><path d="M${cx - w * 0.11} ${h * 0.3}L${cx - w * 0.06} ${h * 0.16}L${cx + w * 0.06} ${h * 0.16}L${cx + w * 0.11} ${h * 0.3}Z" fill="${col}"/><ellipse cx="${cx}" cy="${h * 0.3}" rx="${w * 0.11}" ry="${h * 0.012}" fill="#fff5d6" opacity=".7"/><circle cx="${cx}" cy="${h * 0.32}" r="${w * 0.2}" fill="#fff5d6" opacity=".12"/>`;
  else if (k === 2) b += `<rect x="${cx - w * 0.14}" y="${h * 0.58}" width="${w * 0.28}" height="${h * 0.025}" rx="${h * 0.012}" fill="${col}"/><path d="M${cx - w * 0.1} ${h * 0.605}L${cx - w * 0.13} ${gy}M${cx + w * 0.1} ${h * 0.605}L${cx + w * 0.13} ${gy}" stroke="${col}" stroke-width="${w * 0.012}" stroke-linecap="round"/><path d="M${cx - w * 0.04} ${h * 0.58}Q${cx - w * 0.07} ${h * 0.5} ${cx - w * 0.025} ${h * 0.45}L${cx + w * 0.025} ${h * 0.45}Q${cx + w * 0.07} ${h * 0.5} ${cx + w * 0.04} ${h * 0.58}Z" fill="${col2}"/><path d="M${cx} ${h * 0.45}Q${cx - w * 0.03} ${h * 0.36} ${cx - w * 0.07} ${h * 0.33}M${cx} ${h * 0.45}Q${cx + w * 0.02} ${h * 0.34} ${cx + w * 0.06} ${h * 0.3}" stroke="#5f7d63" stroke-width="3" fill="none"/>`;
  else if (k === 3) { b += `<rect x="${cx - w * 0.18}" y="${h * 0.18}" width="${w * 0.36}" height="${gy - h * 0.18}" fill="${col}"/><rect x="${cx - w * 0.16}" y="${h * 0.2}" width="${w * 0.32}" height="${gy - h * 0.22}" fill="${b2}" opacity=".7"/>`; for (let r = 0; r < 4; r++) { const y = h * (0.2 + r * 0.14); b += `<rect x="${cx - w * 0.17}" y="${y + h * 0.115}" width="${w * 0.34}" height="${h * 0.012}" fill="${col}"/>`; for (let i = 0; i < 7; i++) b += `<rect x="${cx - w * 0.15 + i * w * 0.043}" y="${y + h * (0.115 - 0.05 - ((n >>> (i + r)) % 4) * 0.012)}" width="${w * 0.032}" height="${h * (0.05 + ((n >>> (i + r)) % 4) * 0.012)}" fill="${pick(["#c0492b", "#2f6b55", "#d9a441", "#3a4a8f", "#e9e2d0"], n, i + r)}"/>`; } }
  else b += `<rect x="${cx - w * 0.26}" y="${h * 0.46}" width="${w * 0.52}" height="${h * 0.16}" rx="${w * 0.05}" fill="${col}"/><rect x="${cx - w * 0.29}" y="${h * 0.58}" width="${w * 0.58}" height="${h * 0.13}" rx="${w * 0.03}" fill="${col}" opacity=".94"/><rect x="${cx - w * 0.31}" y="${h * 0.52}" width="${w * 0.08}" height="${h * 0.2}" rx="${w * 0.035}" fill="${col}"/><rect x="${cx + w * 0.23}" y="${h * 0.52}" width="${w * 0.08}" height="${h * 0.2}" rx="${w * 0.035}" fill="${col}"/><rect x="${cx - w * 0.2}" y="${h * 0.5}" width="${w * 0.18}" height="${h * 0.1}" rx="${w * 0.03}" fill="#fff" opacity=".35"/><rect x="${cx + w * 0.02}" y="${h * 0.5}" width="${w * 0.18}" height="${h * 0.1}" rx="${w * 0.03}" fill="#fff" opacity=".35"/><rect x="${cx - w * 0.25}" y="${h * 0.71}" width="${w * 0.02}" height="${h * 0.06}" fill="#2a2420"/><rect x="${cx + w * 0.23}" y="${h * 0.71}" width="${w * 0.02}" height="${h * 0.06}" fill="#2a2420"/>`;
  return wrap(w, h, b, lin("bk", a, b2, true));
}

const GPASTEL = ["#f6e3d8", "#e1ebe4", "#e8e4f3", "#f3eacb", "#dde8f0", "#f2dcdc"];
/** A lifestyle product on a pastel backdrop: a vase, a candle jar, a mug, a tote or a bottle. */
function goods(seed: string, w: number, h: number) {
  const n = hash(seed); const bg = pick(GPASTEL, n); const GV = ["vase", "candle", "mug", "tote", "bottle", "board", "stack"]; const tag = seed.match(/^(\w+)\|/)?.[1]; const k = tag && GV.includes(tag) ? GV.indexOf(tag) : ((n >>> 4) + (n >>> 10) + (n >>> 16)) % 7; const col = pick(["#c0492b", "#2f6b55", "#3a4a8f", "#d9a441", "#2b2b2b", "#a85a7a"], n, 7); const cx = w / 2, cy = h * 0.58;
  let b = `<rect width="${w}" height="${h}" fill="${bg}"/><ellipse cx="${cx}" cy="${h * 0.84}" rx="${w * 0.24}" ry="${h * 0.025}" fill="#000" opacity=".12"/>`;
  if (k === 0) b += `<path d="M${cx - w * 0.1} ${cy + h * 0.26}Q${cx - w * 0.2} ${cy} ${cx - w * 0.05} ${cy - h * 0.12}L${cx - w * 0.04} ${cy - h * 0.22}L${cx + w * 0.04} ${cy - h * 0.22}L${cx + w * 0.05} ${cy - h * 0.12}Q${cx + w * 0.2} ${cy} ${cx + w * 0.1} ${cy + h * 0.26}Z" fill="${col}"/><path d="M${cx} ${cy - h * 0.22}Q${cx - w * 0.06} ${cy - h * 0.34} ${cx - w * 0.1} ${cy - h * 0.38}M${cx} ${cy - h * 0.22}Q${cx + w * 0.05} ${cy - h * 0.36} ${cx + w * 0.09} ${cy - h * 0.4}" stroke="#5f7d63" stroke-width="3" fill="none"/><ellipse cx="${cx - w * 0.1}" cy="${cy - h * 0.38}" rx="${w * 0.03}" ry="${w * 0.014}" fill="#6f9172"/><ellipse cx="${cx + w * 0.09}" cy="${cy - h * 0.4}" rx="${w * 0.03}" ry="${w * 0.014}" fill="#6f9172"/>`;
  else if (k === 1) b += `<rect x="${cx - w * 0.15}" y="${cy - h * 0.1}" width="${w * 0.3}" height="${h * 0.32}" rx="${w * 0.02}" fill="${col}"/><rect x="${cx - w * 0.15}" y="${cy - h * 0.14}" width="${w * 0.3}" height="${h * 0.045}" rx="${w * 0.01}" fill="#e8dcc0"/><rect x="${cx - w * 0.09}" y="${cy - h * 0.02}" width="${w * 0.18}" height="${h * 0.13}" fill="#ffffff" opacity=".85"/><path d="M${cx} ${cy - h * 0.25}Q${cx - w * 0.02} ${cy - h * 0.2} ${cx} ${cy - h * 0.17}Q${cx + w * 0.02} ${cy - h * 0.2} ${cx} ${cy - h * 0.25}Z" fill="#ffc86b"/>`;
  else if (k === 2) b += `<rect x="${cx - w * 0.14}" y="${cy - h * 0.08}" width="${w * 0.26}" height="${h * 0.26}" rx="${w * 0.03}" fill="${col}"/><path d="M${cx + w * 0.12} ${cy - h * 0.02}Q${cx + w * 0.26} ${cy - h * 0.02} ${cx + w * 0.22} ${cy + h * 0.08}Q${cx + w * 0.2} ${cy + h * 0.14} ${cx + w * 0.12} ${cy + h * 0.12}" stroke="${col}" stroke-width="${w * 0.03}" fill="none"/><path d="M${cx - w * 0.06} ${cy - h * 0.12}Q${cx - w * 0.09} ${cy - h * 0.17} ${cx - w * 0.06} ${cy - h * 0.22}M${cx + w * 0.02} ${cy - h * 0.12}Q${cx - w * 0.01} ${cy - h * 0.17} ${cx + w * 0.02} ${cy - h * 0.22}" stroke="#ffffff" stroke-opacity=".7" stroke-width="3" fill="none"/>`;
  else if (k === 3) b += `<path d="M${cx - w * 0.17} ${cy - h * 0.06}L${cx + w * 0.17} ${cy - h * 0.06}L${cx + w * 0.2} ${cy + h * 0.24}L${cx - w * 0.2} ${cy + h * 0.24}Z" fill="${col}"/><path d="M${cx - w * 0.08} ${cy - h * 0.06}Q${cx - w * 0.08} ${cy - h * 0.26} ${cx} ${cy - h * 0.26}Q${cx + w * 0.08} ${cy - h * 0.26} ${cx + w * 0.08} ${cy - h * 0.06}" stroke="${col}" stroke-width="${w * 0.025}" fill="none"/><rect x="${cx - w * 0.17}" y="${cy + h * 0.02}" width="${w * 0.34}" height="${h * 0.012}" fill="#ffffff" opacity=".5"/>`;
  else if (k === 4) b += `<rect x="${cx - w * 0.1}" y="${cy - h * 0.06}" width="${w * 0.2}" height="${h * 0.28}" rx="${w * 0.03}" fill="${col}"/><rect x="${cx - w * 0.04}" y="${cy - h * 0.16}" width="${w * 0.08}" height="${h * 0.1}" fill="${col}"/><rect x="${cx - w * 0.05}" y="${cy - h * 0.2}" width="${w * 0.1}" height="${h * 0.045}" rx="${w * 0.01}" fill="#e8dcc0"/><rect x="${cx - w * 0.07}" y="${cy + h * 0.02}" width="${w * 0.14}" height="${h * 0.1}" fill="#ffffff" opacity=".85"/>`;
  else if (k === 5) b += `<rect x="${cx - w * 0.1}" y="${cy - h * 0.22}" width="${w * 0.2}" height="${h * 0.44}" rx="${w * 0.08}" fill="#b88a5a"/><circle cx="${cx}" cy="${cy - h * 0.15}" r="${w * 0.018}" fill="${bg}"/><path d="M${cx - w * 0.06} ${cy - h * 0.04}Q${cx} ${cy} ${cx + w * 0.06} ${cy - h * 0.06}M${cx - w * 0.06} ${cy + h * 0.06}Q${cx} ${cy + h * 0.1} ${cx + w * 0.06} ${cy + h * 0.04}" stroke="#8a6238" stroke-width="2" fill="none" opacity=".6"/>`;
  else for (let i = 0; i < 4; i++) b += `<rect x="${cx - w * 0.16 + i * w * 0.012}" y="${cy + h * 0.14 - i * h * 0.062}" width="${w * 0.32}" height="${h * 0.058}" rx="${w * 0.012}" fill="${i % 2 ? col : "#f6efe4"}"/>`;
  return wrap(w, h, b);
}

/** A hotel bedroom: a made bed with pillows, bedside lamps, a window and a rug. */
function bedroom(seed: string, w: number, h: number) {
  const n = hash(seed); const [a, b2] = pick(FWALL, n); const linen = pick(["#f7f3ec", "#e9eef2", "#efe6e6"], n, 3); const acc = pick(FWOOD, n, 5); const cx = w / 2; const fy = h * 0.8;
  let b = `<rect width="${w}" height="${h}" fill="url(#bk)"/><rect y="${fy}" width="${w}" height="${h - fy}" fill="#000" opacity=".1"/><rect x="${w * 0.64}" y="${h * 0.12}" width="${w * 0.22}" height="${h * 0.3}" fill="#bcd7ea"/><path d="M${w * 0.75} ${h * 0.12}V${h * 0.42}M${w * 0.64} ${h * 0.27}H${w * 0.86}" stroke="#f4f1ea" stroke-width="${w * 0.008}"/><rect x="${w * 0.64}" y="${h * 0.12}" width="${w * 0.22}" height="${h * 0.3}" fill="none" stroke="#f4f1ea" stroke-width="${w * 0.012}"/>`;
  b += `<ellipse cx="${cx}" cy="${fy + (h - fy) * 0.5}" rx="${w * 0.36}" ry="${(h - fy) * 0.3}" fill="${acc}" opacity=".3"/><rect x="${cx - w * 0.3}" y="${h * 0.3}" width="${w * 0.6}" height="${h * 0.3}" rx="${w * 0.02}" fill="${acc}"/><rect x="${cx - w * 0.3}" y="${h * 0.56}" width="${w * 0.6}" height="${h * 0.22}" rx="${w * 0.015}" fill="${linen}"/><rect x="${cx - w * 0.3}" y="${h * 0.66}" width="${w * 0.6}" height="${h * 0.11}" fill="#000" opacity=".06"/><rect x="${cx - w * 0.28}" y="${h * 0.73}" width="${w * 0.56}" height="${h * 0.07}" rx="${w * 0.01}" fill="${acc}" opacity=".9"/>`;
  for (let i = 0; i < 3; i++) b += `<rect x="${cx - w * 0.25 + i * w * 0.17}" y="${h * 0.5}" width="${w * 0.15}" height="${h * 0.09}" rx="${w * 0.025}" fill="${i === 1 ? "#e6dfd2" : "#ffffff"}"/>`;
  [[0.14, -1], [0.86, 1]].forEach(([x]) => { b += `<rect x="${w * x - w * 0.05}" y="${h * 0.62}" width="${w * 0.1}" height="${fy - h * 0.62}" fill="${acc}"/><rect x="${w * x - 2}" y="${h * 0.5}" width="4" height="${h * 0.12}" fill="#2a2420"/><path d="M${w * x - w * 0.04} ${h * 0.5}L${w * x - w * 0.025} ${h * 0.4}L${w * x + w * 0.025} ${h * 0.4}L${w * x + w * 0.04} ${h * 0.5}Z" fill="#f6e4b8"/>`; });
  return wrap(w, h, b, lin("bk", a, b2, true));
}

export type SceneKind = "arch" | "interior" | "cover" | "stage" | "portrait" | "editorial" | "garment" | "beauty" | "film" | "wedding" | "gouache" | "social" | "book" | "campaign" | "ui" | "wire" | "salon" | "property" | "event" | "dish" | "spa" | "furniture" | "goods" | "bedroom";
export function scene(kind: SceneKind, seed: string, w: number, h: number): string {
  switch (kind) {
    case "arch": return arch(seed, w, h);
    case "interior": return interior(seed, w, h);
    case "cover": return cover(seed, w, h);
    case "stage": return stage(seed, w, h);
    case "portrait": return portrait(seed, w, h, 0);
    case "editorial": return portrait(seed, w, h, 1);
    case "garment": return garment(seed, w, h);
    case "film": return film(seed, w, h);
    case "wedding": return wedding(seed, w, h);
    case "gouache": return gouache(seed, w, h);
    case "social": return social(seed, w, h);
    case "book": return book(seed, w, h);
    case "campaign": return campaign(seed, w, h);
    case "ui": return ui(seed, w, h, false);
    case "wire": return ui(seed, w, h, true);
    case "salon": return salon(seed, w, h);
    case "property": return property(seed, w, h);
    case "event": return event(seed, w, h);
    case "dish": return dish(seed, w, h);
    case "spa": return spa(seed, w, h);
    case "furniture": return furniture(seed, w, h);
    case "goods": return goods(seed, w, h);
    case "bedroom": return bedroom(seed, w, h);
    default: return beauty(seed, w, h);
  }
}
