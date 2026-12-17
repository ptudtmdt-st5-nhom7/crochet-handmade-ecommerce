import { updateCartBadge } from '../services/cart.js';
import { updateAccountShortcut } from './account-shortcut.js';
import { api } from '../api/order-api.js';
import { usesSampleCatalog } from '../services/purchase-catalog.js';
import { installSupportChat } from './support-chat.js';

// Mỗi trang dùng cùng giỏ và cùng số món, không tạo thêm trạng thái riêng.
updateCartBadge();
const sampleMode = usesSampleCatalog();
if (sampleMode) {
  for (const page of ['account', 'custom']) {
    const target = new URL('../../pages/' + page + '.html', import.meta.url);
    for (const link of document.querySelectorAll(`:is(.site-nav, .order-links) a[href$="${page}.html"]`)) {
      link.href = target.href;
    }
  }
}
if (!sampleMode && updateAccountShortcut() && !document.querySelector('[data-account]')) {
  api('/account').then(updateAccountShortcut).catch(() => {});
}

if (!sampleMode && document.querySelector('.site-header')) installSupportChat();

// products-page.js xử lý tìm trực tiếp tại danh sách. Các trang khác chuyển
// từ khóa sang danh sách bằng tham số q, không giữ nút tìm minh họa bị khóa.
if (!document.querySelector('[data-products-list]')) {
  const input = document.getElementById('site-search');
  const button = document.querySelector('.search-control button');
  if (input && button) {
    button.disabled = false;
    const note = document.getElementById('search-note');
    if (note) note.textContent = 'Tìm theo tên hoặc mã sản phẩm.';
    const search = () => {
      const target = new URL('../../products.html', import.meta.url);
      const query = input.value.trim();
      if (query) target.searchParams.set('q', query);
      window.location.assign(target.href);
    };
    button.addEventListener('click', search);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        search();
      }
    });
  }
}
