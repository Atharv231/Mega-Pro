// MonacoEditor.jsx
// Professional VS Code-grade Editor with Custom Cyber-Studio Theme & AI inline ghost completions

import Editor from "@monaco-editor/react";
import { useRef, useEffect } from "react";
import socket from "../socket/socket";
import socket2 from "../socket/socket2";

// ──────────────────────────────────────────────
// Language detection from filename
// ──────────────────────────────────────────────
function detectLanguage(filename) {
  if (!filename) return "javascript";
  const ext = (filename.split(".").pop() || "").toLowerCase();
  const map = {
    js: "javascript",
    jsx: "javascript",
    mjs: "javascript",
    cjs: "javascript",
    ts: "typescript",
    tsx: "typescript",
    py: "python",
    html: "html",
    htm: "html",
    css: "css",
    scss: "scss",
    less: "less",
    json: "json",
    md: "markdown",
    sh: "shell",
    bash: "shell",
    c: "c",
    cpp: "cpp",
    cc: "cpp",
    h: "cpp",
    java: "java",
    go: "go",
    rs: "rust",
    php: "php",
    rb: "ruby",
    yaml: "yaml",
    yml: "yaml",
    xml: "xml",
    sql: "sql",
    lua: "lua",
    pl: "perl",
    kt: "kotlin",
    dart: "dart",
  };
  return map[ext] || "plaintext";
}

// Instant (<1ms) local inline ghost suggestions for common coding patterns
function getInstantInlineSuggestion(lang, line) {
  const l = line.trim();
  if (lang === "javascript" || lang === "typescript") {
    if (l === "clg" || l === "console.l") return "console.log();";
    if (l === "fori") return "for (let i = 0; i < arr.length; i++) {\n  \n}";
    if (l === "try") return "try {\n  \n} catch (err) {\n  console.error(err);\n}";
    if (l.startsWith("const [") && !l.includes("useState")) return " = useState(null);";
    if (l === "useEffect(") return "() => {\n  \n}, []);";
    if (l === "async function") return " main() {\n  \n}";
  }
  if (lang === "python") {
    if (l === "if __name__") return ' == "__main__":\n    main()';
    if (l === "def main") return "():\n    pass";
    if (l === "try:") return "\n    pass\nexcept Exception as e:\n    print(e)";
  }
  if (lang === "java" && l === "psvm") {
    return "public static void main(String[] args) {\n    \n}";
  }
  if (lang === "cpp" && l === "#include") {
    return " <iostream>\nusing namespace std;";
  }
  return "";
}

export default function MonacoEditor({ code, onChange, filename }) {
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const isRemoteUpdateRef = useRef(false);
  const inlineProviderDisposables = useRef([]);
  const inlineCacheRef = useRef(new Map());

  const language = detectLanguage(filename);

  // ── Socket listeners ──────────────────────────
  useEffect(() => {
    const handleError = ({ line, column, message }) => {
      if (!editorRef.current || !monacoRef.current) return;
      const model = editorRef.current.getModel();
      if (!model) return;

      monacoRef.current.editor.setModelMarkers(model, "runtime", [
        {
          startLineNumber: line,
          startColumn: column || 1,
          endLineNumber: line,
          endColumn: (column || 1) + 1,
          message,
          severity: monacoRef.current.MarkerSeverity.Error,
        },
      ]);

      editorRef.current.setPosition({ lineNumber: line, column: column || 1 });
      editorRef.current.revealLineInCenter(line);
      editorRef.current.focus();
    };

    const handleRemoteUpdate = ({ content }) => {
      if (!editorRef.current) return;
      const model = editorRef.current.getModel();
      if (!model) return;
      isRemoteUpdateRef.current = true;
      model.setValue(content);
      isRemoteUpdateRef.current = false;
    };

    socket2.on("editor:error", handleError);
    socket.on("editor:update", handleRemoteUpdate);

    return () => {
      socket2.off("editor:error", handleError);
      socket.off("editor:update", handleRemoteUpdate);
    };
  }, []);

  // ── Register AI inline completions when Monaco mounts ──
  function setupAICompletions(monacoInstance) {
    inlineProviderDisposables.current.forEach((d) => d.dispose());
    inlineProviderDisposables.current = [];

    const supportedLangs = [
      "javascript", "typescript", "python", "html", "css",
      "c", "cpp", "java", "go", "rust", "php", "ruby",
      "shell", "json", "sql", "markdown", "lua", "perl", "kotlin", "dart",
    ];

    supportedLangs.forEach((lang) => {
      const disposable = monacoInstance.languages.registerInlineCompletionsProvider(
        lang,
        {
          provideInlineCompletions: async (model, position, _context, token) => {
            const currentLine = model.getLineContent(position.lineNumber).trim();
            if (!currentLine || currentLine.length < 2) return null;

            const cacheKey = `${lang}:${currentLine}`;

            // 1. Instant 0-1ms local pattern or client-side cache hit
            const instant =
              getInstantInlineSuggestion(lang, currentLine) ||
              inlineCacheRef.current.get(cacheKey);
            if (instant) {
              return {
                items: [
                  {
                    insertText: instant,
                    range: new monacoInstance.Range(
                      position.lineNumber,
                      position.column,
                      position.lineNumber,
                      position.column
                    ),
                  },
                ],
                enableForwardStability: true,
              };
            }

            // 2. Fast 50ms debounce before live Gemini AI request
            await new Promise((resolve) => setTimeout(resolve, 50));
            if (token.isCancellationRequested) return null;

            const fullCode = model.getValue();
            const offset = model.getOffsetAt(position);
            const prefix = fullCode.substring(Math.max(0, offset - 2000), offset);

            try {
              const controller = new AbortController();
              token.onCancellationRequested(() => controller.abort());

              const res = await fetch("http://localhost:5000/api/ai/suggest", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  code: prefix,
                  language: lang,
                  currentLine,
                }),
                signal: controller.signal,
              });

              if (token.isCancellationRequested) return null;

              const data = await res.json();
              const suggestion = data.suggestion;
              if (!suggestion || !suggestion.trim()) return null;

              inlineCacheRef.current.set(cacheKey, suggestion);
              if (inlineCacheRef.current.size > 300) {
                const firstKey = inlineCacheRef.current.keys().next().value;
                inlineCacheRef.current.delete(firstKey);
              }

              return {
                items: [
                  {
                    insertText: suggestion,
                    range: new monacoInstance.Range(
                      position.lineNumber,
                      position.column,
                      position.lineNumber,
                      position.column
                    ),
                  },
                ],
                enableForwardStability: true,
              };
            } catch {
              return null;
            }
          },
          freeInlineCompletions() {},
        }
      );

      inlineProviderDisposables.current.push(disposable);
    });
  }

  // ── Cleanup on unmount ──
  useEffect(() => {
    return () => {
      inlineProviderDisposables.current.forEach((d) => d.dispose());
    };
  }, []);

  // ── Define Elite Developer Theme & Configuration ───────────────────
  const handleMount = (editor, monacoInstance) => {
    editorRef.current = editor;
    monacoRef.current = monacoInstance;

    // Define "DevMate-Studio" theme: deep obsidian blue, vibrant syntax, distinct accents
    monacoInstance.editor.defineTheme("DevMate-Studio", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "", foreground: "E6EDF3", background: "0A0D12" },
        { token: "comment", foreground: "6E7681", fontStyle: "italic" },
        { token: "keyword", foreground: "FF7B72", fontStyle: "bold" },
        { token: "keyword.control", foreground: "FF7B72", fontStyle: "bold" },
        { token: "operator", foreground: "79C0FF" },
        { token: "string", foreground: "A5D6FF" },
        { token: "string.escape", foreground: "7EE787" },
        { token: "number", foreground: "D2A8FF" },
        { token: "regexp", foreground: "7EE787" },
        { token: "type", foreground: "FFA657" },
        { token: "type.identifier", foreground: "FFA657" },
        { token: "class", foreground: "FFA657", fontStyle: "bold" },
        { token: "function", foreground: "D2A8FF" },
        { token: "variable", foreground: "E6EDF3" },
        { token: "variable.predefined", foreground: "79C0FF" },
        { token: "variable.parameter", foreground: "E6EDF3" },
        { token: "tag", foreground: "7EE787" },
        { token: "attribute.name", foreground: "79C0FF" },
        { token: "attribute.value", foreground: "A5D6FF" },
      ],
      colors: {
        "editor.background": "#120F33",
        "editor.foreground": "#F5F3FF",
        "editor.lineHighlightBackground": "#1D175299",
        "editor.selectionBackground": "#8B5CF655",
        "editor.inactiveSelectionBackground": "#4C36B044",
        "editorCursor.foreground": "#67E8F9",
        "editorWhitespace.foreground": "#3B2F7A",
        "editorIndentGuide.background": "#2A2160",
        "editorIndentGuide.activeBackground": "#A78BFA",
        "editorLineNumber.foreground": "#6E65A8",
        "editorLineNumber.activeForeground": "#67E8F9",
        "editorGutter.background": "#120F33",
        "editorBracketMatch.background": "#A855F733",
        "editorBracketMatch.border": "#67E8F9",
        "editorOverviewRuler.border": "#00000000",
        "editorSuggestWidget.background": "#1D1752",
        "editorSuggestWidget.border": "#B9A6FF40",
        "editorSuggestWidget.foreground": "#E4E0F7",
        "editorSuggestWidget.selectedBackground": "#6366F1",
        "editorSuggestWidget.highlightForeground": "#67E8F9",
        "editorInlayHint.foreground": "#BDB8DA",
        "editorInlayHint.background": "#1D1752",
      },
    });

    monacoInstance.editor.setTheme("DevMate-Studio");

    // TypeScript / JS Diagnostics
    const tsDefaults = monacoInstance.languages.typescript;
    const compilerOpts = {
      target: tsDefaults.ScriptTarget.ES2022,
      allowNonTsExtensions: true,
      moduleResolution: tsDefaults.ModuleResolutionKind.NodeJs,
      module: tsDefaults.ModuleKind.CommonJS,
      noEmit: true,
      esModuleInterop: true,
      jsx: tsDefaults.JsxEmit.React,
      allowJs: true,
      checkJs: false,
    };
    tsDefaults.javascriptDefaults.setCompilerOptions(compilerOpts);
    tsDefaults.typescriptDefaults.setCompilerOptions(compilerOpts);

    editor.updateOptions({
      inlineSuggest: {
        enabled: true,
        mode: "subword",
        showToolbar: "always",
      },
    });

    setupAICompletions(monacoInstance);

    const jumpHandler = (e) => {
      const { line, column } = e.detail || {};
      if (!line) return;
      editor.setPosition({ lineNumber: line, column: column || 1 });
      editor.revealLineInCenter(line);
      editor.focus();
    };
    window.addEventListener("editor:jump", jumpHandler);
    editor.onDidDispose(() =>
      window.removeEventListener("editor:jump", jumpHandler)
    );
  };

  return (
    <div style={{ height: "100%", width: "100%", background: "#120F33" }}>
      <Editor
        height="100%"
        language={language}
        theme="DevMate-Studio"
        value={code}
        onChange={(value) => {
          if (isRemoteUpdateRef.current) return;
          onChange(value ?? "");
          socket.emit("editor:update", { content: value ?? "" });
        }}
        onMount={handleMount}
        options={{
          fontSize: 14.5,
          fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', Consolas, monospace",
          fontLigatures: true,
          lineHeight: 24,
          letterSpacing: 0.3,

          minimap: {
            enabled: true,
            scale: 1,
            showSlider: "mouseover",
            renderCharacters: false,
          },
          automaticLayout: true,
          lineNumbers: "on",
          lineDecorationsWidth: 12,
          renderLineHighlight: "all",
          renderLineHighlightOnlyWhenFocus: false,
          scrollBeyondLastLine: false,
          padding: { top: 14, bottom: 14 },

          cursorBlinking: "phase",
          cursorSmoothCaretAnimation: "on",
          cursorStyle: "line",
          cursorWidth: 2,

          smoothScrolling: true,
          mouseWheelScrollSensitivity: 1.5,

          folding: true,
          foldingHighlight: true,
          bracketPairColorization: { enabled: true },
          guides: { bracketPairs: true, indentation: true, highlightActiveIndentation: true },
          matchBrackets: "always",
          showFoldingControls: "mouseover",

          suggest: {
            preview: true,
            previewMode: "subwordSmart",
            showMethods: true,
            showFunctions: true,
            showConstructors: true,
            showFields: true,
            showVariables: true,
            showClasses: true,
            showModules: true,
            showProperties: true,
            showKeywords: true,
            showSnippets: true,
            insertMode: "insert",
            localityBonus: true,
          },
          quickSuggestions: { other: true, comments: false, strings: true },
          quickSuggestionsDelay: 1,
          parameterHints: { enabled: true, cycle: true },
          wordBasedSuggestions: "currentDocument",
          acceptSuggestionOnEnter: "on",
          tabCompletion: "on",
          snippetSuggestions: "top",

          inlineSuggest: {
            enabled: true,
            mode: "subword",
          },

          formatOnPaste: true,
          formatOnType: false,
          autoIndent: "full",
          autoClosingBrackets: "always",
          autoClosingQuotes: "always",
          autoSurround: "languageDefined",

          renderWhitespace: "selection",
          colorDecorators: true,
          hover: { enabled: true, delay: 250 },
          links: true,
          occurrencesHighlight: "singleFile",
        }}
      />
    </div>
  );
}
