/* ==========================================================================
   drawing.js
   The step-by-step tracing / free-draw canvas.
   Two stacked canvases:
     - guideCanvas: redrawn dashed outline for the parts unlocked so far
     - inkCanvas:   where the child actually draws (mouse + touch)
   Strokes are stored so Undo / Clear / Save all work without any
   external libraries.
   ========================================================================== */

const DrawingMode = (() => {
  let animal = null;
  let stepIndex = 0;           // which body part step we're tracing (0-based)
  let guideCanvas, inkCanvas, guideCtx, inkCtx;
  let container;
  let strokes = [];            // {points:[{x,y}], color, size, erase}
  let currentStroke = null;
  let brushColor = "#FF6B6B";
  let brushSize = 10;
  let isErasing = false;
  let drawing = false;
  let dpr = 1;

  const BRUSH_COLORS = ["#FF6B6B", "#4D96FF", "#FFD93D", "#6BCB77", "#845EC2", "#2d2a26", "#FF9ECD", "#FFFFFF"];

  function init(els) {
    container = els.container;
    guideCanvas = els.guideCanvas;
    inkCanvas = els.inkCanvas;
    guideCtx = guideCanvas.getContext("2d");
    inkCtx = inkCanvas.getContext("2d");

    resize();
    window.addEventListener("resize", resize);

    attachPointerEvents(inkCanvas);
  }

  function resize() {
    const rect = container.getBoundingClientRect();
    dpr = window.devicePixelRatio || 1;
    [guideCanvas, inkCanvas].forEach((c) => {
      c.width = rect.width * dpr;
      c.height = rect.height * dpr;
      c.style.width = rect.width + "px";
      c.style.height = rect.height + "px";
    });
    guideCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawGuide();
    redrawInk();
  }

  function scaleFactor() {
    const rect = container.getBoundingClientRect();
    return Math.min(rect.width, rect.height) / DESIGN_SIZE;
  }

  function withDesignSpace(ctx, fn) {
    const rect = container.getBoundingClientRect();
    const s = scaleFactor();
    const offX = (rect.width - DESIGN_SIZE * s) / 2;
    const offY = (rect.height - DESIGN_SIZE * s) / 2;
    ctx.save();
    ctx.translate(offX, offY);
    ctx.scale(s, s);
    fn(ctx);
    ctx.restore();
  }

  function startAnimal(a) {
    animal = a;
    stepIndex = 0;
    strokes = [];
    redrawGuide();
    redrawInk();
  }

  function redrawGuide() {
    if (!guideCanvas) return;
    const rect = container.getBoundingClientRect();
    guideCtx.clearRect(0, 0, rect.width, rect.height);
    if (!animal) return;
    withDesignSpace(guideCtx, (ctx) => {
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      // completed previous parts: soft gray
      ctx.strokeStyle = "rgba(140,140,150,0.55)";
      for (let i = 0; i < stepIndex; i++) animal.steps[i].draw(ctx);
      // current part to trace: bright dashed highlight
      ctx.strokeStyle = "rgba(132,94,194,0.9)";
      ctx.lineWidth = 5;
      if (animal.steps[stepIndex]) animal.steps[stepIndex].draw(ctx);
      ctx.setLineDash([]);
    });
  }

  function redrawInk() {
    const rect = container.getBoundingClientRect();
    inkCtx.clearRect(0, 0, rect.width, rect.height);
    inkCtx.lineCap = "round";
    inkCtx.lineJoin = "round";
    strokes.forEach((s) => paintStroke(s));
  }

  function paintStroke(s) {
    if (s.points.length < 1) return;
    inkCtx.save();
    inkCtx.globalCompositeOperation = s.erase ? "destination-out" : "source-over";
    inkCtx.strokeStyle = s.color;
    inkCtx.lineWidth = s.size;
    inkCtx.beginPath();
    s.points.forEach((p, i) => {
      if (i === 0) inkCtx.moveTo(p.x, p.y);
      else inkCtx.lineTo(p.x, p.y);
    });
    inkCtx.stroke();
    inkCtx.restore();
  }

  function getPos(evt) {
    const rect = inkCanvas.getBoundingClientRect();
    const point = evt.touches ? evt.touches[0] : evt;
    return { x: point.clientX - rect.left, y: point.clientY - rect.top };
  }

  function attachPointerEvents(canvas) {
    const start = (e) => {
      e.preventDefault();
      drawing = true;
      const p = getPos(e);
      currentStroke = { points: [p], color: brushColor, size: brushSize, erase: isErasing };
      strokes.push(currentStroke);
    };
    const move = (e) => {
      if (!drawing) return;
      e.preventDefault();
      const p = getPos(e);
      currentStroke.points.push(p);
      redrawInk();
    };
    const end = (e) => {
      if (!drawing) return;
      drawing = false;
      currentStroke = null;
    };
    canvas.addEventListener("mousedown", start);
    canvas.addEventListener("mousemove", move);
    window.addEventListener("mouseup", end);
    canvas.addEventListener("touchstart", start, { passive: false });
    canvas.addEventListener("touchmove", move, { passive: false });
    canvas.addEventListener("touchend", end);
    canvas.addEventListener("touchcancel", end);
  }

  function setColor(c) { brushColor = c; isErasing = false; }
  function setSize(px) { brushSize = px; }
  function setEraser(v) { isErasing = v; }
  function undo() { strokes.pop(); redrawInk(); }
  function clear() { strokes = []; redrawInk(); }

  function nextStep() {
    if (!animal) return { done: true };
    stepIndex++;
    if (stepIndex >= animal.steps.length) {
      redrawGuide();
      return { done: true };
    }
    redrawGuide();
    return { done: false, step: animal.steps[stepIndex], index: stepIndex, total: animal.steps.length };
  }

  function currentStepInfo() {
    if (!animal) return null;
    if (stepIndex >= animal.steps.length) return { done: true, index: stepIndex, total: animal.steps.length };
    return { done: false, step: animal.steps[stepIndex], index: stepIndex, total: animal.steps.length };
  }

  function exportDataURL() {
    // Merge guide (very faint) + ink onto an offscreen canvas for saving.
    const rect = container.getBoundingClientRect();
    const off = document.createElement("canvas");
    off.width = rect.width * dpr;
    off.height = rect.height * dpr;
    const octx = off.getContext("2d");
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.fillStyle = "#FFFFFF";
    octx.fillRect(0, 0, rect.width, rect.height);
    octx.drawImage(inkCanvas, 0, 0, rect.width, rect.height);
    return off.toDataURL("image/png");
  }

  return {
    init, startAnimal, resize,
    setColor, setSize, setEraser, undo, clear,
    nextStep, currentStepInfo, exportDataURL,
    get BRUSH_COLORS() { return BRUSH_COLORS; },
  };
})();
