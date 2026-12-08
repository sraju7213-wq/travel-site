export default function Loading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading page"
      className="min-h-[100dvh] w-full bg-[var(--background)]"
    >
      <div className="fixed inset-x-0 top-0 z-[90] h-[2px] overflow-hidden bg-white/5">
        <div className="h-full w-1/3 animate-[shimmer_1.1s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-brass to-transparent" />
      </div>
    </div>
  );
}
