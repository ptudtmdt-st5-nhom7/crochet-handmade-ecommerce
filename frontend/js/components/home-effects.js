const content = document.querySelector('.lenly-storefront, .products-page, [data-page-motion]');
const allowsMotion = window.matchMedia('(prefers-reduced-motion: no-preference)');

if (content && allowsMotion.matches) {
    // Tránh chạy lại hiệu ứng banner khi trình duyệt khôi phục vị trí cuộn sâu.
    if (window.scrollY < 80) {
        content.querySelector('.lenly-hero, .catalog-hero, [data-motion-hero]')?.classList.add('is-entering');
    }

    if ('IntersectionObserver' in window) {
        // Khi thẻ lọt vào vùng nhìn, CSS chạy hiệu ứng một lần rồi ngừng theo dõi.
        const observer = new IntersectionObserver((entries) => {
            for (const { isIntersecting, target } of entries) {
                if (!isIntersecting) continue;
                target.classList.add('is-revealed');
                observer.unobserve(target);
            }
        }, { threshold: 0.15 });

        function observeNewGroups(container) {
            const targets = container.querySelectorAll([
                '.lenly-section-heading',
                '.home-category-grid .home-category',
                '.home-product-grid .product-card',
                '[data-products-list] .product-card',
                '.home-gift-panel',
                '.lenly-gift-details',
                '.lenly-story-panel',
                '[data-reveal]',
            ].join(','));
            for (const target of targets) {
                if (!target.classList.contains('is-revealed') &&
                    target.getBoundingClientRect().bottom > 0) {
                    observer.observe(target);
                }
            }
        }

        observeNewGroups(content);

        const catalog = content.querySelector('[data-products-list]');
        const products = catalog ?? content.querySelector('.home-product-grid');
        // Danh mục chỉ chạy hiệu ứng cho lượt tải đầu. Kết quả lọc hiện ngay.
        if (products && !catalog?.querySelector('.product-card') && 'MutationObserver' in window) {
            const updates = new MutationObserver(() => {
                observeNewGroups(products);
                if (catalog?.querySelector('.product-card')) updates.disconnect();
            });
            updates.observe(products, { childList: true });
        }
    }
}
