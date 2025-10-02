// src/UploadPanel.jsx
import { useRef } from "react";
import DOMPurify from "dompurify";
import { useStore, makeBaseShape } from "./store";

// --- tiny helpers ---------------------------------------------------------

/** prefix all ids and url(#id) references; also handles href="#id" / xlink:href / mask / clip-path / filter */
function namespaceSvgIds(svgText, prefix) {
  // id="foo" -> id="prefix_foo"
  let out = svgText.replace(/id="([^"]+)"/g, (m, id) => `id="${prefix}${id}"`);
  // url(#foo) -> url(#prefix_foo)
  out = out.replace(/url\(#([^)]+)\)/g, (m, id) => `url(#${prefix}${id})`);
  // href="#foo" or xlink:href="#foo" -> href="#prefix_foo"
  out = out.replace(/(xlink:href|href)="#([^"]+)"/g, (m, attr, id) => `${attr}="#${prefix}${id}"`);
  return out;
}

/** try to extract a viewBox or size from the root <svg> */
function parseViewBoxAndSize(svgEl) {
  const vb = svgEl.getAttribute("viewBox");
  if (vb) {
    const [x, y, w, h] = vb.split(/\s+|,/).map(parseFloat);
    if ([x, y, w, h].every(Number.isFinite)) {
      return { x, y, width: w, height: h };
    }
  }
  // fallback to width/height attributes (may have units; strip non-digits)
  const wAttr = svgEl.getAttribute("width");
  const hAttr = svgEl.getAttribute("height");
  if (wAttr && hAttr) {
    const w = parseFloat(String(wAttr).replace(/[^\d.]/g, ""));
    const h = parseFloat(String(hAttr).replace(/[^\d.]/g, ""));
    if (Number.isFinite(w) && Number.isFinite(h)) return { x: 0, y: 0, width: w, height: h };
  }
  return null;
}

/** measure bbox by temporarily attaching to DOM and calling getBBox */
function measureBBoxWithGetBBox(sanitizedInner) {
  const tempSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  tempSvg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  tempSvg.setAttribute("width", "0"); // keep it offscreen/minimal
  tempSvg.setAttribute("height", "0");
  tempSvg.style.position = "absolute";
  tempSvg.style.left = "-99999px";
  tempSvg.style.top = "-99999px";

  // Wrap in a group so we can measure combined
  const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
  g.setAttribute("id", "__measure__");
  g.innerHTML = sanitizedInner;
  tempSvg.appendChild(g);
  document.body.appendChild(tempSvg);
  let bbox = null;
  try {
    const b = g.getBBox();
    bbox = { x: b.x, y: b.y, width: b.width, height: b.height };
  } catch {
    bbox = null;
  } finally {
    document.body.removeChild(tempSvg);
  }
  return bbox;
}

/** quick size cap / mime check for rasters */
function isAllowedImageFile(file) {
  const okType = /image\/(png|jpeg|jpg|webp|gif|bmp)/i.test(file.type);
  const underLimit = file.size <= 5 * 1024 * 1024; // 5MB
  return okType && underLimit;
}

// --- component ------------------------------------------------------------

export default function UploadPanel() {
  const fileInputRef = useRef(null);
  const addShape = useStore((s) => s.addShape);
  const setSelectedId = useStore((s) => s.setSelectedId);

  const onPick = () => fileInputRef.current?.click();

  const handleFiles = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // reset input so selecting the same file twice still fires change
    e.target.value = "";

    if (file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")) {
      // --- SVG vector path: sanitize, namespace, read bbox, store as svgGroup ---
      const text = await file.text();

      // Sanitize with DOMPurify (SVG profile)
      const clean = DOMPurify.sanitize(text, {
        USE_PROFILES: { svg: true },
        FORBID_TAGS: ["script", "foreignObject", "iframe", "audio", "video"],
        FORBID_ATTR: [/^on/i], // block on* handlers
      });

      // Namespace internal ids to avoid collisions
      const prefix = `up_${Math.random().toString(36).slice(2, 7)}_`;
      const namespaced = namespaceSvgIds(clean, prefix);

      // Parse to a DOM to see if there's a root <svg> we can inspect
      const parser = new DOMParser();
      const doc = parser.parseFromString(namespaced, "image/svg+xml");
      const rootSvg = doc.querySelector("svg");

      let innerMarkup = namespaced;
      let intrinsic = null;

      if (rootSvg) {
        // if file has a root <svg>, grab only its children as inner markup
        innerMarkup = Array.from(rootSvg.childNodes).map((n) => n.outerHTML || n.textContent || "").join("");
        // try read viewBox/size
        intrinsic = parseViewBoxAndSize(rootSvg);
      }

      if (!intrinsic) {
        // fallback: measure with getBBox by mounting temporarily
        intrinsic = measureBBoxWithGetBBox(innerMarkup) || { x: 0, y: 0, width: 200, height: 200 };
      }

      const shape = makeBaseShape("svgGroup", { x: 100, y: 100 }); // drop near top-left
      shape.raw = innerMarkup;                  // sanitized & namespaced inner
      shape.intrinsicBBox = intrinsic;          // for normalization
      shape.size = { w: 220, h: 220 };          // default view size

      addShape(shape);
      setSelectedId(shape.id);
      return;
    }

    if (isAllowedImageFile(file)) {
      // --- raster image: read as data URL, store as image shape ---
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result; // data:image/..;base64,....
        const img = new Image();
        img.onload = () => {
          const w = img.naturalWidth || 512;
          const h = img.naturalHeight || 512;
          const max = 320; // default display size
          const scale = Math.min(max / w, max / h, 1);
          const shape = makeBaseShape("image", { x: 120, y: 120 });
          shape.href = dataUrl;
          shape.naturalSize = { w, h };
          shape.size = { w: Math.round(w * scale), h: Math.round(h * scale) };
          // images don't use stroke by default
          shape.style = { ...shape.style, fill: "none", stroke: "none" };

          addShape(shape);
          setSelectedId(shape.id);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
      return;
    }

    alert("Unsupported file. Please upload an SVG or an image (png/jpg/webp) < 5MB.");
  };

  return (
    <div>
      <h3>Upload</h3>
      <input
        ref={fileInputRef}
        type="file"
        accept=".svg,image/svg+xml,image/png,image/jpeg,image/jpg,image/webp,image/gif,image/bmp"
        style={{ display: "none" }}
        onChange={handleFiles}
      />
      <button
        onClick={onPick}
        style={{ display: "block", width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid #ddd" }}
      >
        Upload SVG / Image
      </button>
      <p style={{ fontSize: 12, color: "#666", marginTop: 8 }}>
        SVGs are sanitized & namespaced. Images are embedded as data URLs.
      </p>
    </div>
  );
}
