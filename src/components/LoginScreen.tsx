import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Globe,
  GraduationCap,
  Lock,
  ShieldCheck,
  User,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react';
import { useFtuData } from '../context/FtuDataContext';
import { ROLE_OPTIONS, VaiTroHeThong } from '../types/erd';
import { FtuSealLogo } from './FtuSealLogo';
import { formatRoleLabel, I18N } from '../lib/i18n';

const ROLE_ICONS: Record<VaiTroHeThong, React.FC<{ className?: string }>> = {
  'Quản trị hệ thống': ShieldCheck,
  'Lãnh đạo Phòng': UserCheck,
  'Chuyên viên HTQT': UserCog,
  'Đầu mối đơn vị': Building2,
  'Cán bộ, giảng viên': Users,
  'Sinh viên': GraduationCap,
};

export const LoginScreen: React.FC = () => {
  const { db, currentRole, loginAsRole, loginWithCredentials, language, setLanguage } = useFtuData();
  const t = I18N[language];

  const defaultUsername =
    db.TaiKhoan.find((tAcc) => tAcc.VaiTro === currentRole)?.TenDangNhap ||
    db.TaiKhoan[0]?.TenDangNhap ||
    '';

  const [username, setUsername] = useState(defaultUsername);
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title =
      language === 'en'
        ? 'Sign In — FTU Office of International Affairs'
        : 'Đăng nhập — Hệ thống Quản lý HTQT FTU';
  }, [language]);

  const getAccountUsername = (role: VaiTroHeThong) =>
    db.TaiKhoan.find((acc) => acc.VaiTro === role)?.TenDangNhap || '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = loginWithCredentials(username, password);
    if (!res.ok) {
      setError(
        res.error ||
          (language === 'en'
            ? 'Invalid username or password.'
            : 'Tên đăng nhập hoặc mật khẩu không đúng.')
      );
    }
  };

  const handleQuickRole = (role: VaiTroHeThong) => {
    setError('');
    const u = getAccountUsername(role);
    if (u) setUsername(u);
    loginAsRole(role);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F9]">
      {/* Masthead matching htqt.ftu.edu.vn */}
      <header className="bg-white border-b border-[#EAE5E5]">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <FtuSealLogo language={language} />
          <div
            className="inline-flex items-center border border-[#E2DCDC] rounded-md overflow-hidden bg-white shrink-0"
            role="group"
            aria-label="Language"
          >
            <Globe className="h-3.5 w-3.5 text-[#64748B] ml-2 mr-1 hidden sm:block" />
            <button
              type="button"
              onClick={() => setLanguage('vi')}
              className={`px-2.5 py-1 text-[11.5px] font-bold cursor-pointer ${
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
              className={`px-2.5 py-1 text-[11.5px] font-bold cursor-pointer ${
                language === 'en'
                  ? 'bg-[#A61C1C] text-white'
                  : 'text-[#475569] hover:bg-[#F8F4F4]'
              }`}
            >
              EN
            </button>
          </div>
        </div>
        <div className="h-2.5 bg-[#A61C1C]" aria-hidden="true" />
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-[1040px] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Editorial Intro matching screenshot */}
          <section className="lg:col-span-6 space-y-5">
            <h1 className="text-3xl sm:text-[38px] font-extrabold tracking-tight leading-[1.14] text-[#1F2428] uppercase">
              {t.heroTitle}
            </h1>
            <div className="h-1 w-20 bg-[#A61C1C]" aria-hidden="true" />
            <p className="text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#475569] border-l-2 border-[#EAE5E5] pl-4">
              {t.heroSubtitle}
            </p>
          </section>

          {/* Right Sign In Box (No Google Sign-In button per earlier request) */}
          <section className="lg:col-span-6 bg-white rounded-xl border border-[#E6DFDF] shadow-[0_18px_48px_-24px_rgba(125,13,18,0.18)] p-6 sm:p-8">
            <h2 className="text-xl font-bold text-[#111827] tracking-tight">{t.loginTitle}</h2>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]"
                >
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="login-username"
                  className="block text-[12.5px] font-medium text-[#334155] mb-1.5"
                >
                  {t.loginUsername}
                </label>
                <div className="relative">
                  <User className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    required
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder={t.loginUsernamePlaceholder}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 py-2.5 text-[13.5px] text-[#111827] placeholder:text-[#94A3B8] font-mono"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-[12.5px] font-medium text-[#334155]"
                  >
                    {t.loginPassword}
                  </label>
                  <span className="text-[11.5px] text-[#64748B] font-mono">
                    {t.loginSampleHint}
                  </span>
                </div>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder={t.loginPasswordPlaceholder}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-10 py-2.5 text-[13.5px] text-[#111827] placeholder:text-[#94A3B8]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#111827] cursor-pointer"
                    aria-label={showPassword ? 'Hide' : 'Show'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#A61C1C] px-5 py-2.5 text-[14px] font-bold uppercase tracking-wide text-white hover:bg-[#8A1414] transition-colors cursor-pointer"
              >
                {t.loginButton}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Quick Role Selection */}
            <div className="mt-6 pt-5 border-t border-[#F1EDED]">
              <div className="text-[12px] font-semibold uppercase tracking-wide text-[#64748B] mb-3">
                {t.loginQuickRole}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ROLE_OPTIONS.map((opt) => {
                  const Icon = ROLE_ICONS[opt.role];
                  const accUser = getAccountUsername(opt.role);
                  const isMatched = username.trim().toLowerCase() === accUser.toLowerCase();

                  return (
                    <button
                      key={opt.role}
                      type="button"
                      onClick={() => handleQuickRole(opt.role)}
                      className={`group rounded-lg border px-3 py-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                        isMatched
                          ? 'border-[#A61C1C] bg-[#FDF2F2]'
                          : 'border-[#E6E2E2] bg-white hover:border-[#D9A7A7] hover:bg-[#FCF8F8]'
                      }`}
                    >
                      <div
                        className={`rounded-md p-1.5 shrink-0 transition-colors ${
                          isMatched
                            ? 'bg-[#A61C1C] text-white'
                            : 'bg-[#F4F5F7] text-[#475569] group-hover:text-[#A61C1C]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-[12.5px] font-semibold leading-tight truncate ${
                            isMatched ? 'text-[#8A1414]' : 'text-[#111827]'
                          }`}
                        >
                          {formatRoleLabel(opt.role, language)}
                        </div>
                        <div className="text-[11px] font-mono text-[#64748B] truncate mt-0.5">
                          {accUser}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Official FTU Crimson Footnote / Footer */}
      <footer className="bg-[#A61C1C] text-white">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-7 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="text-[13.5px] leading-relaxed text-white/95 space-y-0.5">
            <div className="font-semibold text-white">{t.footerOfficeLine}</div>
            <div>{t.footerUnivLine}</div>
            <div>{t.footerAddressLine}</div>
            <div className="font-mono text-[13px] text-white/90 pt-0.5">{t.footerTelLine}</div>
          </div>
          <div className="md:text-right text-[12px] text-white/80 space-y-1">
            <div>{t.footerCopyright}</div>
            <div className="font-mono text-[11.5px] text-white/70">{t.footerSchemaNote}</div>
          </div>
        </div>
      </footer>
    </div>
  );
};
