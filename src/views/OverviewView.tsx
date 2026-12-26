import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, Download } from 'lucide-react';
import { useFtuData } from '../context/FtuDataContext';
import { getRolePolicy } from '../config/roleAccess';
import {
  computeEffectiveAgreementStatus,
  daysUntil,
  exportToCsv,
  formatCompactVND,
  formatDateVN,
  formatRemainingLabel,
  formatVND,
} from '../utils/dateAndCsv';
import { StatusText, StatusTone, applicationTone } from '../components/StatusText';
import { AppScreen } from '../types/erd';
import { I18N } from '../lib/i18n';

interface DeadlineItem {
  id: string;
  category: string;
  title: string;
  detail: string;
  dueDate: string;
  daysLeft: number;
  tone: StatusTone;
  targetScreen: AppScreen;
  targetTab?: string;
}

export const OverviewView: React.FC = () => {
  const {
    db,
    currentRole,
    currentStaff,
    currentStudent,
    navigateTo,
    getDoiTacName,
    getCanBoName,
    getDonViName,
    pushToast,
    language,
  } = useFtuData();
  const t = I18N[language];

  const [deadlineFilter, setDeadlineFilter] = useState<'all' | 'urgent' | 'upcoming'>('all');
  const deadlinesSectionRef = useRef<HTMLElement | null>(null);
  const policy = getRolePolicy(currentRole);

  // Scoped datasets based on active role
  const scoped = useMemo(() => {
    const unitId = currentStaff?.MaDonVi;
    const cbId = currentStaff?.MaCB;
    const svId = currentStudent?.MaSV;

    const agreements =
      policy.scopeMode === 'unit' && unitId
        ? db.ThoaThuan.filter((t) =>
            db.ThoaThuan_DonVi.some((td) => td.MaTT === t.MaTT && td.MaDonVi === unitId)
          )
        : db.ThoaThuan;

    const applications =
      policy.scopeMode === 'student' && svId
        ? db.HoSoDangKy.filter((h) => h.MaSV === svId)
        : policy.scopeMode === 'unit' && unitId
        ? db.HoSoDangKy.filter((h) => {
            const sv = db.SinhVien.find((s) => s.MaSV === h.MaSV);
            return sv?.MaDonVi === unitId;
          })
        : db.HoSoDangKy;

    const delegations =
      policy.scopeMode === 'staff' && cbId
        ? db.DoanCongTac.filter((d) =>
            db.DoanCongTac_CanBo.some((m) => m.MaDoan === d.MaDoan && m.MaCB === cbId)
          )
        : policy.scopeMode === 'unit' && unitId
        ? db.DoanCongTac.filter((d) => d.MaDonVi === unitId)
        : db.DoanCongTac;

    const activeLoans =
      policy.scopeMode === 'staff' && cbId
        ? db.MuonHoChieu.filter((m) => {
            const p = db.HoChieuCongVu.find((hp) => hp.SoHoChieu === m.SoHoChieu);
            return m.NgayTra === null && p?.MaCB === cbId;
          })
        : db.MuonHoChieu.filter((m) => m.NgayTra === null);

    const projects =
      policy.scopeMode === 'staff' && cbId
        ? db.DuAn.filter(
            (da) =>
              da.MaCB === cbId ||
              db.DuAn_ThanhVien.some((tv) => tv.MaDA === da.MaDA && tv.MaCB === cbId)
          )
        : policy.scopeMode === 'unit' && unitId
        ? db.DuAn.filter((da) => da.MaDonVi === unitId)
        : db.DuAn;

    const translations =
      policy.scopeMode === 'staff' && cbId
        ? db.YeuCauDichThuat.filter((y) => y.MaCB === cbId)
        : policy.scopeMode === 'unit' && unitId
        ? db.YeuCauDichThuat.filter((y) => y.MaDonVi === unitId)
        : db.YeuCauDichThuat;

    const intlStudents =
      policy.scopeMode === 'unit' && unitId
        ? db.SinhVienQuocTe.filter((s) => s.MaDonVi === unitId)
        : db.SinhVienQuocTe;

    const conferences =
      policy.scopeMode === 'unit' && unitId
        ? db.HoiThao.filter((h) => h.MaDonVi === unitId)
        : db.HoiThao;

    return {
      agreements,
      applications,
      delegations,
      activeLoans,
      projects,
      translations,
      intlStudents,
      conferences,
    };
  }, [db, policy.scopeMode, currentStaff, currentStudent]);

  // --- STUDENT-SPECIFIC OVERVIEW ---
  if (policy.scopeMode === 'student' && currentStudent) {
    const myApps = scoped.applications;
    const myCredits = db.CongNhanDiem.filter((c) => myApps.some((a) => a.MaHS === c.MaHS));
    const myAwards = db.NhanHocBong.filter((n) => n.MaSV === currentStudent.MaSV);

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#111827]">
              Xin chào, {currentStudent.HoTen}
            </h2>
            <p className="mt-1 text-[13.5px] text-[#475569] font-mono">
              MSSV {currentStudent.MaSV} · {getDonViName(currentStudent.MaDonVi)} · GPA{' '}
              {currentStudent.GPA.toFixed(2)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateTo({ screen: 'exchange', tab: 'programs' })}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#96151B] whitespace-nowrap cursor-pointer"
          >
            Xem chương trình & nộp hồ sơ
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 bg-white rounded-xl border border-[#E6E2E2] divide-y sm:divide-y-0 sm:divide-x divide-[#F1EDED]">
          <button
            type="button"
            onClick={() => navigateTo({ screen: 'exchange', tab: 'applications' })}
            className="p-5 text-left hover:bg-[#FCF8F8] transition-colors cursor-pointer"
          >
            <div className="text-[12.5px] text-[#64748B]">Hồ sơ đã nộp của tôi</div>
            <div className="mt-2 text-3xl font-semibold text-[#111827] tabular-nums">
              {myApps.length}
            </div>
            <div className="mt-1.5 text-[12px] text-[#B81D24] font-medium">
              {myApps.filter((a) => a.TrangThai === 'Trúng tuyển').length} trúng tuyển
            </div>
          </button>
          <button
            type="button"
            onClick={() => navigateTo({ screen: 'exchange', tab: 'credits' })}
            className="p-5 text-left hover:bg-[#FCF8F8] transition-colors cursor-pointer"
          >
            <div className="text-[12.5px] text-[#64748B]">Học phần công nhận điểm</div>
            <div className="mt-2 text-3xl font-semibold text-[#111827] tabular-nums">
              {myCredits.length}
            </div>
            <div className="mt-1.5 text-[12px] text-[#475569]">
              {myCredits.filter((c) => c.TrangThai === 'Đã duyệt').length} đã được duyệt
            </div>
          </button>
          <button
            type="button"
            onClick={() => navigateTo({ screen: 'activities', tab: 'scholarships' })}
            className="p-5 text-left hover:bg-[#FCF8F8] transition-colors cursor-pointer"
          >
            <div className="text-[12.5px] text-[#64748B]">Học bổng đã nhận</div>
            <div className="mt-2 text-3xl font-semibold text-[#111827] tabular-nums">
              {myAwards.length}
            </div>
            <div className="mt-1.5 text-[12px] text-[#475569]">
              {db.HocBong.length} quỹ học bổng đang mở
            </div>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white rounded-xl border border-[#E6E2E2]">
            <div className="px-5 py-4 border-b border-[#F1EDED] flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-[#111827]">Chương trình sắp hết hạn nộp</h3>
              <button
                type="button"
                onClick={() => navigateTo({ screen: 'exchange', tab: 'programs' })}
                className="text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
              >
                Mở tất cả
              </button>
            </div>
            <div className="divide-y divide-[#F1EDED]">
              {[...db.ChuongTrinh]
                .sort((a, b) => daysUntil(a.HanNop) - daysUntil(b.HanNop))
                .map((ct) => {
                  const days = daysUntil(ct.HanNop);
                return (
                  <button
                    key={ct.MaCT}
                    type="button"
                    onClick={() => navigateTo({ screen: 'exchange', tab: 'programs' })}
                    className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#FCF8F8] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium text-[#111827] truncate">
                        {ct.TenCT}
                      </div>
                      <div className="text-[12px] text-[#64748B] mt-0.5">
                        {ct.HocKy} · Chỉ tiêu {ct.ChiTieu} sinh viên
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-[12.5px] tabular-nums text-[#334155]">
                        {formatDateVN(ct.HanNop)}
                      </div>
                      <StatusText
                        label={formatRemainingLabel(days)}
                        tone={days <= 20 ? 'danger' : 'warning'}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-[#E6E2E2]">
            <div className="px-5 py-4 border-b border-[#F1EDED]">
              <h3 className="text-[15px] font-semibold text-[#111827]">Hồ sơ & học bổng của tôi</h3>
            </div>
            <div className="divide-y divide-[#F1EDED]">
              {myApps.length === 0 && (
                <div className="px-5 py-6 text-[13px] text-[#64748B]">
                  Bạn chưa nộp hồ sơ chương trình trao đổi nào. Hãy chọn một chương trình để đăng ký.
                </div>
              )}
              {myApps.map((h) => {
                const ct = db.ChuongTrinh.find((c) => c.MaCT === h.MaCT);
                return (
                  <div key={h.MaHS} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[13.5px] font-medium text-[#111827]">
                        {ct?.TenCT || h.MaCT}
                      </div>
                      <div className="text-[12px] font-mono text-[#64748B]">
                        {h.MaHS} · Nộp {formatDateVN(h.NgayNop)}
                      </div>
                    </div>
                    <StatusText label={h.TrangThai} tone={applicationTone(h.TrangThai)} />
                  </div>
                );
              })}
              {myAwards.map((aw) => {
                const hb = db.HocBong.find((x) => x.MaHB === aw.MaHB);
                return (
                  <div
                    key={`${aw.MaHB}-${aw.NgayCap}`}
                    className="px-5 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-[13.5px] font-medium text-[#111827]">
                        {hb?.TenHB || aw.MaHB}
                      </div>
                      <div className="text-[12px] text-[#64748B]">
                        Học bổng · Cấp ngày {formatDateVN(aw.NgayCap)}
                      </div>
                    </div>
                    <span className="font-mono text-[12.5px] font-semibold text-[#15803D] tabular-nums">
                      {hb ? formatVND(hb.GiaTri) : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // --- STAFF PERSONAL OVERVIEW ---
  if (policy.scopeMode === 'staff' && currentStaff) {
    const myPassport = db.HoChieuCongVu.find((p) => p.MaCB === currentStaff.MaCB);
    const myActiveLoan = myPassport
      ? db.MuonHoChieu.find((m) => m.SoHoChieu === myPassport.SoHoChieu && m.NgayTra === null)
      : undefined;

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#111827]">
            Lịch công tác cá nhân — {currentStaff.HoTen}
          </h2>
          <p className="mt-1 text-[13.5px] text-[#475569]">
            {currentStaff.ChucVu} · {getDonViName(currentStaff.MaDonVi)}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 bg-white rounded-xl border border-[#E6E2E2] divide-y sm:divide-y-0 sm:divide-x divide-[#F1EDED]">
          <button
            type="button"
            onClick={() => navigateTo({ screen: 'delegations', tab: 'delegations' })}
            className="p-5 text-left hover:bg-[#FCF8F8] cursor-pointer"
          >
            <div className="text-[12.5px] text-[#64748B]">Đoàn công tác tham gia</div>
            <div className="mt-2 text-3xl font-semibold text-[#111827] tabular-nums">
              {scoped.delegations.length}
            </div>
            <div className="mt-1.5 text-[12px] text-[#475569]">
              {myActiveLoan ? 'Hộ chiếu đang mượn' : 'Hộ chiếu sẵn sàng'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigateTo({ screen: 'delegations', tab: 'passports' })}
            className="p-5 text-left hover:bg-[#FCF8F8] cursor-pointer"
          >
            <div className="text-[12.5px] text-[#64748B]">Hộ chiếu công vụ của tôi</div>
            <div className="mt-2 text-xl font-mono font-semibold text-[#111827]">
              {myPassport ? myPassport.SoHoChieu : 'Chưa cấp'}
            </div>
            <div className="mt-2 text-[12px] text-[#475569]">
              {myPassport
                ? `Hết hạn ${formatDateVN(myPassport.NgayHetHan)}`
                : 'Liên hệ Phòng HTQT'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigateTo({ screen: 'activities', tab: 'projects' })}
            className="p-5 text-left hover:bg-[#FCF8F8] cursor-pointer"
          >
            <div className="text-[12.5px] text-[#64748B]">Dự án & việc dịch thuật</div>
            <div className="mt-2 text-3xl font-semibold text-[#111827] tabular-nums">
              {scoped.projects.length}
            </div>
            <div className="mt-1.5 text-[12px] text-[#475569]">
              {scoped.translations.length} yêu cầu dịch được giao
            </div>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white rounded-xl border border-[#E6E2E2]">
            <div className="px-5 py-4 border-b border-[#F1EDED]">
              <h3 className="text-[15px] font-semibold text-[#111827]">Đoàn công tác của tôi</h3>
            </div>
            <div className="divide-y divide-[#F1EDED]">
              {scoped.delegations.length === 0 ? (
                <div className="px-5 py-8 text-[13px] text-[#64748B]">
                  Bạn chưa có đoàn công tác nào.
                </div>
              ) : (
                scoped.delegations.map((d) => (
                  <button
                    key={d.MaDoan}
                    type="button"
                    onClick={() => navigateTo({ screen: 'delegations', tab: 'delegations' })}
                    className="w-full px-5 py-3.5 text-left hover:bg-[#FCF8F8] flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div>
                      <div className="text-[13.5px] font-medium text-[#111827]">{d.TenDoan}</div>
                      <div className="text-[12px] text-[#64748B] mt-0.5">
                        {d.LoaiDoan} · {getDoiTacName(d.MaDoiTac)}
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono text-[12px] text-[#475569] tabular-nums">
                      <div>{formatDateVN(d.NgayDi)}</div>
                      <div className="text-[#B81D24] mt-0.5">{d.TrangThai}</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-[#E6E2E2]">
            <div className="px-5 py-4 border-b border-[#F1EDED]">
              <h3 className="text-[15px] font-semibold text-[#111827]">Dự án tham gia</h3>
            </div>
            <div className="divide-y divide-[#F1EDED]">
              {scoped.projects.length === 0 ? (
                <div className="px-5 py-8 text-[13px] text-[#64748B]">
                  Chưa có dự án nào được phân công.
                </div>
              ) : (
                scoped.projects.map((p) => (
                  <div key={p.MaDA} className="px-5 py-3.5">
                    <div className="text-[13.5px] font-medium text-[#111827]">{p.TenDA}</div>
                    <div className="text-[12px] text-[#64748B] mt-0.5">
                      {p.NhaTaiTro} · {formatDateVN(p.NgayBatDau)} – {formatDateVN(p.NgayKetThuc)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // --- ADMIN / LEADERSHIP / SPECIALIST / UNIT FOCAL POINT OVERVIEW ---
  const activeAgreements = scoped.agreements.filter(
    (t) => computeEffectiveAgreementStatus(t.NgayHetHan, t.TrangThai) === 'Còn hiệu lực'
  ).length;
  const expiringAgreements = scoped.agreements.filter(
    (t) => computeEffectiveAgreementStatus(t.NgayHetHan, t.TrangThai) === 'Sắp hết hạn'
  ).length;
  const expiredAgreements = scoped.agreements.filter(
    (t) => computeEffectiveAgreementStatus(t.NgayHetHan, t.TrangThai) === 'Hết hạn'
  ).length;

  const pendingApps = scoped.applications.filter(
    (h) => h.TrangThai === 'Đã nộp' || h.TrangThai === 'Đang kiểm tra' || h.TrangThai === 'Đang xét duyệt'
  ).length;
  const admittedApps = scoped.applications.filter((h) => h.TrangThai === 'Trúng tuyển').length;

  const overdueLoansCount = scoped.activeLoans.filter((m) => {
    const doan = db.DoanCongTac.find((d) => d.MaDoan === m.MaDoan);
    return doan && daysUntil(doan.NgayVe) < 0;
  }).length;

  const totalProjectBudget = scoped.projects.reduce((acc, p) => acc + p.KinhPhi, 0);
  const pendingTranslations = scoped.translations.filter((y) => y.TrangThai !== 'Hoàn thành').length;

  const deadlines: DeadlineItem[] = [];

  scoped.agreements.forEach((t) => {
    const eff = computeEffectiveAgreementStatus(t.NgayHetHan, t.TrangThai);
    const d = daysUntil(t.NgayHetHan);
    if (eff === 'Hết hạn' || eff === 'Sắp hết hạn') {
      deadlines.push({
        id: `tt-${t.MaTT}`,
        category: 'Thỏa thuận',
        title: `${t.Loai} — ${getDoiTacName(t.MaDoiTac)}`,
        detail: `Phụ trách: ${getCanBoName(t.MaCB)}`,
        dueDate: t.NgayHetHan,
        daysLeft: d,
        tone: d < 0 || d <= 30 ? 'danger' : 'warning',
        targetScreen: 'partners',
        targetTab: 'agreements',
      });
    }
  });

  if (policy.scopeMode === 'all') {
    scoped.activeLoans.forEach((m) => {
      const doan = db.DoanCongTac.find((d) => d.MaDoan === m.MaDoan);
      const passport = db.HoChieuCongVu.find((p) => p.SoHoChieu === m.SoHoChieu);
      const dueDate = doan?.NgayVe || m.NgayMuon;
      const d = daysUntil(dueDate);
      deadlines.push({
        id: `hc-${m.MaMuon}`,
        category: 'Trả hộ chiếu',
        title: `Hộ chiếu ${m.SoHoChieu} — ${getCanBoName(passport?.MaCB || null)}`,
        detail: doan ? doan.TenDoan : 'Đang mượn hộ chiếu công vụ',
        dueDate,
        daysLeft: d,
        tone: d < 0 ? 'danger' : d <= 7 ? 'warning' : 'neutral',
        targetScreen: 'delegations',
        targetTab: 'loans',
      });
    });
  }

  scoped.intlStudents.forEach((sv) => {
    [
      { label: 'Visa', date: sv.HanVisa },
      { label: 'Bảo hiểm', date: sv.HanBaoHiem },
      { label: 'Hộ chiếu', date: sv.HanHoChieu },
    ].forEach((chk) => {
      const d = daysUntil(chk.date);
      if (d <= 90) {
        deadlines.push({
          id: `svqt-${sv.MaSVQT}-${chk.label}`,
          category: 'SV quốc tế',
          title: `${chk.label} sắp hết hạn — ${sv.HoTen} (${sv.QuocTich})`,
          detail: `Số hộ chiếu: ${sv.SoHoChieu}`,
          dueDate: chk.date,
          daysLeft: d,
          tone: d < 0 || d <= 20 ? 'danger' : 'warning',
          targetScreen: 'international',
        });
      }
    });
  });

  db.ChuongTrinh.forEach((ct) => {
    const d = daysUntil(ct.HanNop);
    if (d >= -7 && d <= 45) {
      deadlines.push({
        id: `ct-${ct.MaCT}`,
        category: 'Hạn nộp HS',
        title: ct.TenCT,
        detail: `${ct.HocKy} · Chỉ tiêu ${ct.ChiTieu} SV`,
        dueDate: ct.HanNop,
        daysLeft: d,
        tone: d <= 20 ? 'warning' : 'neutral',
        targetScreen: 'exchange',
        targetTab: 'programs',
      });
    }
  });

  scoped.translations.forEach((yc) => {
    if (yc.TrangThai === 'Hoàn thành') return;
    const d = daysUntil(yc.HanHoanThanh);
    if (d <= 30) {
      deadlines.push({
        id: `yc-${yc.MaYC}`,
        category: 'Dịch thuật',
        title: yc.TieuDe,
        detail: yc.TrangThai,
        dueDate: yc.HanHoanThanh,
        daysLeft: d,
        tone: d < 0 || d <= 10 ? 'danger' : 'warning',
        targetScreen: 'activities',
        targetTab: 'translations',
      });
    }
  });

  const sortedDeadlines = deadlines.sort((a, b) => a.daysLeft - b.daysLeft);
  const filteredDeadlines =
    deadlineFilter === 'urgent'
      ? sortedDeadlines.filter((d) => d.daysLeft <= 20)
      : deadlineFilter === 'upcoming'
      ? sortedDeadlines.filter((d) => d.daysLeft > 20)
      : sortedDeadlines;

  const handleExportSummary = () => {
    exportToCsv(
      'bao-cao-tong-quan-htqt-ftu.csv',
      ['Nhóm', 'Hạng mục', 'Chi tiết', 'Hạn xử lý', 'Tình trạng'],
      sortedDeadlines.map((item) => [
        item.category,
        item.title,
        item.detail,
        formatDateVN(item.dueDate),
        formatRemainingLabel(item.daysLeft),
      ])
    );
    pushToast('success', 'Đã xuất tệp báo cáo danh sách việc sắp đến hạn (CSV).');
  };

  return (
    <div className="space-y-6">
      {/* Bold Editorial Hero Banner matching htqt.ftu.edu.vn */}
      <section className="bg-white border border-[#EAE5E5] rounded-xl px-6 py-6 sm:px-8 sm:py-7">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-4xl space-y-3">
            <h2 className="text-2xl sm:text-[32px] font-extrabold tracking-tight leading-[1.16] text-[#1F2428] uppercase">
              {t.heroTitle}
            </h2>
            <p className="text-[14px] sm:text-[15px] leading-relaxed text-[#475569] border-l-2 border-[#A61C1C]/40 pl-4">
              {t.heroSubtitle}
            </p>
          </div>

          {policy.canExportReport && (
            <button
              type="button"
              onClick={handleExportSummary}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-[#E2DCDC] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#111827] hover:bg-[#FDF2F2] hover:border-[#A61C1C] hover:text-[#A61C1C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              {t.overviewCsvBtn}
            </button>
          )}
        </div>
      </section>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white rounded-xl border border-[#E6E2E2] divide-y sm:divide-y-0 sm:divide-x divide-[#F1EDED]">
        <button
          type="button"
          onClick={() => navigateTo({ screen: 'partners', tab: 'agreements' })}
          className="p-5 text-left hover:bg-[#FCF8F8] transition-colors cursor-pointer"
        >
          <div className="text-[12.5px] font-medium text-[#64748B]">
            {policy.scopeMode === 'unit' ? t.kpiUnitAgreements : t.kpiPartners}
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-[#111827] tabular-nums">
              {policy.scopeMode === 'unit' ? scoped.agreements.length : db.DoiTac.length}
            </span>
            <span className="text-[13px] text-[#64748B]">
              {policy.scopeMode === 'unit' ? t.kpiAgreementsUnit : t.kpiPartnersUnit}
            </span>
          </div>
          <div className="mt-2 text-[12px] text-[#475569] tabular-nums">
            {activeAgreements} {t.kpiActive}
            <span aria-hidden="true"> · </span>
            <span className={expiringAgreements > 0 ? 'text-[#B45309] font-medium' : ''}>
              {expiringAgreements} {t.kpiExpiring}
            </span>
            {expiredAgreements > 0 && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="text-[#B91C1C] font-medium">
                  {expiredAgreements} {t.kpiExpired}
                </span>
              </>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigateTo({ screen: 'exchange', tab: 'applications' })}
          className="p-5 text-left hover:bg-[#FCF8F8] transition-colors cursor-pointer"
        >
          <div className="text-[12.5px] font-medium text-[#64748B]">{t.kpiExchange}</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-[#111827] tabular-nums">
              {scoped.applications.length}
            </span>
            <span className="text-[13px] text-[#64748B]">
              {language === 'en' ? 'apps' : 'hồ sơ'}
            </span>
          </div>
          <div className="mt-2 text-[12px] text-[#475569] tabular-nums">
            <span className="text-[#A61C1C] font-medium">
              {pendingApps} {t.kpiPending}
            </span>
            <span aria-hidden="true"> · </span>
            <span className="text-[#15803D] font-medium">
              {admittedApps} {t.kpiAdmitted}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            navigateTo({
              screen: 'delegations',
              tab: policy.scopeMode === 'unit' ? 'delegations' : 'loans',
            })
          }
          className="p-5 text-left hover:bg-[#FCF8F8] transition-colors cursor-pointer"
        >
          <div className="text-[12.5px] font-medium text-[#64748B]">
            {policy.scopeMode === 'unit'
              ? language === 'en'
                ? 'Unit Delegations'
                : 'Đoàn công tác đơn vị'
              : t.kpiDelegations}
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-[#111827] tabular-nums">
              {policy.scopeMode === 'unit'
                ? scoped.delegations.length
                : scoped.activeLoans.length}
            </span>
            <span className="text-[13px] text-[#64748B]">
              {policy.scopeMode === 'unit'
                ? language === 'en'
                  ? 'trips'
                  : 'đoàn'
                : `/ ${db.HoChieuCongVu.length} ${language === 'en' ? 'passports' : 'quyển'}`}
            </span>
          </div>
          <div className="mt-2 text-[12px] text-[#475569] tabular-nums">
            {policy.scopeMode === 'unit' ? (
              `${scoped.delegations.filter((d) => d.TrangThai === 'Đề xuất').length} ${
                language === 'en' ? 'proposed' : 'đang đề xuất'
              }`
            ) : overdueLoansCount > 0 ? (
              <span className="text-[#B91C1C] font-medium">
                {overdueLoansCount} {t.kpiOverdue}
              </span>
            ) : (
              <span className="text-[#15803D] font-medium">
                {language === 'en' ? 'None overdue' : 'Không có lượt quá hạn'}
              </span>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setDeadlineFilter('urgent');
            deadlinesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className="p-5 text-left hover:bg-[#FCF8F8] transition-colors cursor-pointer"
        >
          <div className="text-[12.5px] font-medium text-[#64748B]">
            {language === 'en' ? 'Due Alerts' : 'Cảnh báo đến hạn'}
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-[#A61C1C] tabular-nums">
              {sortedDeadlines.length}
            </span>
            <span className="text-[13px] text-[#64748B]">
              {language === 'en' ? 'items' : 'đầu việc'}
            </span>
          </div>
          <div className="mt-2 text-[12px] text-[#475569] tabular-nums">
            {sortedDeadlines.filter((d) => d.daysLeft <= 20).length}{' '}
            {language === 'en' ? 'urgent within 20d' : 'ưu tiên trong 20 ngày'}
          </div>
        </button>
      </div>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <section
          ref={deadlinesSectionRef}
          className="lg:col-span-2 bg-white rounded-xl border border-[#E6E2E2] scroll-mt-20"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-[#F1EDED]">
            <div>
              <h3 className="text-[15px] font-semibold text-[#111827]">{t.deadlinesHeading}</h3>
            </div>
            <div className="inline-flex items-center gap-1 rounded-lg bg-[#F1EDED] p-1 self-start sm:self-auto">
              {[
                { key: 'all', label: t.filterAll },
                { key: 'urgent', label: t.filterUrgent },
                { key: 'upcoming', label: t.filterUpcoming },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setDeadlineFilter(opt.key as 'all' | 'urgent' | 'upcoming')}
                  className={`px-2.5 py-1 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    deadlineFilter === opt.key
                      ? 'bg-white text-[#A61C1C] shadow-xs'
                      : 'text-[#475569] hover:text-[#111827]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {filteredDeadlines.length === 0 ? (
            <div className="px-5 py-10 text-center text-[13.5px] text-[#64748B]">
              Không có đầu việc nào thuộc nhóm lọc này.
            </div>
          ) : (
            <div className="divide-y divide-[#F1EDED]">
              {filteredDeadlines.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo({ screen: item.targetScreen, tab: item.targetTab })}
                  className="w-full px-5 py-3.5 flex items-start sm:items-center justify-between gap-4 text-left hover:bg-[#FCF8F8] transition-colors cursor-pointer group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-medium text-[#111827] leading-snug group-hover:text-[#B81D24] transition-colors">
                      {item.title}
                    </div>
                    <div className="mt-1 text-[12px] text-[#64748B] flex flex-wrap items-center gap-x-2">
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.detail}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex items-center gap-3">
                    <div>
                      <div className="font-mono text-[12.5px] text-[#334155] tabular-nums">
                        {formatDateVN(item.dueDate)}
                      </div>
                      <StatusText
                        label={formatRemainingLabel(item.daysLeft)}
                        tone={item.tone}
                        className="mt-0.5"
                      />
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#CBD5E1] group-hover:text-[#B81D24] shrink-0 hidden sm:block" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="space-y-6">
          <section className="bg-white rounded-xl border border-[#E6E2E2]">
            <div className="px-5 py-4 border-b border-[#F1EDED]">
              <h3 className="text-[15px] font-semibold text-[#111827]">Hoạt động liên quan</h3>
            </div>
            <div className="divide-y divide-[#F1EDED]">
              <button
                type="button"
                onClick={() => navigateTo({ screen: 'exchange', tab: 'status' })}
                className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FCF8F8] transition-colors cursor-pointer group"
              >
                <span className="text-[13px] font-medium text-[#334155] group-hover:text-[#B81D24]">
                  {language === 'en' ? 'FTU Outbound Exchange' : 'SV FTU đi trao đổi'}
                </span>
                <span className="text-[12.5px] font-mono tabular-nums text-[#64748B] whitespace-nowrap">
                  {scoped.applications.length} {language === 'en' ? 'records' : 'hồ sơ'}
                </span>
              </button>
              {policy.allowedScreens.includes('international') && (
                <button
                  type="button"
                  onClick={() => navigateTo({ screen: 'international' })}
                  className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FCF8F8] transition-colors cursor-pointer group"
                >
                  <span className="text-[13px] font-medium text-[#334155] group-hover:text-[#B81D24]">
                    {language === 'en' ? 'International Students' : 'SV trao đổi quốc tế'}
                  </span>
                  <span className="text-[12.5px] font-mono tabular-nums text-[#64748B] whitespace-nowrap">
                    {scoped.intlStudents.length} {language === 'en' ? 'records' : 'hồ sơ'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => navigateTo({ screen: 'scholarships' })}
                className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FCF8F8] transition-colors cursor-pointer group"
              >
                <span className="text-[13px] font-medium text-[#334155] group-hover:text-[#B81D24]">
                  {language === 'en' ? 'New Scholarships Showcase' : 'Giới thiệu học bổng mới'}
                </span>
                <span className="text-[12.5px] font-mono tabular-nums text-[#64748B] whitespace-nowrap">
                  {db.HocBong.length} {language === 'en' ? 'funds' : 'quỹ'}
                </span>
              </button>
              {[
                policy.allowedActivitiesTabs.includes('scholarships') && {
                  label: language === 'en' ? 'Scholarship Records' : 'Quản lý học bổng',
                  value: `${db.HocBong.length} quỹ · ${db.NhanHocBong.length} lượt`,
                  tab: 'scholarships',
                },
                policy.allowedActivitiesTabs.includes('projects') && {
                  label: language === 'en' ? 'International Projects' : 'Dự án quốc tế',
                  value: `${scoped.projects.length} dự án · ${formatCompactVND(totalProjectBudget)}`,
                  tab: 'projects',
                },
                policy.allowedActivitiesTabs.includes('conferences') && {
                  label: language === 'en' ? 'Conferences & Seminars' : 'Hội thảo & tọa đàm',
                  value: `${scoped.conferences.length} sự kiện`,
                  tab: 'conferences',
                },
                policy.allowedActivitiesTabs.includes('translations') && {
                  label: language === 'en' ? 'Translation Requests' : 'Yêu cầu dịch thuật',
                  value: `${pendingTranslations} đang mở / ${scoped.translations.length} tổng`,
                  tab: 'translations',
                },
              ]
                .filter(Boolean)
                .map((row) => {
                  const r = row as { label: string; value: string; tab: string };
                  return (
                    <button
                      key={r.tab}
                      type="button"
                      onClick={() => navigateTo({ screen: 'activities', tab: r.tab })}
                      className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FCF8F8] transition-colors cursor-pointer group"
                    >
                      <span className="text-[13px] font-medium text-[#334155] group-hover:text-[#B81D24]">
                        {r.label}
                      </span>
                      <span className="text-[12.5px] font-mono tabular-nums text-[#64748B] whitespace-nowrap">
                        {r.value}
                      </span>
                    </button>
                  );
                })}
            </div>
          </section>

          {policy.allowedActivitiesTabs.includes('erd-log') && (
            <section className="bg-white rounded-xl border border-[#E6E2E2]">
              <div className="px-5 py-4 border-b border-[#F1EDED] flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-semibold text-[#111827]">Nhật ký gần đây</h3>
                <button
                  type="button"
                  onClick={() => navigateTo({ screen: 'activities', tab: 'erd-log' })}
                  className="text-[12px] font-medium text-[#B81D24] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Xem ERD & log
                </button>
              </div>
              <div className="divide-y divide-[#F1EDED]">
                {db.NhatKy.slice(0, 5).map((log) => (
                  <div key={log.id} className="px-5 py-3">
                    <div className="text-[13px] text-[#111827] leading-snug">{log.moTa}</div>
                    <div className="mt-1 text-[11.5px] text-[#64748B] flex flex-wrap items-center gap-x-1.5">
                      <span>{log.nguoiThucHien}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[#B81D24]">{log.bang}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{log.thoiGian}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
