'use client';

/** Opens the browser's print dialog. */
export function PrintButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      Print the cards
    </button>
  );
}
