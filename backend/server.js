import http from "http";
import { Server } from "socket.io";
import express from "express";
import cors from "cors";
import httpProxy from "http-proxy";

import setupTerminal from "./sockets/terminalSocket.js";
import fileRoutes from "./routes/file.routes.js";
import runRoute from "./routes/run.js";
import aiRoute from "./routes/ai.js";
import chatRoute from "./routes/chat.js";
import { watchWorkspace } from "./services/fileWatcher.js";

const app = express();
const proxy = httpProxy.createProxyServer({});
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use("/api/files", fileRoutes);
app.use("/api/run", runRoute);
app.use("/api/ai", aiRoute);
app.use("/api/chat", chatRoute);

// APP PREVIEW PROXY
app.use("/preview/:port", (req, res) => {
  const port = req.params.port;
  proxy.web(req, res, {
    target: `http://localhost:${port}`,
  });
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:5173",
      "https://dev-meta-under-progress-2xyq.vercel.app",
    ],
    methods: ["GET", "POST"],
    credentials: true,
  },
  transports: ["websocket"],
});

setupTerminal(io);

watchWorkspace(io, process.cwd());

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Backend + Terminal running on port ${PORT}`);
});
