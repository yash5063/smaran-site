export function setupExport($, canvas) {
  $("closeExport").onclick = () => document.querySelector("dialog").close();
  $("print").onclick = () => window.print();
  $("save").onclick = () => {
    if ($("save").disabled) return;
    const a = $("link"),
      img = $("result");
    img.onload = () => {
      $("status").textContent =
        "PNG · " +
        img.naturalWidth +
        " × " +
        img.naturalHeight +
        " · " +
        Math.round(bytes / 1024) +
        " KB";
    };
    const url = canvas.toDataURL("image/png"),
      bytes = url.length * 0.75;
    a.href = img.src = url;
    document.querySelector("dialog").showModal();
    a.click();
  };
}
