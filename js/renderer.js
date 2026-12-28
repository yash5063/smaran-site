// Coordinates use a 1080 x 1920 reference layout. Scale artwork separately from type.
export function renderCard(ctx, { H, frame, colors, portrait, values }) {
  const val = (id) => values[id];
  const [, , wine, brown, panel, cream, accent] = colors;
  let bad = false;
  function block(str, center, width, height, size, bold = true, color = brown) {
    if (!str) return;
    let lines = [];
    for (; size >= 19; size--) {
      ctx.font = (bold ? "bold " : "") + size + "px Gu, Georgia, serif";
      lines = [];
      for (let part of str.split("\n")) {
        let line = "";
        for (let word of part.trim().split(/\s+/)) {
          let next = line ? line + " " + word : word;
          if (line && ctx.measureText(next).width > width) {
            lines.push(line);
            line = word;
          } else line = next;
        }
        if (line) lines.push(line);
      }
      if (
        lines.length * size * 1.36 <= height &&
        lines.every((l) => ctx.measureText(l).width <= width)
      )
        break;
    }
    if (size < 19) {
      bad = true;
      return;
    }
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    lines.forEach((l, i) =>
      ctx.fillText(
        l,
        540,
        center + (i - (lines.length - 1) / 2) * size * 1.36 + size * 0.31,
      ),
    );
  }
  const img = portrait,
    s =
      (Math.max(330 / img.naturalWidth, 405 / img.naturalHeight) *
        val("zoom")) /
      100,
    w = img.naturalWidth * s,
    h = img.naturalHeight * s;

  ctx.fillStyle = "#eee3cd";
  ctx.fillRect(0, 0, 1080, H);
  const scale = H / 1920,
    offset = 540 * (1 - scale);
  ctx.save();
  ctx.translate(offset, 0);
  ctx.scale(scale, scale);
  ctx.save();
  ctx.beginPath();
  ctx.rect(375, 294, 330, 405);
  ctx.clip();
  ctx.drawImage(
    img,
    540 - w / 2 + ((w - 330) * val("x")) / 200,
    496 - h / 2 + ((h - 405) * val("y")) / 200,
    w,
    h,
  );
  ctx.restore();
  ctx.restore();
  // Keep the portrait and flowers proportional. Extend only paper around them.
  if (H === 1920) ctx.drawImage(frame, 0, 0, 1080, H);
  else {
    const piece = (x, y, r, b, X, Y, R, B) =>
      ctx.drawImage(
        frame,
        (x * frame.naturalWidth) / 1080,
        (y * frame.naturalHeight) / 1920,
        ((r - x) * frame.naturalWidth) / 1080,
        ((b - y) * frame.naturalHeight) / 1920,
        X,
        Y,
        R - X,
        B - Y,
      );
    const low = Math.round(850 * scale),
      high = Math.round(218 * scale),
      left = Math.round(offset + 90 * scale),
      right = 1080 - left;
    piece(0, 0, 1080, 218, 0, 0, 1080, high);
    piece(0, 218, 28, 850, 0, high, 28, low);
    piece(28, 218, 90, 850, 28, high, left, low);
    piece(90, 218, 990, 850, left, high, right, low);
    piece(990, 218, 1052, 850, right, high, 1052, low);
    piece(1052, 218, 1080, 850, 1052, high, 1080, low);
    piece(0, 850, 1080, 1920, 0, low, 1080, H);
  }
  const fit = (str, y, width, height, size, bold = true, color = brown) =>
    block(
      str,
      y * scale,
      width,
      height * scale,
      Math.round(size * Math.sqrt(scale)),
      bold,
      color,
    );
  fit(
    val("title") ? "॥  " + val("title") + "  ॥" : "",
    134,
    615,
    130,
    73,
    true,
    wine,
  );
  fit(val("full"), 911, 948, 112, 54, true, wine);
  fit(val("date") ? "તા. " + val("date") : "", 995, 890, 64, 39);
  ctx.fillStyle = accent;
  ctx.fillRect(145, 1044 * scale, 370, 2);
  ctx.fillRect(565, 1044 * scale, 370, 2);
  ctx.save();
  ctx.translate(540, 1045 * scale);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-7, -7, 14, 14);
  ctx.restore();
  fit(val("intro"), 1090, 925, 66, 38, true, wine);
  fit(
    val("body").replace(/\{(name|date|relation)\}/g, (_, id) =>
      val(id === "name" ? "full" : id),
    ),
    1204,
    950,
    163,
    35,
  );
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.roundRect(70, 1310 * scale, 940, 237 * scale, 32 * scale);
  ctx.fill();
  fit(val("event"), 1356, 880, 62, 42, true, cream);
  fit(
    [val("when"), val("address")].filter(Boolean).join("\n"),
    1460,
    884,
    146,
    34,
    true,
    cream,
  );
  fit(val("sign"), 1594, 755, 63, 38, true, wine);
  fit(val("names"), 1723, 720, 196, 35);
  return !bad;
}
