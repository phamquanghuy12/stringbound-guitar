# Thiết kế tính năng: Đo thời gian chơi bài hát, Nút tích đếm lượt & Thống kê Ngày / Tháng / Năm

**Ngày:** 2026-12-06
**Dự án:** Stringbound (Guitar Learning & Daily Practice PWA — React 19 + TypeScript + Vite + Zustand + Dexie IndexedDB)
**Trạng thái:** Bản thiết kế chờ duyệt (trước khi lập Implementation Plan)

---

## 1. Mục tiêu & Lý do (Intent & Why)

Người học guitar trên **Stringbound** cần nắm rõ hai điều cốt lõi mỗi ngày và trong suốt quá trình luyện tập dài hạn:
1. **Hôm nay mình đã chơi bài nào, chơi trong bao lâu, và đã chơi xong bài đó bao nhiêu lần rồi?**
2. **Nhìn lại cả tháng và cả năm, lịch sử thời gian tập từng ngày của mình đều đặn đến đâu và mình đã dành bao nhiêu giờ cho guitar?**

Hiện tại:
- `SongPlayerPage` chỉ âm thầm ghi **1 bản ghi `PracticeLog` duy nhất** mỗi lượt mở trang khi phát ≥70% hoặc hết bài (tính bằng wall-clock từ lúc bấm Play nên tính cả thời gian tạm dừng, bỏ sót tập lặp đoạn A–B, không có đồng hồ hiển thị).
- `RiffTabPlayer` dựa vào nút ghi nhận thủ công ước lượng thời gian (`Math.max(60, ...)` hoặc mặc định `120s`).
- Chưa có nút **tích hoàn thành** và bộ đếm **số lần đã chơi** cho từng bài hát / Easy Riff (mới chỉ có đánh giá 1–3 sao `songMastery` và lượt chấm Micro `songScoreRecords`).
- Tab `Nhật ký & Thống kê` (`PracticePage?tab=log`) mới chỉ hiển thị biểu đồ **7 ngày gần nhất** và tổng cộng toàn thời gian — chưa có tổng hợp chi tiết theo **Ngày**, **Tháng** (từng ngày 1→31) và **Năm** (12 tháng T1→T12).

---

## 2. Phạm vi: Goals, Non-Goals & Anti-Goals

### Goals (Phải đạt)
1. **Đo thời gian thực tế tự động khi chơi Bài hát & Easy Riff:**
   - Tự động đếm khi trình phát (`SongPlaybackEngine` / `RiffPlaybackEngine`) ở trạng thái `isPlaying === true`, tự động dừng khi tạm dừng/dừng/hết bài.
   - Cộng dồn mọi lượt phát trong cùng một ngày (`YYYY-MM-DD` giờ địa phương) cho từng bài; hiển thị trực tiếp **thời gian lượt hiện tại** và **tổng thời gian bài này hôm nay**.
   - Bền vững: lưu định kỳ khi đang phát và tự động lưu khi tạm dừng, hết bài, chuyển trang, đóng tab hoặc qua mốc nửa đêm `00:00`.
2. **Nút tích hoàn thành bài & hiển thị số lần chơi:**
   - Trên trang chơi bài (`SongPlayerPage`) và trang tập Riff (`RiffPlayerPage` / `RiffTabPlayer` bản đầy đủ), người dùng bấm nút **✓ Đã chơi xong** để tăng `+1` lượt chơi cho bài hát/Riff đó.
   - Hiển thị ngay **tổng số lần đã chơi** và **số lần hôm nay**, kèm nút **Hoàn tác (`-1`)** phòng bấm nhầm.
   - Hiển thị huy hiệu số lần đã chơi trên thẻ bài ở `SongsPage` (cả tab Bài hát & Easy Riffs) và `HomePage` (khối Bài hát chơi được ngay).
3. **Tổng hợp thời gian theo Ngày, Tháng và Năm:**
   - Tại `PracticePage?tab=log`, cung cấp bộ chuyển chế độ **Theo Ngày | Theo Tháng | Theo Năm** cùng bộ lọc phạm vi **Tất cả hoạt động | Chỉ bài hát & Riff**.
   - **Theo Ngày:** chọn ngày bất kỳ (mặc định Hôm nay), xem tổng thời gian, tiến độ so với mục tiêu ngày (`dailyGoalMinutes`), tổng lượt tích, bảng chi tiết **từng bài hát/Riff đã tập ngày đó** (thời gian + lượt tích trong ngày + tổng lượt tích lũy) và các hoạt động khác (Lịch tập, OMC...).
   - **Theo Tháng:** chọn Tháng/Năm, xem KPI tháng (tổng thời gian, số ngày tập, trung bình/ngày tập, tổng lượt tích), biểu đồ cột **từng ngày trong tháng (1 → 28/29/30/31)** có vạch mục tiêu ngày; bấm vào 1 ngày bất kỳ để xem chi tiết ngày đó ngay tại chỗ hoặc mở đầy đủ ở tab Theo Ngày; kèm bảng xếp hạng bài hát tập nhiều nhất trong tháng.
   - **Theo Năm:** chọn Năm, xem KPI năm (tổng thời gian, số ngày tập, tháng tập nhiều nhất, tổng lượt tích), biểu đồ cột **12 tháng (T1 → T12)**; bấm vào 1 tháng bất kỳ để nhảy thẳng sang chế độ **Theo Tháng** của tháng đó; kèm bảng tóm tắt các tháng có tập và top bài hát trong năm.
4. **An toàn dữ liệu & Sao lưu JSON:**
   - Nâng cấp IndexedDB (Dexie v2 → v3) an toàn, bảo toàn 100% dữ liệu hiện có.
   - Tương thích ngược hoàn toàn với tệp sao lưu JSON `schemaVersion: 1` (backup cũ khôi phục bình thường; backup mới mang theo cả `songPlayEvents` và các trường mới trên `PracticeLog`).

### Non-Goals (Không làm trong đợt này)
- Không thêm đồng hồ bấm giờ thủ công (manual stopwatch) khi không bật nhạc đệm *(người dùng đã chọn Cách 1 — chỉ đo tự động theo trình phát)*.
- Không thêm nút ấn tích trực tiếp trên thẻ bài ở `SongsPage` / `HomePage` *(quyết định mặc định của thiết kế — thẻ chỉ hiển thị huy hiệu số lần chơi để tránh bấm nhầm khi cuộn màn hình di động; nút ấn tích đặt ở trang chơi bài)*.
- Không cài thêm thư viện biểu đồ ngoài (Recharts/Chart.js) — giữ nhẹ bundle offline PWA bằng SVG/HTML+CSS chuẩn Tailwind giống `SparklineChart.tsx`.
- Không thay đổi quy tắc tính Streak hiện hành (`>= 60` giây/ngày từ tổng thời gian thực tế, không tính trùng).

### Anti-Goals (Tránh tuyệt đối)
- **Không spam Nhật ký:** Không tạo 10–20 dòng `PracticeLog` vụn trong một buổi tập khi người dùng dừng/phát nhiều lần trên cùng một bài hát.
- **Không đếm trùng thời gian khi đang chạy Lịch tập (`RoutineTimerBar`):** Thời gian chơi bài hát trong lúc đang bật Lịch tập vẫn phải hiện đúng ở mục thời gian của bài hát đó, nhưng **không được cộng lần thứ hai** vào tổng thời gian ngày/tháng/năm (chế độ *Tất cả hoạt động*) và không làm phồng Streak.
- **Không phá vỡ dữ liệu cũ:** Các `PracticeLog` loại `'song'` đã tồn tại từ trước vẫn phải được tính vào tổng thời gian ngày/tháng/năm và chi tiết bài hát.
- **Không vi phạm Design System (`design-system/stringbound/MASTER.md`):** Giữ Warm Light + Dark Stage tokens, font `font-mono-num` cho mọi số liệu thời gian/đếm, touch target tối thiểu `44×44px`, hỗ trợ `prefers-reduced-motion`, không dùng gradient lòe loẹt hay `transition-all`.

---

## 3. Các phương án đã cân nhắc & Phương án được chọn (Approaches)

### Phương án 1 — Gộp toàn bộ vào `practiceLogs` + `UserProfile.songPlayCounts` (không nâng cấp DB)
- Cộng dồn thời gian vào 1 `PracticeLog` theo ngày/bài; lưu tổng lượt tích trên `UserProfile` và lượt tích trong ngày trên `PracticeLog`.
- *Lý do không chọn:* Xóa 1 dòng Nhật ký làm mất/lệch lượt tích; ấn tích khi chưa bật nhạc (0 giây) xung đột với ràng buộc `durationSeconds >= 1` của `PracticeLog`; khó tách rạch ròi thời gian bài hát khi chạy trong Routine mà không đếm trùng.

### Phương án 2 — Gộp `PracticeLog` theo `(ngày, bài)` cho thời gian + Bảng riêng `songPlayEvents` (Dexie v3) *(Người dùng đã chọn)*
- **Thời gian chơi bài:** Cộng dồn (upsert) theo khóa ổn định theo ngày và bài hát trong `practiceLogs`, gắn cờ `includedInRoutine?: boolean` khi phát trong lúc chạy Lịch tập.
- **Lượt tích hoàn thành:** Lưu độc lập trong bảng Dexie v3 `songPlayEvents` (mỗi lần ấn tích = 1 bản ghi sự kiện nhẹ có `dateISO` và `createdAt`).
- *Lý do chọn:* Tách biệt sạch giữa **thời gian phát** và **sự kiện hoàn thành bài**, tính chính xác số lần chơi theo Ngày / Tháng / Năm / Tổng cộng, hoàn tác `-1` an toàn không bao giờ sai lệch, hỗ trợ ấn tích ngay cả khi tập không bật nhạc đệm, đồng thời tái sử dụng trọn vẹn hạ tầng `practiceLogs` & Streak hiện có.

---

## 4. Thiết kế chi tiết (Detailed Design)

### 4.1. Mô hình dữ liệu & Lưu trữ

#### Mở rộng `PracticeLog` (`src/domain/types.ts`)
```ts
export interface PracticeLog {
  id: string;
  dateISO: string; // YYYY-MM-DD theo giờ địa phương
  durationSeconds: number;
  type: PracticeLogType;
  title: string;
  referenceId?: string; // Song.id hoặc RiffDefinition.id với type === 'song'
  notes?: string;
  createdAt: number;
  updatedAt?: number; // Thời điểm cộng dồn gần nhất (epoch ms)
  includedInRoutine?: boolean; // true nếu đo trong lúc RoutineTimerBar đang chạy
}
```
- **Quy ước ID ổn định cho log cộng dồn theo ngày (Builder call):**
  - Ngoài Lịch tập: `daily-song:${dateISO}:${itemId}` (`includedInRoutine` không đặt / `false`).
  - Trong Lịch tập: `daily-song-routine:${dateISO}:${itemId}` (`includedInRoutine: true`).
  - Khi người dùng phát tiếp cùng bài trong cùng ngày, repository cộng thêm `deltaSeconds` vào `durationSeconds` của bản ghi có ID tương ứng (hoặc tạo mới nếu chưa có) và cập nhật `updatedAt = now`.
  - **Bảo toàn dữ liệu cũ:** Các `PracticeLog` cũ có `type === 'song'` với ID dạng `log-...` và `referenceId === songId` vẫn tồn tại song song và được cộng gộp chung khi tính tổng theo `(dateISO, referenceId)`.

#### Thực thể mới `SongPlayEvent` (`src/domain/types.ts`)
```ts
export type SongPlayItemKind = 'song' | 'riff';

export interface SongPlayEvent {
  id: string;
  itemId: string; // Song.id hoặc RiffDefinition.id
  itemKind: SongPlayItemKind;
  dateISO: string; // YYYY-MM-DD theo giờ địa phương
  createdAt: number; // epoch ms
}
```

#### Nâng cấp Dexie v3 (`src/storage/dexieRepository.ts`)
- Giữ nguyên `version(1)` và `version(2)`.
- Thêm `version(3)`:
  ```ts
  this.version(3).stores({
    profile: 'id',
    routines: 'id, moduleId, updatedAt',
    omcRecords: 'id, pairKey, durationSeconds, createdAt',
    practiceLogs: 'id, dateISO, type, createdAt',
    songScoreRecords: 'id, songId, dateISO, createdAt',
    songPlayEvents: 'id, itemId, itemKind, dateISO, createdAt',
  });
  ```
- Bổ sung vào `StorageRepository` (`src/storage/repository.ts`):
  - `accumulateSongPracticeTime(params: { dateISO: string; itemId: string; itemKind: SongPlayItemKind; title: string; deltaSeconds: number; includedInRoutine: boolean }): Promise<PracticeLog>` — thực hiện **atomic transaction** trong Dexie (`db.transaction('rw', db.practiceLogs, ...)`) đọc theo ID ổn định rồi cộng dồn `durationSeconds + deltaSeconds`, cập nhật `updatedAt`.
  - `listSongPlayEvents(): Promise<SongPlayEvent[]>` (sắp xếp `createdAt` giảm dần).
  - `addSongPlayEvent(event: SongPlayEvent): Promise<void>`.
  - `deleteSongPlayEvent(id: string): Promise<void>`.
- Cập nhật `exportBackup`, `importBackup`, `resetAll` để bao gồm bảng `songPlayEvents` trong cùng transaction.

#### Tương thích Sao lưu JSON (`src/domain/backupSchema.ts` & `src/pages/SettingsPage.tsx`)
- Giữ `schemaVersion: 1`.
- `StringboundBackupV1` thêm trường tùy chọn `songPlayEvents?: SongPlayEvent[]`.
- `sanitizePracticeLog`: cho phép và kiểm tra `updatedAt` (finite number `>= 0`) và `includedInRoutine` (`boolean`) khi có mặt.
- `sanitizeSongPlayEvent`: kiểm tra `id`, `itemId` (non-empty string, lọc `FORBIDDEN_KEYS`), `itemKind` (`'song' | 'riff'`), `dateISO` (`/^\d{4}-\d{2}-\d{2}$/`), `createdAt` (`>= 0`). Nếu backup cũ không có `songPlayEvents`, mặc định là `[]`.
- `SettingsPage`: hiển thị thêm số lượng `lượt tích bài hát` trong hộp xác nhận khôi phục backup.

---

### 4.2. Đo thời gian chơi bài tự động (`useActivePlaybackTimer`)

#### Luật tính thời gian (quyết định của người dùng: Cách 1 — chỉ tự động theo trình phát)
- Chỉ đếm khi trình phát đang chạy (`isPlaying === true`), áp dụng cho cả `SongPlayerPage` (`SongPlaybackEngine`) và `RiffTabPlayer` (`RiffPlaybackEngine`).
- Khi `isPlaying` chuyển `false` (Tạm dừng, Dừng, Chơi lại từ đầu, Hết bài): ngắt đồng hồ ngay lập tức và flush số giây tích lũy vào kho lưu trữ.
- **Định kỳ & độ tin cậy (Builder calls):**
  - Tính delta bằng đồng hồ monotonic/wall-clock (`Date.now() - activeSinceMs`) thay vì cộng `+1` mù trong `setInterval`, nhờ đó không bị sai số khi trình duyệt throttle timer ở tab nền.
  - **Ngưỡng lọc bấm nhầm:** Chỉ flush tạo/cộng log khi tổng số giây chưa lưu trong lượt đạt tối thiểu **3 giây** (tránh tạo log rác 1 giây khi bấm thử rồi tắt ngay). Số mili-giây dư `< 1000ms` được giữ trong ref suốt phiên truy cập để không bị rơi rớt khi tạm dừng rồi phát tiếp.
  - **Auto-flush định kỳ mỗi 15 giây** khi đang phát, phòng trường hợp đóng tab/sập trình duyệt giữa chừng.
  - **Auto-flush khi rời trang / ẩn tab kết thúc phiên:** flush trong cleanup `useEffect` (unmount) và lắng nghe sự kiện `pagehide` (lưu ý: `pagehide` gọi `flush()` best-effort đồng bộ trạng thái và gửi ghi IndexedDB).
  - **Qua mốc nửa đêm (`00:00`):** Trước mỗi lần flush, so sánh `segmentDateISO` (ngày lúc bắt đầu đoạn phát) với `toLocalDateISO()` hiện tại; nếu đã sang ngày mới, tách và lưu phần trước nửa đêm vào ngày cũ rồi reset mốc tính cho ngày mới.
  - **Trạng thái Lịch tập (`isRoutineClockTicking` — Builder call):** Thay vì chỉ kiểm tra `Boolean(activeRoutine)`, hook theo dõi đúng điều kiện đồng hồ Lịch tập đang thực sự chạy: `isRoutineClockTicking = Boolean(activeRoutine && isRunning && !itemFinished)` (khớp chính xác điều kiện tăng `totalElapsedSeconds` trong `useRoutineSessionStore.tickOneSecond()`). Mỗi khi `isRoutineClockTicking` đổi trạng thái (tạm dừng Routine, hết giờ báo chuông `itemFinished`, hay bấm Hoàn thành/Dừng sớm trước khi chuyển trang), hook **flush ngay phân đoạn trước** theo cờ cũ rồi mở phân đoạn mới theo cờ mới — tránh mất thời gian khi người dùng tiếp tục đánh nốt bài sau tiếng chuông và tránh race condition khi rời trang.
  - **Loại bỏ cơ chế tự ghi log cũ ở `SongPlayerPage` & `RiffTabPlayer`:**
    - Gỡ bỏ `loggedThisVisitRef` và lệnh `addPracticeLog` ước lượng 45s+ ở `SongPlayerPage.tsx` (cả lúc hết bài ≥70% và lúc bấm "Lưu lượt chấm Micro này") để **không bao giờ ghi trùng thời gian**. Điểm chấm Micro vẫn tự động lưu đầy đủ vào `songScoreRecords` như cũ.
    - Trên `RiffTabPlayer`: thay nút "Ghi nhận lượt tập Riff" (vốn ước lượng 60s–120s) bằng đồng hồ tự động + nút tích hoàn thành bài (khi `onLogPractice` được dùng ở chế độ Mic, nút "Lưu điểm vào Nhật ký" chỉ đính kèm ghi chú điểm chấm vào log Riff trong ngày hoặc tạo ghi chú mà không cộng thêm thời gian ảo).

#### Hiển thị đồng hồ trên trang chơi bài
- Đặt một thanh thông số gọn (gắn với thanh điều khiển / đầu trang) dùng `font-mono-num`:
  - **Lượt này:** `MM:SS` (tăng realtime khi đang phát; hiện chấm/trạng thái nổi bật bằng `--accent-primary` khi đang đếm; khi nhấn *Chơi lại từ đầu* có thể giữ cộng dồn "Lượt mở trang này" hoặc reset lượt — **Builder call:** hiển thị thời gian của *phiên mở trang này* và **Hôm nay: `...`** = tổng thời gian đã lưu hôm nay của bài đó + số giây đang phát chưa flush, để người dùng luôn thấy con số tăng liên tục không bị hụt về 0 khi replay).

---

### 4.3. Nút tích hoàn thành bài & Số lần chơi

- **Tương tác tại `SongPlayerPage` và `RiffPlayerPage` (chế độ trang đầy đủ, không hiển thị trong `RiffTabPlayer compact` khi nhúng nhỏ? — Builder call: hiển thị cả trên `SongPlayerPage` và `RiffPlayerPage`, và tùy chọn hiển thị gọn cả trong `RiffTabPlayer`):**
  - Nút chính (`min-h-11` ≥ 44px): **`✓ Đã chơi xong`** (`CheckCircle` icon).
  - Khi bấm: gọi `recordSongPlay(itemId, itemKind)` → thêm 1 `SongPlayEvent` vào IndexedDB + cập nhật Zustand ngay lập tức (optimistic update).
  - Hiển thị ngay cạnh nút:
    - Khi `totalPlays > 0`: **`Đã chơi: {totalPlays} lần`** và nếu `todayPlays > 0`: **`· Hôm nay: {todayPlays}`**.
    - Khi `totalPlays === 0`: **`Chưa tích lượt nào`**.
  - **Hoàn tác (`-1`):** Khi `todayPlays > 0` (hoặc `totalPlays > 0`), hiển thị nút nhỏ rõ nhãn `Hoàn tác (-1)` (`min-h-10`) cho phép xóa `SongPlayEvent` gần nhất của bài đó (ưu tiên xóa lượt gần nhất trong ngày; nếu hôm nay = 0 thì không vô tình xóa lượt của ngày trước trừ khi người dùng chủ động — **Builder call:** chỉ hiện nút hoàn tác `-1` khi có lượt tích trong **hôm nay** để tránh xóa nhầm lịch sử ngày cũ!).
  - Thông báo trạng thái (`role="status"`): hiện nhẹ trong vài giây `"Đã tích lượt thứ {N} cho bài này!"`.
- **Hiển thị trên danh sách bài hát:**
  - `SongsPage` (thẻ Bài hát & thẻ Easy Riff): nếu `totalPlays > 0`, hiển thị huy hiệu `✓ {totalPlays} lần` (cùng `font-mono-num`), và nếu có thời gian tập hôm nay > 0 có thể hiện tooltip tổng thời gian hôm nay.
  - `HomePage` (khối *Bài hát chơi được ngay*): hiển thị huy hiệu `✓ {totalPlays} lần` bên cạnh sao đánh giá nếu `totalPlays > 0`.

---

### 4.4. Quy tắc tính toán & Tổng hợp (`src/domain/analytics.ts`)

#### Quy tắc lọc `scope` (`'all' | 'songs'`) — Cực kỳ quan trọng
| Hàm / Góc nhìn | `scope = 'all'` (Tất cả hoạt động) | `scope = 'songs'` (Chỉ bài hát & Riff) |
|---|---|---|
| Tổng thời gian Ngày / Tháng / Năm | Trên mỗi ngày `dateISO`: `sum(!includedInRoutine) + Math.max(0, sum(includedInRoutine song) - sum(type === 'routine'))` *(bất biến chống đếm trùng & chống mất dữ liệu — xem ghi chú dưới)* | Tổng `durationSeconds` của mọi `PracticeLog` có `type === 'song'` (**bao gồm cả** `includedInRoutine === true`) |
| Streak & Mục tiêu ngày (`calculateStreakStats`) | Dùng đúng công thức `scope = 'all'` theo từng ngày ở trên (`aggregateSecondsByDate`) để nhất quán 100% giữa Streak, Mục tiêu ngày và biểu đồ Ngày/Tháng/Năm | — |
| Thời gian của 1 bài cụ thể (`getSongSecondsForDate` / bảng chi tiết bài hát) | Luôn tính tổng mọi `PracticeLog` có `type === 'song'` & `referenceId === itemId` (**bao gồm cả** `includedInRoutine === true`, kèm cờ đánh dấu nếu có phần tập trong Lịch tập) | Giống bên trái |

> **Bất biến chống đếm trùng & chống mất giờ khi Lịch tập bị bỏ dở (Builder call):** Khi người dùng hoàn thành Lịch tập bình thường (vd: Lịch 10p gồm 4p bài hát), `sum(includedInRoutine song) <= sum(routine)` nên phần bù `Math.max(0, 240 - 600) = 0` → **không cộng trùng**. Ngược lại, nếu người dùng chạy Lịch tập, chơi bài 5p rồi đóng/tải lại tab (hoặc dừng sớm `< 30s`) khiến `useRoutineSessionStore` không ghi `PracticeLog` loại `'routine'`, phần bù tự động bảo toàn đúng `300s` vào tổng ngày & Streak → luôn đảm bảo bất biến `Tất cả hoạt động >= Chỉ bài hát & Riff` mà không cần sửa vòng đời `useRoutineSessionStore`.

#### Hàm tiện ích thời lượng
- Nâng cấp `formatDurationCompact(seconds)`:
  - `< 60s`: `${s} giây` (hoặc `0 giây`)
  - `60s .. 3599s`: `${m} phút` nếu `rem === 0`, ngược lại `${m}p ${rem}s`
  - `>= 3600s`: `${h}g ${m}p` (hoặc `${h} giờ` nếu `m === 0`) — để tổng Tháng/Năm hiển thị tự nhiên (`6g 15p`, `48g 20p`).
- Thêm `formatTimerMMSS` giữ nguyên cho đồng hồ đếm (hoặc `formatElapsedClock(seconds)` hiển thị `MM:SS` và chuyển sang `H:MM:SS` nếu chơi liên tục ≥ 1 giờ).

#### Các cấu trúc tổng hợp mới trong `analytics.ts`
1. **`summarizeSongPlayCounts(events, todayISO)`**:
   - Trả về `Map<string, { total: number; today: number; latestTodayEventId: string | null }>`.
2. **`getSongTodaySeconds(logs, itemId, todayISO)`**:
   - Trả về tổng giây đã lưu cho `itemId` trong `todayISO` (bao gồm cả phần chạy trong Routine).
3. **`getDailyPracticeSummary(logs, events, dateISO, scope)`**:
   - `dateISO`, `totalSeconds`, `goalMet` (so với `dailyGoalMinutes` truyền vào hoặc tính ngoài UI), `totalSongPlays` (số `SongPlayEvent` trong `dateISO`).
   - `songBreakdown`: danh sách từng bài hát / Easy Riff có thời gian `> 0` HOẶC có lượt tích `> 0` trong ngày đó:
     `{ itemId, itemKind, title, durationSeconds, includedInRoutineSeconds, playsOnDate, totalPlaysAllTime }` — sắp xếp theo `durationSeconds` giảm dần, rồi `playsOnDate` giảm dần.
   - `otherActivities`: các `PracticeLog` khác trong ngày (`routine`, `omc`, `lesson`, `free`) khi `scope === 'all'`.
4. **`getMonthlyPracticeSummary(logs, events, year, month, scope)`** (`month` từ `1..12`):
   - `year`, `month`, `daysInMonth` (28/29/30/31 xử lý đúng năm nhuận).
   - `totalSeconds`, `activeDays` (số ngày có `totalSeconds > 0`), `goalDays` (hoặc tính tại UI theo `dailyGoalMinutes`), `avgSecondsPerActiveDay`, `totalSongPlays`.
   - `days`: mảng đủ `1..daysInMonth` phần tử `{ day, dateISO, weekdayVi, durationSeconds, minutes, songPlays }`.
   - `songBreakdown`: tổng hợp theo từng bài hát / Riff trong tháng đó (`durationSeconds`, `playsInPeriod`, `totalPlaysAllTime`), sắp xếp theo `durationSeconds` giảm dần rồi `playsInPeriod` giảm dần.
5. **`getYearlyPracticeSummary(logs, events, year, scope)`**:
   - `year`, `totalSeconds`, `activeDays` (số ngày duy nhất trong năm có `durationSeconds > 0`), `totalSongPlays`, `bestMonth` (`{ month, durationSeconds } | null`), `avgSecondsPerActiveMonth`.
   - `months`: mảng đủ `1..12` phần tử `{ month, labelVi: 'T1'..'T12', durationSeconds, minutes, activeDays, songPlays }`.
   - `songBreakdown`: top bài hát / Riff trong năm đó (`durationSeconds`, `playsInPeriod`, `totalPlaysAllTime`).

*(Lưu ý về tên bài hát bị thiếu hoặc cũ: resolve tiêu đề từ `getSongById(id)` / `getRiffById(id)`, fallback về `log.title` nếu là bản ghi tự do hoặc không khớp ID.)*

---

### 4.5. Giao diện Thống kê Ngày / Tháng / Năm (`PracticePage?tab=log`)

Thay thế khối "Thời lượng 7 ngày gần nhất" đơn lẻ thành một **Trung tâm Thống kê Luyện tập (`PracticeAnalyticsPanel`)** đặt ngay đầu tab `Nhật ký & Thống kê` (cạnh thẻ **Chuỗi Streak** vẫn giữ nguyên):

- **Thanh điều khiển trên cùng:**
  - Chế độ xem (`role="tablist"`): **`Theo Ngày`** | **`Theo Tháng`** | **`Theo Năm`** (đồng bộ qua query param `?tab=log&period=day|month|year` — Builder call — để F5 hoặc chia sẻ/quay lại không mất góc nhìn).
  - Bộ lọc phạm vi: **`Tất cả hoạt động`** | **`Chỉ bài hát & Riff`**.
- **Chế độ `Theo Ngày`:**
  - Điều hướng ngày: `[ < ]  Hôm nay · 06/12/2026 (hoặc input type="date")  [ > ]` + nút quay nhanh `Hôm nay`.
  - 3 ô chỉ số: **Tổng thời gian ngày** (kèm thanh tiến độ mục tiêu ngày), **Số bài đã chơi**, **Lượt tích hoàn thành**.
  - Danh sách **Chi tiết từng bài hát & Riff trong ngày** (mỗi dòng link thẳng về bài, hiện thời lượng, số lượt tích hôm nay & tổng tích lũy).
  - Khi `scope === 'all'` và có hoạt động khác (Lịch tập, OMC...): liệt kê gọn bên dưới.
- **Chế độ `Theo Tháng`:**
  - Điều hướng tháng: `[ < ]  Tháng 12 / 2026  [ > ]` + nút `Tháng này`.
  - 4 ô chỉ số: **Tổng thời gian tháng**, **Số ngày đã tập (`X / 31 ngày`)**, **TB / ngày tập**, **Lượt tích bài**.
  - **Biểu đồ cột từng ngày trong tháng (1 → 31):**
    - Có đường vạch đứt ngang thể hiện `dailyGoalMinutes`.
    - Màu cột: `--status-intune` (đạt mục tiêu ngày), `--accent-primary` (có tập < mục tiêu), `--bg-subtle` (chưa tập).
    - **Tương tác click:** bấm vào cột của bất kỳ ngày nào sẽ làm nổi bật ngày đó và hiện hộp **Tóm tắt ngày đã chọn** ngay dưới biểu đồ (gồm tổng thời gian, các bài đã tập ngày đó + nút *"Mở chi tiết ngày này →"* chuyển sang chế độ `Theo Ngày` đúng ngày đó).
    - Hỗ trợ cuộn ngang mượt trên màn hình nhỏ `375px` (`min-w` hợp lý) và vừa khít không cần cuộn trên desktop.
  - **Bảng Bài hát tập nhiều nhất trong tháng** (hiển thị tối đa 8 bài, có nút "Xem tất cả" nếu nhiều hơn).
- **Chế độ `Theo Năm`:**
  - Điều hướng năm: `[ < ]  Năm 2026  [ > ]` + nút `Năm nay`.
  - 4 ô chỉ số: **Tổng thời gian năm**, **Số ngày có tập**, **Tháng cao nhất**, **Lượt tích bài**.
  - **Biểu đồ cột 12 tháng (`T1 → T12`):**
    - Trên đỉnh cột hiện thời lượng rút gọn (`6g`, `45p`), dưới chân hiện `T1..T12` và số ngày tập.
    - **Tương tác click:** bấm vào bất kỳ cột tháng nào (hoặc dòng tháng trong bảng tóm tắt) sẽ chuyển thẳng sang chế độ **`Theo Tháng`** của đúng `(năm, tháng)` đó.
  - **Tóm tắt 2 cột bên dưới:** (1) Các tháng có hoạt động trong năm (thời gian, số ngày tập, lượt tích), (2) Top bài hát & Riff trong năm.
- **Nhật ký các buổi tập (`PracticeLogs` ở cuối tab `log`):**
  - Giữ nguyên chức năng thêm/sửa ghi chú và xóa bản ghi; thêm nhãn nhỏ `Trong lịch tập` cho log có `includedInRoutine === true` để minh bạch với người dùng.
- **Liên kết nhanh từ `HomePage`:**
  - Khu vực *Buổi tập hôm nay* thêm đường dẫn gọn *"Thống kê Ngày · Tháng · Năm →"* dẫn tới `/practice?tab=log`.

---

## 5. Danh sách các quyết định mặc định (Designer / Builder Calls)

Những điểm dưới đây không được người dùng nêu chi tiết nên được đề xuất theo hướng thực dụng nhất (người dùng có thể yêu cầu đổi trước khi duyệt):
1. **Phạm vi nút tích & đo giờ:** Áp dụng đồng bộ cho cả **Bài hát hợp âm (`Songs`)** và **Easy Riffs (`TAB`)**.
2. **Vị trí ấn tích:** Nút ấn tích đặt trong trang chơi bài (`SongPlayerPage`, `RiffPlayerPage`); thẻ bài ở `SongsPage` và `HomePage` chỉ hiện huy hiệu số lần đã chơi để tránh bấm nhầm khi cuộn trên điện thoại.
3. **Nút Hoàn tác (`-1`):** Chỉ cho phép hoàn tác nhanh lượt tích vừa bấm trong **hôm nay**, tránh lỡ tay xóa mất lịch sử của các ngày trước.
4. **Ngưỡng lọc bấm nhầm thời gian:** Chỉ bắt đầu lưu/cộng log bài hát khi thời gian phát đạt tối thiểu **3 giây**; tự lưu định kỳ mỗi **15 giây** và khi dừng/rời trang.
5. **Đếm thời gian trong lúc chạy Lịch tập (`Routine`):** Chỉ gắn cờ `includedInRoutine: true` khi đồng hồ Lịch tập thực sự đang chạy (`activeRoutine && isRunning && !itemFinished`), tự flush khi trạng thái này chuyển đổi; đồng thời áp dụng công thức bù theo ngày `Math.max(0, routineSongSeconds - routineLogSeconds)` ở `scope = 'all'` để vừa **không cộng trùng** khi hoàn thành Lịch tập, vừa **không mất giờ tập & Streak** nếu người dùng đóng tab giữa chừng hoặc dừng Lịch tập `< 30s`.
6. **Gỡ cơ chế ghi log ước lượng cũ ở `SongPlayerPage` và `RiffTabPlayer`:** Tránh ghi trùng thời gian với bộ đếm thực tế mới.
7. **Thay biểu đồ 7 ngày cố định bằng bảng chọn `Theo Ngày | Theo Tháng | Theo Năm`:** Bao trùm đầy đủ nhu cầu xem ngày, tháng và năm mà không làm trang `Nhật ký & Thống kê` bị lặp thông tin.

---

## 6. Phần để lại cho bước lập kế hoạch & triển khai (Left to Builder)

- Đặt tên cụ thể các component con, CSS classes responsive chi tiết và sắp xếp bố cục mobile `375px` vs desktop `1280px` tuân thủ `design-system/stringbound/MASTER.md`.
- Chi tiết cài đặt Vitest unit test cho: Dexie v2→v3 migration, `accumulateSongPracticeTime` concurrency/atomic, `backupSchema` backward compatibility, toàn bộ hàm analytics ngày/tháng/năm (kể cả năm nhuận, tháng 28/29/30/31 ngày, qua mốc nửa đêm, lọc `includedInRoutine`), và hook `useActivePlaybackTimer`.
