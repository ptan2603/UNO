# Thoại nhân vật Sắc Đèn

Mỗi hàng trong `lines.json` giữ nguyên số thứ tự của mã tương tác trong phòng. File `0.mp3` đến `13.mp3` tương ứng với 14 hàng. Chạy `npm run build` để nhúng âm thanh và phụ đề vào bản HTML. Chạy `node cloud/build.mjs` để cập nhật Worker, sau đó dùng `node cloud/build.mjs --gtk /đường/dẫn/tới/zingme-gtk` để cập nhật portal.

Các câu được tổng hợp bằng Piper TTS 1.9.2 với [bộ giọng tiếng Việt của CakeByVPBank](https://huggingface.co/CakeByVPBank/piper-pgl-v4-vi_VN-version39_epoch39) (MIT). Cảm ơn Michael Hansen và [Piper](https://github.com/rhasspy/piper), [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices) và [OHF-Voice/piper1-gpl](https://github.com/OHF-Voice/piper1-gpl).

Bốn giọng gốc đảm nhiệm bảy vai. Các câu dùng nhịp, khoảng nghỉ và cao độ theo nhân vật. Bản phát hành chỉ chứa MP3 mono 24 kHz, 64 kb/s. Máy người chơi không cần cài mô hình hoặc gửi văn bản đi để phát 14 câu này.

Chạy `python piper-test.py` với Playwright và Chromium để thử cả Web Audio và trình phát MP3 dự phòng khi không có mạng hay giọng hệ thống.
