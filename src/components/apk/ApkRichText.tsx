import { parseApkRichText } from '../../domain/apkRoutineHelper';

export function ApkRichText({
  text,
  className = '',
}: {
  text?: string | null;
  className?: string;
}) {
  const lines = parseApkRichText(text);
  if (lines.length === 0) return null;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {lines.map((line, idx) =>
        line.isBullet ? (
          <div key={idx} className="flex items-start gap-2 pl-1">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" aria-hidden="true" />
            <span>
              {line.spans.map((sp, j) =>
                sp.bold ? <strong key={j}>{sp.text}</strong> : <span key={j}>{sp.text}</span>,
              )}
            </span>
          </div>
        ) : (
          <p key={idx}>
            {line.spans.map((sp, j) =>
              sp.bold ? <strong key={j}>{sp.text}</strong> : <span key={j}>{sp.text}</span>,
            )}
          </p>
        ),
      )}
    </div>
  );
}
