let DATA = null;

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

// ---------- Special name tags ----------
const SPECIAL_TAGS = {
  mars: { text: "OP", cls: "tag-green" },
  crow: { text: "STAFF", cls: "tag-yellow" },
  cinsaut: { text: "Mod", cls: "tag-yellow" },
  chester: { text: "Mod", cls: "tag-yellow" },
  soybn: { text: "Website", cls: "tag-blue" },
};

function nameWithTag(name) {
  const key = String(name ?? "").trim().toLowerCase();
  const tag = SPECIAL_TAGS[key];
  const safeName = escapeHtml(name);
  if (!tag) return safeName;
  return `${safeName}<span class="tag ${tag.cls}">${tag.text}</span>`;
}

// ---------- Navigation (Home / Data / Credits) ----------
function setView(view) {
  document.querySelectorAll(".view").forEach((el) => el.classList.remove("active"));
  document.getElementById(`view-${view}`).classList.add("active");
  document.querySelectorAll(".nav-link").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === view);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-link").forEach((btn) => {
  btn.addEventListener("click", () => setView(btn.dataset.view));
});

document.getElementById("goToData").addEventListener("click", () => setView("data"));

// ---------- Data sub-nav: scroll-spy within the single Data page ----------
function wireScrollSpy() {
  const buttons = [...document.querySelectorAll("#dataSubNav .tab-btn")];
  const sections = buttons
    .map((b) => document.getElementById(b.dataset.scroll))
    .filter(Boolean);

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.scroll);
      if (!target) return;
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const match = buttons.find((b) => b.dataset.scroll === entry.target.id);
        if (!match) return;
        buttons.forEach((b) => b.classList.remove("active"));
        match.classList.add("active");
      });
    },
    { rootMargin: "-160px 0px -60% 0px", threshold: 0 }
  );

  sections.forEach((s) => observer.observe(s));
}

// ---------- Count-up numbers ----------
function animateCount(el, target, suffix = "") {
  const duration = 900;
  const start = performance.now();
  function step(now) {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(eased * target) + suffix;
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ---------- Rendering ----------
function renderStats(data) {
  const acceptedN = data.accepted.length;
  const rejectedN = data.rejected.length;
  const total = acceptedN + rejectedN;
  const rate = total ? Math.round((acceptedN / total) * 100) : 0;
  const contributors = new Set([
    ...data.accepted.map((d) => d.name),
    ...data.rejected.map((d) => d.name),
  ]).size;

  const stats = [
    { label: "Total suggestions", value: total, cls: "", suffix: "" },
    { label: "Accepted", value: acceptedN, cls: "accept", suffix: "" },
    { label: "Rejected", value: rejectedN, cls: "reject", suffix: "" },
    { label: "Acceptance rate", value: rate, cls: "", suffix: "%" },
    { label: "Contributors", value: contributors, cls: "", suffix: "" },
  ];

  document.getElementById("statRow").innerHTML = stats.map((s, i) => `
    <div class="stat-card ${s.cls}">
      <div class="num" id="stat-${i}">0${s.suffix}</div>
      <div class="label">${s.label}</div>
    </div>
  `).join("");

  stats.forEach((s, i) => animateCount(document.getElementById(`stat-${i}`), s.value, s.suffix));
}

function renderBoard(elId, list, keyLabel) {
  const el = document.getElementById(elId);
  const top = list.length ? list[0][keyLabel] : 1;
  el.innerHTML = list.slice(0, 10).map((item, i) => `
    <li class="lb-row rank-${i + 1}">
      <span class="lb-rank">${i + 1}</span>
      <div class="lb-main">
        <div class="lb-name">${nameWithTag(item.name)}</div>
        <div class="lb-bar-track"><div class="lb-bar-fill" data-pct="${Math.round((item[keyLabel] / top) * 100)}"></div></div>
      </div>
      <span class="lb-count">${item[keyLabel]}</span>
    </li>
  `).join("") || `<li class="lb-row">No data yet</li>`;

  requestAnimationFrame(() => {
    el.querySelectorAll(".lb-bar-fill").forEach((bar) => {
      const pct = bar.dataset.pct;
      requestAnimationFrame(() => { bar.style.width = `${pct}%`; });
    });
  });
}

function renderAcceptedTable(rows) {
  const tbody = document.querySelector("#table-accepted tbody");
  if (!rows.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="3">No matching suggestions</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map((r) => `
    <tr>
      <td class="name-tag">${nameWithTag(r.name)}</td>
      <td>${escapeHtml(r.topic)}</td>
      <td><a href="${escapeHtml(r.link)}" target="_blank" rel="noopener">View message ↗</a></td>
    </tr>
  `).join("");
}

function renderRejectedTable(rows) {
  const tbody = document.querySelector("#table-rejected tbody");
  if (!rows.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="4">No matching suggestions</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map((r) => `
    <tr>
      <td class="name-tag">${nameWithTag(r.name)}</td>
      <td>${escapeHtml(r.topic)}</td>
      <td>${r.evaluation ? `<span class="eval-tag">${escapeHtml(r.evaluation)}</span>` : ""}</td>
      <td><a href="${escapeHtml(r.link)}" target="_blank" rel="noopener">View message ↗</a></td>
    </tr>
  `).join("");
}

function wireAcceptedSearch(data) {
  const input = document.getElementById("searchAccepted");
  input.addEventListener("input", () => {
    const q = input.value.toLowerCase();
    const filtered = data.accepted.filter((r) =>
      r.name.toLowerCase().includes(q) || r.topic.toLowerCase().includes(q)
    );
    renderAcceptedTable(filtered);
  });
}

function wireRejectedSearch(data) {
  const input = document.getElementById("searchRejected");
  const select = document.getElementById("filterReason");

  const reasons = [...new Set(data.rejected.map((r) => r.evaluation).filter(Boolean))].sort();
  select.innerHTML += reasons.map((r) => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join("");

  function apply() {
    const q = input.value.toLowerCase();
    const reason = select.value;
    const filtered = data.rejected.filter((r) => {
      const matchesText = r.name.toLowerCase().includes(q) || r.topic.toLowerCase().includes(q);
      const matchesReason = !reason || r.evaluation === reason;
      return matchesText && matchesReason;
    });
    renderRejectedTable(filtered);
  }

  input.addEventListener("input", apply);
  select.addEventListener("change", apply);
}

// ---------- Minimal ember particle background ----------
function startEmbers() {
  const canvas = document.getElementById("embers");
  const ctx = canvas.getContext("2d");
  let w, h;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  const COUNT = 16; // kept low on purpose to avoid lag

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  const embers = Array.from({ length: COUNT }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 1 + Math.random() * 1.8,
    speed: 0.15 + Math.random() * 0.35,
    drift: (Math.random() - 0.5) * 0.3,
    alpha: 0.15 + Math.random() * 0.35,
  }));

  function tick() {
    ctx.clearRect(0, 0, w, h);
    embers.forEach((e) => {
      e.y -= e.speed;
      e.x += e.drift;
      if (e.y < -10) { e.y = h + 10; e.x = Math.random() * w; }
      if (e.x < -10) e.x = w + 10;
      if (e.x > w + 10) e.x = -10;

      const grad = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 4);
      grad.addColorStop(0, `rgba(255, 90, 80, ${e.alpha})`);
      grad.addColorStop(1, "rgba(255, 46, 58, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r * 4, 0, Math.PI * 2);
      ctx.fill();
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

async function init() {
  startEmbers();
  wireScrollSpy();

  const res = await fetch("data.json", { cache: "no-store" });
  const data = await res.json();
  DATA = data;

  document.getElementById("updatedTag").textContent = `Updated ${data.updated}`;

  renderStats(data);
  renderBoard("board-accepted", data.accepted_counts, "count");
  renderBoard("board-rejected", data.rejected_counts, "count");
  renderBoard("board-total", data.total_counts, "total_submitted");
  renderAcceptedTable(data.accepted);
  renderRejectedTable(data.rejected);
  wireAcceptedSearch(data);
  wireRejectedSearch(data);
}

init();
