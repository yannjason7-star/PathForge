export default function IncubeLoading() {
  return (
    <div className="space-y-8 pb-10" aria-busy="true" aria-live="polite">
      <span className="sr-only">Chargement de votre espace incubé…</span>

      {/* Titre + sous-titre */}
      <div className="animate-pulse space-y-3">
        <div className="h-8 w-72 max-w-full rounded-lg bg-[#e7edf3]" />
        <div className="h-4 w-96 max-w-full rounded-md bg-[#e7edf3]/80" />
      </div>

      {/* Cartes KPI */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={`p-6 rounded-2xl border shadow-sm ${i === 2 ? "bg-[#081e2c] border-[#172538]" : "bg-white border-[#e7edf3]"}`}
          >
            <div className="animate-pulse flex flex-col justify-between h-full min-h-[168px]">
              <div className="space-y-4">
                <div className={`w-10 h-10 rounded-xl ${i === 2 ? "bg-[#172538]" : "bg-[#f4f6fb]"}`} />
                <div className={`h-3 w-32 rounded-md ${i === 2 ? "bg-[#172538]" : "bg-[#e7edf3]"}`} />
                <div className={`h-5 w-48 max-w-full rounded-md ${i === 2 ? "bg-[#172538]" : "bg-[#e7edf3]"}`} />
              </div>
              <div className="space-y-2 pt-4">
                <div className={`h-3 w-full rounded-full ${i === 2 ? "bg-[#172538]" : "bg-[#f4f6fb]"}`} />
                <div className={`h-1.5 w-full rounded-full ${i === 2 ? "bg-[#172538]" : "bg-[#f4f6fb]"}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Checklist + carte formation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-[#e7edf3] shadow-sm">
          <div className="animate-pulse space-y-4">
            <div className="h-4 w-40 rounded-md bg-[#e7edf3]" />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-md bg-[#f4f6fb] border border-[#e7edf3]" />
                <div className={`h-3 rounded-md bg-[#f4f6fb] ${i % 2 === 0 ? "w-3/4" : "w-1/2"}`} />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#e7edf3] shadow-sm">
          <div className="animate-pulse space-y-6">
            <div className="h-4 w-56 max-w-full rounded-md bg-[#e7edf3]" />
            <div className="aspect-video w-full rounded-xl bg-[#081e2c]/90 relative overflow-hidden flex items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-[#172538]" />
            </div>
            <div className="h-4 w-64 max-w-full rounded-md bg-[#e7edf3]" />
          </div>
        </div>
      </div>
    </div>
  );
}
