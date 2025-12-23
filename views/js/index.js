const chatEl = document.getElementById("chat");
const formEl = document.getElementById("form");
const inputEl = document.getElementById("input");
const sendBtn = document.getElementById("send");

const clockEl = document.getElementById("clock");

function nowTime() {
  return new Intl.DateTimeFormat("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(new Date());
}

function addMsg(role, text) {
  const row = document.createElement("div");
  row.className = `msg ${role}`; // role: "assistant" | "user"
  row.textContent = text;

  // Hora en atributo (CSS lo muestra con ::after)
  row.setAttribute("data-time", nowTime());

  chatEl.appendChild(row);
  chatEl.scrollTop = chatEl.scrollHeight;
}

function tickClock() {
  if (!clockEl) return;
  clockEl.textContent = nowTime();
}
tickClock();
setInterval(tickClock, 1000);

addMsg(
  "assistant",
  "Hola 👋, soy tu mecánico virtual. Para ayudarte necesito tu placa (Perú) pegada, sin guiones ni espacios. Ej: A1Y548."
);

formEl.addEventListener("submit", async (e) => {
  e.preventDefault();
  const message = inputEl.value.trim();
  if (!message) return;

  addMsg("user", message);
  inputEl.value = "";
  sendBtn.disabled = true;

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || "Error");

    addMsg("assistant", data.reply);
  } catch (err) {
    addMsg("assistant", err?.message || "No pude responder. Intenta otra vez.");
  } finally {
    sendBtn.disabled = false;
    inputEl.focus();
  }
});
