(() => {
  const root = document.documentElement;
  const toggle = document.getElementById("themeToggle");
  const system = matchMedia("(prefers-color-scheme: dark)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const properties = [
    "--paper", "--field", "--edge", "--desk", "--dot", "--hover", "--picked", "--rule",
  ];
  let animation;
  let followSystem = !["light", "dark"].includes(preferredTheme);

  function syncButton() {
    const dark = root.dataset.theme === "dark";
    toggle.setAttribute("aria-pressed", String(dark));
    toggle.title = dark ? "Switch to light mode" : "Switch to dark mode";
  }

  function readPalette() {
    const style = getComputedStyle(root);
    return Object.fromEntries(properties.map(key => [key, style.getPropertyValue(key).trim()]));
  }

  function clearAnimation() {
    animation?.kill();
    animation = null;
    for (const key of properties) root.style.removeProperty(key);
    if (window.gsap) gsap.set(toggle, { clearProps: "transform" });
  }

  function apply(theme) {
    const animate = window.gsap && !reduced.matches && document.visibilityState === "visible";
    const previous = animate && readPalette();
    clearAnimation();
    root.dataset.theme = theme;
    syncButton();
    if (!animate) return;
    const next = readPalette();
    animation = gsap.timeline({ onComplete: clearAnimation })
      .fromTo(root, previous, { ...next, duration: 0.38, ease: "power3.out" })
      .fromTo(toggle, { rotation: theme === "dark" ? -100 : 100, scale: 0.72 },
        { rotation: 0, scale: 1, duration: 0.5,
        ease: "back.out(1.55)" }, 0);
  }

  syncButton();
  toggle.addEventListener("click", () => {
    followSystem = false;
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("smaran.theme", theme); } catch {}
    apply(theme);
  });
  system.addEventListener("change", e => {
    if (followSystem) apply(e.matches ? "dark" : "light");
  });
  reduced.addEventListener("change", clearAnimation);
})();
