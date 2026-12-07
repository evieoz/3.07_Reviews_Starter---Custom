
// ==========================================
// MAPLE STREET
// MINIMAL LUXURY NAVIGATION & POSTCARDS
// Designed by Evie Oslislo
// ==========================================

(function mapleBoutique() {

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    const finePointer = window.matchMedia(
        "(pointer: fine)"
    ).matches;

    const reviews = document.getElementById("reviews");

    // ======================================
    // PASTRY POSTAGE STAMP COLLECTION
    // ======================================

    const pastryStamps = {

        "Butter Croissant": {
            image: "images/croissant.jpg",
            emoji: "🥐"
        },

        "Cinnamon Roll": {
            image: "images/cinnamon-roll.jpg",
            emoji: "🍥"
        },

        "Strawberry Danish": {
            image: "images/strawberry-danish.jpg",
            emoji: "🍓"
        },

        "Sourdough Bread": {
            emoji: "🥖"
        },

        "Seasonal Pie": {
            emoji: "🥧"
        },

        "Coffee": {
            emoji: "☕"
        },

        "Other": {
            emoji: "♡"
        }
    };

    // ======================================
    // SAFE CUSTOMER TEXT
    // ======================================

    function escapeHTML(value) {

        return String(value ?? "").replace(
            /[&<>"']/g,
            character => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[character]
        );
    }

    function readText(card, selectors) {

        const element = card.querySelector(selectors);

        return element
            ? element.textContent.trim()
            : "";
    }

    // ======================================
    // CONVERT REVIEWS INTO POSTCARDS
    // ======================================

    function decoratePostcards() {

        if (!reviews) return;

        const cards = Array.from(reviews.children).filter(
            card => card.matches(
                "article, .review, .review-card"
            )
        );

        cards.forEach((card, index) => {

            if (card.dataset.postcardReady === "true") {
                return;
            }

            // Read existing review information.

            const name = readText(
                card,
                ".review-name, h3, h4"
            );

            const date = readText(
                card,
                ".review-date, .date, time"
            );

            const stars = readText(
                card,
                ".review-stars, .stars, .gold-stars"
            );

            const comment = readText(
                card,
                ".review-comment, .comment, .review-text"
            );

            const orderText = readText(
                card,
                ".order-tag, .review-order, .order-badge, .order"
            );

            const order = orderText
                .replace(/^[♡♥\s]*/, "")
                .replace(/^Ordered:\s*/i, "")
                .trim();

            // Preserve original reviews if information
            // cannot be located.

            if (!name || !comment || !stars) {

                console.warn(
                    "Postcard skipped: review information not found.",
                    card
                );

                return;
            }

            const rating = Math.min(
                5,
                (stars.match(/★/g) || []).length
            );

            const golden = rating === 5;

            const stamp = Object.prototype.hasOwnProperty.call(
                pastryStamps, order
            )
                ? pastryStamps[order]
                : { emoji: "♡" };

            const letterNumber = String(index + 1)
                .padStart(3, "0");

            card.dataset.postcardReady = "true";

            card.classList.add("maple-postcard");

            card.classList.toggle(
                "golden-postcard",
                golden
            );

            // ==================================
            // PERSONALIZED POSTCARD HTML
            // ==================================

            card.innerHTML = `

                <div class="postcard-paper">

                    <div class="postcard-letter">

                        <span class="postcard-edition">

                            ${golden
                                ? "✧ GOLDEN EDITION"
                                : "CORRESPONDANCE PRIVÉE"}

                            · NO. ${letterNumber}

                        </span>

                        <h3 class="postcard-greeting">
                            Dear Maple Street,
                        </h3>

                        <p class="postcard-message">${escapeHTML(comment)}</p>

                        <div class="postcard-signoff">
                            WITH LOVE,
                        </div>

                        <strong class="postcard-signature">
                            ${escapeHTML(name)}
                        </strong>

                        <small class="postcard-date">
                            ${escapeHTML(date)}
                        </small>

                    </div>

                    <div class="postcard-details">

                        <div class="postcard-stamp-area">

                            <div class="pastry-stamp">

                                <small>MAPLE POST</small>

                                ${stamp.image
                                    ? `<img src="${stamp.image}"
                                            alt="${escapeHTML(order)}"
                                            loading="lazy">`
                                    : `<span class="stamp-emoji">
                                            ${stamp.emoji}
                                       </span>`
                                }

                                <small>EST. 1987</small>

                            </div>

                            <div class="postmark"
                                 aria-hidden="true">

                                <span>MAPLE STREET</span>

                                <strong>♡</strong>

                                <span>PÂTISSERIE</span>

                            </div>

                        </div>

                        <span class="postcard-label">
                            THE EXPERIENCE
                        </span>

                        <span class="postcard-stars"
                              aria-label="${rating} out of 5 stars">${"★".repeat(rating)}${"☆".repeat(5 - rating)}</span>

                        <span class="postcard-label">
                            THE LITTLE LUXURY
                        </span>

                        <strong class="postcard-order">
                            ${escapeHTML(order || "Bakery visit")}
                        </strong>

                        <span class="postcard-wax"
                              aria-hidden="true">
                            M
                        </span>

                    </div>

                </div>

            `;

            // Stagger postcard entrance animations.

            card.style.animationDelay =
                `${Math.min(index, 8) * 70}ms`;

            // ==================================
            // IMAGE FALLBACK
            // ==================================

            const stampImage = card.querySelector(
                ".pastry-stamp img"
            );

            if (stampImage) {

                function useFallback() {

                    const fallback =
                        document.createElement("span");

                    fallback.className = "stamp-emoji";

                    fallback.textContent = stamp.emoji;

                    stampImage.replaceWith(fallback);
                }

                stampImage.addEventListener(
                    "error",
                    useFallback,
                    { once: true }
                );

                if (
                    stampImage.complete &&
                    stampImage.naturalWidth === 0
                ) {
                    useFallback();
                }
            }

            // ==================================
            // INTERACTIVE 3D POSTCARD MOVEMENT
            // ==================================

            if (!reducedMotion && finePointer) {

                card.addEventListener(
                    "pointermove",
                    event => {

                        const rect =
                            card.getBoundingClientRect();

                        if (!rect.width || !rect.height) {
                            return;
                        }

                        const x = Math.max(
                            0,
                            Math.min(
                                1,
                                (event.clientX - rect.left)
                                / rect.width
                            )
                        );

                        const y = Math.max(
                            0,
                            Math.min(
                                1,
                                (event.clientY - rect.top)
                                / rect.height
                            )
                        );

                        card.style.setProperty(
                            "--post-x",
                            `${(y - .5) * -10}deg`
                        );

                        card.style.setProperty(
                            "--post-y",
                            `${(x - .5) * 10}deg`
                        );

                        card.style.setProperty(
                            "--light-x",
                            `${x * 100}%`
                        );

                        card.style.setProperty(
                            "--light-y",
                            `${y * 100}%`
                        );
                    }
                );

                function resetPostcard() {

                    card.style.setProperty(
                        "--post-x", "0deg"
                    );

                    card.style.setProperty(
                        "--post-y", "0deg"
                    );

                    card.style.setProperty(
                        "--light-x", "50%"
                    );

                    card.style.setProperty(
                        "--light-y", "50%"
                    );
                }

                card.addEventListener(
                    "pointerleave",
                    resetPostcard
                );

                card.addEventListener(
                    "pointercancel",
                    resetPostcard
                );
            }
        });
    }

    // ======================================
    // WATCH FOR GOOGLE SHEETS REVIEWS
    // ======================================

    if (reviews) {

        const observer = new MutationObserver(
            decoratePostcards
        );

        observer.observe(reviews, {
            childList: true
        });

        decoratePostcards();
    }

    // ======================================
    // COLLECTIBLE POSTAGE STAMP FILTERS
    // ======================================

    document.querySelectorAll(".filters .filter")
        .forEach(button => {

            const filter = button.dataset.filter;

            const symbol = filter === "all"
                ? "✉"
                : "★";

            const caption = filter === "all"
                ? "All letters"
                : `${filter} ${filter === "1" ? "star" : "stars"}`;

            button.innerHTML = `

                <span class="filter-symbol"
                      aria-hidden="true">
                    ${symbol}
                </span>

                <span class="filter-caption">
                    ${caption}
                </span>

            `;
        });

    // ======================================
    // MINIMAL LUXURY NAVIGATION
    // ======================================

    const navbar = document.getElementById(
        "boutique-nav"
    );

    const indicator = document.getElementById(
        "nav-indicator"
    );

    const links = Array.from(
        document.querySelectorAll(
            ".boutique-nav nav a"
        )
    );

    const sections = links.map(link => {

        const href = link.getAttribute("href");

        if (!href || !href.startsWith("#")) {
            return null;
        }

        return document.getElementById(
            href.slice(1)
        );

    }).filter(Boolean);

    // Remove previous shrinking navbar behavior.

    if (navbar) {
        navbar.classList.remove("nav-compact");
    }

    // ======================================
    // SLIDING GOLD NAVIGATION INDICATOR
    // ======================================

    function moveIndicator(link) {

        if (!indicator || !link) return;

        indicator.style.left =
            `${link.offsetLeft}px`;

        indicator.style.width =
            `${link.offsetWidth}px`;
    }

    // ======================================
    // ACTIVE SECTION DETECTION
    // ======================================

    let hoveredLink = null;
    let scrollScheduled = false;

    function updateNavigation() {

        if (!navbar) return;

        let activeSection = "home";

        // Fixed threshold because the navbar
        // now scrolls away with the page.

        const threshold = 120;

        sections.forEach(section => {

            if (
                section.getBoundingClientRect().top
                <= threshold
            ) {

                activeSection = section.id;
            }
        });

        const pageHeight =
            document.documentElement.scrollHeight;

        const atBottom =
            window.scrollY + window.innerHeight
            >= pageHeight - 10;

        if (atBottom && sections.length) {

            activeSection =
                sections[sections.length - 1].id;
        }

        let activeLink = null;

        links.forEach(link => {

            const active =
                link.getAttribute("href") ===
                `#${activeSection}`;

            link.classList.toggle(
                "active",
                active
            );

            if (active) {

                activeLink = link;

                link.setAttribute(
                    "aria-current",
                    "location"
                );

            } else {

                link.removeAttribute("aria-current");
            }
        });

        moveIndicator(hoveredLink || activeLink);
    }

    // Smooth navigation hover effects.

    links.forEach(link => {

        link.addEventListener(
            "pointerenter",
            () => {

                hoveredLink = link;

                moveIndicator(link);
            }
        );

        link.addEventListener(
            "pointerleave",
            () => {

                hoveredLink = null;

                updateNavigation();
            }
        );

        link.addEventListener(
            "focus",
            () => {

                hoveredLink = link;

                moveIndicator(link);
            }
        );

        link.addEventListener(
            "blur",
            () => {

                hoveredLink = null;

                updateNavigation();
            }
        );
    });

    // Optimize scroll updates.

    window.addEventListener(
        "scroll",
        () => {

            if (scrollScheduled) return;

            scrollScheduled = true;

            requestAnimationFrame(() => {

                updateNavigation();

                scrollScheduled = false;
            });
        },
        { passive: true }
    );

    window.addEventListener(
        "resize",
        updateNavigation
    );

    window.addEventListener(
        "load",
        updateNavigation
    );

    if (document.fonts) {

        document.fonts.ready.then(
            updateNavigation
        );
    }

    updateNavigation();

    // ======================================
    // MAGNETIC BURGUNDY BUTTON
    // ======================================

    if (!reducedMotion && finePointer) {

        document.querySelectorAll(
            ".magnetic-button"
        ).forEach(button => {

            button.addEventListener(
                "pointermove",
                event => {

                    const rect =
                        button.getBoundingClientRect();

                    const x =
                        event.clientX -
                        rect.left -
                        rect.width / 2;

                    const y =
                        event.clientY -
                        rect.top -
                        rect.height / 2;

                    button.style.transform = `
                        translate(
                            ${x * .10}px,
                            ${y * .15}px
                        )
                        scale(1.025)
                    `;
                }
            );

            function resetButton() {

                button.style.transform = "";
            }

            button.addEventListener(
                "pointerleave",
                resetButton
            );

            button.addEventListener(
                "pointercancel",
                resetButton
            );
        });
    }

    // ======================================
    // INITIALIZATION COMPLETE
    // ======================================

    console.log(
        "Maple Street minimal boutique experience initialized."
    );

})();
