const hiddenClass = "x-cleaner-hidden";
const disclosurePattern =
  /\b(?:ai[-\s‐‑–]+generated|generated (?:with|by|using) (?:an? )?(?:ai|midjourney|dall[·\s-]?e|stable diffusion|grok|chatgpt)|(?:made|created) (?:with|using) (?:generative ai|ai|midjourney|dall[·\s-]?e|stable diffusion|grok|chatgpt))\b/i;
const imageControls = new Map();

function updateImageControl(photo) {
  let control = imageControls.get(photo);
  if (!control) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "x-cleaner-image-toggle";
    if (photo.slot) button.slot = photo.slot;

    control = { button, revealed: false };
    imageControls.set(photo, control);

    button.addEventListener("click", (event) => {
      event.stopPropagation();
      control.revealed = !control.revealed;
      renderImageControl(photo, control);
    });
  }

  if (photo.previousElementSibling !== control.button) photo.before(control.button);
  renderImageControl(photo, control);
}

function renderImageControl(photo, { button, revealed }) {
  const label = revealed ? "Hide image" : "Show likely AI image";
  if (button.textContent !== label) button.textContent = label;
  button.setAttribute("aria-expanded", String(revealed));
  photo.classList.toggle(hiddenClass, !revealed);
}

function updateAiImages(flaggedPhotos) {
  for (const [photo, { button }] of imageControls) {
    if (flaggedPhotos.has(photo)) continue;

    photo.classList.remove(hiddenClass);
    button.remove();
    imageControls.delete(photo);
  }
  for (const photo of flaggedPhotos) updateImageControl(photo);
}
