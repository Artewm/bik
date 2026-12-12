document.addEventListener('DOMContentLoaded', () => {
    // SIV+ Исправлены якоря между страницами, мобильное меню, модальное окно,
    // поиск по лабораторным и УЗИ-ценам, а также фильтр симптомов.
    const body = document.body;
    const burger = document.querySelector('.burger');
    const nav = document.querySelector('.nav');
    const navBackdrop = document.querySelector('.nav-backdrop');
    const navLinks = document.querySelectorAll('.nav__link');
    const header = document.querySelector('.header');
    const uziTrigger = document.getElementById('uzi-open');
    const uziOverlay = document.getElementById('uzi-modal-overlay');
    const uziClose = document.getElementById('uzi-modal-close');
    const uziModal = uziOverlay ? uziOverlay.querySelector('.uzi-modal') : null;

    // Если ссылка-якорь ведёт в отсутствующий на текущей странице раздел,
    // переводим её на такой же раздел главной страницы. Это чинит меню и футер
    // на /pages/price.html и /pages/symptoms.html.
    const isNestedPage = /\/pages\/[^/]+\.html$/i.test(window.location.pathname);
    const homeDocument = isNestedPage ? '../index.html' : './index.html';
    const cleanLabel = element => (element.textContent || '')
        .toLocaleLowerCase('ru-RU')
        .replace(/ё/g, 'е')
        .replace(/\s+/g, ' ')
        .trim();

    if (isNestedPage) {
        // Маршруты задаются по подписи: страницы price/symptoms содержат
        // один и тот же header/footer, но разделы главной на них отсутствуют.
        document.querySelectorAll('.nav__link').forEach(link => {
            const label = cleanLabel(link);
            if (label.startsWith('услуг')) link.setAttribute('href', '../index.html#procedures');
            else if (label === 'цены') link.setAttribute('href', './price.html#price-list');
            else if (label.startsWith('врач')) link.setAttribute('href', '../index.html#specialists');
            else if (label.startsWith('симптом')) link.setAttribute('href', './symptoms.html#symptoms');
            else if (label.startsWith('контакт')) link.setAttribute('href', '../index.html#contacts');
        });

        document.querySelectorAll('.footer a').forEach(link => {
            const label = cleanLabel(link);
            if (link.classList.contains('logo')) {
                link.setAttribute('href', '../index.html');
            } else if (label === 'цены') {
                link.setAttribute('href', './price.html#price-list');
            } else if (label.includes('симптом')) {
                link.setAttribute('href', './symptoms.html#symptoms');
            } else if (label.includes('лиценз')) {
                link.setAttribute('href', '../index.html#license');
            } else if (label.includes('акци')) {
                link.setAttribute('href', '../index.html#sale');
            } else if (label.includes('контакт')) {
                link.setAttribute('href', '../index.html#contacts');
            } else if (label.includes('узи') || label.includes('процедур')) {
                link.setAttribute('href', '../index.html#procedures');
            } else if (label.includes('терапевт') || label.includes('невролог') || label.includes('эндокринолог') || label.includes('ортопед')) {
                link.setAttribute('href', '../index.html#specialists');
            }
        });
    }

    // На случай, если в общей шапке вложенной страницы остался путь ./pages/...
    document.querySelectorAll('.nav__link[href^="./pages/"]').forEach(link => {
        if (isNestedPage) {
            link.setAttribute('href', link.getAttribute('href').replace(/^\.\/pages\//, './'));
        }
    });

    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;

        let targetId;
        try {
            targetId = decodeURIComponent(href.slice(1));
        } catch {
            targetId = href.slice(1);
        }

        if (!document.getElementById(targetId)) {
            anchor.setAttribute('href', `${homeDocument}${href}`);
        }
    });

    const isMenuOpen = () => Boolean(nav && nav.classList.contains('active'));
    const isModalOpen = () => Boolean(uziOverlay && !uziOverlay.hidden);
    const updateScrollLock = () => {
        body.classList.toggle('is-scroll-locked', isMenuOpen() || isModalOpen());
    };

    const closeMenu = (restoreFocus = false) => {
        if (!burger || !nav) return;
        burger.classList.remove('active');
        nav.classList.remove('active');
        burger.setAttribute('aria-expanded', 'false');
        burger.setAttribute('aria-label', 'Открыть меню');
        if (navBackdrop) navBackdrop.hidden = true;
        updateScrollLock();
        if (restoreFocus) burger.focus({ preventScroll: true });
    };

    // SIV+ Удобное мобильное меню: закрывается по ссылке, клику вне панели и Esc.
    if (burger && nav) {
        burger.setAttribute('aria-expanded', 'false');
        burger.addEventListener('click', () => {
            const shouldOpen = !isMenuOpen();
            burger.classList.toggle('active', shouldOpen);
            nav.classList.toggle('active', shouldOpen);
            burger.setAttribute('aria-expanded', String(shouldOpen));
            burger.setAttribute('aria-label', shouldOpen ? 'Закрыть меню' : 'Открыть меню');
            if (navBackdrop) navBackdrop.hidden = !shouldOpen;
            updateScrollLock();
        });

        navLinks.forEach(link => link.addEventListener('click', () => closeMenu()));
    }

    if (navBackdrop) {
        navBackdrop.addEventListener('click', () => closeMenu(true));
    }
    // SIV~

    // SIV+ Плавная прокрутка только для реально существующих якорей.
    // Если якоря нет, ссылка остаётся обычным переходом на главную страницу.
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', event => {
            const href = anchor.getAttribute('href');
            if (!href || href === '#') return;
            const target = document.getElementById(href.slice(1));
            if (!target) return;

            event.preventDefault();
            if (window.location.hash !== href) {
                window.history.pushState(null, '', href);
            }
            target.scrollIntoView({
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                block: 'start'
            });
        });
    });
    // SIV~

    // SIV+ Модальное окно УЗИ: корректная блокировка прокрутки и доступное управление.
    const closeModal = (restoreFocus = true) => {
        if (!uziOverlay || !uziTrigger) return;
        uziOverlay.hidden = true;
        uziTrigger.setAttribute('aria-expanded', 'false');
        updateScrollLock();
        if (restoreFocus) uziTrigger.focus({ preventScroll: true });
    };

    if (uziTrigger && uziOverlay) {
        const openModal = () => {
            closeMenu();
            uziOverlay.hidden = false;
            uziTrigger.setAttribute('aria-haspopup', 'dialog');
            uziTrigger.setAttribute('aria-expanded', 'true');
            updateScrollLock();
            if (uziClose) uziClose.focus({ preventScroll: true });
        };

        uziTrigger.setAttribute('aria-haspopup', 'dialog');
        uziTrigger.setAttribute('aria-expanded', 'false');
        uziTrigger.addEventListener('click', openModal);

        if (uziClose) {
            uziClose.addEventListener('click', () => closeModal());
        }

        uziOverlay.addEventListener('click', event => {
            if (event.target === uziOverlay) closeModal();
        });

        const modalPriceLink = uziOverlay.querySelector('a[href="#price-list"]');
        if (modalPriceLink) {
            modalPriceLink.addEventListener('click', () => {
                closeModal(false);
                const priceSearchField = document.getElementById('price-search');
                if (priceSearchField) priceSearchField.focus({ preventScroll: true });
            });
        }
    }

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            if (isModalOpen()) {
                closeModal();
                return;
            }
            if (isMenuOpen()) closeMenu(true);
        }

        if (!isModalOpen() || event.key !== 'Tab' || !uziModal) return;
        const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
        const focusable = Array.from(uziModal.querySelectorAll(focusableSelector))
            .filter(element => element.getClientRects().length > 0);

        if (!focusable.length) {
            event.preventDefault();
            uziModal.focus();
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
    // SIV~

    // SIV+ Обновление тени шапки без перезаписи inline-стилей.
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
    // SIV~

    // SIV+ Поиск по статическим строкам; динамические прайсы обслуживает js/priceList.js.
    const priceSearch = document.getElementById('price-search');
    const priceStatus = document.getElementById('price-search-status');
    const priceEmpty = document.getElementById('price-search-empty');
    const priceContainer = document.getElementById('price-categories');
    const isPriceListManagedExternally = Boolean(priceContainer && priceContainer.dataset.source);
    const priceCategories = isPriceListManagedExternally
        ? []
        : Array.from(document.querySelectorAll('#price-categories .price-category'));

    if (priceSearch && priceStatus && priceCategories.length) {
        const numberFormat = new Intl.NumberFormat('ru-RU');
        const allPriceRows = priceCategories.reduce(
            (count, category) => count + category.querySelectorAll('.price-row').length,
            0
        );
        let savedOpenState = null;
        const normalizePriceText = value => value
            .toLocaleLowerCase('ru-RU')
            .replace(/ё/g, 'е')
            .replace(/\u00a0/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        priceStatus.textContent = `Всего ${numberFormat.format(allPriceRows)} позиций.`;

        priceSearch.addEventListener('input', () => {
            const query = normalizePriceText(priceSearch.value);
            if (query && savedOpenState === null) {
                savedOpenState = priceCategories.map(category => category.open);
            }

            let found = 0;
            priceCategories.forEach((category, index) => {
                let categoryFound = 0;
                category.querySelectorAll('.price-row').forEach(row => {
                    const matches = !query || normalizePriceText(row.textContent).includes(query);
                    row.hidden = !matches;
                    if (matches) {
                        found += 1;
                        categoryFound += 1;
                    }
                });

                category.hidden = Boolean(query) && categoryFound === 0;
                if (query && categoryFound) {
                    category.open = true;
                } else if (!query && savedOpenState !== null) {
                    category.open = savedOpenState[index];
                }
            });

            priceStatus.textContent = query
                ? `Найдено ${numberFormat.format(found)} из ${numberFormat.format(allPriceRows)} позиций.`
                : `Всего ${numberFormat.format(allPriceRows)} позиций.`;
            if (priceEmpty) priceEmpty.hidden = found !== 0;
            if (!query) savedOpenState = null;
        });
    }
    // SIV~

    // SIV+ Фильтр симптомов с обработчиком на контейнере.
    const symptomContainer = document.querySelector('.symptoms');
    const symptomItems = Array.from(document.querySelectorAll('.symptom-item'));
    if (symptomContainer && symptomItems.length) {
        symptomContainer.addEventListener('click', event => {
            const clickedElement = event.target instanceof Element ? event.target : event.target.parentElement;
            const chip = clickedElement ? clickedElement.closest('.symptoms__chip') : null;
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
    // SIV~
    // SIV~ Закрытие общего блока исправлений этого скрипта.
});
