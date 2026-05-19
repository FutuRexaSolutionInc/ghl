async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data.message) message = data.message;
    } catch (_) {}
    throw new Error(message);
  }
  return res.json();
}

// Voice / Avatar dropdowns disabled for now — see index.html comments
/*
const DEFAULT_VOICES = [
  { id: "voice_test_001", label: "Test Voice 1" },
  { id: "voice_test_002", label: "Test Voice 2" }
];

const DEFAULT_AVATARS = [
  { id: "avatar_test_001", label: "Test Avatar 1" },
  { id: "avatar_test_002", label: "Test Avatar 2" }
];

function mapOptionsFromHeygen(payload) {
  const list =
    payload?.data?.voices ||
    payload?.data?.avatars ||
    payload?.voices ||
    payload?.avatars ||
    payload?.data ||
    [];

  if (!Array.isArray(list)) return [];
  return list
    .map((item) => {
      const id = item.voice_id || item.avatar_id || item.id || item.voiceId || item.avatarId;
      const label = item.name || item.display_name || id;
      if (!id) return null;
      return { id, label };
    })
    .filter(Boolean);
}

function fillSelect(selectEl, options) {
  selectEl.innerHTML = "";
  options.forEach((opt) => {
    const el = document.createElement("option");
    el.value = opt.id;
    el.textContent = `${opt.label} (${opt.id})`;
    selectEl.appendChild(el);
  });
}

function applyDefaultMetaOptions() {
  fillSelect(document.getElementById("voiceId"), DEFAULT_VOICES);
  fillSelect(document.getElementById("avatarId"), DEFAULT_AVATARS);
}

async function loadMeta() {
  const [voicePayload, avatarPayload] = await Promise.all([
    api("/api/meta/voices"),
    api("/api/meta/avatars")
  ]);

  const voices = mapOptionsFromHeygen(voicePayload);
  const avatars = mapOptionsFromHeygen(avatarPayload);

  fillSelect(document.getElementById("voiceId"), voices.length ? voices : DEFAULT_VOICES);
  fillSelect(document.getElementById("avatarId"), avatars.length ? avatars : DEFAULT_AVATARS);
}
*/

async function createRequest() {
  const topic = document.getElementById("topic").value.trim();
  const language = document.getElementById("language").value;
  const msg = document.getElementById("createMsg");
  msg.textContent = "";

  if (!topic) {
    msg.textContent = "Topic is required";
    return;
  }

  try {
    await api("/api/requests", {
      method: "POST",
      body: JSON.stringify({ topic, language, source: "ui" })
    });
    msg.textContent = "Request submitted and n8n triggered.";
    document.getElementById("topic").value = "";
    await loadRequests();
  } catch (error) {
    msg.textContent = error.message;
  }
}

async function sendDecision(id, decision) {
  const notes = prompt("Optional notes for reviewer:", "") || "";
  await api(`/api/reviews/${id}`, {
    method: "POST",
    body: JSON.stringify({ decision, notes })
  });
  await loadRequests();
}

function renderRequest(req) {
  const wrapper = document.createElement("div");
  wrapper.className = "request";
  wrapper.innerHTML = `
    <div><strong>Topic:</strong> ${req.topic}</div>
    <div><strong>Language:</strong> ${req.language}</div>
    ${req.voiceId ? `<div><strong>Voice:</strong> ${req.voiceId}</div>` : ""}
    ${req.avatarId ? `<div><strong>Avatar:</strong> ${req.avatarId}</div>` : ""}
    <div><strong>Status:</strong> <span class="status">${req.status}</span></div>
    ${
      req.previewUrl
        ? `<video controls src="${req.previewUrl}"${req.thumbnailUrl ? ` poster="${req.thumbnailUrl}"` : ""}></video>`
        : req.thumbnailUrl
          ? `<div class="thumb-only"><img src="${req.thumbnailUrl}" alt="Thumbnail" /></div>`
          : "<div>No preview yet</div>"
    }
  `;

  if (req.status === "pending_review") {
    const btnRow = document.createElement("div");
    btnRow.className = "row";

    const approveBtn = document.createElement("button");
    approveBtn.textContent = "Approve";
    approveBtn.onclick = () => sendDecision(req._id, "approved");

    const rejectBtn = document.createElement("button");
    rejectBtn.className = "danger";
    rejectBtn.textContent = "Reject";
    rejectBtn.onclick = () => sendDecision(req._id, "rejected");

    btnRow.appendChild(approveBtn);
    btnRow.appendChild(rejectBtn);
    wrapper.appendChild(btnRow);
  }

  return wrapper;
}

async function loadRequests() {
  const list = document.getElementById("list");
  list.innerHTML = "Loading...";
  try {
    const items = await api("/api/requests");
    list.innerHTML = "";
    if (!items.length) {
      list.textContent = "No requests yet.";
      return;
    }
    items.forEach((item) => list.appendChild(renderRequest(item)));
  } catch (error) {
    list.textContent = error.message;
  }
}

document.getElementById("submitBtn").addEventListener("click", createRequest);
document.getElementById("refreshBtn").addEventListener("click", loadRequests);

loadRequests();
