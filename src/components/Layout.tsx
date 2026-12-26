import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  Home,
  Info,
  LogOut,
  Menu,
  RotateCcw,
  X,
} from 'lucide-react';
import { useFtuData } from '../context/FtuDataContext';
import { getRolePolicy } from '../config/roleAccess';
import { AppScreen } from '../types/erd';
import { DEMO_TODAY, formatDateVN } from '../utils/dateAndCsv';
import { FtuSealLogo } from './FtuSealLogo';
import { formatRoleLabel, I18N, SCREEN_LABELS } from '../lib/i18n';

const BASE_SCREEN_ORDER: AppScreen[] = [
  'overview',
  'about',
  'scholarships',
  'partners',
  'international',
  'exchange',
  'delegations',
  'activities',
];

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const {
    activeScreen,
    setActiveScreen,
    currentRole,
    currentActorName,
    currentStaff,
    currentStudent,
    getDonViName,
    logoutToLogin,
    resetDemoData,
    language,
    setLanguage,
    toasts,
    dismissToast,
  } = useFtuData();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const t = I18N[language];
  const policy = getRolePolicy(currentRole);

  const visibleNavItems = BASE_SCREEN_ORDER.filter((id) =>
    policy.allowedScreens.includes(id)
  ).map((id) => ({
    id,
    label:
      language === 'en'
        ? SCREEN_LABELS.en[id]
        : policy.screenLabels?.[id] || SCREEN_LABELS.vi[id],
  }));

  const currentNav =
    visibleNavItems.find((n) => n.id === activeScreen) || visibleNavItems[0];

  useEffect(() => {
    const titleLabel = currentNav?.label || SCREEN_LABELS[language].overview;
    document.title =
      language === 'en'
        ? `${titleLabel} — FTU Office of International Affairs`
        : `${titleLabel} — Hệ thống Quản lý HTQT FTU`;

    if (typeof window !== 'undefined') {
      const canonicalUrl = window.location.origin + window.location.pathname;
      let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'canonical';
        document.head.appendChild(link);
      }
      link.href = canonicalUrl;
    }
  }, [currentNav?.label, language]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const actorAffiliation = currentStaff
    ? getDonViName(currentStaff.MaDonVi)
    : currentStudent
    ? getDonViName(currentStudent.MaDonVi)
    : '';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F9] text-[#1F2428]">
      {/* 1. White Institutional Masthead matching htqt.ftu.edu.vn */}
      <header className="bg-white border-b border-[#EAE5E5]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 text-[#475569] hover:bg-[#FDF2F2] hover:text-[#A61C1C] shrink-0 cursor-pointer"
              aria-label={t.openMenu}
            >
              <Menu className="h-5 w-5" />
            </button>
            <FtuSealLogo
              language={language}
              onClick={() => setActiveScreen(policy.defaultScreen)}
            />
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            {/* Compact VI / EN Language Switcher */}
            <div
              className="inline-flex items-center border border-[#E2DCDC] rounded-md overflow-hidden bg-white"
              role="group"
              aria-label="Language"
            >
              <Globe className="h-3.5 w-3.5 text-[#64748B] ml-2 mr-1 hidden sm:block" />
              <button
                type="button"
                onClick={() => setLanguage('vi')}
                className={`px-2 py-1 text-[11.5px] font-bold tracking-wide transition-colors cursor-pointer ${
                  language === 'vi'
                    ? 'bg-[#A61C1C] text-white'
                    : 'text-[#475569] hover:bg-[#F8F4F4]'
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 text-[11.5px] font-bold tracking-wide transition-colors cursor-pointer ${
                  language === 'en'
                    ? 'bg-[#A61C1C] text-white'
                    : 'text-[#475569] hover:bg-[#F8F4F4]'
                }`}
              >
                EN
              </button>
            </div>

            {/* Active user & role */}
            <div className="hidden md:block text-right leading-tight max-w-[200px]">
              <div className="text-[12.5px] font-bold text-[#A61C1C] truncate">
                {formatRoleLabel(currentRole, language)}
              </div>
              <div className="text-[12px] text-[#334155] truncate mt-0.5">
                {currentActorName}
              </div>
              {actorAffiliation && (
                <div className="text-[11px] text-[#64748B] truncate">{actorAffiliation}</div>
              )}
            </div>

            {/* Sign out / Switch role */}
            <button
              type="button"
              onClick={logoutToLogin}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E2DCDC] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#334155] hover:border-[#A61C1C] hover:text-[#A61C1C] transition-colors cursor-pointer whitespace-nowrap"
              title={`${t.switchRole} / ${t.logout}`}
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{t.logout}</span>
            </button>
          </div>
        </div>

        {/* 2. Signature Deep FTU Crimson Horizontal Navigation Bar */}
        <nav
          className="bg-[#A61C1C] text-white shadow-[0_2px_6px_-2px_rgba(125,13,18,0.28)]"
          aria-label={t.navAria}
        >
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-4">
            <div className="flex items-center h-full overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setActiveScreen(policy.defaultScreen)}
                className={`h-full px-3 flex items-center justify-center transition-colors cursor-pointer shrink-0 border-b-[3px] ${
                  activeScreen === 'overview'
                    ? 'border-white bg-black/15 text-white'
                    : 'border-transparent text-white/90 hover:bg-black/10 hover:text-white'
                }`}
                aria-label={SCREEN_LABELS[language].overview}
                title={SCREEN_LABELS[language].overview}
              >
                <Home className="h-4 w-4" />
              </button>

              {visibleNavItems.map((item) => {
                const active = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveScreen(item.id)}
                    className={`h-full px-2.5 flex items-center text-[11.5px] font-bold uppercase tracking-[0.025em] whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-[3px] ${
                      active
                        ? 'border-white bg-black/15 text-white'
                        : 'border-transparent text-white/90 hover:bg-black/10 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden md:flex items-center gap-3 shrink-0 text-[12px] text-white/85">
              {policy.canManageDatabase && (
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11.5px] font-semibold text-white/90 hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap"
                  title={t.resetDemo}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.resetDemo}
                </button>
              )}
              <span className="font-mono tabular-nums whitespace-nowrap">
                {formatDateVN(DEMO_TODAY)}
              </span>
            </div>
          </div>
        </nav>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#111827]/45 flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-[280px] h-full bg-white flex flex-col shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#A61C1C] text-white px-4 py-4 flex items-center justify-between">
              <div className="min-w-0">
                <div className="text-[12px] font-semibold text-white/85 truncate">
                  {formatRoleLabel(currentRole, language)}
                </div>
                <div className="text-[14px] font-bold truncate mt-0.5">{currentActorName}</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded hover:bg-white/15 cursor-pointer"
                aria-label={t.closeMenu}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {visibleNavItems.map((item) => {
                const active = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveScreen(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-md text-[13px] font-bold uppercase tracking-wide cursor-pointer ${
                      active
                        ? 'bg-[#FDF2F2] text-[#A61C1C]'
                        : 'text-[#334155] hover:bg-[#F8F6F6]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <div className="p-3 border-t border-[#EAE5E5] space-y-2">
              {policy.canManageDatabase && (
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-md border border-[#E2DCDC] py-2 text-[12.5px] font-medium text-[#334155] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.resetDemo}
                </button>
              )}
              <button
                type="button"
                onClick={logoutToLogin}
                className="w-full flex items-center justify-center gap-2 rounded-md bg-[#A61C1C] py-2 text-[12.5px] font-semibold text-white cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                {t.switchRole} / {t.logout}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Main Content Area */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>

      {/* 4. Official FTU Crimson Footnote / Footer matching htqt.ftu.edu.vn */}
      <footer className="bg-[#A61C1C] text-white mt-auto">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="text-[13.5px] sm:text-[14px] leading-relaxed text-white/95 space-y-0.5">
            <div className="font-semibold text-white">{t.footerOfficeLine}</div>
            <div>{t.footerUnivLine}</div>
            <div>{t.footerAddressLine}</div>
            <div className="font-mono text-[13px] text-white/90 pt-0.5">{t.footerTelLine}</div>
          </div>

          <div className="md:text-right text-[12.5px] text-white/80 space-y-1">
            <div>{t.footerCopyright}</div>
            <div className="font-mono text-[11.5px] text-white/70">{t.footerSchemaNote}</div>
          </div>
        </div>
      </footer>

      {/* Toast stack */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)]"
          aria-live="polite"
        >
          {toasts.map((toast) => {
            const Icon =
              toast.type === 'success'
                ? CheckCircle2
                : toast.type === 'error'
                ? AlertCircle
                : Info;
            const colorClass =
              toast.type === 'success'
                ? 'text-[#15803D]'
                : toast.type === 'error'
                ? 'text-[#B91C1C]'
                : 'text-[#A61C1C]';
            return (
              <div
                key={toast.id}
                className="flex items-start gap-2.5 rounded-lg border border-[#E6E2E2] bg-white px-4 py-3 shadow-lg"
              >
                <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${colorClass}`} />
                <p className="text-[13px] text-[#111827] leading-snug flex-1">{toast.message}</p>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="text-[#94A3B8] hover:text-[#475569] shrink-0 cursor-pointer"
                  aria-label={t.closeMenu}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
