export function setupPortrait($, draw) {
  let custom = false;
  $("upload").onclick = () => $("file").click();
  $("file").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    const url = URL.createObjectURL(file),
      img = new Image();
    img.src = url;
    try {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
        throw Error();
      await img.decode();
      const old = $("thumb");
      img.id = "thumb";
      img.alt = "Your portrait";
      old.replaceWith(img);
      if (custom) URL.revokeObjectURL(old.src);
      custom = true;
      $("showPhoto").checked = true;
      $("move").hidden = false;
      $("zoom").value = 100;
      $("x").value = $("y").value = 0;
      $("note").textContent = "Photo stays on this device.";
      draw();
    } catch {
      URL.revokeObjectURL(url);
      $("note").textContent = "Try a valid JPG, PNG or WebP.";
    }
  };
}
