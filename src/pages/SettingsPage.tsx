import { type ChangeEvent, useId, useRef, useState } from 'react';
import {
  CheckCircle,
  DownloadSimple,
  Trash,
  UploadSimple,
  WarningCircle,
} from '@phosphor-icons/react';
import { AudioMixerControls } from '../components/ui/AudioMixerControls';
import { toLocalDateISO } from '../domain/analytics';
import { parseBackupJson } from '../domain/backupSchema';
import type { StringboundBackupV1 } from '../domain/types';
import { useAppStore } from '../state/useAppStore';

export function SettingsPage() {
  const theme = useAppStore((s) => s.profile.theme);
  const leftHanded = useAppStore((s) => s.profile.leftHanded);
  const showLyrics = useAppStore((s) => s.profile.showLyrics);
  const micBetaEnabled = useAppStore((s) => s.profile.micBetaEnabled);
  const micSensitivity = useAppStore((s) => s.profile.micSensitivity);
  const micLatencyMs = useAppStore((s) => s.profile.micLatencyMs);
  const dailyGoalMinutes = useAppStore((s) => s.profile.dailyGoalMinutes);
  const audioMixer = useAppStore((s) => s.profile.audioMixer);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const setMixer = useAppStore((s) => s.setMixer);
  const exportBackup = useAppStore((s) => s.exportBackup);
  const importBackup = useAppStore((s) => s.importBackup);
  const resetAllData = useAppStore((s) => s.resetAllData);

  const micLatencyId = useId();
  const dailyGoalId = useId();

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<StringboundBackupV1 | null>(null);
  const [confirmResetStep, setConfirmResetStep] = useState(false);
  const [isBusyAction, setIsBusyAction] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const MAX_BACKUP_BYTES = 5 * 1024 * 1024; // 5 MB

  const handleExport = async () => {
    if (isBusyAction) return;
    setIsBusyAction(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const data = await exportBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `stringbound-backup-${toLocalDateISO()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setStatusMsg('Đã xuất tệp sao lưu JSON thành công.');
    } catch {
      setErrorMsg('Không thể xuất bản sao lưu từ bộ nhớ trình duyệt. Hãy thử lại.');
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      setErrorMsg('Tệp sao lưu vượt quá giới hạn 5 MB. Hãy chọn đúng tệp JSON do Stringbound xuất ra.');
      setPendingImport(null);
      e.target.value = '';
      return;
    }
    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      if (!parsed.ok) {
        setErrorMsg(parsed.errorVi);
        setPendingImport(null);
      } else {
        setPendingImport(parsed.data);
      }
    } catch {
      setErrorMsg('Không thể đọc nội dung tệp đã chọn.');
      setPendingImport(null);
    }
    e.target.value = '';
  };

  const handleConfirmImport = async () => {
    if (!pendingImport || isBusyAction) return;
    setIsBusyAction(true);
    setErrorMsg(null);
    try {
      await importBackup(pendingImport);
      setPendingImport(null);
      setStatusMsg('Đã khôi phục toàn bộ tiến độ học, kỷ lục OMC và lịch tập từ tệp sao lưu!');
    } catch {
      setErrorMsg('Khôi phục dữ liệu thất bại do lỗi ghi IndexedDB. Dữ liệu cũ vẫn được bảo toàn.');
    } finally {
      setIsBusyAction(false);
    }
  };

  const handleConfirmReset = async () => {
    if (isBusyAction) return;
    setIsBusyAction(true);
    setErrorMsg(null);
    try {
      await resetAllData();
      setConfirmResetStep(false);
      setStatusMsg('Đã đặt lại toàn bộ dữ liệu ứng dụng về trạng thái ban đầu.');
    } catch {
      setErrorMsg('Không thể đặt lại bộ nhớ cục bộ của trình duyệt. Hãy thử xóa dữ liệu trang trong cài đặt trình duyệt.');
    } finally {
      setIsBusyAction(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="border-b border-[var(--border-subtle)] pb-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Cài đặt &amp; Sao lưu dữ liệu
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Toàn bộ tiến độ của bạn được lưu cục bộ trong IndexedDB trên thiết bị này. Xuất tệp JSON bất kỳ lúc nào để sao lưu hoặc chuyển máy.
        </p>
      </header>

      {statusMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[var(--status-intune)] bg-[var(--status-intune-soft)] px-4 py-3 text-sm font-semibold text-[var(--status-intune)]"
        >
          <CheckCircle size={18} weight="fill" aria-hidden="true" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-[var(--status-danger)] bg-[var(--status-danger-soft)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)]"
        >
          <WarningCircle size={18} weight="fill" className="shrink-0 text-[var(--status-danger)]" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Display & Guitar Ergonomics */}
      <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">Hiển thị &amp; Thế cầm đàn</h2>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">Chế độ giao diện</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Warm Light mặc định cho ban ngày; Dark Stage Mode tương phản cao cho giá nhạc buổi tối.
            </div>
          </div>
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5">
            {(
              [
                { id: 'light', label: 'Sáng ấm' },
                { id: 'dark', label: 'Dark Stage' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={theme === opt.id}
                onClick={() => void updateProfile({ theme: opt.id })}
                className={`min-h-10 cursor-pointer rounded-md px-3.5 text-xs font-bold transition-colors ${
                  theme === opt.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">Chế độ người thuận tay trái (Left-handed)</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Tự động lật gương toàn bộ sơ đồ hợp âm và cần đàn 12 ngăn.
            </div>
          </div>
          <input
            type="checkbox"
            checked={leftHanded}
            onChange={(e) => void updateProfile({ leftHanded: e.target.checked })}
            className="h-5 w-5"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">Hiển thị lời bài hát mặc định trong Play-Along</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Bật hoặc tắt thanh lời bài hát chạy theo nhịp; bạn luôn có thể đổi nhanh bằng nút Lời hoặc phím C trong trình phát.
            </div>
          </div>
          <input
            type="checkbox"
            checked={showLyrics}
            onChange={(e) => void updateProfile({ showLyrics: e.target.checked })}
            className="h-5 w-5"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">Bật mặc định Micro tự đếm (Beta) trong OMC</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Bạn vẫn có thể bật/tắt nhanh từng lượt và luôn có chế độ nhập tay dự phòng.
            </div>
          </div>
          <input
            type="checkbox"
            checked={micBetaEnabled}
            onChange={(e) => void updateProfile({ micBetaEnabled: e.target.checked })}
            className="h-5 w-5"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">Độ nhạy Micro chấm nốt realtime</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Chọn Cao cho phòng yên tĩnh / đàn dây nylon nhẹ; chọn Thấp nếu phòng có tiếng quạt hay tạp âm.
            </div>
          </div>
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5">
            {(
              [
                { id: 'low', label: 'Thấp' },
                { id: 'medium', label: 'Vừa' },
                { id: 'high', label: 'Cao' },
              ] as const
            ).map((opt) => {
              const active = (micSensitivity ?? 'medium') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => void updateProfile({ micSensitivity: opt.id })}
                  className={`min-h-10 cursor-pointer rounded-md px-3 text-xs font-bold transition-colors ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <label htmlFor={micLatencyId} className="text-sm font-bold text-[var(--text-primary)]">
              Bù trễ Micro chấm nhịp (ms)
            </label>
            <div className="text-xs text-[var(--text-secondary)]">
              Tăng nếu hệ thống hay báo bạn đánh trễ do độ trễ loa/tai nghe Bluetooth (mặc định 40 ms).
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input
              id={micLatencyId}
              type="range"
              min={-100}
              max={250}
              step={10}
              value={micLatencyMs ?? 40}
              onChange={(e) => void updateProfile({ micLatencyMs: Number(e.target.value) })}
              className="w-32 cursor-pointer"
            />
            <span className="font-mono-num w-16 text-right text-sm font-extrabold text-[var(--text-primary)]">
              {micLatencyMs ?? 40} ms
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <label htmlFor={dailyGoalId} className="text-sm font-bold text-[var(--text-primary)]">
              Mục tiêu luyện tập hằng ngày
            </label>
            <div className="text-xs text-[var(--text-secondary)]">
              Thay đổi mục tiêu không làm ảnh hưởng đến lịch sử Streak (tính từ ≥1 phút/ngày).
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input
              id={dailyGoalId}
              type="range"
              min={5}
              max={60}
              step={5}
              value={dailyGoalMinutes}
              onChange={(e) => void updateProfile({ dailyGoalMinutes: Number(e.target.value) })}
              className="w-32 cursor-pointer"
            />
            <span className="font-mono-num w-14 text-right text-sm font-extrabold text-[var(--text-primary)]">
              {dailyGoalMinutes} phút
            </span>
          </div>
        </div>
      </section>

      {/* Default Audio Mixer */}
      <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">Âm lượng mặc định (Play-Along Mixer)</h2>
        <AudioMixerControls
          mixer={audioMixer}
          channels={[
            { key: 'guitar', label: 'Đàn guitar đệm' },
            { key: 'drums', label: 'Trống & Bass' },
            { key: 'click', label: 'Click Metronome' },
          ]}
          onChangeMixer={(patch) => void setMixer(patch)}
        />
      </section>

      {/* Backup & Restore */}
      <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">Sao lưu &amp; Khôi phục (JSON)</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={isBusyAction}
            onClick={() => void handleExport()}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
          >
            <DownloadSimple size={18} aria-hidden="true" />
            <span>Xuất bản sao lưu (.json)</span>
          </button>

          <button
            type="button"
            disabled={isBusyAction}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-50"
          >
            <UploadSimple size={18} aria-hidden="true" />
            <span>Nhập tệp sao lưu (.json)</span>
          </button>
          <input
            ref={fileInputRef}
            tabIndex={-1}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleFileChange(e)}
            className="sr-only"
            aria-label="Chọn tệp sao lưu JSON của Stringbound"
          />
        </div>

        {pendingImport && (
          <div className="rounded-xl border border-[var(--accent-secondary)] bg-[var(--accent-secondary-soft)] p-4 text-sm">
            <p className="font-bold text-[var(--text-primary)]">
              Xác nhận khôi phục bản sao lưu ngày {toLocalDateISO(new Date(pendingImport.exportedAt))}?
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Gồm {pendingImport.profile.knownChordIds.length} hợp âm đã biết,{' '}
              {pendingImport.profile.completedLessonIds.length} bài hoàn thành, {pendingImport.omcRecords.length} lượt OMC,{' '}
              {pendingImport.practiceLogs.length} bản ghi nhật ký, {pendingImport.songScoreRecords?.length ?? 0} lượt chấm Micro và{' '}
              {pendingImport.songPlayEvents?.length ?? 0} lượt tích bài hát. Dữ liệu hiện tại trên thiết bị sẽ được thay thế.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                disabled={isBusyAction}
                onClick={() => void handleConfirmImport()}
                className="min-h-10 cursor-pointer rounded-lg bg-[var(--accent-secondary)] px-4 text-xs font-bold text-white disabled:opacity-50"
              >
                Khôi phục ngay
              </button>
              <button
                type="button"
                disabled={isBusyAction}
                onClick={() => setPendingImport(null)}
                className="min-h-10 cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold disabled:opacity-50"
              >
                Hủy
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Danger Zone: Double-Confirm Reset */}
      <section className="space-y-3 rounded-2xl border border-[var(--status-danger)]/50 bg-[var(--bg-surface)] p-5">
        <h2 className="text-base font-extrabold text-[var(--status-danger)]">Đặt lại dữ liệu</h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Xóa toàn bộ tiến độ bài học, kỷ lục OMC, lịch tập cá nhân và nhật ký trên thiết bị này. Hãy xuất bản sao lưu trước nếu bạn muốn giữ lại.
        </p>

        {!confirmResetStep ? (
          <button
            type="button"
            disabled={isBusyAction}
            onClick={() => setConfirmResetStep(true)}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-[var(--status-danger)] px-4 text-xs font-bold text-[var(--status-danger)] hover:bg-[var(--status-danger-soft)] disabled:opacity-50"
          >
            <Trash size={16} aria-hidden="true" />
            <span>Đặt lại toàn bộ tiến độ</span>
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[var(--status-danger)]">
              Bạn chắc chắn muốn xóa sạch dữ liệu cục bộ?
            </span>
            <button
              type="button"
              disabled={isBusyAction}
              onClick={() => void handleConfirmReset()}
              className="min-h-10 cursor-pointer rounded-lg bg-[var(--status-danger)] px-4 text-xs font-bold text-white disabled:opacity-50"
            >
              Xác nhận xóa toàn bộ
            </button>
            <button
              type="button"
              disabled={isBusyAction}
              onClick={() => setConfirmResetStep(false)}
              className="min-h-10 cursor-pointer rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold disabled:opacity-50"
            >
              Hủy
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
