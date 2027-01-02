interface LoadingSkeletonProps {
  variant?: 'card' | 'table' | 'chart' | 'text';
  rows?: number;
}

export function LoadingSkeleton({
  variant = 'card',
  rows = 4,
}: LoadingSkeletonProps) {
  if (variant === 'chart') {
    return (
      <div className="rounded-2xl border border-[#EDE3D5]/12 bg-[#1E1B18] p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="skeleton-shimmer h-5 w-44 rounded-lg" />
          <div className="skeleton-shimmer h-7 w-24 rounded-lg" />
        </div>
        <div className="skeleton-shimmer h-60 w-full rounded-xl" />
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className="rounded-2xl border border-[#EDE3D5]/12 bg-[#1E1B18] p-5">
        <div className="mb-4 flex gap-3">
          <div className="skeleton-shimmer h-9 flex-1 rounded-xl" />
          <div className="skeleton-shimmer h-9 w-32 rounded-xl" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              className="skeleton-shimmer h-12 w-full rounded-xl"
            />
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'text') {
    return (
      <div className="space-y-2.5">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="skeleton-shimmer h-4 rounded-md"
            style={{ width: `${Math.max(45, 95 - i * 12)}%` }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#EDE3D5]/12 bg-[#1E1B18] p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="skeleton-shimmer h-10 w-10 rounded-xl" />
        <div className="skeleton-shimmer h-5 w-16 rounded-full" />
      </div>
      <div className="skeleton-shimmer mb-2 h-8 w-28 rounded-lg" />
      <div className="skeleton-shimmer h-4 w-40 rounded-md" />
    </div>
  );
}
