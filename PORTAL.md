# Kết nối Sắc Đèn với portal

Portal xử lý đăng nhập. Game xác minh chữ ký của token khởi chạy ở máy chủ rồi cấp phiên chơi riêng trong 4 giờ. Game không cần đăng ký OAuth client hay yêu cầu người chơi tạo tài khoản mới.

## Thiết lập trên môi trường thử nghiệm

1. Trong Developer Studio, chọn game dạng `external_iframe`. Đặt URL mở game là `https://uno.example.com/play`, thay tên miền bằng địa chỉ HTTPS của game. Portal tự thêm token cho người đã đăng nhập.
2. Đặt ba giá trị dưới đây ở máy chủ game. Không đưa khóa thật vào Git, mã giao diện hoặc URL. Nếu có proxy/CDN, bỏ tham số truy vấn khỏi nhật ký, tắt cache cho `/play` và bảo đảm proxy cho phép nhúng đường dẫn này từ portal.
3. Dùng một trong hai cách chạy bên dưới. Kiểm tra bằng tài khoản thử trước khi bật cho người chơi.

| Biến môi trường | Giá trị |
| --- | --- |
| `ZINGME_ORIGIN` | Origin HTTPS của portal, ví dụ `https://portal.example.com`, không thêm đường dẫn hay dấu / cuối |
| `ZINGME_GAME_ID` | ID chính xác của game trong Studio, khác slug |
| `ZINGME_SSO_SECRET` | Khóa SSO riêng của game do Studio cấp, tối thiểu 16 ký tự. Giữ nguyên giá trị |

### Node.js 24 hoặc Docker

Sao chép `.env.example` thành `.env` và điền giá trị. Với Docker Compose, đặt thêm `DOMAIN` cho Caddy rồi chạy `docker compose up --build -d`. Nếu chạy Node trực tiếp, dùng các lệnh sau.

```sh
npm ci
npm run build
node --env-file=.env server.js
```

Node giữ danh sách token đã dùng trong bộ nhớ đến khi token hết hạn. Chỉ chạy một tiến trình. Khởi động lại sẽ xóa danh sách này.

### Cloudflare Worker

Đặt origin và ID trong biến môi trường Worker, lưu khóa bằng Worker Secret. Gắn D1 với tên `DB`. Áp dụng `cloud/schema.sql` vào D1 trước khi cập nhật Worker để thêm bảng chống dùng lại token. Có thể chạy lại script trên cơ sở dữ liệu hiện có. Chạy `npm ci`, `npm run build` và `node cloud/build.mjs`, sau đó dùng bản dựng `cloud/index.mjs`.

## Kiểm tra

- Chạy `npm test` với Node.js 24 để dựng lại game và chạy toàn bộ kiểm thử. Bộ test SSO dùng khóa giả và D1 mô phỏng cục bộ.
- Mở `/` để chơi trực tiếp. Nếu thiếu cấu hình, `/play` trả HTTP 503 và `/` vẫn hoạt động.
- Mở game trong portal khi chưa đăng nhập để chơi khách. Đăng nhập rồi mở lại để kiểm tra tên từ portal và sự kiện `READY`. Tạo phòng, ngắt mạng rồi kết nối lại bằng cùng danh tính. Tên hiển thị không chứng minh danh tính vì khách cũng được đặt tên.
- Token sai, hết hạn hoặc đã dùng trả HTTP 401. Game xóa token khỏi thanh địa chỉ sau khi mở và giữ vé phiên trong bộ nhớ trang. Tải lại URL đã xóa token sẽ mở chế độ khách. Mở lại từ portal để nhận phiên mới.
- Đăng xuất portal chưa thu hồi phiên game đã cấp. Đóng trang game khi dùng thiết bị chung. Tích hợp này chỉ xử lý khởi chạy và báo sẵn sàng, chưa đồng bộ điểm hay thành tích.
