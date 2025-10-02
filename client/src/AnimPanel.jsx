import { useStore } from "./store";
import { makeAnim } from "./animBank";

export default function AnimPanel(){
  const { shapes, selectedId, setShapes, cssBank, setCssBank } = useStore();

  const apply = (spec) => {
    if (!selectedId) return;
    const { className, css } = makeAnim(spec);
    const next = shapes.map(s =>
      s.id === selectedId ? { ...s, classNames: [...new Set([...s.classNames, className])] } : s
    );
    setShapes(next);
    if (!cssBank.includes(css)) setCssBank(cssBank + "\n" + css);
  };

  return (
    <div>
      <h3>Animations</h3>
      <button onClick={() => apply({ type: "rotate", rotateDeg: 360, durationMs: 2000 })}>Rotate</button>{" "}
      <button onClick={() => apply({ type: "translate", dx: 0, dy: -30, durationMs: 1500 })}>Bounce</button>{" "}
      <button onClick={() => apply({ type: "scale", sx: 1.3, durationMs: 1200 })}>Scale</button>{" "}
      <button onClick={() => apply({ type: "opacity", from: 0.2, to: 1, durationMs: 1200 })}>Fade</button>{" "}
      <button onClick={() => apply({ type: "colorPulse", from: "#e63946", to: "#ffd166", durationMs: 1600 })}>Color pulse</button>{" "}
      <button onClick={() => apply({ type: "drawStroke", durationMs: 2500 })}>Draw stroke</button>
      <p style={{fontSize:12, color:"#666"}}>Tip: “Draw stroke” looks best with visible stroke.</p>
    </div>
  );
}
