(() => {
    "use strict";

    const root = document.documentElement;
    const $ = (s, p = document) => p.querySelector(s);
    const $$ = (s, p = document) => [...p.querySelectorAll(s)];
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    /* ---------- Preloader (no GSAP dependency, always resolves) ---------- */
    const started = performance.now();
    const reveal = () => root.classList.add("loaded");
    const afterLoad = () => setTimeout(reveal, Math.max(0, 1150 - (performance.now() - started)));
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });
    setTimeout(reveal, 4000); // failsafe

    /* ---------- Theme toggle ---------- */
    const themeBtn = $(".theme-btn");
    let themeTimer;
    const syncThemeLabel = () => {
        const dark = root.getAttribute("data-theme") !== "light";
        themeBtn.textContent = dark ? "LIGHT" : "DARK";
        themeBtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    };
    themeBtn.addEventListener("click", () => {
        const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
        if (!reduceMotion.matches) {
            root.classList.add("theme-anim");
            clearTimeout(themeTimer);
            themeTimer = setTimeout(() => root.classList.remove("theme-anim"), 400);
        }
        root.setAttribute("data-theme", next);
        try { localStorage.setItem("theme", next); } catch (e) { }
        syncThemeLabel();
    });
    syncThemeLabel();

    /* ---------- Menu overlay ---------- */
    const menu = $("#menu");
    const menuBtn = $(".menu-btn");
    const menuLabel = $(".menu-label");
    const setMenu = (open) => {
        menu.classList.toggle("open", open);
        menu.setAttribute("aria-hidden", String(!open));
        menuBtn.setAttribute("aria-expanded", String(open));
        menuLabel.textContent = open ? "CLOSE" : "MENU";
        document.body.style.overflow = open ? "hidden" : "";
        document.body.classList.toggle("menu-open", open);
    };
    menuBtn.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); menuBtn.focus(); }
    });

    /* ---------- Scroll: progress bar, header state, back-to-top ---------- */
    const bar = $(".scroll-progress span");
    const header = $(".site-header");
    const topBtn = $(".top-btn");
    let ticking = false;
    const onScroll = () => {
        const y = window.scrollY || root.scrollTop;
        const max = root.scrollHeight - window.innerHeight;
        bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
        header.classList.toggle("scrolled", y > 24);
        topBtn.classList.toggle("show", y > 700);
        ticking = false;
    };
    window.addEventListener("scroll", () => {
        if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();

    topBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" });
    });

    /* ---------- Reveal on scroll ---------- */
    const revealEls = $$(".reveal");
    if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
        revealEls.forEach((el) => io.observe(el));
    } else {
        revealEls.forEach((el) => el.classList.add("in"));
    }

    /* ---------- Copy email ---------- */
    $$("[data-copy]").forEach((btn) => {
        btn.addEventListener("click", async () => {
            const text = btn.dataset.copy;
            try {
                await navigator.clipboard.writeText(text);
            } catch (e) {
                const ta = document.createElement("textarea");
                ta.value = text;
                ta.style.cssText = "position:fixed;opacity:0";
                document.body.appendChild(ta);
                ta.select();
                try { document.execCommand("copy"); } catch (err) { }
                ta.remove();
            }
            btn.textContent = "COPIED ✓";
            btn.classList.add("done");
            setTimeout(() => { btn.textContent = "COPY"; btn.classList.remove("done"); }, 1800);
        });
    });

    /* ---------- Draggable toolbox row (mouse drag; touch uses native scroll) ---------- */
    const dragRow = $(".drag-row");
    if (dragRow) {
        let down = false, startX = 0, startLeft = 0, moved = 0;
        dragRow.addEventListener("pointerdown", (e) => {
            if (e.pointerType !== "mouse" || e.button !== 0) return;
            down = true; startX = e.clientX; startLeft = dragRow.scrollLeft; moved = 0;
        });
        window.addEventListener("pointermove", (e) => {
            if (!down) return;
            const dx = e.clientX - startX;
            moved = Math.max(moved, Math.abs(dx));
            if (moved > 4) dragRow.classList.add("dragging");
            dragRow.scrollLeft = startLeft - dx;
        });
        const end = () => { down = false; dragRow.classList.remove("dragging"); };
        window.addEventListener("pointerup", end);
        window.addEventListener("pointercancel", end);
    }

    /* ---------- Custom dot cursor (desktop, fine pointer) ---------- */
    if (window.matchMedia("(pointer: fine)").matches) {
        const dot = $(".cursor");
        let ready = false;
        window.addEventListener("mousemove", (e) => {
            if (!ready) { ready = true; root.classList.add("cursor-ready"); dot.classList.add("on"); }
            dot.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
        }, { passive: true });
        document.addEventListener("mouseleave", () => dot.classList.remove("on"));
        document.addEventListener("mouseenter", () => ready && dot.classList.add("on"));
        const hoverSel = "a, button, .drag-row, .shot, .cell";
        document.addEventListener("mouseover", (e) => dot.classList.toggle("big", !!e.target.closest(hoverSel)));
    }

    /* ---------- Pinned showcase (GSAP ScrollTrigger, desktop only) ---------- */
    const showcase = $("#showcase");
    const slides = $$(".slide", showcase);
    const hudNow = $(".hud-now");
    const hudBar = $(".hud-bar i");

    const setActive = (n) => {
        slides.forEach((s, i) => {
            s.classList.toggle("is-active", i === n);
            s.classList.toggle("is-past", i < n);
        });
        hudNow.textContent = String(n + 1).padStart(2, "0");
    };

    if (window.gsap && window.ScrollTrigger && showcase) {
        gsap.registerPlugin(ScrollTrigger);
        const mm = gsap.matchMedia();

        mm.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
            root.classList.add("pinned");
            setActive(0);
            const n = slides.length;
            let current = 0;

            const st = ScrollTrigger.create({
                trigger: showcase,
                start: "top top",
                end: () => "+=" + Math.round(Math.min(3200, Math.max(2800, window.innerHeight * 0.7 * n))),
                pin: true,
                anticipatePin: 1,
                invalidateOnRefresh: true,
                onUpdate: (self) => {
                    const idx = Math.min(n - 1, Math.floor(self.progress * n));
                    if (idx !== current) { current = idx; setActive(idx); }
                    hudBar.style.transform = `scaleX(${self.progress})`;
                }
            });

            return () => {
                st.kill();
                root.classList.remove("pinned");
                slides.forEach((s) => s.classList.remove("is-active", "is-past"));
                hudBar.style.transform = "";
            };
        });

        window.addEventListener("load", () => ScrollTrigger.refresh());
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
})();
