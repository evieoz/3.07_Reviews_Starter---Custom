// =============================================
// MAPLE STREET BAKERY — 3.07 REVIEWS
// Designed by Evie Oslislo
// =============================================

const API_URL =
  "https://script.google.com/macros/s/AKfycbzcwtXmLZRJYP6kFXldhb5iwbWorlij9Ho9mCGq3o5GYjo4P4il63RpYj5E-DUp0kXN/exec";

const $ = (id) => document.getElementById(id);

let allReviews = [];
let activeFilter = "all";

const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

// =============================================
// GOOGLE SHEETS — GET AND POST
// =============================================

async function loadReviews() {
  const response = await fetch(API_URL, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Could not load reviews.");
  }

  const data = await response.json();

  if (!Array.isArray(data)) {
    throw new Error("Invalid review data.");
  }

  return data;
}

function clean(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

function stars(rating) {
  const number = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));

  return "★".repeat(number) + "☆".repeat(5 - number);
}

function updateStats() {
  const total = allReviews.length;

  const sum = allReviews.reduce(
    (total, review) => total + Number(review.rating),
    0,
  );

  const average = total ? (sum / total).toFixed(1) : "0.0";

  $("average-rating").textContent = average;
  $("review-count").textContent = total;

  $("five-star-count").textContent = allReviews.filter(
    (review) => Number(review.rating) === 5,
  ).length;
}

function showReviews(reviews) {
  const container = $("reviews");

  if (reviews.length === 0) {
    container.innerHTML = "<p>No love letters match this filter yet.</p>";
    return;
  }

  container.innerHTML = reviews
    .map(
      (review) => `
        <article class="review">
            <div class="review-top">

                <div class="avatar">
                    ${clean(
                      String(review.name || "?")
                        .charAt(0)
                        .toUpperCase(),
                    )}
                </div>

                <div>
                    <div class="review-name">
                        ${clean(review.name)}
                    </div>

                    <div class="review-date">
                        ${clean(review.date)}
                    </div>
                </div>

                <div class="review-stars"
                     aria-label="${Number(review.rating)} out of 5 stars">
                    ${stars(review.rating)}
                </div>

            </div>

            ${
              review.order
                ? `
                <span class="order-tag">
                    ♡ Ordered: ${clean(review.order)}
                </span>
            `
                : ""
            }

            <p class="review-comment">
                ${clean(review.comment)}
            </p>
        </article>
    `,
    )
    .join("");
}

function applyFilters() {
  let reviews = [...allReviews];

  if (activeFilter !== "all") {
    reviews = reviews.filter(
      (review) => Number(review.rating) === Number(activeFilter),
    );
  }

  const sort = $("sort-reviews").value;

  if (sort === "oldest") {
    reviews.reverse();
  }

  if (sort === "highest") {
    reviews.sort((a, b) => Number(b.rating) - Number(a.rating));
  }

  if (sort === "lowest") {
    reviews.sort((a, b) => Number(a.rating) - Number(b.rating));
  }

  $("summary").textContent =
    `Showing ${reviews.length} of ${allReviews.length} reviews`;

  showReviews(reviews);
}

async function startReviews() {
  $("reviews").innerHTML = "<p>Loading love letters...</p>";

  try {
    allReviews = await loadReviews();

    updateStats();
    applyFilters();
  } catch (error) {
    $("reviews").innerHTML =
      "<p>Unable to load reviews. Please refresh and try again.</p>";

    console.error(error);
  }
}

// Sends the review object to Apps Script so it can
// save the information in a new Google Sheet row.

async function sendReview(review) {
  const response = await fetch(API_URL, {
    method: "POST",
    body: JSON.stringify(review),
  });

  if (!response.ok) {
    throw new Error("Could not submit review.");
  }

  const reply = await response.json();

  if (reply.result !== "success") {
    throw new Error(reply.message || "Unable to save review.");
  }

  return reply;
}

function showMessage(message, type) {
  $("message").textContent = message;
  $("message").className = type;
}

async function postReview(event) {
  event.preventDefault();

  const review = {
    name: $("name").value.trim(),
    rating: Number($("rating").value),
    comment: $("comment").value.trim(),
    order: $("order").value,
  };

  if (
    !review.name ||
    !review.comment ||
    !review.order ||
    !Number.isInteger(review.rating) ||
    review.rating < 1 ||
    review.rating > 5
  ) {
    showMessage("Please complete every field and select your stars.", "error");
    return;
  }

  const button = $("submit-button");

  button.disabled = true;
  button.textContent = "Sending your love letter...";

  showMessage("", "");

  try {
    await sendReview(review);

    $("review-form").reset();
    setRating(0);
    $("counter").textContent = "0 / 500";

    activeFilter = "all";

    document.querySelectorAll(".filter").forEach((button) => {
      button.classList.toggle("active", button.dataset.filter === "all");
    });

    $("sort-reviews").value = "newest";

    showMessage("Thank you! Your love letter has been received. ♡", "success");

    celebrate();

    await startReviews();
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    button.disabled = false;
    button.textContent = "Send with love ♡";
  }
}

// =============================================
// CLICKABLE RATING STARS
// =============================================

const ratingMessages = [
  "Select your stars",
  "1 star — Not quite right",
  "2 stars — Could be better",
  "3 stars — Pretty good",
  "4 stars — Lovely experience",
  "5 stars — Absolutely loved it!",
];

function setRating(value) {
  $("rating").value = value;
  $("rating-label").textContent = ratingMessages[value];

  document.querySelectorAll(".star-picker button").forEach((button) => {
    const selected = Number(button.dataset.rating) <= value;

    button.classList.toggle("selected", selected);

    button.setAttribute(
      "aria-pressed",
      String(Number(button.dataset.rating) === value),
    );
  });
}

document.querySelectorAll(".star-picker button").forEach((button) => {
  button.addEventListener("click", () => {
    setRating(Number(button.dataset.rating));
  });

  button.addEventListener("mouseenter", () => {
    const value = Number(button.dataset.rating);

    document.querySelectorAll(".star-picker button").forEach((star) => {
      star.classList.toggle("preview", Number(star.dataset.rating) <= value);
    });
  });

  button.addEventListener("mouseleave", () => {
    document.querySelectorAll(".star-picker button").forEach((star) => {
      star.classList.remove("preview");
    });
  });
});

// =============================================
// FILTERS AND MENU BUTTONS
// =============================================

document.querySelectorAll(".filter").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;

    document.querySelectorAll(".filter").forEach((item) => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    applyFilters();
  });
});

$("sort-reviews").addEventListener("change", applyFilters);

document.querySelectorAll(".order-button").forEach((button) => {
  button.addEventListener("click", () => {
    $("order").value = button.dataset.order;

    $("guestbook").scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
    });

    $("order").animate(
      [{ backgroundColor: "#ecc8cf" }, { backgroundColor: "#fff9ed" }],
      { duration: reducedMotion ? 0 : 1200 },
    );
  });
});

$("comment").addEventListener("input", () => {
  $("counter").textContent = `${$("comment").value.length} / 500`;
});

$("review-form").addEventListener("submit", postReview);

// =============================================
// SCROLL EFFECTS
// =============================================

window.addEventListener(
  "scroll",
  () => {
    const height = document.documentElement.scrollHeight - window.innerHeight;

    const percent = height > 0 ? (window.scrollY / height) * 100 : 0;

    $("progress").style.width = `${percent}%`;
  },
  { passive: true },
);

if ("IntersectionObserver" in window && !reducedMotion) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 },
  );

  document.querySelectorAll(".reveal").forEach((element) => {
    observer.observe(element);
  });
}

// =============================================
// 3D CARD HOVER EFFECTS
// =============================================

if (!reducedMotion && window.matchMedia("(pointer: fine)").matches) {
  document.querySelectorAll(".tilt").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();

      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;

      card.style.setProperty("--rx", `${-y * 12}deg`);
      card.style.setProperty("--ry", `${x * 12}deg`);
      card.style.setProperty("--lift", "-8px");
    });

    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
      card.style.setProperty("--lift", "0px");
    });
  });
}

// =============================================
// CONFETTI
// =============================================

function celebrate() {
  if (reducedMotion) return;

  const colors = ["#781e38", "#ecc8cf", "#c79a55", "#fff9ed", "#b76e80"];

  const container = $("confetti-container");

  for (let i = 0; i < 70; i++) {
    const piece = document.createElement("span");

    piece.className = "confetti";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.8}s`;
    piece.style.animationDuration = `${2 + Math.random() * 2}s`;

    container.appendChild(piece);

    setTimeout(() => piece.remove(), 5000);
  }
}

// =============================================
// THREE.JS — INTERACTIVE MINIATURE BAKERY
// =============================================

function initBakery() {
  const container = $("bakery-scene");

  if (!window.THREE) return;

  const T = window.THREE;

  let renderer;

  try {
    renderer = new T.WebGLRenderer({
      alpha: true,
      antialias: true,
    });
  } catch (error) {
    console.warn("Using bakery photo fallback.", error);
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.outputColorSpace = T.SRGBColorSpace;

  const scene = new T.Scene();

  const camera = new T.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(8.5, 6.4, 13);
  camera.lookAt(0, 2.1, 0);

  const bakery = new T.Group();
  scene.add(bakery);

  // MATERIALS

  const material = (color, roughness = 0.65, metalness = 0) =>
    new T.MeshStandardMaterial({
      color,
      roughness,
      metalness,
    });

  const cream = material("#f6e4c9");
  const wine = material("#791d39");
  const darkWine = material("#421324");
  const pink = material("#dba3ae");
  const gold = material("#c69a55", 0.3, 0.65);
  const wood = material("#8b503a");
  const stone = material("#e4c7b2");
  const green = material("#66865b");
  const leafLight = material("#9ab477");
  const pastry = material("#d68a35", 0.45);
  const pastryLight = material("#f0b75d", 0.5);
  const chocolate = material("#573023");

  const glass = new T.MeshStandardMaterial({
    color: "#f9d69c",
    emissive: "#e8a34b",
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });

  // GEOMETRY HELPERS

  function mesh(geometry, mat, x, y, z, parent = bakery) {
    const object = new T.Mesh(geometry, mat);

    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;

    parent.add(object);

    return object;
  }

  function box(w, h, d, x, y, z, mat, parent = bakery) {
    return mesh(new T.BoxGeometry(w, h, d), mat, x, y, z, parent);
  }

  function sphere(radius, x, y, z, mat, parent = bakery) {
    return mesh(new T.SphereGeometry(radius, 24, 16), mat, x, y, z, parent);
  }

  function cylinder(rt, rb, height, x, y, z, mat, parent = bakery) {
    return mesh(
      new T.CylinderGeometry(rt, rb, height, 32),
      mat,
      x,
      y,
      z,
      parent,
    );
  }

  function torus(radius, tube, x, y, z, mat, parent = bakery) {
    return mesh(
      new T.TorusGeometry(radius, tube, 12, 40),
      mat,
      x,
      y,
      z,
      parent,
    );
  }

  // LIGHTING

  const ambient = new T.HemisphereLight("#fff4df", "#a56b80", 2.3);

  scene.add(ambient);

  const sunlight = new T.DirectionalLight("#fff0d5", 3.4);

  sunlight.position.set(-5, 10, 7);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(2048, 2048);

  sunlight.shadow.camera.left = -7;
  sunlight.shadow.camera.right = 7;
  sunlight.shadow.camera.top = 7;
  sunlight.shadow.camera.bottom = -7;

  sunlight.shadow.normalBias = 0.025;

  scene.add(sunlight);

  const fill = new T.DirectionalLight("#e9b1c5", 1.5);
  fill.position.set(6, 4, -5);
  scene.add(fill);

  // FOUNDATION AND SIDEWALK

  box(6.9, 0.24, 4.7, 0, -0.12, 0, darkWine);
  box(6.7, 0.12, 4.5, 0, 0.06, 0, stone);

  for (let x = -3; x <= 3; x += 0.5) {
    box(0.015, 0.01, 1.05, x, 0.13, 1.72, wood);
  }

  for (let z = 1.25; z <= 2.2; z += 0.35) {
    box(6.5, 0.01, 0.015, 0, 0.13, z, wood);
  }

  // MAIN BUILDING

  box(5.7, 3.65, 2.9, 0, 1.95, -0.25, cream);

  // FRONT ARCHITECTURAL DETAILS

  box(5.95, 0.15, 3.05, 0, 3.8, -0.25, wine);
  box(6.08, 0.13, 3.15, 0, 3.96, -0.25, cream);
  box(5.85, 0.18, 3, 0, 0.25, -0.25, wine);

  [-2.75, 2.75].forEach((x) => {
    box(0.22, 3.45, 0.23, x, 1.97, 1.25, wine);
    box(0.34, 0.2, 0.36, x, 3.6, 1.28, gold);
    box(0.34, 0.2, 0.36, x, 0.35, 1.28, wine);
  });

  // UPPER ROOF

  box(6.05, 0.23, 3.25, 0, 4.12, -0.25, darkWine);

  const roofShape = new T.Shape();

  roofShape.moveTo(-2.9, 0);
  roofShape.lineTo(2.9, 0);
  roofShape.lineTo(2.25, 0.65);
  roofShape.lineTo(-2.25, 0.65);
  roofShape.closePath();

  const roofGeometry = new T.ExtrudeGeometry(roofShape, {
    depth: 2.95,
    bevelEnabled: false,
  });

  mesh(roofGeometry, wine, 0, 4.2, -1.7);

  box(4.65, 0.12, 3.1, 0, 4.9, -0.25, darkWine);

  // ROOF SEAMS

  for (let x = -2.1; x <= 2.1; x += 0.42) {
    box(0.035, 0.04, 2.95, x, 4.98, -0.25, gold);
  }

  // CHIMNEY

  box(0.48, 0.95, 0.48, 1.65, 5.1, -0.95, stone);
  box(0.62, 0.13, 0.62, 1.65, 5.62, -0.95, wine);

  // SIGN TEXTURE

  function createSignTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 256;

    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#f6e4c9";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#791d39";
    ctx.lineWidth = 7;
    ctx.strokeRect(12, 12, 1000, 232);

    ctx.strokeStyle = "#c69a55";
    ctx.lineWidth = 2;
    ctx.strokeRect(25, 25, 974, 206);

    ctx.textAlign = "center";
    ctx.fillStyle = "#791d39";

    ctx.font = "italic 90px Georgia";
    ctx.fillText("Maple Street", 512, 128);

    ctx.font = "24px Georgia";
    ctx.fillText("B O U L A N G E R I E", 512, 183);

    ctx.font = "16px Georgia";
    ctx.fillText("EST. 1987", 512, 51);

    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;

    return texture;
  }

  box(5.3, 0.92, 0.18, 0, 3.35, 1.32, wine);

  mesh(
    new T.PlaneGeometry(5.1, 0.78),
    new T.MeshStandardMaterial({
      map: createSignTexture(),
      roughness: 0.7,
    }),
    0,
    3.35,
    1.425,
  );

  // STRIPED AWNING

  const awning = new T.Group();

  awning.position.set(0, 2.87, 1.35);
  bakery.add(awning);

  const stripes = 14;
  const stripeWidth = 5.5 / stripes;

  for (let i = 0; i < stripes; i++) {
    const x = -2.75 + stripeWidth / 2 + i * stripeWidth;
    const mat = i % 2 === 0 ? wine : cream;

    const panel = box(
      stripeWidth + 0.005,
      0.055,
      1.12,
      x,
      -0.13,
      0.48,
      mat,
      awning,
    );

    panel.rotation.x = 0.26;

    box(stripeWidth, 0.21, 0.07, x, -0.34, 1.02, mat, awning);

    const scallop = cylinder(
      stripeWidth / 2,
      stripeWidth / 2,
      0.07,
      x,
      -0.44,
      1.02,
      mat,
      awning,
    );

    scallop.rotation.x = Math.PI / 2;
  }

  // FRONT WINDOWS

  function makeWindow(x) {
    box(1.7, 1.88, 0.15, x, 1.38, 1.27, wine);
    box(1.47, 1.63, 0.09, x, 1.38, 1.36, glass);

    // Window frames
    box(0.055, 1.63, 0.12, x, 1.38, 1.43, wine);
    box(1.47, 0.065, 0.12, x, 1.38, 1.43, wine);

    // Window shelves
    box(1.75, 0.11, 0.27, x, 0.49, 1.46, wine);
    box(1.42, 0.065, 0.2, x, 1.12, 1.46, wood);

    // Lower decorative panels
    box(1.65, 0.31, 0.12, x, 0.33, 1.31, pink);

    box(1.35, 0.035, 0.04, x, 0.42, 1.39, gold);
    box(1.35, 0.035, 0.04, x, 0.23, 1.39, gold);
  }

  makeWindow(-1.72);
  makeWindow(1.72);

  // SIDE WINDOWS

  [-1, 0.3].forEach((z) => {
    box(0.09, 1.8, 0.9, 2.9, 1.65, z, wine);
    box(0.11, 1.58, 0.72, 2.96, 1.65, z, glass);
    box(0.14, 0.06, 0.75, 3.02, 1.65, z, wine);
    box(0.14, 1.58, 0.05, 3.02, 1.65, z, wine);
    box(0.22, 0.12, 1.03, 3.01, 0.7, z, stone);
  });

  // FRONT DOOR

  box(1.27, 2.28, 0.2, 0, 1.31, 1.3, darkWine);

  const door = new T.Group();
  door.position.set(-0.54, 0.2, 1.43);
  bakery.add(door);

  box(1.08, 2.13, 0.11, 0.54, 1.065, 0, wine, door);

  box(0.84, 1.23, 0.04, 0.54, 1.44, 0.07, glass, door);
  box(0.045, 1.23, 0.07, 0.54, 1.44, 0.11, wine, door);

  box(0.78, 0.5, 0.055, 0.54, 0.39, 0.075, pink, door);
  box(0.65, 0.37, 0.06, 0.54, 0.39, 0.11, wine, door);

  sphere(0.075, 0.95, 0.94, 0.13, gold, door);

  // OPEN SIGN

  const openCanvas = document.createElement("canvas");
  openCanvas.width = 256;
  openCanvas.height = 128;

  const openCtx = openCanvas.getContext("2d");

  openCtx.fillStyle = "#fff9ed";
  openCtx.fillRect(0, 0, 256, 128);

  openCtx.strokeStyle = "#791d39";
  openCtx.lineWidth = 7;
  openCtx.strokeRect(5, 5, 246, 118);

  openCtx.fillStyle = "#791d39";
  openCtx.font = "bold 52px Georgia";
  openCtx.textAlign = "center";
  openCtx.fillText("OPEN", 128, 83);

  const openTexture = new T.CanvasTexture(openCanvas);
  openTexture.colorSpace = T.SRGBColorSpace;

  const openSign = mesh(
    new T.PlaneGeometry(0.53, 0.26),
    new T.MeshStandardMaterial({
      map: openTexture,
      side: T.DoubleSide,
    }),
    0.54,
    1.57,
    0.15,
    door,
  );

  openSign.rotation.z = -0.07;

  // DOOR STEP

  box(1.65, 0.12, 0.65, 0, 0.13, 1.65, stone);
  box(1.4, 0.09, 0.48, 0, 0.23, 1.57, cream);

  // WALL LANTERNS

  const lanternLights = [];

  function lantern(x) {
    box(0.12, 0.36, 0.13, x, 2.12, 1.45, darkWine);

    box(0.24, 0.32, 0.24, x, 2.02, 1.63, glass);
    box(0.3, 0.07, 0.3, x, 1.83, 1.63, gold);

    cylinder(0, 0.24, 0.18, x, 2.27, 1.63, darkWine);

    const light = new T.PointLight("#ffb75b", 0.5, 3);
    light.position.set(x, 2.03, 1.8);

    bakery.add(light);
    lanternLights.push(light);
  }

  lantern(-0.83);
  lantern(0.83);

  // MINIATURE CROISSANTS

  function makeCroissant(x, y, z, size, parent = bakery) {
    const group = new T.Group();
    group.position.set(x, y, z);
    group.scale.setScalar(size);
    parent.add(group);

    for (let i = 0; i < 9; i++) {
      const angle = -0.1 + (i * Math.PI) / 8;
      const radius = 0.28;

      const segment = sphere(
        0.12 + Math.sin((i / 8) * Math.PI) * 0.07,
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
        0,
        i % 2 ? pastry : pastryLight,
        group,
      );

      segment.scale.set(1, 0.9, 1.35);
    }

    return group;
  }

  // MINIATURE CINNAMON ROLLS

  function makeRoll(x, y, z, size, parent = bakery) {
    const group = new T.Group();
    group.position.set(x, y, z);
    group.scale.setScalar(size);
    parent.add(group);

    cylinder(0.25, 0.23, 0.18, 0, 0, 0, pastry, group);

    const points = [];

    for (let i = 0; i <= 90; i++) {
      const angle = (i / 90) * Math.PI * 5;
      const radius = 0.025 + (i / 90) * 0.19;

      points.push(
        new T.Vector3(
          Math.cos(angle) * radius,
          0.105,
          Math.sin(angle) * radius,
        ),
      );
    }

    mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(points), 90, 0.025, 8, false),
      chocolate,
      0,
      0,
      0,
      group,
    );

    return group;
  }

  // MINIATURE DANISH

  function makeDanish(x, y, z, size, parent = bakery) {
    const group = new T.Group();
    group.position.set(x, y, z);
    group.scale.setScalar(size);
    parent.add(group);

    cylinder(0.25, 0.21, 0.13, 0, 0, 0, pastry, group);

    const filling = sphere(0.17, 0, 0.09, 0, pink, group);
    filling.scale.y = 0.4;

    const berryMat = material("#bd2446");

    for (let i = 0; i < 3; i++) {
      const berry = sphere(0.075, (i - 1) * 0.105, 0.15, 0, berryMat, group);

      berry.scale.set(0.85, 1.3, 0.85);
    }

    return group;
  }

  // WINDOW PASTRY DISPLAYS

  makeCroissant(-2.04, 1.51, 1.49, 0.55);
  makeCroissant(-1.4, 1.51, 1.49, 0.55);

  makeRoll(-2.03, 0.71, 1.49, 0.65);
  makeRoll(-1.42, 0.71, 1.49, 0.65);

  makeDanish(1.42, 1.62, 1.49, 0.65);
  makeDanish(2.03, 1.62, 1.49, 0.65);

  makeCroissant(1.42, 0.7, 1.49, 0.55);
  makeRoll(2.03, 0.71, 1.49, 0.65);

  // PLANTS AND TERRACOTTA POTS

  function plant(x, z) {
    const group = new T.Group();
    group.position.set(x, 0.14, z);
    bakery.add(group);

    const potMat = material("#b87955");

    cylinder(0.23, 0.15, 0.38, 0, 0.19, 0, potMat, group);
    cylinder(0.26, 0.26, 0.08, 0, 0.38, 0, potMat, group);
    cylinder(0.2, 0.2, 0.025, 0, 0.425, 0, wood, group);

    for (let i = 0; i < 7; i++) {
      const angle = (i * Math.PI * 2) / 7;

      const stem = cylinder(
        0.018,
        0.018,
        0.57,
        Math.cos(angle) * 0.09,
        0.65,
        Math.sin(angle) * 0.09,
        green,
        group,
      );

      stem.rotation.z = Math.sin(angle) * 0.4;

      for (let j = 0; j < 3; j++) {
        const leaf = sphere(
          0.13,
          Math.cos(angle) * (0.12 + j * 0.04),
          0.53 + j * 0.16,
          Math.sin(angle) * (0.12 + j * 0.04),
          j % 2 ? green : leafLight,
          group,
        );

        leaf.scale.set(0.55, 1.5, 0.5);
        leaf.rotation.z = Math.cos(angle) * 0.7;
      }
    }
  }

  plant(-2.7, 1.85);
  plant(2.7, 1.85);

  // SIDE CAFE TABLE

  cylinder(0.38, 0.38, 0.08, 3.8, 0.95, 0.1, wood);
  cylinder(0.05, 0.07, 0.8, 3.8, 0.5, 0.1, darkWine);
  cylinder(0.27, 0.27, 0.06, 3.8, 0.12, 0.1, darkWine);

  // Coffee cup
  cylinder(0.12, 0.09, 0.2, 3.7, 1.1, 0.1, cream);
  cylinder(0.105, 0.105, 0.02, 3.7, 1.21, 0.1, chocolate);
  torus(0.075, 0.018, 3.84, 1.12, 0.1, cream);

  // FLOATING PASTRIES

  const floatingObjects = [];

  const floatingCroissant = makeCroissant(-4.15, 2.6, 0.9, 1.7, scene);

  const floatingRoll = makeRoll(4.1, 3.2, 0.3, 1.5, scene);

  const floatingDanish = makeDanish(-3.65, 4.7, -0.4, 1.2, scene);

  floatingObjects.push(
    { object: floatingCroissant, y: 2.6, phase: 0 },
    { object: floatingRoll, y: 3.2, phase: 2 },
    { object: floatingDanish, y: 4.7, phase: 4 },
  );

  // FLOATING GOLD SPARKLES

  for (let i = 0; i < 15; i++) {
    const angle = (i / 15) * Math.PI * 2;

    const sparkle = mesh(
      new T.OctahedronGeometry(0.055),
      gold,
      Math.cos(angle) * 4.5,
      2.7 + Math.sin(angle) * 2,
      Math.sin(angle * 2),
      scene,
    );

    floatingObjects.push({
      object: sparkle,
      y: sparkle.position.y,
      phase: i,
    });
  }

  // SOFT GROUND SHADOW

  const shadowPlane = new T.Mesh(
    new T.PlaneGeometry(30, 30),
    new T.ShadowMaterial({ opacity: 0.16 }),
  );

  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -0.25;
  shadowPlane.receiveShadow = true;

  scene.add(shadowPlane);

  // RENDERER SETUP

  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  renderer.domElement.setAttribute(
    "aria-label",
    "Interactive miniature 3D bakery storefront",
  );

  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;

    if (!width || !height) return;

    renderer.setSize(width, height);

    camera.aspect = width / height;

    camera.fov = width < 500 ? 48 : 36;

    camera.updateProjectionMatrix();
  }

  resize();

  window.addEventListener("resize", resize);

  // MOUSE AND DRAG INTERACTION

  let targetRotation = -0.12;
  let currentRotation = -0.12;

  let dragging = false;
  let previousX = 0;
  let autoRotate = false;
  let nightMode = false;

  renderer.domElement.addEventListener("pointerdown", (event) => {
    dragging = true;
    previousX = event.clientX;
    autoRotate = false;

    $("rotate-toggle").textContent = "↻ Auto rotate";

    renderer.domElement.setPointerCapture(event.pointerId);
  });

  renderer.domElement.addEventListener("pointermove", (event) => {
    if (dragging) {
      const movement = event.clientX - previousX;

      targetRotation += movement * 0.008;
      previousX = event.clientX;
    } else if (!autoRotate && !reducedMotion) {
      const rect = container.getBoundingClientRect();

      const x = (event.clientX - rect.left) / rect.width - 0.5;

      targetRotation = -0.12 + x * 0.45;
    }
  });

  renderer.domElement.addEventListener("pointerup", () => {
    dragging = false;
  });

  renderer.domElement.addEventListener("pointercancel", () => {
    dragging = false;
  });

  renderer.domElement.addEventListener("pointerleave", () => {
    if (!dragging && !autoRotate) {
      targetRotation = -0.12;
    }
  });

  // DAY AND NIGHT MODE

  $("lighting-toggle").addEventListener("click", () => {
    nightMode = !nightMode;

    $("lighting-toggle").textContent = nightMode
      ? "☀ Daylight mode"
      : "☾ Evening mode";

    ambient.intensity = nightMode ? 0.65 : 2.3;
    sunlight.intensity = nightMode ? 0.7 : 3.4;
    fill.intensity = nightMode ? 1.1 : 1.5;

    glass.emissiveIntensity = nightMode ? 1.5 : 0.35;

    lanternLights.forEach((light) => {
      light.intensity = nightMode ? 3 : 0.5;
    });

    document.querySelector(".hero").style.background = nightMode
      ? "radial-gradient(ellipse at 75% 50%, #bca3c6, transparent 65%), #f3e5e5"
      : "";
  });

  $("rotate-toggle").addEventListener("click", () => {
    autoRotate = !autoRotate;

    $("rotate-toggle").textContent = autoRotate
      ? "Ⅱ Pause rotation"
      : "↻ Auto rotate";
  });

  // CLICKABLE DOOR

  const raycaster = new T.Raycaster();
  const pointer = new T.Vector2();

  let doorOpen = false;
  let clickStart = 0;

  renderer.domElement.addEventListener("pointerdown", (event) => {
    clickStart = event.clientX;
  });

  renderer.domElement.addEventListener("click", (event) => {
    if (Math.abs(event.clientX - clickStart) > 6) return;

    const rect = renderer.domElement.getBoundingClientRect();

    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;

    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(bakery.children, true);

    if (!hits.length) return;

    let object = hits[0].object;

    while (object) {
      if (object === door) {
        doorOpen = !doorOpen;
        break;
      }

      object = object.parent;
    }
  });

  // ANIMATION LOOP

  const clock = new T.Clock();

  let sceneVisible = true;

  if ("IntersectionObserver" in window) {
    const sceneObserver = new IntersectionObserver((entries) => {
      sceneVisible = entries[0].isIntersecting;
    });

    sceneObserver.observe(container);
  }

  function animate() {
    requestAnimationFrame(animate);

    if (!sceneVisible || document.hidden) return;

    const time = clock.getElapsedTime();

    if (autoRotate) {
      targetRotation += 0.004;
    }

    currentRotation += (targetRotation - currentRotation) * 0.065;

    bakery.rotation.y = currentRotation;

    const doorTarget = doorOpen ? -Math.PI / 2.4 : 0;

    door.rotation.y += (doorTarget - door.rotation.y) * 0.08;

    if (!reducedMotion) {
      floatingObjects.forEach((item) => {
        item.object.position.y =
          item.y + Math.sin(time * 1.2 + item.phase) * 0.18;

        item.object.rotation.y = time * 0.35 + item.phase;

        item.object.rotation.z = Math.sin(time * 0.8 + item.phase) * 0.18;
      });

      awning.rotation.x = Math.sin(time * 1.4) * 0.008;
    }

    renderer.render(scene, camera);
  }

  animate();
}

// =============================================
// START WEBSITE
// =============================================

setRating(0);
startReviews();

try {
  initBakery();
} catch (error) {
  console.error("3D scene could not initialize:", error);

  $("bakery-scene").innerHTML = `
        <img class="scene-fallback"
             src="images/bakery.jpg"
             alt="Maple Street Bakery">
    `;
}

// =============================================
// MAPLE STREET — LUXURY EXPERIENCE UPGRADE
// =============================================

(function luxuryExperience() {
  const motionDisabled = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  const desktopPointer = window.matchMedia("(pointer: fine)").matches;

  // =========================================
  // GLOWING SPARKLE CURSOR
  // =========================================

  if (desktopPointer && !motionDisabled) {
    const glow = document.createElement("div");
    glow.className = "cursor-glow";
    glow.setAttribute("aria-hidden", "true");

    document.body.appendChild(glow);

    let mouseX = 0;
    let mouseY = 0;
    let glowX = 0;
    let glowY = 0;

    let lastSparkle = 0;

    const sparkleColors = [
      "#dca0b2",
      "#c79a55",
      "#b76e80",
      "#e7bd79",
      "#fff1d6",
    ];

    function createSparkle(x, y) {
      const sparkle = document.createElement("span");

      sparkle.className = "cursor-sparkle";

      sparkle.textContent = Math.random() > 0.5 ? "✦" : "✧";

      sparkle.setAttribute("aria-hidden", "true");

      sparkle.style.left = `${x}px`;
      sparkle.style.top = `${y}px`;

      sparkle.style.color =
        sparkleColors[Math.floor(Math.random() * sparkleColors.length)];

      sparkle.style.fontSize = `${8 + Math.random() * 14}px`;

      sparkle.style.setProperty("--drift", `${Math.random() * 60 - 30}px`);

      document.body.appendChild(sparkle);

      setTimeout(() => sparkle.remove(), 900);
    }

    document.addEventListener("pointermove", (event) => {
      mouseX = event.clientX;
      mouseY = event.clientY;

      glow.style.opacity = "1";

      const now = performance.now();

      if (now - lastSparkle > 45) {
        createSparkle(mouseX, mouseY);

        lastSparkle = now;
      }
    });

    document.documentElement.addEventListener("pointerleave", () => {
      glow.style.opacity = "0";
    });

    function animateGlow() {
      glowX += (mouseX - glowX) * 0.14;
      glowY += (mouseY - glowY) * 0.14;

      glow.style.left = `${glowX}px`;
      glow.style.top = `${glowY}px`;

      requestAnimationFrame(animateGlow);
    }

    animateGlow();

    // Extra sparkles when clicking buttons.

    document.addEventListener("click", (event) => {
      if (!event.target.closest("button, a")) return;

      for (let i = 0; i < 8; i++) {
        createSparkle(
          event.clientX + Math.random() * 35 - 17,
          event.clientY + Math.random() * 35 - 17,
        );
      }
    });
  }

  // =========================================
  // DECORATIVE FLOATING ELEMENTS
  // =========================================

  const decorationSections = document.querySelectorAll(
    ".about, .menu-section, .guestbook",
  );

  decorationSections.forEach((section) => {
    const symbols = ["✧", "✦", "♡", "✧"];

    for (let i = 0; i < 7; i++) {
      const decoration = document.createElement("span");

      decoration.className = "luxury-decoration";

      decoration.textContent = symbols[i % symbols.length];

      decoration.setAttribute("aria-hidden", "true");

      decoration.style.left = `${5 + Math.random() * 90}%`;

      decoration.style.top = `${5 + Math.random() * 90}%`;

      decoration.style.fontSize = `${20 + Math.random() * 45}px`;

      decoration.style.opacity = `${0.08 + Math.random() * 0.17}`;

      decoration.style.animationDelay = `${Math.random() * 5}s`;

      section.appendChild(decoration);
    }
  });

  // =========================================
  // DYNAMIC MENU CARD REFLECTIONS
  // =========================================

  if (desktopPointer && !motionDisabled) {
    document.querySelectorAll(".product-card").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();

        const x = (event.clientX - rect.left) / rect.width;

        const y = (event.clientY - rect.top) / rect.height;

        card.style.setProperty("--light-x", `${x * 100}%`);

        card.style.setProperty("--light-y", `${y * 100}%`);
      });
    });
  }

  // =========================================
  // CREATE THE RATING DISTRIBUTION PANEL
  // =========================================

  const stats = document.querySelector(".stats");

  const distribution = document.createElement("div");

  distribution.className = "rating-distribution";

  distribution.innerHTML = `
        <div class="distribution-heading">
            <h3>Made with love.</h3>
            <span>THE RATING BREAKDOWN</span>
        </div>

        ${[5, 4, 3, 2, 1]
          .map(
            (rating) => `
            <div class="rating-row">
                <span>${rating} ★</span>

                <div class="rating-track">
                    <div class="rating-fill"
                         id="rating-bar-${rating}">
                    </div>
                </div>

                <span class="rating-percentage"
                      id="rating-percent-${rating}">
                    0%
                </span>
            </div>
        `,
          )
          .join("")}
    `;

  stats.insertAdjacentElement("afterend", distribution);

  function updateDistribution() {
    const total = allReviews.length;

    for (let rating = 1; rating <= 5; rating++) {
      const count = allReviews.filter((review) => {
        return Number(review.rating) === rating;
      }).length;

      const percent = total ? Math.round((count / total) * 100) : 0;

      document.getElementById(`rating-bar-${rating}`).style.width =
        `${percent}%`;

      document.getElementById(`rating-percent-${rating}`).textContent =
        `${percent}%`;
    }
  }

  // =========================================
  // ANIMATED STATISTICS
  // =========================================

  const statisticTargets = new WeakMap();
  const statisticAnimations = new WeakMap();

  function animateNumber(element, target, decimals) {
    if (statisticTargets.get(element) === target) return;

    statisticTargets.set(element, target);

    const oldAnimation = statisticAnimations.get(element);

    if (oldAnimation) {
      cancelAnimationFrame(oldAnimation);
    }

    if (motionDisabled) {
      element.textContent = target.toFixed(decimals);
      return;
    }

    const startValue = 0;
    const duration = 1300;
    const startTime = performance.now();

    function frame(time) {
      const progress = Math.min((time - startTime) / duration, 1);

      const eased = 1 - Math.pow(1 - progress, 4);

      const current = startValue + (target - startValue) * eased;

      element.textContent = current.toFixed(decimals);

      if (progress < 1) {
        const frameId = requestAnimationFrame(frame);

        statisticAnimations.set(element, frameId);
      }
    }

    const frameId = requestAnimationFrame(frame);

    statisticAnimations.set(element, frameId);
  }

  function animateStatistics() {
    const total = allReviews.length;

    const average = total
      ? allReviews.reduce((sum, review) => sum + Number(review.rating), 0) /
        total
      : 0;

    const fiveStars = allReviews.filter((review) => {
      return Number(review.rating) === 5;
    }).length;

    animateNumber(document.getElementById("average-rating"), average, 1);

    animateNumber(document.getElementById("review-count"), total, 0);

    animateNumber(document.getElementById("five-star-count"), fiveStars, 0);
  }

  // =========================================
  // INTERACTIVE REVIEW CARDS
  // =========================================

  const initializedCards = new WeakSet();

  function createHeart(card) {
    const heart = document.createElement("span");

    heart.className = "floating-heart";
    heart.textContent = "♡";

    heart.setAttribute("aria-hidden", "true");

    heart.style.left = `${25 + Math.random() * 50}%`;

    heart.style.top = "30%";

    heart.style.setProperty("--heart-x", `${Math.random() * 60 - 30}px`);

    card.appendChild(heart);

    setTimeout(() => heart.remove(), 1500);
  }

  function enhanceReviewCards() {
    document.querySelectorAll(".review").forEach((card, index) => {
      if (initializedCards.has(card)) return;

      initializedCards.add(card);

      card.style.setProperty("--review-delay", `${Math.min(index, 8) * 0.07}s`);

      if (!desktopPointer || motionDisabled) return;

      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();

        const x = (event.clientX - rect.left) / rect.width;

        const y = (event.clientY - rect.top) / rect.height;

        card.style.setProperty("--rx", `${(y - 0.5) * -9}deg`);

        card.style.setProperty("--ry", `${(x - 0.5) * 9}deg`);

        card.style.setProperty("--light-x", `${x * 100}%`);

        card.style.setProperty("--light-y", `${y * 100}%`);
      });

      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });

      card.addEventListener("pointerenter", () => {
        createHeart(card);
      });
    });
  }

  // =========================================
  // WATCH FOR NEW GOOGLE SHEET REVIEWS
  // =========================================

  const reviewContainer = document.getElementById("reviews");

  let previousReviewData = null;

  function refreshEnhancements() {
    enhanceReviewCards();

    const currentData = JSON.stringify(allReviews);

    if (currentData !== previousReviewData) {
      previousReviewData = currentData;

      updateDistribution();

      animateStatistics();
    }
  }

  const reviewObserver = new MutationObserver(() => {
    refreshEnhancements();
  });

  reviewObserver.observe(reviewContainer, {
    childList: true,
  });

  refreshEnhancements();

  // =========================================
  // CINEMATIC SCROLL REVEALS
  // =========================================

  if (!motionDisabled && "IntersectionObserver" in window) {
    const animatedElements = document.querySelectorAll(`
            .about-copy,
            .about-values,
            .hours-section > div,
            .stat,
            .rating-distribution,
            .form-panel,
            .reviews-panel,
            .footer-brand,
            .footer-links
        `);

    const scrollObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          entry.target.animate(
            [
              {
                opacity: 0,
                translate: "0 35px",
                filter: "blur(5px)",
              },
              {
                opacity: 1,
                translate: "0 0",
                filter: "blur(0px)",
              },
            ],
            {
              duration: 850,
              easing: "cubic-bezier(.2,.8,.2,1)",
            },
          );

          scrollObserver.unobserve(entry.target);
        });
      },
      {
        threshold: 0.12,
      },
    );

    animatedElements.forEach((element) => {
      scrollObserver.observe(element);
    });
  }

  // =========================================
  // STAR-FILLED LUXURY FOOTER
  // =========================================

  const footer = document.querySelector("footer");

  for (let i = 0; i < 28; i++) {
    const star = document.createElement("span");

    star.className = "footer-star";

    star.textContent = Math.random() > 0.5 ? "✦" : "✧";

    star.setAttribute("aria-hidden", "true");

    star.style.left = `${Math.random() * 100}%`;

    star.style.top = `${Math.random() * 100}%`;

    star.style.fontSize = `${8 + Math.random() * 18}px`;

    star.style.animationDelay = `${Math.random() * 5}s`;

    footer.appendChild(star);
  }

  const footerDecoration = document.createElement("div");

  footerDecoration.className = "footer-decoration";

  footerDecoration.textContent = "✧ — ♡ — ✧";

  footerDecoration.setAttribute("aria-hidden", "true");

  document.querySelector(".footer-brand").appendChild(footerDecoration);

  // =========================================
  // BACK TO TOP WITH SCROLL PROGRESS
  // =========================================

  const backToTop = document.createElement("button");

  backToTop.className = "back-to-top";
  backToTop.type = "button";

  backToTop.setAttribute("aria-label", "Return to top of page");

  backToTop.innerHTML = "<span>↑</span>";

  document.body.appendChild(backToTop);

  function updateBackToTop() {
    const totalHeight =
      document.documentElement.scrollHeight - window.innerHeight;

    const progress = totalHeight > 0 ? (window.scrollY / totalHeight) * 100 : 0;

    backToTop.style.setProperty(
      "--scroll-progress",
      `${Math.min(100, Math.max(0, progress))}%`,
    );

    backToTop.classList.toggle("show", window.scrollY > 500);
  }

  window.addEventListener("scroll", updateBackToTop, { passive: true });

  window.addEventListener("resize", updateBackToTop);

  backToTop.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: motionDisabled ? "auto" : "smooth",
    });
  });

  updateBackToTop();

  console.log("Maple Street luxury experience loaded.");
})();

// ==================================================
// MAPLE STREET — INTERACTIVE 3D LOVE LETTER
// ==================================================

(function mapleLetterExperience() {
  const envelope = document.getElementById("maple-envelope");
  const hint = document.getElementById("envelope-hint");

  if (!envelope || !hint) return;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  const finePointer = window.matchMedia("(pointer: fine)").matches;

  // ==========================================
  // 3D MOUSE TRACKING
  // ==========================================

  if (!reduceMotion && finePointer) {
    envelope.addEventListener("pointermove", (event) => {
      const rect = envelope.parentElement.getBoundingClientRect();

      const x = (event.clientX - rect.left) / rect.width;

      const y = (event.clientY - rect.top) / rect.height;

      const rotateX = (y - 0.5) * -25;
      const rotateY = (x - 0.5) * 30;

      envelope.style.transform = `
                rotateX(${rotateX}deg)
                rotateY(${rotateY}deg)
                rotateZ(-4deg)
                scale(1.04)
            `;
    });

    envelope.addEventListener("pointerleave", () => {
      envelope.style.transform = `
                rotateX(0deg)
                rotateY(0deg)
                rotateZ(-7deg)
                scale(1)
            `;
    });
  }

  // ==========================================
  // OPEN AND CLOSE THE LETTER
  // ==========================================

  envelope.addEventListener("click", () => {
    const isOpen = envelope.classList.toggle("is-open");

    envelope.setAttribute("aria-expanded", String(isOpen));

    envelope.setAttribute(
      "aria-label",
      isOpen ? "Close the Maple Street letter" : "Open the Maple Street letter",
    );

    hint.textContent = isOpen
      ? "♡ A little love from Maple Street ♡"
      : "✧ Click to unseal your letter ✧";

    if (isOpen && !reduceMotion) {
      const rect = envelope.getBoundingClientRect();

      createLetterSparkles(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
      );
    }
  });

  // ==========================================
  // GOLD SPARKLE PARTICLES
  // ==========================================

  function createLetterSparkles(x, y) {
    const symbols = ["✧", "✦", "♡", "·", "★"];

    for (let i = 0; i < 24; i++) {
      const particle = document.createElement("span");

      particle.className = "maple-letter-particle";

      particle.textContent =
        symbols[Math.floor(Math.random() * symbols.length)];

      particle.style.left = `${x}px`;
      particle.style.top = `${y}px`;

      const angle = Math.random() * Math.PI * 2;
      const distance = 70 + Math.random() * 150;

      particle.style.setProperty(
        "--particle-x",
        `${Math.cos(angle) * distance}px`,
      );

      particle.style.setProperty(
        "--particle-y",
        `${Math.sin(angle) * distance}px`,
      );

      particle.style.fontSize = `${10 + Math.random() * 16}px`;

      particle.style.animationDelay = `${Math.random() * 0.15}s`;

      document.body.appendChild(particle);

      setTimeout(() => {
        particle.remove();
      }, 1500);
    }
  }

  // ==========================================
  // ANIMATED LIVE STATISTICS
  // ==========================================

  const statIds = ["average-rating", "review-count", "five-star-count"];

  statIds.forEach((id) => {
    const element = document.getElementById(id);

    if (!element || reduceMotion) return;

    const observer = new MutationObserver(() => {
      // Animate the number whenever the review
      // system updates it from the Google Sheet.

      element.animate(
        [
          {
            opacity: 0.4,
            transform: "translateY(8px) scale(.9)",
          },
          {
            opacity: 1,
            transform: "translateY(0) scale(1)",
          },
        ],
        {
          duration: 650,
          easing: "cubic-bezier(.2,.8,.2,1)",
        },
      );
    });

    observer.observe(element, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });

  // ==========================================
  // SMOOTH SCROLL TO THE REVIEW FORM
  // ==========================================

  const letterButton = document.querySelector(".letter-cta");

  if (letterButton) {
    letterButton.addEventListener("click", (event) => {
      const form = document.getElementById("review-form");

      if (!form) return;

      event.preventDefault();

      form.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center",
      });
    });
  }

  console.log("Maple Street luxury guestbook initialized.");
})();

// ==========================================
// MAPLE STREET — LUXURY NAV & LOVE LETTERS
// ==========================================

(function mapleLuxuryDetails() {
  function initialize() {
    const reviewsContainer = document.getElementById("reviews");

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const finePointer = window.matchMedia("(pointer: fine)").matches;

    // ==================================
    // DECORATE EVERY REVIEW
    // ==================================

    function decorateReviews() {
      if (!reviewsContainer) return;

      const cards = reviewsContainer.querySelectorAll(
        "article, .review, .review-card",
      );

      cards.forEach((card, index) => {
        if (card.dataset.luxuryReady === "true") {
          return;
        }

        card.dataset.luxuryReady = "true";

        // Create the decorative wax seal.

        const seal = document.createElement("span");

        seal.className = "letter-wax-seal";
        seal.textContent = "M";
        seal.setAttribute("aria-hidden", "true");

        card.appendChild(seal);

        // Add the love letter number.

        const number = document.createElement("span");

        number.className = "letter-number";

        number.textContent =
          "LOVE LETTER NO. " + String(index + 1).padStart(2, "0");

        card.appendChild(number);

        if (reducedMotion || !finePointer) {
          return;
        }

        let lastSparkle = 0;

        // Interactive 3D movement.

        card.addEventListener("pointermove", (event) => {
          const rect = card.getBoundingClientRect();

          const x = (event.clientX - rect.left) / rect.width;

          const y = (event.clientY - rect.top) / rect.height;

          const rotateX = (y - 0.5) * -12;
          const rotateY = (x - 0.5) * 12;

          card.style.setProperty("--letter-x", `${rotateX}deg`);

          card.style.setProperty("--letter-y", `${rotateY}deg`);

          card.style.setProperty("--letter-light-x", `${x * 100}%`);

          card.style.setProperty("--letter-light-y", `${y * 100}%`);

          // Create occasional gold sparkles.

          const now = performance.now();

          if (now - lastSparkle > 220) {
            lastSparkle = now;

            const sparkle = document.createElement("span");

            sparkle.className = "letter-sparkle";

            sparkle.textContent = Math.random() > 0.5 ? "✧" : "✦";

            sparkle.style.left = `${x * 100}%`;

            sparkle.style.top = `${y * 100}%`;

            sparkle.setAttribute("aria-hidden", "true");

            card.appendChild(sparkle);

            setTimeout(() => {
              sparkle.remove();
            }, 900);
          }
        });

        // Reset the card when the mouse leaves.

        card.addEventListener("pointerleave", () => {
          card.style.setProperty("--letter-x", "0deg");

          card.style.setProperty("--letter-y", "0deg");

          card.style.setProperty("--letter-light-x", "50%");

          card.style.setProperty("--letter-light-y", "50%");
        });
      });
    }

    // Decorate reviews after Google Sheets loads.

    if (reviewsContainer) {
      const observer = new MutationObserver(() => {
        decorateReviews();
      });

      observer.observe(reviewsContainer, {
        childList: true,
      });

      decorateReviews();
    }

    // ==================================
    // ACTIVE NAVIGATION HIGHLIGHT
    // ==================================

    const navLinks = document.querySelectorAll(".navbar nav a");

    const sections = ["home", "about", "menu", "guestbook"];

    function updateNavigation() {
      let currentSection = "home";

      sections.forEach((id) => {
        const section = document.getElementById(id);

        if (section && section.getBoundingClientRect().top <= 180) {
          currentSection = id;
        }
      });

      navLinks.forEach((link) => {
        const active = link.getAttribute("href") === `#${currentSection}`;

        link.classList.toggle("active", active);

        if (active) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }

    window.addEventListener("scroll", updateNavigation, { passive: true });

    updateNavigation();

    console.log("Maple Street luxury details initialized.");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }
})();
