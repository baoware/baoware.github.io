// fills in the tapas list, the posts and the photo viewer from js/posts.js
const nameOf = (p) => p.src.replace(".jpg", "");
const thumb = (p) => `/images/thumbs/${nameOf(p)}.webp`;
const view = (p) => `/images/view/${nameOf(p)}.webp`;  // screen sized, for the viewer
const warm = (p) => { const img = new Image(); img.fetchPriority = "low"; img.src = view(p); };

const find = (s) => document.querySelector(s);

// viewer photos for what's on screen, only if you stay on it, so a click opens it sharp
const onScreen = new IntersectionObserver((seen) => seen.forEach(({ target, isIntersecting }) => {
  clearTimeout(target.timer);
  if (isIntersecting && !navigator.connection?.saveData) target.timer = setTimeout(() => {
    onScreen.unobserve(target);
    warm(target.photo);
  }, 300);
}));

// thumbnails six at a time, always what's on screen now first, from the top down
let queue = [], going = [], busy = 0, done = [], settle;
const settled = new Promise((ok) => { settle = ok; });
const place = (tile) => {
  const { top, bottom, left } = tile.getBoundingClientRect();
  return (bottom < 0 ? 1e6 - bottom : Math.round(top / 40)) * 1e4 + left;  // scrolled past goes last
};
function pump() {
  // a photo shows once the ones asked for before it are in
  while (going[0]?.loaded) {
    going[0].classList.add("in");
    done.push(going.shift());
  }
  if (busy < 6) queue.sort((a, b) => place(a) - place(b));
  while (busy < 6 && queue.length) {
    const tile = queue.shift(), img = tile.firstElementChild;
    going.push(tile);
    busy++;
    img.onload = img.onerror = () => { busy--; tile.loaded = true; pump(); };
    img.src = thumb(tile.photo);
  }
  // the viewer photos wait until every thumbnail is in
  if (busy) return;
  done.splice(0).forEach((tile) => onScreen.observe(tile));
  settle();
}
// up to half a screen ahead
const nearby = new IntersectionObserver((seen) => {
  seen.filter((e) => e.isIntersecting).forEach(({ target }) => {
    nearby.unobserve(target);
    queue.push(target);
  });
  pump();
}, { rootMargin: "50% 0px" });

// photo grid
let shown = [];
function drawGrid(grid, photos) {
  shown = photos;
  grid.innerHTML = photos.map((p) =>
    `<button class="tile" aria-label="Open photo" style="aspect-ratio: ${p.ratio}"><img alt="Photograph"></button>`).join("");
  [...grid.children].forEach((tile, i) => {
    tile.photo = photos[i];
    // a new small nudge and gap every visit, so no page lays out the same twice
    const [x, y, r, g] = [1, 2, 3, 4].map(() => Math.random() * 2 - 1);
    tile.style.cssText += `; --jx: ${x * 6}px; --jy: ${y * 4}px; --jr: ${r * 0.5}deg; --gap: ${g * 10}px`;
    nearby.observe(tile);
    // start early, before the click, but never slow the thumbnails
    tile.onpointerenter = tile.onpointerdown = () => { if (!busy) warm(photos[i]); };
    tile.onclick = () => { shown = photos; openPhoto(i); };
  });
}

// tapas index, the posts and then the favorites
const everything = POSTS.flatMap((p) => p.photos);
const kind = (p) => p.kind || (p.photos.length ? "photos" : "extras");
if (find("[data-posts]")) {
  find("[data-posts]").innerHTML = POSTS.map((p) =>
    `<article class="entry">
      <h2 class="item-title"><a class="hl ${kind(p)}" href="/tapas/${p.slug}/">${p.title}</a></h2>
      ${p.summary ? `<p class="dim">${p.summary}</p>` : ""}
    </article>`).join("") +
    `<article class="entry">
      <h2 class="item-title"><button class="surprise hl photos" data-surprise>Surprise me!!!</button></h2>
    </article>`;
  drawGrid(find("[data-favorites]"),
    everything.filter((p) => p.best).sort((a, b) => a.best - b.best));
}

// single post
const root = find("[data-post]");
if (root) {
  const post = POSTS.find((p) => p.slug === root.dataset.post);
  root.innerHTML =
    `<header class="col page-head">
      <h1>${post.title}</h1>
    </header>
    <div class="col story">${post.body.join("")}</div>
    <div class="grid"></div>`;
  drawGrid(find(".grid"), post.photos);
}

// photo viewer, the browser's dialog handles Escape and focus
// the arrow is eb garamond's, whose web version leaves it out
const ARROW = '<svg viewBox="50 -472 900 360" aria-hidden="true"><path transform="scale(1 -1)" d="M719 112Q709 112 709 119Q709 120 709 121Q709 122 710 123Q722 154 738 180Q754 207 772 229Q789 251 806 269H63Q55 269 52 274Q50 279 50 283Q50 291 54 298Q58 306 66 310Q73 315 81 315H806Q790 332 773 354Q756 375 741 400Q726 424 716 449Q710 463 712 468Q714 472 720 472Q727 472 735 469Q743 466 747 461Q768 439 790 418Q812 396 835 376Q858 356 884 338Q909 320 938 305Q950 298 950 292Q950 288 948 286Q947 284 937 279Q908 264 882 246Q857 228 834 208Q811 188 789 166Q767 145 746 123Q742 119 734 116Q726 112 719 112Z"/></svg>';
document.body.insertAdjacentHTML("beforeend",
  `<dialog class="viewer" aria-label="Photo viewer" tabindex="-1">
    <img alt="Photograph">
    <p></p>
    <button class="again hl photos">another one</button>
    <button class="prev" aria-label="Previous photo">${ARROW}</button>
    <button class="next" aria-label="Next photo">${ARROW}</button>
    <button class="close" aria-label="Close">x</button>
  </dialog>`);
const viewer = find(".viewer"), info = find(".viewer p"), again = find(".again");
let picture = find(".viewer img"), current = 0, full = null;

function show(i) {
  const photoAt = (n) => shown[(n + shown.length) % shown.length];
  const p = photoAt(i), random = viewer.classList.contains("surprising");
  const still = () => shown[current] === p;  // not skipped past yet
  current = shown.indexOf(p);
  // swap in a new img only once it has loaded, so the old photo never stretches
  const load = (src) => {
    const img = new Image();
    img.alt = "Photograph";
    img.style.setProperty("--r", p.ratio);
    img.onload = () => {
      if (!still() || picture.src.endsWith(view(p))) return;
      picture.replaceWith(img);
      picture = img;
    };
    img.src = src;
    return img;
  };
  // drop the download of a photo already skipped past
  if (full && !full.complete) full.src = "";
  full = load(view(p));
  const arrived = full.decode().catch(() => {});
  // the blurry preview is only for slow connections
  setTimeout(() => { if (still() && !full.complete) load(thumb(p)); }, 300);
  // the neighbours load once this one is in, so fast clicks don't pile up downloads
  arrived.then(() => { if (still()) (random ? [1, 2] : [1, -1]).forEach((d) => warm(photoAt(current + d))); });
  // another one waits for the photo, and at least a second
  again.ariaDisabled = "true";
  Promise.all([arrived, new Promise((ok) => setTimeout(ok, 1000))])
    .then(() => { if (still()) again.ariaDisabled = "false"; });
  info.textContent = random ? p.gear : `${p.gear}  ·  ${current + 1} / ${shown.length}`;
  history.replaceState(null, "", (random ? "#surprise/" : "#p/") + nameOf(p));
}
function openPhoto(i, surprising = false) {
  viewer.classList.toggle("surprising", surprising);
  // an empty picture holds the space until the photo is in
  picture.src = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>";
  picture.style.setProperty("--r", shown[i].ratio);
  show(i);
  viewer.showModal();
  viewer.focus();
}

function step(d) {
  if (viewer.classList.contains("surprising") && again.ariaDisabled === "true") return;
  show(current + d);
}
find(".prev").onclick = () => step(-1);
find(".next").onclick = again.onclick = () => step(1);
find(".close").onclick = () => viewer.close();
viewer.onclose = () => history.replaceState(null, "", location.pathname);
viewer.onkeydown = (e) => {
  if (e.key === "ArrowLeft") step(-1);
  if (e.key === "ArrowRight") step(1);
};

// swipe on phones, two fingers are a pinch zoom so ignore those
let startX = null;
viewer.ontouchstart = (e) => { startX = e.touches.length === 1 ? e.touches[0].clientX : null; };
viewer.ontouchend = (e) => {
  const dx = startX === null ? 0 : e.changedTouches[0].clientX - startX;
  startX = null;
  if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
};

// surprise me, every photo in a random order
const surprise = find("[data-surprise]");
// the next deck is shuffled early so its first photo is already there on click
const shuffled = () => {
  const deck = [...everything].sort(() => Math.random() - 0.5);
  settled.then(() => warm(deck[0]));
  return deck;
};
let deck = surprise && shuffled();
if (surprise) surprise.onclick = () => {
  shown = deck;
  openPhoto(0, true);
  deck = shuffled();
};

// links like /tapas/italy/#p/italy-04 open that photo
const wanted = location.hash.split("/")[1];
const at = shown.findIndex((p) => nameOf(p) === wanted), found = everything.find((p) => nameOf(p) === wanted);
if (location.hash.startsWith("#p/") && at >= 0) openPhoto(at);
// on the tapas page anything else is a surprise, so a reload stays one
else if (surprise && found) {
  shown = [found, ...deck.filter((p) => p !== found)];
  openPhoto(0, true);
}
