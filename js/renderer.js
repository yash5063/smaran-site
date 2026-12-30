// The same layout calculation drives thumbnails, the preview and the exported PNG.
export function renderCard(
  ctx,
  { H, colors, frame, portrait, values: v, spiritual = [], place = (_, paint) => paint(), edits = {}, preview },
) {
  const [, , titleColor, ink, panel, contrast, accent, layout, background] = colors;
  const illustrated = layout === "illustrated";
  const deep = layout === "deep", pushpa = layout === "pushpa";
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
  // Positions are in export pixels, independent of the preview zoom.
  function layer(id, x, y, w, h, paint) {
    if (!h) return;
    place({ id, x, y: y + h / 2, w, h }, paint);
  }
  function editable(id, item, width = item.w) {
    return {
      h: item.h,
      paint(x, y) {
        layer(id, x, y, width, item.h, () => item.paint(x, y));
      },
    };
  }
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
        w: Math.min(w, Math.max(48, ...lines.map(line => ctx.measureText(line).width + 12))),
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
    const title = editable("Heading", text(
      v.title ? "॥ " + v.title + " ॥" : "",
      classic ? 70 : 60,
      titleColor,
      classic ? 624 : 890,
    ));
    const ph = Math.round(H * picture),
      top = classic ? Math.max(title.h + 36, Math.round(214 * scale)) : 40;
    if (!classic && !illustrated && !indigo) add(title);
    if (temple) {
      blocks.unshift(editable("Invocation", text(v.invocation, 38, titleColor, 930)));
      add(editable("Greeting", text(v.greeting, 34, titleColor)));
      const photos = spiritual.filter(Boolean);
      if (v.templeVisible || photos.length) {
        const h = Math.round(Math.min(278, ph * 0.55));
        add({
          h,
          paint(x, y) {
            if (v.templeVisible)
              contain(ctx, frame, x, y, photos.length ? 525 : 920, h, layer, "Mandir");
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
                h, layer, img === spiritual[0] ? "Deity" : "Guru",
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
    const name = text(full, sage && side ? 46 : 54,
      deep ? "#fffbea" : titleColor, deep ? 840 : infoWidth);
    const info = stack(
      [
        editable("Name", deep && name.h ? {
          h: name.h + 22,
          paint(x, y) {
            ctx.fillStyle = titleColor;
            ctx.beginPath();
            ctx.roundRect(70, y, width, this.h, 10);
            ctx.fill();
            ctx.strokeStyle = "#e5bd77";
            ctx.lineWidth = 2;
            ctx.strokeRect(77, y + 6, width - 14, this.h - 12);
            name.paint(x, y + 11);
          },
        } : name, deep ? width : name.w),
        editable("Dates", text(
          join([flank ? "" : birth, flank ? "" : death, label("ઉંમર", v.age)]),
          36,
          ink,
          infoWidth,
        )),
        editable("Location", text(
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
        )),
        editable("Tithi", text(label("તિથિ", v.tithi), 33, ink, infoWidth)),
      ],
      Math.max(4, gap / 2),
    );
    if (side) {
      const h = Math.max(info.h, Math.min(ph, 420));
      add({
        h,
        paint(x, y) {
          const p = Math.min(400, h);
          const cx = sage ? 830 : 253, py = y + (h - p) / 2;
          const pw = p * (sage ? 0.85 : 0.8);
          layer("Photo", cx, py, pw, p, () =>
            crop(ctx, portrait, v, cx, py, pw, p, accent, sage));
          info.paint(sage ? 360 : 720, y + (h - info.h) / 2);
        },
      });
    } else {
      if (v.showPhoto && !classic && !illustrated) {
        const photo = {
          h: ph,
          paint(x, y) {
            if (deep || pushpa) {
              memorialPortrait(ctx, portrait, v, x, y, ph, accent, deep);
            } else if (arch) {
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
        };
        const pw = deep || pushpa ? Math.min(850, ph * 2.15)
          : ph * (oval ? 0.76 : arch ? 0.78 : temple ? 0.8 : 1);
        add({
          h: ph,
          paint(x, y) {
            editable("Photo", photo, pw).paint(x, y);
            if (flank) {
              for (const [id, line, pos] of [["Birth", birth, 185], ["Passing", death, 895]]) {
                const item = editable(id, text(line, 34, ink, 250));
                item.paint(pos, y + (ph - item.h) / 2);
              }
            }
          },
        });
      }
      if (indigo) add(title);
      add(info);
    }
    if (!deep && !pushpa && (full || v.showPhoto) && (v.intro || message))
      add(editable("Divider", {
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
      }, 532));
    add(stack([
      editable("Opening", text(v.intro, 38, titleColor)),
      editable("Message", text(message, 35)),
    ], gap * 0.5));
    if (program || v.event) {
      const event = stack(
        [text(v.event, 42, contrast, 868), text(program, 34, contrast, 868)],
        gap * 0.5,
      );
      const inset = 10 + gap * 0.5;
      add(editable("Programme", {
        h: event.h + 2 * inset,
        paint(x, y) {
          ctx.fillStyle = panel;
          ctx.beginPath();
          ctx.roundRect(70, y, width, this.h, Math.min(25, this.h * 0.22));
          ctx.fill();
          if (arch || deep) {
            ctx.fillStyle = accent;
            ctx.fillRect(70, y, width, 2);
            ctx.fillRect(70, y + this.h - 2, width, 2);
          }
          event.paint(x, y + inset);
        },
      }, width));
    }
    const rows = [editable("Closing", text(v.sign, 37, titleColor, 760))];
    const familyWidth = classic ? 810 : 940;
    for (let i = 0; i < names.length; i += two ? 2 : 1) {
      const member = (name) => text(name, 34, ink, familyWidth / 2 - 14);
      rows.push(
        two && names[i + 1]
          ? columns(member(names[i]), member(names[i + 1]), familyWidth / 4)
          : text(names[i], 35, ink, familyWidth),
      );
    }
    add(stack([rows[0], editable("Family", stack(rows.slice(1), 2),
      two && names.length > 1 ? familyWidth : Math.max(0, ...rows.slice(1).map(row => row.w)))], 2));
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
          paintIllustration(ctx, frame, portrait, v, river, scale, font, titleColor, layer, edits);
        } else if (classic) {
          traditional(ctx, frame, portrait, v, top, start, H, layer, edits);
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
    deep: 0.235,
    pushpa: 0.22,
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
        : names.length >= (deep || pushpa ? 4 : 5)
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
        if (preview) {
          preview.repaint = session => {
            place = session.place;
            edits = session.edits;
            plan.paint();
          };
        }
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

function contain(ctx, img, cx, y, w, h, layer, id) {
  const s = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const a = img.naturalWidth * s,
    b = img.naturalHeight * s;
  layer(id, cx, y + (h - b) / 2, a, b, () =>
    ctx.drawImage(img, cx - a / 2, y + (h - b) / 2, a, b));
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
function traditional(ctx, frame, portrait, v, top, start, H, layer, edits) {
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

    piece(0, 214, 28, 850, 0, top, 28, start);
    piece(28, 214, 90, 850, 28, top, left, start);

    piece(990, 214, 1052, 850, right, top, 1052, start);
    piece(1052, 214, 1080, 850, 1052, top, 1080, start);
  }
  const band = Math.round(H * 0.102);
  piece(0, 850, 1080, 1710, 0, start, 1080, H - band);
  piece(0, 1710, 1080, 1920, 0, H - band, 1080, H);
  if (v.showPhoto) {
    const s = (start - top) / 636;
    const left = Math.round(540 - 450 * s);
    const center = () => piece(90, 214, 990, 850, left, top, 1080 - left, start);
    if (edits.Photo) {
      center();
      piece(248, 880, 832, 1516, 540 - 292*s, top, 540 + 292*s, start);
    }
    layer("Photo", 540, top, 584*s, start - top, () => {
      ctx.save();
      if (edits.Photo) {
        ctx.beginPath();
        ctx.rect(540 - 292*s, top, 584*s, start - top);
        ctx.clip();
      }
      crop(ctx, portrait, v, 540, top + 80*s, 330*s, 405*s, null, false);
      center();
      ctx.restore();
    });
  }
}

// Coordinates follow the original 864 × 1536 artwork. Keep the portrait
// proportional on shorter cards by extending the scenery on either side.
function paintIllustration(ctx, frame, portrait, v, river, scale, font, color, layer, edits) {
  ctx.save();
  ctx.scale(1.25, 1.25 * scale);
  const top = river ? 242 : 270;
  const end = river ? 588 : 630;
  const left = 432 - 155 * scale;
  // Source rectangles use the master artwork's coordinate system even on thumbnails.
  const sx = frame.naturalWidth / 864, sy = frame.naturalHeight / 1536;
  const piece = (x, y, w, h, dx, dy, dw, dh) =>
    ctx.drawImage(frame, x*sx, y*sy, w*sx, h*sy, dx, dy, dw, dh);
  const band = (x, w, dest, width) =>
    piece(x, top, w, end - top, dest, top, width, end - top);
  ctx.drawImage(frame, 0, 0, 864, 1536);
  if (scale < 1) {
    band(48, 229, 48, left - 48);
    band(277, 310, left, 310 * scale);
    band(587, 229, 864 - left, left - 48);
  }

  // Retain the supplied lettering when it matches the selected occasion.
  const original = river ? "ઉત્તરક્રિયા" : "અંતિમ યાત્રા";
  const [tx, ty, tw, th] = river ? [241, 79, 390, 115] : [183, 91, 510, 128];
  const custom = v.title !== original || v.cardFont !== "Gu" || edits.Heading;
  if (custom) piece(tx, 780, tw, th, tx, ty, tw, th);
  const [px, py, pw, ph] = river ? [253, 253, 310, 331] : [285, 278, 300, 310];
  const X = 432 + (px - 432) * scale;
  if (edits.Photo && v.showPhoto)
    piece(px, 764, pw, ph, X, py, pw * scale, ph);
  ctx.restore();
  if (v.title) layer("Heading", 540, ty*1.25*scale, tw*1.25, th*1.25*scale, () => {
    if (!custom) return;
    ctx.save();
    ctx.scale(1.25, 1.25 * scale);
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.font = font(72);
    ctx.fillText(v.title, 432, ty + th / 2 + 23, tw - 12);
    ctx.restore();
  });
  function drawPhoto() {
    ctx.save();
    ctx.scale(1.25, 1.25 * scale);
    if (edits.Photo && v.showPhoto)
      piece(px, py, pw, ph, X, py, pw * scale, ph);
    paintInset(ctx, portrait, v, river, scale);
    ctx.restore();
  }
  if (v.showPhoto)
    layer("Photo", (X + pw*scale/2)*1.25, py*1.25*scale, pw*1.25*scale, ph*1.25*scale, drawPhoto);
  else drawPhoto();
}

function paintInset(ctx, portrait, v, river, scale) {
  ctx.save();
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

// Draw in portrait-relative units so the ornaments follow the adaptive photo.
function memorialPortrait(ctx, img, v, x, y, h, accent, deep) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(h / 400, h / 400);
  const brass = ctx.createLinearGradient(-58, 0, 58, 0);
  ["#73400f", "#d39935", "#fff0ac", "#ab671a", "#eaba52", "#62300b"]
    .forEach((color, i) => brass.addColorStop(i / 5, color));
  function oval(cx, cy, rx, ry, color, angle = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, angle, 0, 2 * Math.PI);
    ctx.fill();
  }
  function flower(cx, cy, radius, tint) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(radius / 24, radius / 24);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      oval(0, -12, 7, 13, tint);
      oval(0, -8, 3, 8, "#ffffff55");
    }
    oval(0, 0, 6, 6, "#b56719");
    oval(-1, -1, 4, 4, "#ffcf5d");
    ctx.restore();
  }
  function lamp() {
    ctx.fillStyle = brass;
    ctx.beginPath();
    ctx.moveTo(-63, 347);
    ctx.quadraticCurveTo(-4, 333, -7, 189);
    ctx.quadraticCurveTo(-54, 180, -70, 146);
    ctx.lineTo(70, 146);
    ctx.quadraticCurveTo(54, 180, 7, 189);
    ctx.quadraticCurveTo(4, 333, 63, 347);
    ctx.fill();
    oval(0, 348, 63, 10, brass);
    oval(0, 340, 45, 7, brass);
    oval(0, 146, 71, 12, brass);
    oval(0, 145, 61, 7, "#723612");
    for (const [cy, r] of [[193, 21], [214, 14], [276, 18], [317, 30]])
      oval(0, cy, r, 6, brass);
    oval(0, 244, 16, 22, brass);
    const glow = ctx.createRadialGradient(0, 109, 4, 0, 109, 80);
    glow.addColorStop(0, "#ffce59aa");
    glow.addColorStop(1, "#ffce5900");
    oval(0, 109, 80, 80, glow);
    for (const [s, color] of [[1, "#e98515"], [0.67, "#fff8b7"]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 144);
      ctx.bezierCurveTo(-46*s, 137, 2, 144-62*s, 4, 144-85*s);
      ctx.bezierCurveTo(7, 144-55*s, 44*s, 134, 0, 144);
      ctx.fill();
    }
  }
  function incense() {
    for (const dx of [-44, 0, 44]) {
      ctx.strokeStyle = "#50423d";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(dx * 0.12, 296);
      ctx.lineTo(dx, 122);
      ctx.stroke();
      oval(dx, 122, 2.6, 4, "#df6027");
      ctx.strokeStyle = "#95879555";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dx, 114);
      ctx.bezierCurveTo(dx-26, 90, dx+30, 68, dx, 44);
      ctx.stroke();
    }
    oval(0, 329, 53, 8, brass);
    oval(0, 307, 32, 25, brass);
    oval(0, 286, 21, 6, brass);
    flower(-29, 326, 19, "#b8305c");
    flower(10, 332, 15, "#eeb55e");
  }
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.translate(sign * Math.min(350, 138000 / h), 0);
    ctx.scale(sign, 1);
    if (deep) lamp();
    else incense();
    ctx.restore();
  }
  if (deep) {
    ctx.fillStyle = "#71380e";
    ctx.fillRect(-163, 4, 326, 392);
    ctx.strokeStyle = "#e6bd6f";
    ctx.lineWidth = 4;
    ctx.strokeRect(-156, 11, 312, 378);
    crop(ctx, img, v, 0, 19, 296, 362, null, false);
  } else {
    crop(ctx, img, v, 0, 6, 352, 352, accent, true);
    for (const sign of [-1, 1]) {
      ctx.save();
      ctx.scale(sign, 1);
      for (let i = 0; i < 6; i++) {
        const dx = 30 + i * 22, cy = 362 - i * i * 2.4;
        oval(dx, cy, 12, 32, "#507454", 0.48);
        oval(dx + 10, cy + 9, 10, 30, "#899960", 1.25);
      }
      flower(129, 321, 16, "#e49ab4");
      flower(96, 342, 22, "#fff9e9");
      flower(65, 350, 24, "#b32d59");
      flower(34, 368, 21, "#f6b0bf");
      ctx.restore();
    }
    flower(0, 357, 32, "#fff9ed");
  }
  ctx.restore();
}
