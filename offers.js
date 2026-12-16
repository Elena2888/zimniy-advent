const promoButton = document.querySelector("[data-promo]");
const promoStatus = document.querySelector(".winter-copy-status");
promoButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(promoButton.dataset.promo);
    promoStatus.textContent = "Промокод скопирован";
  } catch {
    promoStatus.textContent = "Скопируй промокод вручную";
  }
});

const navigation = document.querySelector(".main-nav");
function closeNavigation(except) {
  for (const entry of navigation.querySelectorAll("details[open]")) {
    if (entry !== except) entry.open = false;
  }
}

navigation.addEventListener("toggle", (event) => {
  if (event.target.open) closeNavigation(event.target);
}, true);
navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) closeNavigation();
});
document.addEventListener("click", (event) => {
  if (!navigation.contains(event.target)) closeNavigation();
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  closeNavigation();
});
