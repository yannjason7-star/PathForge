/**
 * Soft floating ambient orbs (teal / gold / navy) that sit behind the
 * dashboard shells. CSS-driven for 60fps, hidden-reduced-motion safe.
 */
export default function AmbientGlow() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="pf-drift absolute -right-24 -top-28 h-72 w-72 rounded-full bg-[#087f71]/15 blur-3xl md:h-[480px] md:w-[480px]" />
      <div className="pf-drift pf-drift-slow absolute -bottom-32 -left-24 h-64 w-64 rounded-full bg-[#c5a059]/15 blur-3xl md:h-[420px] md:w-[420px]" />
      <div className="pf-drift pf-drift-reverse absolute left-1/2 top-1/3 h-56 w-56 rounded-full bg-[#081e2c]/10 blur-3xl md:h-[360px] md:w-[360px]" />
    </div>
  );
}
