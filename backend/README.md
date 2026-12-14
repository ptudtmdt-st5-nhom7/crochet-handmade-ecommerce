# Backend Lenly

Chạy từ [thư mục gốc](../README.md). File package.json gốc điều phối các lệnh npm. Workspace backend khai báo Express, pg, dotenv và nodemailer. Không cần cài riêng trong backend.

`server.js` mở cổng và khởi động xử lý thư sau khi lắng nghe thành công. `src/app.js` tạo ứng dụng Express để kiểm thử có thể truyền pool riêng. `src/config/db.js` nạp backend/.env. `src/config/local.js` kiểm tra đích local của lệnh dữ liệu và kiểm thử.

Xem [kiến trúc](../docs/architecture/system-architecture.md) và [API](../docs/api/API.md). Các file SQL cũ chuyển sang [tests/fixtures/legacy](tests/fixtures/legacy/). Mọi thay đổi bảng mới đi qua database/migrations.
