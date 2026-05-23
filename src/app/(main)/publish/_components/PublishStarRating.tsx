'use client';

import { Star } from 'lucide-react';
import { appCopy } from '@/content/copy';

const ratingsCopy = appCopy.publishReviewPage.mainForm;

type PublishStarRatingProps = {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  disabled?: boolean;
};

function pickStarClass(isFull: boolean, isHalf: boolean): string {
  if (isFull) {
    return 'size-6 fill-sy-primary text-sy-primary';
  }
  if (isHalf) {
    return 'size-6 text-sy-primary';
  }
  return 'size-6 text-sy-border';
}

/**
 * 半星评分控件，覆盖 1-5 分；点击同一档位再次点击会清除评分（回到「未填写」）。
 * 与原生半星交互保持一致：点击星星左半 = .5，右半 = .0。
 * @param props label / value / onChange，value 为 undefined 表示未填写。
 * @returns 半星评分控件 JSX。
 */
export function PublishStarRating(props: PublishStarRatingProps) {
  const { label, value, onChange, disabled = false } = props;
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[13px] text-sy-text">{label}</span>
      <div className="flex items-center gap-2">
        <div
          aria-label={
            value === undefined
              ? ratingsCopy.ratingNotSetLabel
              : ratingsCopy.ratingValueAriaLabel(label, value)
          }
          className="flex"
          role="img"
        >
          {[1, 2, 3, 4, 5].map((index) => {
            const fullThreshold = index;
            const halfThreshold = index - 0.5;
            const isFull = value !== undefined && value >= fullThreshold;
            const isHalf = !isFull && value !== undefined && value >= halfThreshold;
            return (
              <span className="relative inline-flex" key={index}>
                <Star
                  aria-hidden="true"
                  className={pickStarClass(isFull, isHalf)}
                  strokeWidth={isFull ? 0 : 1.6}
                />
                {isHalf ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-1/2 overflow-hidden"
                  >
                    <Star className="size-6 fill-sy-primary text-sy-primary" strokeWidth={0} />
                  </span>
                ) : null}
                <button
                  aria-label={`${label} ${halfThreshold}`}
                  className="absolute inset-y-0 left-0 w-1/2"
                  disabled={disabled}
                  onClick={() => {
                    onChange(value === halfThreshold ? undefined : halfThreshold);
                  }}
                  type="button"
                />
                <button
                  aria-label={`${label} ${fullThreshold}`}
                  className="absolute inset-y-0 right-0 w-1/2"
                  disabled={disabled}
                  onClick={() => {
                    onChange(value === fullThreshold ? undefined : fullThreshold);
                  }}
                  type="button"
                />
              </span>
            );
          })}
        </div>
        <span className="min-w-10 text-right text-[13px] text-sy-text-secondary tabular-nums">
          {value === undefined ? ratingsCopy.ratingNotSetLabel : value.toFixed(1)}
        </span>
      </div>
    </div>
  );
}
