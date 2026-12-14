import { sampleCatalog } from './sample-catalog.js';

export const categoryLabels = {
  "moc-khoa": "Móc khóa len",
  "thu-len": "Thú len",
  "hoa-len": "Hoa len",
  "phu-kien": "Phụ kiện móc len"
};

// Dữ liệu dự phòng cho giao diện cũ. Khi có API, giỏ dùng biến thể từ máy chủ.
export const products = sampleCatalog
  .filter(product => Object.hasOwn(categoryLabels, product.category))
  .map(product => {
    const variant = product.variants.find(item => item.id === product.id + '-DEFAULT')
      ?? product.variants[0];
    return {
      ...product, price: variant.price, stockDemo: variant.stockQuantity,
      color: variant.color, size: variant.size
    };
  });
