import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import socket from "../socket/socket";
import "./RoomForm.css";

export default function RoomForm() {
  const navigate = useNavigate();

  const [mode, setMode] = useState("");
  const [roomId, setRoomId] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");

  const bgRef = useRef(null);
  const wrapRef = useRef(null);
  const stageRef = useRef(null);
  const arcsRef = useRef(null);
  const artRef = useRef(null);
  const cardRef = useRef(null);

  useEffect(() => {
    const handleJoined = ({ roomId: serverRoomId }) => {
      localStorage.setItem("roomId", roomId);
      localStorage.setItem("username", username);
      localStorage.setItem("password", password);

      navigate(`/editor/${serverRoomId || roomId}`);
    };

    const handleError = (msg) => setError(msg);

    socket.on("joined", handleJoined);
    socket.on("error", handleError);

    return () => {
      socket.off("joined", handleJoined);
      socket.off("error", handleError);
    };
  }, [navigate, roomId, username, password]);

  const generateId = () =>
    setRoomId(Math.random().toString(36).substring(2, 9).toUpperCase());

  const submit = () => {
    if (!username.trim()) {
      setError("Please enter a username");
      return;
    }
    if (!roomId.trim()) {
      setError("Please enter a Room ID");
      return;
    }

    socket.emit(mode === "create" ? "create-room" : "join-room", {
      roomId,
      password,
      username,
    });
  };

  useEffect(() => {
    const NS = "http://www.w3.org/2000/svg";
    const art = artRef.current;
    const arcs = arcsRef.current;
    const S = stageRef.current;
    const W = wrapRef.current;
    const cv = bgRef.current;
    const card = cardRef.current;
    if (!art || !arcs || !S || !W || !cv || !card) return;

    art.innerHTML = "";
    arcs.innerHTML = "";

    const c = cv.getContext("2d");
    const still = false;
    const on = true;
    let time = 0;
    let last = -1;
    let sx = 0;
    let sy = 0;
    let disposed = false;
    let bgRaf = 0;
    let tickRaf = 0;

    function el(t, a, p = art) {
      const e = document.createElementNS(NS, t);
      for (const k in a) e.setAttribute(k, a[k]);
      p.appendChild(e);
      return e;
    }

    const poly = (p, fill, g, s = "#c4b5fd66") =>
      el("polygon", { points: p.join(" "), fill, stroke: s }, g);

    const G = [];
    const group = (d, p = art) => {
      const g = el("g", {}, p);
      G.push(g);
      if (d != null) {
        g.setAttribute("class", "fl");
        g.style.animationDelay = -d + "s";
      }
      return g;
    };

    function slab(x, y, w, h, d, g, top = "url(#top)") {
      poly(
        [
          [x - w / 2, y],
          [x, y + h / 2],
          [x, y + h / 2 + d],
          [x - w / 2, y + d],
        ],
        "#5145cd",
        g
      );
      poly(
        [
          [x + w / 2, y],
          [x, y + h / 2],
          [x, y + h / 2 + d],
          [x + w / 2, y + d],
        ],
        "#2c2283",
        g
      );
      poly(
        [
          [x, y - h / 2],
          [x + w / 2, y],
          [x, y + h / 2],
          [x - w / 2, y],
        ],
        top,
        g
      );
    }

    function panel(x, y, w, h, k, g) {
      const p = el("g", { transform: `matrix(1,${k},0,1,${x},${y})` }, g);
      el(
        "rect",
        {
          width: w,
          height: h,
          rx: 4,
          fill: "#1d1650",
          stroke: "#b4a0ff",
          "stroke-width": 2.5,
        },
        p
      );
      const cols = ["#7dd3fc", "#f0abfc", "#a78bfa", "#fdba74"];
      for (let i = 0; i < (h - 10) / 8; i++) {
        const a = 8 + (i % 3) * 6;
        el(
          "path",
          {
            d: `M${a} ${9 + i * 8}h${Math.max(
              8,
              (w - a - 8) * (0.4 + ((i * 37) % 60) / 100)
            )}`,
            stroke: cols[i % 4],
            "stroke-width": 2,
            class: "code",
          },
          p
        ).style.animationDelay = -i * 0.4 + "s";
      }
    }

    function text(x, y, t, s, f, g) {
      el(
        "text",
        {
          x,
          y,
          fill: f,
          "font-size": s,
          "font-weight": 700,
          "text-anchor": "middle",
          "font-family": "Manrope,sans-serif",
        },
        g
      ).textContent = t;
    }

    el("defs", {}).innerHTML =
      '<linearGradient id="top" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ddd0ff"/><stop offset=".55" stop-color="#9d7cf8"/><stop offset="1" stop-color="#5a4ad8"/></linearGradient><radialGradient id="glow"><stop stop-color="#fff"/><stop offset=".3" stop-color="#67e8f9"/><stop offset="1" stop-color="#67e8f900"/></radialGradient>';

    // Pipes with travelling packets
    [
      "M620 230L655 250Q672 262 652 273L630 286Q618 295 636 304L690 332",
      "M842 255L800 278Q784 288 797 298Q808 308 790 317L752 338",
      "M545 440L590 464Q604 472 620 463L680 427",
      "M918 355L882 335Q866 327 850 336L808 360",
      "M660 540L698 520Q712 512 712 494V420",
      "M852 522L766 472Q750 462 750 444V415",
      "M668 603L715 630Q730 638 746 630L805 598",
      "M520 282L630 335",
    ].forEach((d, i) => {
      const thin = i > 5;
      if (!thin) {
        el("path", {
          d,
          fill: "none",
          stroke: "#4a37a8",
          "stroke-width": 22,
          transform: "translate(0 6)",
        });
        el("path", { d, fill: "none", stroke: "#a794f5", "stroke-width": 18 });
        el("path", { d, fill: "none", stroke: "#5b46c4", "stroke-width": 8 });
      }
      el("path", {
        d,
        fill: "none",
        stroke: thin ? "#67e8f9" : "#a5f3fc",
        "stroke-width": thin ? 1.5 : 3,
        class: "flow",
      });
    });

    // Servers
    let g = group(1);
    slab(588, 205, 156, 84, 14, g);
    panel(630, 120, 48, 52, 0.5, g);
    [
      [545, 160],
      [572, 142],
      [600, 128],
    ].forEach(([x, y], i) => {
      for (let j = 2; j >= 0; j--) {
        slab(x, y + j * 17, 38, 20, 12, g);
        el(
          "circle",
          {
            cx: x - 9,
            cy: y + j * 17 + 12,
            r: 2,
            fill: "#67e8f9",
            class: "pulse",
          },
          g
        ).style.animationDelay = -(i + j) * 0.3 + "s";
      }
    });
    slab(590, 205, 44, 24, 8, g);
    slab(626, 187, 38, 22, 8, g);

    // Video-call laptop
    g = group(2);
    slab(860, 236, 156, 86, 14, g);
    panel(852, 143, 68, 70, 0.55, g);
    slab(852, 229, 104, 56, 6, g, "#8f7be8");
    el("circle", { cx: 874, cy: 184, r: 9, fill: "#7dd3fc" }, g);
    el("circle", { cx: 902, cy: 205, r: 8, fill: "#fdba74" }, g);
    [
      [798, 132, 42, 0.45],
      [873, 125, 24, 0.3],
      [908, 128, 44, 0.4],
      [782, 165, 42, 0.4],
    ].forEach(([x, y, w, k], i) => {
      const b = group(i * 1.1);
      panel(x, y, w, 26, k, b);
    });

    // Left disc
    g = group(3);
    slab(520, 412, 124, 70, 18, g);
    for (let i = 0; i < 3; i++) {
      el(
        "ellipse",
        {
          cx: 520,
          cy: 408 - i * 5,
          rx: 38 - i * 10,
          ry: 19 - i * 5,
          fill: "#4c36b0",
          stroke: i % 2 ? "#67e8f9" : "#ddd6fe",
          "stroke-width": 3,
        },
        g
      );
    }
    [
      [484, 386],
      [522, 365],
      [562, 384],
      [494, 424],
    ].forEach(([x, y], i) => {
      const b = group(i);
      slab(x, y + 8, 26, 14, 6, b);
      panel(x - 9, y - 14, 18, 18, i % 2 ? 0.4 : -0.4, b);
    });

    // Ring
    g = group(1.5);
    slab(920, 385, 52, 28, 10, g, "#7a63dd");
    for (let i = 0; i < 3; i++) {
      el(
        "ellipse",
        {
          cx: 922,
          cy: 374 - i * 9,
          rx: 24,
          ry: 11,
          fill: "none",
          stroke: "#67e8f9",
          "stroke-width": 2,
          class: "pulse",
        },
        g
      ).style.animationDelay = -i * 0.5 + "s";
    }

    // Bottom laptops
    g = group(2.5);
    slab(638, 565, 148, 82, 14, g);
    panel(562, 520, 42, 46, 0.5, g);
    panel(611, 484, 76, 86, 0.5, g);
    panel(659, 470, 50, 32, 0.45, g);
    panel(616, 558, 34, 32, 0.5, g);
    slab(658, 570, 70, 36, 5, g, "#8f7be8");

    g = group(0.5);
    slab(872, 552, 166, 94, 14, g);
    panel(806, 505, 100, 80, -0.55, g);
    slab(862, 546, 108, 60, 7, g, "#8f7be8");
    for (let r = -2; r < 3; r++) {
      for (let col = -3; col < 4; col++) {
        slab(
          862 + col * 11 - r * 7,
          546 + col * 4.5 + r * 6,
          9,
          5,
          1,
          g,
          "#4c36b0"
        );
      }
    }
    [
      ["Py", 922, 470, "#3776ab"],
      ["JS", 945, 485, "#d9a91a"],
      ["Rs", 922, 498, "#c2603a"],
      ["Go", 945, 512, "#0891b2"],
    ].forEach(([t, x, y, f], i) => {
      const b = group(i * 0.7);
      el("rect", { x: x - 10, y: y - 13, width: 20, height: 24, rx: 4, fill: f }, b);
      text(x, y + 3, t, 10, "#fff", b);
    });

    // Central gear hub
    const gear = (dy, ph = 0) =>
      Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * 6.283 + ph;
        const r = i % 6 < 3 ? 125 : 108;
        return [
          (722 + Math.cos(a) * r).toFixed(1),
          (362 + dy + Math.sin(a) * r * 0.56).toFixed(1),
        ];
      });
    g = group(0);
    for (let d = 30; d > 0; d -= 3) poly(gear(d), "#4a37a8", g, "none");
    poly(gear(0), "url(#top)", g, "#e9e3ff");
    slab(722, 358, 170, 96, 7, g, "#8a74e0");
    el(
      "ellipse",
      {
        cx: 720,
        cy: 315,
        rx: 38,
        ry: 21,
        fill: "#4c36b0",
        stroke: "#e9e3ff",
        "stroke-width": 5,
      },
      g
    );
    el(
      "ellipse",
      { cx: 720, cy: 313, rx: 28, ry: 15, fill: "url(#glow)", class: "pulse" },
      g
    );
    el(
      "polygon",
      { points: "682,235 758,235 738,312 702,312", fill: "#7c9cff30" },
      g
    );
    [
      [652, 356],
      [672, 344],
    ].forEach(([x, y]) => {
      el(
        "path",
        {
          d: `M${x} ${y}q2-28 22-32`,
          fill: "none",
          stroke: "#ddd6fe",
          "stroke-width": 6,
          "stroke-linecap": "round",
        },
        g
      );
      el("circle", { cx: x + 22, cy: y - 32, r: 6, fill: "#c084fc" }, g);
    });
    for (let i = 0; i < 4; i++) {
      el(
        "path",
        {
          d: `M${742 + i * 14} ${345 + i * 7}l26-14`,
          stroke: "#312283",
          "stroke-width": 6,
          "stroke-linecap": "round",
        },
        g
      );
      el(
        "circle",
        {
          cx: 748 + i * 14,
          cy: 342 + i * 7,
          r: 4,
          fill: "#67e8f9",
          class: "pulse",
        },
        g
      ).style.animationDelay = -i * 0.4 + "s";
    }
    for (let i = 0; i < 4; i++) {
      slab(668 + i * 14, 368 + i * 7, 13, 8, 3, g, "#a5f3fc");
    }
    poly(
      [
        [690, 377],
        [752, 377],
        [721, 398],
      ],
      "#35248c",
      g
    );
    text(721, 388, "∞", 20, "#fff", g);
    text(720, 280, "</>", 40, "#a5b4ff", group(1));
    for (let i = 0; i < 14; i++) {
      const b = group(i * 0.6);
      slab(
        470 + ((i * 173) % 490),
        260 + ((i * 97) % 370),
        8 + (i % 3) * 4,
        5 + (i % 3) * 2,
        3,
        b,
        i % 3 ? "#a78bfa" : "#fb923c"
      );
    }
    panel(70, 575, 58, 58, -0.2, group(2));
    g = G[0];
    g.setAttribute("transform", "translate(0 -18)");

    // Glowing background arcs
    [
      "M-20 45C60 130 260 125 385 -5",
      "M1155 -10a250 250 0 0 0 295 265",
      "M1065 -10C1090 230 1260 330 1450 325",
      "M-10 560C110 540 165 620 180 705",
    ].forEach((d, i) => {
      el("path", { d, opacity: 0.6 }, arcs);
      el(
        "path",
        {
          d,
          stroke: "#f0abfc",
          "stroke-width": 3,
          pathLength: 100,
          "stroke-dasharray": "12 88",
        },
        arcs
      ).animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], {
        duration: still ? 0 : 5000 + i * 900,
        iterations: still ? 1 : Infinity,
      });
    });

    // Orbit rings around the hub
    [
      [190, 108, "#a5b4ff66"],
      [235, 138, "#67e8f940"],
    ].forEach(([rx, ry, col], i) => {
      const o = el("ellipse", {
        cx: 722,
        cy: 372,
        rx,
        ry,
        fill: "none",
        stroke: col,
        class: "flow",
      });
      art.insertBefore(o, art.children[1]);
      const d = el("circle", { r: 4, fill: "url(#glow)" });
      el(
        "animateMotion",
        {
          path: `M${722 - rx} 372a${rx} ${ry} 0 1 ${i} ${rx * 2} 0a${rx} ${ry} 0 1 ${i} ${-rx * 2} 0`,
          dur: 7 + i * 4 + "s",
          repeatCount: "indefinite",
        },
        d
      );
    });

    // Fit to screen
    let w = window.innerWidth;
    let h = window.innerHeight;
    let mx = 0;
    let my = 0;

    function fit() {
      const m = window.innerWidth <= 800;
      w = window.innerWidth;
      h = window.innerHeight;
      art.setAttribute("viewBox", m ? "450 100 510 560" : "-60 0 1440 698");
      if (m) {
        W.style.height = "";
        S.style.transform = "";
        S.style.top = "";
        S.style.left = "";
      } else {
        const k = Math.min(w / 1440, h / 698);
        S.style.transform = `scale(${k})`;
        W.style.height = h + "px";
        S.style.top = (h - 698 * k) / 2 + "px";
        S.style.left = (w - 1440 * k) / 2 + "px";
      }
      const r = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = w * r;
      cv.height = h * r;
      c.setTransform(r, 0, 0, r, 0, 0);
    }

    const onPointerMove = (e) => {
      mx = e.clientX / w - 0.5;
      my = e.clientY / h - 0.5;
    };

    window.addEventListener("resize", fit);
    window.addEventListener("pointermove", onPointerMove);
    fit();

    // Floating code snippets, stack chips and symbols
    const chips = [
      ["const room = await join(id)", 0.32, 0.07, 0.9],
      ['socket.emit("sync", doc)', 0.67, 0.06, 0.6],
      ['<Editor lang="tsx" />', 0.06, 0.14, 0.5],
      ["git push origin main", 0.93, 0.91, 0.9],
      ["npm run dev", 0.05, 0.91, 0.8],
      ["await peer.connect()", 0.32, 0.92, 0.7],
      ["● React", 0.94, 0.16, 0.8],
      ["● TypeScript", 0.66, 0.92, 0.6],
      ["● Node.js", 0.04, 0.48, 0.6],
      ["● WebSocket", 0.95, 0.75, 0.5],
    ];
    const dots = {
      React: "#67e8f9",
      TypeScript: "#60a5fa",
      "Node.js": "#86efac",
      WebSocket: "#fbbf24",
    };

    function sprite(s) {
      const o = document.createElement("canvas");
      const k = o.getContext("2d");
      const f = '500 13px "JetBrains Mono",monospace';
      k.font = f;
      const width = Math.ceil(k.measureText(s).width) + 28;
      o.width = width * 2;
      o.height = 72;
      k.scale(2, 2);
      k.font = f;
      k.textBaseline = "middle";
      k.fillStyle = "rgba(40,28,100,.82)";
      k.strokeStyle = "rgba(167,139,250,.5)";
      k.beginPath();
      if (k.roundRect) {
        k.roundRect(1, 1, width - 2, 34, 9);
      } else {
        k.rect(1, 1, width - 2, 34);
      }
      k.fill();
      k.stroke();
      let x = 14;
      const tokens = s.match(/"[^"]*"|[\w.]+|./g) || [];
      for (const m of tokens) {
        k.fillStyle =
          m === "●"
            ? dots[s.slice(2)]
            : /^(const|await|git|npm)$/.test(m)
            ? "#f0abfc"
            : m[0] === '"'
            ? "#86efac"
            : s[s.indexOf(m) + m.length] === "("
            ? "#67e8f9"
            : "#e4deff";
        k.fillText(m, x, 19);
        x += k.measureText(m).width;
      }
      return o;
    }

    document.fonts
      .load('500 13px "JetBrains Mono"')
      .finally(() => {
        if (!disposed) chips.forEach((q) => (q[4] = sprite(q[0])));
      });

    function deco(t) {
      c.globalCompositeOperation = "source-over";
      chips.forEach(([, x, y, z, o], i) => {
        if (!o) return;
        const width = o.width / 2;
        const X = Math.max(8, Math.min(w - width - 8, x * w - width / 2));
        c.globalAlpha = 0.35 + z * 0.5;
        c.drawImage(
          o,
          X - sx * z * 40 + Math.sin(t * 0.5 + i) * 7,
          y * h - sy * z * 30 + Math.sin(t * 0.8 + i * 2) * 10,
          width,
          36
        );
      });
      c.globalAlpha = 1;
      ["{ }", "</>", "=>", ";", "( )", "#", "&&", "[ ]", "++"].forEach(
        (glyph, i) => {
          const z = 0.4 + (i % 3) * 0.3;
          const y = (((1.1 - t * 0.018 * z - i * 0.137) % 1.2) + 1.2) % 1.2 - 0.1;
          c.font = `500 ${10 + z * 12}px "JetBrains Mono",monospace`;
          c.fillStyle = `rgba(190,175,255,${0.12 + z * 0.22})`;
          c.fillText(
            glyph,
            ((i * 0.233 + 0.08) % 1) * w -
              sx * z * 45 +
              Math.sin(t * 0.7 + i) * 14,
            y * h - sy * z * 35
          );
        }
      );
      c.globalCompositeOperation = "lighter";
    }

    // Nebula, stars, waves, meteors
    const stars = Array.from({ length: 170 }, () => [
      Math.random(),
      Math.random(),
      Math.random() * 1.5 + 0.3,
      Math.random() * 6,
    ]);
    const blobs = [
      [0.75, 0.3, "124,58,237"],
      [0.62, 0.8, "79,70,229"],
      [0.2, 0.15, "59,48,180"],
      [0.9, 0.55, "192,80,220"],
    ].map(([x, y, col]) => {
      const o = document.createElement("canvas");
      o.width = o.height = 256;
      const k = o.getContext("2d");
      const q = k.createRadialGradient(128, 128, 0, 128, 128, 128);
      q.addColorStop(0, `rgba(${col},.22)`);
      q.addColorStop(1, `rgba(${col},0)`);
      k.fillStyle = q;
      k.fillRect(0, 0, 256, 256);
      return [x, y, o];
    });

    let prevD = 0;
    function draw(ms) {
      if (disposed) return;
      const t = ms / 1000;
      const ea = 1 - Math.exp(-Math.min(t - prevD, 0.1) * 5);
      prevD = t;
      c.clearRect(0, 0, w, h);
      c.globalCompositeOperation = "lighter";

      blobs.forEach(([x, y, o], i) => {
        const R = w * 0.28;
        c.drawImage(
          o,
          (x + Math.sin(t * 0.17 + i * 2) * 0.08 + sx * 0.02) * w - R,
          (y + Math.cos(t * 0.13 + i) * 0.09 + sy * 0.02) * h - R,
          R * 2,
          R * 2
        );
      });

      stars.forEach(([x, y, r, p]) => {
        c.fillStyle = `rgba(220,210,255,${
          0.25 + 0.65 * Math.abs(Math.sin(t * 1.3 + p))
        })`;
        c.beginPath();
        c.arc(
          x * w - sx * r * 14,
          ((((y - t * 0.006 * r) % 1) + 1) % 1) * h - sy * r * 14,
          r,
          0,
          7
        );
        c.fill();
      });

      deco(t);

      for (let j = 0; j < 7; j++) {
        c.strokeStyle = `rgba(150,110,255,${0.05 + j * 0.012})`;
        c.beginPath();
        for (let x = 0; x <= w + 20; x += 20) {
          const y =
            h * 0.82 +
            j * 13 +
            Math.sin(x * 0.006 + t * 0.8 + j * 0.35) * 34 +
            Math.sin(x * 0.002 - t * 0.4) * 30;
          if (x) c.lineTo(x, y);
          else c.moveTo(x, y);
        }
        c.stroke();
      }

      for (let i = 0; i < 2; i++) {
        const p = (t / 4 + i * 0.5) % 1;
        if (p < 0.3) {
          const X = w * (0.35 + i * 0.45) + p * 900;
          const Y = h * 0.05 + i * 90 + p * 400;
          const q = c.createLinearGradient(X, Y, X - 110, Y - 49);
          q.addColorStop(0, "#fff");
          q.addColorStop(1, "#fff0");
          c.strokeStyle = q;
          c.beginPath();
          c.moveTo(X, Y);
          c.lineTo(X - 110, Y - 49);
          c.stroke();
        }
      }

      const dx = (mx - sx) * ea;
      const dy = (my - sy) * ea;
      sx += dx;
      sy += dy;
      if (window.innerWidth > 800 && Math.abs(dx) + Math.abs(dy) > 0.0001) {
        art.style.transform = `perspective(1300px) rotateY(${
          sx * 7
        }deg) rotateX(${-sy * 6}deg) translate3d(${-sx * 12}px,${
          -sy * 8
        }px,0)`;
        arcs.style.transform = `translate3d(${sx * 22}px,${sy * 16}px,0)`;
        card.style.transform = `perspective(900px) rotateY(${
          sx * 6
        }deg) rotateX(${-sy * 5}deg)`;
      }

      if (!still) bgRaf = requestAnimationFrame(draw);
    }
    bgRaf = requestAnimationFrame(draw);

    const ease = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p));

    // B-roll sync story: type, send, process, broadcast
    const P = [...art.querySelectorAll("path.flow")].slice(0, 6);
    const N = [0, 1, 6, 11, 12, 13].map((i) => G[i]);
    const C = [
      [588, 170],
      [862, 178],
      [520, 400],
      [922, 360],
      [608, 510],
      [858, 488],
    ];
    const who = [
      ["Asha", "#f472b6"],
      ["Leo", "#38bdf8"],
      ["Mei", "#fbbf24"],
    ];
    const snip = [
      "const room = join()",
      'socket.emit("edit")',
      "doc.apply(change)",
      "cursor.move(12, 4)",
      'git commit -m "fix"',
      "await peers.ready",
    ];
    const gp = [...G[18].querySelectorAll("polygon")].slice(0, 11);

    G.forEach((n, i) =>
      n.animate(
        [
          { opacity: 0, transform: "translateY(60px)" },
          { opacity: 1, transform: "none" },
        ],
        {
          duration: 800,
          delay: i < 18 ? 250 + i * 80 : 100,
          easing: "cubic-bezier(.2,1.4,.4,1)",
          fill: "backwards",
        }
      )
    );
    art
      .querySelectorAll(":scope>path")
      .forEach((p) =>
        p.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 900,
          delay: 900,
          fill: "backwards",
        })
      );

    const fx = el("g", {});
    const dotsFx = P.map(() =>
      Array.from({ length: 7 }, (_, i) =>
        el(
          "circle",
          { r: 11 - i * 1.4, fill: i ? "#67e8f9" : "url(#glow)", opacity: 0 },
          fx
        )
      )
    );
    const chip = el("g", { opacity: 0 }, fx);
    el(
      "rect",
      {
        x: -66,
        y: -32,
        width: 132,
        height: 21,
        rx: 6,
        fill: "#120f33",
        stroke: "#67e8f9",
      },
      chip
    );
    const ct = el(
      "text",
      {
        y: -18,
        "text-anchor": "middle",
        "font-size": 10,
        "font-family": "monospace",
        fill: "#a5f3fc",
      },
      chip
    );

    const curs = [
      [600, 515],
      [855, 480],
      [885, 185],
    ].map(([x, y], i) => {
      const k = el("g", {}, fx);
      el("path", { d: "M0 0l4 15 3-6 7-2z", fill: who[i][1], stroke: "#fff" }, k);
      el(
        "rect",
        { x: 9, y: 12, width: 34, height: 15, rx: 4, fill: who[i][1] },
        k
      );
      text(26, 23, who[i][0], 9, "#120f33", k);
      return [k, x, y];
    });

    const type = (n) =>
      n.querySelectorAll(".code").forEach((p, i) =>
        p.animate([{ strokeDashoffset: 70 }, { strokeDashoffset: 0 }], {
          duration: 350,
          delay: (i % 9) * 80,
          fill: "backwards",
        })
      );

    const pop = (n, frames, ms, delay = 0) => {
      n.style.transformBox = "fill-box";
      n.style.transformOrigin = "center";
      n.animate(frames, {
        duration: ms,
        delay,
        easing: "ease-out",
        fill: "both",
      }).onfinish = () => n.remove();
    };

    const ripple = (x, y, col, delay = 0) =>
      pop(
        el(
          "ellipse",
          {
            cx: x,
            cy: y,
            rx: 12,
            ry: 7,
            fill: "none",
            stroke: col,
            "stroke-width": 2.5,
            "vector-effect": "non-scaling-stroke",
          },
          fx
        ),
        [
          { scale: 1, opacity: 1 },
          { scale: 8, opacity: 0 },
        ],
        900,
        delay
      );

    const badge = ([x, y]) => {
      const b = el("g", {}, fx);
      el("circle", { cx: x, cy: y - 45, r: 11, fill: "#34d399" }, b);
      text(x, y - 41, "✓", 13, "#06281c", b);
      pop(
        b,
        [
          { scale: 0, opacity: 0 },
          { scale: 1.2, opacity: 1, offset: 0.2 },
          { scale: 1, opacity: 1, offset: 0.8 },
          { scale: 1, opacity: 0 },
        ],
        1000
      );
    };

    const pts = P.map((p) => {
      const L = p.getTotalLength();
      return Array.from({ length: 241 }, (_, k) =>
        p.getPointAtLength((L * k) / 240)
      );
    });

    const comet = (i, p, out) => {
      let head;
      dotsFx[i].forEach((d, k) => {
        const q = p - k * 0.04;
        const active = p < 1 && q > 0;
        d.setAttribute("opacity", active ? 1 - k / 7 : 0);
        if (active) {
          const z = pts[i][Math.round((out ? 1 - q : q) * 240)];
          d.setAttribute("cx", z.x);
          d.setAttribute("cy", z.y);
          if (!k) head = z;
        }
      });
      return head;
    };

    let prev;
    let step = 0;
    let spin = 0;
    const tick = (ms) => {
      if (disposed) return;
      const dt = Math.min((ms - (prev ?? ms)) / 1000, 0.1);
      prev = ms;
      tickRaf = requestAnimationFrame(tick);
      if (on) time += dt;
      const t = time - 1.4;
      curs.forEach(([k, x, y], i) =>
        k.setAttribute(
          "transform",
          `translate(${x + Math.sin(time * 1.1 + i * 2) * 24} ${
            y + Math.sin(time * 1.6 + i) * 13
          })`
        )
      );
      if (!on) return;
      const n = Math.floor(t / 4.4);
      const u = t - n * 4.4;
      const s = [1, 4, 0, 5, 2, 3][((n % 6) + 6) % 6];
      spin += dt * (t > 0 && u > 2 && u < 3.3 ? 1.5 : 0.18);
      gp.forEach((p, i) =>
        p.setAttribute("points", gear(i < 10 ? 30 - i * 3 : 0, spin).join(" "))
      );
      if (t < 0) return;
      if (n !== last) {
        last = n;
        step = 0;
        const [, col] = who[n % 3];
        type(N[s]);
        ripple(...C[s], col);
        ct.textContent = snip[n % 6];
      }
      let head;
      P.forEach((_, i) => {
        if (i === s) head = comet(i, ease((u - 0.9) / 1.2), false);
        else comet(i, ease((u - 2.2) / 1.1), true);
      });
      chip.setAttribute("opacity", head ? 1 : 0);
      if (head) chip.setAttribute("transform", `translate(${head.x} ${head.y})`);
      if (step < 1 && u > 2.1) {
        step = 1;
        ripple(722, 345, "#67e8f9");
        ripple(722, 345, "#c084fc", 220);
      }
      if (step < 2 && u > 3.3) {
        step = 2;
        N.forEach((m, i) => {
          if (i !== s) {
            type(m);
            badge(C[i]);
          }
        });
      }
    };
    tickRaf = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(bgRaf);
      cancelAnimationFrame(tickRaf);
      window.removeEventListener("resize", fit);
      window.removeEventListener("pointermove", onPointerMove);
      art.innerHTML = "";
      arcs.innerHTML = "";
    };
  }, []);

  return (
    <div className="paircode-root">
      <canvas id="bg" ref={bgRef} />
      <div id="wrap" ref={wrapRef}>
        <main id="s" ref={stageRef}>
          <svg
            className="arcs"
            ref={arcsRef}
            viewBox="0 0 1440 698"
            fill="none"
            stroke="#8e6cff"
            strokeWidth="1.3"
          />
          <svg id="art" ref={artRef} viewBox="0 0 1440 698" />

          <div
            className="a logo"
            style={{ left: "172px", top: "25px" }}
          >
            <span style={{ color: "#b58cff", fontSize: "24px" }}>&lt;/&gt;</span>{" "}
            PairCode
          </div>

          <div className="a" style={{ left: "172px", top: "112px" }}>
            <span
              className="pill g"
              style={{
                fontSize: "14px",
                padding: "8px 16px",
                fontWeight: 600,
                letterSpacing: "0.2px",
              }}
            >
              ★ Developer-first pair programming
            </span>
          </div>

          <h1 className="a" style={{ left: "172px", top: "162px", width: "520px" }}>
            Code together,<span>anywhere in the world.</span>
          </h1>

          <p
            className="a"
            style={{
              left: "172px",
              top: "270px",
              width: "445px",
              fontSize: "14.5px",
              lineHeight: "22px",
              color: "#d6d1f0",
            }}
          >
            The developer-first platform for real-time pair programming,
            technical interviews, and collaborative debugging.
          </p>

          <div className="a g f" id="features" style={{ top: "344px" }}>
            <i style={{ background: "linear-gradient(135deg,#ffb067,#e0568a)" }}>
              ⚡
            </i>
            <b>Low Latency</b>
            <small>Sub-50ms sync speed across continents.</small>
          </div>

          <div className="a g f f-2" style={{ top: "426px" }}>
            <i style={{ background: "linear-gradient(135deg,#6d8bff,#5b3fd9)" }}>
              🔒
            </i>
            <b>End-to-End</b>
            <small>Your code is never stored on our servers.</small>
          </div>

          <div className="a g f f-3" style={{ top: "508px" }}>
            <i style={{ background: "linear-gradient(135deg,#c07bff,#7c3aed)" }}>
              &lt;/&gt;
            </i>
            <b>Multi-Language</b>
            <small>Syntax highlighting for 50+ languages.</small>
          </div>

          <div
            ref={cardRef}
            className="a g card"
            style={{
              left: mode ? "980px" : "995px",
              top: mode ? "118px" : "193px",
              width: mode ? "356px" : "326px",
              minHeight: "352px",
              height: mode ? "auto" : "352px",
              borderRadius: "18px",
              padding: "12px",
              boxShadow: "0 0 40px #8b5cf655",
            }}
          >
            <div
              className="g"
              style={{
                height: "100%",
                borderRadius: "11px",
                padding: "22px",
              }}
            >
              {!mode ? (
                <div>
                  <span className="pill g">★ Workspace Access</span>
                  <h2
                    style={{
                      fontSize: "29px",
                      margin: "12px 0 8px",
                      letterSpacing: "-0.5px",
                    }}
                  >
                    Welcome Back
                  </h2>
                  <p
                    style={{
                      fontSize: "12px",
                      color: "#d3cdec",
                      minHeight: "30px",
                    }}
                  >
                    Choose your entry point to the workspace.
                  </p>

                  <button
                    className="btn"
                    style={{ width: "100%", height: "38px" }}
                    onClick={() => setMode("create")}
                  >
                    Create New Room
                  </button>

                  <p
                    style={{
                      display: "flex",
                      gap: "8px",
                      alignItems: "center",
                      fontSize: "11px",
                      color: "#a9a3c8",
                      margin: "14px 0",
                    }}
                  >
                    <span
                      style={{ flex: 1, borderTop: "1px solid #ffffff30" }}
                    />
                    OR
                    <span
                      style={{ flex: 1, borderTop: "1px solid #ffffff30" }}
                    />
                  </p>

                  <button
                    className="btn btn-outline"
                    style={{ width: "100%", height: "38px" }}
                    onClick={() => setMode("join")}
                  >
                    Join with Room ID
                  </button>

                  <p
                    style={{
                      marginTop: "18px",
                      fontSize: "11px",
                      color: "#d3cdec",
                    }}
                  >
                    <span className="av" />
                    <span className="av" />
                    <span className="av" /> &nbsp; &nbsp;50,000+ developers
                    online
                  </p>
                </div>
              ) : (
                <div>
                  <div className="room-card-header-row">
                    <button
                      className="room-back-btn"
                      onClick={() => {
                        setMode("");
                        setError("");
                      }}
                    >
                      ← Back to options
                    </button>
                    <span className="pill g">
                      ★ {mode === "create" ? "New Room" : "Join Room"}
                    </span>
                  </div>

                  <h2
                    style={{
                      fontSize: "24px",
                      margin: "0 0 4px",
                      letterSpacing: "-0.4px",
                    }}
                  >
                    {mode === "create" ? "Create Room" : "Join Room"}
                  </h2>
                  <p
                    style={{
                      fontSize: "11.5px",
                      color: "#d3cdec",
                      margin: "0 0 14px",
                      lineHeight: "1.4",
                    }}
                  >
                    {mode === "create"
                      ? "Set up a new collaborative session for your team."
                      : "Enter the session credentials shared by your teammate."}
                  </p>

                  <div className="room-field">
                    <label>Your Username</label>
                    <input
                      type="text"
                      placeholder="e.g. Alex"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      autoFocus
                    />
                  </div>

                  <div className="room-field">
                    <label>Room ID</label>
                    <div className="room-row-input">
                      <input
                        type="text"
                        placeholder="e.g. DEV-892"
                        value={roomId}
                        onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                      />
                      {mode === "create" && (
                        <button className="room-gen-btn" onClick={generateId}>
                          Generate
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="room-field">
                    <label>Room Password (Optional)</label>
                    <input
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && submit()}
                    />
                  </div>

                  <button
                    className="btn"
                    style={{ width: "100%", height: "38px", marginTop: "4px" }}
                    onClick={submit}
                  >
                    {mode === "create" ? "Launch Workspace" : "Enter Room"}
                  </button>

                  {error && <div className="room-err-toast">{error}</div>}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
