import React, { useEffect, useMemo, useState } from 'react';
import { Download, Eye, PencilLine, Plus, Search } from 'lucide-react';
import { useFtuData } from '../context/FtuDataContext';
import { getRolePolicy } from '../config/roleAccess';
import { DoiTac, ThoaThuan, TrangThaiThoaThuan } from '../types/erd';
import {
  computeEffectiveAgreementStatus,
  daysUntil,
  exportToCsv,
  formatDateVN,
  formatRemainingLabel,
} from '../utils/dateAndCsv';
import { Modal, Drawer } from '../components/Modal';
import { StatusText, agreementTone } from '../components/StatusText';

export const PartnersView: React.FC = () => {
  const {
    db,
    pendingNav,
    clearPendingNav,
    addDoiTac,
    updateDoiTac,
    addThoaThuan,
    updateThoaThuan,
    getCanBoName,
    getDonViName,
    getDoiTacName,
    currentRole,
    currentStaff,
    pushToast,
    language,
  } = useFtuData();
  const policy = getRolePolicy(currentRole);

  const [tab, setTab] = useState<'partners' | 'agreements'>('partners');
  const [search, setSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [agreementFilter, setAgreementFilter] = useState('ALL');

  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState<DoiTac | null>(null);
  const [agreementModalOpen, setAgreementModalOpen] = useState(false);
  const [editingAgreement, setEditingAgreement] = useState<ThoaThuan | null>(null);

  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
  const [selectedAgreementId, setSelectedAgreementId] = useState<string | null>(null);

  const selectedPartner = useMemo(
    () => (selectedPartnerId ? db.DoiTac.find((d) => d.MaDoiTac === selectedPartnerId) || null : null),
    [selectedPartnerId, db.DoiTac]
  );
  const selectedAgreement = useMemo(
    () => (selectedAgreementId ? db.ThoaThuan.find((t) => t.MaTT === selectedAgreementId) || null : null),
    [selectedAgreementId, db.ThoaThuan]
  );

  const [pForm, setPForm] = useState({
    TenDoiTac: '',
    QuocGia: '',
    LoaiDoiTac: 'Đại học' as DoiTac['LoaiDoiTac'],
    EmailLienHe: '',
  });
  const [pError, setPError] = useState('');

  const [aForm, setAForm] = useState({
    MaDoiTac: db.DoiTac[0]?.MaDoiTac || '',
    Loai: 'MOU' as 'MOU' | 'MOA',
    NgayKy: '2026-12-26',
    NgayHetHan: '2030-12-26',
    TrangThai: 'Còn hiệu lực' as TrangThaiThoaThuan,
    MaCB: 'P-106',
    donViIds: ['DV-1'] as string[],
  });
  const [aError, setAError] = useState('');

  useEffect(() => {
    if (pendingNav?.screen === 'partners' && pendingNav.tab === 'agreements') {
      setTab('agreements');
      clearPendingNav();
    }
  }, [pendingNav, clearPendingNav]);

  const canEdit = policy.canManagePartners;

  const scopedAgreementsBase = useMemo(() => {
    if (policy.scopeMode === 'unit' && currentStaff) {
      return db.ThoaThuan.filter((t) =>
        db.ThoaThuan_DonVi.some((td) => td.MaTT === t.MaTT && td.MaDonVi === currentStaff.MaDonVi)
      );
    }
    return db.ThoaThuan;
  }, [db.ThoaThuan, db.ThoaThuan_DonVi, policy.scopeMode, currentStaff]);

  const scopedPartnersBase = useMemo(() => {
    if (policy.scopeMode === 'unit' && currentStaff) {
      const partnerIds = new Set(scopedAgreementsBase.map((t) => t.MaDoiTac));
      return db.DoiTac.filter((d) => partnerIds.has(d.MaDoiTac));
    }
    return db.DoiTac;
  }, [db.DoiTac, scopedAgreementsBase, policy.scopeMode, currentStaff]);

  const countries = useMemo(
    () => Array.from(new Set(scopedPartnersBase.map((d) => d.QuocGia))).sort(),
    [scopedPartnersBase]
  );

  const filteredPartners = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedPartnersBase.filter((d) => {
      if (countryFilter !== 'ALL' && d.QuocGia !== countryFilter) return false;
      if (!q) return true;
      return (
        d.MaDoiTac.toLowerCase().includes(q) ||
        d.TenDoiTac.toLowerCase().includes(q) ||
        d.QuocGia.toLowerCase().includes(q) ||
        d.EmailLienHe.toLowerCase().includes(q)
      );
    });
  }, [scopedPartnersBase, search, countryFilter]);

  const enrichedAgreements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedAgreementsBase
      .map((t) => {
        const effStatus = computeEffectiveAgreementStatus(t.NgayHetHan, t.TrangThai);
        const remaining = daysUntil(t.NgayHetHan);
        const units = db.ThoaThuan_DonVi.filter((td) => td.MaTT === t.MaTT).map((td) => td.MaDonVi);
        return { ...t, effStatus, remaining, units };
      })
      .filter((t) => {
        if (agreementFilter !== 'ALL' && t.effStatus !== agreementFilter) return false;
        if (!q) return true;
        return (
          t.MaTT.toLowerCase().includes(q) ||
          getDoiTacName(t.MaDoiTac).toLowerCase().includes(q) ||
          t.Loai.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.remaining - b.remaining);
  }, [scopedAgreementsBase, db.ThoaThuan_DonVi, search, agreementFilter, getDoiTacName]);

  const alertCounts = useMemo(() => {
    let expiring = 0;
    let expired = 0;
    scopedAgreementsBase.forEach((t) => {
      const eff = computeEffectiveAgreementStatus(t.NgayHetHan, t.TrangThai);
      if (eff === 'Sắp hết hạn') expiring++;
      if (eff === 'Hết hạn') expired++;
    });
    return { expiring, expired };
  }, [scopedAgreementsBase]);

  const openAddPartner = () => {
    setEditingPartner(null);
    setPError('');
    setPForm({ TenDoiTac: '', QuocGia: '', LoaiDoiTac: 'Đại học', EmailLienHe: '' });
    setPartnerModalOpen(true);
  };

  const openEditPartner = (d: DoiTac) => {
    setEditingPartner(d);
    setPError('');
    setPForm({
      TenDoiTac: d.TenDoiTac,
      QuocGia: d.QuocGia,
      LoaiDoiTac: d.LoaiDoiTac,
      EmailLienHe: d.EmailLienHe,
    });
    setPartnerModalOpen(true);
  };

  const openAddAgreement = () => {
    setEditingAgreement(null);
    setAError('');
    setAForm({
      MaDoiTac: db.DoiTac[0]?.MaDoiTac || '',
      Loai: 'MOU',
      NgayKy: '2026-12-26',
      NgayHetHan: '2030-12-26',
      TrangThai: 'Còn hiệu lực',
      MaCB: 'P-106',
      donViIds: ['DV-1'],
    });
    setAgreementModalOpen(true);
  };

  const openEditAgreement = (t: ThoaThuan) => {
    setEditingAgreement(t);
    setAError('');
    const currentUnits = db.ThoaThuan_DonVi.filter((u) => u.MaTT === t.MaTT).map((u) => u.MaDonVi);
    setAForm({
      MaDoiTac: t.MaDoiTac,
      Loai: t.Loai,
      NgayKy: t.NgayKy,
      NgayHetHan: t.NgayHetHan,
      TrangThai: t.TrangThai,
      MaCB: t.MaCB,
      donViIds: currentUnits,
    });
    setAgreementModalOpen(true);
  };

  const handleSavePartner = (e: React.FormEvent) => {
    e.preventDefault();
    const res = editingPartner
      ? updateDoiTac(editingPartner.MaDoiTac, pForm)
      : addDoiTac(pForm);
    if (!res.ok) {
      setPError(res.error || 'Không thể lưu đối tác.');
      return;
    }
    setPartnerModalOpen(false);
  };

  const handleSaveAgreement = (e: React.FormEvent) => {
    e.preventDefault();
    const res = editingAgreement
      ? updateThoaThuan(
          editingAgreement.MaTT,
          {
            MaDoiTac: aForm.MaDoiTac,
            Loai: aForm.Loai,
            NgayKy: aForm.NgayKy,
            NgayHetHan: aForm.NgayHetHan,
            MaCB: aForm.MaCB,
            TrangThai: aForm.TrangThai,
          },
          aForm.donViIds
        )
      : addThoaThuan(
          {
            MaDoiTac: aForm.MaDoiTac,
            Loai: aForm.Loai,
            NgayKy: aForm.NgayKy,
            NgayHetHan: aForm.NgayHetHan,
            TrangThai: aForm.TrangThai,
            MaCB: aForm.MaCB,
          },
          aForm.donViIds
        );
    if (!res.ok) {
      setAError(res.error || 'Không thể lưu thỏa thuận.');
      return;
    }
    setAgreementModalOpen(false);
  };

  const toggleUnit = (maDV: string) => {
    setAForm((prev) => ({
      ...prev,
      donViIds: prev.donViIds.includes(maDV)
        ? prev.donViIds.filter((id) => id !== maDV)
        : [...prev.donViIds, maDV],
    }));
  };

  const handleExport = () => {
    if (tab === 'partners') {
      exportToCsv(
        'danh-sach-doi-tac-ftu.csv',
        ['Mã đối tác', 'Tên đối tác', 'Quốc gia', 'Loại đối tác', 'Email liên hệ'],
        filteredPartners.map((p) => [p.MaDoiTac, p.TenDoiTac, p.QuocGia, p.LoaiDoiTac, p.EmailLienHe])
      );
    } else {
      exportToCsv(
        'danh-sach-thoa-thuan-ftu.csv',
        ['Mã thỏa thuận', 'Đối tác', 'Loại', 'Ngày ký', 'Ngày hết hạn', 'Trạng thái', 'Cán bộ phụ trách'],
        enrichedAgreements.map((t) => [
          t.MaTT,
          getDoiTacName(t.MaDoiTac),
          t.Loai,
          formatDateVN(t.NgayKy),
          formatDateVN(t.NgayHetHan),
          t.effStatus,
          getCanBoName(t.MaCB),
        ])
      );
    }
    pushToast('success', 'Đã xuất danh sách ra tệp CSV.');
  };

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1F2428] uppercase">
            {language === 'en' ? 'Partners & Agreements' : 'Đối tác và thỏa thuận'}
          </h2>
          <p className="mt-1 text-[13.5px] text-[#475569] tabular-nums">
            {scopedPartnersBase.length} đối tác · {scopedAgreementsBase.length} thỏa thuận MOU/MOA
            {alertCounts.expiring > 0 && (
              <>
                {' · '}
                <span className="text-[#B45309] font-medium">
                  {alertCounts.expiring} sắp hết hạn
                </span>
              </>
            )}
            {alertCounts.expired > 0 && (
              <>
                {' · '}
                <span className="text-[#B91C1C] font-medium">{alertCounts.expired} đã hết hạn</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2E2] bg-white px-3.5 py-2 text-[13px] font-medium text-[#111827] hover:bg-[#FDF2F2] hover:text-[#B81D24] whitespace-nowrap cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Xuất CSV
          </button>
          {canEdit && (
            <>
              <button
                type="button"
                onClick={openAddAgreement}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#B81D24]/30 bg-[#FDF2F2] px-3.5 py-2 text-[13px] font-medium text-[#B81D24] hover:bg-[#F9DFE0] whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Thêm thỏa thuận
              </button>
              <button
                type="button"
                onClick={openAddPartner}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#B81D24] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Thêm đối tác
              </button>
            </>
          )}
        </div>
      </div>

      {/* Controls bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-lg bg-[#F1EDED] p-1 self-start">
          <button
            type="button"
            onClick={() => setTab('partners')}
            className={`px-3.5 py-1.5 text-[13px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'partners'
                ? 'bg-white text-[#B81D24] shadow-xs'
                : 'text-[#475569] hover:text-[#111827]'
            }`}
          >
            Đối tác ({scopedPartnersBase.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('agreements')}
            className={`px-3.5 py-1.5 text-[13px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'agreements'
                ? 'bg-white text-[#B81D24] shadow-xs'
                : 'text-[#475569] hover:text-[#111827]'
            }`}
          >
            Thỏa thuận MOU / MOA ({scopedAgreementsBase.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tab === 'partners' ? 'Tìm tên, mã, quốc gia...' : 'Tìm mã thỏa thuận, đối tác...'}
              className="w-60 sm:w-64 rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 py-1.5 text-[13px] text-[#111827] placeholder:text-[#94A3B8]"
            />
          </div>

          {tab === 'partners' ? (
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-[13px] text-[#111827] cursor-pointer"
              aria-label="Lọc theo quốc gia"
            >
              <option value="ALL">Tất cả quốc gia</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          ) : (
            <select
              value={agreementFilter}
              onChange={(e) => setAgreementFilter(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-[13px] text-[#111827] cursor-pointer"
              aria-label="Lọc trạng thái thỏa thuận"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="Còn hiệu lực">Còn hiệu lực</option>
              <option value="Sắp hết hạn">Sắp hết hạn</option>
              <option value="Hết hạn">Hết hạn</option>
              <option value="Đang đàm phán">Đang đàm phán</option>
            </select>
          )}
        </div>
      </div>

      {/* Data table */}
      <div className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
        {tab === 'partners' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">Tên đối tác</th>
                  <th className="py-3 px-4 whitespace-nowrap">Quốc gia</th>
                  <th className="py-3 px-4 whitespace-nowrap">Loại hình</th>
                  <th className="py-3 px-4 whitespace-nowrap">Email liên hệ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Hiệu lực</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {filteredPartners.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#64748B]">
                      Không tìm thấy đối tác phù hợp.
                    </td>
                  </tr>
                ) : (
                  filteredPartners.map((partner) => {
                    const pAgreements = db.ThoaThuan.filter((t) => t.MaDoiTac === partner.MaDoiTac);
                    const sortedAgreements = [...pAgreements].sort(
                      (a, b) => daysUntil(b.NgayHetHan) - daysUntil(a.NgayHetHan)
                    );
                    const latest = sortedAgreements[0];
                    const latestEff = latest
                      ? computeEffectiveAgreementStatus(latest.NgayHetHan, latest.TrangThai)
                      : null;

                    return (
                      <tr key={partner.MaDoiTac} className="hover:bg-[#FCF8F8] transition-colors">
                        <td className="py-3 px-4 font-medium text-[#111827]">
                          {partner.TenDoiTac}
                        </td>
                        <td className="py-3 px-4 text-[#334155] whitespace-nowrap">{partner.QuocGia}</td>
                        <td className="py-3 px-4 text-[#475569] whitespace-nowrap">{partner.LoaiDoiTac}</td>
                        <td className="py-3 px-4 text-[12.5px] whitespace-nowrap">
                          {partner.EmailLienHe ? (
                            <span className="font-mono text-[#475569]">{partner.EmailLienHe}</span>
                          ) : canEdit ? (
                            <button
                              type="button"
                              onClick={() => openEditPartner(partner)}
                              className="inline-flex items-center gap-1 text-[#B81D24] font-medium hover:underline cursor-pointer"
                            >
                              <PencilLine className="h-3.5 w-3.5" />
                              Bổ sung email
                            </button>
                          ) : (
                            <span className="text-[#94A3B8]">Thiếu email</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {latestEff ? (
                            <StatusText label={latestEff} tone={agreementTone(latestEff)} />
                          ) : (
                            <span className="text-[12.5px] text-[#94A3B8]">Chưa ký</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setSelectedPartnerId(partner.MaDoiTac)}
                              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Xem chi tiết
                            </button>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => openEditPartner(partner)}
                                className="text-[12.5px] font-medium text-[#475569] hover:text-[#111827] hover:underline cursor-pointer"
                              >
                                Bổ sung
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">Đối tác</th>
                  <th className="py-3 px-4 whitespace-nowrap">Loại</th>
                  <th className="py-3 px-4 whitespace-nowrap">Đơn vị phối hợp</th>
                  <th className="py-3 px-4 whitespace-nowrap">Hết hạn</th>
                  <th className="py-3 px-4 whitespace-nowrap">Cảnh báo hạn</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {enrichedAgreements.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#64748B]">
                      Không tìm thấy thỏa thuận phù hợp bộ lọc.
                    </td>
                  </tr>
                ) : (
                  enrichedAgreements.map((tt) => (
                    <tr key={tt.MaTT} className="hover:bg-[#FCF8F8] transition-colors">
                      <td className="py-3 px-4 font-medium text-[#111827]">
                        {getDoiTacName(tt.MaDoiTac)}
                      </td>
                      <td className="py-3 px-4 font-mono text-[12.5px] text-[#475569] whitespace-nowrap">
                        {tt.Loai}
                      </td>
                      <td className="py-3 px-4 text-[12.5px] text-[#475569]">
                        {tt.units.length > 0 ? (
                          tt.units.join(', ')
                        ) : canEdit ? (
                          <button
                            type="button"
                            onClick={() => openEditAgreement(tt)}
                            className="text-[#B81D24] font-medium hover:underline cursor-pointer"
                          >
                            Bổ sung đơn vị
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-[12.5px] text-[#111827] tabular-nums whitespace-nowrap">
                        {formatDateVN(tt.NgayHetHan)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusText
                          label={`${tt.effStatus} · ${formatRemainingLabel(tt.remaining)}`}
                          tone={agreementTone(tt.effStatus)}
                        />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedAgreementId(tt.MaTT)}
                            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Xem chi tiết
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEditAgreement(tt)}
                              className="text-[12.5px] font-medium text-[#475569] hover:text-[#111827] hover:underline cursor-pointer"
                            >
                              {tt.effStatus !== 'Còn hiệu lực' ? 'Gia hạn' : 'Cập nhật'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Partner Modal */}
      <Modal
        open={partnerModalOpen}
        onClose={() => setPartnerModalOpen(false)}
        title={editingPartner ? `Cập nhật đối tác ${editingPartner.MaDoiTac}` : 'Thêm đối tác quốc tế mới'}
      >
        <form onSubmit={handleSavePartner} className="space-y-4">
          {pError && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]">
              {pError}
            </div>
          )}
          <div>
            <label htmlFor="p-name" className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Tên đối tác *
            </label>
            <input
              id="p-name"
              required
              value={pForm.TenDoiTac}
              onChange={(e) => setPForm((p) => ({ ...p, TenDoiTac: e.target.value }))}
              placeholder="Ví dụ: University of Melbourne"
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="p-country" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Quốc gia *
              </label>
              <input
                id="p-country"
                required
                value={pForm.QuocGia}
                onChange={(e) => setPForm((p) => ({ ...p, QuocGia: e.target.value }))}
                placeholder="Ví dụ: Úc"
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
              />
            </div>
            <div>
              <label htmlFor="p-type" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Loại đối tác
              </label>
              <select
                id="p-type"
                value={pForm.LoaiDoiTac}
                onChange={(e) =>
                  setPForm((p) => ({ ...p, LoaiDoiTac: e.target.value as DoiTac['LoaiDoiTac'] }))
                }
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
              >
                <option value="Đại học">Đại học</option>
                <option value="Tổ chức quốc tế">Tổ chức quốc tế</option>
                <option value="Doanh nghiệp">Doanh nghiệp</option>
                <option value="Viện nghiên cứu">Viện nghiên cứu</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="p-email" className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Email liên hệ
            </label>
            <input
              id="p-email"
              type="email"
              value={pForm.EmailLienHe}
              onChange={(e) => setPForm((p) => ({ ...p, EmailLienHe: e.target.value }))}
              placeholder="international@partner.edu"
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPartnerModalOpen(false)}
              className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] font-medium text-[#475569] hover:bg-[#F8F6F6] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] cursor-pointer"
            >
              Lưu đối tác
            </button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Agreement Modal */}
      <Modal
        open={agreementModalOpen}
        onClose={() => setAgreementModalOpen(false)}
        title={
          editingAgreement
            ? `Cập nhật / gia hạn ${editingAgreement.MaTT}`
            : 'Thêm thỏa thuận MOU / MOA'
        }
      >
        <form onSubmit={handleSaveAgreement} className="space-y-4">
          {aError && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]">
              {aError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="a-partner" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Đối tác *
              </label>
              <select
                id="a-partner"
                value={aForm.MaDoiTac}
                onChange={(e) => setAForm((a) => ({ ...a, MaDoiTac: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
              >
                {db.DoiTac.map((d) => (
                  <option key={d.MaDoiTac} value={d.MaDoiTac}>
                    {d.MaDoiTac} — {d.TenDoiTac}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="a-type" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Loại
              </label>
              <select
                id="a-type"
                value={aForm.Loai}
                onChange={(e) => setAForm((a) => ({ ...a, Loai: e.target.value as 'MOU' | 'MOA' }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
              >
                <option value="MOU">MOU</option>
                <option value="MOA">MOA</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="a-sign" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Ngày ký *
              </label>
              <input
                id="a-sign"
                type="date"
                required
                value={aForm.NgayKy}
                onChange={(e) => setAForm((a) => ({ ...a, NgayKy: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
              />
            </div>
            <div>
              <label htmlFor="a-exp" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Ngày hết hạn *
              </label>
              <input
                id="a-exp"
                type="date"
                required
                value={aForm.NgayHetHan}
                onChange={(e) => setAForm((a) => ({ ...a, NgayHetHan: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="a-cb" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Cán bộ phụ trách
              </label>
              <select
                id="a-cb"
                value={aForm.MaCB}
                onChange={(e) => setAForm((a) => ({ ...a, MaCB: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
              >
                {db.CanBo.map((cb) => (
                  <option key={cb.MaCB} value={cb.MaCB}>
                    {cb.HoTen} — {cb.ChucVu}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="a-status" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Trạng thái ký kết
              </label>
              <select
                id="a-status"
                value={aForm.TrangThai}
                onChange={(e) =>
                  setAForm((a) => ({ ...a, TrangThai: e.target.value as TrangThaiThoaThuan }))
                }
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
              >
                <option value="Còn hiệu lực">Tự động theo hạn</option>
                <option value="Đang đàm phán">Đang đàm phán</option>
              </select>
            </div>
          </div>

          <div>
            <div className="text-[12.5px] font-medium text-[#334155] mb-1.5">
              Đơn vị phối hợp
            </div>
            <div className="flex flex-wrap gap-2">
              {db.DonVi.map((dv) => {
                const checked = aForm.donViIds.includes(dv.MaDonVi);
                return (
                  <button
                    key={dv.MaDonVi}
                    type="button"
                    onClick={() => toggleUnit(dv.MaDonVi)}
                    className={`rounded-md px-2.5 py-1 text-[12px] font-medium border transition-colors cursor-pointer ${
                      checked
                        ? 'border-[#B81D24] bg-[#FDF2F2] text-[#B81D24]'
                        : 'border-[#E6E2E2] bg-white text-[#475569] hover:bg-[#F8F6F6]'
                    }`}
                  >
                    {dv.MaDonVi}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAgreementModalOpen(false)}
              className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] font-medium text-[#475569] hover:bg-[#F8F6F6] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] cursor-pointer"
            >
              Lưu thỏa thuận
            </button>
          </div>
        </form>
      </Modal>

      {/* Partner Detail Drawer */}
      <Drawer
        open={Boolean(selectedPartner)}
        onClose={() => setSelectedPartnerId(null)}
        title={selectedPartner?.TenDoiTac || ''}
        subtitle={
          selectedPartner
            ? `${selectedPartner.MaDoiTac} · ${selectedPartner.QuocGia} · ${selectedPartner.LoaiDoiTac}`
            : ''
        }
      >
        {selectedPartner && (() => {
          const pAgreements = db.ThoaThuan.filter((t) => t.MaDoiTac === selectedPartner.MaDoiTac);
          const pAgreementIds = new Set(pAgreements.map((t) => t.MaTT));
          const pPrograms = db.ChuongTrinh.filter((c) => pAgreementIds.has(c.MaTT));
          const pCourses = db.HocPhanTuongDuong.filter((h) => h.MaDoiTac === selectedPartner.MaDoiTac);
          const pDelegations = db.DoanCongTac.filter((d) => d.MaDoiTac === selectedPartner.MaDoiTac);
          const pProjects = db.DuAn.filter((da) =>
            db.DuAn_DoiTac.some((l) => l.MaDA === da.MaDA && l.MaDoiTac === selectedPartner.MaDoiTac)
          );

          return (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-4">
                <div>
                  <div className="text-[12px] text-[#64748B]">Email liên hệ</div>
                  <div className="text-[13.5px] font-mono text-[#111827] mt-0.5">
                    {selectedPartner.EmailLienHe || 'Chưa cập nhật'}
                  </div>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => openEditPartner(selectedPartner)}
                    className="rounded-lg border border-[#B81D24]/30 bg-[#FDF2F2] px-3 py-1.5 text-[12.5px] font-medium text-[#B81D24] hover:bg-[#F9DFE0] whitespace-nowrap cursor-pointer"
                  >
                    Bổ sung / Sửa thông tin
                  </button>
                )}
              </div>

              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">
                  Thỏa thuận đã ký ({pAgreements.length})
                </h3>
                {pAgreements.length === 0 ? (
                  <p className="text-[13px] text-[#64748B]">Chưa có thỏa thuận MOU/MOA.</p>
                ) : (
                  <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
                    {pAgreements.map((t) => {
                      const eff = computeEffectiveAgreementStatus(t.NgayHetHan, t.TrangThai);
                      const units = db.ThoaThuan_DonVi.filter((u) => u.MaTT === t.MaTT).map((u) =>
                        getDonViName(u.MaDonVi)
                      );
                      return (
                        <div key={t.MaTT} className="py-3 flex items-start justify-between gap-4">
                          <div>
                            <div className="text-[13.5px] font-medium text-[#111827]">
                              <span className="font-mono">{t.MaTT}</span> · {t.Loai}
                            </div>
                            <div className="text-[12px] text-[#64748B] mt-0.5">
                              {formatDateVN(t.NgayKy)} – {formatDateVN(t.NgayHetHan)} · {getCanBoName(t.MaCB)}
                            </div>
                            {units.length > 0 && (
                              <div className="text-[12px] text-[#475569] mt-0.5">
                                Đơn vị: {units.join(', ')}
                              </div>
                            )}
                          </div>
                          <div className="text-right shrink-0 space-y-1">
                            <StatusText label={eff} tone={agreementTone(eff)} />
                            {canEdit && (
                              <div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedPartnerId(null);
                                    openEditAgreement(t);
                                  }}
                                  className="text-[12px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                                >
                                  Gia hạn / sửa
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">
                  Chương trình liên kết ({pPrograms.length})
                </h3>
                {pPrograms.length === 0 ? (
                  <p className="text-[13px] text-[#64748B]">Chưa có chương trình trao đổi.</p>
                ) : (
                  <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
                    {pPrograms.map((c) => (
                      <div key={c.MaCT} className="py-2.5">
                        <div className="text-[13.5px] font-medium text-[#111827]">{c.TenCT}</div>
                        <div className="text-[12px] text-[#64748B] mt-0.5">
                          <span className="font-mono">{c.MaCT}</span> · {c.HocKy} · Chỉ tiêu {c.ChiTieu} · Hạn {formatDateVN(c.HanNop)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">
                  Học phần tương đương ({pCourses.length})
                </h3>
                {pCourses.length === 0 ? (
                  <p className="text-[13px] text-[#64748B]">Chưa khai báo học phần tương đương.</p>
                ) : (
                  <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
                    {pCourses.map((c) => {
                      const hp = db.HocPhan.find((h) => h.MaHP === c.MaHP);
                      return (
                        <div key={c.MaTD} className="py-2.5 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-[13px] font-medium text-[#111827]">{c.TenHPDoiTac}</div>
                            <div className="text-[12px] text-[#64748B]">
                              FTU: {c.MaHP} — {hp?.TenHP} ({hp?.SoTinChi} TC)
                            </div>
                          </div>
                          <span className="text-[12px] font-mono text-[#64748B] whitespace-nowrap">
                            Hạn {formatDateVN(c.HanHieuLuc)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">
                  Đoàn công tác & Dự án ({pDelegations.length + pProjects.length})
                </h3>
                {pDelegations.length === 0 && pProjects.length === 0 ? (
                  <p className="text-[13px] text-[#64748B]">Chưa ghi nhận đoàn công tác hoặc dự án.</p>
                ) : (
                  <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
                    {pDelegations.map((d) => (
                      <div key={d.MaDoan} className="py-2.5 text-[13px]">
                        <span className="font-medium text-[#111827]">{d.TenDoan}</span>
                        <div className="text-[12px] text-[#64748B]">
                          {d.LoaiDoan} · {formatDateVN(d.NgayDi)} – {formatDateVN(d.NgayVe)}
                        </div>
                      </div>
                    ))}
                    {pProjects.map((pr) => (
                      <div key={pr.MaDA} className="py-2.5 text-[13px]">
                        <span className="font-medium text-[#111827]">{pr.TenDA}</span>
                        <div className="text-[12px] text-[#64748B]">
                          Dự án · {pr.NhaTaiTro} · {pr.TrangThai}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </Drawer>

      {/* Agreement Detail Drawer */}
      <Drawer
        open={Boolean(selectedAgreement)}
        onClose={() => setSelectedAgreementId(null)}
        title={selectedAgreement ? `Thỏa thuận ${selectedAgreement.MaTT}` : ''}
        subtitle={
          selectedAgreement
            ? `${selectedAgreement.Loai} · ${getDoiTacName(selectedAgreement.MaDoiTac)}`
            : ''
        }
      >
        {selectedAgreement && (() => {
          const eff = computeEffectiveAgreementStatus(
            selectedAgreement.NgayHetHan,
            selectedAgreement.TrangThai
          );
          const days = daysUntil(selectedAgreement.NgayHetHan);
          const units = db.ThoaThuan_DonVi.filter((u) => u.MaTT === selectedAgreement.MaTT).map((u) =>
            getDonViName(u.MaDonVi)
          );
          const linkedPrograms = db.ChuongTrinh.filter((c) => c.MaTT === selectedAgreement.MaTT);

          return (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-4 text-[13px]">
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Ngày ký</div>
                  <div className="font-mono text-[#111827] mt-0.5">{formatDateVN(selectedAgreement.NgayKy)}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Ngày hết hạn</div>
                  <div className="font-mono text-[#111827] mt-0.5">{formatDateVN(selectedAgreement.NgayHetHan)}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Tình trạng</div>
                  <StatusText label={`${eff} · ${formatRemainingLabel(days)}`} tone={agreementTone(eff)} className="mt-0.5" />
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Cán bộ phụ trách</div>
                  <div className="text-[#111827] mt-0.5">{getCanBoName(selectedAgreement.MaCB)}</div>
                </div>
              </div>

              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">
                  Đơn vị phối hợp ({units.length})
                </h3>
                <p className="text-[13px] text-[#334155]">
                  {units.length > 0 ? units.join(' · ') : 'Chưa gán đơn vị phối hợp.'}
                </p>
              </div>

              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">
                  Chương trình mở theo thỏa thuận ({linkedPrograms.length})
                </h3>
                {linkedPrograms.length === 0 ? (
                  <p className="text-[13px] text-[#64748B]">Chưa có chương trình nào gắn với thỏa thuận này.</p>
                ) : (
                  <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
                    {linkedPrograms.map((c) => (
                      <div key={c.MaCT} className="py-2.5">
                        <div className="font-medium text-[#111827] text-[13.5px]">{c.TenCT}</div>
                        <div className="text-[12px] text-[#64748B]">
                          {c.HocKy} · Chỉ tiêu {c.ChiTieu} · Hạn {formatDateVN(c.HanNop)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {canEdit && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => openEditAgreement(selectedAgreement)}
                    className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] cursor-pointer"
                  >
                    Gia hạn / Bổ sung thông tin
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </Drawer>
    </div>
  );
};
