// // src/Canvas.jsx
// import { useRef } from "react";
// import { useStore, makeBaseShape } from "./store";

// // tiny helper to turn points[] into the "x,y x,y ..." string for <polygon>
// const ptsAttr = (pts) => pts.map(p => `${p.x},${p.y}`).join(" ");

// export default function Canvas() {
//   const svgRef = useRef(null);
//   const {
//     canvas, shapes, selectedId, tool,
//     addShape, updateShape, setSelectedId,
//     interaction, setInteraction
//   } = useStore();

//   const toSvgPoint = (e) => {
//     const svg = svgRef.current;
//     const pt = svg.createSVGPoint();
//     pt.x = e.clientX; pt.y = e.clientY;
//     const m = svg.getScreenCTM().inverse();
//     const p = pt.matrixTransform(m);
//     return { x: p.x, y: p.y };
//   };

//   const onPointerDown = (e) => {
//     const p = toSvgPoint(e);

//     // Drawing tools
//     if (["rect", "ellipse", "triangle", "star", "moon"].includes(tool)) {
//       const shape = makeBaseShape(tool, p);
//       // For rect: position is top-left; for ellipse: we’ll convert during move; for others: bbox starts at click
//       addShape(shape);
//       setInteraction({ mode: "draw", id: shape.id, start: p });
//       setSelectedId(shape.id);
//       return;
//     }

//     // Select/Move
//     if (tool === "select") {
//       const hitId = e.target?.getAttribute?.("data-id") || null;
//       setSelectedId(hitId);
//       if (hitId) {
//         const sh = shapes.find((s) => s.id === hitId);
//         if (!sh) return;
//         // anchor is top-left for rect/triangle/star/moon; center for ellipse
//         const anchor = sh.type === "ellipse"
//           ? { x: sh.position.x, y: sh.position.y }
//           : { x: sh.position.x, y: sh.position.y };
//         setInteraction({
//           mode: "move",
//           id: hitId,
//           start: p,
//           offset: { dx: p.x - anchor.x, dy: p.y - anchor.y },
//         });
//       }
//     }
//   };

//   const onPointerMove = (e) => {
//     const ix = interaction;
//     if (!ix) return;
//     const p = toSvgPoint(e);
//     const sh = shapes.find((s) => s.id === ix.id);
//     if (!sh) return;

//     if (ix.mode === "draw") {
//       // current drag bbox from ix.start to current pointer
//       let w = Math.max(1, p.x - ix.start.x);
//       let h = Math.max(1, p.y - ix.start.y);

//       // Update per type
//       if (sh.type === "rect") {
//         updateShape(sh.id, { size: { w, h }, position: ix.start });
//       }
//       else if (sh.type === "ellipse") {
//         // keep ellipse by center + size
//         updateShape(sh.id, {
//           size: { w, h },
//           position: { x: ix.start.x + w / 2, y: ix.start.y + h / 2 },
//         });
//       }
//       else if (sh.type === "triangle") {
//         // top-left is start; recompute points for current size
//         updateShape(sh.id, {
//           size: { w, h },
//           position: ix.start,
//           // recompute points in store helper; we can rebuild right here similarly:
//           points: [
//             { x: ix.start.x + w / 2, y: ix.start.y },          // top
//             { x: ix.start.x,         y: ix.start.y + h },      // bottom-left
//             { x: ix.start.x + w,     y: ix.start.y + h },      // bottom-right
//           ],
//         });
//       }
//       else if (sh.type === "star") {
//         // derive center + radius from bbox, recompute points (5pt, innerScale 0.5)
//         const cx = ix.start.x + w / 2;
//         const cy = ix.start.y + h / 2;
//         const outerR = Math.min(w, h) / 2;
//         const count = 5;
//         const innerScale = 0.5;
//         const startAngle = -Math.PI / 2;
//         const pts = [];
//         for (let i = 0; i < count; i++) {
//           const outerA = startAngle + (i * 2 * Math.PI) / count;
//           const innerA = outerA + Math.PI / count;
//           pts.push({ x: cx + outerR * Math.cos(outerA), y: cy + outerR * Math.sin(outerA) });
//           pts.push({ x: cx + outerR * innerScale * Math.cos(innerA), y: cy + outerR * innerScale * Math.sin(innerA) });
//         }
//         updateShape(sh.id, {
//           size: { w, h },
//           position: ix.start,
//           points: pts,
//         });
//       }
//       else if (sh.type === "moon") {
//         // rebuild crescent path for current bbox (same formula as in store)
//         const R = Math.min(w, h) / 2;
//         const cx = ix.start.x + w / 2;
//         const cy = ix.start.y + h / 2;
//         const r = R * 0.9;
//         const dx = R * 0.35;
//         const cx2 = cx + dx;
//         const arc = (rx, ry, largeArc, sweep, ex, ey) =>
//           `A ${rx} ${ry} 0 ${largeArc} ${sweep} ${ex} ${ey}`;
//         const outer =
//           `M ${cx + R} ${cy} ` +
//           arc(R, R, 1, 1, cx - R, cy) +
//           arc(R, R, 1, 1, cx + R, cy);
//         const inner =
//           `M ${cx2 + r} ${cy} ` +
//           arc(r, r, 1, 0, cx2 - r, cy) +
//           arc(r, r, 1, 0, cx2 + r, cy) + `Z`;
//         const d = `${outer} ${inner}`;
//         updateShape(sh.id, {
//           size: { w, h },
//           position: ix.start,
//           d,
//           // ensure fill + evenodd
//           style: { ...sh.style, fill: sh.style.fill ?? "#333333", fillRule: "evenodd" },
//         });
//       }
//     }
//     else if (ix.mode === "move") {
//       // move by maintaining offset
//       updateShape(sh.id, {
//         position: { x: p.x - ix.offset.dx, y: p.y - ix.offset.dy },
//       });

//       // keep polygons/path visually in same spot when position changes:
//       if (["triangle", "star"].includes(sh.type) && sh.size) {
//         const { w, h } = sh.size;
//         if (sh.type === "triangle") {
//           const x = p.x - ix.offset.dx, y = p.y - ix.offset.dy;
//           updateShape(sh.id, {
//             points: [
//               { x: x + w / 2, y: y },
//               { x: x,         y: y + h },
//               { x: x + w,     y: y + h },
//             ]
//           });
//         } else if (sh.type === "star") {
//           const x = p.x - ix.offset.dx, y = p.y - ix.offset.dy;
//           const cx = x + w / 2, cy = y + h / 2;
//           const outerR = Math.min(w, h) / 2;
//           const count = 5, innerScale = 0.5;
//           const startAngle = -Math.PI / 2;
//           const pts = [];
//           for (let i = 0; i < count; i++) {
//             const outerA = startAngle + (i * 2 * Math.PI) / count;
//             const innerA = outerA + Math.PI / count;
//             pts.push({ x: cx + outerR * Math.cos(outerA), y: cy + outerR * Math.sin(outerA) });
//             pts.push({ x: cx + outerR * innerScale * Math.cos(innerA), y: cy + outerR * innerScale * Math.sin(innerA) });
//           }
//           updateShape(sh.id, { points: pts });
//         }
//       }

//       if (sh.type === "moon" && sh.size) {
//         const { w, h } = sh.size;
//         const x = p.x - ix.offset.dx, y = p.y - ix.offset.dy;
//         const R = Math.min(w, h) / 2;
//         const cx = x + w / 2, cy = y + h / 2;
//         const r = R * 0.9, dx = R * 0.35, cx2 = cx + dx;
//         const arc = (rx, ry, largeArc, sweep, ex, ey) =>
//           `A ${rx} ${ry} 0 ${largeArc} ${sweep} ${ex} ${ey}`;
//         const outer =
//           `M ${cx + R} ${cy} ` +
//           arc(R, R, 1, 1, cx - R, cy) +
//           arc(R, R, 1, 1, cx + R, cy);
//         const inner =
//           `M ${cx2 + r} ${cy} ` +
//           arc(r, r, 1, 0, cx2 - r, cy) +
//           arc(r, r, 1, 0, cx2 + r, cy) + `Z`;
//         const d = `${outer} ${inner}`;
//         updateShape(sh.id, { d });
//       }
//     }
//   };

//   const onPointerUp = () => setInteraction(null);

//   return (
//     <svg
//       ref={svgRef}
//       width="100%" height="100%"
//       viewBox={`0 0 ${canvas.width} ${canvas.height}`}
//       style={{ background: canvas.background, border: "1px solid #e5e5e5", borderRadius: 8 }}
//       onPointerDown={onPointerDown}
//       onPointerMove={onPointerMove}
//       onPointerUp={onPointerUp}
//     >
//       {/* Render shapes */}
//       {shapes.map((s) => {
//         const common = {
//           key: s.id,
//           "data-id": s.id,
//           "data-shape": "1",
//           className: s.classNames.join(" "),
//           fill: s.style.fill ?? "none",
//           stroke: s.style.stroke ?? "#333",
//           strokeWidth: s.style.strokeWidth ?? 2,
//           opacity: s.style.opacity ?? 1,
//           fillRule: s.style.fillRule, // for moon (evenodd)
//         };

//         if (s.type === "rect") {
//           return <rect {...common} x={s.position.x} y={s.position.y} width={s.size.w} height={s.size.h} />;
//         }
//         if (s.type === "ellipse") {
//           return <ellipse {...common} cx={s.position.x} cy={s.position.y} rx={s.size.w/2} ry={s.size.h/2} />;
//         }
//         if (s.type === "triangle" || s.type === "star") {
//           return <polygon {...common} points={ptsAttr(s.points)} />;
//         }
//         if (s.type === "moon") {
//           return <path {...common} d={s.d} />;
//         }
//         return null;
//       })}

//       {/* Simple selection outline (approx via rect/ellipse bbox; polygon/path use stored size/position) */}
//       {selectedId && (() => {
//         const s = shapes.find((x) => x.id === selectedId);
//         if (!s || !s.size) return null;
//         const x = s.type === "ellipse" ? s.position.x - s.size.w / 2 : s.position.x;
//         const y = s.type === "ellipse" ? s.position.y - s.size.h / 2 : s.position.y;
//         return <rect x={x} y={y} width={s.size.w} height={s.size.h} fill="none" stroke="#4c9ffe" strokeDasharray="4" />;
//       })()}
//     </svg>
//   );
// }




















// src/Canvas.jsx
// import { useRef } from "react";
// import { useStore, makeBaseShape } from "./store";

// const ptsAttr = (pts) => pts.map(p => `${p.x},${p.y}`).join(" ");

// export default function Canvas() {
//   const svgRef = useRef(null);
//   const {
//     canvas, shapes, selectedId, tool,
//     addShape, updateShape, setSelectedId,
//     interaction, setInteraction
//   } = useStore();

//   const toSvgPoint = (e) => {
//     const svg = svgRef.current;
//     const pt = svg.createSVGPoint();
//     pt.x = e.clientX; pt.y = e.clientY;
//     const m = svg.getScreenCTM().inverse();
//     const p = pt.matrixTransform(m);
//     return { x: p.x, y: p.y };
//   };

//   const onPointerDown = (e) => {
//     const p = toSvgPoint(e);

//     if (["rect", "ellipse", "triangle", "star", "moon"].includes(tool)) {
//       const shape = makeBaseShape(tool, p);
//       addShape(shape);
//       setInteraction({ mode: "draw", id: shape.id, start: p });
//       setSelectedId(shape.id);
//       return;
//     }

//     if (tool === "select") {
//       const hitId = e.target?.getAttribute?.("data-id") || null;
//       setSelectedId(hitId);
//       if (hitId) {
//         const sh = shapes.find((s) => s.id === hitId);
//         if (!sh) return;
//         const anchor = sh.type === "ellipse"
//           ? { x: sh.position.x, y: sh.position.y }
//           : { x: sh.position.x, y: sh.position.y };
//         setInteraction({
//           mode: "move",
//           id: hitId,
//           start: p,
//           offset: { dx: p.x - anchor.x, dy: p.y - anchor.y },
//         });
//       }
//     }
//   };

//   const onPointerMove = (e) => {
//     const ix = interaction;
//     if (!ix) return;
//     const p = toSvgPoint(e);
//     const sh = shapes.find((s) => s.id === ix.id);
//     if (!sh) return;

//     if (ix.mode === "draw") {
//       let w = Math.max(1, p.x - ix.start.x);
//       let h = Math.max(1, p.y - ix.start.y);

//       if (sh.type === "rect") {
//         updateShape(sh.id, { size: { w, h }, position: ix.start });
//       } else if (sh.type === "ellipse") {
//         updateShape(sh.id, { size: { w, h }, position: { x: ix.start.x + w/2, y: ix.start.y + h/2 } });
//       } else if (sh.type === "triangle") {
//         updateShape(sh.id, {
//           size: { w, h },
//           position: ix.start,
//           points: [
//             { x: ix.start.x + w/2, y: ix.start.y },
//             { x: ix.start.x,       y: ix.start.y + h },
//             { x: ix.start.x + w,   y: ix.start.y + h },
//           ],
//         });
//       } else if (sh.type === "star") {
//         const cx = ix.start.x + w/2, cy = ix.start.y + h/2;
//         const R = Math.min(w, h)/2, inner = 0.5;
//         const a0 = -Math.PI/2;
//         const pts = [];
//         for (let i=0;i<5;i++){
//           const ao = a0 + i*2*Math.PI/5, ai = ao + Math.PI/5;
//           pts.push({ x: cx + R*Math.cos(ao), y: cy + R*Math.sin(ao) });
//           pts.push({ x: cx + R*inner*Math.cos(ai), y: cy + R*inner*Math.sin(ai) });
//         }
//         updateShape(sh.id, { size:{w,h}, position: ix.start, points: pts });
//       } else if (sh.type === "moon") {
//         const R = Math.min(w, h)/2;
//         const cx = ix.start.x + w/2, cy = ix.start.y + h/2;
//         const r = R*0.9, dx = R*0.35, cx2 = cx + dx;
//         const arc = (rx, ry, large, sweep, ex, ey)=>`A ${rx} ${ry} 0 ${large} ${sweep} ${ex} ${ey}`;
//         const outer = `M ${cx+R} ${cy} ` + arc(R,R,1,1,cx-R,cy) + arc(R,R,1,1,cx+R,cy);
//         const inner = `M ${cx2+r} ${cy} ` + arc(r,r,1,0,cx2-r,cy) + arc(r,r,1,0,cx2+r,cy) + "Z";
//         const d = `${outer} ${inner}`;
//         updateShape(sh.id, { size:{w,h}, position: ix.start, d, style:{...sh.style, fill: sh.style.fill ?? "#333", fillRule:"evenodd"} });
//       }
//     }
//     else if (ix.mode === "move") {
//       const newPos = { x: p.x - ix.offset.dx, y: p.y - ix.offset.dy };
//       updateShape(sh.id, { position: newPos });

//       // keep polygons aligned with bbox when moving
//       if (["triangle","star"].includes(sh.type) && sh.size) {
//         const { w, h } = sh.size;
//         if (sh.type === "triangle") {
//           updateShape(sh.id, {
//             points: [
//               { x: newPos.x + w/2, y: newPos.y },
//               { x: newPos.x,       y: newPos.y + h },
//               { x: newPos.x + w,   y: newPos.y + h },
//             ]
//           });
//         } else {
//           const cx = newPos.x + w/2, cy = newPos.y + h/2;
//           const R = Math.min(w,h)/2, inner = 0.5, a0 = -Math.PI/2;
//           const pts = [];
//           for (let i=0;i<5;i++){
//             const ao = a0 + i*2*Math.PI/5, ai = ao + Math.PI/5;
//             pts.push({ x: cx + R*Math.cos(ao), y: cy + R*Math.sin(ao) });
//             pts.push({ x: cx + R*inner*Math.cos(ai), y: cy + R*inner*Math.sin(ai) });
//           }
//           updateShape(sh.id, { points: pts });
//         }
//       }

//       // moon path also needs recompute when moved (so bbox overlay stays aligned)
//       if (sh.type === "moon" && sh.size) {
//         const { w, h } = sh.size;
//         const R = Math.min(w, h)/2;
//         const cx = newPos.x + w/2, cy = newPos.y + h/2;
//         const r = R*0.9, dx = R*0.35, cx2 = cx + dx;
//         const arc = (rx, ry, large, sweep, ex, ey)=>`A ${rx} ${ry} 0 ${large} ${sweep} ${ex} ${ey}`;
//         const outer = `M ${cx+R} ${cy} ` + arc(R,R,1,1,cx-R,cy) + arc(R,R,1,1,cx+R,cy);
//         const inner = `M ${cx2+r} ${cy} ` + arc(r,r,1,0,cx2-r,cy) + arc(r,r,1,0,cx2+r,cy) + "Z";
//         const d = `${outer} ${inner}`;
//         updateShape(sh.id, { d });
//       }
//     }
//   };

//   const onPointerUp = () => useStore.getState().setInteraction(null);

//   return (
//     <svg
//       ref={svgRef}
//       width="100%" height="100%"
//       viewBox={`0 0 ${canvas.width} ${canvas.height}`}
//       style={{ background: canvas.background, border: "1px solid #e5e5e5", borderRadius: 8 }}
//       onPointerDown={onPointerDown}
//       onPointerMove={onPointerMove}
//       onPointerUp={onPointerUp}
//     >
//       {shapes.map((s) => {
//         const common = {
//           key: s.id,
//           "data-id": s.id,
//           "data-shape": "1",
//           className: s.classNames.join(" "),
//           fill: s.style.fill ?? "none",
//           stroke: s.style.stroke ?? "#333",
//           strokeWidth: s.style.strokeWidth ?? 2,
//           opacity: s.style.opacity ?? 1,
//           fillRule: s.style.fillRule, // for moon (evenodd)
//         };

//         if (s.type === "rect") {
//           return <rect {...common} x={s.position.x} y={s.position.y} width={s.size.w} height={s.size.h} />;
//         }
//         if (s.type === "ellipse") {
//           return <ellipse {...common} cx={s.position.x} cy={s.position.y} rx={s.size.w/2} ry={s.size.h/2} />;
//         }
//         if (s.type === "triangle" || s.type === "star") {
//           return <polygon {...common} points={ptsAttr(s.points)} />;
//         }
//         if (s.type === "moon") {
//           return <path {...common} d={s.d} />;
//         }

//         // ---- NEW: uploaded types ----

//         if (s.type === "image") {
//           return (
//             <g {...common}>
//               <image
//                 x={s.position.x}
//                 y={s.position.y}
//                 width={s.size.w}
//                 height={s.size.h}
//                 href={s.href}
//                 preserveAspectRatio="xMidYMid meet"
//               />
//             </g>
//           );
//         }

//         if (s.type === "svgGroup" && s.intrinsicBBox) {
//           // outer <g data-shape> gets CSS animations; inner <g> normalizes content
//           const { x, y, width, height } = s.intrinsicBBox;
//           const sx = s.size.w / (width || 1);
//           const sy = s.size.h / (height || 1);
//           const normalize = `translate(${s.position.x},${s.position.y}) scale(${sx},${sy}) translate(${-x},${-y})`;
//           return (
//             <g {...common}>
//               {/* inner group holds the uploaded sanitized markup */}
//               <g transform={normalize} dangerouslySetInnerHTML={{ __html: s.raw }} />
//             </g>
//           );
//         }

//         return null;
//       })}

//       {/* selection bbox (approx) */}
//       {selectedId && (() => {
//         const s = shapes.find((x) => x.id === selectedId);
//         if (!s || !s.size) return null;
//         const x = s.type === "ellipse" ? s.position.x - s.size.w/2 : s.position.x;
//         const y = s.type === "ellipse" ? s.position.y - s.size.h/2 : s.position.y;
//         return <rect x={x} y={y} width={s.size.w} height={s.size.h} fill="none" stroke="#4c9ffe" strokeDasharray="4" />;
//       })()}
//     </svg>
//   );
// }


// src/Canvas.jsx
// import { useRef } from "react";
// import { useStore, makeBaseShape } from "./store";

// const ptsAttr = (pts=[]) => pts.map(p => `${p.x},${p.y}`).join(" ");

// // 8x8 corner handle size
// const HANDLE = 8;

// export default function Canvas() {
//   const svgRef = useRef(null);
//   const {
//     canvas, shapes, selectedId, tool,
//     addShape, updateShape, setSelectedId,
//     interaction, setInteraction
//   } = useStore();

//   /* ------------------------- coordinate utilities ------------------------ */
//   const toSvgPoint = (e) => {
//     const svg = svgRef.current;
//     const pt = svg.createSVGPoint();
//     pt.x = e.clientX; pt.y = e.clientY;
//     const m = svg.getScreenCTM().inverse();
//     const p = pt.matrixTransform(m);
//     return { x: p.x, y: p.y };
//   };

//   /* ------------------------- selection + drawing -------------------------- */
//   const onPointerDown = (e) => {
//     const p = toSvgPoint(e);

//     // Drawing tools
//     if (["rect","ellipse","triangle","star","moon"].includes(tool)) {
//       const shape = makeBaseShape(tool, p);
//       addShape(shape);
//       setSelectedId(shape.id);
//       setInteraction({ mode: "draw", id: shape.id, start: p });
//       return;
//     }

//     // Resize handle hit?
//     const h = hitResizeHandle(p, selectedId);
//     if (h && selectedId) {
//       const s = shapes.find(x => x.id === selectedId);
//       if (!s) return;
//       setInteraction({
//         mode: "resize",
//         id: selectedId,
//         corner: h.corner,                 // 'nw' | 'ne' | 'sw' | 'se'
//         start: p,
//         startPos: { ...s.position },
//         startSize: { ...s.size },
//         // For ellipse (center-based), we treat bbox like rect for resizing
//         centerBased: s.type === "ellipse"
//       });
//       return;
//     }

//     // Select / Move (closest wrapper with data-id — works for uploaded inner nodes)
//     if (tool === "select") {
//       const hitWrap = e.target?.closest?.("[data-id]");
//       const hitId = hitWrap?.getAttribute?.("data-id") || null;
//       setSelectedId(hitId);

//       if (hitId) {
//         const sh = shapes.find((s) => s.id === hitId);
//         if (!sh) return;

//         // anchor is top-left, even for ellipse we store bbox-like size/pos for handles
//         setInteraction({
//           mode: "move",
//           id: hitId,
//           start: p,
//           offset: { dx: p.x - sh.position.x, dy: p.y - sh.position.y },
//         });
//       }
//     }
//   };

//   const onPointerMove = (e) => {
//     const ix = interaction;
//     if (!ix) return;
//     const p = toSvgPoint(e);
//     const sh = shapes.find((s) => s.id === ix.id);
//     if (!sh) return;

//     if (ix.mode === "draw") {
//       let w = Math.max(1, p.x - ix.start.x);
//       let h = Math.max(1, p.y - ix.start.y);

//       if (sh.type === "rect") {
//         updateShape(sh.id, { size: { w, h }, position: ix.start });
//       } else if (sh.type === "ellipse") {
//         updateShape(sh.id, {
//           size: { w, h },
//           position: { x: ix.start.x + w/2, y: ix.start.y + h/2 },
//         });
//       } else if (sh.type === "triangle") {
//         updateShape(sh.id, {
//           size: { w, h }, position: ix.start,
//           points: triPoints(ix.start, w, h)
//         });
//       } else if (sh.type === "star") {
//         updateShape(sh.id, {
//           size: { w, h }, position: ix.start,
//           points: starPoints(ix.start, w, h)
//         });
//       } else if (sh.type === "moon") {
//         updateShape(sh.id, {
//           size: { w, h }, position: ix.start,
//           d: moonPath(ix.start, w, h),
//           style: { ...sh.style, fill: sh.style.fill ?? "#333", fillRule: "evenodd" }
//         });
//       }
//     }
//     else if (ix.mode === "move") {
//       const newPos = { x: p.x - ix.offset.dx, y: p.y - ix.offset.dy };
//       updateShape(sh.id, { position: newPos });

//       // keep polygon/path aligned when moved
//       const { w, h } = sh.size || {};
//       if (w && h) {
//         if (sh.type === "triangle") {
//           updateShape(sh.id, { points: triPoints(newPos, w, h) });
//         } else if (sh.type === "star") {
//           updateShape(sh.id, { points: starPoints(newPos, w, h) });
//         } else if (sh.type === "moon") {
//           updateShape(sh.id, { d: moonPath(newPos, w, h) });
//         }
//       }
//     }
//     else if (ix.mode === "resize") {
//       const { corner, startPos, startSize } = ix;
//       let { x, y } = startPos;
//       let { w, h } = startSize;
//       const dx = p.x - ix.start.x;
//       const dy = p.y - ix.start.y;

//       // adjust bbox by corner dragged
//       if (corner.includes("e")) w = Math.max(1, startSize.w + dx);
//       if (corner.includes("s")) h = Math.max(1, startSize.h + dy);
//       if (corner.includes("w")) { const nw = Math.max(1, startSize.w - dx); x = startPos.x + (startSize.w - nw); w = nw; }
//       if (corner.includes("n")) { const nh = Math.max(1, startSize.h - dy); y = startPos.y + (startSize.h - nh); h = nh; }

//       // for ellipse, our bbox is top-left at (x - w/2, y - h/2) if we were center-based; but we normalize to top-left bbox
//       updateShape(sh.id, { position: { x, y }, size: { w, h } });

//       // recompute polygon/path geometry from bbox
//       if (sh.type === "triangle") {
//         updateShape(sh.id, { points: triPoints({x,y}, w, h) });
//       } else if (sh.type === "star") {
//         updateShape(sh.id, { points: starPoints({x,y}, w, h) });
//       } else if (sh.type === "moon") {
//         updateShape(sh.id, { d: moonPath({x,y}, w, h) });
//       }
//       // note: svgGroup & image will scale via normalize transform in render; no inner edits needed
//     }
//   };

//   const onPointerUp = () => setInteraction(null);

//   /* ------------------------------- render -------------------------------- */
//   return (
//     <svg
//       ref={svgRef}
//       width="100%" height="100%"
//       viewBox={`0 0 ${canvas.width} ${canvas.height}`}
//       style={{ background: canvas.background, border: "1px solid #e5e5e5", borderRadius: 8 }}
//       onPointerDown={onPointerDown}
//       onPointerMove={onPointerMove}
//       onPointerUp={onPointerUp}
//     >
//       {shapes.map((s) => {
//         const common = {
//           key: s.id,
//           "data-id": s.id,
//           "data-shape": "1",
//           className: s.classNames.join(" "),
//           fill: s.style.fill ?? "none",
//           stroke: s.style.stroke ?? "#333",
//           strokeWidth: s.style.strokeWidth ?? 2,
//           opacity: s.style.opacity ?? 1,
//           fillRule: s.style.fillRule, // for moon (evenodd)
//           // Compose transform with CSS vars in global <style> (PreviewStyle)
//         };

//         if (s.type === "rect") {
//           return <rect {...common} x={s.position.x} y={s.position.y} width={s.size.w} height={s.size.h} />;
//         }
//         if (s.type === "ellipse") {
//           // ellipse stored as center+size; draw directly by cx,cy,rx,ry
//           return <ellipse {...common} cx={s.position.x} cy={s.position.y} rx={s.size.w/2} ry={s.size.h/2} />;
//         }
//         if (s.type === "triangle") {
//           return <polygon {...common} points={ptsAttr(s.points)} />;
//         }
//         if (s.type === "star") {
//           return <polygon {...common} points={ptsAttr(s.points)} />;
//         }
//         if (s.type === "moon") {
//           return <path {...common} d={s.d} />;
//         }
//         if (s.type === "image") {
//           // Wrap image in <g data-id> so animations attach to wrapper
//           return (
//             <g {...common}>
//               <image
//                 x={s.position.x}
//                 y={s.position.y}
//                 width={s.size.w}
//                 height={s.size.h}
//                 href={s.href}
//                 preserveAspectRatio="xMidYMid meet"
//               />
//             </g>
//           );
//         }
//         if (s.type === "svgGroup" && s.intrinsicBBox) {
//           const { x, y, width, height } = s.intrinsicBBox;
//           const sx = s.size.w / (width || 1);
//           const sy = s.size.h / (height || 1);
//           const normalize = `translate(${s.position.x},${s.position.y}) scale(${sx},${sy}) translate(${-x},${-y})`;
//           return (
//             <g {...common}>
//               {/* Make inner markup non-interactive so selection hits wrapper */}
//               <g
//                 transform={normalize}
//                 style={{ pointerEvents: "none" }}
//                 dangerouslySetInnerHTML={{ __html: s.raw }}
//               />
//             </g>
//           );
//         }
//         return null;
//       })}

//       {/* selection bbox + handles */}
//       {selectedId && (() => {
//         const s = shapes.find((x) => x.id === selectedId);
//         if (!s || !s.size) return null;
//         const { x, y, w, h } = bboxForShape(s);
//         return (
//           <>
//             <rect x={x} y={y} width={w} height={h} fill="none" stroke="#4c9ffe" strokeDasharray="4" />
//             {renderHandles(x, y, w, h)}
//           </>
//         );
//       })()}
//     </svg>
//   );
// }

// /* --------------------------- geometry helpers ---------------------------- */

// function bboxForShape(s) {
//   // For ellipse we convert to top-left bbox for handles;
//   if (s.type === "ellipse") {
//     return {
//       x: s.position.x - s.size.w / 2,
//       y: s.position.y - s.size.h / 2,
//       w: s.size.w,
//       h: s.size.h
//     };
//   }
//   // For everything else, position/size already describe bbox
//   return { x: s.position.x, y: s.position.y, w: s.size.w, h: s.size.h };
// }

// function renderHandles(x, y, w, h) {
//   const half = HANDLE / 2;
//   const corners = [
//     { key: "nw", cx: x,        cy: y        },
//     { key: "ne", cx: x + w,    cy: y        },
//     { key: "sw", cx: x,        cy: y + h    },
//     { key: "se", cx: x + w,    cy: y + h    },
//   ];
//   return corners.map(c => (
//     <rect
//       key={c.key}
//       x={c.cx - half}
//       y={c.cy - half}
//       width={HANDLE}
//       height={HANDLE}
//       fill="#fff"
//       stroke="#4c9ffe"
//       data-handle={c.key}
//       style={{ pointerEvents: "none" }} // purely visual; we detect handle hit geometrically
//     />
//   ));
// }

// function triPoints(pos, w, h) {
//   return [
//     { x: pos.x + w/2, y: pos.y },
//     { x: pos.x,       y: pos.y + h },
//     { x: pos.x + w,   y: pos.y + h },
//   ];
// }

// function starPoints(pos, w, h) {
//   const cx = pos.x + w/2, cy = pos.y + h/2;
//   const R = Math.min(w, h)/2, inner = 0.5;
//   const a0 = -Math.PI/2;
//   const pts = [];
//   for (let i = 0; i < 5; i++) {
//     const ao = a0 + (i * 2 * Math.PI) / 5;
//     const ai = ao + Math.PI / 5;
//     pts.push({ x: cx + R * Math.cos(ao), y: cy + R * Math.sin(ao) });
//     pts.push({ x: cx + R * inner * Math.cos(ai), y: cy + R * inner * Math.sin(ai) });
//   }
//   return pts;
// }

// function moonPath(pos, w, h) {
//   const R = Math.min(w, h)/2;
//   const cx = pos.x + w/2, cy = pos.y + h/2;
//   const r = R*0.9, dx = R*0.35, cx2 = cx + dx;
//   const arc = (rx, ry, large, sweep, ex, ey)=>`A ${rx} ${ry} 0 ${large} ${sweep} ${ex} ${ey}`;
//   const outer = `M ${cx+R} ${cy} ` + arc(R,R,1,1,cx-R,cy) + arc(R,R,1,1,cx+R,cy);
//   const inner = `M ${cx2+r} ${cy} ` + arc(r,r,1,0,cx2-r,cy) + arc(r,r,1,0,cx2+r,cy) + "Z";
//   return `${outer} ${inner}`;
// }

// /* ----------------------------- handle hit-test --------------------------- */

// // We compute if pointer is inside any corner handle rect.
// // (Because handles are visual-only with pointer-events: none)
// function hitResizeHandle(p, selectedId) {
//   if (!selectedId) return null;
//   const s = useStore.getState().shapes.find(x => x.id === selectedId);
//   if (!s || !s.size) return null;
//   const { x, y, w, h } = bboxForShape(s);
//   const half = HANDLE / 2;
//   const rects = [
//     { corner: "nw", rx: x - half,      ry: y - half },
//     { corner: "ne", rx: x + w - half,  ry: y - half },
//     { corner: "sw", rx: x - half,      ry: y + h - half },
//     { corner: "se", rx: x + w - half,  ry: y + h - half },
//   ];
//   for (const r of rects) {
//     if (p.x >= r.rx && p.x <= r.rx + HANDLE && p.y >= r.ry && p.y <= r.ry + HANDLE) {
//       return { corner: r.corner };
//     }
//   }
//   return null;
// }


// src/Canvas.jsx
import { useRef } from "react";
import { useStore, makeBaseShape } from "./store";

const HANDLE = 8; // corner handle size

/* ----------------------------- helpers ---------------------------------- */
const ptsAttr = (pts = []) => pts.map((p) => `${p.x},${p.y}`).join(" ");

function triPoints(pos, w, h) {
  return [
    { x: pos.x + w / 2, y: pos.y },
    { x: pos.x, y: pos.y + h },
    { x: pos.x + w, y: pos.y + h },
  ];
}

function starPoints(pos, w, h) {
  const cx = pos.x + w / 2,
    cy = pos.y + h / 2;
  const R = Math.min(w, h) / 2,
    inner = 0.5,
    a0 = -Math.PI / 2;
  const pts = [];
  for (let i = 0; i < 5; i++) {
    const ao = a0 + (i * 2 * Math.PI) / 5;
    const ai = ao + Math.PI / 5;
    pts.push({ x: cx + R * Math.cos(ao), y: cy + R * Math.sin(ao) });
    pts.push({
      x: cx + R * inner * Math.cos(ai),
      y: cy + R * inner * Math.sin(ai),
    });
  }
  return pts;
}

function moonPath(pos, w, h) {
  const R = Math.min(w, h) / 2;
  const cx = pos.x + w / 2,
    cy = pos.y + h / 2;
  const r = R * 0.9,
    dx = R * 0.35,
    cx2 = cx + dx;
  const arc = (rx, ry, large, sweep, ex, ey) =>
    `A ${rx} ${ry} 0 ${large} ${sweep} ${ex} ${ey}`;
  const outer =
    `M ${cx + R} ${cy} ` +
    arc(R, R, 1, 1, cx - R, cy) +
    arc(R, R, 1, 1, cx + R, cy);
  const inner =
    `M ${cx2 + r} ${cy} ` +
    arc(r, r, 1, 0, cx2 - r, cy) +
    arc(r, r, 1, 0, cx2 + r, cy) +
    "Z";
  return `${outer} ${inner}`;
}

function bboxForShape(s) {
  if (!s?.size) return { x: 0, y: 0, w: 0, h: 0 };
  if (s.type === "ellipse") {
    return {
      x: s.position.x - s.size.w / 2,
      y: s.position.y - s.size.h / 2,
      w: s.size.w,
      h: s.size.h,
    };
  }
  return { x: s.position.x, y: s.position.y, w: s.size.w, h: s.size.h };
}

/* ------------------------------- Canvas --------------------------------- */
export default function Canvas() {
  const svgRef = useRef(null);
  const {
    canvas,
    shapes,
    selectedId,
    tool,
    addShape,
    updateShape,
    setSelectedId,
    interaction,
    setInteraction,
  } = useStore();

  const toSvgPoint = (e) => {
    const svg = svgRef.current;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const m = svg.getScreenCTM().inverse();
    const p = pt.matrixTransform(m);
    return { x: p.x, y: p.y };
  };

  /* --------------------------- interaction ------------------------------ */
  const startResize = (e, corner) => {
    e.stopPropagation();
    const p = toSvgPoint(e);
    if (!selectedId) return;
    const s = shapes.find((x) => x.id === selectedId);
    if (!s) return;
    setInteraction({
      mode: "resize",
      id: selectedId,
      corner, // 'nw' | 'ne' | 'sw' | 'se'
      start: p,
      startPos: { ...s.position },
      startSize: { ...s.size },
    });
  };

  const onPointerDown = (e) => {
    const p = toSvgPoint(e);

    // Drawing tools
    if (["rect", "ellipse", "triangle", "star", "moon"].includes(tool)) {
      const shape = makeBaseShape(tool, p);
      addShape(shape);
      setSelectedId(shape.id);
      setInteraction({ mode: "draw", id: shape.id, start: p });
      return;
    }

    // Selection / Move
    if (tool === "select") {
      // 1) Try DOM hit (any ancestor with data-id)
      const hitWrap = e.target?.closest?.("[data-id]");
      let hitId = hitWrap?.getAttribute?.("data-id") || null;

      // 2) Fallback manual bbox hit test from topmost shape
      if (!hitId) {
        for (let i = shapes.length - 1; i >= 0; i--) {
          const s = shapes[i];
          const { x, y, w, h } = bboxForShape(s);
          if (p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h) {
            hitId = s.id;
            break;
          }
        }
      }

      setSelectedId(hitId);

      if (hitId) {
        const sh = shapes.find((s) => s.id === hitId);
        setInteraction({
          mode: "move",
          id: hitId,
          start: p,
          offset: { dx: p.x - sh.position.x, dy: p.y - sh.position.y },
        });
      }
    }
  };

  const onPointerMove = (e) => {
    const ix = interaction;
    if (!ix) return;
    const p = toSvgPoint(e);
    const sh = shapes.find((s) => s.id === ix.id);
    if (!sh) return;

    if (ix.mode === "draw") {
      let w = Math.max(1, p.x - ix.start.x);
      let h = Math.max(1, p.y - ix.start.y);

      if (sh.type === "rect") {
        updateShape(sh.id, { size: { w, h }, position: ix.start });
      } else if (sh.type === "ellipse") {
        updateShape(sh.id, {
          size: { w, h },
          position: { x: ix.start.x + w / 2, y: ix.start.y + h / 2 },
        });
      } else if (sh.type === "triangle") {
        updateShape(sh.id, {
          size: { w, h },
          position: ix.start,
          points: triPoints(ix.start, w, h),
        });
      } else if (sh.type === "star") {
        updateShape(sh.id, {
          size: { w, h },
          position: ix.start,
          points: starPoints(ix.start, w, h),
        });
      } else if (sh.type === "moon") {
        updateShape(sh.id, {
          size: { w, h },
          position: ix.start,
          d: moonPath(ix.start, w, h),
          style: {
            ...sh.style,
            fill: sh.style.fill ?? "#333",
            fillRule: "evenodd",
          },
        });
      }
    } else if (ix.mode === "move") {
      const newPos = { x: p.x - ix.offset.dx, y: p.y - ix.offset.dy };
      updateShape(sh.id, { position: newPos });

      // keep polygon/path geometry aligned
      const { w, h } = sh.size || {};
      if (w && h) {
        if (sh.type === "triangle") {
          updateShape(sh.id, { points: triPoints(newPos, w, h) });
        } else if (sh.type === "star") {
          updateShape(sh.id, { points: starPoints(newPos, w, h) });
        } else if (sh.type === "moon") {
          updateShape(sh.id, { d: moonPath(newPos, w, h) });
        }
        // svgGroup/image rely on wrapper bbox only (no inner edits)
      }
    } else if (ix.mode === "resize") {
      const { corner, startPos, startSize } = ix;
      let { x, y } = startPos;
      let { w, h } = startSize;
      const dx = p.x - ix.start.x;
      const dy = p.y - ix.start.y;

      if (corner.includes("e")) w = Math.max(1, startSize.w + dx);
      if (corner.includes("s")) h = Math.max(1, startSize.h + dy);
      if (corner.includes("w")) {
        const nw = Math.max(1, startSize.w - dx);
        x = startPos.x + (startSize.w - nw);
        w = nw;
      }
      if (corner.includes("n")) {
        const nh = Math.max(1, startSize.h - dy);
        y = startPos.y + (startSize.h - nh);
        h = nh;
      }

      updateShape(sh.id, { position: { x, y }, size: { w, h } });

      // recompute geometry from bbox for our custom shapes
      if (sh.type === "triangle") {
        updateShape(sh.id, { points: triPoints({ x, y }, w, h) });
      } else if (sh.type === "star") {
        updateShape(sh.id, { points: starPoints({ x, y }, w, h) });
      } else if (sh.type === "moon") {
        updateShape(sh.id, { d: moonPath({ x, y }, w, h) });
      }
      // svgGroup/image: resize uses wrapper normalize transform → no inner changes
    }
  };

  const onPointerUp = () => setInteraction(null);

  /* ------------------------------- render -------------------------------- */
  return (
    <svg
      ref={svgRef}
      width="100%"
      height="100%"
      viewBox={`0 0 ${canvas.width} ${canvas.height}`}
      style={{
        background: canvas.background,
        border: "1px solid #e5e5e5",
        borderRadius: 8,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      {shapes.map((s) => {
        const common = {
          key: s.id,
          "data-id": s.id,
          "data-shape": "1",
          className: s.classNames.join(" "),
          fill: s.style.fill ?? "none",
          stroke: s.style.stroke ?? "#333",
          strokeWidth: s.style.strokeWidth ?? 2,
          opacity: s.style.opacity ?? 1,
          fillRule: s.style.fillRule, // for moon (evenodd)
        };

        // Basic primitives
        if (s.type === "rect") {
          return (
            <rect
              {...common}
              x={s.position.x}
              y={s.position.y}
              width={s.size.w}
              height={s.size.h}
            />
          );
        }
        if (s.type === "ellipse") {
          return (
            <ellipse
              {...common}
              cx={s.position.x}
              cy={s.position.y}
              rx={s.size.w / 2}
              ry={s.size.h / 2}
            />
          );
        }
        if (s.type === "triangle" || s.type === "star") {
          return <polygon {...common} points={ptsAttr(s.points)} />;
        }
        if (s.type === "moon") {
          return <path {...common} d={s.d} />;
        }

        // Raster uploads
        if (s.type === "image") {
          const { x, y, w, h } = bboxForShape(s);
          return (
            <g {...common}>
              {/* Transparent hit-rect to guarantee click/selection */}
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                fill="transparent"
                stroke="none"
                pointerEvents="all"
              />
              <image
                x={s.position.x}
                y={s.position.y}
                width={s.size.w}
                height={s.size.h}
                href={s.href}
                preserveAspectRatio="xMidYMid meet"
              />
            </g>
          );
        }

        // Vector uploads (sanitized inner markup)
        if (s.type === "svgGroup" && s.intrinsicBBox) {
          const { x, y, width, height } = s.intrinsicBBox;
          const sx = s.size.w / (width || 1);
          const sy = s.size.h / (height || 1);
          const normalize = `translate(${s.position.x},${s.position.y}) scale(${sx},${sy}) translate(${-x},${-y})`;

          // Transparent hit-rect ensures wrapper can be clicked even if inner is pointerEvents:none
          const hb = bboxForShape(s);

          return (
            <g {...common}>
              <rect
                x={hb.x}
                y={hb.y}
                width={hb.w}
                height={hb.h}
                fill="transparent"
                stroke="none"
                pointerEvents="all"
              />
              <g
                transform={normalize}
                style={{ pointerEvents: "none" }}
                dangerouslySetInnerHTML={{ __html: s.raw }}
              />
            </g>
          );
        }

        return null;
      })}

      {/* Selection bbox + interactive handles */}
      {selectedId && (() => {
        const s = shapes.find((x) => x.id === selectedId);
        if (!s || !s.size) return null;
        const { x, y, w, h } = bboxForShape(s);
        const half = HANDLE / 2;

        return (
          <>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              fill="none"
              stroke="#4c9ffe"
              strokeDasharray="4"
            />
            {/* NW */}
            <rect
              x={x - half}
              y={y - half}
              width={HANDLE}
              height={HANDLE}
              fill="#fff"
              stroke="#4c9ffe"
              style={{ cursor: "nwse-resize" }}
              onPointerDown={(e) => startResize(e, "nw")}
              pointerEvents="all"
            />
            {/* NE */}
            <rect
              x={x + w - half}
              y={y - half}
              width={HANDLE}
              height={HANDLE}
              fill="#fff"
              stroke="#4c9ffe"
              style={{ cursor: "nesw-resize" }}
              onPointerDown={(e) => startResize(e, "ne")}
              pointerEvents="all"
            />
            {/* SW */}
            <rect
              x={x - half}
              y={y + h - half}
              width={HANDLE}
              height={HANDLE}
              fill="#fff"
              stroke="#4c9ffe"
              style={{ cursor: "nesw-resize" }}
              onPointerDown={(e) => startResize(e, "sw")}
              pointerEvents="all"
            />
            {/* SE */}
            <rect
              x={x + w - half}
              y={y + h - half}
              width={HANDLE}
              height={HANDLE}
              fill="#fff"
              stroke="#4c9ffe"
              style={{ cursor: "nwse-resize" }}
              onPointerDown={(e) => startResize(e, "se")}
              pointerEvents="all"
            />
          </>
        );
      })()}
    </svg>
  );
}
