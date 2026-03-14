const form = document.getElementById("chat-form");
const input = document.getElementById("user-input");
const chatBox = document.getElementById("chat-box");

const uploadBtn = document.getElementById("upload-btn");
const fileInput = document.getElementById("file-input");
const audioBtn = document.getElementById("audio-btn");

const preview = document.getElementById("file-preview");

let pendingFile = null;
let pendingType = null;

// =======================
// CHAT TEXT / FILE SEND
// =======================

form.addEventListener("submit", async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();

  if (!userMessage && !pendingFile) return;

  // =======================
  // USER BUBBLE CONTENT
  // =======================

  let userBubble = "";

  if (pendingFile && pendingType === "image") {
    const imgURL = URL.createObjectURL(pendingFile);

    userBubble += `<img src="${imgURL}" style="max-width:200px;border-radius:10px;"><br>`;
  }

  if (pendingFile && pendingType === "document") {
    userBubble += `📄 ${pendingFile.name}<br>`;
  }

  if (userMessage) {
    userBubble += userMessage;
  }

  appendMessage("user", userBubble);

  const thinkingMsg = appendMessage("bot", "AI is thinking...");

  input.value = "";

  try {
    // =======================
    // TEXT CHAT
    // =======================

    if (!pendingFile) {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          conversation: [{ role: "user", text: userMessage }],
        }),
      });

      const data = await response.json();

      thinkingMsg.innerHTML = marked.parse(data.result);
    }

    // =======================
    // FILE + PROMPT
    // =======================
    else {
      const formData = new FormData();

      formData.append("prompt", userMessage);

      if (pendingType === "image") {
        formData.append("image", pendingFile);
      }

      if (pendingType === "document") {
        formData.append("document", pendingFile);
      }

      let endpoint = "";

      if (pendingType === "image") {
        endpoint = "/api/image";
      }

      if (pendingType === "document") {
        endpoint = "/api/document";
      }

      const response = await fetch(endpoint, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      thinkingMsg.innerHTML = marked.parse(data.result);
    }

    // RESET FILE PREVIEW

    pendingFile = null;
    pendingType = null;
    preview.innerHTML = "";
    fileInput.value = "";
  } catch (error) {
    thinkingMsg.textContent = "AI request failed.";
    console.error(error);
  }
});

// =======================
// FILE UPLOAD PREVIEW
// =======================

uploadBtn.addEventListener("click", () => {
  fileInput.click();
});

fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];

  if (!file) return;

  pendingFile = file;

  preview.innerHTML = "";

  const container = document.createElement("div");

  container.style.display = "flex";
  container.style.alignItems = "center";
  container.style.gap = "8px";

  // IMAGE PREVIEW

  if (file.type.startsWith("image/")) {
    pendingType = "image";

    const img = document.createElement("img");

    img.src = URL.createObjectURL(file);

    img.style.width = "60px";
    img.style.height = "60px";
    img.style.objectFit = "cover";
    img.style.borderRadius = "8px";

    container.appendChild(img);
  }

  // DOCUMENT PREVIEW
  else if (file.type === "application/pdf") {
    pendingType = "document";

    const label = document.createElement("div");

    label.textContent = file.name;

    label.style.background = "#f2f2f2";
    label.style.padding = "6px 10px";
    label.style.borderRadius = "6px";
    label.style.fontSize = "13px";

    container.appendChild(label);
  } else {
    appendMessage("bot", "Unsupported file.");
    pendingFile = null;
    return;
  }

  // CLOSE BUTTON

  const close = document.createElement("img");

  close.src = "img/close.png";
  close.style.width = "18px";
  close.style.cursor = "pointer";

  close.onclick = () => {
    pendingFile = null;
    pendingType = null;
    preview.innerHTML = "";
    fileInput.value = "";
  };

  container.appendChild(close);
  preview.appendChild(container);
});

// =======================
// AUDIO RECORD
// =======================

let mediaRecorder;
let audioChunks = [];

audioBtn.addEventListener("click", async () => {
  if (!mediaRecorder || mediaRecorder.state === "inactive") {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
    });

    mediaRecorder = new MediaRecorder(stream);

    mediaRecorder.start();

    appendMessage("user", "🎤 Recording...");

    audioChunks = [];

    mediaRecorder.ondataavailable = (event) => {
      audioChunks.push(event.data);
    };

    mediaRecorder.onstop = sendAudio;
  } else {
    mediaRecorder.stop();
  }
});

async function sendAudio() {
  const audioBlob = new Blob(audioChunks, {
    type: "audio/webm",
  });

  const formData = new FormData();

  formData.append("audio", audioBlob);

  const thinkingMsg = appendMessage("bot", "Processing audio...");

  try {
    const response = await fetch("/api/audio", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    thinkingMsg.innerHTML = marked.parse(data.result);
  } catch (error) {
    thinkingMsg.textContent = "Audio processing failed.";
  }
}

// =======================
// MESSAGE UI
// =======================

function appendMessage(sender, text) {
  const msg = document.createElement("div");

  msg.classList.add("message", sender);

  msg.innerHTML = marked.parse(text);

  chatBox.appendChild(msg);

  chatBox.scrollTop = chatBox.scrollHeight;

  return msg;
}
