(() => {
    "use strict";

    const triggers = [...document.querySelectorAll("[data-gallery]")];
    if (!triggers.length) return;

    const box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Project screenshots");
    box.setAttribute("aria-hidden", "true");
    box.innerHTML =
        '<button type="button" class="lb-close" aria-label="Close gallery">✕</button>' +
        '<button type="button" class="lb-prev" aria-label="Previous screenshot">←</button>' +
        '<div class="lightbox-stage"><img alt=""></div>' +
        '<div class="lightbox-bar"><b></b><span class="lb-cap"></span><span class="lb-count"></span></div>' +
        '<button type="button" class="lb-next" aria-label="Next screenshot">→</button>';
    document.body.appendChild(box);

    const img = box.querySelector("img");
    const barTitle = box.querySelector(".lightbox-bar b");
    const barCap = box.querySelector(".lb-cap");
    const barCount = box.querySelector(".lb-count");
    const closeBtn = box.querySelector(".lb-close");
    const prevBtn = box.querySelector(".lb-prev");
    const nextBtn = box.querySelector(".lb-next");
    let items = [], index = 0, title = "", opener = null, clearTimer;

    const preload = (i) => {
        const item = items[(i + items.length) % items.length];
        if (item && item.src) {
            const pre = new Image();
            pre.src = item.src;
        }
    };

    const show = (i) => {
        index = (i + items.length) % items.length;
        const it = items[index];
        img.src = it.src;
        img.alt = `${title} — ${it.caption}`;
        barTitle.textContent = title;
        barCap.textContent = "· " + it.caption;
        barCount.textContent = `${index + 1} / ${items.length}`;
        preload(index + 1);
        preload(index - 1);
    };

    const open = (trigger) => {
        try { items = JSON.parse(trigger.dataset.gallery); } catch (e) { return; }
        if (!items.length) return;
        title = trigger.dataset.title || "";
        opener = trigger;
        clearTimeout(clearTimer);
        show(0);
        box.classList.add("open");
        box.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
        closeBtn.focus();
    };

    const close = () => {
        box.classList.remove("open");
        box.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
        // clear the image only after the fade-out finishes (no broken-image flash)
        clearTimeout(clearTimer);
        clearTimer = setTimeout(() => { if (!box.classList.contains("open")) img.removeAttribute("src"); }, 350);
        if (opener) opener.focus();
    };

    triggers.forEach((t) => t.addEventListener("click", () => open(t)));

    // Secondary buttons that open a gallery defined elsewhere on the page
    document.querySelectorAll("[data-gallery-for]").forEach((b) => {
        b.addEventListener("click", () => {
            const target = document.getElementById(b.dataset.galleryFor);
            if (target) open(target);
        });
    });

    closeBtn.addEventListener("click", close);
    prevBtn.addEventListener("click", () => show(index - 1));
    nextBtn.addEventListener("click", () => show(index + 1));
    box.addEventListener("click", (e) => { if (e.target === box) close(); });

    // Touch swipe support for mobile
    let touchStartX = 0;
    box.addEventListener("touchstart", (e) => {
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    box.addEventListener("touchend", (e) => {
        const diff = e.changedTouches[0].screenX - touchStartX;
        if (Math.abs(diff) > 50) show(diff < 0 ? index + 1 : index - 1);
    }, { passive: true });

    document.addEventListener("keydown", (e) => {
        if (!box.classList.contains("open")) return;
        if (e.key === "Escape") close();
        else if (e.key === "ArrowLeft") show(index - 1);
        else if (e.key === "ArrowRight") show(index + 1);
        else if (e.key === "Tab") {
            // keep focus inside the dialog
            const f = [closeBtn, prevBtn, nextBtn];
            const i = f.indexOf(document.activeElement);
            e.preventDefault();
            f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
        }
    });
})();
