import { groups, themes, formats } from "./config.js";
import { setupForm } from "./form.js";
import { setupPortrait } from "./portrait.js";
import { setupExport } from "./export.js";
import { renderCard } from "./renderer.js";
const $ = (id) => document.getElementById(id),
  canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d"),
  article = document.querySelector("article");

setupForm($, groups);
setupPortrait($, draw);
setupExport($, canvas);
const fields = groups
  .flatMap(([, , rows]) => rows.map(([id]) => id))
  .concat(["zoom", "x", "y"]);
const val = (id) => $(id).value.trim();
let theme = 0,
  format = 0;
const frames = themes.map(([label, src], i) => {
  const image = new Image();
  image.alt = "";
  image.src = src;
  const b = document.createElement("button");
  b.append(image, label);
  b.onclick = () => {
    theme = i;
    draw();
  };
  $("designs").append(b);
  return image;
});
formats.forEach(([label, H], i) => {
  const b = document.createElement("button"),
    icon = document.createElement("i");
  icon.style.width = (18 * 1080) / H + "px";
  b.append(icon, label);
  b.onclick = () => {
    format = i;
    draw();
  };
  $("sizes").append(b);
});

let ready = false;
function draw() {
  if (!ready) return;
  const [ratio, H] = formats[format],
    frame = frames[theme];
  if (canvas.height !== H) canvas.height = H;
  canvas.style.setProperty("--ratio", 1080 / H);
  $("pixels").textContent = "1080 × " + H + " px";
  $("info").textContent = ratio + " · 1080 × " + H;
  $("link").download =
    "Smaran-" + themes[theme][0].replace(" ", "-") + "-1080x" + H + ".png";
  for (const [id, n] of [
    ["designs", theme],
    ["sizes", format],
  ]) {
    Array.from($(id).children).forEach((b, i) =>
      b.setAttribute("aria-pressed", String(n === i)),
    );
  }

  $("percent").value = val("zoom") + "%";
  const values = Object.fromEntries(fields.map((id) => [id, val(id)]));
  const bad = !renderCard(ctx, {
    H,
    frame,
    colors: themes[theme],
    portrait: $("thumb"),
    values,
  });
  $("warn").textContent = bad
    ? "Text is too long. Shorten it before downloading."
    : "";
  $("save").disabled = $("print").disabled = bad;
}
$("save").disabled = $("print").disabled = true;
Promise.all([
  ...frames.map((f) => f.decode()),
  $("thumb").decode(),
  document.fonts.load("bold 40px Gu", "શાંતિ"),
  document.fonts.load("40px Gu", "શાંતિ"),
])
  .then(() => {
    ready = true;
    draw();
  })
  .catch(
    () =>
      ($("warn").textContent =
        "Could not load artwork or fonts. Please reload."),
  );
$("form").onsubmit = (e) => e.preventDefault();
document.querySelector("aside").oninput = (e) => {
  if (e.target.id !== "file") draw();
};
$("reset").onclick = () => {
  if (confirm("Remove your photo and restore all sample details?")) {
    $("form").reset();
    location.reload();
  }
};
$("expand").onclick = () => {
  let large = article.classList.toggle("large");
  $("expand").lastChild.textContent = large ? "Fit" : "Enlarge";
  article.scrollTop = 0;
};
