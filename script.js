
// =============================================
// MAPLE STREET BAKERY 3.07
// Reviews + Interactive Website Experience
// =============================================

const API =
    "https://script.google.com/macros/s/AKfycbzcwtXmLZRJYP6kFXldhb5iwbWorlij9Ho9mCGq3o5GYjo4P4il63RpYj5E-DUp0kXN/exec";

const form = document.getElementById("review-form");
const reviewsBox = document.getElementById("reviews");
const summary = document.getElementById("summary");
const message = document.getElementById("message");
const submitButton = document.getElementById("submit-button");

const nameInput = document.getElementById("name");
const orderInput = document.getElementById("order");
const ratingInput = document.getElementById("rating");
const commentInput = document.getElementById("comment");

const starButtons = document.querySelectorAll(".star-picker button");
const ratingText = document.getElementById("rating-text");
const characterCount = document.getElementById("character-count");

const sortSelect = document.getElementById("sort-reviews");
const filterButtons = document.querySelectorAll(".filter-button");

const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;

let allReviews = [];
let currentFilter = "all";
let selectedRating = 0;


// =============================================
// HELPERS
// =============================================

function clean(text) {

    return String(text ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");

}

function stars(rating) {

    const count = Math.min(
        5,
        Math.max(0, Math.round(Number(rating)) || 0)
    );

    return "★".repeat(count) + "☆".repeat(5 - count);

}

function showMessage(text, type) {

    message.textContent = text;
    message.className = type;

}


// =============================================
// GET REVIEWS
// =============================================

async function loadReviews() {

    const response = await fetch(API, {
        cache: "no-store"
    });

    if (!response.ok) {
        throw new Error("HTTP " + response.status);
    }

    return await response.json();

}


// =============================================
// ANIMATED STATISTICS
// =============================================

function animateNumber(element, target, decimals = 0) {

    if (element.animationFrame) {
        cancelAnimationFrame(element.animationFrame);
    }

    if (reducedMotion) {
        element.textContent = target.toFixed(decimals);
        return;
    }

    const duration = 850;
    const start = performance.now();

    function update(now) {

        const progress = Math.min(
            (now - start) / duration,
            1
        );

        const eased = 1 - Math.pow(1 - progress, 3);

        element.textContent =
            (target * eased).toFixed(decimals);

        if (progress < 1) {
            element.animationFrame =
                requestAnimationFrame(update);
        }

    }

    element.animationFrame = requestAnimationFrame(update);

}

function updateStats() {

    const total = allReviews.reduce(function (sum, review) {

        return sum + Number(review.rating);

    }, 0);

    const average = allReviews.length
        ? total / allReviews.length
        : 0;

    const fiveStars = allReviews.filter(function (review) {

        return Number(review.rating) === 5;

    }).length;

    animateNumber(
        document.getElementById("average-stat"),
        average,
        1
    );

    animateNumber(
        document.getElementById("count-stat"),
        allReviews.length
    );

    animateNumber(
        document.getElementById("five-stat"),
        fiveStars
    );

    document.getElementById("hero-average").textContent =
        allReviews.length
            ? `${average.toFixed(1)}/5 from ${allReviews.length} reviews`
            : "Be our first guest";

    summary.textContent =
        `${average.toFixed(1)} out of 5 · ${allReviews.length} reviews`;

}


// =============================================
// DISPLAY REVIEWS
// =============================================

function showReviews(reviews) {

    if (reviews.length === 0) {

        reviewsBox.innerHTML = `
            <div class="loading-state">
                <div class="loading-icon">♡</div>
                <p>No reviews match this selection.</p>
            </div>
        `;

        return;

    }

    let html = "";

    reviews.forEach(function (review, index) {

        const initial = clean(
            String(review.name).charAt(0).toUpperCase()
        );

        const date = new Date(review.date);

        const formattedDate = Number.isNaN(date.getTime())
            ? clean(review.date)
            : date.toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric"
            });

        // NEW FIELD: Display the ordered item.

        const orderTag = review.order
            ? `<span class="order-tag">
                ♡ Ordered: ${clean(review.order)}
               </span>`
            : "";

        html += `
            <article class="review tilt-card"
                style="animation-delay: ${Math.min(index, 8) * 0.08}s">

                <div class="review-header">

                    <div class="avatar">${initial}</div>

                    <div>

                        <h3>${clean(review.name)}</h3>

                        <div class="review-stars">
                            ${stars(review.rating)}
                        </div>

                    </div>

                </div>

                ${orderTag}

                <p class="review-comment">
                    ${clean(review.comment)}
                </p>

                <div class="review-footer">

                    <span>${formattedDate}</span>

                    <div class="wax-seal">M.</div>

                </div>

            </article>
        `;

    });

    reviewsBox.innerHTML = html;

    activateTiltCards();

}


// =============================================
// BONUS: FILTERING AND SORTING
// =============================================

function applyFilters() {

    let filtered = [...allReviews];

    if (currentFilter !== "all") {

        filtered = filtered.filter(function (review) {

            return Number(review.rating) ===
                Number(currentFilter);

        });

    }

    const sort = sortSelect.value;

    // The API already returns newest first.

    if (sort === "oldest") {

        filtered.reverse();

    } else if (sort === "highest") {

        filtered.sort(function (a, b) {

            return Number(b.rating) - Number(a.rating);

        });

    } else if (sort === "lowest") {

        filtered.sort(function (a, b) {

            return Number(a.rating) - Number(b.rating);

        });

    }

    showReviews(filtered);

}

filterButtons.forEach(function (button) {

    button.setAttribute(
        "aria-pressed",
        String(button.dataset.filter === currentFilter)
    );

    button.addEventListener("click", function () {

        currentFilter = button.dataset.filter;

        filterButtons.forEach(function (item) {

            const active = item === button;

            item.classList.toggle("active", active);

            item.setAttribute(
                "aria-pressed",
                String(active)
            );

        });

        applyFilters();

    });

});

sortSelect.addEventListener("change", applyFilters);


// =============================================
// LOADING REVIEWS
// =============================================

async function startReviews() {

    reviewsBox.innerHTML = `
        <div class="loading-state">
            <div class="loading-icon">🥐</div>
            <p>Fresh love letters coming right up...</p>
        </div>
    `;

    summary.textContent = "Loading reviews...";

    try {

        const reviews = await loadReviews();

        if (!Array.isArray(reviews)) {
            throw new Error("Invalid review data");
        }

        allReviews = reviews;

        updateStats();

        applyFilters();

    } catch (error) {

        console.error(error);

        summary.textContent = "Reviews unavailable";

        reviewsBox.innerHTML = `
            <div class="loading-state">

                <div class="loading-icon">♡</div>

                <p>We couldn't load our reviews.</p>

                <button class="retry-button"
                    id="retry-button"
                    type="button">

                    Try again ↻

                </button>

            </div>
        `;

        document.getElementById("retry-button")
            .addEventListener("click", startReviews);

    }

}


// =============================================
// POST REVIEW
// =============================================

// This function sends the review object to Apps Script.
// JSON.stringify converts the object into JSON text.
// Apps Script saves the values in the Google Sheet.
// I check the response to make sure the review was saved.

async function sendReview(review) {

    const response = await fetch(API, {

        method: "POST",

        body: JSON.stringify(review)

    });

    if (!response.ok) {

        throw new Error("HTTP " + response.status);

    }

    const reply = await response.json();

    if (reply.result !== "success") {

        throw new Error(
            reply.message || "Review could not be saved"
        );

    }

}


// =============================================
// SUBMIT FORM
// =============================================

async function postReview(event) {

    event.preventDefault();

    const review = {

        name: nameInput.value.trim(),

        rating: Number(ratingInput.value),

        comment: commentInput.value.trim(),

        // NEW FIELD: Send the ordered item to the sheet.

        order: orderInput.value

    };

    if (!review.name || !review.comment) {

        showMessage(
            "Please enter your name and little note.",
            "error"
        );

        return;

    }

    if (!review.order) {

        showMessage(
            "Please select what you ordered.",
            "error"
        );

        return;

    }

    if (
        !Number.isInteger(review.rating) ||
        review.rating < 1 ||
        review.rating > 5
    ) {

        showMessage(
            "Please select your star rating.",
            "error"
        );

        return;

    }

    submitButton.disabled = true;

    submitButton.textContent = "Sealing your love letter...";

    showMessage("Sending your review...", "");

    try {

        await sendReview(review);

        showMessage(
            `Thank you, ${review.name}! Your love letter has been posted. ♡`,
            "success"
        );

        form.reset();

        selectedRating = 0;

        ratingInput.value = "";

        paintStars(0);

        updateStarAccessibility();

        ratingText.textContent = "Select your star rating";

        characterCount.textContent = "0 / 300";

        // Reset filters so the newest review is visible.

        currentFilter = "all";

        sortSelect.value = "newest";

        filterButtons.forEach(function (button) {

            const active = button.dataset.filter === "all";

            button.classList.toggle("active", active);

            button.setAttribute(
                "aria-pressed",
                String(active)
            );

        });

        launchConfetti();

        await startReviews();

    } catch (error) {

        console.error(error);

        showMessage(
            "Something went wrong. Please try again.",
            "error"
        );

    } finally {

        submitButton.disabled = false;

        submitButton.innerHTML =
            "Send with love ♡ <span>↗</span>";

    }

}


// =============================================
// BONUS: CLICKABLE STAR RATINGS
// =============================================

const ratingDescriptions = {

    1: "Not quite my cup of tea",

    2: "Could have been sweeter",

    3: "A lovely little visit",

    4: "Absolutely delicious!",

    5: "Sweet perfection! ♡"

};

function paintStars(rating) {

    starButtons.forEach(function (button) {

        button.classList.toggle(
            "active",
            Number(button.dataset.rating) <= rating
        );

    });

}

function updateStarAccessibility() {

    starButtons.forEach(function (button) {

        button.setAttribute(
            "aria-pressed",
            String(
                Number(button.dataset.rating) === selectedRating
            )
        );

    });

}

starButtons.forEach(function (button) {

    button.addEventListener("mouseenter", function () {

        const value = Number(button.dataset.rating);

        paintStars(value);

        ratingText.textContent =
            ratingDescriptions[value];

    });

    button.addEventListener("click", function () {

        selectedRating = Number(button.dataset.rating);

        ratingInput.value = selectedRating;

        paintStars(selectedRating);

        updateStarAccessibility();

        ratingText.textContent =
            ratingDescriptions[selectedRating];

        if (!reducedMotion && button.animate) {

            button.animate(

                [
                    { transform: "scale(1)" },
                    { transform: "scale(1.5) rotate(-15deg)" },
                    { transform: "scale(1)" }
                ],

                {
                    duration: 350,
                    easing: "ease-out"
                }

            );

        }

    });

});

document.getElementById("star-picker")
    .addEventListener("mouseleave", function () {

        paintStars(selectedRating);

        ratingText.textContent =
            ratingDescriptions[selectedRating] ||
            "Select your star rating";

    });

updateStarAccessibility();


// =============================================
// CHARACTER COUNTER
// =============================================

commentInput.addEventListener("input", function () {

    characterCount.textContent =
        `${commentInput.value.length} / 300`;

});


// =============================================
// INTERACTIVE MENU
// =============================================

document.querySelectorAll(".order-button")
    .forEach(function (button) {

        button.addEventListener("click", function () {

            orderInput.value = button.dataset.order;

            form.scrollIntoView({
                behavior: reducedMotion ? "auto" : "smooth",
                block: "center"
            });

            showMessage(
                `${button.dataset.order} selected! ♡`,
                "success"
            );

            orderInput.focus({
                preventScroll: true
            });

        });

    });


// =============================================
// DAY / NIGHT MODE
// =============================================

const themeButton = document.getElementById("theme-toggle");

function setTheme(night) {

    document.body.classList.toggle("night", night);

    themeButton.textContent = night ? "☀" : "☾";

    themeButton.setAttribute(
        "aria-label",
        night
            ? "Switch to morning theme"
            : "Switch to evening theme"
    );

    try {

        localStorage.setItem(
            "maple-theme",
            night ? "night" : "day"
        );

    } catch (error) {

        console.log("Theme storage unavailable");

    }

}

try {

    setTheme(
        localStorage.getItem("maple-theme") === "night"
    );

} catch (error) {

    setTheme(false);

}

themeButton.addEventListener("click", function () {

    setTheme(
        !document.body.classList.contains("night")
    );

});


// =============================================
// CINEMATIC LOADING SCREEN
// =============================================

setTimeout(function () {

    document.getElementById("loader")
        .classList.add("finished");

}, reducedMotion ? 0 : 1400);


// =============================================
// 3D TILT CARDS
// =============================================

function activateTiltCards() {

    if (reducedMotion) {
        return;
    }

    document.querySelectorAll(".tilt-card")
        .forEach(function (card) {

            if (card.dataset.tiltReady) {
                return;
            }

            card.dataset.tiltReady = "true";

            card.addEventListener("pointermove", function (event) {

                if (event.pointerType === "touch") {
                    return;
                }

                const rect = card.getBoundingClientRect();

                const x =
                    (event.clientX - rect.left) / rect.width - .5;

                const y =
                    (event.clientY - rect.top) / rect.height - .5;

                card.style.transform = `
                    perspective(1000px)
                    rotateX(${-y * 14}deg)
                    rotateY(${x * 14}deg)
                    translateY(-5px)
                `;

            });

            card.addEventListener("pointerleave", function () {

                card.style.transform = "";

            });

        });

}


// =============================================
// MAGNETIC BUTTONS
// =============================================

if (!reducedMotion) {

    document.querySelectorAll(".magnetic")
        .forEach(function (button) {

            button.addEventListener("pointermove", function (event) {

                if (event.pointerType === "touch") {
                    return;
                }

                const rect = button.getBoundingClientRect();

                const x =
                    event.clientX - rect.left - rect.width / 2;

                const y =
                    event.clientY - rect.top - rect.height / 2;

                button.style.transform =
                    `translate(${x * .15}px, ${y * .2}px)`;

            });

            button.addEventListener("pointerleave", function () {

                button.style.transform = "";

            });

        });

}


// =============================================
// CURSOR GLOW + SPARKLE TRAIL
// =============================================

const cursorGlow = document.getElementById("cursor-glow");

let lastSparkle = 0;

if (!reducedMotion) {

    document.addEventListener("pointermove", function (event) {

        if (event.pointerType === "touch") {
            return;
        }

        cursorGlow.style.left = event.clientX + "px";
        cursorGlow.style.top = event.clientY + "px";

        if (performance.now() - lastSparkle < 90) {
            return;
        }

        lastSparkle = performance.now();

        const sparkle = document.createElement("span");

        sparkle.className = "cursor-sparkle";

        sparkle.textContent =
            Math.random() > .5 ? "✦" : "✧";

        sparkle.style.left = event.clientX + "px";
        sparkle.style.top = event.clientY + "px";

        document.body.appendChild(sparkle);

        setTimeout(function () {

            sparkle.remove();

        }, 750);

    });

}


// =============================================
// SCROLL PROGRESS + PARALLAX
// =============================================

const progressBar = document.getElementById("scroll-progress");
const backToTop = document.getElementById("back-to-top");
const bannerImage = document.querySelector(".photo-banner > img");

function updateScroll() {

    const maxScroll =
        document.documentElement.scrollHeight -
        window.innerHeight;

    const progress = maxScroll > 0
        ? window.scrollY / maxScroll * 100
        : 0;

    progressBar.style.width =
        Math.min(100, Math.max(0, progress)) + "%";

    backToTop.classList.toggle(
        "visible",
        window.scrollY > 500
    );

    if (!reducedMotion) {

        const rect =
            bannerImage.parentElement.getBoundingClientRect();

        if (
            rect.bottom > 0 &&
            rect.top < window.innerHeight
        ) {

            const movement = Math.max(
                -30,
                Math.min(30, rect.top * -.06)
            );

            bannerImage.style.transform =
                `translateY(${movement}px)`;

        }

    }

}

window.addEventListener("scroll", updateScroll, {
    passive: true
});

backToTop.addEventListener("click", function () {

    window.scrollTo({
        top: 0,
        behavior: reducedMotion ? "auto" : "smooth"
    });

});

updateScroll();


// =============================================
// SCROLL REVEAL
// =============================================

if (!reducedMotion && "IntersectionObserver" in window) {

    const observer = new IntersectionObserver(

        function (entries) {

            entries.forEach(function (entry) {

                if (entry.isIntersecting) {

                    entry.target.classList.add("visible");

                    observer.unobserve(entry.target);

                }

            });

        },

        {
            threshold: .12
        }

    );

    document.querySelectorAll(".reveal")
        .forEach(function (element) {

            element.classList.add("reveal-ready");

            observer.observe(element);

        });

}


// =============================================
// LIVE CLOCK
// =============================================

function updateClock() {

    const now = new Date();

    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();

    const hourRotation =
        hours * 30 + minutes * .5;

    const minuteRotation =
        minutes * 6 + seconds * .1;

    const secondRotation =
        seconds * 6;

    document.getElementById("hour-hand").style.transform =
        `translateX(-50%) rotate(${hourRotation}deg)`;

    document.getElementById("minute-hand").style.transform =
        `translateX(-50%) rotate(${minuteRotation}deg)`;

    document.getElementById("second-hand").style.transform =
        `translateX(-50%) rotate(${secondRotation}deg)`;

}

updateClock();

setInterval(updateClock, 1000);


// =============================================
// CONFETTI
// =============================================

function launchConfetti() {

    if (reducedMotion) {
        return;
    }

    const container =
        document.getElementById("confetti-container");

    const symbols = ["♡", "✦", "✧", "★", "●"];

    const colors = [
        "#761d35",
        "#b96a7b",
        "#edc8cf",
        "#c59a58",
        "#fff8eb"
    ];

    for (let i = 0; i < 85; i++) {

        const piece = document.createElement("span");

        piece.className = "confetti";

        piece.textContent =
            symbols[Math.floor(Math.random() * symbols.length)];

        piece.style.color =
            colors[Math.floor(Math.random() * colors.length)];

        piece.style.left =
            Math.random() * 100 + "vw";

        piece.style.fontSize =
            10 + Math.random() * 20 + "px";

        piece.style.animationDuration =
            2 + Math.random() * 3 + "s";

        piece.style.animationDelay =
            Math.random() * .8 + "s";

        piece.style.setProperty(
            "--drift",
            (Math.random() - .5) * 350 + "px"
        );

        container.appendChild(piece);

        setTimeout(function () {

            piece.remove();

        }, 6000);

    }

}


// =============================================
// THREE.JS — REAL 3D CROISSANT
// =============================================

function createPastryScene() {

    const container =
        document.getElementById("pastry-canvas");

    function fallback() {

        container.innerHTML =
            '<div class="pastry-fallback">🥐</div>';

    }

    if (typeof THREE === "undefined") {

        fallback();

        return;

    }

    try {

        // Create a transparent 3D scene.

        const scene = new THREE.Scene();

        const camera = new THREE.PerspectiveCamera(
            38,
            container.clientWidth / container.clientHeight,
            .1,
            100
        );

        camera.position.set(0, 3.1, 7.8);

        camera.lookAt(0, 0, 0);

        const renderer = new THREE.WebGLRenderer({

            alpha: true,

            antialias: true

        });

        renderer.setPixelRatio(
            Math.min(window.devicePixelRatio, 2)
        );

        renderer.setSize(
            container.clientWidth,
            container.clientHeight
        );

        renderer.setClearColor(0x000000, 0);

        renderer.outputColorSpace = THREE.SRGBColorSpace;

        renderer.toneMapping = THREE.ACESFilmicToneMapping;

        container.appendChild(renderer.domElement);

        renderer.domElement.setAttribute(
            "aria-label",
            "Interactive three-dimensional croissant illustration"
        );

        // Studio lighting.

        const ambientLight =
            new THREE.AmbientLight(0xffe6cb, 2);

        scene.add(ambientLight);

        const keyLight =
            new THREE.DirectionalLight(0xffe2b6, 3);

        keyLight.position.set(3, 6, 5);

        scene.add(keyLight);

        const fillLight =
            new THREE.DirectionalLight(0xffb9c8, 1.5);

        fillLight.position.set(-5, 2, -3);

        scene.add(fillLight);

        // Create a procedural crescent-shaped pastry.

        const pastry = new THREE.Group();

        const segments = 160;
        const sides = 40;

        const positions = [];
        const colors = [];
        const indices = [];

        const golden = new THREE.Color("#e5a348");
        const toasted = new THREE.Color("#a95218");
        const lightCrust = new THREE.Color("#f7cb77");

        for (let i = 0; i <= segments; i++) {

            const t = i / segments;

            const angle =
                -Math.PI * .88 + t * Math.PI * 1.76;

            // Thick middle and tapered ends.

            const taper = Math.pow(
                Math.sin(Math.PI * t),
                .65
            );

            const layers =
                1 + Math.cos(t * Math.PI * 18) * .095;

            const radius =
                .035 + .61 * taper * layers;

            const centerX = Math.sin(angle) * 1.48;
            const centerZ = Math.cos(angle) * 1.04;

            for (let j = 0; j <= sides; j++) {

                const phi =
                    j / sides * Math.PI * 2;

                const texture =
                    1 + Math.sin(phi * 9 + t * 90) * .018;

                const tube = radius * texture;

                const x =
                    centerX +
                    Math.sin(angle) * Math.cos(phi) * tube;

                const y =
                    Math.sin(phi) * tube * .9;

                const z =
                    centerZ +
                    Math.cos(angle) * Math.cos(phi) * tube;

                positions.push(x, y, z);

                const baked =
                    (Math.sin(phi) + 1) / 2;

                const ridge =
                    (Math.cos(t * Math.PI * 18) + 1) / 2;

                const color = golden.clone();

                color.lerp(
                    toasted,
                    baked * .4 + ridge * .12
                );

                color.lerp(
                    lightCrust,
                    (1 - ridge) * .15
                );

                colors.push(color.r, color.g, color.b);

            }

        }

        // Connect the vertices into a solid-looking surface.

        for (let i = 0; i < segments; i++) {

            for (let j = 0; j < sides; j++) {

                const a = i * (sides + 1) + j;

                const b = a + sides + 1;

                indices.push(
                    a, a + 1, b,
                    b, a + 1, b + 1
                );

            }

        }

        const geometry = new THREE.BufferGeometry();

        geometry.setAttribute(
            "position",
            new THREE.Float32BufferAttribute(positions, 3)
        );

        geometry.setAttribute(
            "color",
            new THREE.Float32BufferAttribute(colors, 3)
        );

        geometry.setIndex(indices);

        geometry.computeVertexNormals();

        const material = new THREE.MeshStandardMaterial({

            vertexColors: true,

            roughness: .65,

            metalness: 0,

            side: THREE.DoubleSide

        });

        const croissant = new THREE.Mesh(
            geometry,
            material
        );

        pastry.add(croissant);

        // Small floating golden crumbs.

        const crumbGeometry =
            new THREE.IcosahedronGeometry(.045, 0);

        const crumbMaterial =
            new THREE.MeshStandardMaterial({
                color: 0xdba24e,
                roughness: .8
            });

        const crumbs = [];

        for (let i = 0; i < 25; i++) {

            const crumb = new THREE.Mesh(
                crumbGeometry,
                crumbMaterial
            );

            const angle = i / 25 * Math.PI * 2;

            const distance =
                1.8 + Math.random() * .6;

            crumb.position.set(
                Math.cos(angle) * distance,
                (Math.random() - .5) * 1.4,
                Math.sin(angle) * distance
            );

            crumb.rotation.set(
                Math.random() * 3,
                Math.random() * 3,
                0
            );

            crumbs.push({
                mesh: crumb,
                originalY: crumb.position.y
            });

            pastry.add(crumb);

        }

        scene.add(pastry);

        pastry.rotation.x = .25;

        // Mouse-controlled rotation.

        let targetX = .25;
        let targetY = 0;

        const heroArt =
            document.getElementById("hero-art");

        if (!reducedMotion) {

            heroArt.addEventListener(
                "pointermove",
                function (event) {

                    if (event.pointerType === "touch") {
                        return;
                    }

                    const rect =
                        heroArt.getBoundingClientRect();

                    const x =
                        (event.clientX - rect.left) /
                        rect.width - .5;

                    const y =
                        (event.clientY - rect.top) /
                        rect.height - .5;

                    targetY = x * 1.5;

                    targetX = .25 + y * .8;

                }
            );

            heroArt.addEventListener(
                "pointerleave",
                function () {

                    targetX = .25;

                    targetY = 0;

                }
            );

        }

        // Resize the canvas with the website.

        function resizeScene() {

            const width = container.clientWidth;
            const height = container.clientHeight;

            if (!width || !height) {
                return;
            }

            camera.aspect = width / height;

            camera.updateProjectionMatrix();

            renderer.setSize(width, height);

            renderer.render(scene, camera);

        }

        window.addEventListener("resize", resizeScene);

        // Animate the pastry and floating crumbs.

        let sceneVisible = true;

        if ("IntersectionObserver" in window) {

            const sceneObserver = new IntersectionObserver(

                function (entries) {

                    sceneVisible = entries[0].isIntersecting;

                }

            );

            sceneObserver.observe(heroArt);

        }

        function animate(time) {

            requestAnimationFrame(animate);

            if (!sceneVisible || document.hidden) {
                return;
            }

            const seconds = time * .001;

            pastry.rotation.x +=
                (targetX - pastry.rotation.x) * .05;

            pastry.rotation.y +=
                (
                    targetY +
                    Math.sin(seconds * .6) * .2 -
                    pastry.rotation.y
                ) * .05;

            pastry.position.y =
                Math.sin(seconds * 1.6) * .15;

            crumbs.forEach(function (crumb, index) {

                crumb.mesh.position.y =
                    crumb.originalY +
                    Math.sin(seconds * 2 + index) * .12;

                crumb.mesh.rotation.x += .005;

                crumb.mesh.rotation.y += .008;

            });

            renderer.render(scene, camera);

        }

        resizeScene();

        if (!reducedMotion) {

            requestAnimationFrame(animate);

        }

    } catch (error) {

        console.error("3D scene unavailable:", error);

        fallback();

    }

}


// =============================================
// START THE WEBSITE
// =============================================

activateTiltCards();

createPastryScene();

startReviews();

form.addEventListener("submit", postReview);
