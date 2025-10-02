import { useStore } from "./store";

export default function Inspector() {
  const { shapes, selectedId, updateShape } = useStore();
  const s = shapes.find((x) => x.id === selectedId);
  if (!s) return <div>No selection</div>;

  const patch = (stylePatch) =>
    updateShape(s.id, { style: { ...s.style, ...stylePatch } });

  return (
    <div>
      <h3>Inspector</h3>
      <label>Fill <input type="color"
        value={s.style.fill || "#ffffff"}
        onChange={(e) => patch({ fill: e.target.value })} /></label><br/>
      <label>Stroke <input type="color"
        value={s.style.stroke || "#333333"}
        onChange={(e) => patch({ stroke: e.target.value })} /></label><br/>
      <label>Stroke Width <input type="number" min="0" step="0.5"
        value={s.style.strokeWidth ?? 2}
        onChange={(e) => patch({ strokeWidth: Number(e.target.value) })} /></label><br/>
      <label>Opacity <input type="range" min="0" max="1" step="0.05"
        value={s.style.opacity ?? 1}
        onChange={(e) => patch({ opacity: Number(e.target.value) })} /></label>
    </div>
  );
}
