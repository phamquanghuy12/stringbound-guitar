import { ensureAudioReady } from './audioContext';

export type MicStatus = 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable' | 'error';

export interface MicSession {
  analyser: AnalyserNode;
  sampleRate: number;
  timeDomainBuffer: Float32Array<ArrayBuffer>;
  frequencyBuffer: Float32Array<ArrayBuffer>;
  stop: () => void;
}

export interface MicStartResult {
  ok: true;
  session: MicSession;
}

export interface MicErrorResult {
  ok: false;
  status: Exclude<MicStatus, 'idle' | 'requesting' | 'active'>;
  messageVi: string;
}

/**
 * Opens the browser microphone with speech processing disabled so guitar harmonics
 * and low bass fundamentals are preserved accurately for YIN Tuner & Chromagram DSP.
 */
export async function startMicSession(fftSize = 8192): Promise<MicStartResult | MicErrorResult> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return {
      ok: false,
      status: 'unavailable',
      messageVi:
        'Trình duyệt hiện tại không hỗ trợ thu âm qua Micro (hoặc trang đang chạy ngoài HTTPS/localhost). Bạn vẫn có thể dùng âm mẫu và chế độ thủ công bình thường.',
    };
  }

  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    const ctx = await ensureAudioReady();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = fftSize;
    analyser.smoothingTimeConstant = 0.2;
    source.connect(analyser);

    const timeDomainBuffer = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
    const frequencyBuffer = new Float32Array(new ArrayBuffer(analyser.frequencyBinCount * 4));

    const acquiredStream = stream;
    let stopped = false;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      try {
        source.disconnect();
        analyser.disconnect();
      } catch {
        // Ignore disconnect errors on already closed nodes
      }
      acquiredStream.getTracks().forEach((track) => track.stop());
    };

    return {
      ok: true,
      session: {
        analyser,
        sampleRate: ctx.sampleRate,
        timeDomainBuffer,
        frequencyBuffer,
        stop,
      },
    };
  } catch (err) {
    stream?.getTracks().forEach((track) => track.stop());
    const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return {
        ok: false,
        status: 'denied',
        messageVi:
          'Quyền truy cập Micro đang bị chặn. Hãy bấm vào biểu tượng ổ khóa trên thanh địa chỉ trình duyệt, cho phép Micro cho Stringbound rồi thử lại.',
      };
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return {
        ok: false,
        status: 'unavailable',
        messageVi:
          'Không tìm thấy thiết bị Micro nào trên máy. Bạn có thể bấm nghe cao độ từng dây mẫu để lên dây bằng tai hoặc chuyển sang chế độ thủ công.',
      };
    }
    return {
      ok: false,
      status: 'error',
      messageVi: 'Không thể khởi động Micro lúc này. Hãy kiểm tra xem ứng dụng khác có đang chiếm Micro không rồi thử lại.',
    };
  }
}
