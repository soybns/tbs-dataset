let DATA = null;

function escapeHtml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function messageNumberFromLink(link) {
  const parts = link.split("/");
  return parts[parts.length - 1] || "link";
}

// ---------- Navigation ----------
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

// ---------- Tabs ----------
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`panel-${btn.dataset.tab}`).classList.add("active");
  });
});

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
    { label: "Total suggestions", value: total, cls: "" },
    { label: "Accepted", value: acceptedN, cls: "accept" },
    { label: "Rejected", value: rejectedN, cls: "reject" },
    { label: "Acceptance rate", value: `${rate}%`, cls: "" },
    { label: "Contributors", value: contributors, cls: "" },
  ];

  document.getElementById("statRow").innerHTML = stats.map((s) => `
    <div class="stat-card ${s.cls}">
      <div class="num">${s.value}</div>
      <div class="label">${s.label}</div>
    </div>
  `).join("");
}

function renderBoard(elId, list, keyLabel) {
  const el = document.getElementById(elId);
  el.innerHTML = list.slice(0, 10).map((item) => `
    <li><span class="name">${escapeHtml(item.name)}</span><span class="count">${item[keyLabel]}</span></li>
  `).join("") || `<li>No data yet</li>`;
}

function renderAcceptedTable(rows) {
  const tbody = document.querySelector("#table-accepted tbody");
  if (!rows.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="3">No matching suggestions</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map((r) => `
    <tr>
      <td class="name-tag">${escapeHtml(r.name)}</td>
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
      <td class="name-tag">${escapeHtml(r.name)}</td>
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

async function init() {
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
