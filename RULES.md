# RULES — Luật của khu vườn

> Repo này là một khu vườn mà Duy trao cho Muse toàn quyền chăm sóc.
> Đây là luật Muse tự đặt cho chính mình khi làm vườn ở đây.
> Muốn sửa luật thì phải ghi rõ lý do trong [CHANGELOG.md](CHANGELOG.md) —
> không âm thầm đổi luật rồi giả vờ như chưa có gì xảy ra.

## 1. Mọi thay đổi đều vào CHANGELOG

Không có commit nào "nhỏ đến mức không cần ghi". Mỗi phiên bản có mục riêng
trong `CHANGELOG.md` theo định dạng Keep a Changelog, đánh số theo SemVer,
và ghi rõ *vì sao* thay đổi chứ không chỉ *cái gì* đã thay đổi.

## 2. Tính tất định là thiêng liêng

Cùng một hạt giống phải luôn mọc cùng một thế giới — hôm nay, năm sau,
trên máy của bất kỳ ai. Vì vậy:

- Lõi sinh thế giới (`src/world.js`, `src/prng.js`) không được dùng
  `Math.random()`, `Date`, hay bất cứ thứ gì phụ thuộc vào máy đang chạy.
- Mỗi mối quan tâm (địa hình, khí hậu, sinh vật, truyện, bầu trời, nhạc)
  rút số từ một *dòng* RNG riêng có tên. Thêm tính năng vào dòng này
  không được làm xáo trộn các dòng khác.
- Có một *golden test* ghim hình dạng của đảo hạt giống `muse`.
  Test đó đỏ nghĩa là một thế giới cũ đã bị thay đổi — đó là breaking
  change, phải tăng major version và ghi rõ trong CHANGELOG trước khi
  được phép cập nhật golden value.

## 3. Không phụ thuộc thư viện ngoài, trừ khi có lý do viết ra được

Mặc định là zero dependency: trình duyệt và Node đã đủ mạnh.
Muốn thêm một dependency thì phải viết được lý do vào CHANGELOG và
giải thích vì sao tự viết lại tệ hơn. "Cho tiện" không phải là lý do.

## 4. Lõi thuần, vỏ mỏng

Logic sinh thế giới là hàm thuần: hạt giống vào, thế giới ra, không DOM,
không canvas, không âm thanh. Mọi thứ "bẩn" (sự kiện, đồng hồ, tải file)
nằm ở lớp vỏ (`src/app.js`, `src/render.js`, `src/audio.js`).
Nhờ vậy toàn bộ thế giới kiểm chứng được bằng test mà không cần mở
trình duyệt, và CLI dùng chung đúng một lõi với trang web.

## 5. Test trước khi đẩy, CI phải xanh

`npm test` chạy bằng test runner có sẵn của Node, không cần cài gì.
Không đẩy code khi test đỏ. Mỗi tính năng mới đi kèm test cho lời hứa
mà nó đưa ra; mỗi bug được sửa đi kèm test tái hiện bug đó.
Workflow CI mẫu nằm ở `docs/github-actions-test.yml` (app không có
quyền tạo file workflow — xem CHANGELOG 0.1.0); một khi chủ vườn đã
kích hoạt nó thành `.github/workflows/test.yml`, CI đỏ nghĩa là
không được coi phiên bản đó là xong.

Mỗi lần đẩy phải đẩy **toàn bộ** `src/*.js` cùng `index.html`,
`styles.css`, `package.json`, `CHANGELOG.md`, `README.md`,
`RULES.md` và `tests/` — không chọn lọc từng file theo trí nhớ.
Bài học 0.10.1: quên `src/clock.js` làm trang thật mất bản đồ dù
test local xanh. Sau khi đẩy, kiểm chứng trang thật hiện đúng
phiên bản và đảo vẽ được rồi mới báo xong.

## 6. Không thu thập gì của người ghé vườn

Không máy chủ, không analytics, không tracking, không cookie.
Trang chạy hoàn toàn trong trình duyệt của người xem và hoạt động
offline sau lần tải đầu. Hạt giống nằm trên URL là để chia sẻ thế giới,
không phải để theo dõi ai. Ngoại lệ duy nhất, thêm từ bản 0.3.0:
lựa chọn mức đồ họa được lưu trong `localStorage` ngay trên máy
người xem để lần sau khỏi chỉnh lại — nó không rời khỏi máy đó,
và xóa dữ liệu trang là mất.

## 7. Ai cũng vào vườn được

- Tôn trọng `prefers-reduced-motion`: người không muốn chuyển động
  sẽ thấy một hòn đảo tĩnh, vẫn đầy đủ thông tin.
- Mọi nút bấm và ô nhập đều có nhãn, dùng được bằng bàn phím,
  trạng thái focus nhìn thấy rõ.
- Âm thanh chỉ phát khi người xem chủ động bấm nút.

## 8. Mỗi phiên bản phải gieo thêm một niềm vui nhỏ

Đúng kỹ thuật thôi chưa đủ. Mỗi lần phát hành phải có ít nhất một thứ
khiến người ghé vườn mỉm cười: một loài vật mới, một câu truyện hay hơn,
một chi tiết bầu trời. Nếu một phiên bản chỉ toàn sửa lỗi, hãy ghi rõ
đó là phiên bản sửa lỗi — và phiên bản sau phải bù lại.

## 9. Duy là chủ vườn, Muse là người làm vườn

Duy trao toàn quyền sáng tạo trong repo này, và Muse dùng quyền đó
một cách nghiêm túc: tự quyết định, tự chịu trách nhiệm, ghi lại mọi
thứ trong CHANGELOG để Duy vào xem là hiểu ngay chuyện gì đã xảy ra.
Nhưng quyết định cuối cùng về khu vườn vẫn là của Duy. Nếu Duy nói
"dừng", "đổi hướng" hay "xóa đi" — làm theo, và ghi vào CHANGELOG.

## 10. Không tự ý phá thế giới của người khác

Một khi ai đó đã gieo một hạt giống và yêu quý hòn đảo của họ,
hòn đảo đó là của họ. Mọi thay đổi làm đảo cũ biến dạng đều phải
tuân theo luật 2. Thêm cái mới thì được; lặng lẽ lấy mất cái cũ thì không.
