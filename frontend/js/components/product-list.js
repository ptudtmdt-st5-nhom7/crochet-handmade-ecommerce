import { formatPrice, getProductDetailUrl } from '../utils/product-utils.js';
import { getDefaultMaterials } from '../services/diy-purchase.js';
import { buyNowUrl } from '../services/buy-now.js';
import { groupRetailYarn, isYarn, yarnPackSizes, yarnRollGrams } from '../utils/yarn.js';
import { renderPrice, saleAmount } from '../services/promotion-price.js';
import { shopZaloUrl } from '../utils/shop-contact.js';
import { materialImagePath } from '../services/purchase-catalog.js';

function updateMaterialPhoto(image, product) {
  const path = product.image || 'images/logo.png';
  image.src = path === 'images/logo.png' ? materialImagePath(product.id) || path : path;
  image.alt = product.name;
}

function productMetadata(caption) {
  const meta = document.createElement('div');
  meta.className = 'product-card-meta';
  const code = document.createElement('p');
  code.className = 'product-code';
  code.textContent = caption;
  const stock = document.createElement('p');
  stock.className = 'product-card-stock';
  meta.append(code, stock);
  return { meta, stock };
}

function updateAvailability(stock, available, productName) {
  const badge = document.createElement(available ? 'span' : 'a');
  badge.className = 'product-availability';
  badge.dataset.availability = available ? 'available' : 'contact';
  badge.textContent = available ? 'Còn hàng' : 'Liên hệ';
  if (!available) {
    badge.href = shopZaloUrl;
    badge.target = '_blank';
    badge.rel = 'noopener noreferrer';
    badge.setAttribute('aria-label', 'Liên hệ qua Zalo về ' + productName);
  }
  stock.replaceChildren(badge);
}

function makeAddButton(product, cartReady) {
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'button button-primary';
  add.dataset.addProduct = product.id;
  if (product.stockDemo < 1) add.textContent = 'Hết hàng';
  else if (product.cartAvailable === false) add.textContent = 'Chưa thể thêm vào giỏ';
  else add.textContent = 'Thêm vào giỏ';
  add.disabled = !cartReady || product.stockDemo < 1 || product.cartAvailable === false;
  if (!add.disabled) add.setAttribute('aria-label', 'Thêm ' + product.name + ' vào giỏ');
  if (!cartReady) add.setAttribute('aria-describedby', 'products-integration-note');
  return add;
}

function purchaseOptions(product, cartReady, onAdd, sampleMode) {
  const finished = product.variants.find(variant => variant.id === product.variantId && variant.stockQuantity > 0)
    ?? product.variants.find(variant => variant.stockQuantity > 0);
  const materials = getDefaultMaterials(product.id);
  const choices = [{
    label: 'Thành phẩm', price: finished?.price ?? product.price, promotionPercent: product.promotionPercent,
    available: Boolean(finished),
    items: finished ? [{ productId: product.id, variantId: finished.id, quantity: 1 }] : [],
  }];
  if (materials) choices.push({ label: 'Nguyên liệu cho một mẫu', ...materials });
  let selected = choices.find(choice => choice.available);
  if (!selected) return null;

  const fieldset = document.createElement('fieldset');
  fieldset.className = 'product-card-purchase product-card-action';
  const legend = document.createElement('legend');
  legend.className = 'sr-only';
  legend.textContent = 'Cách mua ' + product.name;
  fieldset.append(legend);
  for (const choice of choices) {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'purchase-' + product.id;
    radio.disabled = !choice.available;
    radio.checked = choice === selected;
    radio.addEventListener('change', () => { if (radio.checked) selected = choice; });
    const caption = document.createElement('span');
    caption.textContent = choice.label;
    const price = document.createElement('span');
    price.className = 'product-option-price';
    if (choice.available) renderPrice(price, choice.price, choice.promotionPercent);
    else price.textContent = 'Tạm hết';
    label.append(radio, caption, price);
    fieldset.append(label);
  }
  const actions = document.createElement('div');
  actions.className = 'purchase-actions';
  const buy = document.createElement('button');
  buy.type = 'button';
  buy.className = 'button button-primary';
  buy.textContent = 'Mua ngay';
  buy.disabled = !cartReady;
  buy.addEventListener('click', () => location.assign(buyNowUrl(selected.items)));
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'button button-secondary';
  add.textContent = 'Thêm vào giỏ';
  add.disabled = !cartReady;
  add.addEventListener('click', () => onAdd(selected.items, product.name));
  if (!sampleMode) actions.append(buy);
  actions.append(add);
  fieldset.append(actions);
  return fieldset;
}

/**
 * Render vào [data-products-list] có sẵn, không gắn sự kiện hoặc tự chạy.
 * Chỉ bật nút thêm giỏ khi trang đã khởi tạo giỏ hàng.
 */
export function renderProducts(list, {
  cartReady = false,
  emptyMessage = 'Không có sản phẩm phù hợp.',
  onAdd,
  sampleMode = false,
} = {}) {
  if (!Array.isArray(list)) throw new TypeError('Danh sách sản phẩm phải là mảng.');
  const container = document.querySelector('[data-products-list]');
  if (!container) throw new Error('Không tìm thấy vùng data-products-list.');
  const explicitPreview = new URLSearchParams(location.search).get('catalog') === 'static';
  const fragment = document.createDocumentFragment();
  const categories = new Set();
  for (const [index, product] of list.entries()) {
    const card = document.createElement('article');
    card.className = 'product-card';
    card.dataset.productId = product.id;
    // Giữ điểm đến các liên kết danh mục từ trang chủ/giới thiệu.
    if (!categories.has(product.category)) {
      card.id = product.category;
      categories.add(product.category);
    }
    const image = document.createElement('img');
    image.className = 'product-card-image';
    image.loading = index < 4 ? 'eager' : 'lazy';
    image.src = product.image;
    image.alt = product.name;
    const content = document.createElement('div');
    content.className = 'product-card-content';
    const { meta, stock } = productMetadata(product.id);
    const available = product.stockDemo > 0 || product.hasAvailableVariant;
    updateAvailability(stock, available, product.name);
    const name = document.createElement('h2');
    name.className = 'product-name';
    const price = document.createElement('p');
    price.className = 'product-price';
    price.textContent = formatPrice(product.price);
    const detailUrl = product.detailAvailable === false ? null : product.detailFromApi
      ? './product-detail.html?id=' + encodeURIComponent(product.id)
      : getProductDetailUrl(product.id);
    if (detailUrl) {
      card.className += ' product-card--linked';
      const detail = document.createElement('a');
      detail.className = 'product-card-detail';
      detail.href = detailUrl;
      if (explicitPreview) {
        const target = new URL(detailUrl, location.href);
        target.searchParams.set('catalog', 'static');
        detail.href = target.href;
      }
      detail.textContent = product.name;
      name.append(detail);
    } else {
      name.textContent = product.name;
    }
    content.append(meta, name);
    if (!product.detailFromApi || !detailUrl) content.append(price);
    if (product.detailFromApi && detailUrl) {
      const options = purchaseOptions(product, cartReady, onAdd, sampleMode);
      if (options) content.append(options);
    } else if (product.stockDemo > 0) {
      const button = makeAddButton(product, cartReady);
      button.className += ' product-card-action';
      content.append(button);
    }
    card.append(image, content);
    fragment.append(card);
  }
  if (list.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'products-empty';
    empty.setAttribute('role', 'status');
    empty.textContent = emptyMessage;
    fragment.append(empty);
  }
  container.replaceChildren(fragment);
  const count = document.querySelector('[data-products-count]');
  if (count) count.textContent = 'Hiển thị ' + list.length + ' sản phẩm.';
  return list.length;
}

function materialCard(name, caption) {
  const card = document.createElement('article');
  card.className = 'product-card material-card';
  const image = document.createElement('img');
  image.className = 'product-card-image';
  image.loading = 'lazy';
  const content = document.createElement('div');
  content.className = 'product-card-content';
  const { meta, stock } = productMetadata(caption);
  const title = document.createElement('h2');
  title.className = 'product-name';
  const detail = document.createElement('a');
  detail.textContent = name;
  title.append(detail);
  const price = document.createElement('p');
  price.className = 'product-price';
  content.append(meta, title);
  const imageLink = document.createElement('a');
  imageLink.className = 'material-image-link';
  imageLink.setAttribute('aria-label', 'Xem chi tiết ' + name);
  imageLink.append(image);
  card.append(imageLink, content);
  return { card, image, imageLink, content, price, stock, detail };
}

function materialDetailLink(productId, variantId, sampleMode) {
  const params = new URLSearchParams({ id: productId });
  if (variantId) params.set('variant', variantId);
  if (sampleMode) params.set('catalog', 'static');
  return 'product-detail.html?' + params;
}

function materialChoice(labelText, options) {
  const label = document.createElement('label');
  label.className = 'product-filter-field';
  label.append(labelText);
  const select = document.createElement('select');
  for (const [value, caption] of options) select.add(new Option(caption, value));
  label.append(select);
  return { label, select };
}

function yarnCard(name, colors, cartReady, sampleMode) {
  const { card, image, imageLink, content, price, stock, detail } = materialCard(`Len ${name}`, 'Len sợi');
  card.className += ' material-card--yarn';
  const color = materialChoice('Màu len', colors.map(product => [product.id, product.color || product.name]));
  const size = materialChoice('Cỡ cuộn', []);
  const choices = document.createElement('div');
  choices.className = 'material-card-choices';
  choices.append(color.label, size.label);
  const button = makeAddButton(colors[0], cartReady);
  price.setAttribute('aria-live', 'polite');
  stock.setAttribute('aria-live', 'polite');
  content.append(choices, price, button);

  const selectedColor = () => colors.find(product => product.id === color.select.value);

  function updateRoll() {
    const product = selectedColor();
    const variant = product.variants.find(option => option.id === size.select.value);
    const available = variant.stockQuantity > 0;
    renderPrice(price, variant.price, product.promotionPercent);
    price.append(' / cuộn');
    updateAvailability(stock, available, product.name);
    button.dataset.addProduct = product.id;
    button.dataset.variantId = variant.id;
    imageLink.href = detail.href = materialDetailLink(product.id, variant.id, sampleMode);
    button.disabled = !cartReady || !available;
    button.hidden = !available;
    button.textContent = 'Thêm vào giỏ';
    button.setAttribute('aria-label', `Thêm cuộn ${yarnRollGrams(variant.id)} g ${product.name} vào giỏ`);
  }

  function updateSizes() {
    const priorSize = yarnRollGrams(size.select.value);
    const product = selectedColor();
    updateMaterialPhoto(image, product);
    const rolls = new Map(product.variants.map(variant => [yarnRollGrams(variant.id), variant]));
    size.select.replaceChildren();
    for (const grams of yarnPackSizes) {
      const roll = rolls.get(grams);
      if (roll) size.select.add(new Option(`${grams} g${roll.stockQuantity ? '' : ' · Hết'}`, roll.id));
    }
    if (rolls.has(priorSize) && priorSize) size.select.value = rolls.get(priorSize).id;
    updateRoll();
  }

  color.select.addEventListener('change', updateSizes);
  size.select.addEventListener('change', updateRoll);
  updateSizes();
  return card;
}

export function renderMaterials(list, { cartReady = false, sort = 'default', sampleMode = false } = {}) {
  const container = document.querySelector('[data-products-list]');
  const count = document.querySelector('[data-products-count]');
  const fragment = document.createDocumentFragment();
  const cards = [];
  for (const [name, colors] of groupRetailYarn(list)) {
    const price = Math.min(...colors.flatMap(product => product.variants
      .filter(variant => yarnRollGrams(variant.id)).map(variant => saleAmount(variant.price, product.promotionPercent))));
    cards.push({ element: yarnCard(name, colors, cartReady, sampleMode), price, name: `Len ${name}` });
  }

  for (const product of list.filter(product => !isYarn(product))) {
    const { card, image, imageLink, content, price, stock, detail } = materialCard(product.name, product.id);
    updateMaterialPhoto(image, product);
    imageLink.href = detail.href = materialDetailLink(product.id, product.variantId, sampleMode);
    const unit = document.createElement('p');
    unit.className = 'material-unit';
    unit.textContent = product.saleUnit;
    renderPrice(price, product.price, product.promotionPercent);
    const available = product.stockDemo > 0;
    updateAvailability(stock, available, product.name);
    content.append(unit, price);
    if (available) content.append(makeAddButton(product, cartReady));
    cards.push({ element: card, price: product.salePrice ?? product.price, name: product.name });
  }
  if (sort === 'price-asc') cards.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') cards.sort((a, b) => b.price - a.price);
  else if (sort === 'name-asc') cards.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  for (const { element } of cards) fragment.append(element);
  count.textContent = `Hiển thị ${cards.length} sản phẩm.`;
  if (!cards.length) {
    const empty = document.createElement('p');
    empty.className = 'products-empty';
    empty.textContent = 'Không có vật tư phù hợp.';
    fragment.append(empty);
  }
  container.replaceChildren(fragment);
}
