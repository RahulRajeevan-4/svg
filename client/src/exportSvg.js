export function exportSVG(svgEl, cssBank, filename = "drawing.svg") {
  if (!svgEl) return;

  const clone = svgEl.cloneNode(true);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");

  // Ensure path length var exists where needed (many shapes support getTotalLength)
  clone.querySelectorAll("path, polyline, polygon, line, rect, circle, ellipse").forEach((node) => {
    try {
      // only set if not already set
      if (!node.style.getPropertyValue("--path-len") && node.getTotalLength) {
        const len = node.getTotalLength();
        if (Number.isFinite(len)) node.style.setProperty("--path-len", String(len));
      }
    } catch {}
  });

  // Inject <style>
  let styleTag = clone.querySelector("#__embedded_css__");
  if (!styleTag) {
    styleTag = document.createElementNS("http://www.w3.org/2000/svg", "style");
    styleTag.setAttribute("id", "__embedded_css__");
    clone.insertBefore(styleTag, clone.firstChild);
  }
  styleTag.textContent = `
    svg [data-shape]{
      transform:
        translate(var(--tx,0px), var(--ty,0px))
        rotate(var(--r,0deg))
        scale(var(--sx,1), var(--sy,1));
      transform-box: fill-box;
      transform-origin: center;
    }
    ${cssBank}
  `;

  const svgText = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
