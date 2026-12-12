console.log('priceList.js loaded');

// Прайс. Данные лежат в data/prices.json: категории создаются из них при
    // загрузке, а строки категории — только когда её раскрывают (или когда поиск
    // нашёл в ней совпадения). Поиск идёт по данным, а не по DOM.
    const priceSearch = document.getElementById('price-search');
    const priceStatus = document.getElementById('price-search-status');
    const priceEmpty = document.getElementById('price-search-empty');
    const priceContainer = document.getElementById('price-categories');

    if (priceSearch && priceStatus && priceContainer) {
        // SIV+ Один скрипт обслуживает лабораторный прайс и отдельный список цен УЗИ.
        // data-source задаётся на контейнере; если его нет, используется прайс анализов.
        const dataSource = priceContainer.dataset.source || '../data/prices.json?v=1';
        const PRICE_DATA_URL = new URL(dataSource, document.baseURI).href;
        const SEARCH_DELAY_MS = 150;
        const REVIEW_NOTE = 'В исходном файле цена указана как 0,00 руб.; проверьте значение.';
        const PHONE_LINK = '<a href="tel:+73537350003">+7 (3537) 35-00-03</a>';
        // SIV~

        const numberFormat = new Intl.NumberFormat('ru-RU');
        const normalize = value => value
            .toLocaleLowerCase('ru-RU')
            .replace(/ё/g, 'е')
            .replace(/\s+/g, ' ')
            .trim();
        const escapeHtml = value => value.replace(/[&<>"']/g, char => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[char]));
        // Тысячи разделяются обычным пробелом, перед «₽» — неразрывный (как в исходной вёрстке).
        const priceLabel = item => `${String(item.price).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}\u00a0₽${item.review ? '*' : ''}`;
        const positionsLabel = count => {
            const lastTwo = count % 100;
            const last = count % 10;
            let word = 'позиций';
            if (lastTwo < 11 || lastTwo > 14) {
                if (last === 1) word = 'позиция';
                else if (last >= 2 && last <= 4) word = 'позиции';
            }
            return `${count} ${word}`;
        };

        // SIV+ Срок не обязателен для УЗИ; примечание к цене может задаваться отдельно в JSON.
        const rowHtml = item => {
            const priceAttrs = item.review
                ? ` class="price-row__price price-row__price--review" title="${escapeHtml(item.reviewNote || REVIEW_NOTE)}"`
                : ' class="price-row__price"';
            return '<div class="price-row">'
                + `<div class="price-row__name">${escapeHtml(item.name)}</div>`
                + '<div class="price-row__meta">'
                + `<span class="price-row__code">Код ${escapeHtml(item.code)}</span>`
                + (item.term ? `<span class="price-row__term">Срок: ${escapeHtml(item.term)}</span>` : '')
                + '</div>'
                + `<div${priceAttrs}>${priceLabel(item)}</div>`
                + '</div>';
        };
        // SIV~

        const categoryHtml = (category, index) => `<details class="price-category" id="${escapeHtml(category.id)}"${index === 0 ? ' open' : ''}>`
            + `<summary class="price-category__summary"><span>${escapeHtml(category.title)}</span>`
            + `<span class="price-category__count">${positionsLabel(category.items.length)}</span>`
            + '<i class="fa-solid fa-chevron-down price-category__chevron" aria-hidden="true"></i></summary>'
            + '<div class="price-rows"></div></details>';

        const initPriceList = data => {
            priceContainer.innerHTML = data.categories.map(categoryHtml).join('');
            priceContainer.removeAttribute('aria-busy');

            const elements = priceContainer.querySelectorAll(':scope > .price-category');
            const categories = data.categories.map((category, index) => ({
                element: elements[index],
                rowsElement: elements[index].querySelector('.price-rows'),
                items: category.items,
                matches: category.items,   // что показывать при текущем запросе
                renderedQuery: null        // для какого запроса строки уже отрисованы
            }));
            const totalItems = categories.reduce((total, category) => total + category.items.length, 0);

            let query = '';
            let indexed = false;
            let savedOpenState = null;
            let searchTimer = null;

            // Строки создаются только у раскрытой категории и только если их
            // содержимое устарело (первое раскрытие или изменился запрос).
            const renderCategory = category => {
                if (!category.element.open || category.renderedQuery === query) return;
                category.rowsElement.innerHTML = category.matches.map(rowHtml).join('');
                category.renderedQuery = query;
            };

            // Индекс для поиска строится при первом запросе, а не при загрузке страницы.
            // Текст повторяет то, что видно в строке: название, код, срок и цена
            // (плюс цена цифрами без пробелов, чтобы находилось «1440»).
            const buildIndex = () => {
                if (indexed) return;
                categories.forEach(category => category.items.forEach(item => {
                    item.searchText = normalize(
                        `${item.name} Код ${item.code} Срок: ${item.term || ''} ${priceLabel(item)} ${item.price}`
                    );
                }));
                indexed = true;
            };

            const applySearch = nextQuery => {
                query = nextQuery;
                if (query) buildIndex();
                if (query && savedOpenState === null) {
                    savedOpenState = categories.map(category => category.element.open);
                }

                let found = 0;
                categories.forEach((category, index) => {
                    category.matches = query
                        ? category.items.filter(item => item.searchText.includes(query))
                        : category.items;
                    found += category.matches.length;

                    category.element.hidden = Boolean(query) && category.matches.length === 0;
                    if (query && category.matches.length) category.element.open = true;
                    else if (!query && savedOpenState !== null) category.element.open = savedOpenState[index];
                    renderCategory(category);
                });

                priceStatus.textContent = query
                    ? `Найдено ${numberFormat.format(found)} из ${numberFormat.format(totalItems)} позиций.`
                    : `Всего ${numberFormat.format(totalItems)} позиций.`;
                if (priceEmpty) priceEmpty.hidden = found !== 0;
                if (!query) savedOpenState = null;
            };

            categories.forEach(category => {
                category.element.addEventListener('toggle', () => renderCategory(category));
                renderCategory(category);
            });

            // Небольшая задержка: пока человек печатает, лишние пересчёты не выполняются.
            priceSearch.addEventListener('input', () => {
                clearTimeout(searchTimer);
                searchTimer = setTimeout(() => applySearch(normalize(priceSearch.value)), SEARCH_DELAY_MS);
            });

            priceStatus.textContent = `Всего ${numberFormat.format(totalItems)} позиций.`;
            // Если запрос успели ввести (или браузер восстановил поле) до загрузки данных.
            if (priceSearch.value.trim()) applySearch(normalize(priceSearch.value));
        };

        const showPriceError = () => {
            priceContainer.removeAttribute('aria-busy');
            priceContainer.innerHTML = `<p class="price-list__empty">Не удалось загрузить прайс. Обновите страницу или позвоните по телефону ${PHONE_LINK}.</p>`;
            priceStatus.textContent = 'Прайс недоступен.';
        };

        priceContainer.innerHTML = '<p class="price-list__status">Загрузка прайса…</p>';
        fetch(PRICE_DATA_URL)
            .then(response => {
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                return response.json();
            })
            .then(initPriceList, showPriceError);
    }

    