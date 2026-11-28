const USERS_KEY = "xkiteUsers";
const SESSION_KEY = "xkiteCurrentUser";
let activeUser = null;
let currentVerifyId = null;
let documents = [];

const daysFromToday = (offset) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
};

const sampleDocuments = [
  { id: "demo-1", name: "TN Trade License", category: "TN", number: "DEMO-TN-TL-0148", issueDate: "2025-05-10", expiryDate: daysFromToday(18), fileName: "trade-license.pdf", verification: "Verified" },
  { id: "demo-2", name: "TN Fire NOC", category: "TN", number: "DEMO-FIRE-NOC-2481", issueDate: "2025-02-01", expiryDate: daysFromToday(125), fileName: "fire-noc.pdf", verification: "Pending" },
  { id: "demo-3", name: "FSSAI License", category: "Central", number: "DEMO-FSSAI-928374", issueDate: "2024-08-15", expiryDate: daysFromToday(6), fileName: "fssai-license.pdf", verification: "Verified" },
  { id: "demo-4", name: "GST Registration", category: "Central", number: "DEMO-GST-1234", issueDate: "2022-04-01", expiryDate: daysFromToday(-12), fileName: "gst-certificate.pdf", verification: "Pending" },
  { id: "demo-5", name: "TN Shop & Establishment Certificate", category: "TN", number: "DEMO-TN-SE-0892", issueDate: "2025-01-20", expiryDate: daysFromToday(240), fileName: "", verification: "Verified" }
];

const getUsers = () => {
  return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
};

const getDocumentsKey = () => {
  return "xkiteDocuments_" + (activeUser ? activeUser.email : "demo");
};

const saveDocuments = () => {
  localStorage.setItem(getDocumentsKey(), JSON.stringify(documents));
};

const showDashboard = (user, useDemoDocuments) => {
  activeUser = user;
  document.getElementById("welcomeName").textContent = "Hi, " + user.name;
  document.getElementById("authScreen").classList.add("hidden");
  document.getElementById("appScreen").classList.remove("hidden");
  if (useDemoDocuments) {
    documents = JSON.parse(JSON.stringify(sampleDocuments));
    saveDocuments();
  } else {
    documents = JSON.parse(localStorage.getItem(getDocumentsKey()) || "[]");
  }
  renderDocuments();
};

const showAuth = () => {
  activeUser = null;
  document.getElementById("appScreen").classList.add("hidden");
  document.getElementById("authScreen").classList.remove("hidden");
  document.getElementById("authMessage").textContent = "";
};

const getDaysLeft = (dateText) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(dateText + "T00:00:00");
  return Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
};

const formatDate = (dateText) => {
  if (!dateText) return "—";
  return new Date(dateText + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const escapeHTML = (value) => {
  return String(value).replace(/[&<>"']/g, (character) => {
    const replacements = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return replacements[character];
  });
};

const renderDocuments = () => {
  const tableBody = document.getElementById("documentTableBody");
  const filter = document.getElementById("categoryFilter").value;
  const query = document.getElementById("searchInput").value.trim().toLowerCase();
  const visibleDocuments = documents.filter((item) => {
    const matchesCategory = filter === "All" || item.category === filter;
    const matchesSearch = (item.name + " " + item.number).toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  tableBody.innerHTML = "";
  visibleDocuments.forEach((item) => {
    const daysLeft = getDaysLeft(item.expiryDate);
    const daysLabel = daysLeft < 0 ? Math.abs(daysLeft) + " days ago" : daysLeft === 0 ? "Today" : daysLeft + " days";
    const daysClass = daysLeft < 0 ? "days-expired" : daysLeft < 30 ? "days-soon" : "days-normal";
    const statusClass = item.verification === "Verified" ? "status-verified" : "status-pending";
    const categoryName = item.category === "TN" ? "Tamil Nadu" : "Central Govt";
    const row = document.createElement("tr");
    row.innerHTML = "<td>" + escapeHTML(item.name) + "</td>" +
      "<td><span class=\"category-tag\">" + categoryName + "</span></td>" +
      "<td>" + escapeHTML(item.number) + "</td>" +
      "<td>" + formatDate(item.expiryDate) + "</td>" +
      "<td class=\"" + daysClass + "\">" + daysLabel + "</td>" +
      "<td><span class=\"status-tag " + statusClass + "\">" + escapeHTML(item.verification) + "</span></td>" +
      "<td><div class=\"action-buttons\"><button class=\"small-button verify\" data-action=\"verify\" data-id=\"" + escapeHTML(item.id) + "\" type=\"button\">" + (item.verification === "Verified" ? "Review" : "Verify") + "</button><button class=\"small-button delete\" data-action=\"delete\" data-id=\"" + escapeHTML(item.id) + "\" type=\"button\">Delete</button></div></td>";
    tableBody.appendChild(row);
  });

  document.getElementById("emptyState").classList.toggle("hidden", visibleDocuments.length !== 0);
  document.getElementById("totalCount").textContent = documents.length;
  document.getElementById("soonCount").textContent = documents.filter((item) => { const days = getDaysLeft(item.expiryDate); return days >= 0 && days < 30; }).length;
  document.getElementById("expiredCount").textContent = documents.filter((item) => { return getDaysLeft(item.expiryDate) < 0; }).length;
  renderReminder();
};

const renderReminder = () => {
  const box = document.getElementById("reminderBox");
  const expired = documents.filter((item) => { return getDaysLeft(item.expiryDate) < 0; });
  const soon = documents.filter((item) => { const days = getDaysLeft(item.expiryDate); return days >= 0 && days < 30; });
  if (!expired.length && !soon.length) {
    box.classList.add("hidden");
    return;
  }
  const parts = [];
  if (expired.length) parts.push("<strong>" + expired.length + " expired document" + (expired.length === 1 ? "" : "s") + ":</strong> " + expired.map((item) => { return escapeHTML(item.name); }).join(", "));
  if (soon.length) parts.push("<strong>Expiring within 30 days:</strong> " + soon.map((item) => { return escapeHTML(item.name) + " (" + getDaysLeft(item.expiryDate) + " days)"; }).join(", "));
  box.innerHTML = "⚠ " + parts.join(" &nbsp;|&nbsp; ");
  box.classList.toggle("expired-reminder", expired.length > 0);
  box.classList.remove("hidden");
};

const openVerify = (id) => {
  const item = documents.find((documentItem) => { return documentItem.id === id; });
  if (!item) return;
  currentVerifyId = id;
  document.getElementById("verifyTitle").textContent = item.verification === "Verified" ? "Review document" : "Verify document";
  document.getElementById("verifyDetails").innerHTML =
    "<div class=\"detail-item\"><span>Document</span><strong>" + escapeHTML(item.name) + "</strong></div>" +
    "<div class=\"detail-item\"><span>Category</span><strong>" + (item.category === "TN" ? "Tamil Nadu State" : "Central Government") + "</strong></div>" +
    "<div class=\"detail-item\"><span>Document number</span><strong>" + escapeHTML(item.number) + "</strong></div>" +
    "<div class=\"detail-item\"><span>Issue / expiry date</span><strong>" + formatDate(item.issueDate) + " / " + formatDate(item.expiryDate) + "</strong></div>" +
    "<div class=\"detail-item\"><span>Uploaded file</span><strong>" + escapeHTML(item.fileName || "No file uploaded") + "</strong></div>";
  document.getElementById("checkNumber").checked = false;
  document.getElementById("checkName").checked = false;
  document.getElementById("checkDate").checked = false;
  document.getElementById("verifyMessage").textContent = "";
  document.getElementById("verifyModal").classList.remove("hidden");
};

const closeVerify = () => {
  document.getElementById("verifyModal").classList.add("hidden");
  currentVerifyId = null;
};

const setAuthMode = (mode) => {
  const isLogin = mode === "login";
  document.getElementById("loginForm").classList.toggle("hidden", !isLogin);
  document.getElementById("registerForm").classList.toggle("hidden", isLogin);
  document.getElementById("loginTab").classList.toggle("active", isLogin);
  document.getElementById("registerTab").classList.toggle("active", !isLogin);
  document.getElementById("authMessage").textContent = "";
};

document.getElementById("loginTab").addEventListener("click", () => { setAuthMode("login"); });
document.getElementById("registerTab").addEventListener("click", () => { setAuthMode("register"); });

document.getElementById("registerForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const user = {
    name: document.getElementById("registerName").value.trim(),
    email: document.getElementById("registerEmail").value.trim().toLowerCase(),
    accountType: document.getElementById("accountType").value,
    password: document.getElementById("registerPassword").value
  };
  const users = getUsers();
  const alreadyExists = users.some((savedUser) => { return savedUser.email === user.email; });
  if (alreadyExists) {
    document.getElementById("authMessage").textContent = "An account with this email already exists. Please log in.";
    return;
  }
  users.push(user);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  showDashboard(user, false);
});

document.getElementById("loginForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;
  const user = getUsers().find((savedUser) => { return savedUser.email === email && savedUser.password === password; });
  if (!user) {
    document.getElementById("authMessage").textContent = "Email or password is incorrect. You can also use Demo Login.";
    return;
  }
  showDashboard(user, false);
});

document.getElementById("demoLogin").addEventListener("click", () => {
  showDashboard({ name: "Demo User", email: "demo@xkite.local", accountType: "Individual" }, true);
});

document.getElementById("logoutButton").addEventListener("click", showAuth);
document.getElementById("categoryFilter").addEventListener("change", renderDocuments);
document.getElementById("searchInput").addEventListener("input", renderDocuments);

const showDocumentForm = () => {
  const panel = document.getElementById("addDocumentPanel");
  panel.classList.remove("hidden");
  panel.scrollIntoView({ behavior: "smooth", block: "start" });
};
const hideDocumentForm = () => {
  document.getElementById("addDocumentPanel").classList.add("hidden");
  document.getElementById("documentForm").reset();
};
document.getElementById("showAddForm").addEventListener("click", showDocumentForm);
document.getElementById("emptyAddButton").addEventListener("click", showDocumentForm);
document.getElementById("closeAddForm").addEventListener("click", hideDocumentForm);
document.getElementById("cancelAdd").addEventListener("click", hideDocumentForm);

document.getElementById("documentForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.getElementById("documentName").value;
  const file = document.getElementById("documentFile").files[0];
  const documentItem = {
    id: "doc-" + Date.now(),
    name: name,
    category: name.indexOf("TN ") === 0 ? "TN" : "Central",
    number: document.getElementById("documentNumber").value.trim(),
    issueDate: document.getElementById("issueDate").value,
    expiryDate: document.getElementById("expiryDate").value,
    fileName: file ? file.name : "",
    verification: "Pending"
  };
  if (new Date(documentItem.expiryDate) < new Date(documentItem.issueDate)) {
    alert("Expiry date must be on or after the issue date.");
    return;
  }
  documents.push(documentItem);
  saveDocuments();
  renderDocuments();
  hideDocumentForm();
});

document.getElementById("documentTableBody").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = button.getAttribute("data-id");
  if (button.getAttribute("data-action") === "verify") openVerify(id);
  if (button.getAttribute("data-action") === "delete") {
    documents = documents.filter((item) => { return item.id !== id; });
    saveDocuments();
    renderDocuments();
  }
});

document.getElementById("confirmVerify").addEventListener("click", () => {
  const checksPassed = document.getElementById("checkNumber").checked && document.getElementById("checkName").checked && document.getElementById("checkDate").checked;
  if (!checksPassed) {
    document.getElementById("verifyMessage").textContent = "Please confirm all three checks before continuing.";
    return;
  }
  const item = documents.find((documentItem) => { return documentItem.id === currentVerifyId; });
  if (item) {
    item.verification = "Verified";
    saveDocuments();
    renderDocuments();
  }
  closeVerify();
});

document.getElementById("closeVerify").addEventListener("click", closeVerify);
document.getElementById("cancelVerify").addEventListener("click", closeVerify);
document.getElementById("verifyModal").addEventListener("click", (event) => {
  if (event.target.getAttribute("data-close-modal") === "true") closeVerify();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeVerify();
});

const savedSession = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
if (savedSession) showDashboard(savedSession, false);
