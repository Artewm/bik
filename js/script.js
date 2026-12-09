document.addEventListener('DOMContentLoaded', () => {
    const body = document.body;

    // Единое управление прокруткой: меню и модальное окно не разблокируют
    // страницу, пока хотя бы один из этих элементов открыт.
    const burger = document.querySelector('.burger');
    const nav = document.querySelector('.nav');
    const navLinks = document.querySelectorAll('.nav__link');
    const uziTrigger = document.getElementById('uzi-open');
    const uziOverlay = document.getElementById('uzi-modal-overlay');
    const uziClose = document.getElementById('uzi-modal-close');
    const header = document.querySelector('.header');

    const isMenuOpen = () => Boolean(nav && nav.classList.contains('active'));
    const isModalOpen = () => Boolean(uziOverlay && !uziOverlay.hidden);
    const updateScrollLock = () => {
        body.classList.toggle('is-scroll-locked', isMenuOpen() || isModalOpen());
    };

    // Мобильная навигация. Отсутствие бургера больше не останавливает
    // инициализацию остальных независимых компонентов страницы.
    if (burger && nav) {
        const closeMenu = () => {
            burger.classList.remove('active');
            nav.classList.remove('active');
            burger.setAttribute('aria-expanded', 'false');
            burger.setAttribute('aria-label', 'Открыть меню');
            updateScrollLock();
        };

        burger.setAttribute('aria-expanded', 'false');
        burger.addEventListener('click', () => {
            const open = !nav.classList.contains('active');
            burger.classList.toggle('active', open);
            nav.classList.toggle('active', open);
            burger.setAttribute('aria-expanded', String(open));
            burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
            updateScrollLock();
        });

        navLinks.forEach(link => link.addEventListener('click', closeMenu));
    }

    // Плавная прокрутка для внутренних якорей.
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', event => {
            const targetId = anchor.getAttribute('href');
            if (!targetId || targetId === '#') return;

            let target;
            try {
                target = document.querySelector(targetId);
            } catch {
                return; // некорректный CSS-селектор в href
            }
            if (!target) return;

            event.preventDefault();
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });

    // Модальное окно со списком УЗИ.
    if (uziTrigger && uziOverlay) {
        const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
        const modal = uziOverlay.querySelector('.uzi-modal');

        const closeModal = () => {
            uziOverlay.hidden = true;
            uziTrigger.setAttribute('aria-expanded', 'false');
            updateScrollLock();
            uziTrigger.focus({ preventScroll: true });
        };

        const openModal = () => {
            uziOverlay.hidden = false;
            uziTrigger.setAttribute('aria-expanded', 'true');
            updateScrollLock();
            if (uziClose) uziClose.focus({ preventScroll: true });
        };

        uziTrigger.setAttribute('aria-haspopup', 'dialog');
        uziTrigger.setAttribute('aria-expanded', 'false');
        uziTrigger.addEventListener('click', openModal);
        if (uziClose) uziClose.addEventListener('click', closeModal);

        uziOverlay.addEventListener('click', event => {
            if (event.target === uziOverlay) closeModal();
        });

        document.addEventListener('keydown', event => {
            if (!isModalOpen()) return;
            if (event.key === 'Escape') {
                closeModal();
                return;
            }
            if (event.key !== 'Tab' || !modal) return;

            const focusable = Array.from(modal.querySelectorAll(focusableSelector))
                .filter(element => element.getClientRects().length > 0);
            if (!focusable.length) {
                event.preventDefault();
                modal.focus();
                return;
            }

            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        });
    }

    // Состояние шапки меняется классом, а не перезаписью inline-стилей.
    if (header) {
        let ticking = false;
        const updateHeader = () => {
            header.classList.toggle('is-scrolled', window.scrollY > 50);
            ticking = false;
        };
        window.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(updateHeader);
        }, { passive: true });
        updateHeader();
    }

    

    // Фильтр симптомов: один обработчик на контейнер вместо обработчика
    // на каждой кнопке-фильтре.
    const symptomContainer = document.querySelector('.symptoms');
    const symptomItems = Array.from(document.querySelectorAll('.symptom-item'));
    if (symptomContainer && symptomItems.length) {
        symptomContainer.addEventListener('click', event => {
            const chip = event.target.closest('.symptoms__chip');
            if (!chip || !symptomContainer.contains(chip)) return;

            symptomContainer.querySelectorAll('.symptoms__chip').forEach(item => {
                item.classList.toggle('is-active', item === chip);
            });
            const filter = chip.dataset.filter;
            symptomItems.forEach(item => {
                item.hidden = filter !== 'all' && item.dataset.letter !== filter;
            });
        });
    }
});
