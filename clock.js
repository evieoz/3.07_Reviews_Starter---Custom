
// ==========================================
// MAPLE STREET — LIVE LUXURY CLOCK
// ==========================================

(function () {

    const clock = document.getElementById("maple-clock");
    const ticks = document.getElementById("clock-ticks");
    const numbers = document.getElementById("clock-numbers");

    if (!clock || !ticks || !numbers) return;

    // Prevent duplicate clock decorations.
    ticks.innerHTML = "";
    numbers.innerHTML = "";

    const romanNumerals = [
        "XII", "I", "II", "III",
        "IV", "V", "VI", "VII",
        "VIII", "IX", "X", "XI"
    ];

    // ROMAN NUMERALS

    romanNumerals.forEach((numeral, index) => {

        const number = document.createElement("span");
        const angle = index * Math.PI / 6;

        number.className = "clock-number";
        number.textContent = numeral;

        number.style.left =
            `${50 + Math.sin(angle) * 35}%`;

        number.style.top =
            `${50 - Math.cos(angle) * 35}%`;

        numbers.appendChild(number);

    });

    // CLOCK TICK MARKS

    for (let i = 0; i < 60; i++) {

        const tick = document.createElement("span");
        const angle = i * Math.PI / 30;

        tick.className = "clock-tick";

        if (i % 5 === 0) {
            tick.classList.add("major");
        }

        tick.style.left =
            `${50 + Math.sin(angle) * 43}%`;

        tick.style.top =
            `${50 - Math.cos(angle) * 43}%`;

        tick.style.transform =
            `translate(-50%, -50%) rotate(${i * 6}deg)`;

        ticks.appendChild(tick);

    }

    // EASTERN TIME FORMAT

    const timeFormatter = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
    });

    const digitalFormatter = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
    });

    function setText(id, text) {

        const element = document.getElementById(id);

        if (element) {
            element.textContent = text;
        }

    }

    function rotateHand(id, angle) {

        const hand = document.getElementById(id);

        if (hand) {
            hand.style.transform =
                `translateX(-50%) rotate(${angle}deg)`;
        }

    }

    // LIVE CLOCK

    function updateClock() {

        const now = new Date();
        const parts = {};

        timeFormatter.formatToParts(now).forEach(part => {
            parts[part.type] = part.value;
        });

        const hours = Number(parts.hour);
        const minutes = Number(parts.minute);
        const seconds = Number(parts.second);

        rotateHand(
            "hour-hand",
            (hours % 12) * 30 + minutes * 0.5 + seconds / 120
        );

        rotateHand(
            "minute-hand",
            minutes * 6 + seconds * 0.1
        );

        rotateHand(
            "second-hand",
            seconds * 6
        );

        setText(
            "digital-clock",
            digitalFormatter.format(now)
        );

        updateBakeryStatus(
            parts.weekday,
            hours,
            minutes,
            seconds
        );

    }

    // AUTOMATIC OPENING HOURS

    function updateBakeryStatus(day, hours, minutes, seconds) {

        const weekend = day === "Sat" || day === "Sun";

        const openingHour = weekend ? 8 : 7;
        const closingHour = weekend ? 16 : 18;

        const currentSeconds =
            hours * 3600 + minutes * 60 + seconds;

        const openingSeconds = openingHour * 3600;
        const closingSeconds = closingHour * 3600;

        const isOpen =
            currentSeconds >= openingSeconds &&
            currentSeconds < closingSeconds;

        const status = document.getElementById("bakery-status");
        const progress = document.getElementById("hours-progress");

        let remainingSeconds = 0;

        if (status) {

            status.classList.toggle("is-open", isOpen);
            status.classList.toggle("is-closed", !isOpen);

        }

        if (isOpen) {

            setText("status-title", "We're open!");

            setText(
                "status-description",
                "Something sweet is waiting for you."
            );

            setText("countdown-label", "UNTIL CLOSING");

            remainingSeconds =
                closingSeconds - currentSeconds;

            const percentage =
                (currentSeconds - openingSeconds) /
                (closingSeconds - openingSeconds) * 100;

            if (progress) {
                progress.style.width = `${percentage}%`;
            }

            setText(
                "hours-progress-caption",
                `${Math.floor(percentage)}% of today's bakery hours have passed.`
            );

        } else {

            setText("status-title", "Resting the ovens.");

            setText("countdown-label", "UNTIL OPENING");

            setText(
                "hours-progress-caption",
                "A fresh batch is worth the wait."
            );

            if (progress) {
                progress.style.width = "0%";
            }

            if (currentSeconds < openingSeconds) {

                remainingSeconds =
                    openingSeconds - currentSeconds;

                setText(
                    "status-description",
                    `See you today at ${openingHour} AM.`
                );

            } else {

                const tomorrowOpening =
                    day === "Fri" || day === "Sat" ? 8 : 7;

                remainingSeconds =
                    86400 - currentSeconds +
                    tomorrowOpening * 3600;

                setText(
                    "status-description",
                    `See you tomorrow at ${tomorrowOpening} AM.`
                );

            }

        }

        // LIVE COUNTDOWN

        const h = Math.floor(remainingSeconds / 3600);
        const m = Math.floor((remainingSeconds % 3600) / 60);
        const s = remainingSeconds % 60;

        setText(
            "hours-countdown",
            `${h}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`
        );

    }

    // INTERACTIVE 3D CLOCK HOVER

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    const finePointer = window.matchMedia(
        "(pointer: fine)"
    ).matches;

    if (!reducedMotion && finePointer) {

        clock.addEventListener("pointermove", event => {

            const rect = clock.getBoundingClientRect();

            const x =
                (event.clientX - rect.left) / rect.width;

            const y =
                (event.clientY - rect.top) / rect.height;

            const rotateX = (y - 0.5) * -25;
            const rotateY = (x - 0.5) * 25;

            clock.style.transform = `
                perspective(1000px)
                rotateX(${rotateX}deg)
                rotateY(${rotateY}deg)
                scale(1.04)
            `;

        });

        clock.addEventListener("pointerleave", () => {

            clock.style.transform =
                "rotateX(0deg) rotateY(0deg) scale(1)";

        });

    }

    // START CLOCK

    updateClock();

    setInterval(updateClock, 1000);

    console.log("Maple Street clock successfully loaded.");

})();
