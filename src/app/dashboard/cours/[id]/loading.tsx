export default function LoadingCourse() {
  return (
    <div className="mx-auto flex w-full max-w-5xl animate-pulse flex-col gap-6" aria-label="Chargement du cours">
      <div className="h-5 w-28 rounded-full bg-surface-container" />
      <div className="h-64 rounded-3xl bg-surface-container-low" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-72 rounded-3xl bg-surface-container-low" />
        <div className="h-72 rounded-3xl bg-surface-container-low" />
      </div>
    </div>
  );
}
