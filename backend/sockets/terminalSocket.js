// sockets/terminalSocket.js
// ================== IMPORTS ==================
import pty from "node-pty";
import path from "path";
import fs from "fs";
import { createNodeContainer } from "../services/dockerService.js";

// ================== MAIN FUNCTION ==================
export default function setupTerminal(io) {
  io.on("connection", async (socket) => {

    // ─────────────────────────────────────────────────
    // Try to start Docker container (graceful fallback)
    // ─────────────────────────────────────────────────
    let container = null;
    let dockerAvailable = false;

    try {
      container = await createNodeContainer();
      await container.start();
      dockerAvailable = true;
    } catch (err) {
      console.warn("⚠️  Docker not available — terminal will run in fallback mode:", err.message);
      socket.emit("terminal:data", {
        tabId: "main",
        data: "\r\n\x1b[33m⚠️  Docker is not running. Start Docker Desktop to enable the terminal.\x1b[0m\r\n",
      });
    }

    // 🟢 EXISTING: store terminals
    const terminals = new Map();

    // =================================================
    // 🆕 PHASE 6 — Language Runner Map (15+ Languages)
    // =================================================
    const languageRunners = {
      ".js": (f) => `node "${f}"`,
      ".mjs": (f) => `node "${f}"`,
      ".cjs": (f) => `node "${f}"`,
      ".ts": (f) => `ts-node "${f}"`,
      ".py": (f) => `python3 "${f}" 2>/dev/null || python "${f}"`,
      ".sh": (f) => `bash "${f}"`,
      ".c": (f) => `gcc -O2 "${f}" -o /tmp/a.out && /tmp/a.out`,
      ".cpp": (f) => `g++ -O2 "${f}" -o /tmp/a.out && /tmp/a.out`,
      ".go": (f) => `go run "${f}"`,
      ".rb": (f) => `ruby "${f}"`,
      ".php": (f) => `php "${f}"`,
      ".rs": (f) => `rustc -O "${f}" -o /tmp/rs_out && /tmp/rs_out`,
      ".java": (f) => {
        const cls = path.basename(f, ".java");
        return `javac -d /tmp "${f}" && java -cp /tmp ${cls}`;
      },
      ".lua": (f) => `lua "${f}"`,
      ".pl": (f) => `perl "${f}"`,
      ".kt": (f) => `kotlinc "${f}" -include-runtime -d /tmp/app.jar && java -jar /tmp/app.jar`,
      ".dart": (f) => `dart run "${f}"`,
    };

    // =================================================
    // 🆕 PHASE 5.2 — Parse runtime errors
    // =================================================
    function parseRuntimeError(output) {
      const match = output.match(/:(\d+):(\d+)/);
      if (!match) return null;
      return {
        line: Number(match[1]),
        column: Number(match[2]),
        message: output.split("\n")[0],
      };
    }

    // =================================================
    // 🟢 EXISTING: create terminal per tab
    // =================================================
    function createTerminal(tabId) {
      if (!dockerAvailable || !container) return null;
      if (terminals.has(tabId)) return terminals.get(tabId);

      let term;
      try {
        term = pty.spawn(
          "C:\\Users\\Atharva\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin\\docker.exe",
          ["exec", "-it", container.id, "bash"],
          {
            name: "xterm-color",
            cols: 80,
            rows: 24,
            env: process.env,
          }
        );
      } catch (err) {
        console.warn("PTY spawn failed:", err.message);
        socket.emit("terminal:data", {
          tabId,
          data: `\r\n\x1b[31m❌ Terminal spawn failed: ${err.message}\x1b[0m\r\n`,
        });
        return null;
      }

      term.on("data", (data) => {
        const text = data.toString();
        socket.emit("terminal:data", { tabId, data: text });

        const error = parseRuntimeError(text);
        if (error) {
          socket.emit("editor:error", error);
        }
      });

      terminals.set(tabId, term);
      return term;
    }

    // 🟢 EXISTING — init main terminal
    createTerminal("main");

    socket.on("terminal:init", (tabId) => {
      createTerminal(tabId);
    });

    socket.on("terminal:write", ({ tabId, data }) => {
      const term = terminals.get(tabId);
      if (term) term.write(data);
    });

    // ================== FILE SAVE ==================
    socket.on("file:save", ({ filename, content }) => {
      try {
        if (typeof filename !== "string") return;

        const safeBase = path.resolve("app");
        const safePath = path.resolve("app", filename);
        if (!safePath.startsWith(safeBase)) return;

        // Ensure parent dirs exist (supports nested paths like utils/helper.js)
        fs.mkdirSync(path.dirname(safePath), { recursive: true });
        fs.writeFileSync(safePath, content);

        socket.emit("terminal:data", {
          tabId: "main",
          data: "💾 Saved\n",
        });
      } catch {
        socket.emit("terminal:data", {
          tabId: "main",
          data: "❌ Save failed\n",
        });
      }
    });

    // ================== RUN FILE ==================
    socket.on("run:file", ({ tabId, name }) => {
      const term = terminals.get(tabId);
      if (!term || !name) return;

      term.write("\x1b[2J\x1b[H");

      const ext = path.extname(name);
      const runner = languageRunners[ext];

      if (!runner) {
        term.write(`❌ Unsupported language: ${ext}\n`);
        return;
      }

      term.write(`${runner(name)}\n`);
    });

    // ================== STOP ==================
    socket.on("run:stop", ({ tabId }) => {
      const term = terminals.get(tabId);
      if (!term) return;
      term.write("\x03");
      socket.emit("terminal:data", {
        tabId,
        data: "\n🛑 Process stopped\n",
      });
    });

    // ================== CLEANUP ==================
    socket.on("disconnect", async () => {
      terminals.forEach((t) => {
        try { t.kill(); } catch {}
      });
      if (container) {
        try { await container.stop(); } catch {}
      }
    });
  });
}
