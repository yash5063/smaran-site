export function setupForm($, groups) {
  for (const [i, [icon, label, rows]] of groups.entries()) {
    const d = document.createElement("details");
    d.open = i === 0;
    d.innerHTML =
      '<summary data-icon="' +
      icon +
      '">' +
      label +
      "</summary><section>" +
      rows
        .map(
          ([id, l, v, h]) =>
            "<label>" +
            l +
            (h
              ? '<textarea id="' +
                id +
                '" rows="' +
                h +
                '">' +
                v +
                "</textarea>"
              : '<input id="' + id + '" value="' + v + '">') +
            "</label>",
        )
        .join("") +
      (i === 1
        ? "<small>{name}, {relation} and {date} use your personal details. Keep these tags for automatic updates.</small>"
        : "") +
      "</section>";
    $("form").append(d);
  }
  $("names").parentElement.insertAdjacentHTML(
    "beforebegin",
    '<label>Family layout<select id="columns"><option value="auto">Auto</option><option value="one">One column</option><option value="two">Two columns</option></select></label>',
  );
  const icons = {
    reset: "M3 11a9 9 0 1 1 2 7M3 4v7h7",
    print: "M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM18 11h1",
    save: "M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6",
    upload: "M12 16V3M7 8l5-5 5 5M3 15v6h18v-6",
    photo:
      "M3 3h18v18H3zM3 18l6-6 4 4 3-3 5 5M17 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    person: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
    message: "M4 3h16v18H4zM8 8h8M8 12h8M8 16h4",
    pin: "M12 22S4 14 4 9a8 8 0 0 1 16 0q0 5-8 13M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    family:
      "M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21a8 7 0 0 1 16 0M17 4q6 4 0 7m1 3q4 1 4 7",
    expand: "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
  };
  document
    .querySelectorAll("[data-icon]")
    .forEach((e) =>
      e.insertAdjacentHTML(
        "afterbegin",
        '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
          icons[e.dataset.icon] +
          '"/></svg>',
      ),
    );
}
