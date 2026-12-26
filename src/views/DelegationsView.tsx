import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Plus } from 'lucide-react';
import { useFtuData } from '../context/FtuDataContext';
import { getRolePolicy } from '../config/roleAccess';
import { HoChieuCongVu, TrangThaiDoan } from '../types/erd';
import {
  DEMO_TODAY,
  daysUntil,
  formatCompactVND,
  formatDateVN,
  formatRemainingLabel,
  formatVND,
} from '../utils/dateAndCsv';
import { Drawer, Modal } from '../components/Modal';
import { StatusText, delegationTone } from '../components/StatusText';

type DelTab = 'delegations' | 'loans' | 'passports';

export const DelegationsView: React.FC = () => {
  const {
    db,
    pendingNav,
    clearPendingNav,
    currentRole,
    currentStaff,
    getDoiTacName,
    getDonViName,
    getCanBoName,
    getActiveLoanForPassport,
    addDoanCongTac,
    updateDoanCongTac,
    addDoanMember,
    addHoChieuCongVu,
    updateHoChieuCongVu,
    borrowPassport,
    returnPassport,
    language,
  } = useFtuData();
  const policy = getRolePolicy(currentRole);

  const [tab, setTab] = useState<DelTab>('delegations');
  const [selectedDoanId, setSelectedDoanId] = useState<string | null>(null);
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);
  const [selectedPassportNo, setSelectedPassportNo] = useState<string | null>(null);

  const selectedDoan = useMemo(
    () => (selectedDoanId ? db.DoanCongTac.find((d) => d.MaDoan === selectedDoanId) || null : null),
    [selectedDoanId, db.DoanCongTac]
  );
  const selectedLoan = useMemo(
    () => (selectedLoanId ? db.MuonHoChieu.find((m) => m.MaMuon === selectedLoanId) || null : null),
    [selectedLoanId, db.MuonHoChieu]
  );
  const selectedPassport = useMemo(
    () =>
      selectedPassportNo
        ? db.HoChieuCongVu.find((p) => p.SoHoChieu === selectedPassportNo) || null
        : null,
    [selectedPassportNo, db.HoChieuCongVu]
  );

  const [borrowOpen, setBorrowOpen] = useState(false);
  const [borrowForm, setBorrowForm] = useState({
    SoHoChieu: db.HoChieuCongVu[0]?.SoHoChieu || '',
    MaDoan: db.DoanCongTac[0]?.MaDoan || '',
    NgayMuon: DEMO_TODAY,
  });
  const [borrowError, setBorrowError] = useState('');

  const [addPassportOpen, setAddPassportOpen] = useState(false);
  const [passportForm, setPassportForm] = useState({
    SoHoChieu: '',
    MaCB: 'P-108',
    NgayHetHan: '2031-12-31',
  });
  const [passportError, setPassportError] = useState('');

  const [renewPassport, setRenewPassport] = useState<HoChieuCongVu | null>(null);
  const [renewDate, setRenewDate] = useState('2031-12-31');

  const [newDoanOpen, setNewDoanOpen] = useState(false);
  const [newDoanForm, setNewDoanForm] = useState({
    TenDoan: '',
    LoaiDoan: 'Đoàn ra' as 'Đoàn ra' | 'Đoàn vào',
    MaDoiTac: db.DoiTac[0]?.MaDoiTac || '',
    MaDonVi: 'DV-5',
    NgayDi: '2027-02-18',
    NgayVe: '2027-02-24',
    KinhPhi: 120000000,
    leaderMaCB: 'P-103',
  });
  const [newDoanError, setNewDoanError] = useState('');

  const [addMemberCB, setAddMemberCB] = useState('P-106');
  const [addMemberRole, setAddMemberRole] = useState<'Trưởng đoàn' | 'Thành viên' | 'Thư ký đoàn'>('Thành viên');
  const [memberError, setMemberError] = useState('');

  useEffect(() => {
    if (pendingNav?.screen === 'delegations' && pendingNav.tab) {
      setTab(pendingNav.tab as DelTab);
      clearPendingNav();
    }
  }, [pendingNav, clearPendingNav]);

  const canManage = policy.canManageDelegations;
  const canPropose = policy.canProposeDelegation;
  const canManagePassports = policy.canManagePassports;

  const visibleDelegations = useMemo(() => {
    if (policy.scopeMode === 'staff' && currentStaff) {
      return db.DoanCongTac.filter((d) =>
        db.DoanCongTac_CanBo.some((m) => m.MaDoan === d.MaDoan && m.MaCB === currentStaff.MaCB)
      );
    }
    if (policy.scopeMode === 'unit' && currentStaff) {
      return db.DoanCongTac.filter((d) => d.MaDonVi === currentStaff.MaDonVi);
    }
    return db.DoanCongTac;
  }, [db.DoanCongTac, db.DoanCongTac_CanBo, policy.scopeMode, currentStaff]);

  const visiblePassports = useMemo(() => {
    if (policy.scopeMode === 'staff' && currentStaff) {
      return db.HoChieuCongVu.filter((p) => p.MaCB === currentStaff.MaCB);
    }
    if (policy.scopeMode === 'unit' && currentStaff) {
      const unitCbIds = new Set(
        db.CanBo.filter((c) => c.MaDonVi === currentStaff.MaDonVi).map((c) => c.MaCB)
      );
      return db.HoChieuCongVu.filter((p) => unitCbIds.has(p.MaCB));
    }
    return db.HoChieuCongVu;
  }, [db.HoChieuCongVu, db.CanBo, policy.scopeMode, currentStaff]);

  const visibleLoans = useMemo(() => {
    const allowedPassportIds = new Set(visiblePassports.map((p) => p.SoHoChieu));
    if (policy.scopeMode === 'all') return db.MuonHoChieu;
    return db.MuonHoChieu.filter((m) => allowedPassportIds.has(m.SoHoChieu));
  }, [db.MuonHoChieu, visiblePassports, policy.scopeMode]);

  const activeLoansCount = visibleLoans.filter((m) => m.NgayTra === null).length;

  const selectedPassportForLoan = db.HoChieuCongVu.find(
    (p) => p.SoHoChieu === borrowForm.SoHoChieu
  );
  const activeLoanWarning = selectedPassportForLoan
    ? getActiveLoanForPassport(selectedPassportForLoan.SoHoChieu)
    : undefined;
  const isOwnerInSelectedDelegation = selectedPassportForLoan
    ? db.DoanCongTac_CanBo.some(
        (m) => m.MaDoan === borrowForm.MaDoan && m.MaCB === selectedPassportForLoan.MaCB
      )
    : false;

  const handleBorrowSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = borrowPassport(borrowForm);
    if (!res.ok) {
      setBorrowError(res.error || 'Không thể ghi nhận mượn hộ chiếu.');
      return;
    }
    setBorrowError('');
    setBorrowOpen(false);
    setTab('loans');
  };

  const handleAddPassport = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addHoChieuCongVu(passportForm);
    if (!res.ok) {
      setPassportError(res.error || 'Không thể bổ sung hộ chiếu.');
      return;
    }
    setPassportError('');
    setAddPassportOpen(false);
  };

  const handleRenewPassport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewPassport) return;
    const res = updateHoChieuCongVu(renewPassport.SoHoChieu, renewDate);
    if (!res.ok) return;
    setRenewPassport(null);
  };

  const handleCreateDoan = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addDoanCongTac(
      {
        TenDoan: newDoanForm.TenDoan,
        LoaiDoan: newDoanForm.LoaiDoan,
        MaDoiTac: newDoanForm.MaDoiTac,
        MaDonVi: policy.scopeMode === 'unit' && currentStaff ? currentStaff.MaDonVi : newDoanForm.MaDonVi,
        NgayDi: newDoanForm.NgayDi,
        NgayVe: newDoanForm.NgayVe,
        KinhPhi: Number(newDoanForm.KinhPhi),
        TrangThai: 'Đề xuất',
      },
      [{ MaCB: newDoanForm.leaderMaCB, VaiTro: 'Trưởng đoàn' }]
    );
    if (!res.ok) {
      setNewDoanError(res.error || 'Không thể tạo đoàn công tác.');
      return;
    }
    setNewDoanError('');
    setNewDoanOpen(false);
  };

  const handleAddMemberToSelected = () => {
    if (!selectedDoan) return;
    const res = addDoanMember(selectedDoan.MaDoan, addMemberCB, addMemberRole);
    if (!res.ok) {
      setMemberError(res.error || 'Không thể thêm cán bộ.');
      return;
    }
    setMemberError('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1F2428] uppercase">
            {language === 'en'
              ? 'Delegations & Official Passports'
              : 'Đoàn công tác và hộ chiếu công vụ'}
          </h2>
          <p className="mt-1 text-[13.5px] text-[#475569] tabular-nums">
            {visibleDelegations.length} đoàn · {visiblePassports.length} hộ chiếu ·{' '}
            <span className={activeLoansCount > 0 ? 'text-[#B81D24] font-medium' : ''}>
              {activeLoansCount} đang mượn chưa trả
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canPropose && (
            <button
              type="button"
              onClick={() => {
                setNewDoanError('');
                setNewDoanForm({
                  TenDoan: '',
                  LoaiDoan: 'Đoàn ra',
                  MaDoiTac: db.DoiTac[0]?.MaDoiTac || '',
                  MaDonVi: policy.scopeMode === 'unit' && currentStaff ? currentStaff.MaDonVi : 'DV-5',
                  NgayDi: '2027-02-18',
                  NgayVe: '2027-02-24',
                  KinhPhi: 120000000,
                  leaderMaCB: currentStaff?.MaCB || 'P-103',
                });
                setNewDoanOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2E2] bg-white px-3.5 py-2 text-[13px] font-medium text-[#111827] hover:bg-[#FDF2F2] hover:text-[#B81D24] whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {canManage ? 'Tạo đoàn mới' : 'Đề xuất đoàn'}
            </button>
          )}
          {canManagePassports && tab === 'passports' && (
            <button
              type="button"
              onClick={() => {
                setPassportError('');
                setPassportForm({ SoHoChieu: '', MaCB: 'P-108', NgayHetHan: '2031-12-31' });
                setAddPassportOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#B81D24]/30 bg-[#FDF2F2] px-3.5 py-2 text-[13px] font-medium text-[#B81D24] hover:bg-[#F9DFE0] whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Bổ sung hộ chiếu
            </button>
          )}
          {canManagePassports && (
            <button
              type="button"
              onClick={() => {
                setBorrowError('');
                const readyPassport = db.HoChieuCongVu.find((p) => !getActiveLoanForPassport(p.SoHoChieu));
                const upcomingDoan = db.DoanCongTac.find((d) => d.TrangThai !== 'Đã hoàn thành');
                setBorrowForm({
                  SoHoChieu: readyPassport?.SoHoChieu || db.HoChieuCongVu[0]?.SoHoChieu || '',
                  MaDoan: upcomingDoan?.MaDoan || db.DoanCongTac[0]?.MaDoan || '',
                  NgayMuon: DEMO_TODAY,
                });
                setBorrowOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#B81D24] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Ghi nhận mượn hộ chiếu
            </button>
          )}
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#F1EDED] p-1">
        {[
          { id: 'delegations', label: `${language === 'en' ? 'Delegations' : 'Đoàn công tác'} (${visibleDelegations.length})` },
          { id: 'loans', label: `${language === 'en' ? 'Passport Loans' : 'Sổ mượn trả'} (${visibleLoans.length})` },
          { id: 'passports', label: `${language === 'en' ? 'Official Passports' : 'Hộ chiếu công vụ'} (${visiblePassports.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as DelTab)}
            className={`px-3.5 py-1.5 text-[13px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === t.id
                ? 'bg-white text-[#B81D24] shadow-xs'
                : 'text-[#475569] hover:text-[#111827]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tables */}
      <div className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
        {tab === 'delegations' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">Nội dung đoàn</th>
                  <th className="py-3 px-4 whitespace-nowrap">Loại</th>
                  <th className="py-3 px-4">Đối tác</th>
                  <th className="py-3 px-4 whitespace-nowrap">Thời gian</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Kinh phí</th>
                  <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {visibleDelegations.map((d) => (
                  <tr key={d.MaDoan} className="hover:bg-[#FCF8F8] transition-colors">
                    <td className="py-3 px-4 font-medium text-[#111827]">{d.TenDoan}</td>
                    <td className="py-3 px-4 text-[#475569] whitespace-nowrap">{d.LoaiDoan}</td>
                    <td className="py-3 px-4 text-[#111827]">{getDoiTacName(d.MaDoiTac)}</td>
                    <td className="py-3 px-4 font-mono text-[12.5px] text-[#475569] tabular-nums whitespace-nowrap">
                      {formatDateVN(d.NgayDi)} – {formatDateVN(d.NgayVe)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#334155] whitespace-nowrap">
                      {formatCompactVND(d.KinhPhi)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusText label={d.TrangThai} tone={delegationTone(d.TrangThai)} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setMemberError('');
                          setSelectedDoanId(d.MaDoan);
                        }}
                        className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Xem chi tiết
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'loans' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4 whitespace-nowrap">Số hộ chiếu</th>
                  <th className="py-3 px-4">Cán bộ</th>
                  <th className="py-3 px-4 whitespace-nowrap">Đoàn</th>
                  <th className="py-3 px-4 whitespace-nowrap">Ngày mượn</th>
                  <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {visibleLoans.map((loan) => {
                  const passport = db.HoChieuCongVu.find((p) => p.SoHoChieu === loan.SoHoChieu);
                  const doan = db.DoanCongTac.find((d) => d.MaDoan === loan.MaDoan);
                  const overdue = loan.NgayTra === null && doan ? daysUntil(doan.NgayVe) < 0 : false;
                  return (
                    <tr key={loan.MaMuon} className="hover:bg-[#FCF8F8]">
                      <td className="py-3 px-4 font-mono text-[12.5px] font-medium text-[#111827] whitespace-nowrap">
                        {loan.SoHoChieu}
                      </td>
                      <td className="py-3 px-4 text-[#111827] whitespace-nowrap">
                        {getCanBoName(passport?.MaCB || null)}
                      </td>
                      <td className="py-3 px-4 text-[12.5px] text-[#475569] max-w-[240px] truncate" title={doan?.TenDoan || ''}>
                        {doan?.TenDoan || '—'}
                      </td>
                      <td className="py-3 px-4 font-mono text-[12.5px] text-[#475569] tabular-nums whitespace-nowrap">
                        {formatDateVN(loan.NgayMuon)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {loan.NgayTra ? (
                          <StatusText label={`Đã trả · ${formatDateVN(loan.NgayTra)}`} tone="success" />
                        ) : overdue ? (
                          <StatusText
                            label={`Quá hạn · ${formatRemainingLabel(daysUntil(doan!.NgayVe))}`}
                            tone="danger"
                          />
                        ) : (
                          <StatusText label="Đang mượn" tone="warning" />
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedLoanId(loan.MaMuon)}
                            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Xem chi tiết
                          </button>
                          {loan.NgayTra === null && canManagePassports && (
                            <button
                              type="button"
                              onClick={() => returnPassport(loan.MaMuon, DEMO_TODAY)}
                              className="text-[12.5px] font-medium text-[#15803D] hover:underline cursor-pointer"
                            >
                              Trả hộ chiếu
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'passports' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4 whitespace-nowrap">Số hộ chiếu</th>
                  <th className="py-3 px-4">Cán bộ sở hữu</th>
                  <th className="py-3 px-4 whitespace-nowrap">Hạn hộ chiếu</th>
                  <th className="py-3 px-4 whitespace-nowrap">Tình trạng hạn</th>
                  <th className="py-3 px-4 whitespace-nowrap">Lưu giữ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {visiblePassports.map((p) => {
                  const activeLoan = getActiveLoanForPassport(p.SoHoChieu);
                  const dLeft = daysUntil(p.NgayHetHan);
                  return (
                    <tr key={p.SoHoChieu} className="hover:bg-[#FCF8F8]">
                      <td className="py-3 px-4 font-mono text-[12.5px] font-medium text-[#111827] whitespace-nowrap">
                        {p.SoHoChieu}
                      </td>
                      <td className="py-3 px-4 text-[#111827]">{getCanBoName(p.MaCB)}</td>
                      <td className="py-3 px-4 font-mono text-[12.5px] text-[#475569] tabular-nums whitespace-nowrap">
                        {formatDateVN(p.NgayHetHan)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {dLeft < 180 ? (
                          <StatusText
                            label={`Còn ${dLeft} ngày (< 6 tháng)`}
                            tone={dLeft < 0 ? 'danger' : 'warning'}
                          />
                        ) : (
                          <StatusText label="Đạt yêu cầu" tone="success" />
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {activeLoan ? (
                          <StatusText label={`Đang mượn (${activeLoan.MaDoan})`} tone="danger" />
                        ) : (
                          <StatusText label="Tại Phòng" tone="neutral" />
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedPassportNo(p.SoHoChieu)}
                            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Xem chi tiết
                          </button>
                          {canManagePassports && (
                            <button
                              type="button"
                              onClick={() => {
                                setRenewPassport(p);
                                setRenewDate(p.NgayHetHan);
                              }}
                              className="text-[12.5px] font-medium text-[#475569] hover:text-[#111827] hover:underline cursor-pointer"
                            >
                              {dLeft < 180 ? 'Gia hạn' : 'Cập nhật'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Borrow Passport */}
      <Modal
        open={borrowOpen}
        onClose={() => setBorrowOpen(false)}
        title="Ghi nhận mượn hộ chiếu công vụ"
      >
        <form onSubmit={handleBorrowSubmit} className="space-y-4">
          {borrowError && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]">
              {borrowError}
            </div>
          )}
          <div>
            <label htmlFor="br-hc" className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Hộ chiếu công vụ *
            </label>
            <select
              id="br-hc"
              value={borrowForm.SoHoChieu}
              onChange={(e) => {
                setBorrowError('');
                setBorrowForm((f) => ({ ...f, SoHoChieu: e.target.value }));
              }}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
            >
              {db.HoChieuCongVu.map((p) => {
                const active = getActiveLoanForPassport(p.SoHoChieu);
                return (
                  <option key={p.SoHoChieu} value={p.SoHoChieu}>
                    {p.SoHoChieu} — {getCanBoName(p.MaCB)}
                    {active ? ` [ĐANG MƯỢN - ${active.MaDoan}]` : ' [Sẵn sàng]'}
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label htmlFor="br-dn" className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Đoàn công tác *
            </label>
            <select
              id="br-dn"
              value={borrowForm.MaDoan}
              onChange={(e) => {
                setBorrowError('');
                setBorrowForm((f) => ({ ...f, MaDoan: e.target.value }));
              }}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
            >
              {db.DoanCongTac.map((d) => (
                <option key={d.MaDoan} value={d.MaDoan}>
                  {d.MaDoan} — {d.TenDoan}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="br-dt" className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Ngày mượn
            </label>
            <input
              id="br-dt"
              type="date"
              value={borrowForm.NgayMuon}
              onChange={(e) => setBorrowForm((f) => ({ ...f, NgayMuon: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
            />
          </div>

          {activeLoanWarning && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-[12.5px] text-[#B91C1C]">
              Hộ chiếu này đang có lượt mượn {activeLoanWarning.MaMuon} ({activeLoanWarning.MaDoan}) chưa trả.
            </div>
          )}
          {!activeLoanWarning && selectedPassportForLoan && !isOwnerInSelectedDelegation && (
            <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-[12.5px] text-[#B45309]">
              {getCanBoName(selectedPassportForLoan.MaCB)} chưa nằm trong danh sách đoàn {borrowForm.MaDoan}.
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setBorrowOpen(false)}
              className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] cursor-pointer"
            >
              Xác nhận cho mượn
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Add Missing Official Passport */}
      <Modal
        open={addPassportOpen}
        onClose={() => setAddPassportOpen(false)}
        title="Bổ sung hộ chiếu công vụ"
      >
        <form onSubmit={handleAddPassport} className="space-y-4">
          {passportError && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]">
              {passportError}
            </div>
          )}
          <div>
            <label htmlFor="pp-cb" className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Cán bộ sở hữu
            </label>
            <select
              id="pp-cb"
              value={passportForm.MaCB}
              onChange={(e) => setPassportForm((f) => ({ ...f, MaCB: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
            >
              {db.CanBo.map((cb) => (
                <option key={cb.MaCB} value={cb.MaCB}>
                  {cb.HoTen} — {getDonViName(cb.MaDonVi)}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pp-no" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Số hộ chiếu *
              </label>
              <input
                id="pp-no"
                required
                value={passportForm.SoHoChieu}
                onChange={(e) => setPassportForm((f) => ({ ...f, SoHoChieu: e.target.value }))}
                placeholder="Ví dụ: C0298114"
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] font-mono uppercase"
              />
            </div>
            <div>
              <label htmlFor="pp-exp" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Ngày hết hạn *
              </label>
              <input
                id="pp-exp"
                type="date"
                required
                value={passportForm.NgayHetHan}
                onChange={(e) => setPassportForm((f) => ({ ...f, NgayHetHan: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddPassportOpen(false)}
              className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
            >
              Lưu hộ chiếu
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Renew Passport */}
      <Modal
        open={Boolean(renewPassport)}
        onClose={() => setRenewPassport(null)}
        title={`Cập nhật hạn hộ chiếu ${renewPassport?.SoHoChieu || ''}`}
      >
        <form onSubmit={handleRenewPassport} className="space-y-4">
          <div>
            <label htmlFor="rn-date" className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Ngày hết hạn mới
            </label>
            <input
              id="rn-date"
              type="date"
              required
              value={renewDate}
              onChange={(e) => setRenewDate(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRenewPassport(null)}
              className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
            >
              Lưu hạn mới
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Create Delegation */}
      <Modal
        open={newDoanOpen}
        onClose={() => setNewDoanOpen(false)}
        title={canManage ? 'Tạo đoàn công tác mới' : 'Đề xuất đoàn công tác'}
      >
        <form onSubmit={handleCreateDoan} className="space-y-4">
          {newDoanError && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]">
              {newDoanError}
            </div>
          )}
          <div>
            <label htmlFor="dn-name" className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Tên / mục đích đoàn công tác *
            </label>
            <input
              id="dn-name"
              required
              placeholder="Ví dụ: Đoàn trao đổi hợp tác học thuật tại Nhật Bản"
              value={newDoanForm.TenDoan}
              onChange={(e) => setNewDoanForm((f) => ({ ...f, TenDoan: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="dn-type" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Loại đoàn
              </label>
              <select
                id="dn-type"
                value={newDoanForm.LoaiDoan}
                onChange={(e) =>
                  setNewDoanForm((f) => ({ ...f, LoaiDoan: e.target.value as 'Đoàn ra' | 'Đoàn vào' }))
                }
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
              >
                <option value="Đoàn ra">Đoàn ra</option>
                <option value="Đoàn vào">Đoàn vào</option>
              </select>
            </div>
            <div>
              <label htmlFor="dn-partner" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Đối tác làm việc
              </label>
              <select
                id="dn-partner"
                value={newDoanForm.MaDoiTac}
                onChange={(e) => setNewDoanForm((f) => ({ ...f, MaDoiTac: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
              >
                {db.DoiTac.map((d) => (
                  <option key={d.MaDoiTac} value={d.MaDoiTac}>
                    {d.TenDoiTac}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="dn-go" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Ngày đi *
              </label>
              <input
                id="dn-go"
                type="date"
                required
                value={newDoanForm.NgayDi}
                onChange={(e) => setNewDoanForm((f) => ({ ...f, NgayDi: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
              />
            </div>
            <div>
              <label htmlFor="dn-back" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Ngày về *
              </label>
              <input
                id="dn-back"
                type="date"
                required
                value={newDoanForm.NgayVe}
                onChange={(e) => setNewDoanForm((f) => ({ ...f, NgayVe: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
              />
            </div>
            <div>
              <label htmlFor="dn-budget" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Kinh phí (VNĐ)
              </label>
              <input
                id="dn-budget"
                type="number"
                min={0}
                value={newDoanForm.KinhPhi}
                onChange={(e) => setNewDoanForm((f) => ({ ...f, KinhPhi: Number(e.target.value) }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] font-mono"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="dn-unit" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Đơn vị chủ trì
              </label>
              <select
                id="dn-unit"
                disabled={policy.scopeMode === 'unit'}
                value={policy.scopeMode === 'unit' && currentStaff ? currentStaff.MaDonVi : newDoanForm.MaDonVi}
                onChange={(e) => setNewDoanForm((f) => ({ ...f, MaDonVi: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white disabled:bg-[#F1EDED]"
              >
                {db.DonVi.map((dv) => (
                  <option key={dv.MaDonVi} value={dv.MaDonVi}>
                    {dv.TenDonVi}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="dn-leader" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Trưởng đoàn
              </label>
              <select
                id="dn-leader"
                value={newDoanForm.leaderMaCB}
                onChange={(e) => setNewDoanForm((f) => ({ ...f, leaderMaCB: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
              >
                {db.CanBo.map((cb) => (
                  <option key={cb.MaCB} value={cb.MaCB}>
                    {cb.HoTen}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setNewDoanOpen(false)}
              className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
            >
              Lưu đoàn
            </button>
          </div>
        </form>
      </Modal>

      {/* Delegation Detail Drawer */}
      <Drawer
        open={Boolean(selectedDoan)}
        onClose={() => setSelectedDoanId(null)}
        title={selectedDoan?.TenDoan || ''}
        subtitle={
          selectedDoan
            ? `${selectedDoan.MaDoan} · ${selectedDoan.LoaiDoan} · ${formatDateVN(
                selectedDoan.NgayDi
              )} – ${formatDateVN(selectedDoan.NgayVe)} · ${formatVND(selectedDoan.KinhPhi)}`
            : ''
        }
      >
        {selectedDoan && (() => {
          const members = db.DoanCongTac_CanBo.filter((m) => m.MaDoan === selectedDoan.MaDoan);
          return (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-4">
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Trạng thái đoàn</div>
                  <StatusText
                    label={selectedDoan.TrangThai}
                    tone={delegationTone(selectedDoan.TrangThai)}
                    className="mt-0.5"
                  />
                </div>
                {canManage && (
                  <select
                    aria-label="Cập nhật trạng thái đoàn"
                    value={selectedDoan.TrangThai}
                    onChange={(e) =>
                      updateDoanCongTac(selectedDoan.MaDoan, {
                        TrangThai: e.target.value as TrangThaiDoan,
                      })
                    }
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-[13px] cursor-pointer"
                  >
                    <option value="Đề xuất">Đề xuất</option>
                    <option value="Đã phê duyệt">Đã phê duyệt</option>
                    <option value="Đang diễn ra">Đang diễn ra</option>
                    <option value="Đã hoàn thành">Đã hoàn thành</option>
                  </select>
                )}
              </div>

              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">
                  Thành viên đoàn ({members.length})
                </h3>
                <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
                  {members.map((m) => {
                    const passport = db.HoChieuCongVu.find((p) => p.MaCB === m.MaCB);
                    const daysAfterTrip = passport
                      ? daysUntil(passport.NgayHetHan, selectedDoan.NgayVe)
                      : null;
                    const activeLoan = passport
                      ? getActiveLoanForPassport(passport.SoHoChieu)
                      : undefined;

                    return (
                      <div key={m.MaCB} className="py-3 flex items-start justify-between gap-4">
                        <div>
                          <div className="text-[13.5px] font-medium text-[#111827]">
                            {getCanBoName(m.MaCB)}
                          </div>
                          <div className="text-[12px] text-[#64748B]">
                            {m.VaiTro} ·{' '}
                            {passport
                              ? `Hộ chiếu ${passport.SoHoChieu} (hạn ${formatDateVN(
                                  passport.NgayHetHan
                                )})`
                              : 'Chưa có hộ chiếu công vụ'}
                          </div>
                          {daysAfterTrip !== null && daysAfterTrip < 180 && (
                            <div className="mt-1 text-[12px] text-[#B45309] font-medium">
                              Hộ chiếu còn dưới 6 tháng sau ngày về ({daysAfterTrip} ngày).
                            </div>
                          )}
                        </div>
                        <div className="shrink-0 text-right">
                          {activeLoan ? (
                            <StatusText label={`Đang mượn (${activeLoan.MaDoan})`} tone="danger" />
                          ) : passport && canManagePassports ? (
                            <button
                              type="button"
                              onClick={() => {
                                setBorrowForm({
                                  SoHoChieu: passport.SoHoChieu,
                                  MaDoan: selectedDoan.MaDoan,
                                  NgayMuon: DEMO_TODAY,
                                });
                                setSelectedDoanId(null);
                                setBorrowError('');
                                setBorrowOpen(true);
                              }}
                              className="text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                            >
                              Cho mượn
                            </button>
                          ) : !passport && canManagePassports ? (
                            <button
                              type="button"
                              onClick={() => {
                                setPassportError('');
                                setPassportForm({
                                  SoHoChieu: '',
                                  MaCB: m.MaCB,
                                  NgayHetHan: '2031-12-31',
                                });
                                setAddPassportOpen(true);
                              }}
                              className="text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                            >
                              Bổ sung hộ chiếu
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {canManage && (
                <div className="space-y-2.5">
                  <h4 className="text-[13px] font-semibold text-[#111827]">Thêm cán bộ vào đoàn</h4>
                  {memberError && <p className="text-[12.5px] text-[#B91C1C]">{memberError}</p>}
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={addMemberCB}
                      onChange={(e) => setAddMemberCB(e.target.value)}
                      className="flex-1 min-w-[180px] rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-[13px] bg-white"
                    >
                      {db.CanBo.map((cb) => (
                        <option key={cb.MaCB} value={cb.MaCB}>
                          {cb.HoTen}
                        </option>
                      ))}
                    </select>
                    <select
                      value={addMemberRole}
                      onChange={(e) =>
                        setAddMemberRole(
                          e.target.value as 'Trưởng đoàn' | 'Thành viên' | 'Thư ký đoàn'
                        )
                      }
                      className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-[13px] bg-white"
                    >
                      <option value="Thành viên">Thành viên</option>
                      <option value="Thư ký đoàn">Thư ký đoàn</option>
                      <option value="Trưởng đoàn">Trưởng đoàn</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleAddMemberToSelected}
                      className="rounded-lg bg-[#B81D24] px-3.5 py-1.5 text-[13px] font-medium text-white cursor-pointer"
                    >
                      Thêm
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </Drawer>

      {/* Loan Detail Drawer */}
      <Drawer
        open={Boolean(selectedLoan)}
        onClose={() => setSelectedLoanId(null)}
        title={selectedLoan ? `Lượt mượn ${selectedLoan.MaMuon}` : ''}
        subtitle={selectedLoan ? `Hộ chiếu ${selectedLoan.SoHoChieu}` : ''}
      >
        {selectedLoan && (() => {
          const passport = db.HoChieuCongVu.find((p) => p.SoHoChieu === selectedLoan.SoHoChieu);
          const doan = db.DoanCongTac.find((d) => d.MaDoan === selectedLoan.MaDoan);
          return (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-4 text-[13px]">
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Cán bộ sở hữu</div>
                  <div className="font-medium text-[#111827] mt-0.5">
                    {getCanBoName(passport?.MaCB || null)}
                  </div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Đoàn công tác</div>
                  <div className="font-mono text-[#111827] mt-0.5">{selectedLoan.MaDoan}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Ngày mượn</div>
                  <div className="font-mono text-[#111827] mt-0.5">{formatDateVN(selectedLoan.NgayMuon)}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Ngày trả</div>
                  <div className="font-mono text-[#111827] mt-0.5">
                    {selectedLoan.NgayTra ? formatDateVN(selectedLoan.NgayTra) : 'Chưa trả'}
                  </div>
                </div>
              </div>
              {doan && (
                <div className="text-[13px] text-[#334155]">
                  <span className="font-medium text-[#111827]">{doan.TenDoan}</span> · Thời gian đoàn:{' '}
                  {formatDateVN(doan.NgayDi)} – {formatDateVN(doan.NgayVe)}
                </div>
              )}
              {selectedLoan.NgayTra === null && canManagePassports && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      returnPassport(selectedLoan.MaMuon, DEMO_TODAY);
                    }}
                    className="rounded-lg bg-[#15803D] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
                  >
                    Ghi nhận trả hôm nay
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </Drawer>

      {/* Passport Detail Drawer */}
      <Drawer
        open={Boolean(selectedPassport)}
        onClose={() => setSelectedPassportNo(null)}
        title={selectedPassport ? `Hộ chiếu ${selectedPassport.SoHoChieu}` : ''}
        subtitle={selectedPassport ? getCanBoName(selectedPassport.MaCB) : ''}
      >
        {selectedPassport && (() => {
          const loans = db.MuonHoChieu.filter((m) => m.SoHoChieu === selectedPassport.SoHoChieu);
          return (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-4">
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Ngày hết hạn</div>
                  <div className="font-mono text-base font-semibold text-[#111827]">
                    {formatDateVN(selectedPassport.NgayHetHan)}
                  </div>
                </div>
                {canManagePassports && (
                  <button
                    type="button"
                    onClick={() => {
                      setRenewPassport(selectedPassport);
                      setRenewDate(selectedPassport.NgayHetHan);
                    }}
                    className="rounded-lg border border-[#B81D24]/30 bg-[#FDF2F2] px-3 py-1.5 text-[12.5px] font-medium text-[#B81D24] cursor-pointer"
                  >
                    Gia hạn / Cập nhật
                  </button>
                )}
              </div>

              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">
                  Lịch sử mượn trả ({loans.length})
                </h3>
                {loans.length === 0 ? (
                  <p className="text-[13px] text-[#64748B]">Chưa có lượt mượn nào.</p>
                ) : (
                  <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
                    {loans.map((l) => (
                      <div key={l.MaMuon} className="py-2.5 flex items-center justify-between text-[13px]">
                        <div>
                          <div className="font-mono font-medium text-[#111827]">{l.MaMuon} · {l.MaDoan}</div>
                          <div className="text-[12px] text-[#64748B]">
                            Mượn {formatDateVN(l.NgayMuon)} · Trả {l.NgayTra ? formatDateVN(l.NgayTra) : 'Chưa trả'}
                          </div>
                        </div>
                        <StatusText label={l.NgayTra ? 'Đã trả' : 'Đang mượn'} tone={l.NgayTra ? 'success' : 'warning'} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </Drawer>
    </div>
  );
};
