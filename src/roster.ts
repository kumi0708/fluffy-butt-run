import { active, animals } from "./animals";
import { snacks } from "./snacks";
import { icon } from "./icons";

export function openRoster(select: (index: number) => void) {
  const dialog = document.createElement("dialog");
  dialog.className = "roster";
  dialog.setAttribute("aria-labelledby", "rosterTitle");
  dialog.innerHTML =
    '<header><h2 id="rosterTitle">だれと走る？</h2><button aria-label="閉じる">×</button></header><div class="cards"></div>';
  const cards = dialog.querySelector(".cards")!;
  dialog.querySelector("button")!.onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  dialog.onclose = () => dialog.remove();
  for (const [i, animal] of animals.entries()) {
    const food = snacks[animal.name as keyof typeof snacks];
    const card = document.createElement("button");
    card.dataset.animal = String(i);
    card.setAttribute("aria-pressed", String(animal === active));
    card.innerHTML =
      '<span class="portrait"></span><b>' +
      animal.name +
      '</b><small><canvas width="64" height="64"></canvas>' +
      food +
      "</small>";
    const portrait = card.querySelector<HTMLElement>(".portrait")!;
    portrait.style.backgroundSize = animals.length * 100 + "% 100%";
    portrait.style.backgroundPosition =
      (i * 100) / (animals.length - 1) + "% 0";
    card
      .querySelector("canvas")!
      .getContext("2d")!
      .drawImage(icon(food), 0, 0, 64, 64);
    card.onclick = () => {
      select(i);
      dialog.close();
    };
    cards.append(card);
  }
  document.body.append(dialog);
  dialog.showModal();
  dialog.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
}
