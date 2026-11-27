import { memo } from 'react';
import { QRCodeSVG } from 'qrcode.react';

/** Links to the current record so a phone at the booth can open the same page. */
function StoreQR({ slug, size = 64 }) {
  const url = `${window.location.origin}/?record=${encodeURIComponent(slug)}`;
  return (
    <div className="flex items-end gap-3">
      <QRCodeSVG value={url} size={size} bgColor="transparent" fgColor="currentColor" level="M" title="Open this record on your phone" />
      <p className="pb-0.5 font-mono text-[10px] leading-snug tracking-[0.16em] uppercase opacity-70">
        Scan to
        <br />
        save it
      </p>
    </div>
  );
}

export default memo(StoreQR);
