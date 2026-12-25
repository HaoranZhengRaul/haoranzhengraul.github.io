// The site: shared by the home page, the paper pages and the fun-facts page.
document.addEventListener('DOMContentLoaded', function() {
    if (window.lucide) lucide.createIcons();
    initializeTheme();
    initializeNavigation();
    initializeScrollAnimations();
    initializeMobileMenu();
    initializePublications();
    initializePaintings();
    initializePast();
});

// Past lives: two lines until a click opens the full paragraph (and a click closes it again)
function initializePast() {
    const past = document.getElementById('past');
    if (!past) return;
    const button = past.querySelector('.past-toggle');
    const full = past.querySelector('.past-full');
    button.addEventListener('click', function(e) {
        e.stopPropagation();
        const open = !past.classList.contains('open');
        past.classList.toggle('open', open);
        past.classList.add('seen');           // the arrow stops nudging once it has been used
        full.hidden = !open;
        button.setAttribute('aria-expanded', String(open));
    });
}

// Theme: day only for now (the night version looked odd with the paintings); the old button, if a
// cached page still has one, keeps working
function initializeTheme() {
    document.documentElement.setAttribute('data-theme', 'light');
    const themeToggle = document.getElementById('theme-toggle');
    if (!themeToggle) return;
    themeToggle.addEventListener('click', function() {
        const newTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        this.style.transform = 'rotate(180deg)';
        setTimeout(() => { this.style.transform = ''; }, 300);
    });
}

// Navigation: a shadow once scrolled; smooth scrolling to sections on this page; the link of the section you are in
function initializeNavigation() {
    const nav = document.querySelector('.nav');
    if (!nav) return;
    window.addEventListener('scroll', function() {
        nav.classList.toggle('scrolled', window.pageYOffset > 50);
    }, { passive: true });

    document.querySelectorAll('a[href^="#"]').forEach(link => {
        link.addEventListener('click', function(e) {
            const id = this.getAttribute('href').substring(1);
            const target = id && document.getElementById(id);
            if (!target) return;
            e.preventDefault();
            window.scrollTo({ top: id === 'about' ? 0 : target.offsetTop - 70, behavior: 'smooth' });
        });
    });

    const sectionLinks = document.querySelectorAll('.nav-link[href^="#"]');
    if (!sectionLinks.length) return;
    let ticking = false;
    function markActive() {
        ticking = false;
        const pos = window.pageYOffset + 110;
        let current = '';
        document.querySelectorAll('section[id]').forEach(section => {
            if (pos >= section.offsetTop && pos < section.offsetTop + section.offsetHeight) current = section.id;
        });
        if (window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 4) current = 'contact';
        sectionLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === '#' + current));
    }
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(markActive); } }, { passive: true });
    markActive();
}

// Mobile menu
function initializeMobileMenu() {
    const toggle = document.getElementById('mobile-menu-toggle');
    const links = document.querySelector('.nav-links');
    if (!toggle || !links) return;
    function set(open) {
        toggle.classList.toggle('active', open);
        links.classList.toggle('mobile-open', open);
        document.body.classList.toggle('menu-open', open);
        toggle.setAttribute('aria-expanded', open);
    }
    toggle.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        set(!links.classList.contains('mobile-open'));
    });
    document.querySelectorAll('.nav-link').forEach(link => link.addEventListener('click', () => set(false)));
    document.addEventListener('click', function(e) {
        if (!toggle.contains(e.target) && !links.contains(e.target)) set(false);
    });
}

// Cards rise into view once, then hand their transform back (so hover lifts still work)
// The sections' cards rise in as they come into view: a class and a CSS transition
// of opacity and transform only, and the classes go when it ends, so hovers keep their own movement.
function initializeScrollAnimations() {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const els = document.querySelectorAll('.timeline-content, .education-card, .contact-pill');
    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            observer.unobserve(el);
            el.addEventListener('transitionend', function() { el.classList.remove('reveal', 'in'); }, { once: true });
            requestAnimationFrame(function() { el.classList.add('in'); });
            setTimeout(function() { el.classList.add('in'); }, 150);    // a hidden tab draws no frames
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function(el) {
        if (el.getBoundingClientRect().top < window.innerHeight) return;    // already on screen: just there
        el.classList.add('reveal');
        observer.observe(el);
    });
}

// Publications: up to five papers show in full; past five, the list scrolls inside its box and a
// row of years lets a reader show one year's papers.
function initializePublications() {
    const list = document.getElementById('publications');
    const bar = document.getElementById('pub-filter');
    if (!list || !bar) return;
    const items = Array.from(list.querySelectorAll('.publication-item'));
    if (items.length <= 5) return;
    list.classList.add('scrolls');
    const years = Array.from(new Set(items.map(i => i.dataset.year).filter(Boolean))).sort().reverse();
    bar.innerHTML = ['All'].concat(years).map(y => `<button type="button" class="pub-chip${y === 'All' ? ' on' : ''}" data-year="${y}">${y}</button>`).join('');
    bar.classList.add('on');
    bar.addEventListener('click', e => {
        const chip = e.target.closest('.pub-chip');
        if (!chip) return;
        bar.querySelectorAll('.pub-chip').forEach(c => c.classList.toggle('on', c === chip));
        items.forEach(i => i.classList.toggle('is-hidden', chip.dataset.year !== 'All' && i.dataset.year !== chip.dataset.year));
        list.scrollTop = 0;
    });
}

// Hover cards (AMOR, Conceptizer,...): shift each card sideways so it stays inside the text column.
// Placed on load, after fonts, on resize and again on hover, so a card never slides on its first showing.
document.addEventListener('DOMContentLoaded', function() {
    const wraps = Array.from(document.querySelectorAll('.tip-wrap'));
    function place(wrap) {
        const box = wrap.querySelector('.tip-box');
        if (!box) return;
        if (wrap.classList.contains('tip-inline')) { placeInline(wrap, box); return; }
        const area = (wrap.closest('.hero-text') || document.body).getBoundingClientRect();
        const minLeft = Math.max(area.left, 8);
        const maxRight = Math.min(area.right, window.innerWidth - 8);
        const w = wrap.getBoundingClientRect();
        const width = box.offsetWidth;
        const left = w.left + w.width / 2 - width / 2;
        let shift = 0;
        if (left + width > maxRight) shift = maxRight - (left + width);
        if (left + shift < minLeft) shift = minLeft - left;
        box.style.setProperty('--tip-shift', shift + 'px');
    }
    // A long, wrapping phrase (the Veil line): the card goes up top, above the phrase's first line, inside the text column,
    // with its arrow on the middle of that line's part of the phrase (left/top from the box's positioned parent; the column from.hero-text)
    function placeInline(wrap, box) {
        const link = wrap.querySelector('a');
        const host = wrap.closest('.hero-text');
        if (!link || !host) return;
        const rects = Array.from(link.getClientRects());
        if (!rects.length) return;
        const seg = rects[0];   // up top: above the phrase's first line, the arrow on that line's part of the phrase
        const area = host.getBoundingClientRect();
        const minLeft = Math.max(area.left, 8);
        const maxRight = Math.min(area.right, window.innerWidth - 8);
        const width = box.offsetWidth, height = box.offsetHeight;
        const cx = seg.left + seg.width / 2;
        let left = cx - width / 2;
        if (left + width > maxRight) left = maxRight - width;
        if (left < minLeft) left = minLeft;
        const ref = (box.offsetParent || host).getBoundingClientRect();   // left/top count from the box's positioned parent
        box.style.left = (left - ref.left) + 'px';
        box.style.top = (seg.top - ref.top - height - 10) + 'px';
        box.style.setProperty('--tip-arrow', Math.max(14, Math.min(width - 14, cx - left)) + 'px');
        box.setAttribute('data-placed', '1');
    }
    function placeAll() {
        wraps.forEach(place);
    }
    wraps.forEach(function(wrap) {
        wrap.addEventListener('mouseenter', function() { place(wrap); requestAnimationFrame(function() { place(wrap); }); });
        wrap.addEventListener('focusin', function() { place(wrap); });
    });
    placeAll();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeAll);
    let resizeTimer;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(placeAll, 100);
    });
});

// Flips. The photo: hovering previews the other side, a click keeps it, and the next hover (after the mouse has left)
// previews the side you left; on phones a tap switches it. The hero's text side: a click on empty space (not on a word,
// a link or a button) switches it to the research map and back; no hover, so the text stays easy to read and select.
// On phones the hero doesn't flip (it is the text and the photo, as one).
const phone = window.matchMedia('(max-width: 768px), (max-width: 1100px) and (orientation: portrait), (max-height: 500px) and (pointer: coarse)');   // phones (upright or sideways), and tablets held upright

function onText(e) {
    // is the click on a rendered character (rather than on blank space)?
    let node = null, off = 0;
    if (document.caretRangeFromPoint) {
        const r = document.caretRangeFromPoint(e.clientX, e.clientY);
        if (r) { node = r.startContainer; off = r.startOffset; }
    } else if (document.caretPositionFromPoint) {
        const pos = document.caretPositionFromPoint(e.clientX, e.clientY);
        if (pos) { node = pos.offsetNode; off = pos.offset; }
    }
    if (!node || node.nodeType !== Node.TEXT_NODE) return false;
    for (const [a, b] of [[off, off + 1], [off - 1, off]]) {
        if (a < 0 || b > node.length) continue;
        const range = document.createRange();
        range.setStart(node, a);
        range.setEnd(node, b);
        for (const rect of range.getClientRects()) {
            if (e.clientX >= rect.left - 2 && e.clientX <= rect.right + 2 &&
                e.clientY >= rect.top - 2 && e.clientY <= rect.bottom + 2) return true;
        }
    }
    return false;
}

function makeFlip(root, opts) {
    opts = opts || {};
    const hover = opts.hover !== false;      // preview on hover (the photo) or not (the hero)
    const allow = opts.allow || function() { return true; };   // which clicks switch sides
    const turnMs = opts.turnMs || 0;         // the hero turns in one animation: a click during it waits for its end
    let kept = false;                        // the side that stays: false = front, true = back
    let previewing = false;
    let hold = false;                        // after a click, no preview until the mouse leaves
    let busy = false, pending = false, timer = 0;
    let down = null;                         // where the pointer went down: a drag selects text, a click turns
    const canHover = window.matchMedia('(hover: hover)').matches;
    const off = function() { return opts.notOnPhones && phone.matches; };
    function apply() {
        const back = kept !== previewing;
        root.classList.toggle('show-back', back);
        if (opts.onChange) opts.onChange(back);
    }
    function strayText() {                   // text selected inside this card, if any
        const sel = window.getSelection();
        return sel && !sel.isCollapsed && root.contains(sel.anchorNode) ? sel : null;
    }
    function turn() {
        kept = !kept;                        // keep the side being previewed (or switch, without hover)
        previewing = false;
        root.classList.add('turned');        // the hero's turn animates only once someone has clicked
        hold = hover && canHover;
        apply();
        if (!turnMs) return;
        busy = true;
        clearTimeout(timer);
        timer = setTimeout(function() {
            busy = false;
            if (pending) { pending = false; turn(); }
        }, turnMs);
    }
    if (hover && canHover) {
        root.addEventListener('mouseenter', function() {
            if (!off() && !hold) { previewing = true; apply(); }
        });
        root.addEventListener('mouseleave', function() {
            previewing = false;
            hold = false;
            apply();
        });
    }
    root.addEventListener('pointerdown', function(e) { down = { x: e.clientX, y: e.clientY }; }, { passive: true });
    root.addEventListener('mousedown', function(e) {
        // a quick second click is another turn, not a double-click that selects a word (a selected word used to
        // block every click after it)
        if (e.detail > 1 && !off() && allow(e)) e.preventDefault();
    });
    root.addEventListener('click', function(e) {
        if (off() || !allow(e)) return;
        const moved = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6;
        down = null;
        const sel = strayText();
        if (sel && moved) return;            // a drag that selected text: leave it selected, don't turn
        if (sel) sel.removeAllRanges();      // a stray selection: clear it, and turn
        if (busy) { pending = !pending; return; }   // mid-turn: turn again when it ends; the clicks' count decides
        turn();
    });
    root.addEventListener('dragstart', function(e) { e.preventDefault(); });   // a picture never drags instead of turning
    root.addEventListener('keydown', function(e) {
        if (e.target === root && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); root.click(); }
    });
    phone.addEventListener('change', function() {
        if (off()) { kept = false; previewing = false; hold = false; busy = false; pending = false; apply(); }
    });
    apply();
}

document.addEventListener('DOMContentLoaded', function() {
    const photo = document.querySelector('.flip-container');
    if (photo) {
        photo.setAttribute('tabindex', '0');
        photo.setAttribute('aria-label', 'Flip the photo');
        // the suit on the back waits until the page has loaded, so the painting and the front photo come first; a turn
        // before that fetches it at once
        const suit = photo.querySelector('.flip-back img[data-srcset]');
        const loadSuit = function() { if (suit && !suit.getAttribute('srcset')) { suit.srcset = suit.dataset.srcset; suit.src = suit.dataset.src; } };
        makeFlip(photo, { hover: false, onChange: function(back) { if (back) loadSuit(); } });   // a click (or tap) always turns it; no hover preview
        photo.addEventListener('pointerdown', loadSuit, { passive: true });
        if (document.readyState === 'complete') loadSuit(); else window.addEventListener('load', loadSuit);
    }

    const hero = document.getElementById('hero-flip');
    let shapeTimer = 0, glideTimer = 0, inertTimer = 0;
    if (hero) {
        const front = hero.querySelector('.hero-face-front');
        const back = hero.querySelector('.hero-face-back');
        const fig = back.querySelector('img');
        // the map's file waits until the page has loaded (as Safari does by itself), so the painting and the photo come
        // first; a turn toward the map before that fetches it at once
        function loadMap() { if (fig && fig.dataset.src && !fig.getAttribute('src')) fig.src = fig.dataset.src; }
        hero.setAttribute('tabindex', '0');
        hero.setAttribute('aria-label', 'Flip to my research map');
        makeFlip(hero, {
            hover: false,
            notOnPhones: true,
            turnMs: 500,                         // as long as the turn in styles.css (hero-turn)
            allow: function(e) {
                // links, buttons and the "Long, long ago" toggle do their own thing; anywhere else turns the card
                // (words and the short bullets included; a drag that selects text is left alone, in makeFlip)
                return !e.target.closest('a, button, .tip-wrap, .hero-social, .hero-buttons, .past-toggle');
            },
            onChange: function(showBack) {
                // the work happens where it cannot be seen: the card takes its new shape (and the hidden side goes
                // inert) at the turn's midpoint, when it is edge-on; the page glides to the map after the turn
                const turning = hero.classList.contains('turned');
                if (showBack) loadMap();
                clearTimeout(shapeTimer);
                clearTimeout(glideTimer);
                clearTimeout(inertTimer);
                shapeTimer = setTimeout(function() { hero.classList.toggle('map-shape', showBack); requestAnimationFrame(photoSizes); },
                                        turning ? 250 : 0);     // the photo's frame changes height with the card
                if (showBack && turning) glideTimer = setTimeout(revealMap, 280);    // just after the shape is taken
                inertTimer = setTimeout(function() {
                    front.inert = showBack;          // the hidden side takes no focus or clicks (CSS already stops its clicks)
                    back.inert = !showBack;
                }, turning ? 520 : 0);
            }
        });
        // the map is ready before the first click: fetched and decoded once the page has loaded (a lazy image could
        // show an empty card on the first turn, Safari especially)
        window.addEventListener('load', function() {
            if (!fig || phone.matches) return;
            loadMap();
            fig.loading = 'eager';
            if (fig.decode) fig.decode().catch(function() {});
        });
        phone.addEventListener('change', function() { if (!phone.matches && document.readyState === 'complete') loadMap(); });
        // When the map is turned over and its foot is below the window, glide down just enough to show all of it,
        // never so far that its top slips under the bar.
        function revealMap() {
            const r = hero.getBoundingClientRect();
            const bar = document.querySelector('.nav');
            const gap = 14;
            const below = r.bottom + gap - window.innerHeight;
            if (below <= 0) return;
            const dy = Math.min(below, Math.max(0, r.top - (bar ? bar.offsetHeight : 0) - gap));
            if (dy <= 2) return;
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { window.scrollBy({ top: dy, behavior: 'instant' }); return; }
            // our own short, even glide (0.38 s, easing out), the same in every browser (Chrome's smooth scroll was slower);
            // a wheel or a touch stops it, so it never fights the reader
            const y0 = window.scrollY, t0 = performance.now(), dur = 380;
            let stopped = false;
            const stop = function() { stopped = true; };
            window.addEventListener('wheel', stop, { once: true, passive: true });
            window.addEventListener('touchstart', stop, { once: true, passive: true });
            (function step(now) {
                if (stopped) return;
                const k = Math.min(1, ((now || performance.now()) - t0) / dur);
                window.scrollTo({ top: y0 + dy * (1 - Math.pow(1 - k, 3)), behavior: 'instant' });
                if (k < 1) requestAnimationFrame(step);
                else { window.removeEventListener('wheel', stop); window.removeEventListener('touchstart', stop); }
            })();
        }
    }

    initializeTimeline();
    initializeScroll();
    initializePhotoFit();
});

// The photo is never cropped: its frame takes the picture's own shape. The text column sets the
// height; the photo's width follows from it (the picture's width/height ratio, plus the silk mount around it). Sized
// for the closed hero; when "Long, long ago" opens or the map turns, the frame grows taller and the picture fills it.
// The photos come in several sizes (srcset); tell the browser how large each one is actually drawn, so it picks the
// file nearest that size. A photo far larger than it is drawn shows a wavy moire while it moves (the browsers shrink it
// quickly mid-motion). With object-fit: cover the drawn width can exceed the box when the box is tall.
function photoSizes() {
    // while the fonts load, the text (and so the photo's frame) is not its final size: the fit that runs when they are
    // ready decides (asking earlier fetched a bigger copy for a frame that then shrank)
    if (document.fonts && document.fonts.status === 'loading') return;
    const dpr = window.devicePixelRatio || 1;
    document.querySelectorAll('.profile-image').forEach(function(img) {
        const z = parseFloat(getComputedStyle(img).getPropertyValue('--zoom')) || 1;   // the photo's zoom draws the copy larger: choose it for the frame, so no bigger file
        const b = img.getBoundingClientRect(), r = { width: b.width / z, height: b.height / z };
        if (!r.width || !r.height) return;
        const ratio = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0.75;
        const want = Math.ceil(Math.max(r.width, r.height * ratio));
        // keep the copy the browser already chose when it fits (sharp enough, and at most 1.3 times the drawn size, so
        // no moire while it moves): a new `sizes` would only fetch a second copy of the same photo
        if (!img.currentSrc) return;         // the browser has not said which copy it chose yet: ask again later
        const file = img.currentSrc.split('/').pop().split('?')[0];
        const hit = img.srcset.split(',').map(function(c) { return c.trim().split(/\s+/); })
            .find(function(c) { return c[0].split('/').pop() === file; });
        const have = hit ? parseInt(hit[1], 10) : 0;
        if (have >= want * dpr && have <= want * dpr * 1.3) return;
        img.sizes = want + 'px';
    });
}

// Each photo is framed on the person (data-face: where the face is across and down, and the photo's width over its height;
// data-centre: the middle of the figure, if it is not the face). The stylesheet draws the framing for the usual frame from
// the first paint; only a frame much taller than the photo's own shape (an upright tablet, or the column grown by the
// research map or "Long, long ago") moves the crop here, so the figure sits in the middle. A style is written only when it
// changes.
function frameFaces() {
    document.querySelectorAll('.profile-image[data-face]').forEach(function(img) {
        const f = img.dataset.face.split(' ').map(Number), ratio = f[2];
        const aim = img.dataset.centre ? Number(img.dataset.centre) : f[0];
        const w = img.clientWidth, h = img.clientHeight;
        if (!w || !h) return;
        const sx = Math.max(1, ratio * h / w);           // the photo's width over the frame's, once it covers the frame
        let want = '';                                   // '' = the stylesheet's framing
        if (sx > 1.1) {
            const z = parseFloat(getComputedStyle(img).getPropertyValue('--zoom')) || 1;
            const target = 1 - 0.5 / z;                  // where the figure must sit before the zoom (from the right) to end in the middle
            const x = Math.max(0, Math.min(1, (aim * sx - target) / (sx - 1)));
            want = (x * 100).toFixed(1) + '% ' + (img.classList.contains('formal-suit') ? '8%' : 'top');
        }
        if ((img.dataset.framed || '') !== want) { img.style.objectPosition = want; img.dataset.framed = want; }
    });
}

function initializePhotoFit() {
    const hero = document.querySelector('.hero');
    const left = document.querySelector('.hero-left');
    const img = document.querySelector('.flip-front .profile-image');
    const box = document.querySelector('.hero-image');
    if (!hero || !left || !img) return;
    const desk = window.matchMedia('(min-width: 700px) and (orientation: portrait), (min-width: 769px)');   // the two columns
    const upright = window.matchMedia('(min-width: 700px) and (max-width: 1100px) and (orientation: portrait)');   // a tablet held upright
    function fit() {
        if (!desk.matches) { hero.style.removeProperty('--photo-w'); if (box) { box.style.removeProperty('max-height'); box.style.removeProperty('min-height'); } photoSizes(); frameFaces(); return; }
        const past = document.getElementById('past');
        const flip = document.getElementById('hero-flip');
        if ((past && past.classList.contains('open')) || (flip && flip.classList.contains('show-back'))) return;
        const ratio = 1200 / 1600;   // the Palmer House photo's own shape (not the browser's rounded natural size, which moves with sizes)
        hero.style.removeProperty('--photo-w');   // every pass starts from the stylesheet's width, so a pass made before the fonts arrived cannot hold the photo wide
        if (box) { box.style.removeProperty('max-height'); box.style.removeProperty('min-height'); }
        if (upright.matches) {                  // a tablet held upright: a taller photo, a third of the width (styles.css), down to the news line
            photoSizes(); frameFaces(); redrawPaintings();
            return;
        }
        // at most about a third of the screen's width: on a tablet the narrow column grows tall, and the photo would follow
        // it to the whole screen's height; held there, the photo keeps its own shape instead of the column's height
        const cap = Math.max(260, Math.round(window.innerWidth * 0.3));
        let w = 0, natural = 0;
        for (let i = 0; i < 3; i++) {           // the column's height depends a little on its width: settle in a few steps
            const picture = left.getBoundingClientRect().height - 6 - 31;   // less the column's top gap and the mount's silk
            natural = Math.round(picture * ratio + 28);
            w = Math.max(260, Math.min(480, cap, natural));
            hero.style.setProperty('--photo-w', w + 'px');
        }
        if (box && natural > w) { const h = Math.round((w - 28) / ratio + 31) + 'px'; box.style.maxHeight = h; box.style.minHeight = h; }
        photoSizes();
        frameFaces();
        redrawPaintings();
    }
    fit();
    // the frame grows when the research map is turned over or "Long, long ago" opens: frame the photos again for its shape
    if ('ResizeObserver' in window) {
        let pending = 0;
        new ResizeObserver(function() { cancelAnimationFrame(pending); pending = requestAnimationFrame(frameFaces); })
            .observe(document.querySelector('.flip-container'));
    }
    if (!img.complete) img.addEventListener('load', fit, { once: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    let t;
    window.addEventListener('resize', function() { clearTimeout(t); t = setTimeout(fit, 120); });
}

// Experience: each stretch of the line fades into the next position's colour; on wide screens the cards alternate and
// tuck into each other, as far as the shortest card allows without a collision.
function initializeTimeline() {
    const timeline = document.querySelector('.timeline');
    if (!timeline) return;
    const items = Array.from(timeline.querySelectorAll('.timeline-item'));
    items.forEach(function(item, i) {
        const next = items[i + 1];
        if (next) item.style.setProperty('--c-next', getComputedStyle(next).getPropertyValue('--c').trim());
    });
    const wide = window.matchMedia('(min-width: 900px)');
    function links() {                               // each stretch of line runs from this dab to the next
        items.forEach(function(item, i) {
            const next = items[i + 1];
            if (!next) return;
            const a = item.querySelector('.timeline-marker').getBoundingClientRect();
            const b = next.querySelector('.timeline-marker').getBoundingClientRect();
            item.style.setProperty('--link-h', Math.max(0, b.top - a.top) + 'px');
        });
    }
    function layout() {
        if (wide.matches && items.length > 2) {
            const gap = 46;                          // even breathing room between cards on the same side
            const heights = items.map(i => i.querySelector('.timeline-content').offsetHeight);
            const fit = Math.min.apply(null, heights.slice(1, -1).map(h => (h - gap) / 2));
            timeline.style.setProperty('--tuck', -Math.max(0, Math.min(44, Math.floor(fit))) + 'px');
        } else {
            timeline.style.removeProperty('--tuck');
        }
        links();
    }
    layout();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    window.addEventListener('load', layout);
    // the cards can take their new gap a few frames after it is set, and fonts.ready can come before the fonts (Chrome):
    // whenever the timeline's own size changes, measure the stretches again (that changes no size, so it cannot loop)
    if ('ResizeObserver' in window) new ResizeObserver(links).observe(timeline);
    let t;
    window.addEventListener('resize', function() { clearTimeout(t); t = setTimeout(layout, 120); });
}

// The paintings. The crisp one along the hero's foot drifts as you scroll, the way a handscroll is unrolled (right to
// left), and leans a little toward the mouse; it starts at the painting's right end. The faint page-wide copy fades in
// once the hero scrolls away and pans across the whole page as you read down, so the painting is always there.
let redrawPaintings = function() {};
function initializeScroll() {
    const band = document.querySelector('.hero-scroll');
    const page = document.querySelector('.page-scroll');
    const hero = document.querySelector('.hero');
    const bar = document.querySelector('.nav');
    if (!band && !page) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let mx = 0, queued = false, m = null, vw = 0, vh = 0;
    // what the drawing needs, measured once and again whenever something changes size, so scrolling reads no layout
    function measure() {
        if (window.innerWidth !== vw) { vw = window.innerWidth; vh = window.innerHeight; }   // a phone's bars folding away change only the height: keep it
        m = { over: 0, drift: 0, heroH: 1, below: false, start: 0, end: 1, pageOver: 0, docH: 1 };
        if (band && hero) {
            m.over = Math.max(0, band.offsetWidth - vw);
            m.drift = parseFloat(getComputedStyle(hero).getPropertyValue('--band-drift')) || 0;
            m.heroH = hero.offsetHeight;
            const top = hero.getBoundingClientRect().top + window.pageYOffset + band.offsetTop;   // the painting's top on the page
            m.below = top >= vh;                       // a phone: the painting starts below the first screen, so it unrolls
            m.start = top - vh;                        // from the moment it comes into view
            m.end = top - (bar ? bar.offsetHeight : 0);   // to the moment its top reaches the bar
        }
        if (page) {
            m.pageOver = Math.max(0, page.offsetWidth - vw);
            m.docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        }
    }
    function draw() {
        queued = false;
        if (!m) measure();
        const y = window.pageYOffset;
        if (band && hero) {
            // as the page scrolls, the painting glides down, away from the buttons and the photo, until its top is
            // fully in view, and drifts to the left
            const p = Math.max(0, Math.min(1, m.below ? (y - m.start) / Math.max(1, m.end - m.start) : y / Math.max(1, m.heroH * 0.6)));
            const x = still.matches ? 0 : -p * m.over + mx * 12;
            const dy = still.matches ? 0 : p * m.drift;
            band.style.transform = 'translate3d(' + x.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px, 0)';
        }
        if (page) {
            const docP = Math.max(0, Math.min(1, y / m.docH));
            const x = still.matches ? -m.pageOver * 0.5 : -docP * m.pageOver;      // drifts left as you read down
            page.style.transform = 'translate3d(' + x.toFixed(1) + 'px, 0, 0)';
            // hidden on the first screen (it covered the text there), fading in as the hero scrolls away
            const fade = hero ? Math.max(0, Math.min(1, (y - m.heroH * 0.35) / (m.heroH * 0.4))) : 1;
            page.style.setProperty('--page-fade', fade.toFixed(3));
        }
    }
    function queue() {
        if (queued) return;
        queued = true;
        requestAnimationFrame(draw);
        setTimeout(function() { if (queued) draw(); }, 60);   // if frames are paused (a background tab), draw anyway
    }
    function remeasure() { m = null; queue(); }
    redrawPaintings = remeasure;
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', remeasure);
    window.addEventListener('load', remeasure);
    if ('ResizeObserver' in window) {
        const sizes = new ResizeObserver(remeasure);
        [hero, band, page, document.body].forEach(function(e) { if (e) sizes.observe(e); });
    }
    if (hero) {
        hero.addEventListener('mousemove', function(e) { mx = e.clientX / window.innerWidth - 0.5; queue(); });
        hero.addEventListener('mouseleave', function() { mx = 0; queue(); });
    }
    draw();
}

// The painting picker in the top bar: three classical handscrolls; the visitor's choice is kept for their next visit.
// Only the chosen painting downloads (each is a CSS variable switched by <html data-painting>).
const PAINTING_NAMES = { qingming: '清明上河圖', streams: '溪山無盡', qianli: '千里江山圖' };
// the footer's credit names the painting actually shown (each page, each choice)
const PAINTING_CREDITS = {
    streams: ['https://www.clevelandart.org/art/1953.126', 'Streams and Mountains without End', '溪山無盡',
              'China, c. 1100\u20131150, The Cleveland Museum of Art, public domain.'],
    qingming: ['https://commons.wikimedia.org/wiki/File:Along_the_River_During_the_Qingming_Festival_Section_3.jpg',
               'Along the River During the Qingming Festival', '清明上河圖',
               'Zhang Zeduan, 12th century, the Rainbow Bridge, Palace Museum, Beijing, public domain.'],
    qianli: ['https://commons.wikimedia.org/wiki/File:Wang_Ximeng_-_A_Thousand_Li_of_River_(Bridge).jpg',
             'A Thousand Li of Rivers and Mountains', '千里江山圖', 'Wang Ximeng, 1113, Palace Museum, Beijing, public domain.']
};
function showCredit(current) {
    const c = PAINTING_CREDITS[current];
    const el = document.querySelector('.footer .credit');
    if (!c || !el) return;
    const a = document.createElement('a');
    a.href = c[0]; a.target = '_blank'; a.rel = 'noopener';
    const em = document.createElement('em');
    em.textContent = c[1];
    a.append(em, ' (' + c[2] + ')');
    el.replaceChildren('Painting: ', a, ', ' + c[3]);
}
function initializePaintings() {
    const picker = document.getElementById('paint-picker');
    const root = document.documentElement;
    if (!root.getAttribute('data-painting')) root.setAttribute('data-painting', 'streams');
    function show() {
        const current = root.getAttribute('data-painting');
        showCredit(current);
        if (!picker) return;
        const label = picker.querySelector('.paint-current');
        if (label) label.textContent = PAINTING_NAMES[current] || '';
        picker.querySelectorAll('[data-painting]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.painting === current)));
    }
    show();
    if (!picker) return;
    const toggle = document.getElementById('paint-toggle');
    function open(on) {
        picker.classList.toggle('open', on);
        toggle.setAttribute('aria-expanded', String(on));
    }
    toggle.addEventListener('click', function(e) { e.stopPropagation(); open(!picker.classList.contains('open')); });
    picker.querySelectorAll('[data-painting]').forEach(function(b) {
        b.addEventListener('click', function(e) {
            e.stopPropagation();
            root.setAttribute('data-painting', b.dataset.painting);
            try { localStorage.setItem('painting-choice', b.dataset.painting); } catch (err) {}
            show();
            open(false);
            requestAnimationFrame(function() { redrawPaintings(); window.dispatchEvent(new Event('resize')); });
        });
    });
    document.addEventListener('click', function(e) { if (!picker.contains(e.target)) open(false); });
    document.addEventListener('keydown', function(e) { if (e.key === 'Escape') open(false); });
}

// Paper cards: a click anywhere on a card opens the paper's own page; the title link keeps its own target (arXiv and the like).
document.querySelectorAll('.publication-item').forEach(function(card) {
    var page = card.querySelector('a.publication-link');
    if (!page) return;
    card.addEventListener('click', function(e) {
        if (e.target.closest('a') || String(window.getSelection())) return;   // links act on their own; selecting text is not a click
        if (e.metaKey || e.ctrlKey) window.open(page.href, '_blank'); else window.location.href = page.href;
    });
});

// Paper pages: the PDF preview loads where the browser can draw a PDF inside a page. Safari on iPad and Android cannot (the
// box stays white), so there the paper's first page stands in, and a tap opens the whole paper in the browser's own viewer;
// those devices then skip the PDF download as well.
(function () {
    const held = document.querySelector('.paper-pdf embed[data-src]');
    if (!held) return;
    const ua = navigator.userAgent;
    const iPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const iPhone = /iPhone|iPod/.test(ua);
    const page = document.querySelector('.paper-pdf .pdf-page');
    if (page && (iPad || (!iPhone && navigator.pdfViewerEnabled === false))) {
        held.remove();
        page.hidden = false;
        const note = document.querySelector('.paper-pdf .note');
        if (note) note.hidden = true;
        return;
    }
    const live = document.createElement('embed');         // a fresh element, so every browser loads it
    live.type = 'application/pdf';
    live.src = held.dataset.src;
    live.setAttribute('aria-label', held.getAttribute('aria-label'));
    held.replaceWith(live);
})();
