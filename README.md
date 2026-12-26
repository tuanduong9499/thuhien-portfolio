# Portfolio Phan Thị Thu Hiền

Trang web 3 ngôn ngữ (Việt, Anh, Nga), viết bằng HTML, CSS và JavaScript thuần. Không cần cài đặt hay build.

## Xem trang

Bấm đúp vào `index.html`.

Trang tự chọn ngôn ngữ theo trình duyệt của người xem. Muốn gửi link đúng một ngôn ngữ, thêm `?lang=vi`, `?lang=en` hoặc `?lang=ru` vào cuối địa chỉ.

## Sửa chữ và ảnh

1. Mở `edit.html` bằng **Chrome hoặc Edge**.
2. Bấm thẳng vào chữ để sửa. Bấm **Đổi ảnh** để thay ảnh. Ảnh bìa, ảnh chân dung, ảnh địa điểm và các ảnh nền kéo được để căn khung.
3. Dùng ↑ ↓ ✕ để sắp xếp hoặc xóa mục, nút **+ Thêm…** để thêm mục.
4. Đổi VI, EN, RU ở góc trên để sửa bản dịch. Trang **không tự dịch**: chỗ nào vừa sửa ở một ngôn ngữ sẽ được tô vàng ở hai ngôn ngữ còn lại để nhắc. Nếu bản dịch cũ vẫn đúng, bấm vào chỗ đó rồi bấm ra ngoài.
5. **Thông tin khác** chứa link Facebook, tiêu đề tab và mô tả khi tìm trên Google.
6. Bấm **Lưu** (hoặc Ctrl+S). Lần đầu, chọn thư mục `thuhien-portfolio` và cho phép chỉnh sửa.

Lưu xong thì file trên máy đã đổi. Trang trên mạng chỉ đổi sau khi commit và push.

Ảnh mới được tự thu nhỏ, nén và xóa vị trí GPS. Ảnh HEIC của iPhone cần đổi sang JPG trước.

## Cập nhật CV

Nút **Tải CV (PDF)** tải file có sẵn trong `assets/cv/`, mỗi ngôn ngữ một file. CV lấy nội dung từ `content.js`, nhưng file PDF **không tự đổi** khi sửa trang: sau khi lưu, bấm đúp vào `xuat-cv.bat` để tạo lại cả ba file (cần Windows, có mạng để tải font).

Muốn xem trước, mở `cv.html`, thêm `?lang=en` hoặc `?lang=ru` để xem bản khác. Ảnh trong CV là `assets/images/cv-chan-dung.jpg`, thay bằng ảnh dọc tỉ lệ 3:4 cùng tên.

## Nguồn ảnh địa điểm

- `vladivostok.webp`: Svetlov Artem, CC0, từ Wikimedia Commons.
- `toa-nha-dvfu.webp`: cắt từ ảnh của Thu Hiền.
- `dai-hoc-ngoai-ngu.webp`, `crowne-plaza-da-nang.webp`, `sanh-crowne-plaza.webp`: ảnh được gửi để dùng cho trang này, chưa ghi nguồn.

## Các file

| File | Nội dung |
| --- | --- |
| `content.js` | Toàn bộ chữ và danh sách ảnh. Sửa tay cũng được. |
| `assets/images/` | Ảnh. `og.jpg` là ảnh hiện ra khi chia sẻ link. |
| `cv.html`, `xuat-cv.bat` | Mẫu CV khổ A4 và công cụ xuất ra PDF. |
| `assets/cv/` | CV dạng PDF để tải xuống. |
| `css/style.css` | Màu sắc và bố cục. Bảng màu nằm ở đầu file. |
| `js/main.js` | Hiển thị trang, đổi ngôn ngữ. |
| `js/editor.js`, `css/editor.css` | Chế độ chỉnh sửa. |

Phần xem trước khi chia sẻ link (thẻ `og:` trong `index.html`) là tiếng Việt cố định, cần sửa tay nếu đổi tên hoặc địa chỉ trang.
