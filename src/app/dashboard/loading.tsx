export default function DashboardLoading() {
  return (
    <div
      role="status"
      aria-label="Chargement"
      className="flex animate-pulse flex-col gap-4 motion-reduce:animate-none md:gap-6"
    >
      <div className="h-40 rounded-3xl bg-surface-container-low md:h-48" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-6">
        <div className="flex flex-col gap-4 md:col-span-8 md:gap-6">
          <div className="h-44 rounded-3xl bg-surface-container-low" />
          <div className="h-56 rounded-3xl bg-surface-container-low" />
        </div>
        <div className="hidden h-72 rounded-3xl bg-surface-container-low md:col-span-4 md:block" />
      </div>
      <span className="sr-only">Chargement…</span>
    </div>
  );
}
