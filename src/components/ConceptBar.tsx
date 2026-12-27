/** Says up front that the travel company is not real. */
export function ConceptBar() {
  return (
    <p className="relative z-50 bg-[#050D14] px-4 py-2.5 text-center text-xs leading-relaxed text-white/85">
      Kaarwan is a made-up travel company, so nothing here can be booked. Concept website by{' '}
      <a
        href="https://www.vortexautomations.agency/"
        className="whitespace-nowrap font-semibold text-white underline underline-offset-2"
      >
        Vortex Automations
      </a>
    </p>
  );
}
