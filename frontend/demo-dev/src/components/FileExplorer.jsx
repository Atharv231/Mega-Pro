// FileExplorer.jsx
// PairCode Cosmic Glass File Explorer: tree, search/filter, inline create/rename, drag-and-drop move, delete, context menu

import { useState, useRef, useEffect, useMemo } from "react";

const EXT_COLORS = {
  js: "#f0db4f",
  mjs: "#f0db4f",
  cjs: "#f0db4f",
  jsx: "#67e8f9",
  ts: "#60a5fa",
  tsx: "#67e8f9",
  py: "#a78bfa",
  html: "#f472b6",
  css: "#c084fc",
  json: "#fbbf24",
  md: "#7dd3fc",
  sh: "#34d399",
  c: "#94a3b8",
  cpp: "#f472b6",
  java: "#fb923c",
  go: "#22d3ee",
  rs: "#fb923c",
  php: "#a78bfa",
  rb: "#f43f5e",
  yaml: "#f87171",
  yml: "#f87171",
  lua: "#60a5fa",
  pl: "#a5f3fc",
  kt: "#c084fc",
  dart: "#38bdf8",
};

function fileColor(name) {
  const ext = (name.split(".").pop() || "").toLowerCase();
  return EXT_COLORS[ext] || "#d3cdec";
}

function filterTree(nodes, query) {
  if (!query) return nodes;
  const q = query.toLowerCase();
  const result = [];
  for (const n of nodes) {
    if (n.type === "folder") {
      const filteredChildren = filterTree(n.children || [], query);
      if (n.name.toLowerCase().includes(q) || filteredChildren.length > 0) {
        result.push({ ...n, children: filteredChildren });
      }
    } else if (n.name.toLowerCase().includes(q)) {
      result.push(n);
    }
  }
  return result;
}

// ─────────────────────────────────────────────
// Inline create / rename input inside tree
// ─────────────────────────────────────────────
function InlineInput({ placeholder, initialValue = "", onConfirm, onCancel, indent }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.focus();
      ref.current.select();
    }
  }, []);

  const handle = (e) => {
    if (e.key === "Enter") {
      const v = ref.current.value.trim();
      if (v) onConfirm(v);
      else onCancel();
    }
    if (e.key === "Escape") onCancel();
  };

  return (
    <div style={{ padding: `3px 8px 3px ${8 + indent}px` }}>
      <input
        ref={ref}
        defaultValue={initialValue}
        placeholder={placeholder}
        onKeyDown={handle}
        onBlur={onCancel}
        style={{
          width: "100%",
          background: "rgba(18, 15, 51, 0.9)",
          border: "1px solid #67e8f9",
          color: "#ffffff",
          fontSize: "12.5px",
          padding: "4px 8px",
          borderRadius: "6px",
          outline: "none",
          boxShadow: "0 0 0 2px rgba(103, 232, 249, 0.2)",
          fontFamily: "'Manrope', sans-serif",
          boxSizing: "border-box",
        }}
      />
    </div>
  );
}

// ─────────────────────────────────────────────
// Context Menu
// ─────────────────────────────────────────────
function ContextMenu({ x, y, items, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [onClose]);

  return (
    <div
      ref={ref}
      style={{
        position: "fixed",
        top: y,
        left: x,
        background: "linear-gradient(155deg, rgba(38, 28, 96, 0.96), rgba(18, 15, 51, 0.98))",
        backdropFilter: "blur(14px)",
        border: "1px solid rgba(185, 166, 255, 0.35)",
        borderRadius: "10px",
        zIndex: 9999,
        minWidth: "165px",
        boxShadow: "0 10px 28px rgba(8, 4, 24, 0.65), inset 0 1px 0 rgba(255,255,255,0.18)",
        padding: "5px",
      }}
    >
      {items.map((item, i) =>
        item === "---" ? (
          <div key={i} style={{ borderTop: "1px solid rgba(185, 166, 255, 0.2)", margin: "4px 6px" }} />
        ) : (
          <div
            key={i}
            onClick={() => { item.action(); onClose(); }}
            style={{
              padding: "6px 12px",
              cursor: "pointer",
              color: item.danger ? "#f472b6" : "#e4e0f7",
              fontSize: "12.5px",
              borderRadius: "6px",
              fontFamily: "'Manrope', sans-serif",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(167, 139, 250, 0.2)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            {item.label}
          </div>
        )
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// Single Tree Node
// ─────────────────────────────────────────────
function TreeNode({
  node,
  depth,
  activeFile,
  dirty,
  expandedSet,
  toggleExpand,
  onSelect,
  onCreateFile,
  onCreateFolder,
  onDelete,
  onRenameStart,
  onMove,
  inlineCreate,
  setInlineCreate,
  onInlineConfirm,
  renamingPath,
  onRenameConfirm,
  onRenameCancel,
}) {
  const [ctxMenu, setCtxMenu] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const isFolder = node.type === "folder";
  const isExpanded = expandedSet.has(node.path);
  const isActive = activeFile === node.path;
  const isRenaming = renamingPath === node.path;
  const indent = depth * 15;

  const openCtx = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCtxMenu({ x: e.clientX, y: e.clientY });
  };

  const folderCtxItems = [
    { label: "New File", action: () => { toggleExpand(node.path, true); onCreateFile(node.path); } },
    { label: "New Folder", action: () => { toggleExpand(node.path, true); onCreateFolder(node.path); } },
    { label: "Rename", action: () => onRenameStart(node.path) },
    "---",
    { label: "Delete Folder", danger: true, action: () => onDelete(node.path) },
  ];

  const fileCtxItems = [
    { label: "Rename", action: () => onRenameStart(node.path) },
    { label: "Delete File", danger: true, action: () => onDelete(node.path) },
  ];

  const handleDragStart = (e) => {
    e.stopPropagation();
    e.dataTransfer.setData("text/plain", node.path);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e) => {
    if (!isFolder) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.stopPropagation();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    if (!isFolder) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const sourcePath = e.dataTransfer.getData("text/plain");
    if (sourcePath && sourcePath !== node.path && !node.path.startsWith(sourcePath + "/")) {
      toggleExpand(node.path, true);
      onMove(sourcePath, node.path);
    }
  };

  return (
    <>
      {isRenaming ? (
        <InlineInput
          initialValue={node.name}
          placeholder="New name"
          indent={indent}
          onConfirm={(newName) => onRenameConfirm(node.path, newName)}
          onCancel={onRenameCancel}
        />
      ) : (
        <div
          draggable
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => {
            if (isFolder) toggleExpand(node.path);
            else onSelect(node.path);
          }}
          onContextMenu={openCtx}
          title={node.path}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            padding: `4px 8px 4px ${8 + indent}px`,
            margin: "1px 6px",
            borderRadius: "7px",
            cursor: "pointer",
            background: dragOver
              ? "rgba(103, 232, 249, 0.22)"
              : isActive
              ? "linear-gradient(90deg, rgba(99, 102, 241, 0.28), rgba(168, 85, 247, 0.16))"
              : "transparent",
            borderLeft: isActive ? "2px solid #67e8f9" : "2px solid transparent",
            outline: dragOver ? "1px dashed #67e8f9" : "none",
            userSelect: "none",
            transition: "background 0.12s ease",
            minHeight: "26px",
          }}
          onMouseEnter={(e) => {
            if (!isActive && !dragOver) e.currentTarget.style.background = "rgba(255, 255, 255, 0.07)";
          }}
          onMouseLeave={(e) => {
            if (!isActive && !dragOver) e.currentTarget.style.background = "transparent";
          }}
        >
          {isFolder ? (
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              style={{ flexShrink: 0, transition: "transform 0.15s", transform: isExpanded ? "rotate(90deg)" : "rotate(0deg)" }}
            >
              <path d="M4 2l4 4-4 4" stroke="#a78bfa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <span style={{ width: "12px", flexShrink: 0 }} />
          )}

          {isFolder ? (
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
              <path
                d="M1 3.5A1.5 1.5 0 012.5 2H6l1.5 1.5H13.5A1.5 1.5 0 0115 5v7a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 011 12V3.5z"
                fill={isExpanded ? "#c4b5fd" : "#a78bfa"}
              />
            </svg>
          ) : (
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0 }}>
              <rect x="1" y="0" width="12" height="14" rx="2" fill={fileColor(node.name)} opacity="0.9" />
            </svg>
          )}

          <span
            style={{
              flex: 1,
              fontSize: "12.5px",
              color: isActive ? "#ffffff" : "#d3cdec",
              fontWeight: isActive ? 600 : 400,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              fontFamily: "'Manrope', sans-serif",
            }}
          >
            {isActive && dirty ? <span style={{ color: "#f472b6", marginRight: "4px" }}>●</span> : null}
            {node.name}
          </span>

          <span className="tree-actions" style={{ display: "flex", gap: "2px", opacity: 0 }}>
            {isFolder && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpand(node.path, true);
                    onCreateFile(node.path);
                  }}
                  title="New File"
                  style={{ background: "transparent", border: "none", color: "#bdb8da", cursor: "pointer", padding: "1px 4px", borderRadius: "4px", fontSize: "13px" }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = "#fff"; e.currentTarget.style.background = "rgba(167,139,250,0.25)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = "#bdb8da"; e.currentTarget.style.background = "transparent"; }}
                >
                  +
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpand(node.path, true);
                    onCreateFolder(node.path);
                  }}
                  title="New Folder"
                  style={{ background: "transparent", border: "none", color: "#bdb8da", cursor: "pointer", padding: "1px 4px", borderRadius: "4px", fontSize: "11px" }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = "#fff"; e.currentTarget.style.background = "rgba(167,139,250,0.25)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = "#bdb8da"; e.currentTarget.style.background = "transparent"; }}
                >
                  📁
                </button>
              </>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRenameStart(node.path);
              }}
              title="Rename"
              style={{ background: "transparent", border: "none", color: "#bdb8da", cursor: "pointer", padding: "1px 4px", borderRadius: "4px", fontSize: "11px" }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "#67e8f9"; e.currentTarget.style.background = "rgba(103,232,249,0.18)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "#bdb8da"; e.currentTarget.style.background = "transparent"; }}
            >
              ✎
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(node.path);
              }}
              title="Delete"
              style={{ background: "transparent", border: "none", color: "#bdb8da", cursor: "pointer", padding: "1px 4px", borderRadius: "4px", fontSize: "11px" }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "#f472b6"; e.currentTarget.style.background = "rgba(244,114,182,0.2)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "#bdb8da"; e.currentTarget.style.background = "transparent"; }}
            >
              ✕
            </button>
          </span>
        </div>
      )}

      {isFolder && isExpanded && inlineCreate?.parentPath === node.path && (
        <InlineInput
          placeholder={inlineCreate.type === "file" ? "filename.js" : "folder-name"}
          indent={indent + 15}
          onConfirm={(name) => onInlineConfirm(node.path, name, inlineCreate.type)}
          onCancel={() => setInlineCreate(null)}
        />
      )}

      {isFolder && isExpanded && node.children?.length > 0 && (
        <div>
          {node.children.map((child) => (
            <TreeNode
              key={child.path}
              node={child}
              depth={depth + 1}
              activeFile={activeFile}
              dirty={dirty}
              expandedSet={expandedSet}
              toggleExpand={toggleExpand}
              onSelect={onSelect}
              onCreateFile={onCreateFile}
              onCreateFolder={onCreateFolder}
              onDelete={onDelete}
              onRenameStart={onRenameStart}
              onMove={onMove}
              inlineCreate={inlineCreate}
              setInlineCreate={setInlineCreate}
              onInlineConfirm={onInlineConfirm}
              renamingPath={renamingPath}
              onRenameConfirm={onRenameConfirm}
              onRenameCancel={onRenameCancel}
            />
          ))}
        </div>
      )}

      {ctxMenu && (
        <ContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          items={isFolder ? folderCtxItems : fileCtxItems}
          onClose={() => setCtxMenu(null)}
        />
      )}
    </>
  );
}

// ─────────────────────────────────────────────
// Main FileExplorer
// ─────────────────────────────────────────────
export default function FileExplorer({
  files,
  activeFile,
  dirty,
  onSelect,
  onCreate,
  onCreateFolder,
  onDelete,
  onRename,
}) {
  const [expandedSet, setExpandedSet] = useState(new Set([""]));
  const [inlineCreate, setInlineCreate] = useState(null);
  const [renamingPath, setRenamingPath] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [rootDragOver, setRootDragOver] = useState(false);

  const visibleFiles = useMemo(
    () => filterTree(files, searchQuery.trim()),
    [files, searchQuery]
  );

  const toggleExpand = (folderPath, forceOpen = false) => {
    setExpandedSet((prev) => {
      const next = new Set(prev);
      if (forceOpen || !next.has(folderPath)) next.add(folderPath);
      else next.delete(folderPath);
      return next;
    });
  };

  const collapseAll = () => setExpandedSet(new Set([""]));

  const handleInlineConfirm = (parentPath, name, type) => {
    const fullPath = parentPath ? `${parentPath}/${name}` : name;
    if (type === "file") onCreate(fullPath);
    else onCreateFolder(fullPath);
    setInlineCreate(null);
  };

  const handleRenameConfirm = (oldPath, newName) => {
    setRenamingPath(null);
    if (!onRename) return;
    const parts = oldPath.split("/");
    parts[parts.length - 1] = newName;
    const newPath = parts.join("/");
    if (newPath !== oldPath) onRename(oldPath, newPath);
  };

  const handleMove = (sourcePath, targetFolder) => {
    if (!onRename) return;
    const name = sourcePath.split("/").pop();
    const newPath = targetFolder ? `${targetFolder}/${name}` : name;
    if (newPath !== sourcePath) onRename(sourcePath, newPath);
  };

  return (
    <div
      style={{
        background: "transparent",
        color: "#e4e0f7",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        fontFamily: "'Manrope', system-ui, sans-serif",
        fontSize: "13px",
        userSelect: "none",
        overflowY: "auto",
      }}
    >
      <style>{`
        div:hover > span.tree-actions { opacity: 1 !important; }
      `}</style>

      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 12px 8px",
          fontFamily: "'Sora', sans-serif",
          fontSize: "11px",
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.9px",
          color: "#d3cdec",
          borderBottom: "1px solid rgba(185, 166, 255, 0.2)",
          flexShrink: 0,
        }}
      >
        <span>Explorer</span>
        <div style={{ display: "flex", gap: "3px" }}>
          <button
            onClick={() => setInlineCreate({ parentPath: "", type: "file" })}
            title="New File"
            style={{ background: "transparent", border: "none", color: "#cbc6e6", cursor: "pointer", padding: "2px 5px", borderRadius: "5px", fontSize: "14px" }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "#fff"; e.currentTarget.style.background = "rgba(167,139,250,0.25)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "#cbc6e6"; e.currentTarget.style.background = "transparent"; }}
          >
            +
          </button>
          <button
            onClick={() => setInlineCreate({ parentPath: "", type: "folder" })}
            title="New Folder"
            style={{ background: "transparent", border: "none", color: "#cbc6e6", cursor: "pointer", padding: "2px 5px", borderRadius: "5px", fontSize: "12px" }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "#fff"; e.currentTarget.style.background = "rgba(167,139,250,0.25)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "#cbc6e6"; e.currentTarget.style.background = "transparent"; }}
          >
            📁
          </button>
          <button
            onClick={collapseAll}
            title="Collapse All Folders"
            style={{ background: "transparent", border: "none", color: "#cbc6e6", cursor: "pointer", padding: "2px 5px", borderRadius: "5px", fontSize: "11px" }}
            onMouseEnter={(e) => { e.currentTarget.style.color = "#67e8f9"; e.currentTarget.style.background = "rgba(103,232,249,0.16)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "#cbc6e6"; e.currentTarget.style.background = "transparent"; }}
          >
            ⊟
          </button>
        </div>
      </div>

      {/* Filter Input */}
      <div style={{ padding: "8px 10px 4px", flexShrink: 0 }}>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter files..."
          style={{
            width: "100%",
            height: "28px",
            padding: "0 9px",
            borderRadius: "7px",
            border: "1px solid rgba(185, 166, 255, 0.25)",
            background: "rgba(18, 15, 51, 0.55)",
            color: "#ffffff",
            fontSize: "12px",
            outline: "none",
            boxSizing: "border-box",
          }}
        />
      </div>

      {/* Root-level inline creation */}
      {inlineCreate?.parentPath === "" && (
        <InlineInput
          placeholder={inlineCreate.type === "file" ? "filename.js" : "folder-name"}
          indent={0}
          onConfirm={(name) => handleInlineConfirm("", name, inlineCreate.type)}
          onCancel={() => setInlineCreate(null)}
        />
      )}

      {/* Tree (drop here to move to root) */}
      <div
        style={{
          flex: 1,
          paddingTop: "4px",
          paddingBottom: "10px",
          outline: rootDragOver ? "1px dashed rgba(103, 232, 249, 0.5)" : "none",
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setRootDragOver(true);
        }}
        onDragLeave={() => setRootDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setRootDragOver(false);
          const sourcePath = e.dataTransfer.getData("text/plain");
          if (sourcePath && sourcePath.includes("/")) {
            handleMove(sourcePath, "");
          }
        }}
      >
        {visibleFiles.length === 0 ? (
          <div style={{ padding: "18px 14px", color: "#9e96c8", fontSize: "12px", textAlign: "center" }}>
            {searchQuery ? "No matching files." : <>No files yet.<br />Click + to create one.</>}
          </div>
        ) : (
          visibleFiles.map((node) => (
            <TreeNode
              key={node.path}
              node={node}
              depth={0}
              activeFile={activeFile}
              dirty={dirty}
              expandedSet={expandedSet}
              toggleExpand={toggleExpand}
              onSelect={onSelect}
              onCreateFile={(parentPath) => setInlineCreate({ parentPath, type: "file" })}
              onCreateFolder={(parentPath) => setInlineCreate({ parentPath, type: "folder" })}
              onDelete={onDelete}
              onRenameStart={(p) => setRenamingPath(p)}
              onMove={handleMove}
              inlineCreate={inlineCreate}
              setInlineCreate={setInlineCreate}
              onInlineConfirm={handleInlineConfirm}
              renamingPath={renamingPath}
              onRenameConfirm={handleRenameConfirm}
              onRenameCancel={() => setRenamingPath(null)}
            />
          ))
        )}
      </div>
    </div>
  );
}
