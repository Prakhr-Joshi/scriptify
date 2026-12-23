import { AlignCenter, AlignLeft, AlignRight, Shuffle, Sparkles } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { INK_COLOR_MAP, PAPER_LABELS } from '../../store/defaultSettings';
import type {
  DocumentSettings,
  HandwritingFontRecord,
  InkPreset,
  NavSection,
  PageOrientation,
  PageSize,
  PaperType,
  TextAlignment,
} from '../../types/document';

function getPaperSwatchStyle(paperType: PaperType, customColor: string): CSSProperties {
  switch (paperType) {
    case 'plain-white':
      return { backgroundColor: '#ffffff' };
    case 'ruled-notebook':
    case 'college-ruled':
    case 'wide-ruled':
      return {
        backgroundColor: '#ffffff',
        backgroundImage:
          'linear-gradient(to right, transparent 6px, #fca5a5 6px, #fca5a5 7px, transparent 7px), repeating-linear-gradient(to bottom, transparent 0px, transparent 6px, #cbd5e1 6px, #cbd5e1 7px)',
      };
    case 'notebook-red-margin':
      return {
        backgroundColor: '#ffffff',
        backgroundImage:
          'linear-gradient(to right, transparent 6px, #ef4444 6px, #ef4444 7px, transparent 7px, transparent 8px, #ef4444 8px, #ef4444 9px, transparent 9px), repeating-linear-gradient(to bottom, transparent 0px, transparent 6px, #bfdbfe 6px, #bfdbfe 7px)',
      };
    case 'legal-ruled':
      return {
        backgroundColor: '#fef9c3',
        backgroundImage:
          'linear-gradient(to right, transparent 6px, #ef4444 6px, #ef4444 7px, transparent 7px), repeating-linear-gradient(to bottom, transparent 0px, transparent 6px, #93c5fd 6px, #93c5fd 7px)',
      };
    case 'grid-paper':
      return {
        backgroundColor: '#ffffff',
        backgroundImage:
          'linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)',
        backgroundSize: '6px 6px',
      };
    case 'engineering-grid':
      return {
        backgroundColor: '#f3f9f2',
        backgroundImage:
          'linear-gradient(to right, #9bc79e 1px, transparent 1px), linear-gradient(to bottom, #9bc79e 1px, transparent 1px)',
        backgroundSize: '6px 6px',
      };
    case 'dotted-paper':
      return {
        backgroundColor: '#ffffff',
        backgroundImage: 'radial-gradient(#94a3b8 0.8px, transparent 0.8px)',
        backgroundSize: '5px 5px',
      };
    case 'cream-dotted':
      return {
        backgroundColor: '#fbf6ea',
        backgroundImage: 'radial-gradient(#b5a895 0.8px, transparent 0.8px)',
        backgroundSize: '5px 5px',
      };
    case 'yellow-notepad':
      return {
        backgroundColor: '#fef9c3',
        backgroundImage:
          'linear-gradient(to right, transparent 6px, #f87171 6px, #f87171 7px, transparent 7px), repeating-linear-gradient(to bottom, transparent 0px, transparent 6px, #eab308 6px, #eab308 7px)',
      };
    case 'ivory-paper':
      return { backgroundColor: '#fdfaf0' };
    case 'cotton-paper':
      return { backgroundColor: '#fbf9f5' };
    case 'vintage-paper':
      return { backgroundColor: '#f3e7cf' };
    case 'recycled-paper':
      return { backgroundColor: '#ece7dd' };
    case 'soft-pink-stationery':
      return {
        backgroundColor: '#fdf2f4',
        backgroundImage:
          'repeating-linear-gradient(to bottom, transparent 0px, transparent 6px, #fbcfe8 6px, #fbcfe8 7px)',
      };
    case 'light-blue-stationery':
      return {
        backgroundColor: '#f0f7ff',
        backgroundImage:
          'repeating-linear-gradient(to bottom, transparent 0px, transparent 6px, #bae6fd 6px, #bae6fd 7px)',
      };
    case 'light-grey-paper':
      return { backgroundColor: '#f1f5f9' };
    case 'custom-solid':
      return { backgroundColor: customColor || '#ffffff' };
  }
}

interface SettingsPanelProps {
  settings: DocumentSettings;
  fonts: HandwritingFontRecord[];
  onUpdate: <K extends keyof DocumentSettings>(key: K, value: DocumentSettings[K]) => void;
  onOpenFontLibrary: (section: NavSection) => void;
}

type SettingsTab = 'style' | 'paper' | 'page';

const INK_PRESETS: { id: Exclude<InkPreset, 'custom'>; label: string; color: string }[] = [
  { id: 'dark-blue', label: 'Dark Blue', color: INK_COLOR_MAP['dark-blue'] },
  { id: 'blue', label: 'Blue', color: INK_COLOR_MAP.blue },
  { id: 'black', label: 'Black', color: INK_COLOR_MAP.black },
  { id: 'red', label: 'Red', color: INK_COLOR_MAP.red },
];

export function SettingsPanel({ settings, fonts, onUpdate, onOpenFontLibrary }: SettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('style');

  const handleInkPreset = (preset: Exclude<InkPreset, 'custom'>) => {
    onUpdate('inkPreset', preset);
    onUpdate('inkColor', INK_COLOR_MAP[preset]);
  };

  return (
    <aside
      aria-label="Customization Settings"
      className="flex h-full flex-col rounded-3xl border border-[#ddc0b8]/70 bg-white/90 shadow-[0_8px_32px_rgba(159,65,34,0.04)] backdrop-blur-md dark:border-[#4b3e37] dark:bg-[#231f19]/90"
    >
      {/* Tabs */}
      <div className="grid grid-cols-3 gap-1 border-b border-[#ddc0b8]/50 p-2 dark:border-[#4b3e37]" role="tablist">
        {(
          [
            { id: 'style', label: 'Style & Ink' },
            { id: 'paper', label: 'Paper' },
            { id: 'page', label: 'Page' },
          ] as const
        ).map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-full py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] ${
                selected
                  ? 'bg-[#ffdbd0] text-[#752305] dark:bg-[#9f4122]/40 dark:text-[#ffb59e]'
                  : 'text-[#56423c] hover:bg-[#f3ede2] hover:text-[#1d1c15] dark:text-[#d5c8c1] dark:hover:bg-[#333029]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Panel Body */}
      <div className="panel-scroll flex-1 space-y-5 overflow-y-auto p-4 text-sm">
        {activeTab === 'style' && (
          <>
            {/* Font Selection */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="font-select"
                  className="text-xs font-bold uppercase tracking-wider text-[#89726b] dark:text-[#c7b9b2]"
                >
                  Handwriting Font
                </label>
                <button
                  type="button"
                  onClick={() => onOpenFontLibrary('fonts')}
                  className="text-xs font-semibold text-[#9f4122] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] dark:text-[#ffb59e]"
                >
                  Browse All ({fonts.length})
                </button>
              </div>
              <select
                id="font-select"
                value={settings.fontId}
                onChange={(e) => onUpdate('fontId', e.target.value)}
                className="mt-1.5 w-full rounded-full border border-[#ddc0b8] bg-[#f9f3e8] px-3.5 py-2 text-sm text-[#1d1c15] focus:border-[#9f4122] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#f6f0e5]"
              >
                {fonts.map((font) => (
                  <option key={font.id} value={font.id}>
                    {font.displayName} ({font.category})
                  </option>
                ))}
              </select>
            </div>

            {/* Ink Colour */}
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-[#89726b] dark:text-[#c7b9b2]">
                Ink Colour
              </span>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {INK_PRESETS.map((preset) => {
                  const active = settings.inkPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleInkPreset(preset.id)}
                      aria-label={`${preset.label} ink`}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] ${
                        active
                          ? 'border-[#9f4122] bg-[#ffdbd0]/60 text-[#752305] dark:border-[#ffb59e] dark:bg-[#9f4122]/30 dark:text-[#ffb59e]'
                          : 'border-[#ddc0b8]/80 bg-white text-[#56423c] hover:bg-[#f3ede2] dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#d5c8c1]'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/15"
                        style={{ backgroundColor: preset.color }}
                        aria-hidden="true"
                      />
                      {preset.label}
                    </button>
                  );
                })}

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#ddc0b8]/80 bg-white px-3 py-1.5 text-xs font-medium text-[#56423c] hover:bg-[#f3ede2] dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#d5c8c1]">
                  <input
                    type="color"
                    aria-label="Custom ink colour"
                    value={settings.inkColor}
                    onChange={(e) => {
                      onUpdate('inkPreset', 'custom');
                      onUpdate('inkColor', e.target.value);
                    }}
                    className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                  />
                  Custom
                </label>
              </div>
            </div>

            {/* Sliders */}
            <div className="space-y-3.5">
              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="font-size-range" className="font-medium text-slate-700 dark:text-slate-300">
                    Font Size
                  </label>
                  <span className="font-mono text-slate-500">{settings.fontSizePx}px</span>
                </div>
                <input
                  id="font-size-range"
                  type="range"
                  min={12}
                  max={36}
                  step={1}
                  value={settings.fontSizePx}
                  onChange={(e) => onUpdate('fontSizePx', Number(e.target.value))}
                  className="mt-1 w-full accent-[#9f4122]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="line-spacing-range" className="font-medium text-slate-700 dark:text-slate-300">
                    Line Spacing
                  </label>
                  <span className="font-mono text-slate-500">{settings.lineSpacing.toFixed(1)}x</span>
                </div>
                <input
                  id="line-spacing-range"
                  type="range"
                  min={1.2}
                  max={2.4}
                  step={0.1}
                  value={settings.lineSpacing}
                  onChange={(e) => onUpdate('lineSpacing', Number(e.target.value))}
                  className="mt-1 w-full accent-[#9f4122]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="letter-spacing-range" className="font-medium text-slate-700 dark:text-slate-300">
                    Letter Spacing
                  </label>
                  <span className="font-mono text-slate-500">{settings.letterSpacingPx}px</span>
                </div>
                <input
                  id="letter-spacing-range"
                  type="range"
                  min={-1}
                  max={4}
                  step={0.2}
                  value={settings.letterSpacingPx}
                  onChange={(e) => onUpdate('letterSpacingPx', Number(e.target.value))}
                  className="mt-1 w-full accent-[#9f4122]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <label htmlFor="word-spacing-range" className="font-medium text-slate-700 dark:text-slate-300">
                    Word Spacing
                  </label>
                  <span className="font-mono text-slate-500">{settings.wordSpacingPx}px</span>
                </div>
                <input
                  id="word-spacing-range"
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={settings.wordSpacingPx}
                  onChange={(e) => onUpdate('wordSpacingPx', Number(e.target.value))}
                  className="mt-1 w-full accent-[#9f4122]"
                />
              </div>
            </div>

            {/* Text Alignment */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Text Alignment
              </span>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'left', label: 'Left', icon: AlignLeft },
                    { id: 'center', label: 'Center', icon: AlignCenter },
                    { id: 'right', label: 'Right', icon: AlignRight },
                  ] as { id: TextAlignment; label: string; icon: typeof AlignLeft }[]
                ).map(({ id, label, icon: Icon }) => {
                  const active = settings.textAlign === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdate('textAlign', id)}
                      aria-pressed={active}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-full border py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] ${
                        active
                          ? 'border-[#9f4122] bg-[#ffdbd0]/60 text-[#752305] dark:border-[#ffb59e] dark:bg-[#9f4122]/30 dark:text-[#ffb59e]'
                          : 'border-[#ddc0b8]/80 bg-white text-[#56423c] hover:bg-[#f3ede2] dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#d5c8c1]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Natural Variation */}
            <div className="rounded-2xl border border-[#ddc0b8]/70 bg-[#f9f3e8]/80 p-3.5 dark:border-[#4b3e37] dark:bg-[#1c1813]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#9f4122] dark:text-[#ffb59e]" aria-hidden="true" />
                  <span className="text-xs font-semibold text-[#1d1c15] dark:text-[#f6f0e5]">
                    Natural Variation
                  </span>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    checked={settings.naturalVariation}
                    onChange={(e) => onUpdate('naturalVariation', e.target.checked)}
                    className="h-4 w-4 rounded border-[#ddc0b8] accent-[#9f4122]"
                  />
                  <span className="sr-only">Enable natural handwriting variation</span>
                </label>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-[#56423c] dark:text-[#c7b9b2]">
                Adds subtle, deterministic line and word jitter on the Canvas.
              </p>
              <button
                type="button"
                onClick={() => onUpdate('variationSeed', Math.floor(Math.random() * 10000))}
                className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#ddc0b8] bg-white px-3 py-1 text-xs font-medium text-[#1d1c15] hover:bg-[#f3ede2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#f6f0e5]"
              >
                <Shuffle className="h-3 w-3" aria-hidden="true" />
                Shuffle Seed ({settings.variationSeed})
              </button>
            </div>
          </>
        )}

        {activeTab === 'paper' && (
          <div className="space-y-4">
            <span className="block text-xs font-bold uppercase tracking-wider text-[#89726b] dark:text-[#c7b9b2]">
              Paper Background
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(PAPER_LABELS) as PaperType[]).map((paperKey) => {
                const active = settings.paperType === paperKey;
                return (
                  <button
                    key={paperKey}
                    type="button"
                    onClick={() => onUpdate('paperType', paperKey)}
                    aria-pressed={active}
                    className={`flex items-center gap-2.5 rounded-2xl border px-2.5 py-2 text-left text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] ${
                      active
                        ? 'border-[#9f4122] bg-[#ffdbd0]/60 text-[#752305] dark:border-[#ffb59e] dark:bg-[#9f4122]/30 dark:text-[#ffb59e]'
                        : 'border-[#ddc0b8]/80 bg-white text-[#56423c] hover:bg-[#f3ede2] dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#d5c8c1]'
                    }`}
                  >
                    <span
                      className="h-7 w-5.5 shrink-0 rounded border border-black/15 shadow-2xs"
                      style={getPaperSwatchStyle(paperKey, settings.customPaperColor)}
                      aria-hidden="true"
                    />
                    <span className="leading-tight">{PAPER_LABELS[paperKey]}</span>
                  </button>
                );
              })}
            </div>

            {settings.paperType === 'custom-solid' && (
              <div className="rounded-2xl border border-[#ddc0b8]/70 p-3 dark:border-[#4b3e37]">
                <label
                  htmlFor="custom-paper-color"
                  className="flex items-center justify-between text-xs font-medium text-[#1d1c15] dark:text-[#f6f0e5]"
                >
                  <span>Custom Paper Colour</span>
                  <input
                    id="custom-paper-color"
                    type="color"
                    value={settings.customPaperColor}
                    onChange={(e) => onUpdate('customPaperColor', e.target.value)}
                    className="h-6 w-8 cursor-pointer rounded border border-[#ddc0b8] bg-transparent"
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {activeTab === 'page' && (
          <div className="space-y-4">
            {/* Page Size */}
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-[#89726b] dark:text-[#c7b9b2]">
                Page Size
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'A4', label: 'A4 (210 × 297 mm)' },
                    { id: 'US_LETTER', label: 'US Letter (8.5 × 11 in)' },
                  ] as { id: PageSize; label: string }[]
                ).map((item) => {
                  const active = settings.pageSize === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onUpdate('pageSize', item.id)}
                      aria-pressed={active}
                      className={`rounded-2xl border px-2.5 py-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] ${
                        active
                          ? 'border-[#9f4122] bg-[#ffdbd0]/60 text-[#752305] dark:border-[#ffb59e] dark:bg-[#9f4122]/30 dark:text-[#ffb59e]'
                          : 'border-[#ddc0b8]/80 bg-white text-[#56423c] hover:bg-[#f3ede2] dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#d5c8c1]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Orientation */}
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-[#89726b] dark:text-[#c7b9b2]">
                Orientation
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(['portrait', 'landscape'] as PageOrientation[]).map((orient) => {
                  const active = settings.orientation === orient;
                  return (
                    <button
                      key={orient}
                      type="button"
                      onClick={() => onUpdate('orientation', orient)}
                      aria-pressed={active}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] ${
                        active
                          ? 'border-[#9f4122] bg-[#ffdbd0]/60 text-[#752305] dark:border-[#ffb59e] dark:bg-[#9f4122]/30 dark:text-[#ffb59e]'
                          : 'border-[#ddc0b8]/80 bg-white text-[#56423c] hover:bg-[#f3ede2] dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#d5c8c1]'
                      }`}
                    >
                      {orient}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Margins & Padding */}
            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="margin-range" className="font-medium text-slate-700 dark:text-slate-300">
                  Page Margins
                </label>
                <span className="font-mono text-slate-500">{settings.marginMm}mm</span>
              </div>
              <input
                id="margin-range"
                type="range"
                min={8}
                max={35}
                step={1}
                value={settings.marginMm}
                onChange={(e) => onUpdate('marginMm', Number(e.target.value))}
                className="mt-1 w-full accent-indigo-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="padding-range" className="font-medium text-slate-700 dark:text-slate-300">
                  Content Padding
                </label>
                <span className="font-mono text-slate-500">{settings.paddingMm}mm</span>
              </div>
              <input
                id="padding-range"
                type="range"
                min={0}
                max={20}
                step={1}
                value={settings.paddingMm}
                onChange={(e) => onUpdate('paddingMm', Number(e.target.value))}
                className="mt-1 w-full accent-indigo-600"
              />
            </div>

            {/* Header / Footer / Page Numbers */}
            <div className="space-y-2.5 border-t border-slate-200 pt-3 dark:border-slate-800">
              <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Show Header</span>
                <input
                  type="checkbox"
                  checked={settings.showHeader}
                  onChange={(e) => onUpdate('showHeader', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
              </label>
              {settings.showHeader && (
                <input
                  type="text"
                  aria-label="Header text"
                  value={settings.headerText}
                  onChange={(e) => onUpdate('headerText', e.target.value)}
                  placeholder="Header text..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              )}

              <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Show Footer</span>
                <input
                  type="checkbox"
                  checked={settings.showFooter}
                  onChange={(e) => onUpdate('showFooter', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
              </label>
              {settings.showFooter && (
                <input
                  type="text"
                  aria-label="Footer text"
                  value={settings.footerText}
                  onChange={(e) => onUpdate('footerText', e.target.value)}
                  placeholder="Footer text..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              )}

              <label className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Show Page Numbers</span>
                <input
                  type="checkbox"
                  checked={settings.showPageNumbers}
                  onChange={(e) => onUpdate('showPageNumbers', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
