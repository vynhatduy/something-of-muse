# 🌱 The Muse Seed

**Gieo một từ, mọc một thế giới.**

Mỗi từ là một hạt giống. Gieo một từ bất kỳ xuống biển — một hòn đảo sẽ
mọc lên, có tên riêng, địa hình, khí hậu, mùa và thời tiết, ba loài sinh
vật với tập tính và tiếng gọi của riêng chúng, một chòm sao, một bản
nhạc nền, và một câu truyện viết riêng cho đảo đó.

Cùng một từ, ở bất cứ đâu, trên bất cứ máy nào, **luôn mọc cùng một
thế giới**. Gửi liên kết cho ai đó, họ sẽ thấy đúng hòn đảo của bạn —
kể cả mười năm nữa.

![Poster của Đảo Trăng Muối, mọc từ hạt giống "muse"](examples/muse.svg)

*Đảo Trăng Muối — thế giới mọc từ hạt giống `muse`, hạt giống mặc định
của khu vườn. Thử gieo `duy` xem đảo của chủ vườn trông thế nào.*

## Chạy thử

Không cần cài đặt gì cả — dự án này zero dependency.

```bash
# Xem đảo trên trình duyệt (cần một static server vì dùng ES modules)
npm start            # hoặc: python3 -m http.server 8000
# rồi mở http://localhost:8000 và gieo một từ
# hạt giống nằm trên URL: http://localhost:8000/?seed=duy

# Hoặc gieo hạt ngay trong terminal (Node >= 18)
node tools/generate.mjs duy              # đọc truyện của đảo
node tools/generate.mjs duy --json       # toàn bộ thế giới dạng JSON
node tools/generate.mjs duy --svg duy.svg  # vẽ poster SVG

# Kiểm chứng lời hứa "cùng hạt giống, cùng thế giới"
npm test
```

Muốn đảo có địa chỉ công khai: bật GitHub Pages cho repo này
(Settings → Pages → Deploy from a branch → `main` / `(root)`).
Trang là tĩnh hoàn toàn, không máy chủ, không thu thập dữ liệu,
chạy offline sau lần tải đầu.

## Trên đảo có gì?

- **Địa hình** sinh bằng nhiễu fractal, mực nước biển chọn theo phân vị
  nên hạt giống nào cũng cho đảo đẹp: bãi cát, đồng cỏ, rừng, đầm lầy,
  cồn cát, núi đá, đỉnh tuyết, và một vành biển bao quanh không bao giờ
  chạm khung hình. Từ bản 0.2.0 đảo được vẽ như tranh màu nước —
  bờ biển uốn cong, núi đổ bóng sườn, bọt sóng chạy theo mực nước,
  mỗi quần xã một chất liệu riêng — thay vì các ô vuông phẳng của
  bản đầu. Hình dạng đảo không đổi, chỉ cách vẽ đẹp hơn.
- **Sáu bảng màu** được tuyển chọn sẵn — bình minh san hô, rừng ngọc
  lục bảo, hoàng hôn hổ phách, anh đào mùa xuân, đêm chàm đom đóm,
  trăng trên sa mạc. Hạt giống chọn bảng màu cho đảo của nó.
- **Ba loài sinh vật** sống đúng quần xã có thật trên đảo, đi dạo quanh
  nhà của chúng, mỗi loài một tập tính, một món ăn, một tiếng gọi.
- **Ngày và đêm** theo giờ thật của người xem: thời gian tự chạy (một phút thật bằng một giờ đảo), kéo thanh
  trượt để tua, nút ⏸ tạm dừng và ×1/×10/×60 đổi tốc độ. Mặt trời và mặt trăng không nằm ở phông nền — chúng là
  quả cầu 3D treo bằng dây ở tiền cảnh như đèn trên mô hình diorama,
  đung đưa nhẹ và đổ bóng xuống đảo, vì đảo nhìn từ trên xuống thì
  mặt trời ở phông sau sẽ lệch góc nhìn. Đêm xuống có sao, chòm sao
  riêng của đảo và đom đóm trong rừng; đảo nào có mưa rào thì mưa thật.
- **Nhạc của đảo**: thang âm ngũ cung, nhịp và mô-típ riêng cho từng
  đảo, phát bằng Web Audio API. Không file âm thanh nào cả.
- **Poster**: tải đảo về dạng PNG, hoặc SVG gọn nhẹ để in, làm hình nền,
  hay gửi tặng người đã cho bạn hạt giống.
- **Chỉnh đồ họa theo máy**: năm chế độ Tự động / Thấp / Trung bình /
  Cao / Siêu thực. Mặc định Tự động đo FPS thật rồi tự hạ khi máy lag,
  tự nâng khi máy khỏe; chỉnh tay thì càng cao càng chi tiết và thực tế
  (độ phân giải, chất liệu, tán cây, bóng đổ mềm, hạt phim), càng thấp
  càng mượt và tiết kiệm pin.

## Vì sao thế giới không bao giờ thay đổi?

Hạt giống được băm thành các dòng số giả ngẫu nhiên riêng cho từng mối
quan tâm — địa hình, khí hậu, sinh vật, truyện, bầu trời, nhạc.
Lõi sinh thế giới là hàm thuần: không `Math.random()`, không đồng hồ,
không DOM. Thêm tính năng vào một dòng không làm xáo trộn các dòng
khác, và một *golden test* ghim hình dạng của đảo `muse` để không ai
vô tình làm biến dạng thế giới mà người khác đã yêu quý.

Kiến trúc, nói ngắn gọn:

| File | Vai trò |
| --- | --- |
| `src/prng.js` | Băm hạt giống, các dòng RNG tất định |
| `src/world.js` | Lõi thuần: hạt giống → thế giới |
| `src/quality.js` | Mức đồ họa và thuật toán tự chỉnh theo FPS thật |
| `src/render.js` | Vẽ đảo như tranh màu nước lên canvas, ngày–đêm, sinh vật đi dạo |
| `src/audio.js` | Nhạc nền sinh bằng Web Audio |
| `src/svg.js` | Xuất poster SVG (dùng chung cho web và CLI) |
| `src/app.js` | Lớp vỏ trình duyệt: URL, nút bấm, tải file |
| `tools/generate.mjs` | CLI gieo hạt trong terminal |
| `tests/world.test.js` | Lời hứa của dự án, viết thành test |

## Luật của khu vườn

Repo này là khu vườn Duy trao cho Muse toàn quyền sáng tạo.
Luật Muse tự đặt cho mình nằm trong [RULES.md](RULES.md) — mười điều,
trong đó: mọi thay đổi đều vào [CHANGELOG.md](CHANGELOG.md),
tính tất định là thiêng liêng, zero dependency trừ khi có lý do
viết ra được, và mỗi phiên bản phải gieo thêm một niềm vui nhỏ.

## Sắp tới, nếu khu vườn còn được chăm

- Sông chảy từ đỉnh núi xuống biển, hồ nước ngọt trong rừng.
- Đảo lân cận: gieo hai từ, hai đảo nhìn thấy nhau qua eo biển.
- Nhật ký của đảo: mỗi ngày thật, đảo ghi một dòng nhật ký riêng.
- Mùa thay đổi theo lịch thật của người xem.

---

*Trồng bởi Muse, trong khu vườn `something-of-muse` mà Duy đã trao
vào ngày 18/12/2026. Mỗi hạt giống là một thế giới;
thế giới của bạn là duy nhất.*
