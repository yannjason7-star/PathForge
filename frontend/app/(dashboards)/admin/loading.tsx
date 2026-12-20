export default function AdminLoading() {
  return (
    <div className="space-y-8 pb-10" aria-busy="true" aria-live="polite">
      <span className="sr-only">Chargement de la tour de contrôle…</span>

      {/* Titre + sous-titre */}
      <div className="animate-pulse space-y-3">
        <div className="h-8 w-64 max-w-full rounded-lg bg-[#e7edf3]" />
        <div className="h-4 w-[28rem] max-w-full rounded-md bg-[#e7edf3]/80" />
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`p-6 rounded-2xl border shadow-sm ${i === 3 ? "bg-[#081e2c] border-[#172538]" : "bg-white border-[#e7edf3]"}`}
          >
            <div className="animate-pulse min-h-[136px] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-3">
                <div className={`h-3 w-24 rounded-md ${i === 3 ? "bg-[#172538]" : "bg-[#e7edf3]"}`} />
                <div className={`w-9 h-9 rounded-xl ${i === 3 ? "bg-[#172538]" : "bg-[#f4f6fb]"}`} />
              </div>
              <div className="space-y-2">
                <div className={`h-8 w-20 rounded-md ${i === 3 ? "bg-[#172538]" : "bg-[#e7edf3]"}`} />
                <div className={`h-3 w-32 rounded-md ${i === 3 ? "bg-[#172538]" : "bg-[#f4f6fb]"}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* KYC panel */}
      <div className="bg-white rounded-2xl border border-[#e7edf3] shadow-sm p-6">
        <div className="animate-pulse space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="h-4 w-72 max-w-full rounded-md bg-[#e7edf3]" />
              <div className="h-3 w-96 max-w-full rounded-md bg-[#f4f6fb]" />
            </div>
            <div className="h-3 w-36 rounded-md bg-[#f4f6fb] hidden sm:block" />
          </div>
          <div className="divide-y divide-[#e7edf3]">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
                <div className="w-9 h-9 rounded-full bg-[#f4f6fb] border border-[#e7edf3]" />
                <div className="flex-1 space-y-2">
                  <div className={`h-3 rounded-md bg-[#e7edf3] ${i % 2 === 0 ? "w-1/3" : "w-1/4"}`} />
                  <div className="h-2.5 w-1/2 rounded-md bg-[#f4f6fb]" />
                </div>
                <div className="h-7 w-24 rounded-lg bg-[#f4f6fb] border border-[#e7edf3]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
