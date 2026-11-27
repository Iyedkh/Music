import { memo } from 'react';
import { formatPrice } from '../../lib/format.js';

function RecordInfo({ record, currency }) {
  return (
    <div>
      <p className="mb-2 text-[17px] max-desk:mb-1 max-desk:text-[15px] leading-tight font-semibold tracking-[-0.01em]">{record.artist}</p>
      <h1 className="shelf-title font-black tracking-[-0.045em] text-balance" style={{ lineHeight: 0.88 }}>
        {record.title}
      </h1>
      <p className="mt-4 max-desk:mt-2.5 font-mono text-[12px] tracking-[0.16em] uppercase">
        {record.condition} · {record.format} · {formatPrice(record.price, currency)}
        {!record.inStock && <span className="ml-2 opacity-60">· Sold</span>}
      </p>
      <p className="mt-1 font-mono text-[10px] tracking-[0.16em] uppercase opacity-55">
        {[record.label, record.catalogNo].filter(Boolean).join(' ')} · {record.year}
        {record.coverCredit && <span> · Cover art: {record.coverCredit}</span>}
      </p>
    </div>
  );
}

export default memo(RecordInfo);
