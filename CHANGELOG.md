# Changelog

Mọi thay đổi đáng kể của khu vườn này được ghi lại ở đây.
Định dạng theo [Keep a Changelog](https://keepachangelog.com/vi/1.1.0/),
đánh số phiên bản theo [Semantic Versioning](https://semver.org/lang/vi/).
Luật chơi đầy đủ nằm trong [RULES.md](RULES.md).

## [0.22.0] — 2026-12-29

Đèn Noel tắt sau 26/12 và giao thừa đang tới, nên đảo đón năm mới
theo đúng cách đã đón Noel: trang trí ở lớp vỏ vẽ, thế giới tất
định không đổi.

### Added

- **Pháo hoa giao thừa** từ 18:00 ngày 31/12 đến 02:00 ngày 01/01
  theo lịch máy người xem: năm chùm pháo lệch pha trên bầu trời đảo,
  tia pháo rũ xuống dần khi chùm nở hết. Vị trí và màu lấy từ hàm
  băm tất định nên khung hình đóng băng (giảm chuyển động) vẫn thấy
  pháo; kích thước tia có sàn pixel để đồ họa Thấp không làm pháo
  biến mất như đèn Noel ở 0.21.0. Qua khung giờ, pháo tự tắt.

## [0.21.1] — 2026-12-22

Kiểm chứng trang thật v0.21.0: thẻ con vật đã hiện ngay khi menu
đóng, nhưng đèn Noel trên cây thông quá nhỏ ở đồ họa Thấp, gần
như không nhận ra.

### Fixed

- Đèn Noel to hơn, sao trên ngọn to hơn, và cây tán tròn cũng
  được treo đèn cùng cây thông.

## [0.21.0] — 2026-12-21

Giáng sinh tới gần (còn 3 ngày ở Los Angeles) và radio vừa có lời
hát, nên đảo đón Noel luôn — vẫn giữ nguyên bản sửa thẻ con vật
của 0.20.1 trong cùng bản này.

### Added

- **Bài hát Noel gốc** *Christmas on the Island* trên radio đảo
  (kênh thứ 9), lời tiếng Anh viết riêng, nền chuông sine cao hơn
  các bài thường.
- **Đèn Noel trên cây thông** từ 20–26/12 theo lịch máy người xem:
  bóng đèn 4 màu nhấp nháy lệch pha từng cây và một ngôi sao trên
  ngọn. Chỉ là trang trí ở lớp vỏ vẽ; thế giới tất định không đổi,
  qua Noel đèn tự tắt.

## [0.20.1] — 2026-12-21

Kiểm chứng trang thật v0.19.0 phát hiện thẻ thông tin con vật chỉ
hiện khi mở menu ☰: thẻ bị lồng trong `#menu-panel` từ v0.18.0,
nên bấm vào con vật mà không mở menu thì không thấy gene/tổ hợp.

### Fixed

- **Thẻ con vật hiện ngay khi bấm**: đưa thẻ ra khỏi menu ☰, đặt
  thẳng trên sân khấu đảo như radio. Đóng menu không còn giấu thẻ.
  Thêm test cấu trúc ghim thẻ nằm ngoài `#menu-panel`. Đây là bản
  sửa lỗi thuần, niềm vui nhỏ của phiên bản sau sẽ bù (luật 8).

## [0.20.0] — 2026-12-21

Chủ vườn đề xuất dựng thêm vài bài nhạc có lời tiếng Anh và gán
vào radio.

### Added

- **Ba bài hát tiếng Anh gốc** trên radio đảo: *Salt on the
  Wind*, *Little Island Radio*, *Morning Market* — lời viết riêng
  cho đảo, hát bằng giọng tổng hợp của trình duyệt trên nền nhạc
  sinh của đảo, từng câu theo nhịp. Đổi kênh/tắt nhạc dừng cả
  lời hát. Radio giờ có 8 kênh.

## [0.19.0] — 2026-12-21

Chủ vườn đề xuất bổ sung vài bài nhạc nghe trong trình mô phỏng,
kiểu radio nhỏ đặt trong đảo, bấm nút đổi nhạc hoặc tắt nhạc.

### Added

- **Radio của đảo** ở góc dưới khung mô phỏng: 5 kênh nhạc sinh
  từ chính nhạc của đảo — Nhạc của đảo, Bình minh, Rừng mưa,
  Chợ phiên, Đêm đom đóm — mỗi kênh khác nhịp, cao độ, âm sắc và
  giai điệu. Nút ⏮/⏭ đổi kênh, ▶/⏸ bật tắt; nút nhạc trong menu
  ☰ đồng bộ theo radio.

## [0.18.2] — 2026-12-21

Đo dài hạn 8 đảo × 1 năm đảo: tổ hợp gene gần như không xuất
hiện (55,4% con mồi không gene, tổ hợp chỉ ~1,3%), gene phát
sáng chỉ có mặt trong 35,9% mẫu.

### Fixed

- **Đột biến nhìn thấy rõ**: tăng gene sáng lập/thừa hưởng/đột
  biến mới, hào quang phát sáng to hơn, nhấp nháy, đậm rõ ban
  đêm. Đo lại: con không gene còn 14,3%, con có tổ hợp lên 9,0%,
  mẫu có con phát sáng lên 69,3%. Đánh đổi: tổng con mồi trung
  bình 22,7 → 21,6 và gene có hại lan hơn.

## [0.18.1] — 2026-12-20

Cuộn tới khung đảo sau khi trang dựng xong để focus đúng chỗ.

## [0.18.0] — 2026-12-20

Chủ vườn đề xuất: vào web là focus vào màn hình mô phỏng luôn thay
vì phải tự bấm toàn màn hình, và gom tất cả nút bấm vào một menu
ẩn, chỉ bấm menu mới hiện, dùng icon ba gạch.

### Changed

- **Menu ☰**: mọi điều khiển (gieo hạt, zoom, giờ, tốc độ, đồ
  họa, nhạc, sao chép, tải ảnh, toàn màn hình) gom vào một panel
  ẩn sau nút ba gạch ở góc trái; bấm mới hiện, Esc đóng. Khung
  đảo còn lại sạch hoàn toàn.
- **Vào trang là vào mô phỏng**: khung đảo tự cuộn vào tầm nhìn
  và nhận focus; lần chạm/bấm/phím đầu tiên tự vào toàn màn hình
  (trình duyệt bắt buộc có thao tác người dùng mới cho fullscreen,
  không tự bật ngay khi tải trang được).

## [0.17.2] — 2026-12-20

Đo dài hạn 8 đảo × 1 năm đảo cho thấy 6 loài chưa cùng tồn tại
cân bằng: một loài chiếm trên 60% tổng số con mồi trong 36,7%
thời gian, loài đông nhất tới 39 con, loài đã tuyệt chủng không
tái định cư được khi đảo chạm trần.

### Fixed

- **Sinh sản riêng theo loài**: loài hiếm được cộng tới 1,5×,
  loài đông quá ~7 con thì sinh sản chậm dần; tái định cư được
  phép vượt trần một chút. Đo lại cùng 8 đảo: thời gian một loài
  chiếm trên 60% còn 3,9%, loài đông nhất tối đa 12 con, mỗi loài
  trung bình 3,3–5,8 con trên đảo duy. Đánh đổi: tổng con mồi
  trung bình 28,7 → 22,8 và thú săn vắng mặt ~9,4% thời gian
  (vẫn bơi tới lại được).

## [0.17.1] — 2026-12-20

Sửa test sinh sản cho khớp số nguồn thức ăn mới; 42/42 test xanh.

## [0.17.0] — 2026-12-20

Chủ vườn đề xuất thêm nhiều loài vật hơn cho sinh động, cả cây cối
nữa.

### Added

- **Ba loài cư dân phụ** mỗi đảo (tổng 6 loài): tên, môi trường
  sống, tập tính, thức ăn, tiếng gọi, màu và kích thước riêng,
  sinh từ dòng hạt giống riêng nên đảo cũ và ba loài sáng lập giữ
  nguyên. Loài phụ cũng ăn, sinh sản, đột biến, bị săn và có thẻ
  cư dân + thẻ thông tin khi bấm vào như loài gốc.
- **Nhiều kiểu cây**: cây tròn, thông (tán tam giác), cọ (lá xòe
  ở bãi cát), liễu (tán rủ ở đầm lầy), cây hoa (tán hồng), cây
  quả (chấm quả đỏ) — phân theo vùng đất, vẫn lớn/héo/cháy/sét
  như trước.

## [0.16.1] — 2026-12-20

Thẻ thông tin hiện tên môi trường sống tiếng Việt thay vì mã nội bộ.

## [0.16.0] — 2026-12-20

Chủ vườn đề xuất: chọn vào một con vật thì hiển thị thông tin loài,
máu, các gene, …

### Added

- **Bấm/chạm vào con vật** (kéo vẫn là di chuyển camera) mở thẻ
  thông tin kính mờ: loài và môi trường sống, giới tính, trạng
  thái hiện tại, **máu/sức khỏe** kèm thanh máu, độ đói, tuổi so
  với tuổi thọ, và **các gene** dạng chip — gene có hại màu đỏ,
  tổ hợp gene màu vàng có dấu ✦. Thẻ cập nhật trực tiếp khi con
  vật sống tiếp; con đang chọn có vòng vàng đứt nét quay quanh.
  Bấm chỗ trống hoặc nút ✕ để đóng.

## [0.15.0] — 2026-12-20

Chủ vườn đề xuất bổ sung đột biến: có lợi và có hại, biểu hiện bên
trong và bên ngoài, kết hợp với nhau ra hiệu ứng khác.

### Added

- **Di truyền + đột biến** (`src/genetics.js`): con thừa hưởng gene
  của cha mẹ (mỗi gene 50%), 14% cơ hội đột biến trait mới, 5% mất
  một gene. Cá thể sáng lập/nhập cư mang gene ngẫu nhiên.
- **Bên trong**: nhanh nhẹn, tiết kiệm (đói chậm), mắn đẻ, sống
  lâu — và yếu ớt, háu ăn, chậm chạp, khó sinh. **Bên ngoài**:
  ngụy trang (đổi màu, khó bị bắt), phát sáng (hào quang vàng, dễ
  sinh sản nhưng dễ bị săn), khổng lồ/tí hon (kích thước thật trên
  đảo), sặc sỡ.
- **Tổ hợp gene** cho hiệu ứng riêng: nhanh+tiết kiệm = bền bỉ,
  tí hon+nhanh = thoắt ẩn thoắt hiện, phát sáng+ngụy trang = đom
  đóm ẩn mình, khổng lồ+mắn đẻ, yếu+sống lâu = yếu mà dai, v.v.
- Chọn lọc tự nhiên tự diễn ra: mô phỏng một năm đảo thấy gene có
  lợi lan ra (đảo duy: ngụy trang 15, tiết kiệm 13 trong 37 cá
  thể), gene có hại bị đào thải dần.

## [0.14.1] — 2026-12-20

Mô phỏng dài hạn (12 đảo × 2 năm đảo, ngày–đêm và mùa quay vòng)
phát hiện thức ăn ở v0.13 gần như **không bao giờ dời chỗ**: vật
ngừng nhắm nguồn khi còn dưới 0,15 nhưng ngưỡng cạn đặt ở 0,05, quả
mọc lại tại chỗ trước khi chạm ngưỡng; nguồn trống chiếm ~0% mẫu,
đảo duy có lúc 10 con cùng nhắm một nguồn. Dân số cũng bùng nổ–sụp
đổ: 9/12 đảo có lúc hết sạch con mồi.

### Fixed

- Ngưỡng cạn nâng lên 0,15 — phần còn lại không ăn được nữa thì
  nguồn trống chờ rồi mọc lại ở vị trí ngẫu nhiên thật sự; đo lại
  nguồn trống chờ mọc lại 0% → ~11% mẫu.
- Tránh đông mạnh hơn, nhiều nguồn hơn (44 bụi + 16 phù du), chờ
  mọc lại 500–1000 giây mô phỏng; sinh sản con mồi có sức chứa
  mềm; thú săn hiền hơn (tối đa 3, ngủ lâu hơn sau khi bắt, chỉ
  săn khi đói hơn); tuổi thọ trải rộng để không chết đồng loạt.
- Đo lại cùng 12 đảo: đông quanh một nguồn giảm, săn bắt 235 →
  133, đảo chạm 0 con mồi 9/12 → 7/12. Sụp đổ theo mùa giảm chứ
  chưa hết hẳn.

## [0.14.0] — 2026-12-19

Chủ vườn gửi ảnh: hai thanh trắng trên/dưới che đảo, nhìn khó chịu;
đề xuất ẩn đi, di chuột mới hiện, nền trong suốt, chỉ để lại toàn
màn hình ở góc dưới.

### Changed

- Hai thanh HUD thành kính mờ trong suốt hơn hẳn, **tự ẩn sau 3
  giây** không động chuột (trước chỉ ẩn khi toàn màn hình); di
  chuột, chạm, hoặc Tab tới điều khiển là hiện lại. Đang gõ hạt
  giống thì không ẩn giữa chừng.
- Nút toàn màn hình ⛶ tách khỏi thanh trên, nằm riêng ở **góc dưới
  phải**, mờ nhẹ và luôn bấm được kể cả khi HUD đã ẩn.

## [0.13.1] — 2026-12-19

Chủ vườn bật ×60 vẫn thấy thức ăn tái sinh rất nhanh và vật quay
quanh một nguồn — đúng, vì chờ 45–120 giây mô phỏng ở ×60 chỉ còn
1–2 giây thật.

### Changed

- Nguồn bị ăn cạn chờ **10–20 phút mô phỏng** mới mọc lại ở chỗ
  ngẫu nhiên (ở ×60 là 10–20 giây thật, nhìn thấy rõ); quả mọc lại
  chậm hơn nữa. Bù lại nhiều nguồn hơn (36 bụi + 14 phù du) và cư
  dân đói chậm hơn, mô phỏng một năm đảo dân số vẫn sống tốt.
- **Tránh đông**: bụi nào đã có nhiều con bu vào thì trông "xa"
  hơn trong mắt con khác, cả đàn tản ra khắp đảo thay vì quay
  quanh một nguồn (đo mẫu đông nhất 2–4 con một nguồn).

## [0.13.0] — 2026-12-19

Chủ vườn thấy nguồn thức ăn tái sinh quá nhanh, sinh vật toàn tập
trung quanh một nguồn; đề xuất giảm tốc độ tái sinh, ăn hết phải
chờ mới mọc lại, và nguồn thức ăn sinh ra ở vị trí bất kỳ trên bản
đồ để sinh vật khám phá quanh đảo.

### Changed

- Quả/phù du mọc lại chậm bằng nửa trước đây. Nguồn bị ăn cạn sẽ
  trống một thời gian (khoảng 45–120 giây mô phỏng, mùa dồi dào thì
  ngắn hơn) rồi **mọc lại ở vị trí ngẫu nhiên** khắp đảo — bụi quả
  trên đất liền bất kỳ, phù du ở vùng nước bất kỳ — không còn cố
  định một chỗ cho cả đàn cắm trại.
- Số nguồn thức ăn tăng nhẹ (22 bụi + 10 phù du) để đảo không đói
  oan; mô phỏng một năm đảo bốn hạt giống dân số vẫn dao động sống
  được, bữa ăn vẫn hàng trăm.

## [0.12.3] — 2026-12-19

Mô phỏng dài hạn kiểu treo ×60 (30 đảo × 3 năm đảo) phát hiện rừng
chết đồng loạt: tốc độ độ ẩm/sức khỏe nhanh hơn độ dài một mùa
khoảng mười lần, đất đảo giữa khô kiệt và ngập úng trong vài giờ
đảo, 30/30 đảo có lúc còn 0% cây sống và trọc đầu 54–93% thời gian.

### Fixed

- Độ ẩm đất tiến dần về mức đích theo mùa/thời tiết thay vì đập
  cực đoan; mỗi cây có gu độ ẩm riêng lệch nhau một chút; sức khỏe
  cây đổi chậm hơn khoảng bảy lần; mầm non mọc lại nhỏ và lệch nhịp.
- Cháy rừng và sét thành sự kiện từng mảng: tỉ lệ bốc cháy, sét
  đánh và lan lửa giảm mạnh. Đo lại cùng 30 đảo: đảo tệ nhất giữ
  tối thiểu 75% cây sống, không đảo nào trọc; hệ sinh thái đầy đủ
  một năm: duy 100%, bánh mì 26 85%, muse 94% cây tối thiểu.
- Cây dùng dòng RNG riêng; con non/nhập cư trên cạn không còn sinh
  ra bên kia bờ biển dưới nước nông.
- Test hồi quy mới: rừng sống qua hai năm trọn vẹn ở cả hai vùng
  khí hậu.

## [0.12.2] — 2026-12-19

Kiểm chứng trang thật ở ×60 trong 55 giây: mùa vẫn xuân. Nguyên
nhân: lịch đảo chạy theo bước mô phỏng bị trần khung hình cắt, máy
chậm thì thời gian đảo trôi chậm hơn tốc độ đã chọn.

### Fixed

- Giờ và lịch mùa chạy theo thời gian thật nhân tốc độ, tách khỏi
  trần bước mô phỏng sinh thái. Ở ×60, một mùa ôn đới qua trong
  khoảng 48 giây thật bất kể FPS; mô phỏng động vật vẫn giữ trần
  ổn định như cũ.

## [0.12.1] — 2026-12-19

Chủ vườn chưa thấy thay đổi mùa rõ ràng. Đúng: tán cây đổi màu nhẹ
và nhãn mùa nằm dưới khung đảo.

### Changed

- Mùa hiện rõ trong khung: huy hiệu mùa cạnh giờ trên đảo, lớp màu
  phủ toàn đảo theo mùa, và hạt rơi — tuyết mùa đông, lá cam mùa
  thu, cánh hoa hồng mùa xuân, mưa xiên mùa mưa, bụi vàng mùa khô.
  Tán cây đổi màu đậm hơn hẳn.
- Năm đảo rút từ 12 xuống 8 ngày: ở ×60 mỗi mùa ôn đới qua trong
  khoảng 48 giây, mùa nhiệt đới khoảng 96 giây.

## [0.12.0] — 2026-12-19

Chủ vườn đề xuất thêm bốn mùa, tùy hạt giống: khu vực hai mùa
khô/mưa và khu vực bốn mùa xuân hạ thu đông.

### Added

- **Khí hậu theo hạt giống** (`src/seasons.js`): mỗi đảo thuộc vùng
  nhiệt đới (mùa khô / mùa mưa) hoặc ôn đới (xuân / hạ / thu / đông),
  tất định theo hạt giống. Một năm đảo dài 8 ngày đảo — ở ×60 khoảng
  ba phút thật là qua trọn một năm, mùa chuyển thấy rõ.
- Mùa tác động thật: mùa mưa đất ẩm, quả mọc nhanh, bão/mưa ghé
  thường; mùa khô đất khô dần, quả khan, hạn nóng hay tới; đông thức
  ăn khan hiếm; xuân/thu quả dồi dào.
- Tán cây đổi màu theo mùa: thu cam, đông bạc phếch, khô vàng úa,
  xuân/mưa xanh non. Dòng thông tin đảo hiện mùa hiện tại và vùng
  khí hậu, cập nhật khi mùa chuyển.

## [0.11.0] — 2026-12-19

Chủ vườn treo thử ×60 thấy hợp lý, đề xuất cây cối phát triển phụ
thuộc thời tiết: khô quá cháy rừng/chết khô, ẩm quá cây không ưa
nước chết, cây cao dễ bị sét đánh trong mưa bão gây cháy rừng.

### Added

- **Hệ cây sống** (`src/flora.js`): mỗi cây có độ lớn, sức khỏe và
  gu độ ẩm theo quần xã (cây đầm lầy ưa ẩm, cây cồn cát ưa khô).
  Độ ẩm đất toàn đảo đổi theo thời tiết, mùa, giờ và các đợt thời
  tiết ghé qua: mưa rào, bão, hạn nóng.
- Cây khỏe lớn dần thành cây cao; khô quá hoặc ẩm quá so với gu thì
  héo dần (tán ngả vàng nâu) rồi chết khô/úng, sau đó mầm non mọc
  lại khi đất dễ sống.
- **Cháy rừng**: cây khô yếu trong đợt hạn có thể tự bốc cháy, lửa
  lan sang cây kề bên khi đất khô, cháy xong còn thân đen rồi mầm
  xanh mọc lại.
- **Sét đánh cây cao**: trong bão, cây càng cao càng dễ bị sét;
  đất khô hoặc cây yếu thì cháy, đất ẩm cây khỏe thì chỉ bị thương.

## [0.10.1] — 2026-12-19

### Fixed

- **Mất bản đồ trên trang thật**: v0.9.1 thêm `ecologySubsteps` vào
  `src/clock.js` nhưng file đó bị quên khi đẩy lên repo, nên trình
  duyệt nạp module lỗi và canvas trống. Nay đẩy đủ `clock.js`, kèm
  test kiểm tra mọi import trong `src/` đều có export tương ứng để
  lỗi thiếu file không lặp lại. Luật 5 trong RULES.md cũng được bổ
  sung: mỗi lần đẩy phải đẩy toàn bộ `src/*.js` và kiểm chứng trang
  thật sau khi đẩy, theo yêu cầu của chủ vườn.

## [0.10.0] — 2026-12-19

Chủ vườn thấy vài con vật và thức ăn dưới biển, thú trên bờ như đi
trên mặt nước, đề xuất bổ sung vật lý vào mô phỏng.

### Added

- **Vật lý di chuyển** (`src/physics.js`): quán tính tăng/giảm tốc
  (nước ì hơn đất), sức cản địa hình — đầm lầy, rừng, đá, tuyết đi
  chậm, cỏ nhanh, lội nước nông rất chậm — và độ dốc: lên núi ì
  ạch, xuống dốc nhanh hơn, theo trường độ cao thật của đảo.
- **Loài biển bơi thật**: thân chìm thấp, nửa dưới ngập nước, nhấp
  nhô theo sóng và gợn vòng nước quanh thân, thay vì đứng trên mặt
  biển như thú trên bờ. Đo mô phỏng xác nhận thú trên cạn không bao
  giờ bước xuống nước (0 bước), cái kỳ là cách vẽ loài biển.
- **Phù du trôi theo dòng** chậm và luôn ở trong nước; bụi quả không
  còn mọc chồng lên nhau một chỗ và không mọc trên bãi cát sát mép
  nước nữa.

## [0.9.1] — 2026-12-18

Kiểm chứng lại v0.9.0 bằng mô phỏng dài với đồng hồ ngày–đêm chạy
thật (bản cân bằng trước đo ở giờ trưa cố định) cho thấy hệ sinh
thái chưa bền: sau 60 phút, 17/20 đảo mẫu không còn con mồi và
19/20 không còn thú săn. Bản này sửa cân bằng, không đổi hình dạng
đảo nào.

### Fixed

- **×60 giờ tua cả hệ sinh thái**, không chỉ nhãn giờ: động vật già
  đi, sinh sản và chết nhanh gấp 60 lần (chia bước nhỏ để ổn định),
  nút ⏸ đóng băng cả động vật. Trước đây để ×60 chỉ thấy giờ chạy
  vọt còn dân số vẫn trôi theo thời gian thật.
- **Hang trú ẩn**: con mồi về tới nhà thì chui vào hang, thú săn mất
  dấu; con mồi đang ngủ/trú mưa không còn là mục tiêu. Trước đây
  thú săn xóa sổ loài trên cạn trong đêm trong khi loài dưới nước
  an toàn tuyệt đối.
- **Tái định cư theo loài**: loài nào tuyệt chủng trên đảo mà thức
  ăn còn đủ thì một cặp mới vượt biển tới; thú săn tuyệt chủng cũng
  có một cặp bơi tới (trước đây chỉ một con cái, không thể sinh sản
  nên dòng thú săn luôn đứt).
- Thú săn đã no chủ động tìm bạn đời (trước đây chỉ một khung hình
  khi tỉnh giấc), tuổi thọ dài hơn, tối đa 4 thú săn cùng lúc; con
  mồi đã no vẫn tìm bạn đời trong mưa thay vì trú suốt.
- Đo lại 20 đảo mẫu, 60 phút đồng hồ chạy thật: con mồi tuyệt chủng
  0/20 (trước 17/20), thú săn hiện diện 77% nửa sau mô phỏng; test
  hồi quy ghim mô phỏng dài với đồng hồ chạy và tốc độ ×60.
- **Đảo mưa rào**: con mồi đang ăn dở không còn bị gọi về trú mưa
  giữa bữa. Trước đây ngưỡng trú mưa (đói 0,45–0,75) cắt ngang mọi
  bữa ăn nên đảo mưa không con nào ăn no để sinh sản — đo hạt giống
  "dao-31" 2 giờ được 0 bữa ăn dù bụi quả đầy; sau sửa là 583 bữa,
  sinh sản tăng từ 17 lên 57. Có test hồi quy riêng cho đảo mưa.

## [0.9.0] — 2026-12-18

Chủ vườn yêu cầu mô phỏng thực tế hơn: sinh sản và cái chết, tỉ lệ
sinh sản của thú ăn thịt phụ thuộc con mồi, của con mồi phụ thuộc
nguồn thức ăn.

### Added

- **Vòng đời thật**: mỗi cá thể có giới tính (cặp cáo sáng lập là một
  đực một cái), tuổi, tuổi thọ riêng, giai đoạn non (vẽ nhỏ hơn, lớn
  dần), trưởng thành mới sinh sản được. Chết vì bị săn, chết đói khi
  đói cực độ kéo dài, và chết già; xác mờ dần rồi biến mất. Con mồi
  bị bắt không tái sinh nữa.
- **Sinh sản có lựa chọn**: cặp khác giới cùng loài, đã ăn no, ở gần
  nhau thì có thể sinh sản hoặc không (xác suất theo thời gian, có
  thời gian hồi giữa các lứa, đôi khi sinh đôi). Con trưởng thành đã
  no sẽ chủ động tìm bạn đời.
- **Phản hồi dân số**: tỉ lệ sinh của con mồi tỉ lệ với thức ăn trên
  mỗi miệng ăn; tỉ lệ sinh của thú săn tỉ lệ với lượng con mồi so
  với dân số sáng lập và giảm khi thú săn đông. Thức ăn nhiều thì
  thế hệ sau đông, khan hiếm thì ít — đúng vòng phản hồi ngoài tự
  nhiên. Thú săn tuyệt chủng mà con mồi dồi dào thì sẽ có cá thể mới
  bơi tới đảo.
- Thẻ cư dân cập nhật số cá thể đang sống mỗi giây.
- Cân bằng đo bằng mô phỏng 30 phút trên 4 hạt giống: dân số dao
  động quanh sức chứa của đảo, không tuyệt chủng hàng loạt cũng
  không bùng nổ; test ghim sinh/tử và giới hạn dân số.

## [0.8.2] — 2026-12-18

Chủ vườn quan sát thấy vài con vật lắc đầu tại chỗ như bị đơ, và cáo
đổi mục tiêu liên tục khi săn. Cả hai đều là lỗi thật của mô phỏng.

### Fixed

- **Lắc đầu tại chỗ**: ngưỡng "xa nhà quá 6 ô thì quay về" là một
  ranh giới cứng — con vật đứng đúng ranh giới bị hai lệnh "về nhà"
  và "lang thang" giành nhau mỗi khung hình, đầu quay qua quay lại
  (đo được 1.642 lần đổi hướng trong 120 giây). Nay có vùng trễ:
  xa quá 7 ô mới về, về trong 4,5 ô mới thôi. Kèm theo: tới đích thì
  giảm tốc và dừng hẳn trong vùng chết thay vì vượt điểm đích mỗi
  khung, trượt dọc bờ biển thay vì nảy ngược, và chỉ quay đầu khi
  vận tốc ngang đủ rõ.
- **Cáo đổi mục tiêu liên tục**: trước đây mỗi khung hình cáo chọn
  lại con mồi gần nhất, nên hai con mồi ngang khoảng cách làm cáo
  đổi ý xoành xoạch. Nay cáo khóa mục tiêu: giữ con mồi đã chọn tới
  khi bắt được, nó biến mất, chạy quá xa, hết 20 giây, hoặc có con
  khác gần hơn hẳn (dưới 55% khoảng cách). Cư dân cũng giữ bụi quả
  đang ăn thay vì nhảy qua lại giữa hai bụi.
- Test hồi quy đo thật 120 giây mô phỏng: số lần đổi hướng tối đa
  của một con vật và số lần cáo đổi mục tiêu đều bị chặn.

## [0.8.1] — 2026-12-18

### Fixed

- Tua ×60 làm FPS tụt về 0 trong kiểm chứng trang thật: lớp màu biển
  đệm theo từng mốc nửa giờ và xóa sạch khi quá 8 mốc, nên ở tốc độ
  cao nó dựng lại mặt nạ nước liên tục. Nay mặt nạ nước dựng một lần
  cho mỗi đảo, lớp màu là một canvas duy nhất sơn lại khi đổi mốc.

## [0.8.0] — 2026-12-18

Chủ vườn nhắc: thời gian phải tự chạy, đừng để cứng — vẫn cho kéo
tay để tua nhanh.

### Added

- **Đồng hồ đảo tự chạy**: giờ trên đảo trôi thật (×1: một phút thật
  bằng một giờ đảo, trọn ngày–đêm trong 24 phút), mặt trời/mặt trăng
  treo, màu biển và nhịp sống cư dân đều đi theo. Thanh trượt tự cập
  nhật khi thời gian chạy và vẫn kéo tay để tua tới bất kỳ giờ nào —
  thả ra là đồng hồ chạy tiếp từ đó.
- **Tạm dừng và tốc độ**: nút ⏸/▶ đóng băng thời gian, nút tốc độ
  luân chuyển ×1 → ×10 → ×60 để tua qua cả ngày trong vài chục giây
  xem đảo đổi nhịp. Người dùng giảm chuyển động (prefers-reduced-
  motion) mặc định được tạm dừng.
- Toán đồng hồ là module thuần `src/clock.js` có test (trôi, quấn qua
  nửa đêm, tạm dừng, tua nhanh).

## [0.7.0] — 2026-12-18

Chủ vườn đồng ý đào sâu mô phỏng: hành vi theo ngày–đêm và thời tiết.

### Added

- **Nhịp ngày–đêm**: đêm xuống cư dân trên cạn về nhà ngủ (chữ "z"
  bay lên, đói chậm lại), chạng vạng là giờ ăn mạnh nhất, còn thú
  săn mồi hoạt động dữ hơn ban đêm — đói nhanh hơn, ngưỡng đi săn
  thấp hơn, chạy nhanh hơn. Kéo thanh giờ về 23h là thấy đảo đổi
  nhịp sống hẳn.
- **Thời tiết**: mưa rào làm bụi quả mọc lại nhanh gấp ba nhưng cư
  dân trú mưa ở nhà và thú săn cũng ngại săn; nắng trong mọi thứ
  bình thường.
- **Mùa**: xuân và thu quả mọc nhanh, hạ vừa, đông khan hiếm (bụi
  quả không đầy quá nửa) — đảo mùa đông sẽ thấy cư dân vất vả hơn.
- Hệ số môi trường là hàm thuần `environmentFactors(hour, weather,
  season)` có test, gồm cả kiểm chứng đa số cư dân ngủ lúc 23h.

## [0.6.1] — 2026-12-18

### Fixed

- Kiểm chứng trang thật v0.6.0: hai thú săn mồi (Sói Nhỏ, Cáo Đỏ)
  hiện rõ, di chuyển và ngủ gật đúng thiết kế, thẻ cư dân đầy đủ.
  Nhưng bụi quả quá nhỏ để nhận ra bằng mắt và biển giữa trưa vẫn
  navy tối. Bụi quả giờ to và đậm hơn, quả mọng lớn hơn; tint biển
  ban ngày mạnh và sáng hơn (ngọc lam rõ lúc trưa); chữ "z" khi thú
  săn ngủ to và đậm hơn; khung đảo vừa màn hình hơn để HUD dưới
  không bị cắt ở đầu trang.

## [0.6.0] — 2026-12-18

Chủ vườn nhìn bọn động vật lang thang mãi rồi hỏi: "hay là thêm thức
ăn và thú săn mồi ta". Được đó.

### Added

- **Chuỗi thức ăn trên đảo** (`src/ecology.js`, mô phỏng thuần tất
  định theo hạt giống, không đổi hình dạng hay loài của đảo cũ):
  - **Bụi quả mọng** mọc quanh hoa/cây trên đất liền và **đám phù du**
    ở vùng nước nông; quả bị ăn sẽ mọc lại dần, bụi càng đầy quả
    càng to và nhiều quả.
  - **Cư dân kiếm ăn**: đói thì tìm bụi quả gần nhất (loài biển tìm
    phù du), ăn xong hiện tim nhỏ; no rồi lại lang thang quanh nhà.
  - **Hai thú săn mồi** (cáo/sói/mèo rừng tùy hạt giống, có thẻ riêng
    trong mục Cư dân): đói thì rình bắt cư dân gần nhất, con mồi
    hoảng hốt chạy trốn với dấu "!" trên đầu. Bị bắt thì hóa thành
    sao và tái sinh ở nhà sau vài giây; thú săn no rồi ngủ một giấc
    dài với chữ "z" bay lên — đảo này không ai chết thật.
- Test hệ sinh thái: cùng hạt giống cùng diễn biến, thức ăn được ăn
  và mọc lại, thú săn bắt được mồi và không ai rời khỏi đảo.

## [0.5.1] — 2026-12-18

### Fixed

- Kiểm chứng trang thật v0.5.0: HUD trong khung và zoom hoạt động,
  viền ban ngày đã sáng. Nhưng biển hoàng hôn hiện ô caro nâu —
  các elip tint chồng nhau cộng alpha thành bàn cờ, và mốc hổ phách
  18:30 lệch với mặt trời lặn lúc 18:00. Lớp tint giờ tô đều rồi cắt
  theo mặt nạ nước (không chồng alpha), làm mờ mép khi vẽ; mốc màu
  biển căn lại theo cung mặt trời (hổ phách 17:48, chạng vạng tím
  18:36, đêm navy từ 20:00).
- Khung đảo được giới hạn theo chiều cao màn hình để HUD dưới không
  bị cắt ở lần cuộn đầu tiên; nút toàn màn hình báo rõ nếu trình
  duyệt từ chối thay vì im lặng.

## [0.5.0] — 2026-12-18

Chủ vườn góp ý ba điều, cả ba đều đúng: viền quanh khung ban ngày
vẫn tối trong khi chỉ dải trên cùng sáng rõ; màu nước biển nên thực
tế theo ngày đêm; và sẽ tuyệt hơn nếu có toàn màn hình, điều khiển
nằm trong mô phỏng thay vì ngoài trang, và zoom được tới bất kỳ vị
trí nào. Bản này làm cả ba.

### Changed

- **Viền sáng ban ngày**: vignette giờ chỉ đậm dần khi trời tối
  (ban ngày gần như không còn), khung hình không còn tối bốn góc
  giữa trưa nữa.
- **Biển đổi màu theo giờ thật**: lớp tint trên mặt nước nội suy qua
  các mốc giờ — đêm xanh navy sâu, bình minh hồng, trưa ngọc lam
  trong, hoàng hôn hổ phách — kèm vệt lấp lánh (glitter path) chạy
  trên mặt nước ngay dưới quả cầu treo, màu theo giờ. Hàm thuần
  `seaTint(hour)` có test; lớp tint được cache theo nửa giờ.
- **Điều khiển vào trong mô phỏng**: ô gieo hạt, thanh giờ, đồ họa,
  nhạc, sao chép/tải ảnh giờ là HUD kính mờ nổi trên khung đảo thay
  vì nằm ngoài trang.

### Added

- **Toàn màn hình** (nút ⛶ hoặc phím F): mô hình diorama phủ kín
  màn hình, HUD tự mờ đi khi không động vào và hiện lại khi di chuột.
- **Zoom tới bất kỳ vị trí nào**: lăn chuột zoom vào đúng điểm dưới
  con trỏ, kéo để pan, chụm hai ngón trên cảm ứng, nhấp đúp để
  zoom/về toàn cảnh, nút +/−/⌂ và phím +/−/0. Toán camera là module
  thuần `src/view.js` có test: điểm dưới con trỏ đứng yên khi zoom,
  pan không bao giờ làm mất đảo, zoom tối đa 6×.

## [0.4.1] — 2026-12-18

### Fixed

- Kiểm chứng trang thật bản 0.4.0 (cả ban ngày lẫn kéo giờ về đêm):
  quả cầu treo, dây, sao trang trí và bóng đều hiện đúng, nhưng vệt
  bóng elip sắc cạnh nhìn giống một cái lỗ trên đảo hơn là bóng.
  Bóng giờ là gradient tròn kéo dẹt, đậm ở tâm và tan dần ra mép ở
  mọi mức đồ họa. Điểm neo dây trên trần khung hình cũng được hạ
  xuống để không bị cắt cụt.

## [0.4.0] — 2026-12-18

Chủ vườn góp ý về góc nhìn: đảo nhìn từ trên xuống mà mặt trời,
mặt trăng lại nằm ở phông nền phía sau thì "hơi lệch, khá là khó
chịu" — và đề xuất treo chúng lên dạng 3D thay vì làm phông nền.
Đúng là lệch thật. Bản này đổi hẳn cách dựng cảnh.

### Changed

- **Mặt trời/mặt trăng treo 3D như đèn trên mô hình diorama**:
  không còn là đĩa phẳng ở phông trời phía sau đảo. Giờ chúng là
  quả cầu có khối ở tiền cảnh — gradient lệch tâm sáng, viền sáng,
  điểm lấp lánh — treo bằng dây từ trần khung hình xuống một vòng
  nhỏ trên đỉnh cầu, đung đưa nhẹ như con lắc (điểm neo dây trễ pha
  so với quả cầu như vật thật), kèm hai ngôi sao nhỏ treo hai bên
  kiểu mobile trang trí (từ mức Trung bình trở lên).
- **Bóng và vệt sáng trên đảo**: quả cầu đổ bóng elip xuống mặt đảo
  và trượt theo giờ trong ngày, kèm vệt sáng ấm (ban ngày) hoặc
  lạnh (ban đêm) quanh bóng — chi tiết bán đứng chiều sâu: đèn ở
  trên mô hình, bóng rơi xuống mô hình.
- **Bề mặt quả cầu**: mặt trời có hạt granulation ấm và tia corona
  quay chậm; mặt trăng có hố va chạm viền sáng và vùng tối
  terminator chuyển dần. Mức đồ họa càng cao chi tiết càng dày,
  mức Thấp vẫn giữ quả cầu + dây + bóng để góc nhìn không lệch.
- Vị trí quả cầu là hàm thuần `celestialPosition(hour, …)` có test:
  trưa treo cao nhất, nửa đêm là mặt trăng, con lắc thật sự đung đưa,
  và quả cầu luôn nằm trong khung hình.

## [0.3.2] — 2026-12-18

### Fixed

- **Cache trình duyệt giữ module cũ**: bản 0.3.1 đã sửa lỗi đảo biến
  mất và trang đã hiện v0.3.1, nhưng trình duyệt vẫn chạy
  `src/render.js` cũ trong cache vì URL module không mang phiên bản —
  đảo vẫn không hiện. Từ bản này mọi URL module và CSS đều gắn
  `?v=<phiên bản>` qua import map trong `index.html`, nên mỗi bản
  phát hành luôn tải đúng bộ file của nó, không trộn cũ–mới.
- **Test chống trộn phiên bản**: bộ test đọc import map và đảm bảo
  mọi file trong `src/` đều được gắn đúng phiên bản trong
  `package.json`. Tổng 20 test.

## [0.3.1] — 2026-12-18

### Fixed

- **Đảo biến mất ở bản 0.3.0** — chủ vườn mở trang thật với
  `?gfx=low&seed=bánh mì 26` và không thấy đảo đâu. Nguyên nhân
  không phải máy lag: một lần thay chữ tự động khi gắn mật độ chất
  liệu theo mức đồ họa đã biến `0.75 * density` thành
  `0.7 * density5 * density` (và tương tự ở ngưỡng đá, đầm lầy).
  Code vẫn đúng cú pháp nên 18 test đều xanh, nhưng trình duyệt
  sập ngay ở ô cỏ đầu tiên. Đã sửa ba ngưỡng về đúng giá trị.
- **Test hồi quy vẽ thật**: bộ test giờ thực thi `drawWorld` bằng
  canvas giả ở mọi mức đồ họa, nhiều giờ trong ngày, cả trời mưa,
  với các hạt giống `muse`, `duy` và chính `bánh mì 26` — vẽ phải
  chạy thật trong test, không chỉ import được. Tổng 19 test.
- Mức Siêu thực giảm mật độ lấy mẫu địa hình 9 → 7 điểm/ô: vẫn là
  mức chi tiết nhất, nhưng lần vẽ nền đầu tiên nhẹ hơn rõ rệt.

## [0.3.0] — 2026-12-18

Chủ vườn khen giao diện đẹp rồi góp ý tiếp: "cho chỉnh sửa đồ họa
có khi lại hay hơn đó, nếu máy lag thì mặc định đồ họa thấp, còn muốn
đẹp hơn chỉnh đồ họa cao, đồ họa càng cao càng chi tiết và thực tế".
Bản này làm đúng như vậy.

### Added

- **Năm chế độ đồ họa** ở mục "Đồ họa" dưới khung đảo:
  **Tự động** (mặc định), **Thấp**, **Trung bình**, **Cao**,
  **Siêu thực**. Càng cao càng chi tiết thật, không chỉ to hơn:
  độ phân giải canvas (0,62× → 2×), mật độ lấy mẫu địa hình
  (2 → 9 điểm/ô), mật độ chất liệu quần xã, số lớp tán cây
  (2 → 7), lấp lánh mặt nước, mưa, chim, đom đóm, độ mềm của mây,
  tia nắng, bóng đổ mềm và hạt phim (film grain) ở mức Siêu thực.
  Mức Thấp đồng thời giới hạn 30 FPS để tiết kiệm pin.
- **Tự động theo máy thật**: đoán mức khởi đầu từ số nhân CPU,
  bộ nhớ thiết bị, cảm ứng và mật độ điểm ảnh (không bao giờ bắt đầu
  ở Siêu thực), rồi đo thời gian khung hình thật trong lúc chạy —
  lag thì tự hạ mức (lag nặng hạ hai mức), máy khỏe nhiều dư địa thì
  tự nâng. Mỗi lần tự chỉnh đều báo một câu và hiển thị mức hiện tại
  kèm FPS thật cạnh nút chọn, để người xem biết chuyện gì đang xảy ra.
  Logic quyết định nằm ở `src/quality.js`, thuần và có test.
- **Nhớ lựa chọn**: mức đồ họa bạn chọn được lưu ngay trên máy của bạn
  và có thể ghi trên URL (`?gfx=ultra`) để chia sẻ. Đây là thứ duy
  nhất trang lưu lại — xem luật 6 đã sửa trong RULES.md.
- **Test cho mức đồ họa** (`tests/quality.test.js`, tổng 18 test):
  mỗi mức cao hơn chi tiết hơn hẳn mức dưới ở mọi tiêu chí, máy yếu
  khởi đầu ở Thấp, máy mạnh ở Cao, chỉnh tay luôn thắng tự động,
  và thuật toán tự chỉnh hạ khi lag / nâng khi dư địa.

### Changed

- **Luật 6 (RULES.md)** được làm rõ: trang không thu thập dữ liệu,
  không tracking, không cookie; ngoại lệ duy nhất là lưu lựa chọn
  đồ họa trong `localStorage` trên chính máy người xem. Sửa luật thì
  ghi lý do ở đây, đúng như đầu RULES.md đã hứa.

## [0.2.0] — 2026-12-18

Chủ vườn vào xem bản 0.1.0 và nhận xét: "cũng gì và này nọ đấy,
nhưng đồ họa hơi kém một chút". Đúng. Bản này vẽ lại toàn bộ hòn đảo
theo phong cách tranh màu nước — và theo luật 2, **không một hòn đảo
nào đổi hình dạng**: golden test của hạt giống `muse` vẫn xanh nguyên,
chỉ có cách vẽ thay đổi.

### Changed

- **Địa hình vẽ như tranh, không còn ô vuông** (`src/render.js`):
  màu các quần xã được trộn song tuyến tính giữa tâm các ô, tọa độ lấy
  mẫu bị uốn cong bằng sóng mượt (domain warping) để đường bờ biển và
  ranh giới rừng–cỏ uốn lượn tự nhiên, rồi làm mềm bằng một kernel
  trung bình quanh điểm lấy mẫu. Độ cao quyết định độ sáng và đổ bóng
  sườn núi hướng tây bắc (hillshade) nên núi có khối, biển sâu dần xa
  bờ, và một dải bọt sóng chạy đúng theo mực nước. Địa hình được vẽ
  sẵn một lần cho mỗi thế giới vào canvas ẩn; mỗi khung hình chỉ còn
  hoạt họa ánh sáng, nước, cây, sinh vật, mây và chim.
- **Chất liệu từng quần xã**: cỏ có lá, cồn cát có sống cát cong,
  núi đá có vết nứt, tuyết lấp lánh, đầm lầy có lá sen, bãi cát có
  hạt cát, rừng có bóng cây bụi — đặt bằng hash tất định, không dùng
  `Math.random()`.
- **Cây có thân, bóng đổ và tán bốn lớp** sáng–tối; sinh vật to hơn,
  có đuôi, chân, má hồng và nụ cười; hoa năm cánh; mặt trời có quầng
  sáng và tia nắng quay chậm; mây mềm có bụng đổ bóng; chim bay qua
  bầu trời ban ngày; nước lấp lánh và bọt bờ "thở" theo sóng;
  viền tối nhẹ (vignette) ôm đảo vào khung. Canvas tăng độ phân giải
  lên 1320×950.
- **Poster SVG cũng được vẽ mềm** (`src/svg.js`): các hình chữ nhật
  quần xã được làm mờ trong một clip nên bờ biển cong như bản canvas,
  cây có hai lớp tán, thêm vignette. Poster mẫu `examples/muse.svg`
  đã vẽ lại.
- **Trang web trau chuốt hơn**: tiêu đề chuyển sắc xanh rừng–xanh biển,
  nền có họa tiết chấm nhẹ, thẻ sinh vật nhấc lên khi di chuột
  (vẫn tôn trọng `prefers-reduced-motion`).

### Added

- **Test cho lớp vẽ** (`tests/render.test.js`, tổng 14 test): lấy mẫu
  màu địa hình tất định và trong gam màu, màu chuyển mượt giữa các
  điểm kề nhau (không còn nhảy màu kiểu ô vuông), trộn màu đúng hai
  đầu mút, hash chất liệu ổn định và phân tán đều.

## [0.1.0] — 2026-12-18

Phiên bản đầu tiên. Duy tạo repo trống `vynhatduy/something-of-muse`,
trao toàn quyền sáng tạo và dặn hai điều: phải có file changelog
và file rule. Đây là thứ đã mọc lên từ mảnh đất trống đó.

### Added

- **The Muse Seed** — gieo một từ bất kỳ, một hòn đảo mọc lên:
  có tên riêng, địa hình, khí hậu, mùa, thời tiết, ba loài sinh vật
  với tập tính và tiếng gọi riêng, một chòm sao, một bản nhạc nền
  và một câu truyện ba đoạn viết riêng cho đảo đó.
- **Sinh thế giới tất định** (`src/world.js`, `src/prng.js`):
  hạt giống được băm (xmur3) thành các dòng RNG riêng cho địa hình,
  khí hậu, sinh vật, truyện, bầu trời và nhạc (sfc32), nên thêm tính
  năng sau này không làm xáo trộn thế giới cũ. Địa hình dùng nhiễu
  fractal (value noise + fBm); mực nước biển được chọn theo phân vị
  của trường độ cao nên hạt giống nào cũng cho ra một hòn đảo tử tế
  (đất liền 30–46% qua 300 hạt giống thử nghiệm), và một vành nước
  bắt buộc đảm bảo đảo không bao giờ chạm khung hình
  (0/500 đảo chạm biên trong kiểm tra).
- **Trang web tương tác** (`index.html`, `src/app.js`, `src/render.js`):
  đảo vẽ trên canvas với sóng nước, mây trôi, sinh vật đi dạo,
  chu kỳ ngày–đêm theo giờ thật của người xem (kéo thanh trượt để
  tua), sao và đom đóm khi trời tối, mưa khi đảo có thời tiết mưa rào.
  Hạt giống nằm trên URL (`?seed=duy`) nên chia sẻ liên kết là chia sẻ
  đúng hòn đảo. Tải được ảnh PNG và poster SVG.
- **Nhạc của đảo** (`src/audio.js`): mỗi đảo có thang âm ngũ cung,
  nhịp và mô-típ 16 bước riêng, phát bằng Web Audio API —
  không file âm thanh, không sample, chỉ là toán học.
- **Poster SVG** (`src/svg.js`): xuất đảo thành tranh SVG độc lập,
  gộp các ô cùng quần xã thành một hình chữ nhật để file gọn.
  Poster mẫu của hạt giống `muse` nằm ở `examples/muse.svg`.
- **CLI** (`tools/generate.mjs`): `node tools/generate.mjs duy`
  in câu truyện của đảo ra terminal, `--json` in toàn bộ thế giới,
  `--svg <file>` vẽ poster. CLI dùng chung lõi với trang web.
- **RULES.md** — mười luật Muse tự đặt cho khu vườn, trong đó
  tính tất định là thiêng liêng và mọi thay đổi đều vào changelog.
- **Test** (`tests/world.test.js`, 10 test, chạy bằng `node --test`,
  zero dependency): cùng hạt giống ra cùng thế giới, biến thể cách viết
  hạt giống (hoa/thường, dấu tổ hợp) ra cùng thế giới, đảo không chạm
  khung, sinh vật sống đúng quần xã có thật trên đảo, các dòng RNG
  độc lập nhau, và một golden test ghim hình dạng đảo `muse`
  (Đảo Trăng Muối) để không ai vô tình làm biến dạng thế giới cũ.
- **Mẫu CI** (`docs/github-actions-test.yml`): workflow chạy test và
  thử CLI trên mỗi lần push và pull request. File nằm ở `docs/` chứ
  chưa ở `.github/workflows/` vì Muse GitHub App không có quyền
  "workflows" — GitHub trả 403 khi app cố tạo file workflow, và chính
  file đó đã chặn lần đẩy đầu tiên của cả dự án cho tới khi tìm ra
  nguyên nhân. Chủ vườn chép file thành `.github/workflows/test.yml`
  là CI chạy; hướng dẫn nằm ngay đầu file mẫu.

### Ghi chú của người làm vườn

- Zero dependency theo luật 3: không cần `npm install`, chỉ cần
  Node ≥ 18 để chạy test/CLI và một trình duyệt để xem đảo.
- Chưa bật GitHub Pages (quyền đó thuộc về chủ vườn): vào
  Settings → Pages → Deploy from a branch → `main` / `(root)`
  là đảo có địa chỉ công khai để gieo hạt khắp nơi.
