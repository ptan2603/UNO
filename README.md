# Sắc Đèn 1.1.0

[Hướng dẫn kết nối SSO với portal](PORTAL.md)

## Sắc Đèn 1.1.0

- Chọn **Đấu nhanh 1–1** hoặc chọn 1–9 đối thủ trong **Đấu với máy**. Nhịp máy có ba mức. Máy mức Dễ chọn ngẫu nhiên, mức Thường và Khó có ưu tiên theo từng nhân vật.
- Chạm lá sáng để đánh, giữ khoảng 0,4 giây để đọc mô tả, kéo lên bàn để đánh. Vuốt ngang khi có nhiều lá. Sau khi đánh còn một lá, nhấn Hô UNO.
- **Lưu ván** lưu một mốc đấu máy trên trình duyệt hiện tại. **Tiếp tục** khôi phục cả thời gian còn lại lúc lưu. Ván kết thúc sẽ xoá mốc tương ứng. Phòng trực tuyến vẫn dùng **Mã ghế**, không lưu bài đối thủ vào trình duyệt.
- Bật **Đọc lượt tiếng Việt** trong **Cài đặt**. Trình duyệt cần hỗ trợ SpeechSynthesis và giọng vi-VN. Game không dùng micro. Tắt tiếng được ưu tiên.
- Mỗi ván hoàn thành cộng 10 XP, thắng cộng thêm 20 XP. Cứ 100 XP tăng một cấp. Mục tiêu ngày tính ba ván theo giờ thiết bị. Thống kê này dùng lịch sử trên máy, không dùng cho xếp hạng trực tuyến.

Chạy `npm ci` rồi `npm test` trên Node 24 để kiểm tra và tạo lại `Sac-Den-1.1.0.html` cùng `cloud/index.mjs`. Máy chủ Docker và bản cloud cần triển khai lại để nhận bản mới. Giữ nguyên cấu hình SSO và cơ sở dữ liệu phòng.

## Bản vá 1.0.3

Mở Nhạc riêng ở sảnh hoặc Cài đặt → Âm thanh trong ván. Bấm Chọn nhạc từ máy để thêm một hoặc nhiều tệp. Danh sách phát lần lượt và lặp lại. Dùng Thêm bài, Trước, Tiếp hoặc chọn tên bài để đổi nhạc. Gỡ tất cả để trở lại giai điệu trước đó. Nhạc riêng chỉ phát trên thiết bị của bạn, không tải lên phòng. Tải lại trang sẽ xóa danh sách, giữ nguyên tệp gốc. Chọn bài mới khi âm lượng đang ở 0 sẽ đặt nhạc ở 30%. Nút tắt tất cả vẫn được ưu tiên.

Khi chia và rút, bài bay từ chồng bốc đến từng tay. Lá của bạn lật tại vị trí đã sắp xếp. Bật Giảm chuyển động để tắt hiệu ứng.

## Bản vá 1.0.2

Chọn Chơi cùng bạn để vào phòng, tạo phòng hoặc xem trận. Bấm vào ảnh để đổi đại diện. Khi tạo phòng, chọn trực tiếp 2–10 ghế. Dùng Rời phòng ở đầu phòng chờ để quay lại. Chọn Đấu với máy để chọn từ 1 đến 9 đối thủ và độ khó Dễ, Thường hoặc Khó. Mặc định có 3 máy ở mức Thường. Mở Chỉnh luật chơi trước khi chia bài.

## V16 · Bản 1.0

Mở Sac-Den-1.1.0.html để chơi ngay trên máy. Trên Windows, chạy Chay-game.bat với Node.js 24 để mở máy chủ. Dùng npm test để dựng lại hai bản và chạy kiểm thử.

Chọn Học chơi để tập ghép bài, bốc bài, dùng Khiên và báo một lá. Bài tập không tính vào thống kê. Mở Luật chơi để xem tám kỹ năng.

Trên HTTPS hoặc localhost, chọn Cài game nếu trình duyệt hỗ trợ. Mở game trực tuyến lần đầu để tải đủ tài nguyên. Sau đó có thể mở lại trên cùng trình duyệt để chơi với máy khi mất mạng. Nếu đã xóa dữ liệu trang, cần kết nối lại để tải. Phòng nhiều thiết bị vẫn cần kết nối với máy chủ. Không yêu cầu tài khoản.

## V15 · Hiệu năng và kết nối

Bản web và Node phục vụ riêng hai ảnh WebP và phông Lora WOFF theo mã băm nội dung. HTML dùng ETag để kiểm tra cập nhật. Bản HTML offline vẫn chứa toàn bộ tài nguyên. Dùng node build.js rồi node cloud/build.mjs sau khi chỉnh mã nguồn. npm test chạy cả hai bước và các kiểm thử. Node 22.13+ hoặc 24 hỗ trợ chạy bộ kiểm thử có SQLite.

Máy chủ Internet giữ HTTPS với D1. Khi dữ liệu và số khán giả không đổi, trình duyệt V15 nhận {}. Tin nhắn được cập nhật theo phần mới, tối đa 30 tin khi cần nạp lại. Bản Node giữ WebSocket. Nếu gián đoạn, đợi tự nối lại hoặc chọn Kết nối lại. Khi mạng trở lại, trình duyệt web kiểm tra bàn và không tự gửi lại nước đi cũ. Không gửi mã ghế cho người khác.

Cả hai bản giới hạn tin nhắn và emoji chung theo ghế, cách nhau trên 450 ms, tối đa 10 lần trong cửa sổ 10 giây. Tạo phòng giới hạn 20 lần/phút và vào, xem hoặc khôi phục tổng cộng 60 lần/phút theo địa chỉ kết nối. Bộ đếm địa chỉ chỉ ở bộ nhớ của từng tiến trình, có thể dùng chung khi qua proxy hoặc mất khi tiến trình khởi động lại. Bản Internet chỉ áp dụng giới hạn theo địa chỉ nếu máy chủ nhận được CF-Connecting-IP. Giới hạn này không thay thế bảo vệ hạ tầng.

Phòng Internet hết hạn sau 30 phút không ghi hoạt động, được dọn theo lô tối đa 100 phòng hết hạn mỗi lần tạo phòng. Ghế phòng chờ và ghế xem hết hiệu lực khi vắng 60 giây. Ghế đang chơi có thể khôi phục khi phòng còn tồn tại. Các bộ nhớ cục bộ của hồ sơ và thống kê V14 được giữ nguyên.

## V14 · Hồ sơ và thống kê

Ở trang chủ, chọn Hồ sơ hoặc tên của bạn. Chỉnh biệt danh, chọn 1 trong 8 avatar và 4 khung. Mục Bàn chơi có 4 màu bàn và 4 mặt lưng bài. Nhấn Lưu thay đổi. Khi vào phòng, tên và ảnh được chọn tại màn hình vào phòng sẽ cập nhật hồ sơ. Người cùng phòng thấy biệt danh, avatar và khung. Màu bàn và mặt lưng chỉ thay đổi trên trình duyệt của bạn.

Mở Cài đặt, chọn Giai điệu, tăng Nhạc nền trên 0% và bỏ Tắt tất cả âm thanh để nghe. Ba giai điệu gồm Đêm Hội An, Sông Hoài và Hội hoa đăng.

Hồ sơ → Thống kê hiển thị số ván, số lần thắng, tỉ lệ thắng, tổng điểm và chuỗi thắng dài nhất. Có thể lọc theo chế độ. Tính từng ván đã hoàn thành từ V14 khi trình duyệt nhận kết quả, kể cả từng ván trong loạt. Không tính ván bỏ dở hoặc lượt xem trận. Lịch sử giữ chi tiết 100 ván gần nhất và giữ mã 2.000 ván để tránh tính trùng. Thống kê tổng vẫn được giữ khi ván cũ rời lịch sử.

Dữ liệu dùng localStorage theo trình duyệt và địa chỉ trang. Thay biệt danh vẫn dùng chung thống kê. Bản công khai, localhost và file HTML có vùng lưu riêng. Xóa dữ liệu trang hoặc đóng phiên riêng tư có thể làm mất hồ sơ. Không cần tài khoản. Không lưu mật khẩu hoặc mã ghế trong lịch sử.

## V13 · Trong trận

Tên Sắc Đèn và tiêu đề dùng phông Lora Bold có ký tự ắ. Phông được nhúng trực tiếp để chơi offline. Bản quyền và giấy phép nằm trong fonts/OFL.txt.

Bật Hiệu ứng lá bài trong Cài đặt để nghe âm riêng của kỹ năng và cảnh báo 5 giây cuối lượt của mình. Tắt đồng hồ sẽ tắt cảnh báo thời gian. Giảm chuyển động hạn chế hoạt ảnh. Người còn 1 lá được đánh dấu trên bàn. Nếu luật yêu cầu báo bài, bạn vẫn phải bấm Báo một lá trước khi đánh lá áp chót.

Trên điện thoại, vuốt ngang để xem bài trên tay. Nút Toàn màn hình chỉ hiện khi trình duyệt hỗ trợ. Xem hạng ván, số lá còn và tổng điểm khi kết thúc. Trong một loạt ván, người thắng ván cuối có thể khác người dẫn đầu tổng điểm.
## Phòng chờ V12

Chọn Chơi cùng bạn, nhập biệt danh, chọn Tạo phòng rồi Mở phòng. Dùng Mã QR hoặc Sao chép link để mời. Chỉ mã phòng nằm trong link. Gửi mật khẩu riêng và giữ kín mã ghế. Khi chạy localhost, QR dùng địa chỉ mạng nội bộ đầu tiên. Điện thoại cần cùng mạng và truy cập được cổng máy chủ.

Chủ phòng có thể Sửa phòng để đổi tên, đặt lại hoặc bỏ mật khẩu. Khóa phòng chặn cả người chơi và khán giả mới, vẫn cho khôi phục ghế. Mở khóa trước khi mời thêm. Trao quyền cho người đang kết nối sẽ chuyển bạn thành khách cần xác nhận lại. Khi đổi luật, các khách phải bấm Sẵn sàng lại. Có thể thêm và gỡ máy. Chia bài bắt đầu đếm ngược 3 giây cho ván đầu. Chủ phòng có thể hủy trước khi máy chủ chia bài. Phòng Internet cập nhật định kỳ nên khách có thể thấy thời gian còn lại ngắn hơn. Chỉ báo mạng là độ trễ của thiết bị hiện tại.

Mã QR được tạo tại máy bằng thư viện QRCode của Kazuhiko Arase từ qrcode-terminal. Xem qr/index.js và qr/LICENSE.
## Cài đặt cá nhân

Nhấn ⚙ Cài đặt ở trang chủ hoặc khi đang chơi. Nhạc nền và hiệu ứng mặc định ở 0%. Kéo thanh âm lượng để bật từng loại. Có thể nghe thử hiệu ứng, tắt toàn bộ âm thanh, tự tắt âm khi chuyển tab và giảm chuyển động. Lựa chọn được lưu trên trình duyệt. Sau khi tải lại, chạm vào trang để cho phép phát âm thanh. Đồng hồ lượt vẫn chạy khi mở bảng.

## Chơi qua Internet

Mở https://sac-den-hoi-an-pdt.kh-ng-gian-l-1925.chatgpt.site trong trình duyệt. Không cần cài đặt hay tạo tài khoản. Muốn mời bạn bè từ xa, mọi người cùng mở trang trên. Chọn Chơi cùng bạn, nhập biệt danh và chọn Tạo phòng rồi Mở phòng. Có thể đặt mật khẩu phòng. Bấm Sao chép link và gửi cho bạn bè. Khách chọn Vào phòng và bấm Sẵn sàng, sau đó chủ phòng chia bài.

Link mời chứa mã phòng. Mật khẩu chia sẻ riêng với bạn bè. Không chia sẻ Mã ghế vì mã này cho phép tiếp quản bài của bạn. Mở cùng tab khi kết nối lại. Mọi người dùng chung một bản triển khai, mã phòng của máy chủ Windows không dùng được trên bản Internet.

Bản Internet dùng HTTPS và dữ liệu phòng tạm thời trên D1. Trình duyệt cập nhật khoảng 0,9 giây/lần trong trận, 1,6 giây ở phòng chờ, 4 giây khi tab ẩn, cộng thêm thời gian mạng. BOT và đồng hồ được xử lý khi có yêu cầu. Phòng hết hiệu lực sau khoảng 30 phút không có hoạt động, dữ liệu hết hạn được dọn khi tạo phòng mới. Không dùng chat cho thông tin nhạy cảm. Nên để bàn 30 giây hoặc tắt giới hạn nếu đường truyền chậm.

## Mã nguồn

Bản Windows giữ WebSocket và bộ nhớ RAM của V9. Bản HTML riêng có thể mở trực tiếp để chơi tại máy. Bản Cloud dùng chung engine.js, cùng giao diện và thay lớp kết nối bằng cloud/transport.js. Chạy node build.js rồi node cloud/build.mjs để tạo lại cloud/index.mjs. Tệp cloud/schema.sql chứa migration cho D1 với binding DB. Chạy node cloud/test.mjs trên Node 24 để kiểm tra bằng SQLite tạm thời. Các bước VPS bên dưới chỉ dành cho người muốn tự vận hành bản WebSocket.


## Chơi ngay trên Windows

- Giải nén ZIP vào thư mục riêng. Dừng máy chủ V9 đang dùng cổng 3000 bằng Ctrl+C.
- Dùng Node.js 22.12 trở lên hoặc Node.js 24. Chạy Chay-game.bat. ZIP đã có sẵn thư viện ws. Nếu thiếu thư viện, tệp BAT tải lại bằng npm.
- Cách khác trong Terminal của VS Code, mở thư mục game và chạy

```powershell
node server.js
```

Mở http://localhost:3000. Để chơi riêng với máy, có thể mở Sac-Den-1.1.0.html trực tiếp không cần máy chủ.

## Tạo bàn qua mạng

1. Chọn Chơi cùng bạn, nhập biệt danh, chọn avatar, bấm Tạo phòng rồi Mở phòng. Chia sẻ link hoặc mã.
2. Nếu dùng Wi-Fi chung, bạn bè mở địa chỉ IPv4 của máy chủ được in trong terminal. Kiểm tra link mời dùng IP mạng Wi-Fi thay vì localhost hoặc IP của VPN. Mã phòng chỉ có hiệu lực trên cùng máy chủ.
3. Khách bấm Sẵn sàng. Chủ phòng có thể thêm hoặc gỡ máy, chọn luật và chia bài khi có 2–10 ghế.
4. Dùng Chat để nhắn tối đa 160 ký tự. Phòng giữ 30 tin gần nhất. Người có mã được phép vào khi phòng đang chờ. Tránh chia sẻ nội dung nhạy cảm.
5. Vòng vàng hiển thị thời gian. ⚙ là máy, ◌ là ghế mất kết nối. Số sau tên là số bài thực. Bàn đông rút gọn hình bài úp.
6. Khi mất mạng, giữ tab cũ để tự kết nối lại hoặc tải lại đúng tab. Mốc 20 giây tính từ lúc máy chủ phát hiện mất kết nối. Đồng hồ lượt vẫn chạy. Sau mốc này, phòng chờ bỏ ghế, còn trong ván máy đi thay khi có người khác trực tuyến. Khi quay lại, người chơi nhận lại bài hiện tại. Quyền chủ phòng đã chuyển sẽ không tự trả lại.
7. Chọn Trang chủ để rời hẳn. Trong ván, ghế được chuyển cho máy, không thể dùng lại phiên cũ. Chủ phòng mới có thể cho chơi lại.

## Triển khai VPS

Cần VPS có Docker Engine và Docker Compose v2, tên miền trỏ đến IP VPS, cổng TCP 80 và 443 khả dụng. Tải thư mục game lên máy chủ và chạy trong thư mục đó. Thay game.example.com bằng tên miền thật của bạn.

```sh
printf 'DOMAIN=game.example.com\n' > .env
docker compose config
docker compose up -d --build
docker compose ps
docker compose logs --tail=50
curl https://game.example.com/health
```

Khi endpoint trả OK, mở https://game.example.com và thử hai trình duyệt. Caddy xử lý chứng chỉ và WebSocket bảo mật tại /live. Không cần công khai cổng 3000. Nếu dùng nền tảng Node.js hỗ trợ WebSocket, đặt lệnh cài npm install, lệnh chạy npm start và chỉ dùng một tiến trình. Máy chủ đọc PORT.

Dữ liệu phòng, chat và bài nằm trong RAM. Khởi động lại sẽ mất phòng. Phòng trống bị dọn sau khoảng 30 phút nếu còn ghế mất kết nối. Bản này dành cho nhóm bạn, chưa có tài khoản hay lưu dữ liệu lâu dài. Chưa triển khai máy chủ công khai.

## Phát triển

Sửa template.txt, theme.css, engine.js, effects.js hoặc client.js, chạy npm run build rồi khởi động lại máy chủ. Chạy npm test để kiểm tra luật, mô phỏng giao diện và chạy ván WebSocket 8 người. Bài kiểm tra mất mạng cần hơn 20 giây.

## Tính năng giữ từ V7

Không đăng ký hoặc đăng nhập. Trình duyệt lưu biệt danh và avatar trên thiết bị. Không đặt mật khẩu phòng trùng với mật khẩu dịch vụ khác. Mật khẩu phòng là tùy chọn và không được đưa vào link mời.

- Tạo bàn có tên và 2–10 ghế. Chủ phòng có thể gỡ người chơi hoặc BOT trong lúc chờ. Gỡ ghế không chặn người đó vào lại. Tối đa 12 khán giả được xem bài công khai, số lá còn lại và bảng điểm, không được xem bài riêng hay chat.
- Bấm Mã ghế và lưu riêng chuỗi đó trước khi đóng tab. Để vào lại, nhập mã phòng ở mục Vào phòng, mở Khôi phục ghế đã chơi, nhập mã ghế và bấm Lấy lại ghế. Không chia sẻ mã ghế. Mỗi ghế chỉ cho một kết nối. Mã mất hiệu lực khi chủ động rời phòng, bị gỡ ghế, phòng bị xóa hoặc máy chủ khởi động lại. Người chơi đã rời hẳn không thể khôi phục bằng biệt danh.
- Trong Ván mới hoặc phòng chờ, có thể bật đánh nhóm và xếp hạng. Chọn lá hợp lệ đầu tiên, chọn thêm những lá cùng số rồi xác nhận. Lá cuối quyết định màu.
- Nếu bật xếp hạng, người hết bài dừng chơi, những người khác tiếp tục cho tới khi chỉ còn một người. Nếu tắt, ván kết thúc ngay khi có người thắng. Những người còn lại xếp theo số lá còn trên tay.
- Điểm mỗi ván bằng số người trừ thứ hạng, bằng số lá thì cùng hạng ở chế độ thắng nhanh. Loạt 3 hoặc 5 ván giữ điểm trong RAM. Sau ván cuối, Chơi lại sẽ đặt lại điểm. Không có hồ sơ hoặc bảng xếp hạng lâu dài.
- BOT Dễ chọn ngẫu nhiên nước hợp lệ, Thường dùng chiến thuật V6 và có thể đánh nhóm, Khó cân nhắc thêm việc giữ Khiên, đổi bài và cản người gần thắng.
- Nút Theo màu và Theo số chỉ đổi thứ tự hiển thị. Lịch sử lưu 12 lá gần nhất trong ván. Nhạc nền và âm thanh hiệu ứng có thanh âm lượng riêng trong Cài đặt.

## Đồ họa V8

Hình nền và bốn avatar nằm trong thư mục art. festival.css định dạng giao diện, art.js vẽ họa tiết, lá bài và hiệu ứng kỹ năng. Sau khi chỉnh sửa, chạy node build.js trong thư mục game rồi khởi động lại server. Bản HTML đã nhúng ảnh và chạy độc lập khi chơi tại máy.

V9 giữ luật V8, có thay đổi giao thức WebSocket. Mọi người cần tải lại trang sau khi nâng cấp. Hãy kết thúc ván trước khi chuyển phiên bản vì khởi động lại máy chủ sẽ xóa phòng đang lưu trong RAM.

## V9 · Hiệu năng và ổn định

Bản HTML offline vẫn chứa đầy đủ tài nguyên. Khi chạy node server.js, máy chủ tách ảnh WebP từ HTML một lần lúc khởi động. Trình duyệt có thể giữ ảnh theo tên chứa mã băm và kiểm tra lại trang qua ETag. Không lưu vào bộ nhớ đệm nội dung phòng, bài riêng hay chat.

Chat và emoji đi theo từng sự kiện. Máy chủ gửi tối đa 30 tin gần đây khi người chơi tham gia hoặc khôi phục ghế. Mã ghế chỉ gửi khi nhận ghế hoặc kết nối lại. Khán giả không nhận chat hay bài riêng. Khán giả vào hoặc rời phòng không thay đổi phiên bản lượt chơi.

Kiểm tra bằng npm test và node benchmark.js. Nếu có bản trước đã giải nén, dùng node benchmark.js "đường-dẫn-tới-thư-mục-game-V8" để so sánh. Dừng máy chủ đang sử dụng trước khi nâng cấp. Mỗi phép đo chạy máy chủ thử trên cổng tạm, không gửi dữ liệu tới phòng thật.

- first đếm số byte nội dung HTML, phông và hai ảnh trong lần tải đầu có hỗ trợ gzip.
- reload đếm số byte nội dung gửi lại khi xác thực cùng tài nguyên bằng If-None-Match. Phản hồi HTTP 304 vẫn có tiêu đề và phát sinh yêu cầu mạng.
- chat đếm byte JSON từ máy chủ tới cả 8 người khi gửi 16 tin thử. events là số lượt nhận, dự kiến 128. Không tính tiêu đề HTTP, khung WebSocket, dữ liệu mạng khác hay thời gian chờ. Bản V8 gửi kèm bài ngẫu nhiên nên kết quả có thể chênh nhẹ giữa các lần chạy.

### Tra cứu và điều khiển bàn
- Nút **Thẻ chức năng** mở 28 kỹ năng. Tìm theo ký hiệu, tên hoặc hiệu ứng, có thể gõ không dấu. Đồng hồ vẫn chạy.
- +4 và +6 không mang màu. Lượt thường đánh trên mọi màu và giữ màu đang sáng. Luật cộng dồn, đóng băng và giới hạn về đích vẫn áp dụng.
- Chỉ được về bằng lá số. Khi bật báo bài, sau khi đánh còn đúng một lá, bấm **Hô UNO** (U). Đối thủ có thể **Bắt UNO** (B) ngay nếu luật cho phép. Cả hai dùng chung 4 giây. Lệnh hợp lệ đầu tiên quyết định kết quả. Cấm Khẩu bỏ lượt kế tiếp. Phạt 2 lá khi bị bắt hoặc khi hết giờ nếu bật phạt nghiêm hay tắt bắt nhưng vẫn bật hô.
- Tay bài dài có mũi tên chuyển trang, chỉ số vị trí và hỗ trợ vuốt ngang. Bấm Đánh được để đưa lá hợp lệ lên đầu mà vẫn thấy đủ bài.
- Trong phòng thường, chủ phòng bấm **Về phòng chơi** sau ván để giữ mã và ghế, mời thêm người nếu còn chỗ. Khách xác nhận lại sẵn sàng. Về phòng kết thúc loạt ván. Chọn **Ván tiếp theo** để giữ điểm trong loạt.
- Khi đấu máy, bấm **Chọn lại bàn máy** để chọn lại số đối thủ và chế độ chơi.
