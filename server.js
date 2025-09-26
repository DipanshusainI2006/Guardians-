const WebSocket = require("ws");

// Use the port provided by the environment (Render) or 8080 for local testing
const port = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port });

console.log(`✅ Signaling server running on port ${port}`);

// Store connected clients by roomCode
let rooms = {}; // { "DOCTOR-ROOM-123": [ws1, ws2, ...] }

wss.on("connection", (ws) => {
  console.log("🔗 New client connected");

  ws.on("message", (msg) => {
    try {
      const data = JSON.parse(msg);
      const { type, code, payload } = data;

      if (!code) return;

      // Ensure room exists and add the client if not already there
      if (!rooms[code]) rooms[code] = [];
      if (!rooms[code].includes(ws)) rooms[code].push(ws);

      console.log(`📩 Message: ${type} in room ${code}`);

      // Relay to other clients in the same room
      rooms[code].forEach((client) => {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({ type, payload }));
        }
      });

      // Handle hangup (cleanup)
      if (type === "hang_up") {
        rooms[code] = rooms[code].filter((client) => client !== ws);
        console.log(`📞 Call ended in room ${code}`);
      }

    } catch (err) {
      console.error("❌ Error parsing message:", err);
    }
  });

  ws.on("close", () => {
    console.log("❌ Client disconnected");
    // Cleanup: remove ws from all rooms
    for (let code in rooms) {
      rooms[code] = rooms[code].filter((client) => client !== ws);
      if (rooms[code].length === 0) delete rooms[code];
    }
  });
});