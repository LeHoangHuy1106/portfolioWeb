# Developer Room · Portfolio game của Hoang Huy Le (BNA dev)

## Chạy thử

Giải nén toàn bộ ZIP vào cùng một thư mục. Mở index.html bằng Chrome, Edge hoặc Firefox. Không cần npm, không cần mạng. Dùng sprites.html để xem từng atlas, chọn một chuỗi chuyển động, tạm dừng hoặc kéo thanh frame. Bản HTML một tệp đã nhúng tài nguyên, muốn thay nhạc hoặc video thì sửa trong thư mục giải nén.

Giao diện dùng tiếng Anh như bản thiết kế. Tất cả nội dung tên, giới thiệu, kỹ năng và tên dự án trong config.js đều có thể thay. Logo ở Home nằm trong ảnh sprite. Ảnh chân dung, ảnh bìa và nội dung minh hoạ chưa phải dữ liệu đã xác nhận.

## Thao tác

- Di chuột hoặc chạm trực tiếp vào vật thể. Nút ☰ liệt kê các lối vào chính. Tab và Enter cũng dùng được. Esc đóng cửa sổ hiện tại hoặc trở về phòng.
- Máy arcade, màn hình máy tính bên phải và mục My Games trong menu ☰ đều mở desktop My Games. Màn khởi động khoảng 2 giây lần đầu mỗi tab, các lần sau khoảng 1 giây (bấm Skip, Esc hoặc Enter để bỏ qua); My Skill cũng vậy. Mỗi game là một icon app (assets/games/icons, bản webp 256px), game chưa có icon thì dùng ảnh bìa; game sắp ra mắt đứng đầu, có dải SOON. Bấm một lần để mở cửa sổ thông tin game (ảnh bìa, thể loại, trạng thái, mô tả, công nghệ, ảnh chụp, nút Play nếu có url). Bấm ảnh chụp để phóng to. Link "Used in" trong My Skill mở thẳng cửa sổ của game đó. Ba tranh trên tường chỉ đung đưa khi bấm; cúp và chậu cây không có tương tác. Bấm vào nhân vật thì nhân vật chào "Hi!" rồi mở About Me.
- Màn hình máy tính bên trái mở My Skill. Trên hai desktop, con trỏ chuột dùng ảnh pixel trong assets/cursor; mỗi lần bấm hoặc chạm có hiệu ứng pixel nhỏ.
- My Skill là một desktop: bấm (hoặc chạm) một lần vào thư mục để mở cửa sổ. Mở được nhiều cửa sổ cùng lúc, kéo bằng thanh tiêu đề, bấm vào cửa sổ để đưa lên trên, mở lại cửa sổ đang mở thì nó được đưa lên trên. Bấm một kỹ năng để mở cửa sổ Notepad mô tả kỹ năng đó. Taskbar có một nút cho mỗi cửa sổ (bấm để hiện, bấm lần nữa để thu nhỏ). Esc đóng cửa sổ trên cùng. Nội dung kỹ năng nằm trong skills của config.js.
- Trên điện thoại (màn dọc), phòng được zoom cận: cắt bớt mái và bàn dưới cùng, ba tranh xếp dọc trên tường trái, radio dời lên, mèo nằm gần giữa thảm. Tắt đèn bàn thì hai màn hình hắt ánh sáng nhấp nháy nhẹ ra phòng.
- Bảng ghim hoặc nhân vật mở About Me. Hòm thư (và mục Contact trong menu ☰) mở popup Contact với 5 cách liên lạc: Email, Facebook, Telegram, WhatsApp, Zalo, mỗi dòng có link và nút Copy. Sửa trong config.js: contactEmail, facebookUrl (để trống thì hiện "Coming soon"), telegram, whatsapp, zalo, contactPhone.
- Ở phòng (Home) có tiếng gõ phím: file media/keyboard.mp3 (bản thu của chủ site, đã cắt, chuẩn hoá và nối vòng) phát lặp qua WebAudio; nếu không giải mã được thì dùng tiếng gõ tạo bằng code. Chỉ kêu khi đang nhìn phòng; mở trang, desktop hay popup thì tắt dần. Âm thanh hiệu ứng (gõ phím, click, mèo, chuông khởi động) có mức âm lượng riêng; nút Mute music và thanh âm lượng trong popup Audio chỉ chỉnh nhạc. Nút loa góc phải trong phòng tắt tất cả.
- Radio (Audio) mở popup trình phát nhạc ngay trên màn hình đang xem; đóng bằng ✕, bấm ra ngoài hoặc Esc. Chọn bài hoặc bấm Play, kéo để tua, chỉnh âm lượng, chuyển bài. Nhạc tiếp tục khi quay lại phòng. Mèo mở mắt, duỗi chân và ngủ lại sau 4 giây. Đèn bàn đổi độ sáng phòng. Cốc cà phê tỏa thêm hơi.
- Nút loa tắt/mở nhạc và âm thanh nút bấm. Nút toàn màn hình hoạt động tùy hỗ trợ của trình duyệt. Điện thoại có thể yêu cầu chỉnh âm lượng bằng phím vật lý.

## Thay nội dung trong config.js

Lưu tệp UTF-8 và tải lại trang. Đường dẫn tính từ index.html, dùng dấu / thay cho dấu gạch chéo ngược. Một số ví dụ bên dưới là đoạn thay thế trong cấu hình, không phải toàn bộ tệp.

    videos: { pc: "media/pc.mp4", arcade: "media/race.mp4" },

Đặt video vào media. Dùng MP4 H.264 hoặc WebM tương thích trình duyệt, ưu tiên clip ngắn, 480p hoặc 720p. Màn bên phải và máy arcade tự lặp, tắt âm, cắt giữa theo tỷ lệ màn hình. Đường dẫn trống hoặc không phát được sẽ giữ ảnh tĩnh. Màn code bên trái do JS vẽ, nội dung nằm trong snippet ở room.js.

    tracks: [
      {name:"Bai mot", artist:"Hoang Huy Le", src:"media/song-01.mp3"},
      {name:"Bai hai", artist:"Hoang Huy Le", src:"media/song-02.mp3"}
    ],

Ba file track-1.mp3 đến track-3.mp3 là nhạc không lời tổng hợp để thử. Thay mảng tracks hoặc thay trực tiếp các file. Danh sách dài cuộn được.

- email dùng địa chỉ nhận thật. Khi có email, nút Open mail app mở ứng dụng thư bằng mailto và người xem tự xác nhận gửi. Trang không có dịch vụ gửi thư tự động.
- cv dùng đường dẫn PDF, ví dụ media/cv.pdf. Nếu để trống, About Me cho in hồ sơ dự án hoặc lưu PDF từ trình duyệt.
- games[i].url là link chơi; có url thì cửa sổ game hiện nút ▶ Play. Không đóng gói game thật trong bản portfolio này.
- Giữ thứ tự 4 game đầu vì tranh và các liên kết mẫu dùng chỉ số 0–3. Khi đổi thứ tự, cập nhật points trong room.js, liên kết ở about() trong app.js và chỉ số dự án trong skills. Các khóa art có sẵn là racing, kala, sky, empire. Khi thêm hình mới, thêm vùng ảnh vào games.png và khai báo trong assets/atlas.js.

## Tổ chức tài nguyên

- assets/wide.png và tall.png chứa các mảnh phòng tách riêng theo hai góc nhìn. Dùng kèm wide-base.webp và tall-base.webp. Bản -clean.webp là nền trống vẽ bù để tiện chỉnh sửa. Các mảnh tĩnh được cắt theo phần nhìn thấy, có chi tiết nền ở rìa và có thể khuyết phần bị che. Nên dùng đúng vị trí và thứ tự lớp. Những chi tiết cố định như tường, kính, một số cây và đồ trang trí vẫn nằm trong nền.
- wide-type.png và tall-type.png có 10 frame nhân vật gõ phím cho mỗi góc. Ghế là lớp riêng. cat.png gồm sleep00–09 và wake00–19. motion.png gồm rain, steam, shine, eq, mỗi chuỗi 20 frame. Nhịp phòng là 200 ms/frame. Mưa, giọt nước, phản chiếu mặt sông, code, đèn và chuyển động đĩa nhạc kết hợp Canvas và CSS. Chế độ giảm chuyển động của hệ điều hành hạn chế hiệu ứng nền.
- games.png chứa 4 bìa, interface.png chứa các thành phần giao diện. city.webp và cork.webp là hình nền. Chữ, nút, trường nhập liệu, danh sách do HTML/CSS dựng trực tiếp.
- layouts-wide.png và layouts-tall.png là hai sheet tham chiếu gồm 8 trạng thái mỗi sheet. Ngang 2 cột × 4 hàng (1280 × 720 mỗi ô), dọc 4 cột × 2 hàng (720 × 1280 mỗi ô). Các ảnh này không được dùng làm nút bấm, thay chữ trong cấu hình chỉ cập nhật giao diện thật.
- assets/atlas.js dùng khi mở tệp trực tiếp, tools/atlas.json là bản dữ liệu để nhập vào công cụ khác. Mỗi rects[key] ghi [x,y,rộng,cao] theo pixel, gốc trên bên trái. pos là điểm đặt vào phòng gốc, order là thứ tự vẽ và polygons là vùng cắt. Nếu thay tọa độ, đồng bộ hai bản dữ liệu.
- Trang tự đổi bố cục khi xoay màn hình. Với điện thoại dài, phần cửa sổ và sàn được nới ra. Ở tỷ lệ khác xa hai bản gốc thì dùng nền mờ ở mép để giữ đủ các điểm bấm. Màn nhỏ có thể cuộn trong các trang con.
- Font Jersey 10 kèm giấy phép OFL trong assets/OFL.txt. Không có thư viện JS bên thứ ba, không có tracker.

## Popup giới thiệu game mới
- Khai báo trong `config.js` → `newGames` (game = tên trong danh sách games, painting = "sword" / "race" / "jet", release, trailer, poster).
- Tự hiện ngay khi vào phòng (sau intro) ở mỗi lần mở web; bấm bức tranh tương ứng để xem lại. Khi phát trailer, nhạc nền tạm dừng tới lúc đóng popup.
- Mọi đường vào My Games (máy arcade, màn phải, menu, nút "View in My Games") đều qua màn hình loading.

## About Me
- About Me giờ là popup (bảng ghim `assets/about/pinboard.webp`, khung gỗ dạng 9-slice nên co giãn theo màn hình). Nội dung vẫn lấy từ `config.js`.

## Ngôn ngữ Việt / Anh

- `i18n.js` tự chọn ngôn ngữ, không gọi ra ngoài. Thứ tự: `?lang=vi` hoặc `?lang=en` trên URL, rồi lựa chọn người xem đã bấm (lưu trong localStorage), rồi trình duyệt. Tiếng Việt nếu trình duyệt có ngôn ngữ `vi` hoặc múi giờ máy là Việt Nam, còn lại là tiếng Anh.
- Nút `VI | EN` nằm cạnh nút ☰ trong phòng và ở khay taskbar của My Skill / My Games. Bấm là đổi ngay, không tải lại trang.
- Chữ giao diện nằm trong `DICT` ở `i18n.js` (`en` và `vi`).
- Chữ nội dung trong `config.js` có thể là chuỗi thường (giống nhau cả 2 ngôn ngữ) hoặc `{en:"...", vi:"..."}`. Câu thoại và nội dung file .txt của skill là `{en:[...], vi:[...]}`.
- Thể loại game dịch qua các khóa `genre:<tên tiếng Anh>` trong `DICT.vi`.
- Tiếng Việt dùng font SVN-Determination Sans (`assets/fonts/svn-determination-sans-vi.woff`, bản cắt chỉ giữ chữ Latin + tiếng Việt), vì font Jersey không có ơ, ư, dấu nặng. Tiếng Anh vẫn dùng Jersey. Đổi font: sửa `--font` trong `:root:lang(vi)` ở style.css.

## Video máy arcade

- `media/arcade.mp4` (320×268, 30 fps, không tiếng, ~600 KB) đặt trong `config.js` → `videos.arcade`. Đã cắt bỏ watermark góc phải dưới của video gốc.
- Video được uốn theo 4 góc màn hình arcade (lấy từ polygon `arcadeScreen` trong atlas), có nền đen phía sau, giống màn PC bên phải.
