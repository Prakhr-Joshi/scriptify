import {
  ArrowRight,
  ChevronDown,
  Download,
  FileText,
  Lock,
  Palette,
  Sparkles,
  Type,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { loadFont } from '../../fonts/font-loader';
import { getFontById, getFontCssStack } from '../../fonts/font-registry';
import type { NavSection } from '../../types/document';

interface HomeViewProps {
  onNavigate: (section: NavSection) => void;
}

const SHOWCASE_FONT_IDS = [
  'caveat',
  'dancing-script',
  'patrick-hand',
  'gochi-hand',
  'great-vibes',
  'architects-daughter',
];

const QUICK_CHIPS = [
  { label: 'Study Notes', preview: 'Chapter 4: Cellular Respiration — Key Takeaways & Diagrams' },
  { label: 'Personal Letter', preview: 'Dear Maya, I hope this handwritten note finds you well...' },
  { label: 'Daily Journal', preview: 'Morning reflections: three things I am grateful for today.' },
  { label: 'Reading List', preview: '1. Designing Data-Intensive Applications\n2. The Design of Everyday Things' },
];

const FAQS = [
  {
    q: 'Is Scriptify completely free to use?',
    a: 'Yes. Scriptify has no subscriptions, no paywalls, and no mandatory sign-up. All 117 handwriting fonts, paper styles, and PNG/JPG/PDF exports are free.',
  },
  {
    q: 'Does Scriptify upload my documents to any server?',
    a: 'No. Your text, formatting, Canvas rendering, and PDF generation run 100% locally in your browser. Drafts are saved only in your browser’s IndexedDB.',
  },
  {
    q: 'What paper sizes and export formats are supported?',
    a: 'Scriptify supports A4 and US Letter in both Portrait and Landscape orientations, with exports to 150 DPI and 300 DPI PNG, JPG, and multi-page PDF.',
  },
  {
    q: 'Are the handwriting fonts properly licensed?',
    a: 'Yes. Every bundled font comes from verified Google Fonts / Fontsource releases under SIL Open Font License 1.1 or Apache 2.0, with local LICENSE files included.',
  },
];

export function HomeView({ onNavigate }: HomeViewProps) {
  const [heroNote, setHeroNote] = useState(
    'Dear Friend, turning typed notes into warm handwritten pages feels effortless.',
  );
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const showcaseFonts = SHOWCASE_FONT_IDS.map((id) => getFontById(id));

  useEffect(() => {
    for (const font of showcaseFonts) {
      void loadFont(font);
    }
  }, [showcaseFonts]);

  return (
    <main className="w-full overflow-x-hidden">
      {/* Hero Section */}
      <section className="horizon-hero-gradient relative px-4 pt-12 pb-16 sm:px-8 sm:pt-20 sm:pb-24">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ddc0b8]/80 bg-white/75 px-3.5 py-1.5 text-xs font-medium text-[#56423c] shadow-2xs backdrop-blur-xl dark:border-[#4b3e37] dark:bg-[#231f19]/80 dark:text-[#d5c8c1]">
            <span className="rounded-full bg-[#d6ed7a] px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#3f4c00] uppercase">
              Free &amp; Private
            </span>
            <span>117 Open-Source Handwriting Fonts • Runs Locally</span>
          </div>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[#1d1c15] sm:text-6xl sm:leading-[1.08] dark:text-[#f6f0e5]">
            Turn your words into handwriting.
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#56423c] sm:text-lg dark:text-[#d5c8c1]">
            Craft realistic handwritten notes, letters, study sheets, and journals right in your
            browser—with 117 licensed fonts, authentic paper backgrounds, and crisp PNG, JPG, and
            multi-page PDF exports.
          </p>

          {/* Interactive Quick-Start Prompt Card */}
          <div className="mt-9 w-full max-w-2xl rounded-3xl border border-[#ddc0b8]/80 bg-white/80 p-5 text-left shadow-[0_12px_40px_rgba(159,65,34,0.08)] backdrop-blur-xl sm:p-6 dark:border-[#4b3e37] dark:bg-[#231f19]/85">
            <label htmlFor="hero-preview-note" className="sr-only">
              Preview a handwritten sentence
            </label>
            <textarea
              id="hero-preview-note"
              rows={2}
              value={heroNote}
              onChange={(e) => setHeroNote(e.target.value)}
              className="w-full resize-none border-0 bg-transparent text-base text-[#1d1c15] placeholder:text-[#89726b] focus:outline-none sm:text-lg dark:text-[#f6f0e5]"
            />

            <div className="mt-3 rounded-2xl border border-[#ddc0b8]/50 bg-[#fff9ee] px-4 py-3 dark:border-[#4b3e37] dark:bg-[#1a1712]">
              <p className="text-[11px] font-bold tracking-wider text-[#89726b] uppercase">
                Live Preview • Caveat
              </p>
              <p
                className="mt-1 text-xl leading-snug text-[#1e3a8a] sm:text-2xl dark:text-[#93c5fd]"
                style={{ fontFamily: getFontCssStack(showcaseFonts[0]) }}
              >
                {heroNote || 'Start writing to see your words in handwriting...'}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#ddc0b8]/40 pt-4 dark:border-[#4b3e37]">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#56423c] dark:text-[#c7b9b2]">
                <Lock className="h-3.5 w-3.5 text-[#556500] dark:text-[#bbd062]" aria-hidden="true" />
                Zero uploads • Auto-saved in IndexedDB
              </div>

              <button
                type="button"
                onClick={() => onNavigate('editor')}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#9f4122] to-[#ff8a65] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] focus-visible:ring-offset-2"
              >
                Start Writing
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Starter Chips */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => setHeroNote(chip.preview)}
                className="rounded-full border border-[#ddc0b8]/70 bg-white/65 px-4 py-1.5 text-xs font-medium text-[#56423c] backdrop-blur-md transition-colors hover:bg-white hover:text-[#9f4122] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] dark:border-[#4b3e37] dark:bg-[#231f19]/70 dark:text-[#d5c8c1] dark:hover:bg-[#333029]"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Statement */}
      <section className="mx-auto max-w-4xl px-4 py-12 text-center sm:px-8 sm:py-16">
        <h2 className="text-2xl font-bold tracking-tight text-[#1d1c15] sm:text-4xl dark:text-[#f6f0e5]">
          Warm, tactile documents without leaving your browser.
        </h2>
      </section>

      {/* Feature Cards 01 - 03 */}
      <section className="mx-auto max-w-6xl space-y-8 px-4 pb-16 sm:px-8">
        {/* Feature 01 */}
        <div className="grid overflow-hidden rounded-[32px] border border-[#ddc0b8]/70 bg-white/75 shadow-[0_8px_32px_rgba(159,65,34,0.05)] backdrop-blur-xl md:grid-cols-2 dark:border-[#4b3e37] dark:bg-[#231f19]/80">
          <div className="flex flex-col justify-center p-8 sm:p-10">
            <span className="text-xs font-bold tracking-widest text-[#89726b] uppercase">
              01 / 03
            </span>
            <h3 className="mt-3 text-2xl font-bold tracking-tight text-[#1d1c15] sm:text-3xl dark:text-[#f6f0e5]">
              117 genuine, licensed handwriting fonts
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#56423c] sm:text-base dark:text-[#d5c8c1]">
              Browse cursive, neat print, casual pen, rounded, and formal scripts. Fonts are bundled
              locally under open-source licences and loaded strictly on demand.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('fonts')}
              className="mt-6 inline-flex w-fit items-center gap-2 rounded-full border border-[#ddc0b8] bg-[#f9f3e8] px-5 py-2.5 text-xs font-semibold text-[#1d1c15] transition-colors hover:bg-[#ffdbd0]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#f6f0e5]"
            >
              <Type className="h-3.5 w-3.5 text-[#9f4122]" aria-hidden="true" />
              Explore Font Library
            </button>
          </div>
          <div className="horizon-dot-grid flex items-center justify-center border-t border-[#ddc0b8]/50 bg-[#f9f3e8]/70 p-8 md:border-t-0 md:border-l dark:border-[#4b3e37] dark:bg-[#1c1813]">
            <div className="grid w-full max-w-sm gap-3">
              {showcaseFonts.slice(0, 3).map((font) => (
                <div
                  key={font.id}
                  className="rounded-2xl border border-[#ddc0b8]/70 bg-white/90 px-4 py-3 shadow-2xs dark:border-[#4b3e37] dark:bg-[#26211a]"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#89726b]">
                    <span>{font.displayName}</span>
                    <span className="rounded-full bg-[#d6ed7a]/60 px-2 py-0.5 text-[10px] text-[#3f4c00]">
                      {font.category}
                    </span>
                  </div>
                  <p
                    className="mt-1 truncate text-lg text-[#1d1c15] dark:text-[#f6f0e5]"
                    style={{ fontFamily: getFontCssStack(font) }}
                  >
                    The quick brown fox jumps over the lazy dog.
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Feature 02 & 03 Grid */}
        <div className="grid gap-8 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-[32px] border border-[#ddc0b8]/70 bg-white/75 p-8 shadow-[0_8px_32px_rgba(159,65,34,0.05)] backdrop-blur-xl sm:p-10 dark:border-[#4b3e37] dark:bg-[#231f19]/80">
            <div>
              <span className="text-xs font-bold tracking-widest text-[#89726b] uppercase">
                02 / 03
              </span>
              <h3 className="mt-3 text-2xl font-bold tracking-tight text-[#1d1c15] dark:text-[#f6f0e5]">
                Realistic papers &amp; deterministic variation
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#56423c] dark:text-[#d5c8c1]">
                Switch between Ruled Notebook, College Ruled, Grid, Dotted, Yellow Notepad, or any
                custom solid colour. Enable subtle seeded handwriting variation and shuffle anytime.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {['Ruled Notebook', 'Dotted Paper', 'Yellow Notepad', 'Grid Paper'].map((paper) => (
                <span
                  key={paper}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#bbe9ff]/50 px-3 py-1 text-xs font-medium text-[#074457] dark:bg-[#326578]/40 dark:text-[#bbe9ff]"
                >
                  <Palette className="h-3 w-3" aria-hidden="true" />
                  {paper}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[32px] border border-[#ddc0b8]/70 bg-white/75 p-8 shadow-[0_8px_32px_rgba(159,65,34,0.05)] backdrop-blur-xl sm:p-10 dark:border-[#4b3e37] dark:bg-[#231f19]/80">
            <div>
              <span className="text-xs font-bold tracking-widest text-[#89726b] uppercase">
                03 / 03
              </span>
              <h3 className="mt-3 text-2xl font-bold tracking-tight text-[#1d1c15] dark:text-[#f6f0e5]">
                Multi-page pagination &amp; high-DPI exports
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#56423c] dark:text-[#d5c8c1]">
                Long notes automatically paginate across A4 or US Letter pages in Portrait or
                Landscape. Download crisp 150 DPI or 300 DPI PNG, JPG, and multi-page PDF files.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {[
                { label: 'PNG 300 DPI', icon: Download },
                { label: 'JPG Image', icon: Sparkles },
                { label: 'Multi-Page PDF', icon: FileText },
              ].map(({ label, icon: Icon }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#ffdbd0]/70 px-3 py-1 text-xs font-semibold text-[#752305] dark:bg-[#9f4122]/30 dark:text-[#ffb59e]"
                >
                  <Icon className="h-3 w-3" aria-hidden="true" />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#1d1c15] sm:text-4xl dark:text-[#f6f0e5]">
              Frequently asked questions
            </h2>
            <p className="mt-3 text-sm text-[#56423c] dark:text-[#d5c8c1]">
              Everything you need to know about privacy, fonts, and exports.
            </p>
          </div>

          <div className="divide-y divide-[#ddc0b8]/60 rounded-3xl border border-[#ddc0b8]/70 bg-white/75 px-6 py-2 backdrop-blur-xl dark:divide-[#4b3e37] dark:border-[#4b3e37] dark:bg-[#231f19]/80">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left font-semibold text-[#1d1c15] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] dark:text-[#f6f0e5]"
                  >
                    <span className="text-base">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#89726b] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-sm leading-relaxed text-[#56423c] dark:text-[#d5c8c1]">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA & Clean Footer */}
      <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-8">
        <div className="horizon-cta-gradient rounded-[32px] px-6 py-14 text-center text-white shadow-lg sm:px-12">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Ready to write something personal?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/90 sm:text-base">
            Open the studio editor, pick your favourite handwriting font, and download your pages in
            seconds.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('editor')}
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-bold text-[#752305] shadow-md transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Start Writing
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <footer className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-[#ddc0b8]/50 pt-6 text-xs text-[#56423c] sm:flex-row dark:border-[#4b3e37] dark:text-[#c7b9b2]">
          <span>Scriptify — Text to Handwriting Studio</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('editor')}
              className="hover:text-[#9f4122] hover:underline"
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => onNavigate('fonts')}
              className="hover:text-[#9f4122] hover:underline"
            >
              117 Fonts
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="hover:text-[#9f4122] hover:underline"
            >
              Privacy &amp; Help
            </button>
          </div>
        </footer>
      </section>
    </main>
  );
}
