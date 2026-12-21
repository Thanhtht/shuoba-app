import type { ReactNode } from 'react';

/** Yellow box with numbered red circles, as in the S11 and S14 mockups. */
export function StepList({ steps }: { steps: ReactNode[] }) {
  return (
    <ol className="space-y-4 rounded-xl bg-tint-yellow p-5">
      {steps.map((step, i) => (
        <li key={i} className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-red text-sm font-bold text-white"
          >
            {i + 1}
          </span>
          <span className="text-base">{step}</span>
        </li>
      ))}
    </ol>
  );
}
