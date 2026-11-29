const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));
const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const status = document.querySelector("#status");
const inputs = Array.from(document.querySelectorAll("fieldset input"));

function showTab(selected) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !active;
  }
}

for (const tab of tabs) {
  tab.addEventListener("click", () => showTab(tab));
  tab.addEventListener("keydown", (event) => {
    const index = tabs.indexOf(tab);
    const destination = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (destination === undefined) return;

    event.preventDefault();
    showTab(tabs[destination]);
    tabs[destination].focus();
  });
}

watchSettings((settings) => {
  for (const input of inputs) input.checked = settings[input.name];
  for (const panel of panels) panel.disabled = false;
});

document.addEventListener("change", async ({ target }) => {
  if (!inputs.includes(target)) return;

  const enabled = target.checked;
  target.disabled = true;
  status.textContent = "";

  try {
    await saveSetting(target.name, enabled);
  } catch (error) {
    target.checked = !enabled;
    status.textContent = "Could not save the setting.";
    console.error("cleanclean:", error);
  } finally {
    target.disabled = false;
  }
});
