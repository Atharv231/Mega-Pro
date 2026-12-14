# PairCode (DevMate Studio)

A real-time collaborative pair-programming IDE with multi-user room sync, Monaco Editor IntelliSense, Gemini AI inline ghost completions, an AI Pair Programmer chat, team chat, and sandboxed Docker code execution.

---

## Features

- **PairCode Landing & Room System**: Create or join collaborative coding rooms with optional room passwords and instant Room ID generation.
- **Monaco Editor & 1–10 ms IntelliSense**: VS Code-grade editor with a custom cosmic purple theme, instant local pattern completions, client/server caching, and Gemini AI inline ghost suggestions.
- **Sandboxed Multi-Language Execution**: Execute code in Docker containers via an interactive `xterm.js` + `node-pty` terminal supporting **15+ languages** (`.js`, `.mjs`, `.cjs`, `.ts`, `.py`, `.sh`, `.c`, `.cpp`, `.go`, `.rb`, `.php`, `.rs`, `.java`, `.lua`, `.pl`, `.kt`, `.dart`).
- **File Explorer & Organization**: Nested file/folder tree with live filtering, inline create/rename, drag-and-drop moving, collapse-all, and context menus.
- **AI Pair Programmer**: Resizable split-pane AI chat connected to the Gemini backend with syntax-highlighted code blocks.
- **Real-Time Team Chat**: Live room-based team messaging with active member presence.

---

## Tech Stack

- **Frontend**: React 18, Vite, React Router, Monaco Editor (`@monaco-editor/react`), `xterm.js`, `socket.io-client`, Axios
- **Backend**: Node.js (ESM), Express 5, Socket.IO, `dockerode`, `node-pty`, `http-proxy`, `dotenv`
- **Execution**: Docker (`online-ide-node:latest` / language containers)

---

## Prerequisites

- **Node.js** v18+ and **npm**
- **Docker Desktop** (running, for sandboxed terminal & code execution)
- **Gemini API Key** (optional, for AI inline suggestions & AI Pair Programmer chat)

---

## Setup & Installation

### 1. Clone the Repository
```bash
git clone https://github.com/Atharv231/Mega-Pro.git
cd Mega-Pro
```

### 2. Docker Setup (Required for Terminal & Code Execution)
1. **Install Docker Desktop**:
   - **Windows / macOS**: Download and install [Docker Desktop](https://www.docker.com/products/docker-desktop/), then launch it and wait until the Docker engine is running.
   - **Linux**: Install Docker Engine (`sudo apt install docker.io`) and start the service (`sudo systemctl start docker`).

2. **Build the IDE Docker Image** (from the project root):
   ```bash
   docker build -t online-ide-node:latest ./backend/docker/node
   ```

3. **Verify the Image**:
   ```bash
   docker images
   ```
   You should see `online-ide-node` with tag `latest` in the list.

4. **How the Container Runs**:
   - You do **not** need to start the container manually — when you run the backend and open the Workspace, `backend/services/dockerService.js` automatically creates and starts a sandboxed container from `online-ide-node:latest` with `/app` mounted.
   - *(Optional)* To test the container manually:
     ```bash
     docker run -it --rm online-ide-node:latest bash
     ```

### 3. Backend Setup
```bash
cd backend
npm install
```

Create a `.env` file in `backend/` (see `backend/.env.example`):
```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key_here
```

Start the backend server:
```bash
npm run dev
```

### 4. Frontend Setup
Open a new terminal:
```bash
cd frontend/demo-dev
npm install
npm run dev
```

Open the URL printed by Vite (e.g. `http://localhost:5173/`) in your browser.

---

## Scripts

### Backend (`backend/package.json`)
- `npm start` — Run `node server.js`
- `npm run dev` — Run `nodemon server.js`

### Frontend (`frontend/demo-dev/package.json`)
- `npm run dev` — Start Vite dev server
- `npm run build` — Build production bundle
- `npm run preview` — Preview production build
