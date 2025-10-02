import Toolbar from "./Toolbar";
import Inspector from "./Inspector";
import Canvas from "./Canvas";
import AnimPanel from "./AnimPanel";
import PreviewStyle from "./PreviewStyle";
import { useRef } from "react";
import { useStore } from "./store";
import { exportSVG } from "./exportSvg";
import "./App.css"
import UploadPanel from "./UploadPanel";

export default function App() {
  const svgHolderRef = useRef(null);
  const cssBank = useStore((s) => s.cssBank);
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "220px 1fr 220px",
        height: "100vh",
      }}
    >
      <PreviewStyle />
      <div style={{ padding: 12, borderRight: "1px solid #eee" }}>
        <h3>Tools</h3>
        <Toolbar />
        <hr />
        <UploadPanel />
        <hr />
        <AnimPanel />
      </div>
      <div style={{ padding: 12, position: "relative" }}>
        <div ref={svgHolderRef}>
          <Canvas />
        </div>
        <button
          style={{
            position: "absolute",
            bottom: 16,
            left: 16,
            padding: "8px 12px",
            borderRadius: 8,
            border: "1px solid #ddd",
          }}
          onClick={() =>
            exportSVG(svgHolderRef.current?.querySelector("svg"), cssBank)
          }
        >
          Download SVG
        </button>
      </div>
      <div style={{ padding: 12, borderLeft: "1px solid #eee" }}>
        <Inspector />
      </div>
    </div>
  );
}
