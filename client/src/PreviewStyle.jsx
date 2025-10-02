import { useEffect } from "react";
import { useStore } from "./store";

export default function PreviewStyle() {
  const cssBank = useStore((s) => s.cssBank);

  useEffect(() => {
    let tag = document.getElementById("preview-css");
    if (!tag) {
      tag = document.createElement("style");
      tag.id = "preview-css";
      document.head.appendChild(tag);
    }
    tag.textContent = `
      /* Compose transforms from CSS variables, so animations stack nicely */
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
  }, [cssBank]);

  return null;
}
