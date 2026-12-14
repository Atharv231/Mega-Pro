# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are web developers, engineering students, and peer pairs working together on coding tasks in real-time. They need an instant, low-friction shared workspace without local environment setup bottlenecks.

## Product Purpose

DevMate is an online collaborative code editor and runner platform designed to bring a VS Code-grade coding experience directly to the web browser. It combines multi-user real-time document editing, live AI code completions, an AI pair programmer chatbot, an interactive user-to-user chatroom, and containerized code execution.

Success means developers can create files and nested folders, write code with responsive AI assistance and syntax IntelliSense, chat with teammates, and test code live in one unified screen.

## Positioning

Unlike typical sandbox scratchpads (e.g. CodePen, JSFiddle) that only preview HTML/CSS/JS, DevMate is an integrated developer workspace:
- Multi-file tree explorer with folder creation and nested paths.
- VS Code Monaco editor with GitHub Copilot-style ghost completions powered by Google Gemini.
- Dedicated user-to-user team communication channel and an AI bot assistant with adjustable panes.
- Multi-language execution capabilities via local runner infrastructure.

## Operating Context

- **Environment**: Desktop web browser (Chrome, Edge, Firefox, Brave) in full-viewport layouts (1080p+ recommended).
- **Workflows**: Joining a collaboration room by Room ID, editing shared code files, triggering instant AI autocompletions (<kbd>Tab</kbd> to accept), communicating with room participants, running terminal commands.

## Capabilities and Constraints

- **Editor**: Monaco Editor (`@monaco-editor/react`) with custom dark theme, inline suggest provider, and IntelliSense.
- **AI Engine**: Google Gemini API (`gemini-3.5-flash-lite` via Interactions API with minimal thinking configuration for reduced latency).
- **Collaboration**: Socket.io dual-connection architecture (collaboration rooms on Render server, local file/terminal runner on localhost).
- **File System**: Node.js backend managing local workspace directory trees with recursive folder operations.
- **Constraints**: No persistent local system footprint beyond standard node packages; manual save triggers rather than intrusive periodic auto-saving.

## Brand Commitments

- **Name**: DevMate
- **Visual Identity**: High-contrast Dark Studio (Obsidian `#0A0D12` / `#0D1117`, Slate surfaces `#161B22`, Electric Blue `#58A6FF` / `#1F6FEB` accents, and Emerald `#3FB950` online/success indicators).
- **Typography**: High-legibility coding typefaces (`JetBrains Mono`, `Fira Code`, `Plus Jakarta Sans`).

## Product Principles

1. **Focus on Developer Flow**: Interface elements must stay out of the way; active code takes maximum viewport real estate.
2. **Deterministic Control**: The developer explicitly controls file saving and code execution without surprise background mutations.
3. **Immediate Visual Hierarchy**: Every action, unsaved change, peer status, and sender vs. receiver message is distinct at a glance.
4. **Low-Latency Feedback**: AI suggestions and IntelliSense must feel snappy and responsive.
