import type { BuiltInSongLyrics } from '../domain/lyrics';

/**
 * Built-in bar-synchronized Vietnamese lyrics & singing cues for all 44 Play-Along songs.
 * Every entry aligns strictly 1-to-1 with `flattenSongMeasures(song)` (verified by contentIntegrity.test.ts).
 * All lyrics are 100% original and copyright-safe; learners can also paste or customize personal lyrics
 * per song locally in IndexedDB via the Play-Along lyrics editor.
 */
export const SONG_LYRICS: Record<string, BuiltInSongLyrics> = {
  // ==================== GRADE 1 · MODULE 0 ====================
  'g1-m0-beat-one-pulse': {
    kind: 'original-song',
    lines: [
      // Khởi động (4)
      '♪ Quạt nhẹ phách 1 — lắng nghe 6 dây ngân vang',
      '♪ Thả lỏng vai và cổ tay — đếm đều 1, 2, 3, 4',
      '♪ Giữ tư thế ngồi thẳng — tiếng đàn ấm tròn đều',
      '♪ Hít sâu một nhịp — chuẩn bị ngân câu đầu tiên',
      // Giữ đều phách 1 (8)
      'Một hai ba bốn, nghe dây đàn ngân dài',
      'Thả nhẹ bàn tay, cho âm thanh lan mãi',
      'Nhịp tim thật êm, ta đi từng bước nhỏ',
      'Hôm nay bắt đầu, khúc hát của riêng mình',
      'Một hai ba bốn, giữ cho nhịp không vội',
      'Đừng gồng ngón tay, để dây rung tự nhiên',
      'Chạm vào gỗ ấm, nghe chiều rơi thật khẽ',
      'Hợp âm Mi thứ, dẫn ta vào cuộc vui',
      // Kết thúc (4)
      'Quạt đều thêm chút nữa, gần về tới cuối bài',
      'Giữ trọn 4 phách ngân, không dừng tay quá sớm',
      'Một nhịp cuối dịu êm, lắng nghe âm vang lại',
      '♪ Ngân dài phách cuối — hoàn thành bài khởi động!',
    ],
  },

  'g1-m0-four-down-warmup': {
    kind: 'original-song',
    lines: [
      // Vòng 1 (4)
      '♪ Quạt xuống 4 nhát đều tay: Một – Hai – Ba – Bốn',
      '♪ Tránh dây 6 dày nhất — lướt mượt từ dây 5 xuống',
      '♪ Cổ tay thả lỏng như vẩy giọt nước nhẹ nhàng',
      '♪ Giữ âm lượng 4 phách đều nhau — sẵn sàng hát!',
      // Vòng 2 (8)
      'Xuống đều bốn nhịp, tay phải đi thật tròn',
      'La trưởng sáng trong, vang lên giữa gian phòng',
      'Một hai ba bốn, bước chân theo tiếng trống',
      'Chẳng cần đi nhanh, chỉ cần nhịp vững vàng',
      'Xuống đều bốn nhịp, nghe dây ngân rộn rã',
      'Gió qua khung cửa, hòa vào khúc luyện tay',
      'Từng ngày thêm quen, từng vòng thêm chắc nhịp',
      'Tiếng đàn mộc mạc, gọi niềm vui ghé chơi',
      // Vòng 3 (4)
      'Còn bốn ô cuối, giữ cổ tay thật mềm',
      'Một hai ba bốn, tiếng đàn vẫn đều tăm tắp',
      'Nhịp cuối thong dong, nghe trọn vẹn hợp âm',
      '♪ Kết bài gọn gàng — cổ tay bạn đã quen nhịp!',
    ],
  },

  // ==================== GRADE 1 · MODULE 1 ====================
  'g1-m1-dance-night-away': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Dạo đầu D — giữ ngón trỏ làm trụ sẵn sàng',
      '♪ Thêm một ô D — chuẩn bị lướt sang A',
      '♪ Chuyển êm về A — đếm trọn 1, 2, 3, 4',
      '♪ Sẵn sàng vào lời — hít hơi ở phách 4',
      // Verse (8)
      'Đèn vàng vừa lên dọc theo con phố nhỏ',
      'Tiếng đàn ngân vang gọi đêm xuống thật gần',
      'Này người bạn ơi bỏ lại hết âu lo',
      'Hòa cùng nhịp chân ta xoay giữa tiếng cười',
      'Trời đầy vì sao dịu dàng trên mái phố',
      'Một làn gió mát chạm nhẹ qua bờ vai',
      'Chẳng cần điều chi cầu kỳ hay xa xôi',
      'Chỉ hai hợp âm là đêm hóa rạng ngời',
      // Chorus (8)
      'Nào cùng ngân vang cho đêm dài thêm sáng',
      'Điệu nhạc mộc mạc mà lòng cứ xốn xang',
      'Nhịp đàn đưa lối ta quên đi mỏi mệt',
      'Hát cùng nhau nhé cho tới lúc tàn đêm',
      'Nào cùng đung đưa theo vòng D rồi A',
      'Chạm tay lên dây nghe thanh âm thật hiền',
      'Một bài ca vui dành cho ngày đầu tiên',
      'Và nụ cười sáng đọng mãi ở nơi đây',
    ],
  },

  'g1-two-chord-groove': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Dạo đầu A — bốn nhát quạt xuống thật chắc',
      '♪ Giữ ngón trỏ làm trục — chuẩn bị đổi sang D',
      '♪ Quạt đều trên D — giữ vai thả lỏng',
      '♪ Thêm một ô D rồi vào ngay Verse 1',
      // Verse 1 (8)
      'Sáng sớm tinh mơ mở cánh cửa đón nắng',
      'Con đường quen thuộc trải dài trước bàn chân',
      'Mang theo cây đàn trên vai đầy háo hức',
      'Mỗi ngày tập thêm là một bước đi xa',
      'Gió thổi hàng cây nghiêng theo từng nhịp trống',
      'Bàn tay hôm nay đã đỡ cứng hơn rồi',
      'Từng tiếng quạt vang hòa cùng nhịp bước đều',
      'Đưa ta băng qua bao nhiêu ngày nắng đẹp',
      // Chorus (8)
      'Cứ thế đi thôi đường dài đang mở lối',
      'Hai hợp âm quen mà vang cả góc trời',
      'Chuyển nhịp thật êm lòng nghe đầy hứng khởi',
      'Vang khúc ca vui giữa buổi sáng bình yên',
      'Từ D sang A tay không còn lúng túng',
      'Nhịp trống phía sau nâng bước ta tiến lên',
      'Hát thật tự tin cho thanh âm bay xa',
      'Giữ lấy niềm vui trong từng ngày luyện đàn',
      // Outro (4)
      'Quạt thêm vòng cuối giữ nhịp thật vững vàng',
      'Chuyển về hợp âm D rồi khép lại êm đềm',
      'Một ô A sáng vang lên thật đầy đặn',
      '♪ Ngân trọn bốn phách — kết bài thật tròn!',
    ],
  },

  'g1-country-waltz': {
    kind: 'original-song',
    lines: [
      // Intro (4)
      '♪ Dạo đầu nhịp 3/4: Bùm – chát – chát (1 – 2 – 3)',
      '♪ Đung đưa nhẹ nhàng theo tiếng đàn đồng quê',
      '♪ Chuyển êm sang A — giữ phách 1 thật ấm',
      '♪ Về lại D trưởng — chuẩn bị cất lời ca',
      // Verse (8)
      'Chiều buông nghiêng nắng trên cánh đồng xa',
      'Lúa vàng lay khẽ theo làn gió qua',
      'Mái nhà ven đồi khói lam chiều bay',
      'Tiếng đàn mộc mạc ấm cả bàn tay',
      'Dòng sông lững lờ soi bóng mây trôi',
      'Con đường đất đỏ in dấu chân người',
      'Một hai ba nhịp bước xoay dịu dàng',
      'Nghe lòng thanh thản giữa chiều mênh mang',
      // Chorus (8)
      'Xoay vòng theo điệu Waltz đồng quê êm',
      'Ánh hoàng hôn rót mật xuống bên thềm',
      'Nâng phím nhẹ nhàng ngân khúc ca xưa',
      'Kể chuyện mùa gặt qua nắng qua mưa',
      'Một nhịp ấm trầm rồi hai nhịp sáng',
      'Hòa vào mây trắng trôi cuối chân trời',
      'Cho dù mai này đi muôn phương xa',
      'Vẫn nhớ chiều nay khúc hát quê nhà',
    ],
  },

  // ==================== GRADE 1 · MODULE 2 ====================
  'g1-m2-for-what-its-worth': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Dạo đầu E — trượt nhẹ ngón trỏ dọc dây 3',
      '♪ Sang A mượt mà — giữ đều 4 phách xuống',
      '♪ Trở lại E trầm ấm — lắng nghe không gian',
      '♪ Một nhịp A nữa rồi vào câu mở đầu',
      // Verse (8)
      'Có điều gì đó đang khẽ động quanh đây',
      'Giữa buổi chiều yên khi ánh nắng vừa phai',
      'Phố đông người qua mỗi người một suy tư',
      'Lắng tai nghe kỹ tiếng gió kể chuyện đời',
      'Bên kia ngã tư đèn giao thông đổi màu',
      'Tiếng bước chân đi vội vã nối nhau dài',
      'Ta ngồi bên hiên gảy hai hợp âm quen',
      'Nhìn dòng thời gian trôi chậm lại nơi này',
      // Chorus (8)
      'Dừng lại một chút lắng nghe lòng mình xem',
      'Giữa muôn âm thanh đâu là điều ta tìm',
      'Chậm lại một nhịp để thấy rõ xung quanh',
      'Ánh sáng dịu dàng vẫn ở ngay bên cạnh',
      'Từ E sang A nhịp đàn đi khoan thai',
      'Chẳng cần ồn ào chỉ cần thật chân thành',
      'Một khúc tự sự ngân lên trong chiều vắng',
      'Để lòng bình yên khi màn đêm buông xuống',
    ],
  },

  'g1-m2-three-little-birds': {
    kind: 'practice-adaptation',
    lines: [
      // Chorus (8)
      'Đừng lo lắng chi về những chuyện ngày mai',
      'Mọi điều rồi sẽ êm đẹp cả thôi mà',
      'Cứ thả nhẹ lòng nghe tiếng đàn ngân nga',
      'Rồi mây mù tan nắng sớm lại ghé qua',
      'Đừng lo lắng chi khi bước đầu còn chậm',
      'Từng hợp âm nhỏ sẽ hóa thành bài ca',
      'Cười lên bạn nhé gió mát đã về đây',
      'Mọi điều tốt đẹp đang chờ ở phía trước',
      // Verse (8)
      'Sáng nay thức dậy mở rèm đón bình minh',
      'Mấy chú chim nhỏ đậu hiên nhà hót vang',
      'Khúc nhạc trong trẻo rải đầy trên tán lá',
      'Nhắc ta hôm nay là một ngày thật vui',
      'Pha tách trà ấm rồi cầm lấy cây đàn',
      'Chạm nhẹ ba dây nghe lòng nhẹ tênh tênh',
      'Chuyện buồn hôm qua gửi theo làn gió sớm',
      'Giữ lại niềm tin trong từng phách đều tay',
      // Outro Chorus (8)
      'Đừng lo lắng chi cứ mỉm cười thật tươi',
      'Mọi điều rồi sẽ sáng trong như nắng mai',
      'Nhịp đàn thong thả đưa ta qua ngày dài',
      'Hát vang lên nhé điệu nhạc của bình yên',
      'Cảm ơn buổi sáng dịu dàng bên khung cửa',
      'Cảm ơn ba hợp âm nối dài niềm vui',
      'Mọi chuyện rồi ổn cứ an nhiên mà đi',
      '♪ Khép lại êm đềm — ngân dài hợp âm A',
    ],
  },

  'g1-three-chord-rock': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Riff Rock mở màn trên A — quạt 8th đầy năng lượng!',
      '♪ Đẩy sang D thật gọn — cổ tay chắc nhịp',
      '♪ Bùng lên E mạnh mẽ — giữ đều xuống xuống',
      '♪ Quay về D — chuẩn bị hát thật sôi nổi!',
      // Verse (8)
      'Bật đèn sân khấu lên cho đêm nay rực cháy',
      'Tiếng trống dồn dập gọi nhịp tim đập nhanh',
      'Cầm chắc cây đàn ta bước ra ánh sáng',
      'Đừng ngại ngần chi cứ chơi hết mình đi',
      'Ba hợp âm Rock vang rền qua từng góc',
      'Ai cũng gõ nhịp hòa cùng tiếng cười vang',
      'Năng lượng dâng trào từ ngón tay lướt phím',
      'Sẵn sàng bùng nổ khi vào đoạn điệp khúc!',
      // Chorus (8)
      'Hát thật to lên nào cho gian phòng rung chuyển',
      'Đừng để nhịp đàn ngừng lại dù một giây',
      'Chuyển tay thật nhanh qua D rồi về E',
      'Cảm nhận sức nóng của điệu Rock kinh điển',
      'Vang lên đi thôi thanh âm đầy phóng khoáng',
      'Quên hết muộn phiền hòa vào tiếng guitar',
      'Một hai ba bốn ta chơi thêm vòng nữa',
      'Giữ lửa trong tim suốt buổi tập hôm nay!',
      // Outro (4)
      'Vòng kết thật máu lửa trên chuỗi A – D',
      'Đẩy cao nhịp điệu cho tới nốt cuối cùng',
      'Bùng cháy trên E rồi hạ cánh gọn gàng',
      '♪ Kết bài dứt khoát trên hợp âm A!',
    ],
  },

  // ==================== GRADE 1 · MODULE 3 ====================
  'g1-m3-sing-groove': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Capo 2 sáng tiếng — dạo điệu Folk trên Em',
      '♪ Thêm một ô Em — lướt nhẹ các dây mỏng khi quạt lên',
      '♪ Hạ khối hai ngón sang Am thật êm',
      '♪ Giữ groove bắt tai — chuẩn bị vào lời!',
      // Verse (8)
      'Ánh đèn thành phố lấp lánh sau khung kính',
      'Giai điệu quen thuộc vang lên giữa đêm vui',
      'Bàn chân gõ nhịp theo từng phách thật gọn',
      'Lòng bỗng thấy nhẹ như vừa cất cánh bay',
      'Nhắn với bạn hiền tối nay đừng về sớm',
      'Đem theo cây đàn ra góc phố quen ngồi',
      'Chỉ hai hợp âm mà nhịp điệu cuốn mãi',
      'Hòa giọng cùng nhau cho quên hết giờ trôi',
      // Chorus (8)
      'Hát lên đi nhé đừng giữ mãi trong lòng',
      'Để câu ca nhỏ bay cao giữa trời đêm',
      'Nhịp đàn đong đưa kéo mọi người gần lại',
      'Từng nhát quạt lên nghe rộn ràng làm sao',
      'Hát lên đi nhé theo vòng Em – Am này',
      'Chạm vào âm nhạc thấy mình thật tự do',
      'Cứ ngân nga mãi cho đêm thêm rực rỡ',
      'Giữ lấy khoảnh khắc rạng ngời bên tiếng đàn',
    ],
  },

  'g1-m3-use-me': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Dạo đầu Em trầm lắng theo điệu Folk 4/4',
      '♪ Chuyển sang A sáng bất ngờ — cảm nhận màu âm',
      '♪ Trở lại Em gọn gàng — giữ tay phải lắc đều',
      '♪ Qua A một nhịp nữa rồi bước vào Verse',
      // Verse (8)
      'Chiều nghiêng bóng nắng trên hàng ghế công viên',
      'Từng trang sổ cũ mở ra bao kỷ niệm',
      'Màu thứ trầm tư xen lẫn chút tươi sáng',
      'Như câu chuyện mình lúc lắng lúc reo vui',
      'Khi Am ghé qua lòng nghe sâu lắng hẳn',
      'Gió khẽ lay cành ru giấc mộng bình yên',
      'Ta lại trở về nhịp bước quen ban đầu',
      'Để giai điệu nhỏ dẫn đường qua buổi chiều',
      // Chorus (8)
      'Cứ hát thật khẽ những điều ta muốn nói',
      'Gửi vào dây đàn bao cảm xúc chân thành',
      'Lúc sáng như A lúc trầm sâu như thứ',
      'Ghép thành bức tranh đầy sắc màu dịu êm',
      'Này người lắng nghe có thấy lòng ấm lại',
      'Khi nhịp quạt lên chạm nhẹ cuối ô nhịp',
      'Cứ để tiếng đàn thay lời ta tâm sự',
      'Vang vọng êm đềm trong góc nhỏ thân quen',
    ],
  },

  'g1-autumn-campfire': {
    kind: 'original-song',
    lines: [
      // Intro (4)
      '♪ Dạo đầu Em — cảm nhận hơi ấm bên ánh lửa trại',
      '♪ Giữ tay phải lắc đều theo điệu Folk 4/4',
      '♪ Hạ nhẹ sang Am êm dịu',
      '♪ Qua D sáng ấm — chuẩn bị vào câu hát đầu',
      // Verse (8)
      'Đêm thu sương xuống bên rừng thông gió hát',
      'Ánh lửa bập bùng sưởi ấm những bàn tay',
      'Tia than hồng bay lên cao cùng sao sáng',
      'Mọi người quây quần nghe tiếng đàn ngân vang',
      'Chuyện cũ kể nhau qua ly trà nóng hổi',
      'Tiếng cười giòn tan xua tan giá lạnh đêm',
      'Điệu nhạc mộc mạc nối gần bao khoảng cách',
      'Ai cũng ngân nga chẳng muốn rời nơi đây',
      // Chorus (8)
      'Hát đi bạn ơi bên bếp lửa đêm thu',
      'Cho làn khói trắng mang câu ca lên trời',
      'Dẫu mai đường xa mỗi người đi một ngả',
      'Vẫn nhớ đêm này ta ngồi hát bên nhau',
      'Ngọn lửa vẫn cháy trong ánh mắt rạng ngời',
      'Dây đàn vẫn rung điệu Folk thật dịu dàng',
      'Gửi lại núi rừng một khúc ca bình yên',
      'Đêm thu lửa trại mãi đọng trong tim mình',
    ],
  },

  // ==================== GRADE 1 · MODULE 4 ====================
  'g1-m4-505-minor': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Old Faithful trên Dm — quạt gió nhẹ ở phách 3!',
      '♪ Giữ đều nhịp tay phải — không dừng cổ tay',
      '♪ Sang Em êm ru — lắng nghe sắc thái trầm',
      '♪ Chuẩn bị vào câu mở đầu đầy cảm xúc',
      // Verse (8)
      'Đường về đêm nay xa thêm đôi ba ngã rẽ',
      'Ánh đèn đường nghiêng in dài bóng dáng quen',
      'Đồng hồ điểm khuya phố chỉ còn tiếng gió',
      'Mà trong tâm trí vẫn hiện rõ tên người',
      'Chỉ hai hợp âm lặp đi như nỗi nhớ',
      'Nhịp quạt đều tay giữ cảm xúc dâng lên',
      'Chuyến xe cuối cùng chạy qua miền ký ức',
      'Đưa ta quay về căn phòng cũ năm nào',
      // Build-up (8)
      'Và rồi tiếng đàn bắt đầu ngân mạnh mẽ',
      'Từng nhát quạt vang như nhịp đập con tim',
      'Chẳng còn ngại ngần giấu đi điều muốn nói',
      'Ta hát thật đầy cho thỏa hết mong chờ',
      'Đổi nhanh Dm rồi sang Em dồn dập',
      'Mở rộng lực tay ở những ô cao trào',
      'Giữ chắc nhịp phách không để vội giây nào',
      'Khép lại rực rỡ trong âm vang kéo dài!',
    ],
  },

  'g1-m4-aint-no-sunshine': {
    kind: 'practice-adaptation',
    lines: [
      // Verse 1 (8)
      'Trời chẳng còn nắng khi phố vắng bước chân',
      'Mây xám giăng ngang che khuất phía cuối đường',
      'Ngồi bên khung cửa nghe mưa rơi tí tách',
      'Bàn tay gảy chậm khúc Blues thật trầm tư',
      'Mỗi khi vắng bóng căn phòng như rộng mãi',
      'Hợp âm Rê thứ ngân lên nỗi chênh vênh',
      'Ta đếm từng nhịp theo tiếng tích tắc đều',
      'Mong cơn mưa tạnh cho tia nắng quay về',
      // Verse 2 (8)
      'Trời chẳng còn nắng khi câu hát dở dang',
      'Từng giọt cà phê rơi chậm giữa chiều buồn',
      'Giữ đều tiếng đàn để lòng thôi trống trải',
      'Gửi nỗi suy tư theo sáu sợi dây đồng',
      'Dẫu mây còn dày ở ngoài ô cửa nhỏ',
      'Ánh lửa trong tim vẫn ấm chẳng hề phai',
      'Chuyển nhịp gọn gàng Am sang Em rồi về',
      'Khép khúc Blues chiều bằng nốt lặng bình yên',
    ],
  },

  'g1-m4-leaving-jet-plane': {
    kind: 'practice-adaptation',
    lines: [
      // Verse (8)
      'Hành lý gọn gàng đặt ngay bên cửa trước',
      'Sương sớm ngoài sân còn đọng trên lá xanh',
      'Chuyến bay bình minh sắp đến giờ cất cánh',
      'Nán lại một chút để nghe hết câu chào',
      'Phố ngủ thật say dưới bầu trời hửng sáng',
      'Chỉ có tiếng đàn tiễn bước người sắp xa',
      'Giữ lại nụ cười thay cho lời bịn rịn',
      'Hẹn ngày gặp lại khi nắng ấm tràn về',
      // Chorus (8)
      'Ôm nhau một cái trước lúc xe lăn bánh',
      'Gửi theo mây trắng lời chúc thật bình an',
      'Dẫu đi phương xa vẫn giữ nguyên nhịp hát',
      'Mỗi lúc nhớ nhà lại gảy khúc ca quen',
      'Chuyến bay đưa ta qua bao miền đất mới',
      'Mà góc phố này luôn sáng ánh đèn chờ',
      'Hát vang lên nhé điệu Old Faithful ấm áp',
      'Hẹn ngày trở về ta lại đàn bên nhau',
    ],
  },

  // ==================== GRADE 1 · MODULE 5 ====================
  'g1-m5-eleanor-rigby': {
    kind: 'practice-adaptation',
    lines: [
      // Intro Chorus (4)
      '♪ Vào thẳng điệp khúc C — quạt đều 4 phách sắc nét!',
      '♪ Giữ ngón giữa (2) làm trụ khi chuyển sang Em',
      '♪ Nhìn xem bao người đang lướt qua phố đông',
      '♪ Giữ nhịp dứt khoát — chuẩn bị vào câu chuyện',
      // Verse (8)
      'Giữa khu phố cổ chiều nay mưa lất phất',
      'Có người lặng lẽ bước qua mái hiên xưa',
      'Nhặt từng cánh hoa rơi đầy trên bậc đá',
      'Ánh mắt mơ màng như nhớ chuyện ngày nao',
      'Cửa sổ tầng trên khép hờ sau rèm trắng',
      'Tiếng chuông nhà thờ ngân chậm giữa không gian',
      'Nhịp đàn đi đều kể câu chuyện nhỏ bé',
      'Của những tâm hồn lặng lẽ giữa dòng người',
      // Chorus (8)
      'Nhìn xem bao nhiêu con người đi qua phố',
      'Mỗi người mang theo một giấc mơ riêng mình',
      'Họ từ đâu đến và sẽ đi về đâu',
      'Giữa thành phố rộng đèn sáng suốt đêm thâu',
      'Cứ gảy thật chắc từ C chuyển sang Em',
      'Ngón giữa giữ trụ để tay chẳng bị vấp',
      'Khúc ca kể chuyện vang lên đầy lôi cuốn',
      'Lắng đọng thật lâu khi nốt cuối khép lại',
    ],
  },

  'g1-m5-get-lucky': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Capo 2 bắt tai — dạo vòng Am đầy nhịp điệu',
      '♪ Nhấc mỗi ngón áp út chuyển sang C thật nhanh!',
      '♪ Giữ ngón giữa lướt qua Em gọn gàng',
      '♪ Sang D sáng bừng — chuẩn bị vào lời!',
      // Verse (8)
      'Khi mặt trời lặn xuống phía sau đường chân trời',
      'Giai điệu rộn ràng lại thức giấc trong đêm',
      'Chẳng cần đợi chờ phép màu nào xa lạ',
      'Chỉ cần ta bước tới cùng trái tim say mê',
      'Ánh sao trên cao như đèn sân khấu sáng',
      'Vòng bốn hợp âm cuốn bàn chân đung đưa',
      'Từng chặng đường qua đã đưa ta đến đây',
      'Và đêm nay hứa hẹn thật nhiều niềm vui',
      // Chorus (8)
      'Ta thức suốt đêm để giữ lấy khoảnh khắc',
      'Hòa vào âm nhạc quên hết những âu lo',
      'Chạm vào dây đàn nghe niềm vui lan tỏa',
      'Thức cùng giai điệu đón ánh sáng bình minh',
      'Nâng nhịp cao thêm cho gian phòng bừng sáng',
      'Am rồi C rồi Em về D thật mượt',
      'Đêm nay thật tuyệt khi có bạn bên cạnh',
      'Hát vang khúc ca cho tới lúc rạng đông!',
    ],
  },

  'g1-m5-love-again': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Dạo đầu Em mềm mại theo điệu Old Faithful',
      '♪ Mở sáng sang C trưởng đầy hy vọng',
      '♪ Qua Am sâu lắng — giữ ngón trỏ dựng đứng',
      '♪ Về D ấm áp — sẵn sàng cất giọng hát',
      // Verse (8)
      'Từng có những ngày tưởng tim đã khép cửa',
      'Sợ những câu chuyện cũ lại khiến mình đau',
      'Cất cây đàn gỗ vào một góc thật sâu',
      'Để tháng ngày trôi qua lặng lẽ không lời',
      'Rồi một buổi chiều tia nắng ghé ngang hiên',
      'Một giai điệu lạ khẽ đánh thức trong tim',
      'Nhắc ta rằng đời vẫn còn nhiều điều đẹp',
      'Đang đợi bàn tay mở lại khúc ca xưa',
      // Chorus (8)
      'Và ta lại thấy lòng mình biết rung động',
      'Như lần đầu tiên nghe tiếng đàn ngân vang',
      'Mọi nỗi nghi ngại tan biến theo làn gió',
      'Chỉ còn nhịp đập rộn ràng giữa lồng ngực',
      'Ta lại tin vào những ngày mai tươi sáng',
      'Lại muốn viết tiếp những câu hát yêu thương',
      'Hợp âm vang lên ấm cả một bầu trời',
      'Trái tim đã mở đón niềm vui trở về',
    ],
  },

  // ==================== GRADE 1 · MODULE 6 ====================
  'g1-island-sunshine': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Dạo đầu G vang sáng — chào đón hợp âm mới!',
      '♪ Giữ đều Old Faithful qua hai ô G đầu',
      '♪ Chuyển sang C thật gọn — đưa ngón 2 và 3 cùng lúc',
      '♪ Đẩy qua D rồi vào ngay câu hát nắng sớm!',
      // Verse (8)
      'Sớm mai trên đảo nắng vàng trải bờ cát',
      'Gió biển mặn mòi | thổi căng cánh buồm xanh',
      'Sóng vỗ rì rào hòa cùng tiếng đàn gỗ',
      'Cả vùng trời rộng bừng lên sắc ban mai',
      'Con đường ven biển rợp hàng dừa nghiêng bóng',
      'Tiếng cười rộn rã | gọi ngày mới bắt đầu',
      'Xỏ đôi dép nhẹ bước ra đón bình minh',
      'Hít tràn lồng ngực vị trong lành đại dương',
      // Chorus (8)
      'Nắng sớm đảo xanh rọi sáng cả nụ cười',
      'Điệu nhạc vui tươi đưa tâm hồn bay cao',
      'Chẳng còn muộn phiền của thành phố chật chội',
      'Chỉ còn biển trời với tiếng hát tự do',
      'Giữ chắc vòng G – C – D thật rộn ràng',
      'Quạt đều tay phải như nhịp sóng vỗ bờ',
      'Hát cùng biển xanh một bài ca rạng rỡ',
      'Cho ngày hôm nay mãi ngập tràn ánh dương!',
    ],
  },

  'g1-m6-this-years-love': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Dạo đầu nhịp 6/8: 1-2-3, 4-5-6 thật dịu dàng',
      '♪ Chuyển qua D mềm mại — nhấn nhẹ phách 1 và 4',
      '♪ Em sâu lắng như hơi thở đêm yên bình',
      '♪ Về C êm ái — chuẩn bị cất lời Ballad',
      // Verse (8)
      'Đêm nghiêng rất khẽ bên ô cửa sáng đèn',
      'Giọt mưa thu đọng lại trên tán lá mềm',
      'Cầm tay nhau đi qua mùa gió trở lạnh',
      'Nghe trong ánh mắt một lời hứa dịu êm',
      'Có những điều nhỏ bé mà chẳng thể quên',
      'Một cái nắm tay giữa con phố lên đèn',
      'Thời gian cứ trôi như nhịp 6/8 đung đưa',
      'Mà tình cảm ấy vẫn vẹn nguyên ban đầu',
      // Chorus (8)
      'Mong năm tháng này dịu dàng với đôi ta',
      'Đừng để sóng gió làm phai dấu nụ cười',
      'Đi qua bao mùa nắng rồi lại sang mưa',
      'Vẫn còn nơi đây một bờ vai bình yên',
      'Khúc Ballad chậm ngân trong đêm sâu lắng',
      'Từng tiếng dây rung chạm thẳng vào trái tim',
      'Giữ lấy phút giây ấm áp ngay lúc này',
      'Để giai điệu ấy theo ta suốt đường dài',
    ],
  },

  'g1-m6-hey-joe': {
    kind: 'practice-adaptation',
    lines: [
      // Vòng 1 (4)
      'Này bạn đường ơi | hôm nay đi về đâu',
      'Mang theo cây đàn | trên đôi vai phong trần',
      'Năm hợp âm trưởng nối nhau qua vòng bậc năm',
      'Cứ bước hiên ngang trên con đường đầy nắng gió',
      // Vòng 2 (4)
      'Từ C sang G | rồi lướt nhanh qua D',
      'Thêm A một nhịp | trước khi đáp về E',
      'Chuỗi hợp âm huyền thoại vang lên đầy bản lĩnh',
      'Mỗi lần xoay vòng là tay thêm vững vàng',
      // Vòng 3 (4)
      'Phía trước xa xăm | là chân trời rộng mở',
      'Chẳng ngại thử thách | dẫu đổi hợp âm nhanh',
      'Giữ đều tiếng trống nhịp nhàng dưới bàn chân',
      'Để câu chuyện kể cuốn theo từng dây đàn',
      // Vòng 4 (Outro) (4)
      'Thêm một vòng cuối | C sang G thật tròn',
      'D rồi sang A | không vấp lấy nửa phách',
      'Vang rền trên E đầy tự hào và phóng khoáng',
      '♪ Ngân dài hợp âm E — chinh phục vòng bậc 5!',
    ],
  },

  // ==================== GRADE 1 · MODULE 7 ====================
  'g1-fifties-ballad': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Capo 2 — dạo G thật nhẹ tay (Dynamics nhỏ)',
      '♪ Giữ nhịp chắc chắn như tiếng trống trầm ấm',
      '♪ Em vang khẽ — chuẩn bị kể câu chuyện đêm',
      '♪ Một ô Em nữa rồi bước vào Verse êm dịu',
      // Verse (8)
      'Khi màn đêm buông xuống phủ kín con đường',
      'Và ánh trăng mờ khuất sau những tầng mây',
      'Ta chẳng thấy sợ hãi hay chùn bước chân',
      'Bởi biết luôn có một người bạn ở đây',
      'Dẫu bầu trời kia có lúc nổi giông gió',
      'Hay ngọn núi cao tưởng chừng khó vượt qua',
      'Chỉ cần ngoái lại thấy ánh nhìn tin cậy',
      'Mọi nỗi lo âu bỗng hóa thành nhẹ tênh',
      // Chorus (8)
      'Hãy ở bên nhau nhé khi trời tối dần',
      'Mở rộng lực tay quạt vang khúc điệp khúc!',
      'Đừng rời đi đâu cứ đứng ngay bên cạnh',
      'Cùng nhau đi hết quãng đường còn chông gai',
      'Nếu lúc mệt nhoài muốn buông xuôi tất cả',
      'Hãy nghe điệu nhạc ấm áp gọi tên mình',
      'Chỉ cần có nhau ở sát ngay bên cạnh',
      'Bão giông ngoài kia cũng hóa thành bình yên',
      // Outro (4)
      'Hạ nhẹ lực tay cho đoạn kết lắng sâu',
      'Vòng C – D êm đềm đưa bài về bến đỗ',
      'G trưởng vang lên tròn đầy và ấm áp',
      '♪ Khép bài thật mượt — kiểm soát Dynamics tuyệt vời!',
    ],
  },

  'g1-m7-brown-eyed-girl': {
    kind: 'practice-adaptation',
    lines: [
      // Verse (8)
      'Còn nhớ không em những ngày hè năm ấy',
      'Cơn mưa rào qua ướt đẫm con đường làng',
      'Hai đứa chạy nhanh dưới hàng cây xanh mát',
      'Tiếng cười giòn tan vang khắp cả góc trời',
      'Ta mang cây đàn ra ngồi bên bờ cỏ',
      'Hát những bài ca chẳng nhớ tên tác giả',
      'Ánh mắt nâu tròn long lanh niềm vui trẻ',
      'Giữ mãi mùa hè rực rỡ chẳng phai nhòa',
      // Pre-Chorus (8)
      'Rồi thời gian trôi nhanh như cơn gió thoảng',
      'Mỗi khi nghe lại điệu nhạc cũ thân quen',
      'Ký ức ùa về nguyên vẹn như hôm qua',
      'Lòng bỗng rộn ràng muốn cất tiếng hát vang',
      'Đặt tay trên không định hình sẵn hợp âm',
      'Air Changes mượt theo tốc độ thật sôi nổi',
      'Nào cùng đếm nhịp chuẩn bị vào điệp khúc',
      'Một – hai – ba – bốn, bùng nổ thôi nào!',
      // Chorus (8)
      'La la la la, hát vang cho mùa hè!',
      'Kỷ niệm trong veo sáng lên trong ánh mắt',
      'Quạt đàn rộn rã theo nhịp trống vui tươi',
      'Quay ngược thời gian về những ngày vô tư',
      'La la la la, khúc ca không tuổi ấy',
      'Giữ mãi trong tim sắc nắng của thanh xuân',
      'Đổi nhịp tự tin qua G – C – G – D',
      'Tốt nghiệp Grade 1 với nụ cười rạng ngời!',
    ],
  },

  'g1-acoustic-journey': {
    kind: 'original-song',
    lines: [
      // Intro (4)
      '♪ Dạo đầu Am — thử chơi mà không nhìn xuống cần đàn!',
      '♪ Chuyển mượt sang C trưởng ấm áp',
      '♪ Mở rộng sang G vang sáng cả không gian',
      '♪ Về Dm sâu lắng — sẵn sàng cất lời ca',
      // Verse (8)
      'Từ ngày đầu tiên ngón tay còn đau rát',
      'Tập từng hợp âm đếm chậm một hai ba',
      'Có lúc nản lòng tưởng không sao chuyển kịp',
      'Mà vẫn kiên trì cầm đàn mỗi tối qua',
      'Hôm nay nhìn lại chặng đường đầy đáng nhớ',
      'Bảy mô-đun dài ta đã bước đi qua',
      'Hợp âm mở rộng nghe thanh âm trong trẻo',
      'Cây đàn trên tay giờ hóa người bạn thân',
      // Chorus (8)
      'Vang lên đi nào hành trình Campfire ơi',
      'Đêm nay ta hát mừng chặng đầu trọn vẹn',
      'Ngọn lửa đam mê cháy sáng hơn bao giờ',
      'Gọi những chân trời mới mẻ ở phía trước',
      'Dẫu sang Grade 2 còn bao điều thử thách',
      'Ta vẫn tự tin giữ nhịp đập trong tim',
      'Cảm ơn đôi tay chẳng ngại bao ngày tập',
      'Khúc ca trưởng thành ngân mãi giữa đêm sao',
    ],
  },

  // ==================== GRADE 1 · CAPSTONE: THINHNGER LAST COURSE ====================
  'g1-tlc-jolene': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Kẹp Capo 4 — vào nhịp Folk dồn đều trên Am',
      '♪ Cổ tay phải lắc liên tục giữ tiếng đàn sáng rõ',
      '♪ Chuẩn bị ngón áp út lướt nhanh sang C trưởng',
      '♪ Hít sâu ở phách 4 — bắt đầu điệp khúc đầu tiên!',
      // Chorus (8)
      'Này gió cao nguyên xin hãy ngừng thổi vội',
      'Đem ánh nắng vàng đậu xuống bậc hiên xưa',
      'Tiếng đàn ngân vang giữa chiều rơi hối hả',
      'Gọi kỷ niệm về theo nhịp bước thật nhanh',
      'Bàn tay không ngừng giữ vòng G vang sáng',
      'Nghe tiếng dây rung dồn dập giữa mênh mang',
      'Quay về Am như lời thì thầm tha thiết',
      'Khúc hát cuối khóa khởi động thật tự tin',
      // Verse (8)
      'Mái tóc bay trong làn mây chiều rực rỡ',
      'Ánh mắt dịu dàng như suối nước đầu nguồn',
      'Con đường đất đỏ in dấu bao ngày tập',
      'Từng hợp âm quen giờ chuyển chẳng ngập ngừng',
      'Từ C qua G tay trái bung thật gọn',
      'Giữ đều lực phím không để nhịp chùng xuống',
      'Tiếng đàn mộc mạc vang khắp căn phòng nhỏ',
      'Đưa ta bước qua thử thách đầu tiên rồi',
      // Outro Chorus (8)
      'Vang lên một lần nữa khúc ca rộn rã',
      'Am sang C mượt như hơi thở tự nhiên',
      'G trưởng bung tròn nối liền không chút vấp',
      'Nhịp trống phía sau nâng từng nhát quạt đều',
      'Gió vẫn hát cùng dây đàn trên ngón tay',
      'Ánh chiều lấp lánh trên phím gỗ thân quen',
      'Khép lại bài mở màn đầy hào hứng',
      '♪ Ngân trọn Am — sẵn sàng sang bài số 2!',
    ],
  },

  'g1-tlc-country-roads': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Capo ngăn 2 — Old Faithful nhẹ nhàng trên G',
      '♪ Giữ tay phải lắc đều qua phách 3 quạt gió',
      '♪ Verse quạt khẽ và ấm để dành lực cho Chorus',
      '♪ Sẵn sàng cất lời theo hành trình đường quê',
      // Verse (8)
      'Gần tới chân trời nơi dãy núi xanh rì',
      'Sương sớm nhẹ trôi phủ kín con sông dài',
      'Hàng cây cổ thụ đứng soi mình dưới nắng',
      'Làn gió êm đềm thổi qua mái nhà quen',
      'Con đường uốn lượn băng qua đồi thông mát',
      'Nhớ tiếng cười xưa vang giữa buổi chiều tà',
      'Đặt tay lên C nghe lòng thêm ấm áp',
      'Về lại G trưởng chuẩn bị bung điệp khúc!',
      // Chorus (8)
      'Đưa ta về thôi con đường quê thân thuộc',
      'Nơi ánh đèn vàng chờ bước chân quay về',
      'Em trầm ấm hòa cùng C tươi sáng',
      'Tiếng đàn bung rộng vang khắp cả không gian',
      'Hát thật vang lên giữa bầu trời lộng gió',
      'D trưởng dẫn lối về khúc hát tuổi thơ',
      'Một vòng C nữa nghe tim thêm rộn rã',
      'Về G tròn đầy giữa tiếng vỗ tay vui',
      // Outro Chorus (8)
      'Đưa ta về thôi nơi bình yên nhất ấy',
      'Quạt Old Faithful chắc nhịp chẳng hề rung',
      'Nghe từng hợp âm ngân vang đầy cảm xúc',
      'Lực tay mạnh nhẹ làm bài hát có hồn',
      'Từ G qua D rồi lướt êm sang Em',
      'Nối gọn về C mà không cần nhìn xuống',
      'Một nhịp cuối cùng đầy tự hào rạng rỡ',
      '♪ Ngân dài G trưởng — trọn vẹn bài số 2!',
    ],
  },

  'g1-tlc-last-christmas': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Dạo nhanh một vòng C – Am – Dm – G chuẩn bị',
      '♪ Chú ý chuyển Am sang Dm thật gọn cổ tay',
      '♪ Dựng cong ngón áp út cho dây 1 Dm kêu trong',
      '♪ Chuẩn bị vào Chorus với Old Faithful 106 BPM',
      // Chorus (8)
      'Đêm đông năm nào ánh đèn vàng lấp lánh',
      'Tiếng chuông ngân dài dọc khắp phố thân quen',
      'Hợp âm Am ngân lên bao thương nhớ',
      'Gió lạnh ùa về mà lòng vẫn dịu êm',
      'Rê thứ vang lên nghe mùa đông rất khẽ',
      'Tuyết trắng nhẹ rơi trên khung cửa nhỏ xinh',
      'Bung tròn G trưởng cho niềm vui trở lại',
      'Hứa với lòng mình năm mới thật rạng ngời',
      // Verse (8)
      'Bước giữa dòng người trong chiều đông rộn rã',
      'Giai điệu quen thuộc vang khắp góc quán nhỏ',
      'Ánh mắt chạm nhau trao nụ cười ấm áp',
      'Kỷ niệm ngày xưa hóa thành khúc nhạc vui',
      'Ngón tay hôm nay bấm Dm thật vững',
      'Chuyển đều hai ô không một chút ngập ngừng',
      'Lướt sang G trưởng giữ cổ tay thật mềm',
      'Đẩy nhẹ nhịp chân bước vào điệp khúc hai',
      // Chorus 2 (8)
      'Đêm đông năm nay tiếng đàn vang rộn rã',
      'Old Faithful đều tăm tắp suốt tám ô',
      'Từ C sang Am chỉ một ngón áp út',
      'Nhẹ nhàng đưa xuống Dm tròn tiếng ngân',
      'Giữ trọn dây một kêu trong không bị tịt',
      'Nghe sắc hợp âm trầm lắng thật dễ chịu',
      'Lướt về G trưởng mở bung đoạn kết sáng',
      '♪ Đáp gọn về C trưởng — hoàn thành chặng Trung bình!',
    ],
  },

  'g1-tlc-a-girl-like-you': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Capo 3 · 118 BPM — vào vòng Am mạnh mẽ',
      '♪ Chia đôi ô nhịp: Dm phách 1–2 → Em phách 3–4!',
      '♪ Về Am chắc nhịp — giữ tay phải không khựng',
      '♪ Chia đôi Dm → Am — sẵn sàng vào Verse!',
      // Verse (8)
      'Chưa từng gặp ai mang ánh nhìn cuốn hút',
      'Đổi nhanh Dm qua Em đúng ngay phách ba',
      'Bước chân dồn dập trên đại lộ rực sáng',
      'Nhịp đàn cuộn trào theo Dm rồi về Am',
      'Âm thanh thứ trầm vang lên đầy khí chất',
      'Tay trái chuyển gọn Dm sang Em thật nhanh',
      'Chẳng cần cầu kỳ chỉ ba hợp âm thứ',
      'Mà cả không gian như bừng lửa đêm nay',
      // Chorus (8)
      'Một khúc nhạc Rock khiến tim đập rộn ràng',
      'Dm lướt qua Em nghe thật gắt và chắc',
      'Giữ đều cổ tay trên 118 nhịp phút',
      'Chuyển về Am rồi lặp vòng thật sắc nét',
      'Mở trọn một ô Dm ngân dày trầm ấm',
      'Đẩy thẳng sang Em rực sáng cả gian phòng',
      'Quay lại Am giữ vững đà không hụt hơi',
      'Một cú chia đôi Dm sang Em bùng nổ!',
      // Outro (4)
      'Còn bốn ô cuối giữ nhịp thật quyết liệt',
      'Chia đôi Dm – Em gọn gàng không trượt nhịp',
      'Về Am chắc chắn khép lại bản Rock thứ',
      '♪ Dừng gọn phách cuối — vượt qua bài chia ô đầu tiên!',
    ],
  },

  'g1-tlc-beautiful-things': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Capo 3 · Nhịp 6/8 (1-2-3 · 4-5-6) — quạt thật khẽ C',
      '♪ Đung đưa nhẹ nhàng sang G trưởng ấm áp',
      '♪ Lướt êm qua D — nhấn nhẹ phách 1 và phách 4',
      '♪ Dừng mềm ở Em — chuẩn bị cất lời sâu lắng',
      // Verse (8)
      'Có những buổi chiều lặng im nghe gió thổi',
      'Nhìn lại chặng đường đã đi suốt bao ngày',
      'Những điều đẹp đẽ đến bên ta thật khẽ',
      'Khiến tim muốn giữ mãi khoảnh khắc hôm nay',
      'Đừng để thời gian cuốn trôi đi vội vã',
      'Từng tiếng dây đàn như lời gửi yêu thương',
      'Quạt dần lớn hơn ở ô D chuẩn bị',
      'Tích đầy năng lượng để bùng nổ Chorus!',
      // Chorus (8)
      'Xin giữ lại đây những điều tuyệt đẹp nhất!',
      'Bung mạnh cả sáu dây G vang trời rộng',
      'Đẩy hết cảm xúc theo nhịp 6/8 cuộn trào',
      'Em trầm sâu nâng câu hát lên đỉnh cao',
      'Một lần nữa C sáng rực đầy khao khát',
      'G trưởng hòa vang cùng nhịp trống dồn dập',
      'Dẫn qua D sáng bừng cả khung trời tối',
      'Để Em ngân dài đầy xúc cảm khôn nguôi',
      // Outro (4)
      'Hạ dần lực tay nghe không gian lắng lại',
      'G trưởng dịu êm như ánh nắng cuối ngày',
      'Một nhịp D khẽ khép lại câu chuyện đẹp',
      '♪ Ngân trọn sáu phách về G — thật nhiều cảm xúc!',
    ],
  },

  'g1-tlc-yellow-submarine': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Dạo đầu tươi vui G trưởng — 110 BPM',
      '♪ Lướt nhanh sang D trưởng sáng rực',
      '♪ Đáp êm về C rồi chuẩn bị quay lại G',
      '♪ Nở nụ cười thật tươi — ra khơi thôi nào!',
      // Verse (8)
      'Nơi thị trấn nhỏ nằm bên bờ biển xanh',
      'Có người thủy thủ kể chuyện muôn đại dương',
      'Ông dong buồm lớn hướng về phía mặt trời',
      'Tìm thấy miền đất đầy sắc màu diệu kỳ',
      'Xuống Em nhé rồi sang ngay Am mượt',
      'Chỉ dời một ngón đáp trọn vào hợp âm C',
      'Đẩy lên D trưởng mở cánh cửa điệp khúc',
      'Tất cả bạn bè cùng hát vang trên tàu!',
      // Chorus (8)
      'Ta cùng dong thuyền trên con tàu màu vàng',
      'Con tàu màu vàng vượt sóng ra khơi xa!',
      'D trưởng rộn rã gõ nhịp theo tiếng cười',
      'Hát vang thật lớn chẳng ngại gió đại dương',
      'Giữ đều hai ô D chắc tay không vội',
      'Cổ tay thả lỏng cho từng nhát quạt giòn',
      'Quay về G trưởng reo vui cùng bạn hiền',
      'Con tàu màu vàng chở đầy ước mơ xanh!',
      // Outro Chorus (4)
      'Thêm một vòng ngắn khép lại chuyến hải trình',
      'Năm hợp âm mở nối nhau thật trôi chảy',
      'C về G sáng bừng niềm vui âm nhạc',
      '♪ Kết gọn phách 1 — hoàn thành chặng Trung bình – Khá!',
    ],
  },

  'g1-tlc-somebody-to-love': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Capo 2 · Rock 8th 118 BPM — quạt xuống đều tay trên Em!',
      '♪ Chia đôi nhanh Em → D ngay phách 3!',
      '♪ Giữ lực Rock chắc chắn trở về Em',
      '♪ Chia đôi Em → A — giữ ngón sẵn sàng vào Verse!',
      // Verse (8)
      'Khi ánh sáng ngoài kia bỗng hóa mịt mờ',
      'Chuyển chớp nhoáng Em sang D chẳng hề trễ',
      'Khi bao bộn bề làm tim nghe trống trải',
      'Lướt gọn Em sang A giữ vững nhịp Rock',
      'Đừng đứng yên chờ đợi điều kỳ diệu đến',
      'Định hình sẵn tay trên không qua Em – D',
      'Gõ mạnh bàn chân giữ nhịp bốn phách chắc',
      'Mở rộng A trưởng đẩy thẳng lên điệp khúc!',
      // Chorus (8)
      'Ai cũng cần một vòng tay để sẻ chia!',
      'D trưởng bùng lên theo tiếng trống rộn ràng',
      'Chia đôi Em → A cực gọn ở phách ba',
      'Đáp dứt khoát xuống Em đầy khí thế Rock',
      'Hát lớn hơn nữa qua G trưởng vang dày',
      'Chuyển nhanh về D giữ cổ tay thật đều',
      'Cú chốt A → G chia đôi đầy kịch tính',
      'Trở về Em ngân vang rực lửa đam mê!',
      // Outro (4)
      'Bốn ô cuối cùng thử thách Air Changes!',
      'Em sang A rồi nối liền G sang D',
      'Tay trái đáp đồng loạt không rời từng ngón',
      '♪ Chốt mạnh Em — chinh phục bài số 7 tốc độ cao!',
    ],
  },

  'g1-tlc-how-to-save-a-life': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Capo 3 · Old Faithful 120 BPM — khởi động G',
      '♪ Chuyển êm sang D — giữ cổ tay thật nhẹ và nhanh',
      '♪ Lướt về Em đều đặn không để nhịp trượt',
      '♪ Dẫn qua D trưởng — chuẩn bị kể câu chuyện Verse',
      // Verse (8)
      'Bước chậm bên nhau trên con phố vắng người',
      'Lời nói ngập ngừng chẳng biết bắt đầu sao',
      'Anh ngồi lắng nghe giữa chiều rơi tĩnh lặng',
      'Mong sao tìm thấy một lối rẽ bình yên',
      'Từng giây trôi qua nghe lòng bao trăn trở',
      'G nối sang D rồi mở nhẹ sang C',
      'Tiếng đàn mộc mạc thay cho vạn lời khuyên',
      'Đẩy qua D trưởng mở bùng đoạn điệp khúc!',
      // Chorus (8)
      'Ta đã lạc nhau từ khúc rẽ nào đây?',
      'C sang D rồi đáp gọn xuống Em',
      'Bung rộng hợp âm G vang đầy da diết',
      'Old Faithful chạy mượt ở 120 nhịp phút',
      'Một lần nữa C – D đầy khắc khoải',
      'Chuyển Am sang Em nghe sâu lắng khôn nguôi',
      'Từng hợp âm mở nối nhau như dòng chảy',
      'Thức trắng đêm dài giữ lại một người thương',
      // Outro Chorus (8)
      'C trưởng rực lên thắp niềm tin trở lại',
      'Dẫn qua D sáng rồi đáp êm về Em',
      'G trưởng bao dung ôm trọn cả bầu trời',
      'Cổ tay vẫn đều chẳng hề mỏi hay gấp',
      'C sang D lần cuối thật trọn vẹn',
      'Giữ đều lực phím vang sáng suốt bốn phách',
      'Về lại G trưởng khép khúc ca sâu sắc',
      '♪ Ngân dài phách cuối — vượt qua thử thách 120 BPM!',
    ],
  },

  'g1-tlc-heroes': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Rock 8th 112 BPM — nhấn rõ phách 2 và phách 4 trên D!',
      '♪ Giữ sức bền cổ tay phải đều tăm tắp',
      '♪ Mở rộng sang G trưởng vang dày cả 6 dây',
      '♪ Thêm một ô G — sẵn sàng cất tiếng hát!',
      // Verse (8)
      'Ước gì đôi ta như đàn cá tung tăng',
      'Vượt qua sóng lớn hướng về phía chân trời',
      'Chẳng gì ngăn nổi bước chân người dũng cảm',
      'Hôm nay ta đứng vững vàng giữa gió sương',
      'D trưởng rền vang tiếp sức mạnh bền bỉ',
      'Nhịp Rock 8th đẩy cả khán phòng dậy sóng',
      'Sang G trưởng rộng mở tràn đầy hy vọng',
      'Chuẩn bị tinh thần cho điệp khúc 12 ô!',
      // Chorus (12)
      'Dẫu chỉ một ngày ta vẫn là anh hùng!',
      'C trưởng ngân vang rực sáng giữa màn đêm',
      'Bật mạnh sang D trưởng đầy kiêu hãnh',
      'Giữ lửa cổ tay không giảm nửa phần trăm',
      'Xuống Am lắng sâu đầy chiều sâu cảm xúc',
      'Chuyển gọn sang Em trầm ấm mà kiên cường',
      'Quay về D trưởng bừng lên ngọn lửa mới',
      'Hai ô D chắc nịch đẩy tới cao trào',
      'Một nhịp C sáng nối sang G rộng lớn',
      'Cả sáu dây đàn hòa chung tiếng reo vang',
      'Về D trưởng khẳng định niềm tin chiến thắng',
      'Hôm nay ta đã là anh hùng của riêng mình!',
      // Outro (4)
      'Bốn ô kết bài vang rền đầy tự hào',
      'C nối sang G rồi đáp chắc về D',
      'Giữ đều lực đánh đến tận nhịp cuối cùng',
      '♪ Chốt dứt khoát D trưởng — chỉ còn trùm cuối số 10!',
    ],
  },

  'g1-tlc-mrs-robinson': {
    kind: 'practice-adaptation',
    lines: [
      // Intro (4)
      '♪ Capo 2 · Trùm cuối 6 hợp âm mở! Khởi đầu E trưởng',
      '♪ Trượt ngón trỏ dây 3 chuẩn bị lướt sang A',
      '♪ Đáp êm về A trưởng giữ nhịp Folk 104 BPM',
      '♪ Hít sâu — sẵn sàng đi xuyên 6 hợp âm Grade 1!',
      // Verse (8)
      'Chào ngày mới nhé người bạn đồng hành ơi',
      'Con đường âm nhạc giờ mở rộng thênh thang',
      'Từ E sang A bàn tay thật điêu luyện',
      'Chẳng còn bỡ ngỡ như những buổi đầu tiên',
      'Tiến sang D trưởng rồi bung tròn sang G',
      'Ngón tay tự tìm về đúng ngăn không sai',
      'Đặt xuống C trưởng sáng trong đầy rạng rỡ',
      'Chốt câu bằng Am dịu dàng đầy tinh tế',
      // Chorus (8)
      'Nào cùng hát vang mừng chặng đường tốt nghiệp!',
      'G trưởng đầy đặn vang khắp cả không gian',
      'Sang C thật gọn rồi chuyển mượt sang Am',
      'Nhịp Folk bốn bốn rộn rã tiếng cười vui',
      'Quay về G trưởng chuẩn bị ô chia đôi',
      'Đổi nhanh D → C ngay phách ba thật chất!',
      'Trở về G vững chãi chẳng chút chần chừ',
      'Chuẩn bị tinh thần cho điệp khúc cuối cùng!',
      // Final Chorus (8)
      'Đi trọn vòng cuối qua E trưởng vang dày',
      'Trượt ngay sang A giữ nhịp trống thật đều',
      'Chia đôi D → G mượt như tay đàn thực thụ',
      'Đáp xuống C trưởng nghe thanh âm trong trẻo',
      'Chạm Am sâu lắng nối liền vòng chia đôi',
      'G → D thật gọn rồi tiếp nối C → D!',
      'Bùng nổ năng lượng cho ô nhịp cuối cùng',
      '♪ Ngân vang G trưởng — CHÚC MỪNG TỐT NGHIỆP GRADE 1!',
    ],
  },

  // ==================== GRADE 2 ====================
  'g2-twelve-bar-blues-a': {
    kind: 'original-song',
    lines: [
      // Chorus 1 (12-Bar)
      'Sáng thức dậy sớm nghe gió thổi ngang hiên',
      'Pha ly cà phê đậm vị Blues cổ điển',
      'Nhịp Shuffle đung đưa dài ngắn thật tự nhiên',
      'Bốn ô A7 mở lối câu chuyện riêng',
      'Sang D7 nhé cho sắc màu thêm sâu lắng',
      'Đàn ngân rung nhẹ theo bàn chân gõ đều',
      'Quay về A7 giữ lửa không hề vơi',
      'Giữa buổi chiều chậm nghe lòng thật thảnh thơi',
      'Đẩy lên E7 ở ô chín thật chất',
      'Lùi về D7 mềm mại rồi đáp A7',
      'Turnaround gọi vòng mới sắp bắt đầu',
      'Đưa E7 dẫn đường cho Chorus số hai!',
      // Chorus 2 (12-Bar)
      'Quick Change thú vị ghé ngang ngay ô hai',
      'Chạm D7 sớm rồi quay về A7 ngay',
      'Cảm giác Blues chạy rần rật trong đầu ngón',
      'Chẳng cần cầu kỳ mà nghe vẫn thật hay',
      'Hai ô D7 ngân lên đầy phóng khoáng',
      'Thả lỏng cổ tay cho nhịp Swing thật tròn',
      'Trở về A7 bước chân đi khoan thai',
      'Nghe tiếng bass trầm nâng cả bài lên cao',
      'Vào đoạn kết E7 vang lên đầy khí chất',
      'Lướt qua D7 mượt như dòng sông chiều',
      'Hạ cánh A7 trọn vẹn cả mười hai ô',
      '♪ Kết Blues gọn gàng — đậm chất phòng trà!',
    ],
  },

  'g2-country-train': {
    kind: 'original-song',
    lines: [
      // Intro (4)
      '♪ Nhịp Boom-Chick rộn ràng như bánh tàu lăn đều!',
      '♪ Nhấn rõ dây bass ở phách 1 và phách 3',
      '♪ Lướt qua D7 giòn giã rồi về G',
      '♪ Còi tàu hú vang — chuẩn bị khởi hành!',
      // Verse (8)
      'Tiếng bánh sắt gõ nhịp trên đường ray dài',
      'Chuyển sang G7 dẫn đường mở khúc mới',
      'Đoàn tàu lướt nhanh qua thảo nguyên xanh ngát',
      'Bỏ lại phía sau phố thị đầy khói mây',
      'Gió lùa khung cửa mang hương cỏ đồng nội',
      'Điệu nhạc Country rộn rã suốt toa tàu',
      'Hành khách gõ tay hòa cùng tiếng guitar',
      'Mỗi ga đi qua thêm một câu chuyện vui',
      // Chorus (8)
      'Chạy đi tàu ơi về phía mặt trời lên',
      'Nhịp Boom-Chick đều chẳng ngại đường xa xôi',
      'Cánh đồng bát ngát trải dài hai bên lối',
      'Khúc ca tự do vang vọng khắp núi đồi',
      'Từ D7 sáng đưa ta quay về nhà',
      'Tiếng đàn giòn tan hòa tiếng cười rộn rã',
      'Chuyến tàu âm nhạc đưa ước mơ bay xa',
      'Cập bến bình yên trong ánh nắng chiều tà',
    ],
  },

  'g2-power-rock-anthem': {
    kind: 'original-song',
    lines: [
      // Riff Intro (4)
      '♪ Riff Power Chord E5 — tựa nhẹ cạnh tay Palm Mute!',
      '♪ Trượt gọn lên G5 — chỉ đánh 2-3 dây trầm',
      '♪ Bùng mạnh A5 đầy uy lực sân khấu',
      '♪ Quay lại G5 — sẵn sàng hát Rock thật đã!',
      // Verse (8)
      'Khởi động âm thanh cho sân khấu rực lửa',
      'Bàn tay Palm Mute giữ tiếng đàn sắc bén',
      'Trượt nhanh qua G5 rồi bật lên A5',
      'Nhịp Rock dồn dập khiến ai cũng đứng lên',
      'Đèn pha rọi sáng qua màn khói trắng mờ',
      'Tiếng bass trầm sâu rung lên dưới gót giày',
      'C5 rồi D5 đẩy năng lượng cao vút',
      'Sẵn sàng bùng nổ khi vào đoạn điệp khúc!',
      // Chorus (8)
      'Vang rền lên đi khúc Rock của đam mê!',
      'Mở tay thả tiếng cho Power Chord gầm vang',
      'E5 dẫn lối qua G5 đầy khí thế',
      'Không gì cản bước khi nhịp tim hòa chung',
      'C5 rồi D5 bật cao hơn lần trước',
      'Giơ cao phím đàn hòa tiếng reo hò xa',
      'Bản anthem này dành cho người kiên định',
      '♪ Kết đanh trên E5 — quá chất Rock!',
    ],
  },

  'g2-fingerstyle-etude': {
    kind: 'original-song',
    lines: [
      // Intro (4)
      '♪ Rải P-i-m-a thật đều tay trên Am',
      '♪ Ngón cái P chạm dây trầm, i-m-a ngân dây sáng',
      '♪ G trưởng vang tròn như giọt sương rơi khẽ',
      '♪ Em dịu dàng mở lối vào khúc dân ca',
      // Part A (8)
      'Chiều buông tĩnh lặng bên dòng sông nước biếc',
      'Con đò nhỏ khẽ trôi qua rặng tre xanh',
      'Từng nốt rải đều như giọt nước long lanh',
      'Chạm vào mặt hồ lan thành bao vòng sóng',
      'Mùi hương lúa mới quyện theo làn gió nhẹ',
      'Cánh cò trắng muốt bay về phía hoàng hôn',
      'Bốn ngón tay phải đan thành dải lụa mềm',
      'Ngân lên điệu nhạc dịu dàng của quê hương',
      // Part B (8)
      'Ánh trăng đầu tháng nghiêng soi trên mái ngói',
      'Tiếng dế ngoài vườn hòa nhịp cùng dây tơ',
      'Chẳng cần vội vã cứ để âm thanh thở',
      'Mỗi nốt buông ra là một khoảng bình yên',
      'C trưởng ấm áp nối qua Em sâu lắng',
      'Dắt tay người nghe về miền ký ức hiền',
      'Khúc rải dây mộc lắng đọng trong đêm thanh',
      '♪ Ngân dài nốt cuối Am — êm ái tuyệt vời',
    ],
  },

  'g2-crossing-f-barre': {
    kind: 'original-song',
    lines: [
      // Intro (4)
      '♪ Dạo C trưởng — thả lỏng ngón cái sau cần đàn',
      '♪ G trưởng vang đầy — chuẩn bị tâm thế vững vàng',
      '♪ Am êm dịu — hít thở đều trước hợp âm F',
      '♪ Đặt ngón trỏ chặn gọn ngăn 1 cho F Barre!',
      // Verse (8)
      'Ai học guitar cũng từng gặp ngọn núi',
      'Hợp âm Fa chặn tưởng như chẳng thể qua',
      'Ngón trỏ hơi mỏi dây đàn đôi lúc tịt',
      'Nhưng chỉ cần kiên nhẫn từng chút mỗi ngày',
      'Kéo cùi chỏ nhẹ nghiêng cạnh ngón trỏ xuống',
      'Nghe từng dây một cất tiếng thật rõ ràng',
      'Khoảnh khắc cả sáu dây cùng ngân trong trẻo',
      'Lòng vỡ òa vui như vừa chạm đỉnh cao',
      // Chorus (8)
      'Bước qua hợp âm F mở cả chân trời mới',
      'Hàng trăm bài hát giờ nằm gọn trong tay',
      'Không còn e ngại những thế bấm chặn nữa',
      'Mỗi ngày rèn luyện sẽ hóa thành thói quen',
      'Từ F sang G rồi đáp về C sáng',
      'Nghe vòng Pop bốn hợp âm thật tròn đầy',
      'Chúc mừng bạn nhé vượt qua cửa ải lớn',
      'Cứ tự tin chơi khúc nhạc của riêng mình!',
    ],
  },

  'g2-midnight-six-eight': {
    kind: 'original-song',
    lines: [
      // Intro (4)
      '♪ Đêm chậm 6/8 — đếm 1-2-3, 4-5-6 khoan thai',
      '♪ Em vang trầm lắng dưới ánh đèn khuya',
      '♪ C trưởng mở ra hơi ấm dịu nhẹ',
      '♪ D7 dẫn lối dịu dàng — vào câu hát đầu',
      // Verse (8)
      'Khuya rồi phố ngủ dưới màn sương rất mỏng',
      'Chỉ còn ngọn đèn vàng thức cùng cây đàn',
      'Nhịp 6/8 chầm chậm ru từng suy nghĩ lắng',
      'Màu D7 lạ mang chút nhớ dịu êm',
      'Ngoài hiên lá khẽ chạm nhau trong gió đêm',
      'Một bản nhạc chậm đủ làm lòng ấm lại',
      'Đôi tay thả lỏng đi theo hai cụm phách',
      'Để từng hợp âm trôi nhẹ giữa không gian',
      // Chorus (8)
      'Cứ để đêm nay trôi chậm thêm một chút',
      'Cho tiếng đàn mộc vỗ về những mệt nhoài',
      'Ánh sao ngoài cửa dịu dàng như lời chúc',
      'Ngủ thật ngon nhé mọi âu lo tạm quên',
      'Vòng C – D7 đưa giai điệu lắng sâu',
      'Rồi khép lại tròn trên hợp âm G ấm',
      'Một khúc ru đêm dành riêng cho chính mình',
      '♪ Ngân nhẹ phách cuối trong màn đêm yên bình',
    ],
  },

  // ==================== GRADE 3 ====================
  'g3-indie-barre-groove': {
    kind: 'original-song',
    lines: [
      // Intro (4)
      '♪ Lưới móc kép 16th (1-e-&-a) — cổ tay linh hoạt!',
      '♪ G trưởng mượt mà theo nhịp Indie hiện đại',
      '♪ Am dẫn nhịp gọn gàng qua từng ô',
      '♪ F Barre chắc tiếng — chuẩn bị vào lời!',
      // Verse (8)
      'Quán nhỏ cuối ngõ mở đĩa nhạc Indie quen',
      'Bỗng chuyển Bm sắc thái thật tinh tế',
      'Tách trà chiều nguội bên cuốn sổ ghi chép',
      'Nắng xiên qua kính rọi sáng góc bàn gỗ',
      'Giữ đều tay phải lướt trên lưới móc kép',
      'Thả nhẹ lực bấm giữa những lần đổi thế',
      'Từ F sang G cảm nhận groove cuốn hút',
      'Từng ô nhịp nối nhau đầy sắc màu mới',
      // Chorus (8)
      'Chạy theo giai điệu tự do của tuổi trẻ',
      'Đừng ngại đổi màu qua cả F lẫn Bm',
      'Tiếng đàn sắc nét hòa nhịp trống phóng khoáng',
      'Cả không gian bỗng trở nên thật sống động',
      'F rồi Bm chuyển mượt không chút ngập ngừng',
      'Cổ tay dẻo dai dẫn dắt cả bản nhạc',
      'Một bản Indie mang đậm dấu ấn riêng',
      'Khép lại tròn trịa trên hợp âm C sáng!',
    ],
  },

  'g3-sus-add9-colors': {
    kind: 'original-song',
    lines: [
      // Intro (4)
      '♪ Capo 2 — khóa chặt ngón 3 & 4 ở ngăn 3 dây 2 và 1!',
      '♪ Lướt sang G thật mượt không cần nhấc ngón trụ',
      '♪ Dsus4 lấp lánh chất âm mở đầy mơ màng',
      '♪ Cadd9 sáng trong — chuẩn bị vào lời ca',
      // Verse (8)
      'Mưa vừa tạnh hạt bầu trời trong như ngọc',
      'Ánh nắng cầu vồng khẽ đậu trên ban công',
      'Hai nốt cao ngân suốt bài như chuông gió',
      'Khiến từng hợp âm hóa thành bức tranh màu',
      'Em7 dịu dàng hòa vào G trong trẻo',
      'Cadd9 mở ra khoảng trời rộng mênh mông',
      'Dsus4 treo nhẹ một nhịp đầy xao xuyến',
      'Chờ giây phút vỡ òa ở đoạn điệp khúc',
      // Chorus (8)
      'Sắc màu Sus và Add9 thật diệu kỳ làm sao',
      'Chỉ dịch hai ngón mà âm thanh đổi khác hẳn',
      'Nghe G chuyển Em7 | mượt như làn mây trắng',
      'Cadd9 ngân vang chạm vào miền ký ức xanh',
      'Đung đưa theo lưới móc kép thật tinh tế',
      'Để hai dây mỏng lấp lánh suốt câu hát',
      'Cả gian phòng ngập trong thanh âm trong vắt',
      '♪ Ngân dài G sáng — sắc màu đầy chất thơ',
    ],
  },

  'g3-hammer-folk-groove': {
    kind: 'original-song',
    lines: [
      // Intro (4)
      '♪ Lắng nghe đường bass đi xuống: C (dây 5 ngăn 3)...',
      '♪ ...qua G/B (dây 5 ngăn 2) cực mượt...',
      '♪ ...xuống Am (dây 5 buông) — thêm Hammer-on dây 4!',
      '♪ ...đáp về F ấm áp — chuẩn bị vào lời Folk!',
      // Verse (8)
      'Con đường ven núi uốn lượn theo sườn dốc',
      'Đường bass bước xuống nối nhịp thật dịu dàng',
      'Nhấn nhẹ Hammer-on nghe tiếng đàn biết nói',
      'Như dòng suối nhỏ len lỏi giữa rừng xanh',
      'Chiều nghiêng trên cỏ gió lay cành hoa dại',
      'Dsus2 thoáng qua mang chút gió cao nguyên',
      'Mỗi bước chân đi là một câu chuyện đẹp',
      'Ghi vào trang nhật ký của người lữ hành',
      // Chorus (8)
      'Hát giữa mây trời khúc Folk đầy phóng khoáng',
      'Từ F sang C rồi trượt nhẹ qua G/B',
      'Âm trầm dẫn lối nghe mềm như hơi thở',
      'Hòa vào không gian bao la nắng gió chiều',
      'Dsus2 trong trẻo mở ra niềm hân hoan',
      'Gửi theo tiếng đàn lời chào tới phương xa',
      'Về lại C trưởng ấm áp và trọn vẹn',
      '♪ Ngân dài nốt cuối — tinh tế từng ngón bấm',
    ],
  },

  'g3-minor-barre-ballad': {
    kind: 'original-song',
    lines: [
      // Intro (4)
      '♪ Dạo đầu Bm (thế chặn A-shape ngăn 2) sâu lắng',
      '♪ Mở sang G ấm áp đầy tương phản cảm xúc',
      '♪ Qua D sáng dịu như tia nắng cuối ngày',
      '♪ Về A trưởng — trượt gọn khối 3 ngón lên Bm!',
      // Verse (8)
      'Hoàng hôn tím ngắt buông trên bến sông cũ',
      'Chiếc lá cuối mùa khẽ rơi theo gió thu',
      'Bản Ballad Si thứ ngân lên đầy tâm sự',
      'Gợi nhớ bao ngày tháng đẹp đã đi qua',
      'Trượt tay lên ngăn hai thế chặn thật gọn',
      'G và A trưởng nâng câu hát vút cao',
      'Từng lời ca chậm chạm sâu vào nỗi nhớ',
      'Mà vẫn dịu dàng không bi lụy u buồn',
      // Chorus (8)
      'Dẫu mùa thu đi qua để lại khoảng trời vắng',
      'Ánh sáng ngày mai vẫn chờ phía chân mây',
      'Từ G qua D rồi sang A thật rộng mở',
      'Trở lại Bm tròn đầy và bản lĩnh hơn',
      'Cảm ơn những cung bậc thăng trầm của nhạc',
      'Dạy ta biết trân quý từng phút giây này',
      'Khúc Ballad Si thứ ngân dài trong chiều muộn',
      '♪ Khép lại êm đềm — thế chặn Bm đã rất vững!',
    ],
  },

  'g3-am-pentatonic-jam': {
    kind: 'original-song',
    lines: [
      // Jam Cycle 1 (8)
      'Mở không gian Jam trên vòng La thứ ấm',
      'Giữ nền nhịp vững để câu solo bay lên',
      'Sang Dm thêm chút chiều sâu đầy cảm xúc',
      'Thử chạy ba nốt Pentatonic ở ngăn năm',
      'Quay về Am dừng chân ngay nốt chủ La',
      'Hợp âm F mở ra khoảng lặng mênh mang',
      'E7 kéo căng đầy chất Blues lôi cuốn',
      'Giữ hơi một nhịp để giải tỏa vòng sau!',
      // Jam Cycle 2 (8)
      'Vào vòng hai nhé tự tin ứng tác hơn',
      'Dm ghé qua đối đáp cùng giai điệu trước',
      'Trở lại Am cho câu nhạc biết thở đều',
      'Lướt qua F trưởng mềm mại và bay bổng',
      'Chạm Dm một lần rồi đẩy sang E7',
      'Cảm nhận sức hút quay về hợp âm gốc',
      'Hạ cánh êm ái đúng nốt La dây bốn',
      '♪ E7 turnaround — sẵn sàng lặp vòng Jam mới!',
    ],
  },
};

export function getBuiltInSongLyrics(songId: string): BuiltInSongLyrics | undefined {
  return SONG_LYRICS[songId];
}
