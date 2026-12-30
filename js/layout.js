const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

function fit(base, x, y, scale, H) {
  const s = clamp(scale, 0.25, Math.min(4, 1080 / base.w, H / base.h));
  const w = base.w * s, h = base.h * s;
  return {
    id: base.id, base, w, h, s,
    x: clamp(x, w / 2, 1080 - w / 2),
    y: clamp(y, h / 2, H - h / 2),
  };
}

export function setupLayout($, canvas, draw) {
  const surface = $("surface"), border = $("selection"), picker = $("element");
  const documents = new Map();
  let doc, items = [], selected = "", active = false, drag, raf;
  const current = () => items.find(item => item.id === selected);
  const px = () => 1080 / canvas.getBoundingClientRect().width;

  function controls() {
    const item = current();
    $("customize").textContent = active ? "Done" : "Edit layout";
    $("customize").setAttribute("aria-pressed", String(active));
    $("layoutTools").hidden = !active;
    surface.classList.toggle("editing", active);
    border.hidden = !active || !item;
    if (!active) return;
    const ids = items.map(i => i.id).sort();
    if (picker.dataset.ids !== ids.join("|")) {
      picker.dataset.ids = ids.join("|");
      picker.replaceChildren(new Option("Select element", ""),
        ...ids.map(id => new Option(id, id)));
    }
    picker.value = item ? selected : "";
    $("shrink").disabled = $("grow").disabled = !item;
    $("undo").disabled = !doc?.past.length;
    $("redo").disabled = !doc?.future.length;
    $("restore").disabled = !doc?.edits[selected];
    $("autoLayout").disabled = !doc || !Object.keys(doc.edits).length;
    if (!item) return;
    const { x, y, w, h } = item;
    Object.assign(border.style, {
      left: (x - w / 2) / 10.8 + "%",
      top: (y - h / 2) * 100 / canvas.height + "%",
      width: w / 10.8 + "%",
      height: h * 100 / canvas.height + "%",
    });
  }

  // Keep adjustments relative to the auto layout. Typing still reflows the card.
  function begin(key, target) {
    if (!documents.has(key)) documents.set(key, { edits: {}, past: [], future: [] });
    const state = documents.get(key);
    const main = target === canvas;
    if (main && doc !== state) {
      cancel();
      doc = state;
      selected = "";
    }
    const edits = state.edits, boxes = [], moved = new Map();
    const ctx = target.getContext("2d");
    const H = Number(key.split(":").pop());
    return {
      edits,
      place(base, paint) {
        const e = edits[base.id];
        if (!e) {
          boxes.push({ ...base, base, s: 1 });
          paint();
          return;
        }
        const box = fit(base, base.x + e.dx, base.y + e.dy, e.s, H);
        moved.set(base.id, () => {
          boxes.push(box);
          ctx.save();
          ctx.translate(box.x, box.y);
          ctx.scale(box.s, box.s);
          ctx.translate(-base.x, -base.y);
          paint();
          ctx.restore();
        });
      },
      finish() {
        // Edited objects paint over the background in order of last adjustment.
        for (const id of Object.keys(edits)) moved.get(id)?.();
        if (main) {
          items = boxes;
          if (!current()) selected = "";
          controls();
        }
      },
    };
  }
  function select(id) {
    selected = id;
    active = true;
    controls();
    canvas.focus({ preventScroll: true });
  }
  function record(before) {
    if (before === doc.edits) return;
    doc.past.push(before);
    if (doc.past.length > 60) doc.past.shift();
    doc.future.length = 0;
    draw();
  }
  function history(from, to) {
    if (drag || !doc?.[from].length) return;
    doc[to].push(doc.edits);
    doc.edits = doc[from].pop();
    draw();
  }
  function update(box) {
    const { base, x, y, s, id } = box;
    const next = { ...doc.edits };
    delete next[id];
    if (Math.abs(x - base.x) > 0.01 || Math.abs(y - base.y) > 0.01 || Math.abs(s - 1) > 0.0001)
      next[id] = { dx: x - base.x, dy: y - base.y, s };
    doc.edits = next;
  }
  function adjust(dx, dy, factor) {
    const item = current();
    if (!item || drag) return;
    const before = doc.edits;
    update(fit(item.base, item.x + dx, item.y + dy, item.s * factor, canvas.height));
    record(before);
  }
  $("customize").onclick = () => {
    if (drag) return;
    active = !active;
    selected = "";
    controls();
  };
  picker.onchange = () => select(picker.value);
  $("undo").onclick = () => history("past", "future");
  $("redo").onclick = () => history("future", "past");
  $("shrink").onclick = () => adjust(0, 0, 1 / 1.1);
  $("grow").onclick = () => adjust(0, 0, 1.1);
  $("restore").onclick = () => {
    const before = doc.edits;
    doc.edits = { ...before };
    delete doc.edits[selected];
    record(before);
  };
  $("autoLayout").onclick = () => {
    const before = doc.edits;
    doc.edits = {};
    record(before);
  };
  canvas.onkeydown = e => {
    if (!active || drag) return;
    const keys = { ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0] };
    if (e.key === "Escape") select("");
    else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z")
      $(e.shiftKey ? "redo" : "undo").click();
    else if (Object.hasOwn(keys, e.key)) {
      const [dx, dy] = keys[e.key], step = e.shiftKey ? 10 : 1;
      adjust(dx * step, dy * step, 1);
    } else return;
    e.preventDefault();
  };

  function hit(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * px(), y = (e.clientY - rect.top) * px();
    return items.findLast(b => Math.abs(b.x - x) <= b.w / 2 && Math.abs(b.y - y) <= b.h / 2);
  }
  // First touch can still scroll. After selection, the card owns the gesture.
  canvas.onclick = e => {
    if (!active && hit(e)) select(hit(e).id);
  };
  surface.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || drag || (!active && e.pointerType === "touch")) return;
    const corner = e.target.dataset.corner;
    const item = corner ? current() : hit(e);
    if (!item) {
      if (active) select("");
      return;
    }
    e.preventDefault();
    select(item.id);
    surface.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, item, corner, before: doc.edits,
      x: e.clientX, y: e.clientY, ratio: px() };
  };
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const { item: b, corner, ratio } = drag;
    const dx = (e.clientX - drag.x) * ratio, dy = (e.clientY - drag.y) * ratio;
    if (!drag.changed && Math.hypot(dx, dy) < 2 * ratio) return;
    drag.changed = true;
    let x = b.x + dx, y = b.y + dy, s = b.s;
    if (corner) {
      const sx = corner.endsWith("e") ? 1 : -1, sy = corner.startsWith("s") ? 1 : -1;
      const ax = b.x - sx * b.w / 2, ay = b.y - sy * b.h / 2;
      const max = Math.min(4 / b.s, (sx > 0 ? 1080 - ax : ax) / b.w,
        (sy > 0 ? canvas.height - ay : ay) / b.h);
      const k = clamp(1 + (dx * sx * b.w + dy * sy * b.h) / (b.w ** 2 + b.h ** 2),
        0.25 / b.s, max);
      x = ax + sx * b.w * k / 2;
      y = ay + sy * b.h * k / 2;
      s *= k;
    } else {
      if (Math.abs(x - 540) < ratio * 4) x = 540;
      if (Math.abs(y - canvas.height / 2) < ratio * 4) y = canvas.height / 2;
      surface.classList.toggle("snapX", x === 540);
      surface.classList.toggle("snapY", y === canvas.height / 2);
    }
    update(fit(b.base, x, y, s, canvas.height));
    if (!raf) raf = requestAnimationFrame(() => { raf = null; draw(true); });
  }
  function cancel() {
    if (!drag) return;
    doc.edits = drag.before;
    drag = null;
    cancelAnimationFrame(raf);
    raf = null;
    surface.classList.remove("snapX", "snapY");
  }
  surface.onpointermove = move;
  surface.onpointerup = e => {
    if (drag?.id !== e.pointerId) return;
    move(e);
    const before = drag.before;
    // record() paints the final position and schedules the gallery refresh.
    cancelAnimationFrame(raf);
    raf = null;
    drag = null;
    surface.classList.remove("snapX", "snapY");
    record(before);
  };
  surface.onpointercancel = surface.onlostpointercapture = e => {
    if (drag?.id !== e.pointerId) return;
    cancel();
    draw();
  };
  return { begin };
}
