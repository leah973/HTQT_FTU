import React, { useMemo, useState } from 'react';
import { Eye, PencilLine, Plus, Search } from 'lucide-react';
import { useFtuData } from '../context/FtuDataContext';
import { getRolePolicy } from '../config/roleAccess';
import type { SinhVienQuocTe } from '../types/erd';
import { daysUntil, formatDateVN, formatRemainingLabel } from '../utils/dateAndCsv';
import { Drawer, Modal } from '../components/Modal';
import { StatusText } from '../components/StatusText';

type IntlTab = 'directory' | 'inbound';

const STUDY_TYPES: SinhVienQuocTe['DienHoc'][] = [
  'Trao đổi',
  'Chính quy',
  'Thực tập',
  'Học bổng Chính phủ',
];

const STUDY_TYPE_EN: Record<SinhVienQuocTe['DienHoc'], string> = {
  'Trao đổi': 'Exchange',
  'Chính quy': 'Degree',
  'Thực tập': 'Internship',
  'Học bổng Chính phủ': 'Govt Scholarship',
};

const INBOUND_STATUS_META: Record<
  string,
  { vi: string; en: string; tone: 'neutral' | 'warning' | 'success' | 'danger' }
> = {
  applied: { vi: 'Đã đăng ký', en: 'Applied', tone: 'neutral' },
  accepted: { vi: 'Đã tiếp nhận', en: 'Accepted', tone: 'warning' },
  enrolled: { vi: 'Đang theo học', en: 'Enrolled', tone: 'success' },
  completed: { vi: 'Đã hoàn thành', en: 'Completed', tone: 'success' },
  withdrawn: { vi: 'Đã rút hồ sơ', en: 'Withdrawn', tone: 'danger' },
  draft: { vi: 'Bản nháp', en: 'Draft', tone: 'neutral' },
  submitted: { vi: 'Đã nộp', en: 'Submitted', tone: 'neutral' },
  in_review: { vi: 'Đang xét duyệt', en: 'In Review', tone: 'warning' },
  approved: { vi: 'Đã duyệt', en: 'Approved', tone: 'success' },
  rejected: { vi: 'Từ chối', en: 'Rejected', tone: 'danger' },
};

const INBOUND_TRACK_LABELS: Record<string, { vi: string; en: string }> = {
  exchange: { vi: 'Trao đổi', en: 'Exchange' },
  short_term: { vi: 'Ngắn hạn', en: 'Short-term' },
  full_time: { vi: 'Chính quy', en: 'Full-time' },
};

export const InternationalStudentsView: React.FC = () => {
  const {
    db,
    v5Db,
    currentRole,
    currentStaff,
    getDonViName,
    getCanBoName,
    getDoiTacName,
    addSinhVienQuocTe,
    updateSinhVienQuocTe,
    language,
    navigateTo,
  } = useFtuData();

  const en = language === 'en';
  const policy = getRolePolicy(currentRole);
  const canManage = policy.canManageIntlStudents;

  const [tab, setTab] = useState<IntlTab>('directory');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expiring' | SinhVienQuocTe['DienHoc']>('all');

  const [selectedSVQTId, setSelectedSVQTId] = useState<string | null>(null);
  const [selectedInboundId, setSelectedInboundId] = useState<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSVQT, setEditingSVQT] = useState<SinhVienQuocTe | null>(null);
  const [formError, setFormError] = useState('');
  const [svqtForm, setSvqtForm] = useState({
    HoTen: '',
    QuocTich: '',
    SoHoChieu: '',
    HanHoChieu: '2029-08-15',
    HanVisa: '2027-06-30',
    HanBaoHiem: '2027-05-31',
    DienHoc: 'Trao đổi' as SinhVienQuocTe['DienHoc'],
    MaDoiTac: db.DoiTac[0]?.MaDoiTac || '',
    MaCB: db.CanBo[0]?.MaCB || '',
    MaDonVi: db.DonVi[0]?.MaDonVi || '',
    MaCT: '',
  });

  const scopedStudents = useMemo(() => {
    if (policy.scopeMode === 'unit' && currentStaff) {
      return db.SinhVienQuocTe.filter((s) => s.MaDonVi === currentStaff.MaDonVi);
    }
    return db.SinhVienQuocTe;
  }, [db.SinhVienQuocTe, policy.scopeMode, currentStaff]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedStudents.filter((sv) => {
      if (typeFilter === 'expiring') {
        const soon = Math.min(daysUntil(sv.HanVisa), daysUntil(sv.HanBaoHiem), daysUntil(sv.HanHoChieu));
        if (soon > 90) return false;
      } else if (typeFilter !== 'all' && sv.DienHoc !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        sv.HoTen.toLowerCase().includes(q) ||
        sv.QuocTich.toLowerCase().includes(q) ||
        getDoiTacName(sv.MaDoiTac).toLowerCase().includes(q) ||
        getDonViName(sv.MaDonVi).toLowerCase().includes(q)
      );
    });
  }, [scopedStudents, typeFilter, search, getDoiTacName, getDonViName]);

  const inboundRecords = useMemo(() => {
    return v5Db.ia_inbound_app.map((app) => {
      const req = v5Db.fact_request.find((r) => r.request_id === app.request_id);
      const person = req
        ? v5Db.core_person.find((p) => p.person_id === req.person_id)
        : undefined;
      const partner = app.home_partner_id
        ? v5Db.ia_partner.find((pt) => pt.partner_id === app.home_partner_id)
        : undefined;
      const program = app.program_id
        ? v5Db.ia_exchange_program.find((pr) => pr.program_id === app.program_id)
        : undefined;
      const doc = v5Db.ia_inbound_document.find((d) => d.inbound_id === app.inbound_id);
      const enrollments = v5Db.ia_inbound_enrollment
        .filter((e) => e.inbound_id === app.inbound_id)
        .map((e) => ({
          ...e,
          courseName:
            v5Db.ug_course.find((c) => c.course_id === e.course_id)?.name ||
            (en ? 'Course' : 'Học phần'),
        }));

      const unitName = req?.unit_id
        ? v5Db.core_unit.find((u) => u.unit_id === req.unit_id)?.unit_name || ''
        : '';

      return {
        app,
        req,
        fullName: person?.full_name || (en ? 'International Student' : 'Sinh viên quốc tế'),
        partnerName: partner?.name || (en ? 'Independent' : 'Tự túc / Cá nhân'),
        partnerCountry: partner?.country || '',
        term: program?.term || req?.term || '',
        unitName,
        status: req?.status || 'submitted',
        doc,
        enrollments,
      };
    });
  }, [v5Db, en]);

  const filteredInbound = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inboundRecords.filter((rec) => {
      if (!q) return true;
      return (
        rec.fullName.toLowerCase().includes(q) ||
        rec.partnerName.toLowerCase().includes(q) ||
        rec.partnerCountry.toLowerCase().includes(q) ||
        rec.unitName.toLowerCase().includes(q)
      );
    });
  }, [inboundRecords, search]);

  const selectedSVQT = useMemo(
    () => (selectedSVQTId ? scopedStudents.find((s) => s.MaSVQT === selectedSVQTId) || null : null),
    [selectedSVQTId, scopedStudents]
  );

  const selectedInbound = useMemo(
    () =>
      selectedInboundId !== null
        ? inboundRecords.find((r) => r.app.inbound_id === selectedInboundId) || null
        : null,
    [selectedInboundId, inboundRecords]
  );

  const stats = useMemo(() => {
    const exchangeCount = scopedStudents.filter((s) => s.DienHoc === 'Trao đổi').length;
    const expiringCount = scopedStudents.filter(
      (s) => Math.min(daysUntil(s.HanVisa), daysUntil(s.HanBaoHiem), daysUntil(s.HanHoChieu)) <= 90
    ).length;
    const countries = new Set(scopedStudents.map((s) => s.QuocTich.trim()).filter(Boolean)).size;
    return {
      total: scopedStudents.length,
      exchangeCount,
      expiringCount,
      countries,
    };
  }, [scopedStudents]);

  const openAddModal = () => {
    setFormError('');
    setEditingSVQT(null);
    setSvqtForm({
      HoTen: '',
      QuocTich: '',
      SoHoChieu: '',
      HanHoChieu: '2029-08-15',
      HanVisa: '2027-06-30',
      HanBaoHiem: '2027-05-31',
      DienHoc: 'Trao đổi',
      MaDoiTac: db.DoiTac[0]?.MaDoiTac || '',
      MaCB: db.CanBo[0]?.MaCB || '',
      MaDonVi: db.DonVi[0]?.MaDonVi || '',
      MaCT: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (sv: SinhVienQuocTe) => {
    setFormError('');
    setEditingSVQT(sv);
    setSvqtForm({
      HoTen: sv.HoTen,
      QuocTich: sv.QuocTich,
      SoHoChieu: sv.SoHoChieu,
      HanHoChieu: sv.HanHoChieu,
      HanVisa: sv.HanVisa,
      HanBaoHiem: sv.HanBaoHiem,
      DienHoc: sv.DienHoc,
      MaDoiTac: sv.MaDoiTac,
      MaCB: sv.MaCB,
      MaDonVi: sv.MaDonVi,
      MaCT: sv.MaCT || '',
    });
    setModalOpen(true);
  };

  const getProgramName = (maCT: string | null) => {
    if (!maCT) return '';
    return db.ChuongTrinh.find((c) => c.MaCT === maCT)?.TenCT || '';
  };

  const mapStudyTypeLabel = (val: SinhVienQuocTe['DienHoc']) =>
    en ? STUDY_TYPE_EN[val] || val : val;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1F2428] uppercase">
            {en
              ? 'International & Exchange Students'
              : 'Dành cho sinh viên trao đổi quốc tế'}
          </h2>
          <p className="mt-1 text-[13.5px] text-[#475569]">
            {en
              ? 'Incoming exchange students from partner universities — visas, insurance, programs, and courses at FTU.'
              : 'Tiếp nhận, quản lý lưu trú, visa, bảo hiểm và chương trình học của sinh viên quốc tế đến FTU.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {policy.allowedScreens.includes('exchange') && (
            <button
              type="button"
              onClick={() => navigateTo({ screen: 'exchange' })}
              className="rounded-lg border border-[#D8D2D2] bg-white px-3.5 py-2 text-[13px] font-medium text-[#334155] hover:border-[#A61C1C] hover:text-[#A61C1C] whitespace-nowrap cursor-pointer"
            >
              {en ? 'View FTU Outbound' : 'Xem SV FTU đi trao đổi'}
            </button>
          )}
          {canManage && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#A61C1C] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[#8A1414] whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {en ? 'Add Student' : 'Tiếp nhận SV mới'}
            </button>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E6E2E2] rounded-xl divide-y lg:divide-y-0 divide-x divide-[#F1EDED]">
        <div className="p-4 sm:p-5">
          <div className="text-[12px] font-medium text-[#64748B]">
            {en ? 'Total International Students' : 'Tổng SV quốc tế'}
          </div>
          <div className="mt-1 text-2xl font-bold text-[#1F2428] tabular-nums">{stats.total}</div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-[12px] font-medium text-[#64748B]">
            {en ? 'Exchange Track' : 'Diện trao đổi'}
          </div>
          <div className="mt-1 text-2xl font-bold text-[#A61C1C] tabular-nums">
            {stats.exchangeCount}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-[12px] font-medium text-[#64748B]">
            {en ? 'Countries Represented' : 'Quốc tịch'}
          </div>
          <div className="mt-1 text-2xl font-bold text-[#1F2428] tabular-nums">
            {stats.countries}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-[12px] font-medium text-[#64748B]">
            {en ? 'Docs Expiring (≤90 days)' : 'Giấy tờ sắp hết hạn (≤90 ngày)'}
          </div>
          <div
            className={`mt-1 text-2xl font-bold tabular-nums ${
              stats.expiringCount > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
            }`}
          >
            {stats.expiringCount}
          </div>
        </div>
      </section>

      {/* Sub-tabs & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#F1EDED] p-1 self-start">
          <button
            type="button"
            onClick={() => setTab('directory')}
            className={`px-3 py-1.5 text-[13px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'directory'
                ? 'bg-white text-[#A61C1C] shadow-xs font-semibold'
                : 'text-[#475569] hover:text-[#111827]'
            }`}
          >
            {en
              ? `Student Directory (${scopedStudents.length})`
              : `Danh sách SV quốc tế (${scopedStudents.length})`}
          </button>
          <button
            type="button"
            onClick={() => setTab('inbound')}
            className={`px-3 py-1.5 text-[13px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'inbound'
                ? 'bg-white text-[#A61C1C] shadow-xs font-semibold'
                : 'text-[#475569] hover:text-[#111827]'
            }`}
          >
            {en
              ? `Inbound Apps & Courses (${inboundRecords.length})`
              : `Hồ sơ & học phần đến (${inboundRecords.length})`}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                en ? 'Search student, country, partner...' : 'Tìm sinh viên, quốc tịch, đối tác...'
              }
              className="w-60 sm:w-64 rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 py-1.5 text-[13px] text-[#111827] placeholder:text-[#94A3B8] focus:border-[#A61C1C] focus:outline-none"
            />
          </div>

          {tab === 'directory' && (
            <select
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as 'all' | 'expiring' | SinhVienQuocTe['DienHoc'])
              }
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-[13px] text-[#334155] focus:border-[#A61C1C] focus:outline-none"
            >
              <option value="all">{en ? 'All tracks' : 'Tất cả diện học'}</option>
              <option value="expiring">{en ? 'Expiring docs (≤90d)' : 'Giấy tờ sắp hết hạn'}</option>
              {STUDY_TYPES.map((st) => (
                <option key={st} value={st}>
                  {mapStudyTypeLabel(st)}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Directory Tab */}
      {tab === 'directory' ? (
        <section className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">{en ? 'Student & Nationality' : 'Họ tên & quốc tịch'}</th>
                  <th className="py-3 px-4">{en ? 'Home Partner' : 'Trường đối tác'}</th>
                  <th className="py-3 px-4">{en ? 'Program' : 'Chương trình'}</th>
                  <th className="py-3 px-4 whitespace-nowrap">{en ? 'Visa Expiry' : 'Hạn Visa'}</th>
                  <th className="py-3 px-4 whitespace-nowrap">{en ? 'Insurance' : 'Hạn Bảo hiểm'}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {en ? 'Actions' : 'Thao tác'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[13.5px] text-[#64748B]">
                      {en
                        ? 'No matching international student records.'
                        : 'Không tìm thấy sinh viên quốc tế phù hợp.'}
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((sv) => {
                    const visaDays = daysUntil(sv.HanVisa);
                    const insDays = daysUntil(sv.HanBaoHiem);
                    const programName = getProgramName(sv.MaCT);
                    return (
                      <tr key={sv.MaSVQT} className="hover:bg-[#FCF8F8]">
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#111827]">{sv.HoTen}</div>
                          <div className="text-[12px] text-[#64748B]">
                            {sv.QuocTich} · {mapStudyTypeLabel(sv.DienHoc)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-[13px] text-[#1F2428]">
                            {getDoiTacName(sv.MaDoiTac)}
                          </div>
                          <div className="text-[12px] text-[#64748B]">
                            {getDonViName(sv.MaDonVi)}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[13px] max-w-[220px]">
                          {programName ? (
                            <span className="text-[#334155] line-clamp-2">{programName}</span>
                          ) : canManage ? (
                            <button
                              type="button"
                              onClick={() => openEditModal(sv)}
                              className="inline-flex items-center gap-1 text-[#A61C1C] font-medium hover:underline cursor-pointer"
                            >
                              <PencilLine className="h-3.5 w-3.5" />
                              {en ? 'Assign program' : 'Bổ sung CT'}
                            </button>
                          ) : (
                            <span className="text-[#94A3B8]">
                              {en ? 'Not assigned' : 'Chưa gắn CT'}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-mono text-[12.5px] text-[#111827] tabular-nums">
                            {formatDateVN(sv.HanVisa)}
                          </div>
                          <StatusText
                            label={formatRemainingLabel(visaDays)}
                            tone={visaDays <= 20 ? 'danger' : visaDays <= 90 ? 'warning' : 'success'}
                            className="text-[12px]"
                          />
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-mono text-[12.5px] text-[#111827] tabular-nums">
                            {formatDateVN(sv.HanBaoHiem)}
                          </div>
                          <StatusText
                            label={formatRemainingLabel(insDays)}
                            tone={insDays <= 20 ? 'danger' : insDays <= 90 ? 'warning' : 'success'}
                            className="text-[12px]"
                          />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setSelectedSVQTId(sv.MaSVQT)}
                              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#A61C1C] hover:underline cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              {en ? 'Details' : 'Chi tiết'}
                            </button>
                            {canManage && (
                              <button
                                type="button"
                                onClick={() => openEditModal(sv)}
                                className="text-[12.5px] font-medium text-[#475569] hover:text-[#111827] hover:underline cursor-pointer"
                              >
                                {en ? 'Edit' : 'Cập nhật'}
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
        </section>
      ) : (
        /* Inbound Applications & Courses Tab */
        <section className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">{en ? 'Student' : 'Sinh viên'}</th>
                  <th className="py-3 px-4">{en ? 'Home University' : 'Trường gửi đi'}</th>
                  <th className="py-3 px-4">{en ? 'Host Unit & Term' : 'Đơn vị & học kỳ'}</th>
                  <th className="py-3 px-4 whitespace-nowrap">{en ? 'Courses' : 'Học phần'}</th>
                  <th className="py-3 px-4 whitespace-nowrap">{en ? 'Status' : 'Trạng thái'}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {en ? 'Actions' : 'Thao tác'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {filteredInbound.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[13.5px] text-[#64748B]">
                      {en ? 'No inbound applications found.' : 'Chưa có hồ sơ tiếp nhận phù hợp.'}
                    </td>
                  </tr>
                ) : (
                  filteredInbound.map((rec) => {
                    const st = INBOUND_STATUS_META[rec.status] || {
                      vi: rec.status,
                      en: rec.status,
                      tone: 'neutral' as const,
                    };
                    return (
                      <tr key={rec.app.inbound_id} className="hover:bg-[#FCF8F8]">
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#111827]">{rec.fullName}</div>
                          <div className="text-[12px] text-[#64748B]">
                            {en
                              ? INBOUND_TRACK_LABELS[rec.app.study_type]?.en || rec.app.study_type
                              : INBOUND_TRACK_LABELS[rec.app.study_type]?.vi || rec.app.study_type}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-[13px] text-[#1F2428]">{rec.partnerName}</div>
                          {rec.partnerCountry && (
                            <div className="text-[12px] text-[#64748B]">{rec.partnerCountry}</div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-[13px] text-[#1F2428]">
                            {rec.unitName || (en ? 'FTU' : 'ĐH Ngoại thương')}
                          </div>
                          {rec.term && (
                            <div className="text-[12px] font-mono text-[#64748B]">{rec.term}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[13px] tabular-nums whitespace-nowrap text-[#334155]">
                          {rec.enrollments.length} {en ? 'courses' : 'môn'}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusText label={en ? st.en : st.vi} tone={st.tone} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedInboundId(rec.app.inbound_id)}
                            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#A61C1C] hover:underline cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            {en ? 'Details' : 'Chi tiết'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Detail Drawer: Directory Student */}
      <Drawer
        open={Boolean(selectedSVQT)}
        onClose={() => setSelectedSVQTId(null)}
        title={selectedSVQT?.HoTen || ''}
        subtitle={
          selectedSVQT
            ? `${selectedSVQT.QuocTich} · ${mapStudyTypeLabel(selectedSVQT.DienHoc)}`
            : undefined
        }
      >
        {selectedSVQT && (
          <div className="space-y-5">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
              <div>
                <dt className="text-[#64748B] text-[12px]">
                  {en ? 'Home Partner' : 'Trường đối tác cử đi'}
                </dt>
                <dd className="font-medium text-[#111827] mt-0.5">
                  {getDoiTacName(selectedSVQT.MaDoiTac)}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B] text-[12px]">
                  {en ? 'Host Unit' : 'Đơn vị tiếp nhận'}
                </dt>
                <dd className="font-medium text-[#111827] mt-0.5">
                  {getDonViName(selectedSVQT.MaDonVi)}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B] text-[12px]">
                  {en ? 'Program' : 'Chương trình'}
                </dt>
                <dd className="font-medium text-[#111827] mt-0.5">
                  {getProgramName(selectedSVQT.MaCT) || (en ? 'Not assigned' : 'Chưa gắn chương trình')}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B] text-[12px]">
                  {en ? 'Coordinator' : 'Chuyên viên phụ trách'}
                </dt>
                <dd className="font-medium text-[#111827] mt-0.5">
                  {getCanBoName(selectedSVQT.MaCB)}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B] text-[12px]">
                  {en ? 'Passport No.' : 'Số hộ chiếu'}
                </dt>
                <dd className="font-mono text-[#111827] mt-0.5">{selectedSVQT.SoHoChieu}</dd>
              </div>
              <div>
                <dt className="text-[#64748B] text-[12px]">
                  {en ? 'Passport Expiry' : 'Hạn hộ chiếu'}
                </dt>
                <dd className="mt-0.5">
                  <StatusText
                    label={`${formatDateVN(selectedSVQT.HanHoChieu)} · ${formatRemainingLabel(daysUntil(selectedSVQT.HanHoChieu))}`}
                    tone={
                      daysUntil(selectedSVQT.HanHoChieu) <= 20
                        ? 'danger'
                        : daysUntil(selectedSVQT.HanHoChieu) <= 90
                        ? 'warning'
                        : 'success'
                    }
                  />
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B] text-[12px]">{en ? 'Visa Expiry' : 'Hạn Visa'}</dt>
                <dd className="mt-0.5">
                  <StatusText
                    label={`${formatDateVN(selectedSVQT.HanVisa)} · ${formatRemainingLabel(daysUntil(selectedSVQT.HanVisa))}`}
                    tone={
                      daysUntil(selectedSVQT.HanVisa) <= 20
                        ? 'danger'
                        : daysUntil(selectedSVQT.HanVisa) <= 90
                        ? 'warning'
                        : 'success'
                    }
                  />
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B] text-[12px]">
                  {en ? 'Insurance Expiry' : 'Hạn Bảo hiểm'}
                </dt>
                <dd className="mt-0.5">
                  <StatusText
                    label={`${formatDateVN(selectedSVQT.HanBaoHiem)} · ${formatRemainingLabel(daysUntil(selectedSVQT.HanBaoHiem))}`}
                    tone={
                      daysUntil(selectedSVQT.HanBaoHiem) <= 20
                        ? 'danger'
                        : daysUntil(selectedSVQT.HanBaoHiem) <= 90
                        ? 'warning'
                        : 'success'
                    }
                  />
                </dd>
              </div>
            </dl>

            {canManage && (
              <div className="pt-3 border-t border-[#F1EDED] flex justify-end">
                <button
                  type="button"
                  onClick={() => openEditModal(selectedSVQT)}
                  className="rounded-lg bg-[#A61C1C] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#8A1414] cursor-pointer"
                >
                  {en ? 'Update Program / Extend Docs' : 'Bổ sung chương trình / Gia hạn'}
                </button>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Detail Drawer: Inbound Application */}
      <Drawer
        open={Boolean(selectedInbound)}
        onClose={() => setSelectedInboundId(null)}
        title={selectedInbound?.fullName || ''}
        subtitle={
          selectedInbound
            ? `${selectedInbound.partnerName}${selectedInbound.partnerCountry ? ` · ${selectedInbound.partnerCountry}` : ''}`
            : undefined
        }
      >
        {selectedInbound && (
          <div className="space-y-5 text-[13px]">
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-[12px] text-[#64748B]">{en ? 'Study Track' : 'Diện học'}</dt>
                <dd className="font-medium text-[#111827] mt-0.5">
                  {en
                    ? INBOUND_TRACK_LABELS[selectedInbound.app.study_type]?.en ||
                      selectedInbound.app.study_type
                    : INBOUND_TRACK_LABELS[selectedInbound.app.study_type]?.vi ||
                      selectedInbound.app.study_type}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#64748B]">{en ? 'Letter of Acceptance' : 'Số thư tiếp nhận'}</dt>
                <dd className="font-mono text-[#111827] mt-0.5">
                  {selectedInbound.app.loa_no || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#64748B]">{en ? 'Visa Expiry' : 'Hạn Visa'}</dt>
                <dd className="font-mono text-[#111827] mt-0.5">
                  {selectedInbound.app.visa_expiry
                    ? formatDateVN(selectedInbound.app.visa_expiry)
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[#64748B]">{en ? 'Passport Expiry' : 'Hạn hộ chiếu'}</dt>
                <dd className="font-mono text-[#111827] mt-0.5">
                  {selectedInbound.doc?.passport_expiry
                    ? formatDateVN(selectedInbound.doc.passport_expiry)
                    : '—'}
                </dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-[#F1EDED]">
              <h4 className="text-[13px] font-semibold text-[#111827] mb-2">
                {en ? 'Enrolled FTU Courses' : 'Học phần đăng ký tại FTU'}
              </h4>
              {selectedInbound.enrollments.length === 0 ? (
                <p className="text-[#64748B]">
                  {en ? 'No courses registered yet.' : 'Chưa có học phần đăng ký.'}
                </p>
              ) : (
                <div className="divide-y divide-[#F1EDED] rounded-lg border border-[#E6E2E2]">
                  {selectedInbound.enrollments.map((e) => (
                    <div key={e.enroll_id} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-medium text-[#111827]">{e.courseName}</div>
                        <div className="text-[11.5px] font-mono text-[#64748B]">{e.term}</div>
                      </div>
                      <span className="font-mono text-[12.5px] font-semibold text-[#334155] tabular-nums">
                        {e.score_10 !== null ? `${e.score_10}/10` : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingSVQT
            ? en
              ? 'Update International Student'
              : 'Cập nhật / gia hạn hồ sơ sinh viên'
            : en
            ? 'Add International Student'
            : 'Nhập hồ sơ sinh viên quốc tế'
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const payload = { ...svqtForm, MaCT: svqtForm.MaCT || null };
            const res = editingSVQT
              ? updateSinhVienQuocTe(editingSVQT.MaSVQT, payload)
              : addSinhVienQuocTe(payload);
            if (!res.ok) {
              setFormError(
                res.error ||
                  (en ? 'Unable to save student record.' : 'Không thể lưu hồ sơ sinh viên quốc tế.')
              );
              return;
            }
            setFormError('');
            setModalOpen(false);
          }}
          className="space-y-4"
        >
          {formError && (
            <p
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[13px] text-[#B91C1C]"
            >
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">
                {en ? 'Full Name *' : 'Họ và tên *'}
              </label>
              <input
                required
                placeholder={en ? 'Student full name' : 'Họ và tên sinh viên'}
                value={svqtForm.HoTen}
                onChange={(e) => setSvqtForm((f) => ({ ...f, HoTen: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] focus:border-[#A61C1C] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">
                {en ? 'Nationality *' : 'Quốc tịch *'}
              </label>
              <input
                required
                placeholder={en ? 'e.g. Japan' : 'Ví dụ: Nhật Bản'}
                value={svqtForm.QuocTich}
                onChange={(e) => setSvqtForm((f) => ({ ...f, QuocTich: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] focus:border-[#A61C1C] focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">
                {en ? 'Passport No. *' : 'Số hộ chiếu *'}
              </label>
              <input
                required
                placeholder="TZ1234567"
                value={svqtForm.SoHoChieu}
                onChange={(e) => setSvqtForm((f) => ({ ...f, SoHoChieu: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] font-mono focus:border-[#A61C1C] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">
                {en ? 'Study Track *' : 'Diện học *'}
              </label>
              <select
                value={svqtForm.DienHoc}
                onChange={(e) =>
                  setSvqtForm((f) => ({
                    ...f,
                    DienHoc: e.target.value as SinhVienQuocTe['DienHoc'],
                  }))
                }
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#A61C1C] focus:outline-none"
              >
                {STUDY_TYPES.map((st) => (
                  <option key={st} value={st}>
                    {mapStudyTypeLabel(st)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">
                {en ? 'Home Partner *' : 'Đối tác cử đi *'}
              </label>
              <select
                value={svqtForm.MaDoiTac}
                onChange={(e) => setSvqtForm((f) => ({ ...f, MaDoiTac: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#A61C1C] focus:outline-none"
              >
                {db.DoiTac.map((d) => (
                  <option key={d.MaDoiTac} value={d.MaDoiTac}>
                    {d.TenDoiTac}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">
                {en ? 'Program' : 'Chương trình'}
              </label>
              <select
                value={svqtForm.MaCT}
                onChange={(e) => setSvqtForm((f) => ({ ...f, MaCT: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#A61C1C] focus:outline-none"
              >
                <option value="">{en ? 'Not assigned' : 'Chưa gắn chương trình'}</option>
                {db.ChuongTrinh.map((c) => (
                  <option key={c.MaCT} value={c.MaCT}>
                    {c.TenCT}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">
                {en ? 'Host Unit *' : 'Đơn vị tiếp nhận *'}
              </label>
              <select
                value={svqtForm.MaDonVi}
                onChange={(e) => setSvqtForm((f) => ({ ...f, MaDonVi: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#A61C1C] focus:outline-none"
              >
                {db.DonVi.map((d) => (
                  <option key={d.MaDonVi} value={d.MaDonVi}>
                    {d.TenDonVi}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">
                {en ? 'Coordinator *' : 'Chuyên viên phụ trách *'}
              </label>
              <select
                value={svqtForm.MaCB}
                onChange={(e) => setSvqtForm((f) => ({ ...f, MaCB: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#A61C1C] focus:outline-none"
              >
                {db.CanBo.map((cb) => (
                  <option key={cb.MaCB} value={cb.MaCB}>
                    {cb.HoTen}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11.5px] text-[#64748B] mb-1">
                {en ? 'Passport Expiry *' : 'Hạn hộ chiếu *'}
              </label>
              <input
                type="date"
                required
                value={svqtForm.HanHoChieu}
                onChange={(e) => setSvqtForm((f) => ({ ...f, HanHoChieu: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-[12.5px] focus:border-[#A61C1C] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11.5px] text-[#64748B] mb-1">
                {en ? 'Visa Expiry *' : 'Hạn Visa *'}
              </label>
              <input
                type="date"
                required
                value={svqtForm.HanVisa}
                onChange={(e) => setSvqtForm((f) => ({ ...f, HanVisa: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-[12.5px] focus:border-[#A61C1C] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11.5px] text-[#64748B] mb-1">
                {en ? 'Insurance Expiry *' : 'Hạn bảo hiểm *'}
              </label>
              <input
                type="date"
                required
                value={svqtForm.HanBaoHiem}
                onChange={(e) => setSvqtForm((f) => ({ ...f, HanBaoHiem: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-[12.5px] focus:border-[#A61C1C] focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] cursor-pointer"
            >
              {en ? 'Cancel' : 'Hủy'}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#A61C1C] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#8A1414] cursor-pointer"
            >
              {en ? 'Save Record' : 'Lưu hồ sơ'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
