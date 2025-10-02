let counter = 0;

export function makeAnim(spec) {
  const id = spec.id || `a${counter++}`;
  const name = `kf-${id}`;
  const cls = `anim-${id}`;
  const dur = `${(spec.durationMs ?? 1000) / 1000}s`;
  const delay = `${(spec.delayMs ?? 0) / 1000}s`;
  const iter = spec.iterationCount ?? "infinite";
  const ease = spec.timingFunction ?? "linear";

  let keyframes = "";

  switch (spec.type) {
    case "rotate":
      keyframes = `
        @keyframes ${name}{
          0%{ --r: 0deg }
          100%{ --r: ${spec.rotateDeg ?? 360}deg }
        }`;
      break;
    case "translate":
      keyframes = `
        @keyframes ${name}{
          0%,100%{ --tx: 0px; --ty: 0px }
          50%{ --tx: ${spec.dx ?? 0}px; --ty: ${spec.dy ?? -20}px }
        }`;
      break;
    case "scale":
      keyframes = `
        @keyframes ${name}{
          0%,100%{ --sx: 1; --sy: 1 }
          50%{ --sx: ${spec.sx ?? 1.2}; --sy: ${spec.sy ?? spec.sx ?? 1.2} }
        }`;
      break;
    case "opacity":
      keyframes = `
        @keyframes ${name}{
          0%{ opacity: ${spec.from ?? 0} }
          100%{ opacity: ${spec.to ?? 1} }
        }`;
      break;
    case "colorPulse":
      keyframes = `
        @keyframes ${name}{
          0%,100%{ fill: ${spec.from || "tomato"}; stroke: ${spec.from || "tomato"} }
          50%{ fill: ${spec.to || "gold"}; stroke: ${spec.to || "gold"} }
        }`;
      break;
    case "drawStroke":
      keyframes = `
        @keyframes ${name}{
          from{ stroke-dashoffset: var(--path-len) }
          to  { stroke-dashoffset: 0 }
        }`;
      break;
  }

  // Important: we DON'T set 'transform' here. A global rule composes transforms
  // from CSS vars. Classes only attach the animation.
  const classRule = spec.type === "drawStroke"
    ? `.${cls}{ stroke-dasharray: var(--path-len); stroke-dashoffset: var(--path-len); animation:${name} ${dur} ${ease} ${delay} ${iter}; }`
    : `.${cls}{ animation:${name} ${dur} ${ease} ${delay} ${iter}; }`;

  return { className: cls, css: keyframes + "\n" + classRule };
}
