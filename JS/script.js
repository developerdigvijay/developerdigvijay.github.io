const particlePool = [];
const maxParticles = 50;
let lastTime = 0;

const menuToggle = document.querySelector('.site-nav__toggle');
const navLinks = document.querySelector('.site-nav__links');

function setNavigationOpen(isOpen) {
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    navLinks.classList.toggle('is-open', isOpen);
}

const navigationAnchors = document.querySelectorAll('.site-nav a[href^="#"]');

menuToggle.addEventListener('click', () => {
    setNavigationOpen(menuToggle.getAttribute('aria-expanded') !== 'true');
});

navigationAnchors.forEach(link => {
    link.addEventListener('click', () => {
        const wasOpen = menuToggle.getAttribute('aria-expanded') === 'true';
        setNavigationOpen(false);
        setCurrentNavigation(link.hash.slice(1));
        if (wasOpen && window.innerWidth < 768) {
            // Finish collapsing the menu before the browser calculates the anchor position.
            navLinks.getAnimations().forEach(animation => animation.finish());
            menuToggle.focus({ preventScroll: true });
        }
    });
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setNavigationOpen(false);
        menuToggle.focus();
    }
});

window.addEventListener('resize', () => {
    if (window.innerWidth >= 768 && menuToggle.getAttribute('aria-expanded') === 'true') {
        setNavigationOpen(false);
    }
});

const navigationSections = document.querySelectorAll('#home, #about, #services, #projects, #contact');

function setCurrentNavigation(sectionId) {
    navigationAnchors.forEach(link => {
        if (link.hash === `#${sectionId}`) {
            link.setAttribute('aria-current', 'location');
        } else {
            link.removeAttribute('aria-current');
        }
    });
}

function updateCurrentNavigation() {
    let activeSectionId = navigationSections[0].id;
    const activeLine = window.innerHeight * 0.3;

    navigationSections.forEach(section => {
        if (section.getBoundingClientRect().top <= activeLine) {
            activeSectionId = section.id;
        }
    });

    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        activeSectionId = navigationSections[navigationSections.length - 1].id;
    }

    setCurrentNavigation(activeSectionId);
}

window.addEventListener('scroll', updateCurrentNavigation, { passive: true });
window.addEventListener('resize', updateCurrentNavigation);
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
            extraProjects[0].tabIndex = -1;
            extraProjects[0].focus();
        } else {
            projectsToggle.focus();
            projectsToggle.scrollIntoView({ block: 'nearest', behavior: 'instant' });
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

function createParticle() {
    if (particlePool.length >= maxParticles) return;

    const particle = document.createElement('div');
    particle.className = 'particle';
    particle.style.left = Math.random() * window.innerWidth + 'px';
    particle.style.top = Math.random() * window.innerHeight + 'px';
    particle.style.animationDuration = (Math.random() * 2 + 2) + 's';
    document.body.appendChild(particle);
    particlePool.push(particle);

    particle.addEventListener('animationend', () => {
        particle.remove();
        const index = particlePool.indexOf(particle);
        if (index > -1) particlePool.splice(index, 1);
    });
}

function animateParticles(currentTime) {
    if (currentTime - lastTime > 100) { // ~10fps for particles
        createParticle();
        lastTime = currentTime;
    }
    requestAnimationFrame(animateParticles);
}

requestAnimationFrame(animateParticles);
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

// Smooth scroll restoration
history.scrollRestoration = 'manual';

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
