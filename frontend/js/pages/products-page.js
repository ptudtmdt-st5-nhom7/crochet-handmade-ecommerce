import { withCartLock } from '../utils/shopper.js';
import { fetchProductCards } from '../api/product-api.js';
import { usesSampleCatalog } from '../services/purchase-catalog.js';
import { renderMaterials, renderProducts } from '../components/product-list.js';
import { filterAndSortProducts, initProductFilters } from '../utils/product-filters.js';
import { addSingleItems, updateCartBadge } from '../services/cart.js';
import { groupRetailYarn, isYarn } from '../utils/yarn.js';
import { giftPackagingRetailCategory, isGiftPackaging } from '../services/gift-packaging.js';
import { renderRecentlyViewed } from '../components/product-shelf.js';

const materialCategories = new Map([
  ['len-soi', 'Len sợi'],
  ['phu-lieu', 'Phụ liệu'],
  ['dung-cu', 'Dụng cụ'],
  [giftPackagingRetailCategory, 'Gói quà'],
]);

export function initProductsPage() {
  const list = document.querySelector('[data-products-list]');
  if (!list || list.dataset.productsPageReady === 'true') return;

  // Chỉ khởi tạo một lần; render lại danh sách không gắn thêm sự kiện.
  list.dataset.productsPageReady = 'true';
  const parameters = new URLSearchParams(location.search);
  const sampleMode = usesSampleCatalog();
  updateCartBadge();

  const search = document.querySelector('[data-product-search]');
  const category = document.querySelector('[data-category-filter]');
  const sort = document.querySelector('[data-sort-select]');
  const siteSearch = document.getElementById('site-search');
  const searchButton = document.querySelector('[data-site-search-button]');
  const feedback = document.querySelector('[data-cart-feedback]');
  const status = document.querySelector('[data-products-status]');
  const retry = document.querySelector('[data-retry-products]');
  const views = document.querySelector('[data-catalog-views]');
  const groups = document.querySelector('[data-product-groups]');
  if (parameters.get('catalog') === 'static') {
    for (const link of views.querySelectorAll('a')) {
      const target = new URL(link.href);
      target.searchParams.set('catalog', 'static');
      link.href = target.href;
    }
  }
  const sourceProducts = [];
  let refreshFilters, snapshot, timer;
  let loading = false;
  let showMaterials = false;
  let otherProducts = [];
  function matches(items, query) {
    return filterAndSortProducts(items, { query }).length > 0;
  }
  const initialQuery = parameters.get('q');
  if (initialQuery !== null) search.value = initialQuery;
  if (siteSearch) siteSearch.value = search.value;

  const applySiteSearch = () => {
    const query = siteSearch.value.trim();
    if (query && !matches(sourceProducts, query) && matches(otherProducts, query)) {
      const target = new URL(location.href);
      target.hash = '';
      target.searchParams.delete('category');
      target.searchParams.set('q', query);
      if (showMaterials) target.searchParams.delete('view');
      else target.searchParams.set('view', 'materials');
      location.assign(target.href);
      return;
    }
    search.value = query;
    search.dispatchEvent(new Event('input', { bubbles: true }));
  };
  if (siteSearch && searchButton) {
    searchButton.addEventListener('click', applySiteSearch);
    siteSearch.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        applySiteSearch();
      }
    });
    search.addEventListener('input', () => { siteSearch.value = search.value; });
  }

  function addCategoryButtons(categories) {
    groups.replaceChildren();
    const total = Array.from(categories.values()).reduce((sum, group) => sum + group.count, 0);
    for (const [id, { label, count }] of [['', { label: 'Tất cả', count: total }], ...categories]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.productGroup = id;
      button.textContent = `${label} (${count})`;
      button.addEventListener('click', () => {
        category.value = category.value === id ? '' : id;
        category.dispatchEvent(new Event('change'));
        for (const result of list.children) result.dataset.categoryEnter = '';
      });
      groups.append(button);
    }
    groups.setAttribute('aria-label', showMaterials ? 'Nhóm vật tư và dụng cụ' : 'Nhóm thành phẩm');
    groups.hidden = false;
    document.querySelector('[data-product-category-field]').hidden = true;
  }

  async function addSelection(items, name) {
    const result = await withCartLock(() => addSingleItems(items));
    if (feedback) feedback.textContent = result.ok
      ? items.length > 1 ? `Đã thêm nguyên liệu của ${name} vào giỏ.` : `Đã thêm ${name} vào giỏ.`
      : result.message;
  }

  // Bắt sự kiện trên vùng danh sách để nút mới sau khi lọc vẫn hoạt động.
  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-add-product]');
    if (!button || !list.contains(button) || button.disabled) return;
    const product = sourceProducts.find((item) => item.id === button.dataset.addProduct);
    if (!product || product.cartAvailable === false) return;
    const variantId = button.dataset.variantId ?? product.variantId;
    addSelection([{ productId: product.id, variantId, quantity: 1 }], product.name);
  });

  function showProducts() {
    list.setAttribute('aria-busy', 'false');
    if (searchButton) searchButton.disabled = false;
    refreshFilters = initProductFilters({
      products: sourceProducts,
      renderProducts: (filtered, options) => {
        for (const button of groups?.querySelectorAll('button') ?? []) {
          button.setAttribute('aria-pressed', String(button.dataset.productGroup === category.value));
        }
        const render = showMaterials ? renderMaterials : renderProducts;
        render(filtered, {
          ...options,
          sort: sort.value,
          onAdd: addSelection,
          sampleMode,
          emptyMessage: sourceProducts.length === 0 ? 'Hiện chưa có sản phẩm.' : undefined,
        });
      },
      cartReady: true,
      showAttributes: !showMaterials,
    });
    const anchor = document.getElementById(location.hash.slice(1));
    if (anchor) anchor.scrollIntoView();
  }

  async function loadProducts(background = false) {
    if (loading) return;
    loading = true;
    try {
      await refreshCatalog(background);
    } finally {
      loading = false;
    }
  }

  async function refreshCatalog(background) {
    let catalog;
    if (!background) {
      status.textContent = 'Đang tải sản phẩm…';
      retry.hidden = true;
      list.setAttribute('aria-busy', 'true');
    }
    try {
      catalog = (await fetchProductCards()).map(product => isGiftPackaging(product)
        ? { ...product, category: giftPackagingRetailCategory }
        : product);
    } catch {
      if (background) { status.textContent = 'Chưa cập nhật được danh sách. Đang hiển thị dữ liệu cũ.'; retry.hidden = false; return; }
      status.textContent = 'Không tải được danh sách sản phẩm. Vui lòng thử lại.';
      retry.hidden = false;
      list.setAttribute('aria-busy', 'false');
      return;
    }

    const signature = JSON.stringify(catalog);
    if (signature === snapshot) {
      if (!retry.hidden || !background) status.textContent = '';
      retry.hidden = true;
      list.setAttribute('aria-busy', 'false');
      return;
    }
    const selectedCategory = refreshFilters ? category.value : parameters.get('category') ?? location.hash.slice(1);
    const materials = catalog.filter(product => materialCategories.has(product.category));
    if (!refreshFilters) showMaterials = parameters.get('view') === 'materials' ||
      materialCategories.has(parameters.get('category') ?? location.hash.slice(1));
    {
      const finished = catalog.filter(product => !materialCategories.has(product.category));
      if (!refreshFilters && initialQuery?.trim() && !parameters.has('category') && !location.hash &&
          !matches(showMaterials ? materials : finished, initialQuery) &&
          matches(showMaterials ? finished : materials, initialQuery)) {
        showMaterials = !showMaterials;
      }
      otherProducts = showMaterials ? finished : materials;
      sourceProducts.splice(0, sourceProducts.length, ...(showMaterials ? materials : finished));
      const finishedLink = views.querySelector('[data-catalog-finished]');
      const materialsLink = views.querySelector('[data-catalog-materials]');
      finishedLink.textContent = `Thành phẩm (${finished.length})`;
      const materialCount = materials.filter(product => !isYarn(product)).length + groupRetailYarn(materials).size;
      materialsLink.textContent = `Vật tư và dụng cụ (${materialCount})`;
      (showMaterials ? materialsLink : finishedLink).setAttribute('aria-current', 'page');
      views.hidden = false;
      if (showMaterials) {
        document.getElementById('products-title').textContent = 'Vật tư và dụng cụ đan móc';
        document.querySelector('[data-catalog-description]').textContent =
          'Mua lẻ len sợi, phụ liệu, dụng cụ và đồ gói quà của Lenly.';
        list.setAttribute('role', 'region');
        list.setAttribute('aria-label', 'Danh sách vật tư và dụng cụ');
      }
    }

    const categories = new Map();
    for (const product of sourceProducts) {
      const label = materialCategories.get(product.category) ?? product.categoryLabel;
      const group = categories.get(product.category) ?? { label, count: 0 };
      group.count += 1;
      categories.set(product.category, group);
    }
    if (showMaterials && categories.has('len-soi')) categories.get('len-soi').count = groupRetailYarn(materials).size;
    category.length = 1; // Giữ lựa chọn “Tất cả danh mục”.
    for (const [id, { label }] of categories) {
      const option = document.createElement('option');
      option.value = id;
      option.textContent = label;
      category.append(option);
    }
    if (categories.has(selectedCategory)) category.value = selectedCategory;
    addCategoryButtons(categories);
    list.setAttribute('aria-busy','false');
    retry.hidden = true;
    status.textContent = sampleMode ? 'Bạn đang xem dữ liệu sản phẩm mẫu.' : '';
    if (refreshFilters) refreshFilters();
    else showProducts();
    snapshot = signature;
    renderRecentlyViewed(sourceProducts);
  }

  retry.addEventListener('click', () => loadProducts(Boolean(refreshFilters)));
  function scheduleRefresh() {
    clearTimeout(timer);
    if (document.hidden || sampleMode || !refreshFilters) return;
    timer = setTimeout(() => loadProducts(true), 150);
  }
  window.addEventListener('focus', scheduleRefresh);
  document.addEventListener('visibilitychange', scheduleRefresh);
  window.addEventListener('pageshow', event => { if (event.persisted) scheduleRefresh(); });
  return loadProducts();
}

await initProductsPage();
