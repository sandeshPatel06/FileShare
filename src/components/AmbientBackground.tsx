/**
 * AmbientBackground renders a fixed, non-interactive multi-layered ambient light
 * field behind the entire application so layered glass surfaces catch subtle
 * depth and color in both dark and light themes.
 */
export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="ambient-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden no-print"
    >
      <div className="ambient-orb ambient-orb-primary" />
      <div className="ambient-orb ambient-orb-secondary" />
      <div className="ambient-orb ambient-orb-tertiary" />
      <div className="ambient-vignette" />
    </div>
  );
}
