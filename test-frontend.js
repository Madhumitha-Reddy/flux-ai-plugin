const payload = { message: "Hello", history: [] };
fetch("http://localhost:3000/chat", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload),
}).then(res => res.json()).then(console.log).catch(console.error);
