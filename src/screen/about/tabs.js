// A row of tabs: a click or the arrow keys choose one, and only its panel shows. The Tab key stops once at the row.
export function addTabs(row) {
  const tabs = [...row.querySelectorAll("[role=tab]")];

  function show(index) {
    tabs.forEach((tab, i) => {
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      tab.setAttribute("aria-selected", i === index);
      tab.tabIndex = i === index ? 0 : -1;
      panel.hidden = i !== index;
    });
  }

  const KEYS = {
    ArrowLeft: (index) => (index + tabs.length - 1) % tabs.length,
    ArrowRight: (index) => (index + 1) % tabs.length,
    Home: () => 0,
    End: () => tabs.length - 1,
  };

  row.addEventListener("click", ({ target }) => {
    const index = tabs.indexOf(target.closest("[role=tab]"));
    if (index !== -1) {
      show(index);
    }
  });
  row.addEventListener("keydown", (event) => {
    const next = KEYS[event.key]?.(tabs.indexOf(event.target));
    if (next !== undefined) {
      event.preventDefault();
      show(next);
      tabs[next].focus();
    }
  });
  return show;
}
