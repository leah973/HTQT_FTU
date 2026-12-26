import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { SEED_V5_DATABASE } from '../data/seedV5';
import type {
  AppScreen,
  CanBo,
  ChuongTrinh,
  DoanCongTac,
  DoiTac,
  DuAn,
  FtuDatabase,
  HocBong,
  HoiThao,
  HoSoDangKy,
  SinhVien,
  SinhVienQuocTe,
  ThoaThuan,
  TrangThaiCongNhan,
  TrangThaiDichThuat,
  TrangThaiHoSo,
  VaiTroHeThong,
  YeuCauDichThuat,
} from '../types/erd';
import { ROLE_OPTIONS } from '../types/erd';
import {
  V5_STORAGE_TABLES,
  type CoreApprovalDecision,
  type FtuV5Database,
  type V5StorageTableName,
  type VwForeignAffairsStatsRow,
  type VwInboundTranscriptRow,
  type VwOutboundRankingRow,
  type VwRuleAuditRow,
} from '../types/erdV5';
import { getRolePolicy } from '../config/roleAccess';
import { auth, googleProvider, isQuotaExceededError } from '../lib/firebase';
import {
  loadOrCreateWorkspace,
  resetWorkspaceToSeed,
  saveChangedTables,
  saveWorkspaceRole,
} from '../lib/ftuFirestore';
import type { Language } from '../lib/i18n';
import {
  parseNumId,
  V5_ROLE_ACCOUNTS,
  v5ToLegacyViewModel,
} from '../lib/v5Adapter';
import {
  selectForeignAffairsStats,
  selectInboundTranscript,
  selectOutboundRanking,
  selectRuleAudit,
} from '../lib/v5Selectors';
import { validateV5Row } from '../lib/v5Validators';
import { DEMO_TODAY } from '../utils/dateAndCsv';

const STORAGE_KEY_V5 = 'ftu_htqt_v5_db_v4';
const ROLE_STORAGE_KEY = 'ftu_htqt_demo_role_v2';
const DEMO_PASSWORD = '123456';

const VALID_ROLES = new Set<VaiTroHeThong>(ROLE_OPTIONS.map((r) => r.role));

export type ActivitiesSubTab =
  | 'scholarships'
  | 'projects'
  | 'conferences'
  | 'translations'
  | 'intl-students'
  | 'erd-log';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export interface NavigationTarget {
  screen: AppScreen;
  tab?: string;
  highlightId?: string;
}

export interface V5ViewsBundle {
  outboundRanking: VwOutboundRankingRow[];
  inboundTranscript: VwInboundTranscriptRow[];
  ruleAudit: VwRuleAuditRow[];
  foreignAffairsStats: VwForeignAffairsStatsRow[];
}

interface FtuContextValue {
  // Single source of truth: 42 bảng chuẩn SQL TINE313 v5 + audit_log (sync Firestore)
  v5Db: FtuV5Database;
  v5Views: V5ViewsBundle;
  insertV5Row: (table: V5StorageTableName, row: Record<string, unknown>) => ActionResult;
  updateV5Row: (
    table: V5StorageTableName,
    matchPk: Record<string, unknown>,
    patch: Record<string, unknown>
  ) => ActionResult;
  deleteV5Row: (table: V5StorageTableName, matchPk: Record<string, unknown>) => ActionResult;
  importV5Database: (raw: unknown) => ActionResult;
  approveV5Request: (
    requestId: number,
    decision: CoreApprovalDecision,
    note: string
  ) => ActionResult;

  // Projected view-model cho 5 màn hình hiện có (không lưu trùng trên Firestore)
  db: FtuDatabase;

  isAuthenticated: boolean;
  isSyncingAuth: boolean;
  firebaseUser: User | null;
  loginAsRole: (role: VaiTroHeThong) => void;
  loginWithCredentials: (username: string, password: string) => ActionResult;
  loginWithGoogle: () => Promise<ActionResult>;
  logoutToLogin: () => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  currentRole: VaiTroHeThong;
  setCurrentRole: (role: VaiTroHeThong) => void;
  currentActorName: string;
  currentStaff: CanBo | null;
  currentStudent: SinhVien | null;
  activeScreen: AppScreen;
  setActiveScreen: (screen: AppScreen) => void;
  pendingNav: NavigationTarget | null;
  clearPendingNav: () => void;
  navigateTo: (target: NavigationTarget) => void;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  pushToast: (type: ToastItem['type'], message: string) => void;
  resetDemoData: () => void;

  // Helpers
  getDonViName: (maDonVi: string) => string;
  getCanBoName: (maCB: string | null) => string;
  getDoiTacName: (maDoiTac: string) => string;
  getSinhVienName: (maSV: string) => string;
  getActiveLoanForPassport: (soHoChieu: string) => FtuDatabase['MuonHoChieu'][number] | undefined;

  // Mutations (write directly into normalized v5Db tables -> diff-synced to Firestore)
  addDoiTac: (input: Omit<DoiTac, 'MaDoiTac'>) => ActionResult;
  updateDoiTac: (maDoiTac: string, updates: Partial<Omit<DoiTac, 'MaDoiTac'>>) => ActionResult;
  addThoaThuan: (input: Omit<ThoaThuan, 'MaTT'>, donViIds: string[]) => ActionResult;
  updateThoaThuan: (
    maTT: string,
    updates: Partial<Omit<ThoaThuan, 'MaTT'>>,
    donViIds?: string[]
  ) => ActionResult;
  addChuongTrinh: (input: Omit<ChuongTrinh, 'MaCT'>) => ActionResult;
  submitHoSo: (input: {
    MaSV: string;
    MaCT: string;
    ChungChiNN: string;
    PdfFileName?: string | null;
    PdfFileSize?: number | null;
    PdfUrl?: string | null;
  }) => ActionResult;
  updateHoSoStatus: (
    maHS: string,
    newStatus: TrangThaiHoSo,
    diemXet?: number | null,
    soQuyetDinh?: string | null,
    chungChiNN?: string,
    pdfFile?: { name: string; size: number; url: string } | null
  ) => ActionResult;
  addCongNhanDiem: (input: { MaHS: string; MaTD: string; DiemGoc: number }) => ActionResult;
  updateCongNhanDiemStatus: (
    maHS: string,
    maTD: string,
    newStatus: TrangThaiCongNhan,
    diemGoc?: number
  ) => ActionResult;
  addDoanCongTac: (
    input: Omit<DoanCongTac, 'MaDoan'>,
    members: { MaCB: string; VaiTro: 'Trưởng đoàn' | 'Thành viên' | 'Thư ký đoàn' }[]
  ) => ActionResult;
  updateDoanCongTac: (
    maDoan: string,
    updates: Partial<Omit<DoanCongTac, 'MaDoan'>>
  ) => ActionResult;
  addDoanMember: (
    maDoan: string,
    maCB: string,
    vaiTro: 'Trưởng đoàn' | 'Thành viên' | 'Thư ký đoàn'
  ) => ActionResult;
  addHoChieuCongVu: (input: { SoHoChieu: string; MaCB: string; NgayHetHan: string }) => ActionResult;
  updateHoChieuCongVu: (soHoChieu: string, ngayHetHan: string) => ActionResult;
  borrowPassport: (input: { SoHoChieu: string; MaDoan: string; NgayMuon: string }) => ActionResult;
  returnPassport: (maMuon: string, ngayTra: string) => ActionResult;
  addHocBong: (input: Omit<HocBong, 'MaHB'>) => ActionResult;
  updateHocBong: (maHB: string, updates: Partial<Omit<HocBong, 'MaHB'>>) => ActionResult;
  awardHocBong: (maHB: string, maSV: string, ngayCap: string) => ActionResult;
  addDuAn: (input: Omit<DuAn, 'MaDA'>, doiTacIds: string[], memberIds: string[]) => ActionResult;
  updateDuAn: (
    maDA: string,
    updates: Partial<Omit<DuAn, 'MaDA'>>,
    doiTacIds?: string[]
  ) => ActionResult;
  addHoiThao: (input: Omit<HoiThao, 'MaHT'>, doiTacIds: string[]) => ActionResult;
  updateHoiThao: (
    maHT: string,
    updates: Partial<Omit<HoiThao, 'MaHT'>>,
    doiTacIds?: string[]
  ) => ActionResult;
  addYeuCauDich: (input: Omit<YeuCauDichThuat, 'MaYC' | 'TrangThai'>) => ActionResult;
  updateYeuCauDich: (
    maYC: string,
    updates: Partial<Omit<YeuCauDichThuat, 'MaYC'>>
  ) => ActionResult;
  addSinhVienQuocTe: (input: Omit<SinhVienQuocTe, 'MaSVQT'>) => ActionResult;
  updateSinhVienQuocTe: (
    maSVQT: string,
    updates: Partial<Omit<SinhVienQuocTe, 'MaSVQT'>>
  ) => ActionResult;
}

const FtuDataContext = createContext<FtuContextValue | null>(null);

function nextIntId(nums: number[], start = 1): number {
  let max = start - 1;
  for (const n of nums) {
    if (Number.isFinite(n) && n > max) max = n;
  }
  return max + 1;
}

function maxTrailingNumber(ids: string[]): number {
  let max = 0;
  for (const id of ids) {
    const m = id.match(/(\d+)$/);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > max) max = n;
    }
  }
  return max;
}

function loadInitialV5Db(): FtuV5Database {
  if (typeof window === 'undefined') return SEED_V5_DATABASE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_V5);
    if (!raw) return SEED_V5_DATABASE;
    const parsed = JSON.parse(raw) as Partial<FtuV5Database>;
    const valid = V5_STORAGE_TABLES.every((k) => Array.isArray(parsed[k]));
    if (!valid) return SEED_V5_DATABASE;
    return parsed as FtuV5Database;
  } catch {
    return SEED_V5_DATABASE;
  }
}

function loadInitialRole(): VaiTroHeThong {
  if (typeof window === 'undefined') return 'Chuyên viên HTQT';
  try {
    const saved = window.localStorage.getItem(ROLE_STORAGE_KEY) as VaiTroHeThong | null;
    if (saved && VALID_ROLES.has(saved)) return saved;
  } catch {
    // ignore
  }
  return 'Chuyên viên HTQT';
}

const LANG_STORAGE_KEY = 'ftu_htqt_lang';

function loadInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'vi';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'vi') return saved;
  } catch {
    // ignore
  }
  return 'vi';
}

function nowLogTimestamp(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${DEMO_TODAY} ${hh}:${mm}`;
}

function matchesPk(row: Record<string, unknown>, pk: Record<string, unknown>): boolean {
  return Object.entries(pk).every(([k, v]) => String(row[k]) === String(v));
}

export const FtuDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [v5Db, setV5Db] = useState<FtuV5Database>(() => loadInitialV5Db());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentRole, setCurrentRoleState] = useState<VaiTroHeThong>(() => loadInitialRole());
  const [language, setLanguageState] = useState<Language>(() => loadInitialLanguage());
  const [activeScreen, setActiveScreenRaw] = useState<AppScreen>(() =>
    getRolePolicy(loadInitialRole()).defaultScreen
  );
  const [pendingNav, setPendingNav] = useState<NavigationTarget | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isSyncingAuth, setIsSyncingAuth] = useState<boolean>(true);
  const toastTimersRef = useRef<number[]>([]);
  const activeUidRef = useRef<string | null>(null);
  const skipNextSyncRef = useRef<boolean>(true);
  const prevV5Ref = useRef<FtuV5Database>(v5Db);
  const toastRef = useRef<((type: ToastItem['type'], message: string) => void) | null>(null);
  const currentRoleRef = useRef<VaiTroHeThong>(currentRole);
  const isAuthenticatedRef = useRef<boolean>(isAuthenticated);

  useEffect(() => {
    currentRoleRef.current = currentRole;
  }, [currentRole]);

  useEffect(() => {
    isAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated]);

  // Projected legacy view-model & 4 computed SQL views (zero extra Firestore reads/writes)
  const db = useMemo(() => v5ToLegacyViewModel(v5Db), [v5Db]);
  const v5Views = useMemo<V5ViewsBundle>(
    () => ({
      outboundRanking: selectOutboundRanking(v5Db),
      inboundTranscript: selectInboundTranscript(v5Db),
      ruleAudit: selectRuleAudit(v5Db, DEMO_TODAY),
      foreignAffairsStats: selectForeignAffairsStats(v5Db),
    }),
    [v5Db]
  );

  // Auth Readiness Gate: attach Firestore workspace (42 v5 tables + audit_log) after verified Google Sign-In
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (!user || !user.emailVerified) {
        activeUidRef.current = null;
        setFirebaseUser(null);
        setIsSyncingAuth(false);
        return;
      }

      setFirebaseUser(user);
      setIsSyncingAuth(true);
      try {
        const loaded = await loadOrCreateWorkspace(user.uid, currentRoleRef.current);
        if (!active) return;
        activeUidRef.current = user.uid;
        skipNextSyncRef.current = true;
        prevV5Ref.current = loaded.v5Db;
        setV5Db(loaded.v5Db);
        setCurrentRoleState(loaded.activeRole);
        if (!isAuthenticatedRef.current) {
          const policy = getRolePolicy(loaded.activeRole);
          setActiveScreenRaw(policy.defaultScreen);
          setIsAuthenticated(true);
        }
        try {
          window.localStorage.setItem(ROLE_STORAGE_KEY, loaded.activeRole);
        } catch {
          // ignore
        }
        if (loaded.migratedFromV1) {
          toastRef.current?.(
            'success',
            'Đã nâng cấp và đồng bộ dữ liệu Firestore.'
          );
        } else if (isAuthenticatedRef.current) {
          toastRef.current?.(
            'success',
            `Đã cấp quyền ghi Firestore (${user.email ?? 'tài khoản đã xác thực'}).`
          );
        }
      } catch (err) {
        if (!active) return;
        activeUidRef.current = null;
        if (isQuotaExceededError(err)) {
          toastRef.current?.(
            'error',
            'Đã vượt hạn mức miễn phí hôm nay của Firestore. Hạn mức sẽ đặt lại vào ngày mai.'
          );
        } else {
          toastRef.current?.(
            'error',
            'Không thể tải dữ liệu từ Firestore. Đang tạm dùng dữ liệu trên trình duyệt.'
          );
        }
      } finally {
        if (active) setIsSyncingAuth(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Diff-only writeBatch sync: ONLY modified v5 tables are written to Firestore
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_V5, JSON.stringify(v5Db));
    } catch {
      // ignore storage quota errors
    }

    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      prevV5Ref.current = v5Db;
      return;
    }

    const uid = activeUidRef.current;
    if (!uid) {
      prevV5Ref.current = v5Db;
      return;
    }

    const prev = prevV5Ref.current;
    prevV5Ref.current = v5Db;
    const changes: Partial<FtuV5Database> = {};
    for (const key of V5_STORAGE_TABLES) {
      if (prev[key] !== v5Db[key]) {
        changes[key] = v5Db[key] as never;
      }
    }
    if (Object.keys(changes).length === 0) return;

    saveChangedTables(uid, changes).catch((err) => {
      if (isQuotaExceededError(err)) {
        toastRef.current?.(
          'error',
          'Đã vượt hạn mức ghi miễn phí hôm nay của Firestore. Hạn mức sẽ đặt lại vào ngày mai.'
        );
      } else {
        toastRef.current?.('error', 'Không thể đồng bộ thay đổi lên Firestore.');
      }
    });
  }, [v5Db]);

  useEffect(() => {
    return () => {
      toastTimersRef.current.forEach((id) => window.clearTimeout(id));
      toastTimersRef.current = [];
    };
  }, []);

  const setActiveScreen = useCallback(
    (screen: AppScreen) => {
      const policy = getRolePolicy(currentRole);
      if (policy.allowedScreens.includes(screen)) {
        setActiveScreenRaw(screen);
      } else {
        setActiveScreenRaw(policy.defaultScreen);
      }
    },
    [currentRole]
  );

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, []);

  const setCurrentRole = useCallback((role: VaiTroHeThong) => {
    if (!VALID_ROLES.has(role)) return;
    setCurrentRoleState(role);
    const policy = getRolePolicy(role);
    setActiveScreenRaw(policy.defaultScreen);
    setPendingNav(null);
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, role);
    } catch {
      // ignore
    }
    const uid = activeUidRef.current;
    if (uid) {
      saveWorkspaceRole(uid, role).catch(() => {
        toastRef.current?.('error', 'Không thể lưu vai trò lên Firestore.');
      });
    }
  }, []);

  const loginAsRole = useCallback((role: VaiTroHeThong) => {
    if (!VALID_ROLES.has(role)) return;
    setCurrentRoleState(role);
    const policy = getRolePolicy(role);
    setActiveScreenRaw(policy.defaultScreen);
    setPendingNav(null);
    setIsAuthenticated(true);
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, role);
    } catch {
      // ignore
    }
    const uid = activeUidRef.current;
    if (uid) {
      saveWorkspaceRole(uid, role).catch(() => {
        toastRef.current?.('error', 'Không thể lưu vai trò lên Firestore.');
      });
    }
  }, []);

  const loginWithCredentials = useCallback(
    (username: string, password: string): ActionResult => {
      const trimmedUser = username.trim().toLowerCase();
      if (!trimmedUser || !password.trim()) {
        return { ok: false, error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' };
      }
      const account = V5_ROLE_ACCOUNTS.find((t) => t.username.toLowerCase() === trimmedUser);
      if (!account) {
        return {
          ok: false,
          error: 'Không tìm thấy tài khoản này. Bạn có thể chọn nhanh vai trò ở bên dưới.',
        };
      }
      if (password !== DEMO_PASSWORD) {
        return {
          ok: false,
          error: `Mật khẩu không đúng (mật khẩu mẫu: ${DEMO_PASSWORD}).`,
        };
      }
      loginAsRole(account.role);
      return { ok: true };
    },
    [loginAsRole]
  );

  const loginWithGoogle = useCallback(async (): Promise<ActionResult> => {
    try {
      await signInWithPopup(auth, googleProvider);
      return { ok: true };
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return { ok: false, error: 'Đã hủy cửa sổ đăng nhập Google.' };
      }
      if (code === 'auth/popup-blocked') {
        return {
          ok: false,
          error: 'Trình duyệt đã chặn cửa sổ popup. Vui lòng cho phép popup rồi thử lại.',
        };
      }
      return { ok: false, error: 'Không thể đăng nhập bằng Google. Vui lòng thử lại.' };
    }
  }, []);

  const logoutToLogin = useCallback(() => {
    setPendingNav(null);
    setIsAuthenticated(false);
    if (auth.currentUser) {
      activeUidRef.current = null;
      signOut(auth).catch(() => {
        // ignore
      });
    }
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (type: ToastItem['type'], message: string) => {
      const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, message }]);
      const timerId = window.setTimeout(() => {
        dismissToast(id);
        toastTimersRef.current = toastTimersRef.current.filter((x) => x !== timerId);
      }, 4500);
      toastTimersRef.current.push(timerId);
    },
    [dismissToast]
  );

  useEffect(() => {
    toastRef.current = pushToast;
  }, [pushToast]);

  const navigateTo = useCallback(
    (target: NavigationTarget) => {
      const policy = getRolePolicy(currentRole);
      if (!policy.allowedScreens.includes(target.screen)) return;
      setActiveScreenRaw(target.screen);
      setPendingNav(target);
    },
    [currentRole]
  );

  const clearPendingNav = useCallback(() => {
    setPendingNav(null);
  }, []);

  const activeAccount = useMemo(
    () => db.TaiKhoan.find((tk) => tk.VaiTro === currentRole) || null,
    [db.TaiKhoan, currentRole]
  );

  const currentStaff = useMemo(
    () => (activeAccount?.MaCB ? db.CanBo.find((c) => c.MaCB === activeAccount.MaCB) || null : null),
    [activeAccount, db.CanBo]
  );

  const currentStudent = useMemo(
    () => (activeAccount?.MaSV ? db.SinhVien.find((s) => s.MaSV === activeAccount.MaSV) || null : null),
    [activeAccount, db.SinhVien]
  );

  const currentActorName = currentStaff?.HoTen || currentStudent?.HoTen || currentRole;

  const appendAudit = useCallback(
    (prev: FtuV5Database, bang: string, hanhDong: string, moTa: string): FtuV5Database['audit_log'] => {
      const nextNum = maxTrailingNumber(prev.audit_log.map((n) => n.id)) + 1;
      const nextId = `NK-${String(nextNum).padStart(3, '0')}`;
      return [
        {
          id: nextId,
          thoiGian: nowLogTimestamp(),
          nguoiThucHien: currentActorName,
          vaiTro: currentRole,
          bang,
          hanhDong,
          moTa,
        },
        ...prev.audit_log.slice(0, 199),
      ];
    },
    [currentActorName, currentRole]
  );

  const getDonViName = useCallback(
    (maDonVi: string) => db.DonVi.find((d) => d.MaDonVi === maDonVi)?.TenDonVi || maDonVi,
    [db.DonVi]
  );

  const getCanBoName = useCallback(
    (maCB: string | null) => {
      if (!maCB) return 'Chưa phân công';
      return db.CanBo.find((c) => c.MaCB === maCB)?.HoTen || maCB;
    },
    [db.CanBo]
  );

  const getDoiTacName = useCallback(
    (maDoiTac: string) => db.DoiTac.find((d) => d.MaDoiTac === maDoiTac)?.TenDoiTac || maDoiTac,
    [db.DoiTac]
  );

  const getSinhVienName = useCallback(
    (maSV: string) => db.SinhVien.find((s) => s.MaSV === maSV)?.HoTen || maSV,
    [db.SinhVien]
  );

  const getActiveLoanForPassport = useCallback(
    (soHoChieu: string) =>
      db.MuonHoChieu.find((m) => m.SoHoChieu === soHoChieu && m.NgayTra === null),
    [db.MuonHoChieu]
  );

  const resetDemoData = useCallback(() => {
    if (!getRolePolicy(currentRole).canManageDatabase) {
      pushToast(
        'error',
        'Chỉ Quản trị hệ thống và Lãnh đạo Phòng có quyền đặt lại cơ sở dữ liệu.'
      );
      return;
    }
    const uid = activeUidRef.current;
    if (uid) {
      resetWorkspaceToSeed(uid)
        .then((seeded) => {
          skipNextSyncRef.current = true;
          prevV5Ref.current = seeded;
          setV5Db(seeded);
          pushToast('info', 'Đã khôi phục 42 bảng chuẩn SQL TINE313 v5 trên Firestore.');
        })
        .catch((err) => {
          if (isQuotaExceededError(err)) {
            pushToast(
              'error',
              'Đã vượt hạn mức ghi miễn phí hôm nay của Firestore. Hạn mức sẽ đặt lại vào ngày mai.'
            );
          } else {
            pushToast('error', 'Không thể khôi phục dữ liệu mẫu trên Firestore.');
          }
        });
      return;
    }
    setV5Db(SEED_V5_DATABASE);
    try {
      window.localStorage.setItem(STORAGE_KEY_V5, JSON.stringify(SEED_V5_DATABASE));
    } catch {
      // ignore
    }
    pushToast('info', 'Đã khôi phục dữ liệu mẫu của 42 bảng chuẩn SQL TINE313 v5.');
  }, [currentRole, pushToast]);

  // ==========================================================
  // Generic validated CRUD directly on any of the 42 v5 tables
  // (Restricted strictly to Quản trị hệ thống & Lãnh đạo Phòng)
  // ==========================================================
  const insertV5Row = useCallback(
    (table: V5StorageTableName, row: Record<string, unknown>): ActionResult => {
      if (!getRolePolicy(currentRole).canManageDatabase) {
        return {
          ok: false,
          error: 'Chỉ Quản trị hệ thống và Lãnh đạo Phòng được phép thêm trực tiếp vào CSDL.',
        };
      }
      const check = validateV5Row(v5Db, table, row, false);
      if (!check.ok) return check;
      setV5Db((prev) => ({
        ...prev,
        [table]: [row, ...(prev[table] as unknown[])] as never,
        audit_log: appendAudit(prev, table, 'Thêm bản ghi', `Thêm dòng mới vào bảng ${table}.`),
      }));
      pushToast('success', `Đã thêm bản ghi vào ${table}.`);
      return { ok: true };
    },
    [currentRole, v5Db, appendAudit, pushToast]
  );

  const updateV5Row = useCallback(
    (
      table: V5StorageTableName,
      matchPk: Record<string, unknown>,
      patch: Record<string, unknown>
    ): ActionResult => {
      if (!getRolePolicy(currentRole).canManageDatabase) {
        return {
          ok: false,
          error: 'Chỉ Quản trị hệ thống và Lãnh đạo Phòng được phép chỉnh sửa trực tiếp CSDL.',
        };
      }
      const list = v5Db[table] as unknown as Record<string, unknown>[];
      const existing = list.find((r) => matchesPk(r, matchPk));
      if (!existing) return { ok: false, error: `Không tìm thấy bản ghi trong ${table}.` };
      const merged = { ...existing, ...patch };
      const check = validateV5Row(v5Db, table, merged, true);
      if (!check.ok) return check;
      setV5Db((prev) => ({
        ...prev,
        [table]: (prev[table] as unknown as Record<string, unknown>[]).map((r) =>
          matchesPk(r, matchPk) ? merged : r
        ) as never,
        audit_log: appendAudit(prev, table, 'Cập nhật bản ghi', `Cập nhật bản ghi trong ${table}.`),
      }));
      pushToast('success', `Đã cập nhật bản ghi trong ${table}.`);
      return { ok: true };
    },
    [currentRole, v5Db, appendAudit, pushToast]
  );

  const deleteV5Row = useCallback(
    (table: V5StorageTableName, matchPk: Record<string, unknown>): ActionResult => {
      if (!getRolePolicy(currentRole).canManageDatabase) {
        return {
          ok: false,
          error: 'Chỉ Quản trị hệ thống và Lãnh đạo Phòng được phép xóa trực tiếp trong CSDL.',
        };
      }
      setV5Db((prev) => ({
        ...prev,
        [table]: (prev[table] as unknown as Record<string, unknown>[]).filter(
          (r) => !matchesPk(r, matchPk)
        ) as never,
        audit_log: appendAudit(prev, table, 'Xóa bản ghi', `Xóa bản ghi khỏi bảng ${table}.`),
      }));
      pushToast('info', `Đã xóa bản ghi khỏi ${table}.`);
      return { ok: true };
    },
    [currentRole, appendAudit, pushToast]
  );

  const importV5Database = useCallback(
    (raw: unknown): ActionResult => {
      if (!getRolePolicy(currentRole).canManageDatabase) {
        return {
          ok: false,
          error: 'Chỉ Quản trị hệ thống và Lãnh đạo Phòng có quyền nhập dữ liệu JSON.',
        };
      }
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        return { ok: false, error: 'Tệp JSON phải là một đối tượng hợp lệ.' };
      }
      const root = raw as Record<string, unknown>;
      const source =
        root.tables && typeof root.tables === 'object' && !Array.isArray(root.tables)
          ? (root.tables as Record<string, unknown>)
          : root;

      const missing = V5_STORAGE_TABLES.filter((tbl) => !Array.isArray(source[tbl]));
      if (missing.length === V5_STORAGE_TABLES.length) {
        return {
          ok: false,
          error: 'Tệp JSON không khớp cấu trúc 43 bảng chuẩn v5.',
        };
      }

      const next: Record<string, unknown[]> = {};
      let importedTables = 0;
      for (const tbl of V5_STORAGE_TABLES) {
        const incomingRows = source[tbl];
        if (Array.isArray(incomingRows)) {
          if (incomingRows.length > 500) {
            return { ok: false, error: `Bảng ${tbl} vượt quá giới hạn 500 dòng/tài liệu Firestore.` };
          }
          if (
            incomingRows.length > 0 &&
            (typeof incomingRows[0] !== 'object' ||
              incomingRows[0] === null ||
              Array.isArray(incomingRows[0]))
          ) {
            return { ok: false, error: `Dữ liệu trong bảng ${tbl} phải là mảng đối tượng.` };
          }
          next[tbl] = incomingRows;
          importedTables += 1;
        } else {
          next[tbl] = v5Db[tbl] as unknown[];
        }
      }

      const importedDb = next as unknown as FtuV5Database;
      setV5Db({
        ...importedDb,
        audit_log: appendAudit(
          importedDb,
          'firestore',
          'Nhập tệp JSON',
          `Nhập ${importedTables} bảng dữ liệu từ tệp JSON (${
            activeUidRef.current ? 'đồng bộ lên Firestore' : 'lưu trên trình duyệt'
          }).`
        ),
      });
      pushToast(
        'success',
        activeUidRef.current
          ? `Đã nhập ${importedTables} bảng và đồng bộ lên Firebase Firestore.`
          : `Đã nhập ${importedTables} bảng vào trình duyệt (hãy cấp quyền ghi để đẩy lên Firestore).`
      );
      return { ok: true };
    },
    [currentRole, v5Db, appendAudit, pushToast]
  );

  const approveV5Request = useCallback(
    (requestId: number, decision: CoreApprovalDecision, note: string): ActionResult => {
      const req = v5Db.fact_request.find((r) => r.request_id === requestId);
      if (!req) return { ok: false, error: `Không tìm thấy fact_request #${requestId}.` };
      const approvalId = nextIntId(v5Db.core_approval.map((a) => a.approval_id), 1);
      const nextStatus =
        decision === 'approved'
          ? 'approved'
          : decision === 'rejected'
          ? 'rejected'
          : req.status;
      setV5Db((prev) => ({
        ...prev,
        core_approval: [
          ...prev.core_approval,
          {
            approval_id: approvalId,
            request_id: requestId,
            unit_id: 4,
            approver_id: 107,
            decision,
            note: note.trim() || null,
            approved_at: DEMO_TODAY,
          },
        ],
        fact_request: prev.fact_request.map((r) =>
          r.request_id === requestId
            ? {
                ...r,
                status: prev.ia_request_status.some(
                  (s) => s.type === r.type && s.status === nextStatus
                )
                  ? nextStatus
                  : r.status,
                closed_at: decision === 'approved' || decision === 'rejected' ? DEMO_TODAY : r.closed_at,
              }
            : r
        ),
        audit_log: appendAudit(
          prev,
          'core_approval',
          'Phê duyệt',
          `Quyết định '${decision}' cho request_id=${requestId}.`
        ),
      }));
      pushToast('success', `Đã ghi nhận phê duyệt '${decision}' cho đơn #${requestId}.`);
      return { ok: true };
    },
    [v5Db.fact_request, v5Db.core_approval, appendAudit, pushToast]
  );

  // ==========================================================
  // Domain mutations mapped straight to normalized v5 tables
  // ==========================================================
  const addDoiTac = useCallback(
    (input: Omit<DoiTac, 'MaDoiTac'>): ActionResult => {
      if (!input.TenDoiTac.trim() || !input.QuocGia.trim()) {
        return { ok: false, error: 'Vui lòng nhập đầy đủ tên đối tác và quốc gia.' };
      }
      const partner_id = nextIntId(v5Db.ia_partner.map((p) => p.partner_id), 1);
      const partner_type =
        input.LoaiDoiTac === 'Đại học'
          ? 'university'
          : input.LoaiDoiTac === 'Doanh nghiệp'
          ? 'company'
          : 'organization';
      setV5Db((prev) => ({
        ...prev,
        ia_partner: [
          {
            partner_id,
            name: input.TenDoiTac.trim(),
            country: input.QuocGia.trim(),
            partner_type,
            contact_email: input.EmailLienHe.trim() || null,
            website: null,
            status: 'active',
          },
          ...prev.ia_partner,
        ],
        audit_log: appendAudit(
          prev,
          'ia_partner',
          'Thêm đối tác',
          `Thêm ia_partner #${partner_id} — ${input.TenDoiTac.trim()} (${input.QuocGia.trim()}).`
        ),
      }));
      pushToast('success', `Đã thêm đối tác ${input.TenDoiTac.trim()} (ia_partner #${partner_id}).`);
      return { ok: true };
    },
    [v5Db.ia_partner, appendAudit, pushToast]
  );

  const updateDoiTac = useCallback(
    (maDoiTac: string, updates: Partial<Omit<DoiTac, 'MaDoiTac'>>): ActionResult => {
      const pid = parseNumId(maDoiTac);
      if (!pid) return { ok: false, error: 'Mã đối tác không hợp lệ.' };
      if (updates.TenDoiTac !== undefined && !updates.TenDoiTac.trim()) {
        return { ok: false, error: 'Tên đối tác không được để trống.' };
      }
      setV5Db((prev) => ({
        ...prev,
        ia_partner: prev.ia_partner.map((p) =>
          p.partner_id === pid
            ? {
                ...p,
                ...(updates.TenDoiTac !== undefined ? { name: updates.TenDoiTac.trim() } : {}),
                ...(updates.QuocGia !== undefined ? { country: updates.QuocGia.trim() } : {}),
                ...(updates.EmailLienHe !== undefined
                  ? { contact_email: updates.EmailLienHe.trim() || null }
                  : {}),
                ...(updates.LoaiDoiTac !== undefined
                  ? {
                      partner_type:
                        updates.LoaiDoiTac === 'Đại học'
                          ? 'university'
                          : updates.LoaiDoiTac === 'Doanh nghiệp'
                          ? 'company'
                          : 'organization',
                    }
                  : {}),
              }
            : p
        ),
        audit_log: appendAudit(
          prev,
          'ia_partner',
          'Cập nhật đối tác',
          `Cập nhật ia_partner #${pid}.`
        ),
      }));
      pushToast('success', `Đã cập nhật đối tác #${pid}.`);
      return { ok: true };
    },
    [appendAudit, pushToast]
  );

  const addThoaThuan = useCallback(
    (input: Omit<ThoaThuan, 'MaTT'>, donViIds: string[]): ActionResult => {
      if (!input.MaDoiTac || !input.NgayKy || !input.NgayHetHan) {
        return { ok: false, error: 'Vui lòng chọn đối tác, ngày ký và ngày hết hạn.' };
      }
      if (input.NgayHetHan < input.NgayKy) {
        return { ok: false, error: 'Ngày hết hạn phải sau hoặc bằng ngày ký thỏa thuận.' };
      }
      const partner_id = parseNumId(input.MaDoiTac);
      const agreement_id = nextIntId(v5Db.ia_agreement.map((a) => a.agreement_id), 1);
      const request_id = nextIntId(v5Db.fact_request.map((r) => r.request_id), 1101);
      const approval_id = nextIntId(v5Db.core_approval.map((a) => a.approval_id), 1);
      const isDraft = input.TrangThai === 'Đang đàm phán';
      const status = isDraft ? 'draft' : 'active';
      const year = input.NgayKy.slice(0, 4) || '2026';
      const agreement_no = `${input.Loai}-FTU-${year}-${String(agreement_id).padStart(2, '0')}`;
      const unitNums = Array.from(
        new Set(donViIds.map((u) => parseNumId(u)).filter((n) => n > 0))
      );

      setV5Db((prev) => ({
        ...prev,
        fact_request: [
          ...prev.fact_request,
          {
            request_id,
            person_id: parseNumId(input.MaCB) || 106,
            unit_id: 1,
            term: null,
            type: 'ia_agreement',
            status: isDraft ? 'submitted' : 'approved',
            opened_at: input.NgayKy,
            closed_at: isDraft ? null : input.NgayKy,
          },
        ],
        core_approval: isDraft
          ? prev.core_approval
          : [
              ...prev.core_approval,
              {
                approval_id,
                request_id,
                unit_id: 4,
                approver_id: 107,
                decision: 'approved',
                note: 'BGH ký duyệt thỏa thuận',
                approved_at: input.NgayKy,
              },
            ],
        ia_agreement: [
          {
            agreement_id,
            request_id,
            partner_id,
            agreement_no,
            agreement_type: input.Loai,
            scope: 'Hợp tác đào tạo và trao đổi học thuật',
            signed_date: isDraft ? null : input.NgayKy,
            effective_from: input.NgayKy,
            effective_to: input.NgayHetHan === '2099-12-31' ? null : input.NgayHetHan,
            exchange_quota: 0,
            status,
            managing_unit_id: 1,
          },
          ...prev.ia_agreement,
        ],
        ia_agreement_unit: [
          ...prev.ia_agreement_unit,
          ...unitNums.map((unit_id) => ({ agreement_id, unit_id })),
        ],
        audit_log: appendAudit(
          prev,
          'ia_agreement',
          'Ký thỏa thuận',
          `Thêm ${agreement_no} (request_id=${request_id}${isDraft ? '' : ', đã duyệt core_approval'}).`
        ),
      }));
      pushToast('success', `Đã lưu thỏa thuận ${agreement_no} vào Firestore.`);
      return { ok: true };
    },
    [v5Db.ia_agreement, v5Db.fact_request, v5Db.core_approval, appendAudit, pushToast]
  );

  const updateThoaThuan = useCallback(
    (
      maTT: string,
      updates: Partial<Omit<ThoaThuan, 'MaTT'>>,
      donViIds?: string[]
    ): ActionResult => {
      const existing = v5Db.ia_agreement.find((a) => a.agreement_no === maTT);
      if (!existing) return { ok: false, error: 'Không tìm thấy thỏa thuận.' };
      const nextFrom = updates.NgayKy ?? existing.effective_from;
      const nextTo =
        updates.NgayHetHan === '2099-12-31'
          ? null
          : updates.NgayHetHan ?? existing.effective_to;
      if (nextTo && nextTo < nextFrom) {
        return { ok: false, error: 'Ngày hết hạn phải sau hoặc bằng ngày ký.' };
      }
      const nextStatus =
        updates.TrangThai === 'Đang đàm phán'
          ? 'draft'
          : updates.TrangThai === 'Hết hạn'
          ? 'expired'
          : 'active';
      const unitNums = donViIds
        ? Array.from(new Set(donViIds.map((u) => parseNumId(u)).filter((n) => n > 0)))
        : undefined;

      setV5Db((prev) => ({
        ...prev,
        ia_agreement: prev.ia_agreement.map((a) =>
          a.agreement_id === existing.agreement_id
            ? {
                ...a,
                effective_from: nextFrom,
                effective_to: nextTo,
                agreement_type: updates.Loai ?? a.agreement_type,
                status: nextStatus,
              }
            : a
        ),
        ia_agreement_unit: unitNums
          ? [
              ...prev.ia_agreement_unit.filter((au) => au.agreement_id !== existing.agreement_id),
              ...unitNums.map((unit_id) => ({ agreement_id: existing.agreement_id, unit_id })),
            ]
          : prev.ia_agreement_unit,
        audit_log: appendAudit(
          prev,
          'ia_agreement',
          'Cập nhật thỏa thuận',
          `Cập nhật ${maTT} → status='${nextStatus}'.`
        ),
      }));
      pushToast('success', `Đã cập nhật thỏa thuận ${maTT}.`);
      return { ok: true };
    },
    [v5Db.ia_agreement, appendAudit, pushToast]
  );

  const addChuongTrinh = useCallback(
    (input: Omit<ChuongTrinh, 'MaCT'>): ActionResult => {
      const agr = v5Db.ia_agreement.find((a) => a.agreement_no === input.MaTT);
      if (!agr) return { ok: false, error: 'Không tìm thấy thỏa thuận được chọn.' };
      if (agr.status !== 'active' || (agr.effective_to && agr.effective_to < DEMO_TODAY)) {
        return {
          ok: false,
          error: `Thỏa thuận ${agr.agreement_no} chưa active hoặc đã hết hạn.`,
        };
      }
      if (input.ChiTieu < 1) {
        return { ok: false, error: 'Chỉ tiêu chương trình phải lớn hơn 0.' };
      }
      const program_id = nextIntId(v5Db.ia_exchange_program.map((p) => p.program_id), 1);
      const term = v5Db.core_term[v5Db.core_term.length - 1]?.term || '20262';
      setV5Db((prev) => ({
        ...prev,
        ia_exchange_program: [
          {
            program_id,
            partner_id: agr.partner_id,
            agreement_id: agr.agreement_id,
            term,
            direction: 'outbound',
            quota: input.ChiTieu,
            min_gpa: 3.0,
            lang_requirement: 'IELTS 6.0',
            app_deadline: input.HanNop,
            status: 'open',
          },
          ...prev.ia_exchange_program,
        ],
        audit_log: appendAudit(
          prev,
          'ia_exchange_program',
          'Mở chương trình',
          `Mở chương trình #${program_id} gắn ${agr.agreement_no}.`
        ),
      }));
      pushToast('success', `Đã mở chương trình #${program_id}.`);
      return { ok: true };
    },
    [v5Db.ia_agreement, v5Db.ia_exchange_program, v5Db.core_term, appendAudit, pushToast]
  );

  const submitHoSo = useCallback(
    (input: {
      MaSV: string;
      MaCT: string;
      ChungChiNN: string;
      PdfFileName?: string | null;
      PdfFileSize?: number | null;
      PdfUrl?: string | null;
    }): ActionResult => {
      const person_id = parseNumId(input.MaSV);
      const program_id = parseNumId(input.MaCT);
      const prog = v5Db.ia_exchange_program.find((p) => p.program_id === program_id);
      if (!prog) return { ok: false, error: 'Chương trình không tồn tại.' };

      const dup = v5Db.ia_outbound_app.some((a) => {
        const f = v5Db.fact_request.find((r) => r.request_id === a.request_id);
        return (
          f &&
          f.person_id === person_id &&
          f.term === prog.term &&
          f.status !== 'rejected' &&
          f.status !== 'cancelled'
        );
      });
      if (dup) {
        return {
          ok: false,
          error: 'Người nộp đã có đơn outbound còn hiệu lực trong kỳ học này (trg_ia_outbound_one_per_term).',
        };
      }

      const request_id = nextIntId(v5Db.fact_request.map((r) => r.request_id), 1001);
      const app_id = nextIntId(v5Db.ia_outbound_app.map((a) => a.app_id), 1);
      setV5Db((prev) => ({
        ...prev,
        fact_request: [
          ...prev.fact_request,
          {
            request_id,
            person_id,
            unit_id: 1,
            term: prog.term,
            type: 'ia_outbound',
            status: 'submitted',
            opened_at: DEMO_TODAY,
            closed_at: null,
          },
        ],
        ia_outbound_app: [
          {
            app_id,
            request_id,
            participant_type: 'student',
            gpa_4: 3.5,
            lang_score: input.ChungChiNN.trim() || 'IELTS 6.5',
            priority_bonus: 0,
            commitment_signed: 1,
            decision_no: null,
            pdf_file_name: input.PdfFileName ?? null,
            pdf_file_size: input.PdfFileSize ?? null,
            pdf_url: input.PdfUrl ?? null,
          },
          ...prev.ia_outbound_app,
        ],
        ia_outbound_preference: [
          ...prev.ia_outbound_preference,
          {
            app_id,
            pref_order: 1,
            program_id,
            selection_status: 'pending',
          },
        ],
        audit_log: appendAudit(
          prev,
          'ia_outbound_app',
          'Nộp hồ sơ Outbound',
          `Nộp app_id=${app_id} (fact_request=${request_id}, NV1 program_id=${program_id}${input.PdfFileName ? `, PDF: ${input.PdfFileName}` : ''}).`
        ),
      }));
      pushToast('success', `Đã nộp hồ sơ outbound #${app_id} lên Firestore.`);
      return { ok: true };
    },
    [v5Db.ia_exchange_program, v5Db.ia_outbound_app, v5Db.fact_request, appendAudit, pushToast]
  );

  const updateHoSoStatus = useCallback(
    (
      maHS: string,
      newStatus: TrangThaiHoSo,
      diemXet?: number | null,
      soQuyetDinh?: string | null,
      chungChiNN?: string,
      pdfFile?: { name: string; size: number; url: string } | null
    ): ActionResult => {
      const app_id = parseNumId(maHS);
      const app = v5Db.ia_outbound_app.find((a) => a.app_id === app_id);
      if (!app) return { ok: false, error: 'Không tìm thấy hồ sơ outbound.' };
      if (newStatus === 'Trúng tuyển' && !(soQuyetDinh ?? app.decision_no)?.trim()) {
        return { ok: false, error: 'Vui lòng nhập số quyết định trúng tuyển trước khi phê duyệt.' };
      }
      const nextReqStatus =
        newStatus === 'Trúng tuyển'
          ? 'accepted'
          : newStatus === 'Từ chối'
          ? 'rejected'
          : 'submitted';
      const nextGpa =
        diemXet !== undefined && diemXet !== null
          ? Math.min(4.0, Math.round((diemXet / 2.5) * 100) / 100)
          : app.gpa_4;

      setV5Db((prev) => ({
        ...prev,
        fact_request: prev.fact_request.map((r) =>
          r.request_id === app.request_id
            ? {
                ...r,
                status: nextReqStatus,
                closed_at:
                  nextReqStatus === 'accepted' || nextReqStatus === 'rejected'
                    ? DEMO_TODAY
                    : r.closed_at,
              }
            : r
        ),
        ia_outbound_app: prev.ia_outbound_app.map((a) =>
          a.app_id === app_id
            ? {
                ...a,
                gpa_4: nextGpa,
                decision_no: soQuyetDinh !== undefined ? soQuyetDinh : a.decision_no,
                lang_score: chungChiNN !== undefined ? chungChiNN : a.lang_score,
                ...(pdfFile !== undefined
                  ? {
                      pdf_file_name: pdfFile ? pdfFile.name : null,
                      pdf_file_size: pdfFile ? pdfFile.size : null,
                      pdf_url: pdfFile ? pdfFile.url : null,
                    }
                  : {}),
              }
            : a
        ),
        audit_log: appendAudit(
          prev,
          'fact_request',
          'Cập nhật trạng thái hồ sơ',
          `Cập nhật request_id=${app.request_id} (app_id=${app_id}) → '${nextReqStatus}'${pdfFile ? `, cập nhật PDF: ${pdfFile.name}` : ''}.`
        ),
      }));
      pushToast('success', `Đã cập nhật hồ sơ #${app_id} (fact_request #${app.request_id}).`);
      return { ok: true };
    },
    [v5Db.ia_outbound_app, appendAudit, pushToast]
  );

  const addCongNhanDiem = useCallback(
    (input: { MaHS: string; MaTD: string; DiemGoc: number }): ActionResult => {
      const app_id = parseNumId(input.MaHS);
      const equiv_id = parseNumId(input.MaTD);
      const eq = v5Db.ug_course_equivalence.find((e) => e.equiv_id === equiv_id);
      if (!eq) return { ok: false, error: 'Không tìm thấy môn tương đương.' };
      const reqId = v5Db.ug_transfer_request[0]?.request_id ?? 1009;
      const item_id = nextIntId(v5Db.ug_transfer_item.map((i) => i.item_id), 1);
      setV5Db((prev) => ({
        ...prev,
        ug_transfer_item: [
          ...prev.ug_transfer_item,
          {
            item_id,
            request_id: reqId,
            course_id: eq.course_id,
            equiv_id: eq.equiv_id,
            grade: input.DiemGoc,
          },
        ],
        audit_log: appendAudit(
          prev,
          'ug_transfer_item',
          'Đề nghị chuyển điểm',
          `Thêm item_id=${item_id} (equiv_id=${eq.equiv_id}, app_id=${app_id}).`
        ),
      }));
      pushToast('success', `Đã thêm dòng chuyển điểm #${item_id}.`);
      return { ok: true };
    },
    [v5Db.ug_course_equivalence, v5Db.ug_transfer_request, v5Db.ug_transfer_item, appendAudit, pushToast]
  );

  const updateCongNhanDiemStatus = useCallback(
    (
      _maHS: string,
      maTD: string,
      newStatus: TrangThaiCongNhan,
      diemGoc?: number
    ): ActionResult => {
      const equiv_id = parseNumId(maTD);
      const verifyStatus =
        newStatus === 'Đã duyệt'
          ? 'verified'
          : newStatus === 'Yêu cầu bổ sung'
          ? 'mismatch'
          : 'pending';
      setV5Db((prev) => ({
        ...prev,
        ug_transfer_item:
          diemGoc !== undefined
            ? prev.ug_transfer_item.map((i) =>
                i.equiv_id === equiv_id ? { ...i, grade: diemGoc } : i
              )
            : prev.ug_transfer_item,
        ia_transcript_verify: prev.ia_transcript_verify.map((tv) => ({
          ...tv,
          status: verifyStatus,
        })),
        audit_log: appendAudit(
          prev,
          'ia_transcript_verify',
          'Cập nhật xác nhận điểm',
          `Cập nhật trạng thái xác thực bảng điểm → '${verifyStatus}'.`
        ),
      }));
      pushToast('success', `Đã cập nhật trạng thái xác nhận bảng điểm.`);
      return { ok: true };
    },
    [appendAudit, pushToast]
  );

  const addDoanCongTac = useCallback(
    (
      input: Omit<DoanCongTac, 'MaDoan'>,
      members: { MaCB: string; VaiTro: 'Trưởng đoàn' | 'Thành viên' | 'Thư ký đoàn' }[]
    ): ActionResult => {
      if (!input.TenDoan.trim() || !input.NgayDi || !input.NgayVe) {
        return { ok: false, error: 'Vui lòng nhập tên đoàn, ngày đi và ngày về.' };
      }
      if (input.NgayVe < input.NgayDi) {
        return { ok: false, error: 'Ngày về không được trước ngày đi.' };
      }
      const delegation_id = nextIntId(v5Db.ia_delegation.map((d) => d.delegation_id), 1);
      const request_id = nextIntId(v5Db.fact_request.map((r) => r.request_id), 1301);
      const term = v5Db.core_term[v5Db.core_term.length - 1]?.term || '20262';
      setV5Db((prev) => ({
        ...prev,
        fact_request: [
          ...prev.fact_request,
          {
            request_id,
            person_id: 106,
            unit_id: 1,
            term,
            type: 'ia_delegation',
            status: 'submitted',
            opened_at: DEMO_TODAY,
            closed_at: null,
          },
        ],
        ia_delegation: [
          {
            delegation_id,
            request_id,
            direction: input.LoaiDoan === 'Đoàn ra' ? 'outbound' : 'inbound',
            title: input.TenDoan.trim(),
            partner_id: parseNumId(input.MaDoiTac) || null,
            host_unit_id: parseNumId(input.MaDonVi) || 1,
            term,
            start_date: input.NgayDi,
            end_date: input.NgayVe,
            purpose: null,
            decision_no: null,
            security_status: 'pending',
            status: 'planned',
          },
          ...prev.ia_delegation,
        ],
        ia_delegation_member: [
          ...prev.ia_delegation_member,
          ...members.map((m) => ({
            delegation_id,
            person_id: parseNumId(m.MaCB) || 106,
            role: m.VaiTro,
            passport_no: null,
          })),
        ],
        audit_log: appendAudit(
          prev,
          'ia_delegation',
          'Tạo đoàn công tác',
          `Tạo delegation_id=${delegation_id} (request_id=${request_id}).`
        ),
      }));
      pushToast('success', `Đã tạo đoàn #${delegation_id} (trạng thái chờ phê duyệt).`);
      return { ok: true };
    },
    [v5Db.ia_delegation, v5Db.fact_request, v5Db.core_term, appendAudit, pushToast]
  );

  const updateDoanCongTac = useCallback(
    (maDoan: string, updates: Partial<Omit<DoanCongTac, 'MaDoan'>>): ActionResult => {
      const delegation_id = parseNumId(maDoan);
      const target = v5Db.ia_delegation.find((d) => d.delegation_id === delegation_id);
      if (!target) return { ok: false, error: 'Không tìm thấy đoàn công tác.' };
      const nextStatus =
        updates.TrangThai === 'Đã phê duyệt'
          ? 'approved'
          : updates.TrangThai === 'Đã hoàn thành'
          ? 'completed'
          : target.status;

      const latestApproval = [...v5Db.core_approval]
        .filter((a) => a.request_id === target.request_id)
        .sort((a, b) => a.approval_id - b.approval_id)
        .pop();
      const needsApproval =
        (nextStatus === 'approved' || nextStatus === 'completed') &&
        latestApproval?.decision !== 'approved';
      const approval_id = nextIntId(v5Db.core_approval.map((a) => a.approval_id), 1);

      setV5Db((prev) => ({
        ...prev,
        core_approval: needsApproval
          ? [
              ...prev.core_approval,
              {
                approval_id,
                request_id: target.request_id,
                unit_id: 4,
                approver_id: 107,
                decision: 'approved',
                note: 'Phê duyệt đoàn công tác',
                approved_at: DEMO_TODAY,
              },
            ]
          : prev.core_approval,
        ia_delegation: prev.ia_delegation.map((d) =>
          d.delegation_id === delegation_id
            ? {
                ...d,
                ...(updates.TenDoan ? { title: updates.TenDoan } : {}),
                ...(updates.NgayDi ? { start_date: updates.NgayDi } : {}),
                ...(updates.NgayVe ? { end_date: updates.NgayVe } : {}),
                status: nextStatus,
              }
            : d
        ),
        audit_log: appendAudit(
          prev,
          'ia_delegation',
          'Cập nhật đoàn',
          `Cập nhật đoàn #${delegation_id} → '${nextStatus}'.`
        ),
      }));
      pushToast('success', `Đã cập nhật đoàn #${delegation_id}.`);
      return { ok: true };
    },
    [v5Db.ia_delegation, v5Db.core_approval, appendAudit, pushToast]
  );

  const addDoanMember = useCallback(
    (
      maDoan: string,
      maCB: string,
      vaiTro: 'Trưởng đoàn' | 'Thành viên' | 'Thư ký đoàn'
    ): ActionResult => {
      const delegation_id = parseNumId(maDoan);
      const person_id = parseNumId(maCB);
      if (
        v5Db.ia_delegation_member.some(
          (m) => m.delegation_id === delegation_id && m.person_id === person_id
        )
      ) {
        return { ok: false, error: 'Cán bộ đã có tên trong đoàn.' };
      }
      setV5Db((prev) => ({
        ...prev,
        ia_delegation_member: [
          ...prev.ia_delegation_member,
          { delegation_id, person_id, role: vaiTro, passport_no: null },
        ],
        audit_log: appendAudit(
          prev,
          'ia_delegation_member',
          'Thêm thành viên đoàn',
          `Thêm person_id=${person_id} (${vaiTro}) vào đoàn #${delegation_id}.`
        ),
      }));
      pushToast('success', `Đã thêm thành viên vào đoàn #${delegation_id}.`);
      return { ok: true };
    },
    [v5Db.ia_delegation_member, appendAudit, pushToast]
  );

  const addHoChieuCongVu = useCallback(
    (input: { SoHoChieu: string; MaCB: string; NgayHetHan: string }): ActionResult => {
      const passport_no = input.SoHoChieu.trim().toUpperCase();
      if (!passport_no || !input.NgayHetHan) {
        return { ok: false, error: 'Vui lòng nhập số hộ chiếu và ngày hết hạn.' };
      }
      if (v5Db.ia_official_passport.some((p) => p.passport_no === passport_no)) {
        return { ok: false, error: `Số hộ chiếu ${passport_no} đã tồn tại.` };
      }
      const person_id = parseNumId(input.MaCB) || 106;
      setV5Db((prev) => ({
        ...prev,
        ia_official_passport: [
          { passport_no, person_id, expiry_date: input.NgayHetHan },
          ...prev.ia_official_passport,
        ],
        audit_log: appendAudit(
          prev,
          'ia_official_passport',
          'Thêm hộ chiếu công vụ',
          `Thêm ${passport_no} (person_id=${person_id}).`
        ),
      }));
      pushToast('success', `Đã bổ sung hộ chiếu công vụ ${passport_no}.`);
      return { ok: true };
    },
    [v5Db.ia_official_passport, appendAudit, pushToast]
  );

  const updateHoChieuCongVu = useCallback(
    (soHoChieu: string, ngayHetHan: string): ActionResult => {
      setV5Db((prev) => ({
        ...prev,
        ia_official_passport: prev.ia_official_passport.map((p) =>
          p.passport_no === soHoChieu ? { ...p, expiry_date: ngayHetHan } : p
        ),
        audit_log: appendAudit(
          prev,
          'ia_official_passport',
          'Gia hạn hộ chiếu',
          `Cập nhật hạn ${soHoChieu} → ${ngayHetHan}.`
        ),
      }));
      pushToast('success', `Đã cập nhật hạn hộ chiếu ${soHoChieu}.`);
      return { ok: true };
    },
    [appendAudit, pushToast]
  );

  const borrowPassport = useCallback(
    (input: { SoHoChieu: string; MaDoan: string; NgayMuon: string }): ActionResult => {
      const loan_id = nextIntId(v5Db.ia_passport_loan.map((l) => l.loan_id), 1);
      const delegation_id = parseNumId(input.MaDoan);
      const candidate = {
        loan_id,
        passport_no: input.SoHoChieu,
        delegation_id,
        borrowed_at: input.NgayMuon || DEMO_TODAY,
        returned_at: null,
      };
      const check = validateV5Row(v5Db, 'ia_passport_loan', candidate, false);
      if (!check.ok) return check;
      setV5Db((prev) => ({
        ...prev,
        ia_passport_loan: [candidate, ...prev.ia_passport_loan],
        audit_log: appendAudit(
          prev,
          'ia_passport_loan',
          'Mượn hộ chiếu',
          `Lượt #${loan_id}: ${input.SoHoChieu} cho đoàn #${delegation_id}.`
        ),
      }));
      pushToast('success', `Đã ghi nhận mượn hộ chiếu ${input.SoHoChieu}.`);
      return { ok: true };
    },
    [v5Db, appendAudit, pushToast]
  );

  const returnPassport = useCallback(
    (maMuon: string, ngayTra: string): ActionResult => {
      const loan_id = parseNumId(maMuon);
      const loan = v5Db.ia_passport_loan.find((l) => l.loan_id === loan_id);
      if (!loan) return { ok: false, error: 'Không tìm thấy lượt mượn.' };
      if (loan.returned_at) return { ok: false, error: 'Hộ chiếu đã được trả trước đó.' };
      const retDate = ngayTra || DEMO_TODAY;
      if (retDate < loan.borrowed_at) {
        return { ok: false, error: 'Ngày trả hộ chiếu không được trước ngày mượn.' };
      }
      setV5Db((prev) => ({
        ...prev,
        ia_passport_loan: prev.ia_passport_loan.map((l) =>
          l.loan_id === loan_id ? { ...l, returned_at: retDate } : l
        ),
        audit_log: appendAudit(
          prev,
          'ia_passport_loan',
          'Trả hộ chiếu',
          `Trả ${loan.passport_no} (loan_id=${loan_id}) ngày ${retDate}.`
        ),
      }));
      pushToast('success', `Đã ghi nhận trả hộ chiếu ${loan.passport_no}.`);
      return { ok: true };
    },
    [v5Db.ia_passport_loan, appendAudit, pushToast]
  );

  const addHocBong = useCallback(
    (input: Omit<HocBong, 'MaHB'>): ActionResult => {
      if (!input.TenHB.trim() || input.GiaTri <= 0) {
        return { ok: false, error: 'Vui lòng nhập tên và giá trị học bổng hợp lệ.' };
      }
      const scholarship_id = nextIntId(v5Db.ia_scholarship.map((s) => s.scholarship_id), 1);
      setV5Db((prev) => ({
        ...prev,
        ia_scholarship: [
          {
            scholarship_id,
            name: input.TenHB.trim(),
            sponsor_partner_id: input.MaDoiTac ? parseNumId(input.MaDoiTac) : null,
            amount: input.GiaTri,
            currency: 'VND',
          },
          ...prev.ia_scholarship,
        ],
        audit_log: appendAudit(
          prev,
          'ia_scholarship',
          'Thêm học bổng',
          `Thêm scholarship_id=${scholarship_id} — ${input.TenHB.trim()}.`
        ),
      }));
      pushToast('success', `Đã thêm học bổng #${scholarship_id}.`);
      return { ok: true };
    },
    [v5Db.ia_scholarship, appendAudit, pushToast]
  );

  const updateHocBong = useCallback(
    (maHB: string, updates: Partial<Omit<HocBong, 'MaHB'>>): ActionResult => {
      const scholarship_id = parseNumId(maHB);
      setV5Db((prev) => ({
        ...prev,
        ia_scholarship: prev.ia_scholarship.map((s) =>
          s.scholarship_id === scholarship_id
            ? {
                ...s,
                ...(updates.TenHB !== undefined ? { name: updates.TenHB.trim() } : {}),
                ...(updates.GiaTri !== undefined ? { amount: updates.GiaTri, currency: 'VND' } : {}),
              }
            : s
        ),
        audit_log: appendAudit(
          prev,
          'ia_scholarship',
          'Cập nhật học bổng',
          `Cập nhật scholarship_id=${scholarship_id}.`
        ),
      }));
      pushToast('success', `Đã cập nhật học bổng #${scholarship_id}.`);
      return { ok: true };
    },
    [appendAudit, pushToast]
  );

  const awardHocBong = useCallback(
    (maHB: string, maSV: string, ngayCap: string): ActionResult => {
      const scholarship_id = parseNumId(maHB);
      const person_id = parseNumId(maSV);
      if (
        v5Db.ia_scholarship_award.some(
          (w) =>
            w.scholarship_id === scholarship_id &&
            w.person_id === person_id &&
            w.awarded_at === ngayCap
        )
      ) {
        return { ok: false, error: 'Người học đã nhận học bổng này vào ngày đã chọn.' };
      }
      setV5Db((prev) => ({
        ...prev,
        ia_scholarship_award: [
          { scholarship_id, person_id, awarded_at: ngayCap },
          ...prev.ia_scholarship_award,
        ],
        audit_log: appendAudit(
          prev,
          'ia_scholarship_award',
          'Cấp học bổng',
          `Trao scholarship_id=${scholarship_id} cho person_id=${person_id}.`
        ),
      }));
      pushToast('success', `Đã ghi nhận trao học bổng.`);
      return { ok: true };
    },
    [v5Db.ia_scholarship_award, appendAudit, pushToast]
  );

  const addDuAn = useCallback(
    (input: Omit<DuAn, 'MaDA'>, doiTacIds: string[], memberIds: string[]): ActionResult => {
      if (!input.TenDA.trim()) return { ok: false, error: 'Vui lòng nhập tên dự án.' };
      const project_id = nextIntId(v5Db.ia_project.map((p) => p.project_id), 1);
      const request_id = nextIntId(v5Db.fact_request.map((r) => r.request_id), 1201);
      const project_code = `PRJ-FTU-${String(project_id).padStart(3, '0')}`;
      setV5Db((prev) => ({
        ...prev,
        fact_request: [
          ...prev.fact_request,
          {
            request_id,
            person_id: parseNumId(input.MaCB) || 106,
            unit_id: 1,
            term: '20262',
            type: 'ia_project',
            status: 'submitted',
            opened_at: DEMO_TODAY,
            closed_at: null,
          },
        ],
        ia_project: [
          {
            project_id,
            request_id,
            project_code,
            title: input.TenDA.trim(),
            sponsor_partner_id: doiTacIds[0] ? parseNumId(doiTacIds[0]) : null,
            lead_unit_id: parseNumId(input.MaDonVi) || 1,
            manager_id: parseNumId(input.MaCB) || 103,
            start_date: input.NgayBatDau || null,
            end_date: input.NgayKetThuc || null,
            budget_amount: input.KinhPhi,
            currency: 'VND',
            status: 'prospecting',
          },
          ...prev.ia_project,
        ],
        ia_project_partner: [
          ...prev.ia_project_partner,
          ...Array.from(new Set(doiTacIds)).map((id) => ({
            project_id,
            partner_id: parseNumId(id),
            role: 'Đối tác',
          })),
        ],
        ia_project_member: [
          ...prev.ia_project_member,
          ...Array.from(new Set([input.MaCB, ...memberIds])).map((cbId) => ({
            project_id,
            person_id: parseNumId(cbId) || 103,
            role: cbId === input.MaCB ? 'Chủ nhiệm' : 'Thành viên',
          })),
        ],
        audit_log: appendAudit(
          prev,
          'ia_project',
          'Thêm dự án',
          `Thêm ${project_code} (giai đoạn prospecting, request_id=${request_id}).`
        ),
      }));
      pushToast('success', `Đã thêm dự án ${project_code}.`);
      return { ok: true };
    },
    [v5Db.ia_project, v5Db.fact_request, appendAudit, pushToast]
  );

  const updateDuAn = useCallback(
    (
      maDA: string,
      updates: Partial<Omit<DuAn, 'MaDA'>>,
      doiTacIds?: string[]
    ): ActionResult => {
      const target = v5Db.ia_project.find((p) => p.project_code === maDA);
      if (!target) return { ok: false, error: 'Không tìm thấy dự án.' };
      setV5Db((prev) => ({
        ...prev,
        ia_project: prev.ia_project.map((p) =>
          p.project_id === target.project_id
            ? {
                ...p,
                ...(updates.TenDA !== undefined ? { title: updates.TenDA.trim() } : {}),
                ...(updates.KinhPhi !== undefined ? { budget_amount: updates.KinhPhi, currency: 'VND' } : {}),
                ...(updates.NgayBatDau !== undefined ? { start_date: updates.NgayBatDau } : {}),
                ...(updates.NgayKetThuc !== undefined ? { end_date: updates.NgayKetThuc } : {}),
              }
            : p
        ),
        ia_project_partner: doiTacIds
          ? [
              ...prev.ia_project_partner.filter((pp) => pp.project_id !== target.project_id),
              ...Array.from(new Set(doiTacIds)).map((id) => ({
                project_id: target.project_id,
                partner_id: parseNumId(id),
                role: 'Đối tác',
              })),
            ]
          : prev.ia_project_partner,
        audit_log: appendAudit(prev, 'ia_project', 'Cập nhật dự án', `Cập nhật ${maDA}.`),
      }));
      pushToast('success', `Đã cập nhật dự án ${maDA}.`);
      return { ok: true };
    },
    [v5Db.ia_project, appendAudit, pushToast]
  );

  const addHoiThao = useCallback(
    (input: Omit<HoiThao, 'MaHT'>, doiTacIds: string[]): ActionResult => {
      if (!input.TenHT.trim() || !input.NgayToChuc) {
        return { ok: false, error: 'Vui lòng nhập tên hội thảo và ngày tổ chức.' };
      }
      const conference_id = nextIntId(v5Db.ia_conference.map((c) => c.conference_id), 1);
      const request_id = nextIntId(v5Db.fact_request.map((r) => r.request_id), 1401);
      const term = v5Db.core_term[v5Db.core_term.length - 1]?.term || '20262';
      setV5Db((prev) => ({
        ...prev,
        fact_request: [
          ...prev.fact_request,
          {
            request_id,
            person_id: 106,
            unit_id: 1,
            term,
            type: 'ia_conference',
            status: 'submitted',
            opened_at: DEMO_TODAY,
            closed_at: null,
          },
        ],
        ia_conference: [
          {
            conference_id,
            request_id,
            event_type: 'workshop',
            title: input.TenHT.trim(),
            theme_content: input.TenHT.trim(),
            host_unit_id: parseNumId(input.MaDonVi) || 1,
            term,
            start_date: input.NgayToChuc,
            end_date: input.NgayToChuc,
            venue: 'FTU',
            status: 'planning',
          },
          ...prev.ia_conference,
        ],
        ia_conference_guest: [
          ...prev.ia_conference_guest,
          ...doiTacIds.map((dtId) => ({
            conference_id,
            person_id: 110,
            partner_id: parseNumId(dtId) || null,
            guest_role: 'guest' as const,
            invitation_status: 'invited' as const,
          })),
        ],
        audit_log: appendAudit(
          prev,
          'ia_conference',
          'Thêm hội thảo',
          `Thêm conference_id=${conference_id} — ${input.TenHT.trim()}.`
        ),
      }));
      pushToast('success', `Đã thêm hội thảo #${conference_id}.`);
      return { ok: true };
    },
    [v5Db.ia_conference, v5Db.fact_request, v5Db.core_term, appendAudit, pushToast]
  );

  const updateHoiThao = useCallback(
    (
      maHT: string,
      updates: Partial<Omit<HoiThao, 'MaHT'>>,
      _doiTacIds?: string[]
    ): ActionResult => {
      const conference_id = parseNumId(maHT);
      setV5Db((prev) => ({
        ...prev,
        ia_conference: prev.ia_conference.map((c) =>
          c.conference_id === conference_id
            ? {
                ...c,
                ...(updates.TenHT !== undefined ? { title: updates.TenHT.trim() } : {}),
                ...(updates.NgayToChuc !== undefined
                  ? { start_date: updates.NgayToChuc, end_date: updates.NgayToChuc }
                  : {}),
              }
            : c
        ),
        audit_log: appendAudit(
          prev,
          'ia_conference',
          'Cập nhật hội thảo',
          `Cập nhật conference_id=${conference_id}.`
        ),
      }));
      pushToast('success', `Đã cập nhật hội thảo #${conference_id}.`);
      return { ok: true };
    },
    [appendAudit, pushToast]
  );

  const addYeuCauDich = useCallback(
    (input: Omit<YeuCauDichThuat, 'MaYC' | 'TrangThai'>): ActionResult => {
      if (!input.TieuDe.trim() || !input.HanHoanThanh) {
        return { ok: false, error: 'Vui lòng nhập nội dung và hạn hoàn thành.' };
      }
      const task_id = nextIntId(v5Db.ia_interpretation_task.map((t) => t.task_id), 1);
      const confId = input.MaHT ? parseNumId(input.MaHT) : v5Db.ia_conference[0]?.conference_id ?? null;
      const translator_id = input.MaCB ? parseNumId(input.MaCB) : 108;
      setV5Db((prev) => ({
        ...prev,
        ia_interpretation_task: [
          {
            task_id,
            conference_id: confId,
            delegation_id: confId ? null : prev.ia_delegation[0]?.delegation_id ?? null,
            translator_id,
            task_type: input.LoaiYC.includes('Phiên dịch') ? 'interpretation' : 'translation',
            language_pair: 'EN-VI',
            task_date: input.HanHoanThanh,
            fee_amount: null,
            status: 'assigned',
          },
          ...prev.ia_interpretation_task,
        ],
        audit_log: appendAudit(
          prev,
          'ia_interpretation_task',
          'Tạo nhiệm vụ dịch thuật',
          `Thêm task_id=${task_id} — ${input.TieuDe.trim()}.`
        ),
      }));
      pushToast('success', `Đã thêm nhiệm vụ dịch thuật #${task_id}.`);
      return { ok: true };
    },
    [v5Db.ia_interpretation_task, v5Db.ia_conference, appendAudit, pushToast]
  );

  const updateYeuCauDich = useCallback(
    (maYC: string, updates: Partial<Omit<YeuCauDichThuat, 'MaYC'>>): ActionResult => {
      const task_id = parseNumId(maYC);
      setV5Db((prev) => ({
        ...prev,
        ia_interpretation_task: prev.ia_interpretation_task.map((t) =>
          t.task_id === task_id
            ? {
                ...t,
                ...(updates.MaCB ? { translator_id: parseNumId(updates.MaCB) } : {}),
                ...(updates.HanHoanThanh ? { task_date: updates.HanHoanThanh } : {}),
                ...(updates.TrangThai
                  ? {
                      status:
                        updates.TrangThai === 'Hoàn thành' ? 'completed' : 'assigned',
                    }
                  : {}),
              }
            : t
        ),
        audit_log: appendAudit(
          prev,
          'ia_interpretation_task',
          'Cập nhật dịch thuật',
          `Cập nhật task_id=${task_id}.`
        ),
      }));
      pushToast('success', `Đã cập nhật nhiệm vụ dịch thuật #${task_id}.`);
      return { ok: true };
    },
    [appendAudit, pushToast]
  );

  const addSinhVienQuocTe = useCallback(
    (input: Omit<SinhVienQuocTe, 'MaSVQT'>): ActionResult => {
      if (!input.HoTen.trim() || !input.SoHoChieu.trim()) {
        return { ok: false, error: 'Vui lòng nhập họ tên và số hộ chiếu sinh viên quốc tế.' };
      }
      const person_id = nextIntId(v5Db.core_person.map((p) => p.person_id), 101);
      const request_id = nextIntId(v5Db.fact_request.map((r) => r.request_id), 1001);
      const inbound_id = nextIntId(v5Db.ia_inbound_app.map((i) => i.inbound_id), 1);
      const term = v5Db.core_term[v5Db.core_term.length - 1]?.term || '20262';
      setV5Db((prev) => ({
        ...prev,
        core_person: [
          ...prev.core_person,
          { person_id, full_name: input.HoTen.trim(), birth_date: null },
        ],
        fact_request: [
          ...prev.fact_request,
          {
            request_id,
            person_id,
            unit_id: parseNumId(input.MaDonVi) || 1,
            term,
            type: 'ia_inbound',
            status: 'applied',
            opened_at: DEMO_TODAY,
            closed_at: null,
          },
        ],
        ia_inbound_app: [
          {
            inbound_id,
            request_id,
            program_id: input.MaCT ? parseNumId(input.MaCT) : null,
            home_partner_id: parseNumId(input.MaDoiTac) || null,
            study_type:
              input.DienHoc === 'Chính quy'
                ? 'full_time'
                : input.DienHoc === 'Thực tập'
                ? 'short_term'
                : 'exchange',
            loa_no: null,
            visa_expiry: input.HanVisa || null,
          },
          ...prev.ia_inbound_app,
        ],
        ia_inbound_document: [
          ...prev.ia_inbound_document,
          {
            inbound_id,
            passport_no: input.SoHoChieu.trim().toUpperCase(),
            passport_expiry: input.HanHoChieu,
            insurance_expiry: input.HanBaoHiem || null,
          },
        ],
        audit_log: appendAudit(
          prev,
          'ia_inbound_app',
          'Thêm SV quốc tế',
          `Thêm inbound_id=${inbound_id} — ${input.HoTen.trim()}.`
        ),
      }));
      pushToast('success', `Đã thêm hồ sơ SV quốc tế #${inbound_id}.`);
      return { ok: true };
    },
    [v5Db.core_person, v5Db.fact_request, v5Db.ia_inbound_app, v5Db.core_term, appendAudit, pushToast]
  );

  const updateSinhVienQuocTe = useCallback(
    (maSVQT: string, updates: Partial<Omit<SinhVienQuocTe, 'MaSVQT'>>): ActionResult => {
      const inbound_id = parseNumId(maSVQT);
      setV5Db((prev) => {
        const target = prev.ia_inbound_app.find((i) => i.inbound_id === inbound_id);
        const reqId = target?.request_id;
        const req = reqId ? prev.fact_request.find((r) => r.request_id === reqId) : undefined;
        const personId = req?.person_id;
        const mappedStudyType =
          updates.DienHoc === undefined
            ? undefined
            : updates.DienHoc === 'Chính quy'
            ? 'full_time'
            : updates.DienHoc === 'Thực tập'
            ? 'short_term'
            : 'exchange';
        return {
          ...prev,
          core_person:
            updates.HoTen && personId
              ? prev.core_person.map((p) =>
                  p.person_id === personId
                    ? { ...p, full_name: updates.HoTen!.trim() }
                    : p
                )
              : prev.core_person,
          fact_request:
            updates.MaDonVi && reqId
              ? prev.fact_request.map((r) =>
                  r.request_id === reqId
                    ? { ...r, unit_id: parseNumId(updates.MaDonVi!) || r.unit_id }
                    : r
                )
              : prev.fact_request,
          ia_inbound_app: prev.ia_inbound_app.map((i) =>
            i.inbound_id === inbound_id
              ? {
                  ...i,
                  ...(updates.HanVisa !== undefined ? { visa_expiry: updates.HanVisa } : {}),
                  ...(updates.MaCT !== undefined
                    ? { program_id: updates.MaCT ? parseNumId(updates.MaCT) : null }
                    : {}),
                  ...(updates.MaDoiTac !== undefined
                    ? { home_partner_id: parseNumId(updates.MaDoiTac) || null }
                    : {}),
                  ...(mappedStudyType !== undefined ? { study_type: mappedStudyType } : {}),
                }
              : i
          ),
          ia_inbound_document: prev.ia_inbound_document.map((d) =>
            d.inbound_id === inbound_id
              ? {
                  ...d,
                  ...(updates.SoHoChieu !== undefined
                    ? { passport_no: updates.SoHoChieu.trim().toUpperCase() }
                    : {}),
                  ...(updates.HanHoChieu !== undefined
                    ? { passport_expiry: updates.HanHoChieu }
                    : {}),
                  ...(updates.HanBaoHiem !== undefined
                    ? { insurance_expiry: updates.HanBaoHiem }
                    : {}),
                }
              : d
          ),
          audit_log: appendAudit(
            prev,
            'ia_inbound_app',
            'Cập nhật SV quốc tế',
            `Cập nhật hồ sơ sinh viên quốc tế #${inbound_id}.`
          ),
        };
      });
      pushToast('success', `Đã cập nhật hồ sơ SV quốc tế #${inbound_id}.`);
      return { ok: true };
    },
    [appendAudit, pushToast]
  );

  const value = useMemo<FtuContextValue>(
    () => ({
      v5Db,
      v5Views,
      insertV5Row,
      updateV5Row,
      deleteV5Row,
      importV5Database,
      approveV5Request,
      db,
      isAuthenticated,
      isSyncingAuth,
      firebaseUser,
      loginAsRole,
      loginWithCredentials,
      loginWithGoogle,
      logoutToLogin,
      language,
      setLanguage,
      currentRole,
      setCurrentRole,
      currentActorName,
      currentStaff,
      currentStudent,
      activeScreen,
      setActiveScreen,
      pendingNav,
      clearPendingNav,
      navigateTo,
      toasts,
      dismissToast,
      pushToast,
      resetDemoData,
      getDonViName,
      getCanBoName,
      getDoiTacName,
      getSinhVienName,
      getActiveLoanForPassport,
      addDoiTac,
      updateDoiTac,
      addThoaThuan,
      updateThoaThuan,
      addChuongTrinh,
      submitHoSo,
      updateHoSoStatus,
      addCongNhanDiem,
      updateCongNhanDiemStatus,
      addDoanCongTac,
      updateDoanCongTac,
      addDoanMember,
      addHoChieuCongVu,
      updateHoChieuCongVu,
      borrowPassport,
      returnPassport,
      addHocBong,
      updateHocBong,
      awardHocBong,
      addDuAn,
      updateDuAn,
      addHoiThao,
      updateHoiThao,
      addYeuCauDich,
      updateYeuCauDich,
      addSinhVienQuocTe,
      updateSinhVienQuocTe,
    }),
    [
      v5Db,
      v5Views,
      insertV5Row,
      updateV5Row,
      deleteV5Row,
      importV5Database,
      approveV5Request,
      db,
      isAuthenticated,
      isSyncingAuth,
      firebaseUser,
      loginAsRole,
      loginWithCredentials,
      loginWithGoogle,
      logoutToLogin,
      language,
      setLanguage,
      currentRole,
      setCurrentRole,
      currentActorName,
      currentStaff,
      currentStudent,
      activeScreen,
      setActiveScreen,
      pendingNav,
      clearPendingNav,
      navigateTo,
      toasts,
      dismissToast,
      pushToast,
      resetDemoData,
      getDonViName,
      getCanBoName,
      getDoiTacName,
      getSinhVienName,
      getActiveLoanForPassport,
      addDoiTac,
      updateDoiTac,
      addThoaThuan,
      updateThoaThuan,
      addChuongTrinh,
      submitHoSo,
      updateHoSoStatus,
      addCongNhanDiem,
      updateCongNhanDiemStatus,
      addDoanCongTac,
      updateDoanCongTac,
      addDoanMember,
      addHoChieuCongVu,
      updateHoChieuCongVu,
      borrowPassport,
      returnPassport,
      addHocBong,
      updateHocBong,
      awardHocBong,
      addDuAn,
      updateDuAn,
      addHoiThao,
      updateHoiThao,
      addYeuCauDich,
      updateYeuCauDich,
      addSinhVienQuocTe,
      updateSinhVienQuocTe,
    ]
  );

  return <FtuDataContext.Provider value={value}>{children}</FtuDataContext.Provider>;
};

export function useFtuData() {
  const ctx = useContext(FtuDataContext);
  if (!ctx) throw new Error('useFtuData must be used inside FtuDataProvider');
  return ctx;
}
