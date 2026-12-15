import { purchaseProductImage } from './purchase-catalog.js';
import { giftPackagingGroups } from './gift-packaging.js';
import { node } from '../api/order-api.js';
import { formatPrice } from '../utils/product-utils.js';

export function renderGiftAddOns(section, lines, catalog, addToCart) {
    const products = new Map(catalog.map(product => [product.id, product]));
    const selectedItems = lines.flatMap(line => line.type === 'gift' ? line.items : [line]);
    const selectedCategories = new Set(selectedItems.map(item => products.get(item.productId)?.category));
    const list = section.querySelector('.gift-add-on-list');
    list.replaceChildren();
    if (lines.length) {
        for (const [category] of giftPackagingGroups) {
            if (selectedCategories.has(category)) continue;
            const product = catalog.find(item => item.category === category
                && item.variants.some(variant => variant.stockQuantity > 0));
            if (!product) continue;
            const variant = product.variants.find(item => item.stockQuantity > 0);
            const label = `${product.name} · ${formatPrice(variant.price)}`;
            const item = node('li');
            const button = node('button', 'Thêm vào giỏ', {
                type: 'button', class: 'button button-secondary', 'aria-label': 'Thêm ' + product.name + ' vào giỏ',
            });
            button.addEventListener('click', () => addToCart(product.id, variant.id));
            const src = purchaseProductImage(product);
            if (src) item.append(node('img', null, { src, alt: '', loading: 'lazy', width: 96, height: 96 }));
            item.append(node('span', label), button);
            list.append(item);
        }
    }
    section.hidden = list.childElementCount === 0;
}
