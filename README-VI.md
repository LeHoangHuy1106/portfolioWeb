# Developer Room · Portfolio game của Huy Hoang

## Chạy thử

Giải nén toàn bộ ZIP vào cùng một thư mục. Mở index.html bằng Chrome, Edge hoặc Firefox. Không cần npm, không cần mạng. Dùng sprites.html để xem từng atlas, chọn một chuỗi chuyển động, tạm dừng hoặc kéo thanh frame. Bản HTML một tệp đã nhúng tài nguyên, muốn thay nhạc hoặc video thì sửa trong thư mục giải nén.

Giao diện dùng tiếng Anh như bản thiết kế. Tất cả nội dung tên, giới thiệu, kỹ năng và tên dự án trong config.js đều có thể thay. Logo ở Home nằm trong ảnh sprite. Ảnh chân dung, ảnh bìa và nội dung minh hoạ chưa phải dữ liệu đã xác nhận.

## Thao tác

- Di chuột hoặc chạm trực tiếp vào vật thể. Nút ☰ liệt kê các lối vào chính. Tab và Enter cũng dùng được. Esc đóng cửa sổ hiện tại hoặc trở về phòng.
- Máy arcade chạy trình khởi động giả lập trong khoảng 1,9 giây. Có thể bấm Skip. Chọn game bằng hình thu nhỏ hoặc phím mũi tên. Preview mở ảnh lớn, Details mở thông tin. Ba tranh trên tường mở trực tiếp từng dự án. Cúp mở trang tổng hợp dự án.
- Hai màn hình máy tính mở Skills. Chọn thư mục rồi chọn kỹ năng. Cửa sổ có nút thu nhỏ, phóng to và đóng. Bấm biểu tượng thư mục trên taskbar để hiện lại.
- Bảng ghim hoặc nhân vật mở About Me. Hòm thư mở Contact. Khi email còn trống, Save draft chỉ tải message.txt và Copy sao chép nội dung, không gửi lên máy chủ. Bản nháp đang nhập chỉ giữ trong phiên trang hiện tại.
- Radio mở danh sách bài hát. Chọn bài hoặc bấm Play, kéo để tua, chỉnh âm lượng, chuyển bài. Nhạc tiếp tục khi quay lại phòng. Mèo mở mắt, duỗi chân và ngủ lại sau 4 giây. Đèn bàn đổi độ sáng phòng. Cốc cà phê tỏa thêm hơi.
- Nút loa tắt/mở nhạc và âm thanh nút bấm. Nút toàn màn hình hoạt động tùy hỗ trợ của trình duyệt. Điện thoại có thể yêu cầu chỉnh âm lượng bằng phím vật lý.

## Thay nội dung trong config.js

Lưu tệp UTF-8 và tải lại trang. Đường dẫn tính từ index.html, dùng dấu / thay cho dấu gạch chéo ngược. Một số ví dụ bên dưới là đoạn thay thế trong cấu hình, không phải toàn bộ tệp.

    videos: { pc: "media/pc.mp4", arcade: "media/race.mp4" },

Đặt video vào media. Dùng MP4 H.264 hoặc WebM tương thích trình duyệt, ưu tiên clip ngắn, 480p hoặc 720p. Màn bên phải và máy arcade tự lặp, tắt âm, cắt giữa theo tỷ lệ màn hình. Đường dẫn trống hoặc không phát được sẽ giữ ảnh tĩnh. Màn code bên trái do JS vẽ, nội dung nằm trong snippet ở room.js.

    tracks: [
      {name:"Bai mot", artist:"Huy Hoang", src:"media/song-01.mp3"},
      {name:"Bai hai", artist:"Huy Hoang", src:"media/song-02.mp3"}
    ],

Ba file track-1.mp3 đến track-3.mp3 là nhạc không lời tổng hợp để thử. Thay mảng tracks hoặc thay trực tiếp các file. Danh sách dài cuộn được.

- email dùng địa chỉ nhận thật. Khi có email, nút Open mail app mở ứng dụng thư bằng mailto và người xem tự xác nhận gửi. Trang không có dịch vụ gửi thư tự động.
- cv dùng đường dẫn PDF, ví dụ media/cv.pdf. Nếu để trống, About Me cho in hồ sơ dự án hoặc lưu PDF từ trình duyệt.
- games[i].video là video xem trước riêng trên My Games. games[i].url là link chơi. Nếu có url, nút Preview chuyển thành Play Demo. Không đóng gói game thật trong bản portfolio này.
- Giữ thứ tự 4 game đầu vì tranh và các liên kết mẫu dùng chỉ số 0–3. Khi đổi thứ tự, cập nhật points trong room.js, liên kết ở about() trong app.js và chỉ số dự án trong skills. Các khóa art có sẵn là racing, kala, sky, empire. Khi thêm hình mới, thêm vùng ảnh vào games.png và khai báo trong assets/atlas.js.

## Tổ chức tài nguyên

- assets/wide.png và tall.png chứa các mảnh phòng tách riêng theo hai góc nhìn. Dùng kèm wide-base.webp và tall-base.webp. Bản -clean.webp là nền trống vẽ bù để tiện chỉnh sửa. Các mảnh tĩnh được cắt theo phần nhìn thấy, có chi tiết nền ở rìa và có thể khuyết phần bị che. Nên dùng đúng vị trí và thứ tự lớp. Những chi tiết cố định như tường, kính, một số cây và đồ trang trí vẫn nằm trong nền.
- wide-type.png và tall-type.png có 10 frame nhân vật gõ phím cho mỗi góc. Ghế là lớp riêng. cat.png gồm sleep00–09 và wake00–19. motion.png gồm rain, steam, shine, eq, mỗi chuỗi 20 frame. Nhịp phòng là 200 ms/frame. Mưa, giọt nước, phản chiếu mặt sông, code, đèn và chuyển động đĩa nhạc kết hợp Canvas và CSS. Chế độ giảm chuyển động của hệ điều hành hạn chế hiệu ứng nền.
- games.png chứa 4 bìa, interface.png chứa các thành phần giao diện. city.webp và cork.webp là hình nền. Chữ, nút, trường nhập liệu, danh sách do HTML/CSS dựng trực tiếp.
- layouts-wide.png và layouts-tall.png là hai sheet tham chiếu gồm 8 trạng thái mỗi sheet. Ngang 2 cột × 4 hàng (1280 × 720 mỗi ô), dọc 4 cột × 2 hàng (720 × 1280 mỗi ô). Các ảnh này không được dùng làm nút bấm, thay chữ trong cấu hình chỉ cập nhật giao diện thật.
- assets/atlas.js dùng khi mở tệp trực tiếp, tools/atlas.json là bản dữ liệu để nhập vào công cụ khác. Mỗi rects[key] ghi [x,y,rộng,cao] theo pixel, gốc trên bên trái. pos là điểm đặt vào phòng gốc, order là thứ tự vẽ và polygons là vùng cắt. Nếu thay tọa độ, đồng bộ hai bản dữ liệu.
- Trang tự đổi bố cục khi xoay màn hình. Với điện thoại dài, phần cửa sổ và sàn được nới ra. Ở tỷ lệ khác xa hai bản gốc thì dùng nền mờ ở mép để giữ đủ các điểm bấm. Màn nhỏ có thể cuộn trong các trang con.
- Font Jersey 10 kèm giấy phép OFL trong assets/OFL.txt. Không có thư viện JS bên thứ ba, không có tracker.
