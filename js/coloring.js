/* ==========================================================================
   coloring.js
   Paint-bucket coloring book. Two stacked canvases:
     - fillCanvas:    holds flood-filled color regions + freehand brush marks
     - outlineCanvas: the animal's line-art, always redrawn on top so
                       boundaries never get painted over
   Includes a classic 4-directional flood fill implemented on raw pixel
   data (no external libraries), a freehand brush, an eraser, and an
   undo stack of canvas snapshots.
   ========================================================================== */

const ColoringMode = (() => {
  let animal = null;
  let container, fillCanvas, outlineCanvas, fillCtx, outlineCtx;
  let dpr = 1;
  let brushColor = "#FF6B6B";
  let brushSize = 22;
  let mode = "fill"; // "fill" | "brush" | "erase"
  let undoStack = [];
  let drawing = false;

  function init(els) {
    container = els.container;
    fillCanvas = els.fillCanvas;
    outlineCanvas = els.outlineCanvas;
    fillCtx = fillCanvas.getContext("2d", { willReadFrequently: true });
    outlineCtx = outlineCanvas.getContext("2d");
    resize();
    window.addEventListener("resize", resize);
    attachPointerEvents(fillCanvas);
  }

  function resize() {
    const rect = container.getBoundingClientRect();
    dpr = window.devicePixelRatio || 1;
    const prevData = animal ? fillCanvas.toDataURL() : null;
    [fillCanvas, outlineCanvas].forEach((c) => {
      c.width = rect.width * dpr;
      c.height = rect.height * dpr;
      c.style.width = rect.width + "px";
      c.style.height = rect.height + "px";
    });
    fillCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    outlineCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawOutline();
    if (prevData) {
      const img = new Image();
      img.onload = () => fillCtx.drawImage(img, 0, 0, rect.width, rect.height);
      img.src = prevData;
    }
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
    const rect = container.getBoundingClientRect();
    fillCtx.clearRect(0, 0, rect.width, rect.height);
    undoStack = [];
    redrawOutline();
    pushUndoSnapshot();
  }

  function redrawOutline() {
    const rect = container.getBoundingClientRect();
    outlineCtx.clearRect(0, 0, rect.width, rect.height);
    if (!animal) return;
    withDesignSpace(outlineCtx, (ctx) => {
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#3a3532";
      drawAnimalFull(ctx, animal);
      drawFaceDots(ctx, animal);
    });
  }

  function pushUndoSnapshot() {
    undoStack.push(fillCanvas.toDataURL());
    if (undoStack.length > 25) undoStack.shift();
  }

  function undo() {
    if (undoStack.length <= 1) return;
    undoStack.pop();
    const prev = undoStack[undoStack.length - 1];
    const img = new Image();
    const rect = container.getBoundingClientRect();
    img.onload = () => {
      fillCtx.clearRect(0, 0, rect.width, rect.height);
      fillCtx.drawImage(img, 0, 0, rect.width, rect.height);
    };
    img.src = prev;
  }

  function clear() {
    const rect = container.getBoundingClientRect();
    fillCtx.clearRect(0, 0, rect.width, rect.height);
    pushUndoSnapshot();
  }

  /* ---------------------- flood fill (paint bucket) ---------------------- */
  function hexToRgba(hex) {
    const h = hex.replace("#", "");
    const bigint = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255, 255];
  }

  function floodFill(startX, startY, fillColor) {
    const rect = container.getBoundingClientRect();
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    const sx = Math.round(startX * dpr);
    const sy = Math.round(startY * dpr);
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;

    const imgData = fillCtx.getImageData(0, 0, w, h);
    const data = imgData.data;
    // Combine outline pixels so fill cannot cross drawn lines.
    const outlineData = outlineCtx.getImageData(0, 0, w, h).data;

    const startIdx = (sy * w + sx) * 4;
    const startColor = [data[startIdx], data[startIdx + 1], data[startIdx + 2], data[startIdx + 3]];
    const [fr, fg, fb, fa] = hexToRgba(fillColor);
    const tolerance = 40;

    function matches(idx) {
      return (
        Math.abs(data[idx] - startColor[0]) <= tolerance &&
        Math.abs(data[idx + 1] - startColor[1]) <= tolerance &&
        Math.abs(data[idx + 2] - startColor[2]) <= tolerance &&
        Math.abs(data[idx + 3] - startColor[3]) <= tolerance
      );
    }
    function isOutline(idx) {
      return outlineData[idx + 3] > 80; // opaque-ish outline pixel blocks the fill
    }
    if (isOutline(startIdx)) return; // clicked directly on a line

    const stack = [[sx, sy]];
    const visited = new Uint8Array(w * h);
    let guard = 0;
    const maxIters = w * h * 2;

    while (stack.length && guard < maxIters) {
      guard++;
      const [x, y] = stack.pop();
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const vIdx = y * w + x;
      if (visited[vIdx]) continue;
      const idx = vIdx * 4;
      if (isOutline(idx)) continue;
      if (!matches(idx)) continue;
      visited[vIdx] = 1;
      data[idx] = fr; data[idx + 1] = fg; data[idx + 2] = fb; data[idx + 3] = fa;
      stack.push([x + 1, y]); stack.push([x - 1, y]);
      stack.push([x, y + 1]); stack.push([x, y - 1]);
    }
    fillCtx.putImageData(imgData, 0, 0);
  }

  /* ---------------------------- pointer input ----------------------------- */
  function getPos(evt) {
    const rect = fillCanvas.getBoundingClientRect();
    const point = evt.touches ? evt.touches[0] : evt;
    return { x: point.clientX - rect.left, y: point.clientY - rect.top };
  }

  function brushDot(x, y, erase) {
    fillCtx.save();
    fillCtx.globalCompositeOperation = erase ? "destination-out" : "source-over";
    fillCtx.fillStyle = brushColor;
    fillCtx.beginPath();
    fillCtx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
    fillCtx.fill();
    fillCtx.restore();
  }

  function attachPointerEvents(canvas) {
    let lastPt = null;
    const start = (e) => {
      e.preventDefault();
      const p = getPos(e);
      if (mode === "fill") {
        floodFill(p.x, p.y, brushColor);
        pushUndoSnapshot();
        return;
      }
      drawing = true;
      lastPt = p;
      brushDot(p.x, p.y, mode === "erase");
    };
    const move = (e) => {
      if (!drawing || mode === "fill") return;
      e.preventDefault();
      const p = getPos(e);
      const dist = Math.hypot(p.x - lastPt.x, p.y - lastPt.y);
      const steps = Math.max(1, Math.floor(dist / 3));
      for (let i = 1; i <= steps; i++) {
        const ix = lastPt.x + ((p.x - lastPt.x) * i) / steps;
        const iy = lastPt.y + ((p.y - lastPt.y) * i) / steps;
        brushDot(ix, iy, mode === "erase");
      }
      lastPt = p;
    };
    const end = () => {
      if (drawing) pushUndoSnapshot();
      drawing = false;
      lastPt = null;
    };
    canvas.addEventListener("mousedown", start);
    canvas.addEventListener("mousemove", move);
    window.addEventListener("mouseup", end);
    canvas.addEventListener("touchstart", start, { passive: false });
    canvas.addEventListener("touchmove", move, { passive: false });
    canvas.addEventListener("touchend", end);
    canvas.addEventListener("touchcancel", end);
  }

  function setColor(c) { brushColor = c; }
  function setSize(px) { brushSize = px; }
  function setMode(m) { mode = m; }

  function exportDataURL() {
    const rect = container.getBoundingClientRect();
    const off = document.createElement("canvas");
    off.width = rect.width * dpr;
    off.height = rect.height * dpr;
    const octx = off.getContext("2d");
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.fillStyle = "#FFFFFF";
    octx.fillRect(0, 0, rect.width, rect.height);
    octx.drawImage(fillCanvas, 0, 0, rect.width, rect.height);
    octx.drawImage(outlineCanvas, 0, 0, rect.width, rect.height);
    return off.toDataURL("image/png");
  }

  return { init, startAnimal, resize, undo, clear, setColor, setSize, setMode, exportDataURL };
})();
