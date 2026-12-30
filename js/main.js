import { setupLayout } from "./layout.js";
import { groups, themes, formats, occasions, artwork } from "./config.js?v=assets2";
import { setupForm } from "./form.js";
import { setupPortrait } from "./portrait.js";
import { setupExport } from "./export.js";
import { renderCard } from "./renderer.js?v=assets2";
const $ = (id) => document.getElementById(id);
const canvas = document.querySelector("#board canvas"),
  article = document.querySelector("article");
setupForm($, groups);
setupPortrait($, draw);
setupExport($, canvas);
const layout = setupLayout($, canvas, draw);
let cardFont = "Gu";
const fontChoices = [
  ["Gu", "Noto Serif Gujarati"],
  ["GuSans", "Noto Sans Gujarati"],
  ["GuHind", "Hind Vadodara"],
  ["GuMukta", "Mukta Vaani"],
  ["GuBaloo", "Baloo Bhai 2"],
  ["GuShrikhand", "Shrikhand"],
  ["GuRasa", "Rasa"],
  ["GuAnek", "Anek Gujarati"],
  ["GuMogra", "Mogra"],
  ["GuFarsan", "Farsan"],
];
const sampleText = "પ્રાર્થના";
let fontRequest = 0;
let fontPending = false;
for (const [family, name] of fontChoices) {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", name);
  button.setAttribute("aria-pressed", String(family === cardFont));
  const sample = document.createElement("span");
  sample.lang = "gu";
  sample.setAttribute("aria-hidden", "true");
  // A rendered sample would download its font before the user selected it.
  sample.style.fontFamily = "Gu, serif";
  sample.textContent = sampleText;
  button.append(sample, name);
  $("cardFonts").append(button);
  button.onclick = async () => {
    const request = ++fontRequest;
    fontPending = family !== cardFont;
    $("fontStatus").textContent = fontPending ? "Loading " + name + "…" : "";
    if (fontPending) {
      $("save").disabled = $("print").disabled = true;
      try {
        const faces = await document.fonts.load("bold 40px " + family, sampleText);
        if (!faces.length) throw new Error("Font unavailable");
      } catch {
        if (request !== fontRequest) return;
        fontPending = false;
        $("fontStatus").textContent = "Could not load " + name + ". Tap to retry.";
        draw();
        return;
      }
      if (request !== fontRequest) return;
    }
    fontPending = false;
    $("fontStatus").textContent = "";
    sample.style.fontFamily = family + ", Gu, serif";
    cardFont = family;
    for (const choice of $("cardFonts").children) {
      choice.setAttribute("aria-pressed", String(choice === button));
    }
    draw();
  };
}
const fields = groups.flatMap(([, , rows]) => rows.map(([id]) => id));
const privateFields = groups[0][2].map((row) => row[0]);
const occasionFields = [
  "title",
  "intro",
  "body",
  "event",
  "when",
  "from",
  "until",
  "viewing",
  "address",
  "destination",
  "schedule",
  "noteText",
  "sign",
];
const saved = new Map();
let current = "",
  theme = 0,
  format = 0,
  ready = false,
  galleryTimer,
  memorialNames = $("names").value,
  invitationNames = "સમસ્ત પટેલ પરિવાર";
const extras = [null, null];
let lastMemorialTheme = 0,
  pujaTheme = 5,
  previousTemple = false;
const labels = ["અવસાન", "અક્ષરનિવાસ"];
const messageDrafts = new Map();
function switchWording(wasTemple, isTemple) {
  if (current === "pancham" || wasTemple === isTemple) return;
  const oldKey = current + wasTemple,
    newKey = current + isTemple;
  const source = occasions[current].body;
  const spiritual = source.replace(
    "નું {date} અવસાન થયું છે.",
    " {date} અક્ષરનિવાસી થયાં છે.",
  );
  messageDrafts.set(oldKey, $("body").value);
  const oldDefault = wasTemple ? spiritual : source;
  const newDefault = isTemple ? spiritual : source;
  $("body").value =
    messageDrafts.get(newKey) ??
    ($("body").value === oldDefault ? newDefault : $("body").value);
  if ($("deathLabel").value === labels[Number(wasTemple)])
    $("deathLabel").value = labels[Number(isTemple)];
}
const images = {};
const thumbnails = {};
const loading = new Set();
const failed = new Set();
const visibleTiles = new Set();
let refreshTile;

function artworkReady(i, small = false) {
  const key = themes[i][1];
  const cache = small ? thumbnails : images;
  const id = small ? "thumb:" + key : key;
  if (!artwork[key] || cache[key] || (small && images[key])) return true;
  if (loading.has(id) || failed.has(id)) return false;
  loading.add(id);
  const img = new Image();
  img.fetchPriority = small ? "low" : "high";
  img.src = small ? artwork[key].replace("/templates/", "/templates/thumbs/").replace(/\.png$/, ".webp") : artwork[key];
  img.decode().then(
    () => { cache[key] = img; },
    () => { failed.add(id); },
  ).then(() => {
    loading.delete(id);
    if (!small && themes[theme][1] === key) draw();
    else if (cache[key]) for (const tile of visibleTiles) {
      if (themes[tiles.indexOf(tile)][1] === key) refreshTile?.(tile);
    }
  });
  return false;
}
const tiles = themes.map(([name], i) => {
  const button = document.createElement("button"),
    tile = document.createElement("canvas");
  tile.width = 216;
  tile.height = Math.round(formats[format][1] / 5);
  tile.setAttribute("aria-hidden", "true");
  button.append(tile, name);
  button.onclick = () => {
    const next = themes[i][7] === "temple";
    switchWording(previousTemple, next);
    previousTemple = next;
    theme = i;
    failed.delete(themes[i][1]);
    artworkReady(i);
    draw();
  };
  $("designs").append(button);
  return tile;
});
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) {
        visibleTiles.add(target);
        refreshTile?.(target);
      } else visibleTiles.delete(target);
    }
  });
  tiles.forEach(tile => observer.observe(tile));
} else {
  tiles.forEach(tile => visibleTiles.add(tile));
}
formats.forEach(([name, H], i) => {
  const button = document.createElement("button"),
    icon = document.createElement("i");
  icon.style.width = (18 * 1080) / H + "px";
  button.append(icon, name);
  button.onclick = () => {
    format = i;
    draw();
  };
  $("sizes").append(button);
});
function changeOccasion(key) {
  if (current === key) return;
  if (current === "pancham") pujaTheme = theme;
  else lastMemorialTheme = theme;
  if (current) {
    saved.set(current, {
      ...Object.fromEntries(occasionFields.map((id) => [id, $(id).value])),
      showPhoto: $("showPhoto").checked,
      wasTemple: previousTemple,
    });
    if (current === "pancham") invitationNames = $("names").value;
    else memorialNames = $("names").value;
  }
  current = key;
  const puja = key === "pancham",
    data = saved.get(key) || occasions[key];
  $("names").value = puja ? invitationNames : memorialNames;
  $("showPhoto").checked = data.showPhoto ?? !puja;
  for (const id of privateFields) $(id).parentElement.hidden = puja;
  $("full").closest("details").hidden = puja;
  for (const id of occasionFields) {
    $(id).value = data[id] ?? "";
    $(id).parentElement.hidden =
      !Object.hasOwn(occasions[key], id) &&
      !["noteText", "viewing"].includes(id);
  }
  $("viewing").parentElement.hidden = key !== "yatra";
  $("body").closest("section").querySelector("small").hidden = puja;
  $("when").parentElement.firstChild.textContent =
    key === "besanu" ? "Date" : "Date and time";
  theme = puja ? pujaTheme : lastMemorialTheme;
  previousTemple = themes[theme][7] === "temple";
  switchWording(data.wasTemple ?? false, previousTemple);
  if (!puja && labels.includes($("deathLabel").value))
    $("deathLabel").value = labels[Number(previousTemple)];
  draw();
}
$("occasion").onchange = () => changeOccasion($("occasion").value);
changeOccasion("yatra");
function readValues() {
  const data = {
    occasion: current,
    cardFont,
    showPhoto: $("showPhoto").checked,
    templeVisible: $("templeVisible").checked,
  };
  for (const id of [
    ...fields,
    "columns",
    "zoom",
    "x",
    "y",
    "invocation",
    "greeting",
  ]) {
    data[id] =
      fields.includes(id) && $(id).parentElement.hidden
        ? ""
        : String($(id).value ?? "").trim();
  }
  return data;
}
const preview = {};
let galleryFrame;
function draw(previewOnly = false) {
  if (!ready) return;
  const [ratio, H] = formats[format];
  clearTimeout(galleryTimer);
  cancelAnimationFrame(galleryFrame);
  refreshTile = undefined;
  // A drag only changes transforms. Keep the measured lines and block positions.
  if (previewOnly === true && preview.repaint) {
    const session = layout.begin(current + ":" + theme + ":" + H, canvas);
    preview.repaint(session);
    session.finish();
    return;
  }
  preview.repaint = null;
  $("devotion").hidden = themes[theme][7] !== "temple";
  if (canvas.height !== H) canvas.height = H;
  canvas.style.setProperty("--ratio", 1080 / H);
  $("pixels").textContent = "1080 × " + H + " px";
  $("info").textContent = ratio + " · 1080 × " + H;
  $("link").download =
    "Smaran-" + themes[theme][0].replaceAll(" ", "-") + "-1080x" + H + ".png";
  for (const [id, n] of [
    ["designs", theme],
    ["sizes", format],
  ]) {
    Array.from($(id).children).forEach((b, i) =>
      b.setAttribute("aria-pressed", String(n === i)),
    );
  }
  $("percent").value = $("zoom").value + "%";
  if (!artworkReady(theme)) {
    $("save").disabled = $("print").disabled = true;
    document.body.classList.add("invalid");
    $("surface").hidden = true;
    $("warn").textContent = failed.has(themes[theme][1])
      ? "Could not load this template. Select it again to retry."
      : "Loading template…";
    return;
  }
  $("surface").hidden = false;
  const values = readValues();
  function paint(target, i) {
    const colors = themes[i];
    const context = target.getContext("2d");
    const zoom = target.width / 1080;
    context.setTransform(zoom, 0, 0, zoom, 0, 0);
    const session = layout.begin(current + ":" + i + ":" + H, target);
    const ok = renderCard(context, {
      edits: session.edits,
      place: session.place,
      H,
      preview: target === canvas ? preview : null,
      frame: target === canvas ? images[colors[1]] : thumbnails[colors[1]] || images[colors[1]],
      colors,
      portrait: $("thumb"),
      values,
      spiritual: extras,
    });
    session.finish();
    return ok;
  }
  const valid = paint(canvas, theme);
  $("warn").textContent = valid
    ? ""
    : "Try Simple Elegance, 9:16, automatic columns or shorter text.";
  $("save").disabled = $("print").disabled = !valid || fontPending;
  document.body.classList.toggle("invalid", !valid);
  galleryTimer = setTimeout(() => {
    const queue = new Set();
    function paintNext() {
      galleryFrame = null;
      const tile = queue.values().next().value;
      queue.delete(tile);
      if (queue.size) galleryFrame = requestAnimationFrame(paintNext);
      if (!visibleTiles.has(tile)) return;
      const i = tiles.indexOf(tile);
      const height = Math.round(H / 5);
      if (tile.height !== height) tile.height = height;
      if (!artworkReady(i, true)) return;
      tile.parentElement.classList.toggle("overflow", !paint(tile, i));
    }
    galleryFrame = null;
    refreshTile = tile => {
      queue.add(tile);
      if (galleryFrame === null) galleryFrame = requestAnimationFrame(paintNext);
    };
    visibleTiles.forEach(refreshTile);
  }, 300);
}
for (const [i, id] of ["deity", "guru"].entries()) {
  const input = $(id);
  let version = 0;
  const clear = $(i ? "clearGuru" : "clearDeity");
  clear.hidden = true;
  clear.onclick = () => {
    version++;
    input.value = "";
    extras[i] = null;
    clear.hidden = true;
    $("devotionNote").textContent = "";
    draw();
  };
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    const request = ++version,
      img = new Image(),
      url = URL.createObjectURL(file);
    try {
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
        throw Error();
      img.src = url;
      await img.decode();
      if (request !== version) return;
      extras[i] = img;
      clear.hidden = false;
      $("devotionNote").textContent = "";
      draw();
    } catch {
      if (request === version)
        $("devotionNote").textContent = "Choose a valid PNG, JPG or WebP.";
    } finally {
      URL.revokeObjectURL(url);
    }
  };
}
$("save").disabled = $("print").disabled = true;
artworkReady(theme);
Promise.all([
  $("thumb").decode(),
  document.fonts.load("bold 40px Gu", "શાંતિ"),
])
  .then(() => {
    ready = true;
    draw();
  })
  .catch(
    () => ($("warn").textContent = "Could not load the editor. Please reload."),
  );
$("form").onsubmit = (e) => e.preventDefault();
document.querySelector("aside").oninput = (e) => {
  if (e.target.type !== "file" && e.target.id !== "occasion") draw();
};
$("reset").onclick = () => {
  if (confirm("Remove the photos and restore the sample details?")) {
    $("form").reset();
    location.reload();
  }
};
$("expand").onclick = () => {
  const large = article.classList.toggle("large");
  $("expand").lastChild.textContent = large ? "Fit" : "Enlarge";
  article.scrollTop = 0;
};
