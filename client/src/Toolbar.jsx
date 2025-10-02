// src/Toolbar.jsx
import { useStore } from "./store";

export default function Toolbar() {
//   const tool = useStore((s) => s.tool);
  const setTool = useStore((s) => s.setTool);

  const Btn = ({ id, label }) => (
    <button
      onClick={() => setTool(id)}
    >
      {label}
    </button>
  );

  return (
    <>
      <Btn id="select" label="Select / Move" />
      <Btn id="rect" label="Rectangle" />
      <Btn id="ellipse" label="Ellipse" />
      {/* new: */}
      <Btn id="triangle" label="Triangle" />
      <Btn id="star" label="Star" />
      <Btn id="moon" label="Moon" />
    </>
  );
}
