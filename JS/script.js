const siteNav = document.querySelector('.site-nav');
const menuToggle = siteNav.querySelector('.site-nav__toggle');
const navLinks = siteNav.querySelector('.site-nav__links');
const mobileNav = window.matchMedia('(max-width: 767px)');

function setNavigationOpen(isOpen) {
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    navLinks.inert = mobileNav.matches && !isOpen;
    navLinks.classList.toggle('is-open', isOpen);
    if (isOpen) navLinks.scrollTop = 0;
}

const navigationAnchors = document.querySelectorAll('.site-nav a[href^="#"]');
const sectionLinks = document.querySelectorAll('.site-nav a[href^="#"], .footer__nav a[href^="#"]');
const navigationSections = Array.from(document.querySelectorAll('#home, #projects, #about, #services, #contact, #footer'));
const anchorOffset = parseFloat(getComputedStyle(navigationSections[0]).scrollMarginTop);
let requestedSection = location.hash.slice(1);
let wasAtEnd = false;
let currentSection;

function closeMenuBeforeScroll() {
    setNavigationOpen(false);
    // Finish the closing transition before the browser reveals the target.
    navLinks.getAnimations().forEach(animation => animation.finish());
}

function closeMenuForNavigation() {
    if (!navLinks.classList.contains('is-open')) return;
    closeMenuBeforeScroll();
    menuToggle.focus({ preventScroll: true });
}

menuToggle.addEventListener('click', () => {
    setNavigationOpen(menuToggle.getAttribute('aria-expanded') !== 'true');
});

navigationAnchors.forEach(link => {
    link.addEventListener('click', () => {
        requestedSection = link.hash.slice(1);
        setCurrentNavigation(requestedSection);
        closeMenuForNavigation();
    });
});

window.addEventListener('popstate', closeMenuForNavigation);

// A fragment can occur more than once in history, at different reading positions.
const scrollPositions = new WeakMap();
window.navigation?.addEventListener('currententrychange', ({ from, navigationType }) => {
    if (navigationType !== 'push' && navigationType !== 'traverse') return;
    scrollPositions.set(from, {
        top: window.scrollY,
        width: window.innerWidth,
        height: document.documentElement.scrollHeight
    });
    if (navigationType !== 'traverse') return;

    const entry = window.navigation.currentEntry;
    const saved = scrollPositions.get(entry);
    // After a resize or project list change, use the browser's section target.
    if (!saved || saved.width !== window.innerWidth || saved.height !== document.documentElement.scrollHeight) return;

    // Wait for the browser's fragment jump before restoring the exact position.
    requestAnimationFrame(() => {
        if (window.navigation.currentEntry === entry) {
            window.scrollTo({ top: saved.top, behavior: 'instant' });
        }
    });
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        closeMenuBeforeScroll();
        menuToggle.focus();
    }
});

function closeOutsideNavigation(event) {
    if (!navLinks.classList.contains('is-open') || siteNav.contains(event.target)) return;
    // Wait for the click on pointer input so the target stays under the pointer.
    if (event.type === 'focusin' && !event.target.matches(':focus-visible')) return;
    closeMenuBeforeScroll();
    if (event.type === 'focusin') event.target.scrollIntoView({ block: 'center', behavior: 'instant' });
}

document.addEventListener('focusin', closeOutsideNavigation);
document.addEventListener('click', closeOutsideNavigation);
window.addEventListener('blur', () => {
    if (navLinks.classList.contains('is-open')) setNavigationOpen(false);
});

mobileNav.addEventListener('change', () => setNavigationOpen(false));
setNavigationOpen(false);

function setCurrentNavigation(sectionId) {
    if (sectionId === currentSection) return;
    currentSection = sectionId;
    sectionLinks.forEach(link => {
        if (link.hash === `#${sectionId}`) {
            link.setAttribute('aria-current', 'location');
        } else {
            link.removeAttribute('aria-current');
        }
    });
}

function updateCurrentNavigation() {
    // Keep the current link stable while the visitor is choosing a section.
    if (navLinks.classList.contains('is-open')) return;

    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    // Once the visitor scrolls away, a manual return to the bottom means Explore.
    if (wasAtEnd && !atEnd) requestedSection = '';
    wasAtEnd = atEnd;

    if (atEnd) {
        // On tall screens, Contact and Explore can share the last scroll position.
        const target = navigationSections.find(section => section.id === requestedSection);
        const clamped = target && target.getBoundingClientRect().top >= anchorOffset - 1;
        setCurrentNavigation(clamped ? target.id : 'footer');
        return;
    }

    // Keep the tracking line below the sticky header, even on short screens.
    const activeLine = Math.max(anchorOffset + 1, window.innerHeight * 0.3);
    let active = navigationSections[0];
    for (const section of navigationSections) {
        if (section.getBoundingClientRect().top > activeLine) break;
        active = section;
    }
    setCurrentNavigation(active.id);
}

window.addEventListener('scroll', updateCurrentNavigation, { passive: true });
window.addEventListener('resize', updateCurrentNavigation);
window.addEventListener('hashchange', () => {
    requestedSection = location.hash.slice(1);
    updateCurrentNavigation();
});
updateCurrentNavigation();

const projectsToggle = document.querySelector('.projects-toggle');
const extraProjects = Array.from(document.querySelectorAll('#project-list > .card')).slice(3);

if (extraProjects.length > 0) {
    function setProjectsExpanded(expanded) {
        extraProjects.forEach(card => { card.hidden = !expanded; });
        projectsToggle.setAttribute('aria-expanded', String(expanded));
        projectsToggle.textContent = expanded ? 'Show fewer projects' : 'Show more projects';
    }

    setProjectsExpanded(false);
    projectsToggle.hidden = false;

    projectsToggle.addEventListener('click', () => {
        const expand = projectsToggle.getAttribute('aria-expanded') === 'false';
        setProjectsExpanded(expand);
        if (expand) {
            const firstRevealedHeading = extraProjects[0].querySelector('.card-title');
            firstRevealedHeading.tabIndex = -1;
            firstRevealedHeading.focus();
        } else {
            projectsToggle.focus({ preventScroll: true });
            projectsToggle.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
    });
}

const copyEmail = document.querySelector('.contact__copy');
if (copyEmail && navigator.clipboard?.writeText) {
    const address = document.querySelector('.contact__email a');
    const status = document.querySelector('.contact__status');
    let statusTimer;

    copyEmail.hidden = false;
    copyEmail.addEventListener('click', async () => {
        clearTimeout(statusTimer);
        try {
            await navigator.clipboard.writeText(address.textContent.trim());
            status.textContent = 'Email copied!';
        } catch {
            window.getSelection()?.selectAllChildren(address);
            status.textContent = 'Select and copy the address.';
        }
        statusTimer = setTimeout(() => { status.textContent = ''; }, 2500);
    });
}

// Intersection Observer for scroll animations
const observerOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.2
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
        }
    });
}, observerOptions);
// Observe all major sections
const sections = document.querySelectorAll(`
    .introduction-container,
    .worked-with,
    #projects,
    #contact,
    .footer
`);

sections.forEach(section => {
    observer.observe(section);
});

function initBeamFooter(footer) {
    if (!footer) return;

    footer.querySelector('.footer__year').textContent = new Date().getFullYear();

    const word = footer.querySelector('.footer__word');
    const columns = footer.querySelector('.footer__columns');
    const letters = Array.from(word.textContent, (character, index) => {
        const letter = document.createElement('span');
        letter.textContent = character;
        letter.style.setProperty('--delay', 260 + index * 75 + 'ms');
        return letter;
    });
    word.replaceChildren(...letters);

    // Extend the background beyond the body's max-width without including the scrollbar.
    function fitWord() {
        const target = columns.getBoundingClientRect().width;
        const size = parseFloat(getComputedStyle(word).fontSize);
        const width = word.getBoundingClientRect().width;
        if (!width || !target) return;
        footer.style.setProperty('--gutter', (document.documentElement.clientWidth - target) / 2 + 'px');
        word.style.fontSize = size * target / width + 'px';

        // Layout offsets ignore the entrance, hover and hop transforms.
        footer.style.setProperty('--footer-width', footer.clientWidth + 'px');
        footer.style.setProperty('--footer-height', footer.clientHeight + 'px');
        word.style.setProperty('--word-top', word.offsetTop + 'px');
        word.style.setProperty('--word-y', -word.offsetTop + 'px');
        letters.forEach(letter => {
            letter.style.setProperty('--letter-x', -(word.offsetLeft + letter.offsetLeft) + 'px');
        });
    }

    fitWord();
    window.addEventListener('resize', fitWord);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    word.addEventListener('click', event => {
        if (reducedMotion.matches || event.target === word) return;
        event.target.animate([
            { transform: 'translateY(0.02em) scale(1.06, 0.9)', offset: 0.18 },
            { transform: 'translateY(-0.14em) scale(0.97, 1.05)', offset: 0.45 },
            { transform: 'translateY(0.01em) scale(1.02, 0.97)', offset: 0.7 }
        ], { duration: 750, easing: 'ease-in-out' });
    });

    let pointer = null;
    let beam = 58;
    let glow = 0;
    let frame;
    let lastFrame;

    footer.addEventListener('pointermove', event => {
        if (reducedMotion.matches) return;
        const bounds = footer.getBoundingClientRect();
        pointer = (event.clientX - bounds.left) / bounds.width;
        footer.style.setProperty('--pointer-x', event.clientX - bounds.left + 'px');
        footer.style.setProperty('--pointer-y', event.clientY - bounds.top + 'px');
    });
    footer.addEventListener('pointerleave', () => { pointer = null; });

    function animateBeam(now) {
        const frames = Math.max(0, Math.min(6, (now - lastFrame) * 0.06));
        lastFrame = now;
        const t = now / 1000;
        const drift = 58 + 9 * (0.7 * Math.sin(t * 0.21) + 0.3 * Math.sin(t * 0.077 + 1.3));
        const target = pointer === null ? drift : (30 + pointer * 52) * 0.75 + drift * 0.25;
        beam += (target - beam) * (1 - 0.965 ** frames);
        glow += ((pointer === null ? 0 : 0.85) - glow) * (1 - 0.94 ** frames);
        footer.style.setProperty('--beam', beam.toFixed(2) + '%');
        footer.style.setProperty('--glow', glow.toFixed(3));
        frame = requestAnimationFrame(animateBeam);
    }

    let inView = false;
    function updateAnimation() {
        cancelAnimationFrame(frame);
        if (reducedMotion.matches) {
            // Stop any letter bounce already in progress when the preference changes.
            word.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
        }
        if (inView && !reducedMotion.matches) {
            lastFrame = performance.now();
            frame = requestAnimationFrame(animateBeam);
        } else {
            pointer = null;
            glow = 0;
            footer.style.setProperty('--glow', 0);
        }
    }

    reducedMotion.addEventListener('change', updateAnimation);
    new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        updateAnimation();
    }).observe(footer);
}

initBeamFooter(document.querySelector('.footer'));
