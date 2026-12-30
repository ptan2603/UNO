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

### Bản nhúng Docker của ZingMe GTK

Dùng Node 24 tại thư mục gốc UNO. Trỏ đối số cuối tới thư mục gốc của bản checkout zingme-gtk.

```sh
npm ci
npm test
node cloud/build.mjs --gtk /workspace/zingme-gtk
```

Lệnh cuối tạo `services/sac-den/worker.mjs` và ảnh, phông chữ dưới `public/sac-den/art` trong portal. Commit các tệp này cùng nhau. Chạy `node --import tsx --test tests/sac-den-docker.test.ts` ở repo portal. Bản nhúng dùng cùng engine, bộ xác thực và giao thức đồng bộ phòng với bản Worker. Không đăng ký service worker ở gốc tên miền portal. Đường dẫn mời là `/sac-den/play?room=...`.

Bản cũ tiếp tục sử dụng D1 của Sites. Bàn mới dùng SQLite trong volume riêng. Mã phòng và dữ liệu trình duyệt của hai miền độc lập. Đừng xóa hoặc đổi khóa SSO của bản cũ khi vẫn cần truy cập lịch sử và ghế cũ.

### Hội Ngộ 1.2

Trong bản Docker, Ghép nhanh dùng SQLite và chọn bàn đang chờ với tối đa bốn ghế. Bàn tự chia khi đủ bốn người hoặc khi có từ hai người sau tám giây. Người chơi một mình có thể yêu cầu máy sau 15 giây. Các phòng mã riêng vẫn độc lập. Bản HTML ngoại tuyến và máy chủ WebSocket độc lập không mở hàng chờ Docker.

Nút Rời phòng dùng hộp thoại trong game. Khi rời bàn đang chơi, máy tiếp quản ghế sau khi máy chủ xác nhận. Khi mất mạng, trò chơi vẫn xóa ghế lưu tại tab và thông báo nếu chưa xác nhận được trên máy chủ. Mở lại trang để nhận bản mới.

Nhiệm vụ, xu và lưng bài lưu theo tài khoản trên trình duyệt, dùng ngày địa phương. Xóa dữ liệu trang sẽ xóa tiến độ này. Luật thưởng lượt khi Đảo chiều trong bàn hai người mặc định tắt.

### Phố Đèn 1.3.3

- Phòng mới chọn Phố Đèn mặc định. Chọn Cổ điển trước khi chia để dùng bộ 104 lá cũ. Phố Đèn có 120 lá, Hỗn chiến có 132. Siêu tốc có 7 giây mỗi lượt. Tự chọn cho phép tắt bốc tự do và bắt UNO. Khi tắt bắt nhưng vẫn yêu cầu hô, hết 4 giây chưa hô sẽ bị phạt.
- Hô và bắt trong cùng 4 giây sau khi đánh còn một lá. Máy chủ chốt thao tác hợp lệ đầu tiên. Bắt đúng phạt 2 lá. Chỉ được về bằng lá số. Các ván mới có giới hạn tổng số lượt bằng số ghế nhân 40, tối thiểu 100. Sau 10 lượt cảnh báo cuối, xếp các ghế còn lại theo số lá tăng dần.
- Chat trực tiếp hiển thị trong trận. Nhấn Ẩn chat để thu gọn. Nói mở các câu nhanh. Ném hoặc chạm ảnh đối thủ để chọn hiệu ứng hoặc tắt tương tác. Mỗi lần ném cách nhau ít nhất 3 giây.
- Giọng khi đánh dùng SpeechSynthesis tiếng Việt của trình duyệt, mặc định tắt. Không thu âm. Giọng Bạn thân chỉ phát trên thiết bị tự bật tùy chọn này trong bàn Bạn thân có mật khẩu. Máy thiếu giọng phù hợp vẫn hiển thị chữ.
- Chợ Đêm dùng xu nhiệm vụ. Skin, khung, giọng, danh hiệu và các trang trí lưu trên trình duyệt theo hồ sơ. Không chuyển xu sang tài khoản khác. Dùng npm test để chạy lại các mô phỏng, xác thực SSO, phòng trực tuyến, giới hạn lượt và cơ chế bắt UNO.

### Đại Hội Đèn Lồng 1.4.4

- Chọn Đại chiến trong Đấu với máy hoặc Chỉnh luật để dùng bộ 126 lá, trần cộng 24. Bật thêm sáu lá trong Hỗn chiến để dùng 138 lá. Luật Cổ điển giữ nguyên. 2v2 dùng đúng 4 ghế, ghế đối diện cùng đội. Máy tự điền ba đối thủ ở chế độ đấu với máy. May mắn cho phép đổi hai lá một lần sau ba lượt liên tiếp phải bốc vì không có lá hợp lệ.
- Nút Đánh được lọc bài. Nút ••• mở tùy chọn hai hàng, xem trước, ký hiệu màu và rung. Chợ Đêm có tám bộ chủ đề. Giọng đọc sử dụng giọng tiếng Việt của hệ điều hành. Nhật ký lưu tối đa 20 bản diễn biến công khai trên trình duyệt, không lưu tay bài đối phương.
- Trên Docker GTK, schema SQLite được nạp khi mở cơ sở dữ liệu. Với D1 riêng cần áp dụng cloud/schema.sql trước khi nâng worker. Không xóa bảng phòng hay phiên. Trigger lantern_finish ghi một hàng cho mỗi tài khoản theo khóa ván và tài khoản, chỉ khi phòng chuyển từ đang chơi sang đã kết thúc. Chỉ tính phòng toàn người dùng SSO riêng biệt, không có máy, không hòa đội. Bảng tuần (từ thứ Hai) và tháng dùng UTC. Thắng 30 điểm, còn lại 5 điểm, tăng một bậc mỗi 100 điểm. Khung thưởng dựa trên ít nhất một trận thắng ở tháng trước. Máy chủ WebSocket độc lập không cung cấp bảng mùa.
- Chạy npm test, python hand-test.py và python grand-ui-test.py (Playwright với Chromium). Đóng gói bằng node cloud/build.mjs --gtk /đường/dẫn/tuyệt/đối/zingme-gtk sau khi chạy node build.js.

### Hội An Kỳ Đấu 1.5.4

- 1.5.0 làm rõ chuỗi cộng và Truy Sắc, vòng thời gian UNO, ghế cùng đội, tín hiệu riêng, MVP, ghim và xác nhận đánh. Giữ một lá để ghim các lá cùng màu và giá trị khi đã bật tùy chọn.
- 1.5.1 thêm ba mức cân bằng, thống kê 7 ngày, hiệu ứng kỹ năng và ba mức chuyển động của cảnh. Bật bộ thử nghiệm để thêm Nam Châm, Quạt Ba Tiêu, Tiên Tri và Tơ Hồng. Ván thử không tính hạng.
- 1.5.2 thêm bảy câu thoại thu sẵn bằng giọng tổng hợp, tắt riêng trong Phố Hội, tám đồ chơi và cửa sổ ném trả hai giây. Ô che người ném, quạt gỡ ô của mục tiêu.
- 1.5.3 mở sảnh công khai theo lựa chọn của chủ phòng, mời bạn GTK và xếp hạng tháng. Chỉ tính ván giữa các tài khoản riêng biệt, không có máy. Tối đa ba kết quả cùng nhóm đối thủ trong 24 giờ cho mỗi bảng mỗi mùa.
- 1.5.4 thêm sao lưu thủ công theo phiên bản, Cup 8/16/32 người và Vé Hoa Đăng 50 cấp. Mở Phố Hội trên GTK để sử dụng. Khi tải bản sao, dữ liệu cũ được lưu ở khóa previous15 của tài khoản. Không đồng bộ mã ghế, vé đăng nhập hoặc nhạc riêng. Tiến trình cá nhân không quyết định kết quả thi đấu.
- Cup dùng thứ tự đăng ký để ghép đội. Mở nhánh đấu và vào bàn theo cặp. Khi tất cả sẵn sàng, chủ bàn chia bài. Bấm cập nhật nhánh sau mỗi vòng. Người vắng mặt trước khi bắt đầu có thể khiến giải chờ đến khi hết hạn. Không tự xử thắng khi vắng mặt.
- Dựng lại HTML rồi chạy cả hai lệnh build của cloud để cập nhật Worker và Docker. SQLite thêm bảng, chỉ mục và trigger khi mở, dùng lại volume phòng hiện tại. Giữ nguyên secret SSO và mã game. Kiểm thử bằng npm test, python hand-test.py và python grand-ui-test.py.

### Bão Sắc Hội An 1.6.0

1. Giữ lá để đọc tác dụng, hoặc bật xem trước kỹ năng ở menu tay bài. Dự báo dùng dữ liệu công khai và tay của chính người chơi.
2. Trong chuỗi phạt, ẩn bộ lọc trùng lặp. Bấm số cách đỡ để so sánh mức phạt và người nhận.
3. Phố Đèn, Đại chiến, May mắn, Siêu tốc và 2v2 ưu tiên phòng thủ khi chia, không sinh thêm bài. Khi bị phạt lại trong một vòng, giới hạn nhận 6 lá, hoặc 4 với Thư giãn. Hủy diệt giữ luật cũ.
4. Vòng UNO trên avatar, cửa sổ 4 giây. Máy chủ vẫn kiểm tra mã cửa sổ và thời điểm nhận lệnh.
5. Vùng chạm 44 px cho công cụ chính ở màn hình nhỏ. Kiểm tra 7, 18 và 30 lá bằng python hand-test.py.
6. Phố Hội nằm cạnh đấu nhanh, thu gọn hình minh họa trang chủ.
7. Tổng kết hiện chuỗi lớn nhất, phản đòn và bắt UNO. Chơi tiếp khi thắng, đấu lại khi hòa.
8. Máy ưu tiên chặn đối thủ ít lá và có thể chuyển tay sắp thắng cho đồng đội. Sao đóng góp tính lượt đánh, phản đòn, bắt UNO và hết bài.
9. Giữ nguyên 28 kỹ năng, gồm bốn lá tùy chọn. Hiển thị thêm thông tin đổi bài và giới hạn đỡ đòn theo luật.
10. Bản HTML chứa đủ 14 câu Piper. Vào Cài đặt → Nghe thử Piper hoặc Phố Hội → Giọng nhân vật. Lời nhân vật dùng chung thanh âm lượng giọng đọc, có nút tắt riêng và vẫn có phụ đề. Giọng đọc lượt dùng tiếng Việt của thiết bị cho các thông báo thay đổi theo ván. Mã 53 và 57 chỉ dùng với máy hoặc phòng Bạn thân có mật khẩu.
11. Chat giữ vị trí khi đọc và có nút trở lại tin mới.
12. Đổi hiệu ứng theo kỹ năng, làm sáng người nhận đòn và bỏ hoạt ảnh trùng nhau.
13. Giảm bóng đổ và bộ lọc trên bài ở chất lượng thấp, dừng cảnh khi ẩn trang.
14. Sảnh tự làm mới, ghép nhanh Phố Đèn và Đại chiến theo hàng chờ riêng, nối lại khi quay về trang.
15. Mục Xếp hạng · Thưởng · Nhật ký gom điểm kỹ năng, điểm tích lũy, nhiệm vụ và Vé Hoa Đăng.
16. Ván máy có bản khôi phục cục bộ riêng ở đầu lượt. Ván lưu tay nằm trong bản sao tài khoản. Tự lưu cuối ván lên GTK cần bật riêng, dùng phiên bản để phát hiện xung đột. Có thể phục hồi dữ liệu cục bộ trước khi tải.

Chạy npm test và python polish-test.py, python grand-ui-test.py, python hand-test.py. Dựng Worker GTK theo lệnh phía trên. Không thay đổi schema hoặc SSO.
