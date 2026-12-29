// The same layout calculation drives thumbnails, the preview and the exported PNG.
export function renderCard(
  ctx,
  { H, colors, frame, portrait, values: v, spiritual = [] },
) {
  const [, , titleColor, ink, panel, contrast, accent, layout, background] = colors;
  const illustrated = layout === "illustrated";
  const arch = layout === "arch", sage = layout === "sage", indigo = layout === "indigo";
  const river = colors[1] === "river";
  const classic = layout === "classic" || layout === "compact";
  const temple = layout === "temple",
    side = (layout === "side" || sage) && v.showPhoto,
    oval = layout === "oval" && v.showPhoto;
  const scale = H / 1920,
    width = 940;
  const join = (parts, sep = "  •  ") => parts.filter(Boolean).join(sep);
  const label = (name, value) => (value ? join([name, value], " ") : "");
  const full = v.full ? label(v.prefix, v.full) : "";
  const birth = label("જન્મ", v.birth),
    death = label(v.deathLabel, v.date);
  const names = v.names
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  const message = v.body
    .replace(
      /\{(name|relation|date)\}/g,
      (_, key) =>
        ({ name: full, relation: v.relation, date: label("તા.", v.date) })[key],
    )
    .replace(/ +/g, " ")
    .trim();
  const address =
    v.occasion === "yatra" && v.destination && v.address
      ? v.address + " ખાતેથી " + v.destination + " જવા માટે નીકળશે."
      : join([v.address, v.destination], "\n");
  const program = join(
    [
      label("અંતિમ દર્શન", v.viewing),
      join([v.when, join([v.from, v.until], " થી ")]),
      v.schedule,
      address,
      v.noteText,
    ],
    "\n",
  );
  const family = v.cardFont || "Gu";
  const font = (size) => `bold ${size}px ${family}, Gu, Georgia, serif`;
  // Plan each block before painting. A name remains in its own row even if it wraps.
  function measure(factor, picture, gap, two) {
    const unit = Math.sqrt(scale) * factor;
    let valid = true;
    function text(value, size, color = ink, w = width) {
      const px = Math.max(23, Math.round(size * unit)),
        step = Math.ceil(px * 1.37);
      ctx.font = font(px);
      const lines = [];
      for (const part of value.split("\n")) {
        let line = "";
        for (const word of part.trim().split(/\s+/)) {
          if (!word) continue;
          const next = join([line, word], " ");
          if (ctx.measureText(next).width > w) {
            if (line) lines.push(line);
            line = word;
            if (ctx.measureText(word).width > w) valid = false;
          } else line = next;
        }
        if (line) lines.push(line);
      }
      return {
        h: lines.length * step,
        paint(x, y) {
          ctx.fillStyle = color;
          ctx.font = font(px);
          ctx.textAlign = "center";
          lines.forEach((line, i) =>
            ctx.fillText(line, x, y + step * (i + 0.5) + px * 0.31),
          );
        },
      };
    }
    function stack(children, padding = gap) {
      const items = children.filter((item) => item?.h);
      return {
        h:
          items.reduce((n, item) => n + item.h, 0) +
          Math.max(0, items.length - 1) * padding,
        paint(x, y) {
          for (const item of items) {
            item.paint(x, y);
            y += item.h + padding;
          }
        },
      };
    }
    function columns(left, right, distance) {
      return {
        h: Math.max(left.h, right.h),
        paint(x, y) {
          left.paint(x - distance, y);
          right.paint(x + distance, y);
        },
      };
    }
    const blocks = [];
    const add = (item) => {
      if (item?.h) blocks.push(item);
    };
    const title = text(
      v.title ? "॥ " + v.title + " ॥" : "",
      classic ? 70 : 60,
      titleColor,
      classic ? 624 : 890,
    );
    const ph = Math.round(H * picture),
      top = classic ? Math.max(title.h + 36, Math.round(214 * scale)) : 40;
    if (!classic && !illustrated && !indigo) add(title);
    if (temple) {
      blocks.unshift(text(v.invocation, 38, titleColor, 930));
      add(text(v.greeting, 34, titleColor));
      const photos = spiritual.filter(Boolean);
      if (v.templeVisible || photos.length) {
        const h = Math.round(Math.min(278, ph * 0.55));
        add({
          h,
          paint(x, y) {
            if (v.templeVisible)
              contain(ctx, frame, x, y, photos.length ? 525 : 920, h);
            photos.forEach((img, i) =>
              contain(
                ctx,
                img,
                x +
                  (v.templeVisible
                    ? i
                      ? 365
                      : -365
                    : photos.length === 1
                      ? 0
                      : i
                        ? 210
                        : -210),
                y,
                v.templeVisible ? 185 : 365,
                h,
              ),
            );
          },
        });
      }
    }
    const infoWidth = side ? 555 : width;
    const flank =
      oval &&
      birth &&
      death &&
      [birth, death].every((t) => {
        ctx.font = font(Math.max(23, Math.round(34 * unit)));
        return (
          t.split(/\s+/).every((word) => ctx.measureText(word).width <= 250) &&
          text(t, 34, ink, 250).h <= ph * 0.85
        );
      });
    const info = stack(
      [
        text(full, sage && side ? 46 : 54, titleColor, infoWidth),
        text(
          join([flank ? "" : birth, flank ? "" : death, label("ઉંમર", v.age)]),
          36,
          ink,
          infoWidth,
        ),
        text(
          join(
            [
              label("મૂળ ગામ", v.village),
              label("તા.", v.taluka),
              label("જી.", v.district),
              label("હાલ", v.residence),
            ],
            ", ",
          ),
          34,
          ink,
          infoWidth,
        ),
        text(label("તિથિ", v.tithi), 33, ink, infoWidth),
      ],
      Math.max(4, gap / 2),
    );
    if (side) {
      const h = Math.max(info.h, Math.min(ph, 420));
      add({
        h,
        paint(x, y) {
          const p = Math.min(400, h);
          crop(
            ctx,
            portrait,
            v,
            sage ? 830 : 253,
            y + (h - p) / 2,
            p * (sage ? 0.85 : 0.8),
            p,
            accent,
            sage,
          );
          info.paint(sage ? 360 : 720, y + (h - info.h) / 2);
        },
      });
    } else {
      if (v.showPhoto && !classic && !illustrated) {
        add({
          h: ph,
          paint(x, y) {
            if (arch) {
              const w = ph * 0.78;
              ctx.save();
              ctx.beginPath();
              ctx.roundRect(x - w / 2, y, w, ph, [w / 2, w / 2, 5, 5]);
              ctx.strokeStyle = accent;
              ctx.lineWidth = 10;
              ctx.stroke();
              ctx.clip();
              crop(ctx, portrait, v, x, y, w, ph, null, false);
              ctx.restore();
            } else if (oval) {
              const w = ph * 0.76;
              ctx.drawImage(frame, x - w / 2, y, w, ph);
              crop(
                ctx,
                portrait,
                v,
                x - w * 0.008,
                y + ph * 0.071,
                w * 0.89,
                ph * 0.85,
                accent,
                true,
              );
              if (flank)
                for (const [line, pos] of [
                  [birth, 185],
                  [death, 895],
                ]) {
                  const b = text(line, 34, ink, 250);
                  b.paint(pos, y + (ph - b.h) / 2);
                }
            } else
              crop(
                ctx,
                portrait,
                v,
                x,
                y,
                ph * (temple ? 0.8 : 1),
                ph,
                accent,
                true,
              );
          },
        });
      }
      if (indigo) add(title);
      add(info);
    }
    if ((full || v.showPhoto) && (v.intro || message))
      add({
        h: arch || indigo || sage ? 36 : 3,
        paint(x, y) {
          ctx.fillStyle = accent;
          if (arch || indigo || sage) {
            ctx.fillRect(x - 225, y + 18, 174, 2);
            ctx.fillRect(x + 51, y + 18, 174, 2);
            petals(ctx, x, y + 33, sage ? 3 : 5);
            return;
          }
          ctx.fillRect(x - 266, y, 532, 2);
        },
      });
    add(stack([text(v.intro, 38, titleColor), text(message, 35)], gap * 0.5));
    if (program || v.event) {
      const event = stack(
        [text(v.event, 42, contrast, 868), text(program, 34, contrast, 868)],
        gap * 0.5,
      );
      const inset = 10 + gap * 0.5;
      add({
        h: event.h + 2 * inset,
        paint(x, y) {
          ctx.fillStyle = panel;
          ctx.beginPath();
          ctx.roundRect(70, y, width, this.h, Math.min(25, this.h * 0.22));
          ctx.fill();
          if (arch) {
            ctx.fillStyle = accent;
            ctx.fillRect(70, y, width, 2);
            ctx.fillRect(70, y + this.h - 2, width, 2);
          }
          event.paint(x, y + inset);
        },
      });
    }
    const rows = [text(v.sign, 37, titleColor, 760)];
    const familyWidth = classic ? 810 : 940;
    for (let i = 0; i < names.length; i += two ? 2 : 1) {
      const member = (name) => text(name, 34, ink, familyWidth / 2 - 14);
      rows.push(
        two && names[i + 1]
          ? columns(member(names[i]), member(names[i + 1]), familyWidth / 4)
          : text(names[i], 35, ink, familyWidth),
      );
    }
    add(stack(rows, 2));
    const start = illustrated
      ? Math.round((river ? 735 : 795) * scale)
      : top + (classic && v.showPhoto ? ph : 0),
      bottom = illustrated ? Math.round((river ? 222 : 128) * scale) : classic ? Math.round(144 * scale) : 44;
    const spare = H - start - bottom - stack(blocks).h;
    return {
      valid: valid && spare >= 0,
      spare,
      paint() {
        ctx.fillStyle =
          background ?? (layout === "minimal" ? "#fffeFA" : oval ? "#fff7f2" : "#fff7e9");
        ctx.fillRect(0, 0, 1080, H);
        if (illustrated) {
          paintIllustration(ctx, frame, portrait, v, river, scale, font, titleColor);
        } else if (classic) {
          traditional(ctx, frame, portrait, v, top, start, H);
          title.paint(540, (top - title.h) / 2 + 5);
        } else {
          ctx.strokeStyle = accent;
          ctx.lineWidth = 3;
          ctx.strokeRect(19, 19, 1042, H - 38);
          if (sage || arch || indigo) {
            ctx.fillStyle = accent;
            for (const dx of [1, -1]) for (const dy of [1, -1]) {
              ctx.save();
              ctx.translate(dx === 1 ? 19 : 1061, dy === 1 ? 19 : H - 19);
              ctx.scale(dx, dy);
              if (sage) {
                ctx.rotate(Math.PI * 0.75);
                petals(ctx, 0, 0, 3, 2.1);
              } else {
                ctx.beginPath();
                ctx.arc(0, 0, 44, 0, Math.PI / 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(16, 16, 5, 0, 2 * Math.PI);
                ctx.fill();
              }
              ctx.restore();
            }
          } else if (layout !== "minimal") {
            ctx.lineWidth = 1;
            ctx.strokeRect(28, 28, 1024, H - 56);
          }
        }
        const extra = spare / (blocks.length + 1);
        stack(blocks, gap + extra).paint(540, start + extra);
      },
    };
  }
  const size = {
    arch: 0.24,
    sage: 0.21,
    indigo: 0.19,
    illustrated: 0,
    classic: 0.329,
    compact: 0.217,
    side: 0.228,
    minimal: 0.165,
    oval: 0.29,
    temple: 0.2,
  }[layout];
  const modes =
    v.columns === "two"
      ? [true]
      : v.columns === "one"
        ? [false]
        : names.length >= 5
          ? [true, false]
          : [false, true];
  // First tighten spacing, then reduce the portrait and finally the type.
  for (const [factor, pic, space] of [
    [1, 1, 22],
    [1, 1, 12],
    [1, 0.83, 10],
    [0.95, 0.78, 9],
    [0.9, 0.74, 8],
    [0.84, 0.68, 7],
    [0.78, 0.63, 6],
    [0.72, 0.58, 5],
  ]) {
    for (const two of modes) {
      const plan = measure(factor, size * pic, Math.round(space * scale), two);
      if (plan.valid) {
        plan.paint();
        return true;
      }
    }
  }
  ctx.fillStyle = "#fff8ee";
  ctx.fillRect(0, 0, 1080, H);
  ctx.fillStyle = indigo || ink === "#fff8e5" ? "#49291a" : ink;
  ctx.font = font(40);
  ctx.textAlign = "center";
  ctx.fillText("Content needs more space", 540, H / 2 - 30);
  ctx.fillText("Try 9:16 or Simple Elegance", 540, H / 2 + 40);
  return false;
}

function petals(ctx, x, y, count, size = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  const half = (count - 1) / 2;
  ctx.rotate(-half * 0.59);
  for (let i = -half; i <= half; i++) {
    const length = 36 - Math.abs(i) * 3;
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.quadraticCurveTo(-13, -19, 0, -length);
    ctx.quadraticCurveTo(13, -19, 0, -3);
    ctx.fill();
    ctx.rotate(0.59);
  }
  ctx.restore();
}

function contain(ctx, img, cx, y, w, h) {
  const s = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const a = img.naturalWidth * s,
    b = img.naturalHeight * s;
  ctx.drawImage(img, cx - a / 2, y + (h - b) / 2, a, b);
}
function crop(ctx, img, v, x, y, w, h, accent, ellipse) {
  const s =
    (Math.max(w / img.naturalWidth, h / img.naturalHeight) * Number(v.zoom)) /
    100;
  const a = img.naturalWidth * s,
    b = img.naturalHeight * s;
  ctx.save();
  ctx.beginPath();
  if (ellipse) ctx.ellipse(x, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  else ctx.roundRect(x - w / 2, y, w, h, accent ? 14 : 0);
  if (accent) {
    ctx.lineWidth = 9;
    ctx.strokeStyle = accent;
    ctx.stroke();
  }
  ctx.clip();
  ctx.drawImage(
    img,
    x - a / 2 + ((a - w) * v.x) / 200,
    y + (h - b) / 2 + ((b - h) * v.y) / 200,
    a,
    b,
  );
  ctx.restore();
}
function traditional(ctx, frame, portrait, v, top, start, H) {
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
  piece(0, 0, 1080, 214, 0, 0, 1080, top);
  if (v.showPhoto) {
    const s = (start - top) / 636,
      left = Math.round(540 - 450 * s),
      right = 1080 - left;
    crop(ctx, portrait, v, 540, top + 80 * s, 330 * s, 405 * s, null, false);
    piece(0, 214, 28, 850, 0, top, 28, start);
    piece(28, 214, 90, 850, 28, top, left, start);
    piece(90, 214, 990, 850, left, top, right, start);
    piece(990, 214, 1052, 850, right, top, 1052, start);
    piece(1052, 214, 1080, 850, 1052, top, 1080, start);
  }
  const band = Math.round(H * 0.102);
  piece(0, 850, 1080, 1710, 0, start, 1080, H - band);
  piece(0, 1710, 1080, 1920, 0, H - band, 1080, H);
}

// Coordinates follow the original 864 × 1536 artwork. Keep the portrait
// proportional on shorter cards by extending the scenery on either side.
function paintIllustration(ctx, frame, portrait, v, river, scale, font, color) {
  ctx.save();
  ctx.scale(1.25, 1.25 * scale);
  const top = river ? 242 : 270;
  const end = river ? 588 : 630;
  const left = 432 - 155 * scale;
  const band = (x, w, dest, width) =>
    ctx.drawImage(frame, x, top, w, end - top, dest, top, width, end - top);
  ctx.drawImage(frame, 0, 0, 864, 1536);
  if (scale < 1) {
    band(48, 229, 48, left - 48);
    band(277, 310, left, 310 * scale);
    band(587, 229, 864 - left, left - 48);
  }

  // Retain the supplied lettering when it matches the selected occasion.
  const original = river ? "ઉત્તરક્રિયા" : "અંતિમ યાત્રા";
  if (v.title !== original || (v.cardFont && v.cardFont !== "Gu")) {
    const [x, y, w, h] = river ? [241, 79, 390, 115] : [183, 91, 510, 128];
    ctx.drawImage(frame, x, 780, w, h, x, y, w, h);
    if (v.title) {
      ctx.fillStyle = color;
      ctx.textAlign = "center";
      ctx.font = font(72);
      ctx.fillText(v.title, 432, y + h / 2 + 23, w - 12);
    }
  }

  ctx.translate(432, 0);
  ctx.scale(scale, 1);
  ctx.beginPath();
  // Trace the inner gold edge and leave the flowers in front of the photo.
  if (river) {
    ctx.moveTo(-87, 268);
    ctx.lineTo(88, 268);
    ctx.quadraticCurveTo(90, 279, 103, 281);
    ctx.lineTo(103, 521);
    ctx.quadraticCurveTo(90, 524, 89, 534);
    ctx.lineTo(-58, 534);
    ctx.lineTo(-78, 514);
    ctx.quadraticCurveTo(-78, 476, -101, 475);
    ctx.lineTo(-101, 281);
    ctx.quadraticCurveTo(-89, 279, -87, 268);
  } else {
    ctx.moveTo(-80, 293);
    ctx.lineTo(79, 293);
    ctx.quadraticCurveTo(82, 302, 91, 304);
    ctx.lineTo(91, 496);
    ctx.lineTo(68, 513);
    ctx.lineTo(34, 529);
    ctx.quadraticCurveTo(0, 486, -30, 529);
    ctx.lineTo(-69, 512);
    ctx.lineTo(-92, 498);
    ctx.lineTo(-92, 304);
    ctx.quadraticCurveTo(-82, 301, -80, 293);
  }
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = river ? "#dedbd5" : "#e5dbcf";
  ctx.fillRect(-105, 265, 210, 274);
  if (v.showPhoto)
    crop(ctx, portrait, v, 0, river ? 267 : 292, river ? 208 : 186,
      river ? 269 : 240, null, false);
  ctx.restore();
}
