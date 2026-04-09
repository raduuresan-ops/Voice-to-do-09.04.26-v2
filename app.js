let recognition;
let isRecording = false;

let finalText = "";
let seenWords = new Set();
let autoSaveTriggered = false;

const textBox = document.getElementById("textBox");
const status = document.getElementById("status");

// ---------------- LOAD ----------------
function load() {
  render();
}
load();

// ---------------- TOGGLE HISTORY ----------------
function toggleHistoryView() {
  const todo = document.getElementById("todoContainer");
  const history = document.getElementById("historyContainer");

  if (history.style.display === "none") {
    history.style.display = "block";
    todo.style.display = "none";
  } else {
    history.style.display = "none";
    todo.style.display = "block";
  }
}

// ---------------- VOICE ----------------
function initSpeech() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  recognition = new SR();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = "ro-RO";

  recognition.onresult = (event) => {

    let newWords = [];

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];

      if (!result.isFinal) continue;

      const words = result[0].transcript
        .trim()
        .toLowerCase()
        .split(/\s+/);

      for (let w of words) {
        if (seenWords.has(w)) continue;
        seenWords.add(w);
        newWords.push(w);
      }
    }

    if (newWords.length > 0) {
      finalText += newWords.join(" ") + " ";
      textBox.value = finalText.trim();

      const lastWord = newWords[newWords.length - 1];

      // ✅ AUTOSAVE DOAR o singură dată și DOAR dacă zici "terminat"
      if (lastWord === "terminat" && !autoSaveTriggered) {
        autoSaveTriggered = true;

        setTimeout(() => {
          autoSave();
        }, 2000);
      }
    }
  };
}

// ---------------- RECORD ----------------
document.getElementById("btnRecord").onclick = () => {

  if (!recognition) initSpeech();

  if (!isRecording) {

    finalText = "";
    seenWords = new Set();
    autoSaveTriggered = false;
    textBox.value = "";

    recognition.start();
    isRecording = true;
    status.innerText = "🎙️ Recording...";
  } else {

    recognition.stop();
    isRecording = false;
    status.innerText = "⏹️ Stopped";
  }
};

// ---------------- AUTO SAVE ----------------
function autoSave() {
  let text = textBox.value.trim();

  if (!text.toLowerCase().endsWith("terminat")) return;

  text = text.replace(/terminat$/i, "").trim();
  if (!text) return;

  saveTask(text);
}

// ---------------- SAVE ----------------
document.getElementById("btnSave").onclick = () => {
  const text = textBox.value.trim();
  if (!text) return;

  saveTask(text);
};

function saveTask(text) {

  let tasks = JSON.parse(localStorage.getItem("tasks") || "[]");

  // ❌ prevenire dubluri
  if (tasks.length && tasks[0].text === text) return;

  const now = new Date();

  const item = {
    id: Date.now(),
    text,
    date: now.toLocaleString("ro-RO"),
    day: now.toLocaleDateString("ro-RO")
  };

  let history = JSON.parse(localStorage.getItem("history") || "[]");

  tasks.unshift(item);
  history.unshift(item);
  history = history.slice(0, 200);

  localStorage.setItem("tasks", JSON.stringify(tasks));
  localStorage.setItem("history", JSON.stringify(history));

  textBox.value = "";
  finalText = "";
  seenWords = new Set();

  render();
}

// ---------------- INLINE EDIT ----------------
function startEdit(id, type) {
  render("", id, type);
}

function saveEdit(id, type) {
  const input = document.getElementById(`edit-${id}`);
  if (!input) return;

  const newText = input.value.trim();
  if (!newText) return;

  let list = JSON.parse(localStorage.getItem(type) || "[]");
  const item = list.find(x => x.id === id);
  if (!item) return;

  item.text = newText;

  localStorage.setItem(type, JSON.stringify(list));
  render();
}

// ---------------- DELETE ----------------
function deleteTask(id) {
  let tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
  tasks = tasks.filter(t => t.id !== id);
  localStorage.setItem("tasks", JSON.stringify(tasks));
  render();
}

function deleteHistory(id) {
  let history = JSON.parse(localStorage.getItem("history") || "[]");
  history = history.filter(h => h.id !== id);
  localStorage.setItem("history", JSON.stringify(history));
  render();
}

// ---------------- WHATSAPP ----------------
function sendWhatsApp(text) {
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank");
}

// ---------------- SEARCH ----------------
document.getElementById("searchBox").addEventListener("input", (e) => {
  render(e.target.value.toLowerCase());
});

// ---------------- EXPORT ----------------
function exportPDF() {
  const tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
  const win = window.open("");

  win.document.write("<h1>TODO Export</h1>");
  tasks.forEach(t => {
    win.document.write(`<p>${t.text} - ${t.date}</p>`);
  });

  win.print();
}

function exportCSV() {
  const tasks = JSON.parse(localStorage.getItem("tasks") || "[]");

  let csv = "Text,Date\n";
  tasks.forEach(t => {
    csv += `"${t.text}","${t.date}"\n`;
  });

  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "todo.csv";
  a.click();
}

// ---------------- RENDER ----------------
function render(filter = "", editId = null, editType = null) {

  const tasks = JSON.parse(localStorage.getItem("tasks") || "[]");
  const history = JSON.parse(localStorage.getItem("history") || "[]");

  const filtered = tasks.filter(t =>
    t.text.toLowerCase().includes(filter)
  );

  document.getElementById("todoList").innerHTML = filtered.map(t => {

    if (editId === t.id && editType === "tasks") {
      return `
        <div class="item">
          <input id="edit-${t.id}" value="${t.text}" />
          <button onclick="saveEdit(${t.id}, 'tasks')">💾 Save</button>
        </div>
      `;
    }

    return `
      <div class="item">
        <div>${t.text}</div>
        <small>${t.date}</small><br/>
        <button onclick="startEdit(${t.id}, 'tasks')">✏️ Edit</button>
        <button onclick="sendWhatsApp('${t.text}')">📲 WhatsApp</button>
        <button class="deleteBtn" onclick="deleteTask(${t.id})">Șterge</button>
      </div>
    `;
  }).join("");

  document.getElementById("historyList").innerHTML = history.map(h => {

    if (editId === h.id && editType === "history") {
      return `
        <div class="item">
          <input id="edit-${h.id}" value="${h.text}" />
          <button onclick="saveEdit(${h.id}, 'history')">💾 Save</button>
        </div>
      `;
    }

    return `
      <div class="item">
        <b>🕓 ${h.day}</b><br/>
        <div>${h.text}</div>
        <small>${h.date}</small><br/>
        <button onclick="startEdit(${h.id}, 'history')">✏️ Edit</button>
        <button class="deleteBtn" onclick="deleteHistory(${h.id})">🗑️ Delete</button>
      </div>
    `;
  }).join("");
}