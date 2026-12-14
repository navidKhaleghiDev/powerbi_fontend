interface LoadingSkeletonProps {
  isPending: boolean;
  variant?: 'grid' | 'carousel';
  count?: number;
}

export function LoadingSkeleton({ isPending, variant = 'grid', count = 3 }: LoadingSkeletonProps) {
  if (!isPending) return null;

  return (
    <div
      role="status"
      aria-label="Loading"
      className={
        variant === 'carousel'
          ? 'subtle-scrollbar flex min-w-0 gap-4.5 overflow-hidden px-0.5 pb-3'
          : 'grid grid-cols-1 gap-4.5 min-[621px]:grid-cols-2 min-[901px]:grid-cols-3'
      }
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className={
            variant === 'carousel'
              ? 'h-37.5 w-[min(85vw,360px)] shrink-0 animate-pulse rounded-[14px] bg-[#e8eef6] min-[621px]:w-[calc((100%-1.125rem)/2)] min-[901px]:w-[calc((100%-2.25rem)/3)]'
              : 'h-37.5 animate-pulse rounded-[14px] bg-[#e8eef6]'
          }
        />
      ))}
    </div>
  );
}
