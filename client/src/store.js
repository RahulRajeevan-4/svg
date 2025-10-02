// src/store.js
import { create } from "zustand";
import { nanoid } from "nanoid";



/* --------------------------- Geometry Helpers --------------------------- */

/**
 * Triangle points (upright by default).
 * position = top-left anchor; size = {w,h}
 * Returns 3 points suitable for <polygon points="...">
 */
function trianglePoints(position, size) {
  const { x, y } = position;
  const { w, h } = size;
  // Top apex centered, base along bottom
  const p1 = { x: x + w / 2, y: y };       // top
  const p2 = { x: x,         y: y + h };   // bottom-left
  const p3 = { x: x + w,     y: y + h };   // bottom-right
  return [p1, p2, p3];
}

/**
 * Star points (regular star polygon).
 * center = {cx,cy}; outerR = outer radius; innerScale controls inner radius (0..1)
 * count = number of points (5 default)
 * Returns array of points in draw order for <polygon>.
 */
function starPoints(center, outerR, count = 5, innerScale = 0.5) {
  const { x: cx, y: cy } = center;
  const innerR = outerR * innerScale;
  const pts = [];
  // Start angle so one tip points up (−90°)
  const startAngle = -Math.PI / 2;
  for (let i = 0; i < count; i++) {
    const outerA = startAngle + (i * 2 * Math.PI) / count;
    const innerA = outerA + Math.PI / count;
    pts.push({ x: cx + outerR * Math.cos(outerA), y: cy + outerR * Math.sin(outerA) });
    pts.push({ x: cx + innerR * Math.cos(innerA), y: cy + innerR * Math.sin(innerA) });
  }
  return pts;
}

/**
 * Crescent moon as a single path using two circular arcs and evenodd fill.
 * position = top-left of bounding box; size = {w,h}
 * offsetRatio shifts the inner circle to create the crescent thickness (0..1)
 * Returns an SVG path 'd' string that traces the outer circle, then the inner circle reversed.
 */
function moonCrescentPath(position, size, offsetRatio = 0.35) {
  const { x, y } = position;
  const { w, h } = size;
  // Normalize to a circle based on min dimension to keep shape proportional
  const R = Math.min(w, h) / 2;      // outer radius
  const cx = x + w / 2;
  const cy = y + h / 2;

  // Inner circle is shifted to the right; smaller radius keeps crescent sharp
  const r = R * 0.9;                 // inner radius
  const dx = R * offsetRatio;        // horizontal shift of inner circle center
  const cx2 = cx + dx;               // inner center x

  // Arc flags
  const arc = (rx, ry, largeArc, sweep, ex, ey) =>
    `A ${rx} ${ry} 0 ${largeArc} ${sweep} ${ex} ${ey}`;

  // Outer circle path (clockwise): start at the right-most point of outer circle
  const Mx = cx + R;
  const My = cy;

  // Two half-arcs make the full outer circle
  const outer =
    `M ${Mx} ${My} ` +
    arc(R, R, 1, 1, cx - R, cy) + // 180° around to left-most point
    arc(R, R, 1, 1, cx + R, cy);  // back to start

  // Inner circle path (counter-clockwise to "cut out" via evenodd)
  const mix = cx2 + r;
  const miy = cy;
  const inner =
    `M ${mix} ${miy} ` +
    arc(r, r, 1, 0, cx2 - r, cy) +
    arc(r, r, 1, 0, cx2 + r, cy) + `Z`;

  // Combine; use fillRule: 'evenodd' on the element to get a crescent
  return `${outer} ${inner}`;
}

/* ------------------------------- Zustand -------------------------------- */

// export const useStore = create((set, get) => ({
//   // canvas
//   canvas: { width: 800, height: 500, background: "#ffffff" },

//   // shapes & selection
//   shapes: [],
//   selectedId: null,

//   // tool: add new tools here
//   // 'select' | 'rect' | 'ellipse' | 'triangle' | 'star' | 'moon'
//   tool: "select",

//   // temp interaction state: drawing or moving
//   interaction: null, // { mode:'draw'|'move', id, start:{x,y}, offset?:{dx,dy} }

//   // animation CSS registry (text)
//   cssBank: "",

//   setTool: (tool) => set({ tool }),
//   setSelectedId: (id) => set({ selectedId: id }),
//   setCssBank: (css) => set({ cssBank: css }),

//   addShape: (shape) => set((s) => ({ shapes: [...s.shapes, shape] })),
//   updateShape: (id, patch) =>
//     set((s) => ({
//       shapes: s.shapes.map((sh) => (sh.id === id ? { ...sh, ...patch } : sh)),
//     })),
//   setShapes: (shapes) => set({ shapes }),
//   setInteraction: (ix) => set({ interaction: ix }),
// }));

export const useStore = create((set, get) => ({
  // canvas
  canvas: { width: 800, height: 500, background: "#ffffff" },

  // shapes & selection
  shapes: [],
  selectedId: null,

  // tools: include upload handlers via a panel (tool remains for draw tools)
  // 'select' | 'rect' | 'ellipse' | 'triangle' | 'star' | 'moon'
  tool: "select",

  // temp interaction state: drawing or moving
  interaction: null, // {mode:'draw'|'move', id, start:{x,y}, offset?:{dx,dy}}

  // animation CSS registry (text)
  cssBank: "",

  setTool: (tool) => set({ tool }),
  setSelectedId: (id) => set({ selectedId: id }),
  setCssBank: (css) => set({ cssBank: css }),

  addShape: (shape) => set((s) => ({ shapes: [...s.shapes, shape] })),
  updateShape: (id, patch) =>
    set((s) => ({
      shapes: s.shapes.map((sh) => (sh.id === id ? { ...sh, ...patch } : sh)),
    })),
  setShapes: (shapes) => set({ shapes }),
  setInteraction: (ix) => set({ interaction: ix }),
}));


/**
 * Create a new shape with sensible defaults for each type.
 * For geometry:
 * - rect: position is top-left, uses size
 * - ellipse: position is center, uses size as full width/height
 * - triangle: position is top-left of its bounding box; points are computed from size
 * - star: position is top-left of its bounding box; points computed as a regular star
 * - moon: position is top-left; 'd' is a crescent path; use style.fillRule='evenodd'
 */
export const makeBaseShape = (type, position) => {
  // Default bounding box so "click to place" works even before dragging
  const defaultSize = { w: 120, h: 120 };

  const base = {
    id: nanoid(6),
    type,                      // 'rect' | 'ellipse' | 'line' | 'polyline' | 'path' | 'triangle' | 'star' | 'moon'
    position,
    size: { ...defaultSize },  // for rect/ellipse, and as a bbox for others
    points: [],                // for polygon-like shapes (triangle/star)
    d: "",                     // for path-based shapes (moon)
    style: {
      fill: "none",
      stroke: "#333",
      strokeWidth: 2,
      opacity: 1,
      // fillRule optional; set below for moon
    },
    classNames: [],            // animation classes applied
  };

  if (type === "triangle") {
    base.points = trianglePoints(position, base.size);
  }

  if (type === "star") {
    // Use the bounding box to derive center & radius
    const center = { x: position.x + base.size.w / 2, y: position.y + base.size.h / 2 };
    const outerR = Math.min(base.size.w, base.size.h) / 2;
    base.points = starPoints(center, outerR, 5, 0.5); // 5-point star, inner scale 0.5
  }

  if (type === "moon") {
    base.d = moonCrescentPath(position, base.size, 0.35); // offset ratio 0.35 gives a nice crescent
    base.style.fill = "#333333";         // moons usually filled; you can tweak in inspector
    base.style.fillRule = "evenodd";     // important for the crescent cut-out
  }

  return base;
};
