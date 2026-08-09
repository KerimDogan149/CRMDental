// Mobile navigation drawer.
// The header nav is hidden below 768px, so this drawer is the only way for
// mobile users to reach the section links, the phone number and the booking CTA.

(function () {
    'use strict';

    var toggle = document.getElementById('navToggle');
    var closeBtn = document.getElementById('navClose');
    var drawer = document.getElementById('mobileNav');

    if (!toggle || !drawer) {
        return;
    }

    function openNav() {
        drawer.hidden = false;
        // Let the browser register the un-hidden element before transitioning,
        // otherwise the slide-in is skipped.
        requestAnimationFrame(function () {
            drawer.dataset.open = 'true';
        });
        toggle.setAttribute('aria-expanded', 'true');
        document.body.classList.add('nav-open');

        var firstLink = drawer.querySelector('a, button');
        if (firstLink) {
            firstLink.focus();
        }
    }

    function closeNav(returnFocus) {
        delete drawer.dataset.open;
        toggle.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('nav-open');

        // Keep the drawer out of the tab order once it finishes sliding away.
        window.setTimeout(function () {
            if (drawer.dataset.open !== 'true') {
                drawer.hidden = true;
            }
        }, 250);

        if (returnFocus) {
            toggle.focus();
        }
    }

    function isOpen() {
        return toggle.getAttribute('aria-expanded') === 'true';
    }

    toggle.addEventListener('click', function () {
        if (isOpen()) {
            closeNav(false);
        } else {
            openNav();
        }
    });

    if (closeBtn) {
        closeBtn.addEventListener('click', function () {
            closeNav(true);
        });
    }

    // Tapping a link should navigate AND dismiss the drawer.
    drawer.addEventListener('click', function (event) {
        if (event.target.closest('a')) {
            closeNav(false);
        }
    });

    // Escape is the expected dismissal for any overlay.
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && isOpen()) {
            closeNav(true);
        }
    });

    // Keep focus inside the drawer while it is open.
    drawer.addEventListener('keydown', function (event) {
        if (event.key !== 'Tab' || !isOpen()) {
            return;
        }

        var focusable = drawer.querySelectorAll('a[href], button:not([disabled])');
        if (!focusable.length) {
            return;
        }

        var first = focusable[0];
        var last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });

    // Returning to desktop width while the drawer is open would otherwise leave
    // the body scroll-locked behind an invisible panel.
    window.addEventListener('resize', function () {
        if (window.innerWidth > 768 && isOpen()) {
            closeNav(false);
        }
    });
})();

// Smooth scrolling for anchor links to prevent URL hash updates
(function() {
    'use strict';
    
    document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
        anchor.addEventListener('click', function (e) {
            var targetId = this.getAttribute('href');
            
            // Allow default behavior for href="#"
            if (targetId === '#') return;
            
            var targetElement = document.querySelector(targetId);
            
            if (targetElement) {
                // Prevent the default browser jump and URL update
                e.preventDefault(); 
                
                // Smoothly scroll to the target section
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
})();
