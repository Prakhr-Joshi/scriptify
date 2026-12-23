import { Eye, FileEdit, Loader2, SlidersHorizontal } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { EditorPanel } from './components/editor/EditorPanel';
import { TopNav } from './components/layout/TopNav';
import { PreviewPanel } from './components/preview/PreviewPanel';
import { SettingsPanel } from './components/settings/SettingsPanel';
import { loadFont } from './fonts/font-loader';
import { getAllFonts, getFontById } from './fonts/font-registry';
import { useDocumentPersistence } from './hooks/useDocumentPersistence';
import { DEFAULT_DOCUMENT_SETTINGS } from './store/defaultSettings';
import { loadUserPreferences, saveUserPreferences } from './store/userPreferences';
import type { DocumentSettings, NavSection } from './types/document';

const HomeView = lazy(() =>
  import('./components/layout/HomeView').then((m) => ({ default: m.HomeView })),
);
const FontLibraryView = lazy(() =>
  import('./components/font-library/FontLibraryView').then((m) => ({
    default: m.FontLibraryView,
  })),
);
const AboutView = lazy(() =>
  import('./components/layout/AboutView').then((m) => ({ default: m.AboutView })),
);

type MobilePane = 'editor' | 'settings' | 'preview';

function ViewLoadingFallback() {
  return (
    <div className="flex flex-1 items-center justify-center p-12 text-sm text-slate-500 dark:text-slate-400">
      <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" aria-hidden="true" />
      Loading view...
    </div>
  );
}

export function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [isDark, setIsDark] = useState(false);

  const initialPrefs = useMemo(() => loadUserPreferences(), []);
  const allFonts = useMemo(() => getAllFonts(), []);

  const {
    document: activeDocument,
    restoredFromStorage,
    saveStatus,
    lastSavedAt,
    saveError,
    editorSyncVersion,
    updateTitle,
    updateBlocks,
    startNewDocument,
    clearCurrentDocument,
    loadSampleDocument,
    retrySave,
  } = useDocumentPersistence();

  const [settings, setSettings] = useState<DocumentSettings>(() => ({
    ...DEFAULT_DOCUMENT_SETTINGS,
    fontId: initialPrefs.selectedFontId,
  }));
  const [favouriteFontIds, setFavouriteFontIds] = useState<string[]>(
    initialPrefs.favouriteFontIds,
  );
  const [mobilePane, setMobilePane] = useState<MobilePane>('editor');

  useEffect(() => {
    window.document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const activeFont = useMemo(() => getFontById(settings.fontId), [settings.fontId]);

  useEffect(() => {
    void loadFont(activeFont);
  }, [activeFont]);

  useEffect(() => {
    saveUserPreferences({
      selectedFontId: settings.fontId,
      favouriteFontIds,
    });
  }, [settings.fontId, favouriteFontIds]);

  const handleUpdateSetting = <K extends keyof DocumentSettings>(
    key: K,
    value: DocumentSettings[K],
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleToggleFavourite = (fontId: string) => {
    setFavouriteFontIds((prev) =>
      prev.includes(fontId) ? prev.filter((id) => id !== fontId) : [...prev, fontId],
    );
  };

  const handleSelectFontFromLibrary = (fontId: string) => {
    handleUpdateSetting('fontId', fontId);
    setActiveSection('editor');
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#fff9ee] text-[#1d1c15] dark:bg-[#171510] dark:text-[#f6f0e5]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-[#9f4122] focus:px-4 py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-md"
      >
        Skip to main content
      </a>

      <TopNav
        activeSection={activeSection}
        onNavigate={setActiveSection}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />

      <div id="main-content" className="flex flex-1 flex-col">
        {activeSection !== 'editor' && (
          <Suspense fallback={<ViewLoadingFallback />}>
            {activeSection === 'home' && <HomeView onNavigate={setActiveSection} />}
            {activeSection === 'fonts' && (
              <FontLibraryView
                fonts={allFonts}
                selectedFontId={settings.fontId}
                favouriteIds={favouriteFontIds}
                onSelectFont={handleSelectFontFromLibrary}
                onToggleFavourite={handleToggleFavourite}
              />
            )}
            {activeSection === 'about' && <AboutView />}
          </Suspense>
        )}

        {activeSection === 'editor' && (
          <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col px-3 py-3 sm:px-5 sm:py-4">
            {/* Mobile / Tablet Pane Switcher */}
            <div
              className="mb-3 grid grid-cols-3 gap-1 rounded-full border border-[#ddc0b8]/70 bg-white/80 p-1 shadow-2xs backdrop-blur-md lg:hidden dark:border-[#4b3e37] dark:bg-[#231f19]/80"
              role="tablist"
              aria-label="Workspace sections"
            >
              {(
                [
                  { id: 'editor', label: 'Editor', icon: FileEdit },
                  { id: 'settings', label: 'Customize', icon: SlidersHorizontal },
                  { id: 'preview', label: 'Preview', icon: Eye },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = mobilePane === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMobilePane(id)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] ${
                      active
                        ? 'bg-gradient-to-r from-[#9f4122] to-[#ff8a65] text-white'
                        : 'text-[#56423c] hover:bg-[#f3ede2] dark:text-[#d5c8c1] dark:hover:bg-[#333029]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
            </div>

            {/* 3-Column Desktop Workspace */}
            <div className="grid flex-1 gap-4 lg:h-[calc(100vh-5.5rem)] lg:grid-cols-[minmax(300px,1fr)_310px_minmax(380px,1.25fr)]">
              <div className={`min-h-0 ${mobilePane === 'editor' ? 'block' : 'hidden lg:block'}`}>
                <EditorPanel
                  document={activeDocument}
                  editorSyncVersion={editorSyncVersion}
                  saveStatus={saveStatus}
                  lastSavedAt={lastSavedAt}
                  saveError={saveError}
                  restoredFromStorage={restoredFromStorage}
                  onTitleChange={updateTitle}
                  onBlocksChange={updateBlocks}
                  onNewDocument={startNewDocument}
                  onClearDocument={clearCurrentDocument}
                  onLoadSample={loadSampleDocument}
                  onRetrySave={retrySave}
                />
              </div>

              <div className={`min-h-0 ${mobilePane === 'settings' ? 'block' : 'hidden lg:block'}`}>
                <SettingsPanel
                  settings={settings}
                  fonts={allFonts}
                  onUpdate={handleUpdateSetting}
                  onOpenFontLibrary={setActiveSection}
                />
              </div>

              <div className={`min-h-0 ${mobilePane === 'preview' ? 'block' : 'hidden lg:block'}`}>
                <PreviewPanel
                  document={activeDocument}
                  settings={settings}
                  activeFont={activeFont}
                />
              </div>
            </div>
          </main>
        )}
      </div>
    </div>
  );
}

export default App;
