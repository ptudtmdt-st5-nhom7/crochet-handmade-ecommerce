(() => {
  const entry = document.currentScript;
  const root = new URL('../../', entry.src);
  const template = document.createElement('template');
  template.innerHTML = `
<header class="site-header home-header">
  <div class="container header-top">
    <a class="site-brand" href="index.html" aria-label="Lenly Crochet — Trang chủ">
      <img src="assets/images/brand/logo.png" alt="Lenly Crochet — Trang chủ" width="402" height="430">
    </a>
    <nav class="site-nav" aria-label="Điều hướng chính">
      <a href="index.html">Trang chủ</a>
      <a href="products.html">Sản phẩm</a>
      <a href="about.html">Giới thiệu</a>
      <a href="gift-builder.html">Chọn quà</a>
      <a href="custom.html">Đặt làm</a>
    </nav>
    <!-- site.js đọc site-search rồi chuyển sang danh sách sản phẩm theo từ khóa. sr-only giữ nhãn cho trình đọc màn hình. -->
    <div class="home-header-search" role="search">
      <label class="sr-only" for="site-search">Tìm sản phẩm</label>
      <div class="search-control">
        <button type="button" aria-label="Tìm kiếm" disabled><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.75"/><path d="m15 15 4 4"/></svg></button>
        <input id="site-search" type="search" placeholder="Tìm sản phẩm..." aria-describedby="search-note">
      </div>
      <p class="sr-only" id="search-note">Tìm theo tên hoặc mã sản phẩm.</p>
    </div>
    <div class="header-actions">
      <a class="account-shortcut" data-account-shortcut href="account.html"><span class="account-shortcut-icon" aria-hidden="true"></span><span class="sr-only">Tài khoản</span></a>
      <a class="header-cart" href="cart.html" aria-label="Giỏ hàng"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3h2l2.4 11.3a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 2-1.6L22 7H6"/><circle cx="10" cy="20" r="1"/><circle cx="19" cy="20" r="1"/></svg><span class="home-header-cart-label">Giỏ hàng</span><span class="cart-badge" data-cart-count></span></a>
    </div>
  </div>
</header>
  `;

  const header = template.content.firstElementChild;
  const currentPath = location.pathname.endsWith('/') ? location.pathname + 'index.html' : location.pathname;
  for (const link of header.querySelectorAll('a[href]')) {
    link.href = new URL(link.getAttribute('href'), root).href;
    if (link.pathname === currentPath && !link.classList.contains('site-brand')) {
      link.setAttribute('aria-current', 'page');
    }
  }
  const logo = header.querySelector('img');
  logo.src = new URL(logo.getAttribute('src'), root).href;
  entry.replaceWith(header);

  // Điều hướng khởi tạo độc lập với phiên đăng nhập, giỏ hàng và API.
  import(new URL('js/components/product-menu.js?v=shared-header-1', root))
    .then(({ initProductMenu }) => initProductMenu())
    .catch(error => console.warn('Không mở được danh mục sản phẩm.', error));
})();
