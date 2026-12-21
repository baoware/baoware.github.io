// darkroom and the hearts, on every page
{
  const one = (s) => document.querySelector(s);

  // darkroom, remembered between visits
  document.body.insertAdjacentHTML("beforeend", '<button class="safelight" aria-label="Darkroom"></button>');
  one(".safelight").onclick = () => {
    const dark = document.documentElement.classList.toggle("dark");
    dark ? localStorage.setItem("darkroom", 1) : localStorage.removeItem("darkroom");
  };

  // tiny hearts
  const heart = one(".made span");
  if (heart) heart.onclick = () => {
    for (let n = 0; n < 7; n++) {
      const h = document.createElement("i");
      h.textContent = "♥";
      h.style.cssText = `left: ${heart.offsetLeft + 4 + Math.random() * 10}px; top: ${heart.offsetTop}px; font-size: ${0.5 + Math.random() * 0.5}em;
        --dx: ${Math.random() * 60 - 30}px; --turn: ${Math.random() * 60 - 30}deg; animation-delay: ${n * 0.07}s`;
      h.onanimationend = () => h.remove();
      heart.parentElement.append(h);
    }
  };
}
