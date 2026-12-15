# Công cụ vận hành Lenly

Chạy các lệnh từ thư mục gốc của dự án.

| Lệnh | Khi nào dùng |
|---|---|
| `npm run check` | Kiểm tra cấu hình local, PostgreSQL và cổng web |
| `node scripts/setup/setup-gmail.js` | Thiết lập gửi OTP qua Gmail trong môi trường local |
| `npm run presentation` | Trình bày tại http://127.0.0.1:3010/ |
| `node scripts/maintenance/backfill-review-kits.cjs` | Bổ sung nhóm đánh giá cho đơn bộ nguyên liệu cũ |
| `node scripts/maintenance/seed-studio-materials.cjs` | Nạp định mức và giá vật tư giả lập để trình bày |

Bản trình bày cần PostgreSQL local và database mẫu riêng `lenly_preview_151226` bên cạnh database chính. Lệnh `npm run db:demo` nạp dữ liệu vào database đang cấu hình và không tạo database riêng này. Khi thiếu nguồn mẫu, dùng `npm start` để chạy ứng dụng thông thường.

Chế độ kết hợp áp dụng cho truy vấn đọc được chọn. Thao tác ghi từ trang quản trị vẫn có thể thay đổi dữ liệu thật. Các lệnh trong maintenance có ghi dữ liệu, cần kiểm tra đúng database local và sao lưu trước khi dùng.
