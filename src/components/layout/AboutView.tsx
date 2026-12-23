import { CheckCircle2, ShieldCheck } from 'lucide-react';

const CAPABILITIES = [
  { label: 'Rich-Text Editor', detail: 'TipTap formatting (Bold, Italic, Underline, Headings, Lists) with Undo/Redo & paste sanitization' },
  { label: 'Local Draft Persistence', detail: 'Automatic debounced IndexedDB saving and instant draft restoration on refresh' },
  { label: '117 Handwriting Fonts', detail: 'Verified SIL OFL 1.1 & Apache 2.0 fonts bundled locally and loaded on demand' },
  { label: 'Canvas Rendering & Pagination', detail: 'High-DPI HTML Canvas rendering across A4 & US Letter with 8 programmatic paper styles' },
  { label: 'Client-Side Exports', detail: '150 DPI & 300 DPI PNG, JPG, and multi-page PDF downloads' },
];

export function AboutView() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-3xl font-extrabold tracking-tight text-[#1d1c15] dark:text-[#f6f0e5]">
        Help &amp; About Scriptify
      </h1>
      <p className="mt-2 text-base leading-relaxed text-[#56423c] dark:text-[#d5c8c1]">
        Scriptify is a free, privacy-first text-to-handwriting studio built for creative notes,
        personal letters, study sheets, and journals.
      </p>

      {/* Privacy Card */}
      <section className="mt-6 rounded-3xl border border-[#bbd062]/70 bg-[#d6ed7a]/25 p-6 dark:border-[#3f4c00] dark:bg-[#3f4c00]/20">
        <div className="flex items-center gap-2 text-[#3f4c00] dark:text-[#d6ed7a]">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          <h2 className="text-base font-bold">Privacy-First by Design</h2>
        </div>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[#181e00] dark:text-[#e6f2b5]">
          <li>All text processing, Canvas rendering, and PDF exports happen locally in your browser.</li>
          <li>No mandatory accounts, no analytics tracking, and no external text uploads.</li>
          <li>Saved documents and font preferences stay in your browser&apos;s local storage and IndexedDB.</li>
        </ul>
      </section>

      {/* Capabilities */}
      <section className="mt-8 rounded-3xl border border-[#ddc0b8]/70 bg-white/80 p-6 shadow-xs backdrop-blur-xl dark:border-[#4b3e37] dark:bg-[#231f19]/80">
        <h2 className="text-lg font-bold text-[#1d1c15] dark:text-[#f6f0e5]">
          Studio Capabilities
        </h2>
        <div className="mt-4 space-y-3">
          {CAPABILITIES.map((item) => (
            <div
              key={item.label}
              className="flex items-start gap-3 rounded-2xl border border-[#ddc0b8]/50 bg-[#f9f3e8]/70 px-4 py-3 dark:border-[#4b3e37] dark:bg-[#1c1813]"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#556500] dark:text-[#d6ed7a]"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-[#1d1c15] dark:text-[#f6f0e5]">
                  {item.label}
                </p>
                <p className="mt-0.5 text-xs text-[#56423c] dark:text-[#c7b9b2]">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
