import React, { useEffect, useMemo, useState } from 'react';
import { Eye, PencilLine, Plus } from 'lucide-react';
import { ActivitiesSubTab, useFtuData } from '../context/FtuDataContext';
import { getRolePolicy } from '../config/roleAccess';
import {
  DuAn,
  HocBong,
  HoiThao,
  SinhVienQuocTe,
  TrangThaiDichThuat,
  YeuCauDichThuat,
} from '../types/erd';
import {
  daysUntil,
  DEMO_TODAY,
  formatCompactVND,
  formatDateVN,
  formatRemainingLabel,
  formatVND,
} from '../utils/dateAndCsv';
import { Drawer, Modal } from '../components/Modal';
import { StatusText, projectTone, translationTone } from '../components/StatusText';
import { V5DatabaseExplorer } from '../components/V5DatabaseExplorer';
import { V5ErdDiagram } from '../components/V5ErdDiagram';
import { ACTIVITIES_TAB_LABELS } from '../lib/i18n';

export const ActivitiesView: React.FC = () => {
  const {
    db,
    pendingNav,
    clearPendingNav,
    currentRole,
    currentStaff,
    currentStudent,
    getDonViName,
    getCanBoName,
    getDoiTacName,
    getSinhVienName,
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
    language,
  } = useFtuData();

  const policy = getRolePolicy(currentRole);
  const [tab, setTab] = useState<ActivitiesSubTab>(policy.allowedActivitiesTabs[0]);

  // Detail drawers (live lookup by ID to prevent stale snapshots)
  const [selectedHBId, setSelectedHBId] = useState<string | null>(null);
  const [selectedDAId, setSelectedDAId] = useState<string | null>(null);
  const [selectedHTId, setSelectedHTId] = useState<string | null>(null);
  const [selectedYCId, setSelectedYCId] = useState<string | null>(null);
  const [selectedSVQTId, setSelectedSVQTId] = useState<string | null>(null);

  const selectedHB = useMemo(
    () => (selectedHBId ? db.HocBong.find((h) => h.MaHB === selectedHBId) || null : null),
    [selectedHBId, db.HocBong]
  );
  const selectedDA = useMemo(
    () => (selectedDAId ? db.DuAn.find((d) => d.MaDA === selectedDAId) || null : null),
    [selectedDAId, db.DuAn]
  );
  const selectedHT = useMemo(
    () => (selectedHTId ? db.HoiThao.find((h) => h.MaHT === selectedHTId) || null : null),
    [selectedHTId, db.HoiThao]
  );
  const selectedYC = useMemo(
    () => (selectedYCId ? db.YeuCauDichThuat.find((y) => y.MaYC === selectedYCId) || null : null),
    [selectedYCId, db.YeuCauDichThuat]
  );
  const selectedSVQT = useMemo(
    () => (selectedSVQTId ? db.SinhVienQuocTe.find((s) => s.MaSVQT === selectedSVQTId) || null : null),
    [selectedSVQTId, db.SinhVienQuocTe]
  );

  // Add / Edit modals
  const [hbModalOpen, setHbModalOpen] = useState(false);
  const [editingHB, setEditingHB] = useState<HocBong | null>(null);
  const [hbForm, setHbForm] = useState({ TenHB: '', NguonTaiTro: '', GiaTri: 40000000, MaDoiTac: '' });

  const [awardOpen, setAwardOpen] = useState(false);
  const [awardForm, setAwardForm] = useState({
    MaHB: db.HocBong[0]?.MaHB || '',
    MaSV: db.SinhVien[0]?.MaSV || '',
    NgayCap: DEMO_TODAY,
  });

  const [projectOpen, setProjectOpen] = useState(false);
  const [editingDA, setEditingDA] = useState<DuAn | null>(null);
  const [projectForm, setProjectForm] = useState({
    TenDA: '',
    NhaTaiTro: '',
    KinhPhi: 500000000,
    NgayBatDau: '2027-01-15',
    NgayKetThuc: '2028-06-30',
    TrangThai: 'Đang triển khai' as DuAn['TrangThai'],
    MaDonVi: 'DV-5',
    MaCB: 'P-103',
    doiTacId: 'DT-001',
  });

  const [confOpen, setConfOpen] = useState(false);
  const [editingHT, setEditingHT] = useState<HoiThao | null>(null);
  const [confForm, setConfForm] = useState({
    TenHT: '',
    NgayToChuc: '2027-05-12',
    MaDonVi: 'DV-1',
    doiTacIds: ['DT-001'] as string[],
  });

  const [transOpen, setTransOpen] = useState(false);
  const [editingYC, setEditingYC] = useState<YeuCauDichThuat | null>(null);
  const [transForm, setTransForm] = useState({
    TieuDe: '',
    MaDonVi: 'DV-5',
    MaHT: '',
    LoaiYC: 'Biên dịch tài liệu' as YeuCauDichThuat['LoaiYC'],
    MaCB: '',
    HanHoanThanh: '2027-01-20',
    TrangThai: 'Chờ phân công' as TrangThaiDichThuat,
  });

  const [svqtOpen, setSvqtOpen] = useState(false);
  const [editingSVQT, setEditingSVQT] = useState<SinhVienQuocTe | null>(null);
  const [svqtForm, setSvqtForm] = useState({
    HoTen: '',
    QuocTich: '',
    SoHoChieu: '',
    HanHoChieu: '2029-08-15',
    HanVisa: '2027-06-30',
    HanBaoHiem: '2027-05-31',
    DienHoc: 'Trao đổi' as SinhVienQuocTe['DienHoc'],
    MaDoiTac: db.DoiTac[0]?.MaDoiTac || '',
    MaCB: 'P-106',
    MaDonVi: 'DV-5',
    MaCT: '',
  });

  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (pendingNav?.screen === 'activities' && pendingNav.tab) {
      const next = pendingNav.tab as ActivitiesSubTab;
      if (policy.allowedActivitiesTabs.includes(next)) {
        setTab(next);
      }
      clearPendingNav();
    }
  }, [pendingNav, clearPendingNav, policy.allowedActivitiesTabs]);

  useEffect(() => {
    if (!policy.allowedActivitiesTabs.includes(tab)) {
      setTab(policy.allowedActivitiesTabs[0]);
    }
  }, [policy.allowedActivitiesTabs, tab]);

  const canManageScholarships = policy.canManageScholarships;
  const canManageProjects = policy.canManageProjects;
  const canManageConferences = policy.canManageConferences;
  const canManageIntlStudents = policy.canManageIntlStudents;
  const canRequestTranslation = policy.canRequestTranslation;
  const canAssignTranslation = policy.canAssignTranslation;

  const canEditTranslation = (yc: YeuCauDichThuat) => {
    if (canAssignTranslation) return true;
    if (policy.scopeMode === 'unit' && currentStaff && yc.MaDonVi === currentStaff.MaDonVi) {
      return yc.TrangThai !== 'Hoàn thành';
    }
    if (policy.scopeMode === 'staff' && currentStaff && yc.MaCB === currentStaff.MaCB) {
      return yc.TrangThai !== 'Hoàn thành';
    }
    return false;
  };

  const visibleAwards =
    policy.scopeMode === 'student' && currentStudent
      ? db.NhanHocBong.filter((n) => n.MaSV === currentStudent.MaSV)
      : db.NhanHocBong;

  const visibleProjects =
    policy.scopeMode === 'staff' && currentStaff
      ? db.DuAn.filter(
          (da) =>
            da.MaCB === currentStaff.MaCB ||
            db.DuAn_ThanhVien.some((tv) => tv.MaDA === da.MaDA && tv.MaCB === currentStaff.MaCB)
        )
      : policy.scopeMode === 'unit' && currentStaff
      ? db.DuAn.filter((da) => da.MaDonVi === currentStaff.MaDonVi)
      : db.DuAn;

  const visibleConferences =
    policy.scopeMode === 'unit' && currentStaff
      ? db.HoiThao.filter((h) => h.MaDonVi === currentStaff.MaDonVi)
      : db.HoiThao;

  const visibleTranslations =
    policy.scopeMode === 'staff' && currentStaff
      ? db.YeuCauDichThuat.filter((y) => y.MaCB === currentStaff.MaCB)
      : policy.scopeMode === 'unit' && currentStaff
      ? db.YeuCauDichThuat.filter((y) => y.MaDonVi === currentStaff.MaDonVi)
      : db.YeuCauDichThuat;

  const visibleIntlStudents =
    policy.scopeMode === 'unit' && currentStaff
      ? db.SinhVienQuocTe.filter((s) => s.MaDonVi === currentStaff.MaDonVi)
      : db.SinhVienQuocTe;

  const openEditHB = (hb: HocBong) => {
    setFormError('');
    setEditingHB(hb);
    setHbForm({
      TenHB: hb.TenHB,
      NguonTaiTro: hb.NguonTaiTro,
      GiaTri: hb.GiaTri,
      MaDoiTac: hb.MaDoiTac || '',
    });
    setHbModalOpen(true);
  };

  const openEditDA = (da: DuAn) => {
    setFormError('');
    setEditingDA(da);
    const firstDt = db.DuAn_DoiTac.find((l) => l.MaDA === da.MaDA)?.MaDoiTac || '';
    setProjectForm({
      TenDA: da.TenDA,
      NhaTaiTro: da.NhaTaiTro,
      KinhPhi: da.KinhPhi,
      NgayBatDau: da.NgayBatDau,
      NgayKetThuc: da.NgayKetThuc,
      TrangThai: da.TrangThai,
      MaDonVi: da.MaDonVi,
      MaCB: da.MaCB,
      doiTacId: firstDt,
    });
    setProjectOpen(true);
  };

  const openEditHT = (ht: HoiThao) => {
    setFormError('');
    setEditingHT(ht);
    const partners = db.HoiThao_DoiTac.filter((l) => l.MaHT === ht.MaHT).map((l) => l.MaDoiTac);
    setConfForm({
      TenHT: ht.TenHT,
      NgayToChuc: ht.NgayToChuc,
      MaDonVi: ht.MaDonVi,
      doiTacIds: partners,
    });
    setConfOpen(true);
  };

  const openEditYC = (yc: YeuCauDichThuat) => {
    setFormError('');
    setEditingYC(yc);
    setTransForm({
      TieuDe: yc.TieuDe,
      MaDonVi: yc.MaDonVi,
      MaHT: yc.MaHT || '',
      LoaiYC: yc.LoaiYC,
      MaCB: yc.MaCB || '',
      HanHoanThanh: yc.HanHoanThanh,
      TrangThai: yc.TrangThai,
    });
    setTransOpen(true);
  };

  const openEditSVQT = (sv: SinhVienQuocTe) => {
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
    setSvqtOpen(true);
  };

  const renderPrimaryAction = () => {
    if (tab === 'scholarships' && canManageScholarships) {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setAwardForm({ MaHB: db.HocBong[0]?.MaHB || '', MaSV: db.SinhVien[0]?.MaSV || '', NgayCap: DEMO_TODAY });
              setAwardOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#B81D24]/30 bg-[#FDF2F2] px-3.5 py-2 text-[13px] font-medium text-[#B81D24] hover:bg-[#F9DFE0] whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Trao học bổng
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setEditingHB(null);
              setHbForm({ TenHB: '', NguonTaiTro: '', GiaTri: 40000000, MaDoiTac: '' });
              setHbModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#B81D24] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Thêm quỹ học bổng
          </button>
        </div>
      );
    }
    if (tab === 'projects' && canManageProjects) {
      return (
        <button
          type="button"
          onClick={() => {
            setFormError('');
            setEditingDA(null);
            setProjectForm({
              TenDA: '',
              NhaTaiTro: '',
              KinhPhi: 500000000,
              NgayBatDau: '2027-01-15',
              NgayKetThuc: '2028-06-30',
              TrangThai: 'Đề xuất',
              MaDonVi: 'DV-5',
              MaCB: 'P-103',
              doiTacId: db.DoiTac[0]?.MaDoiTac || '',
            });
            setProjectOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#B81D24] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Thêm dự án
        </button>
      );
    }
    if (tab === 'conferences' && canManageConferences) {
      return (
        <button
          type="button"
          onClick={() => {
            setFormError('');
            setEditingHT(null);
            setConfForm({
              TenHT: '',
              NgayToChuc: '2027-05-12',
              MaDonVi: 'DV-1',
              doiTacIds: db.DoiTac[0] ? [db.DoiTac[0].MaDoiTac] : [],
            });
            setConfOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#B81D24] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Thêm hội thảo
        </button>
      );
    }
    if (tab === 'translations' && canRequestTranslation) {
      return (
        <button
          type="button"
          onClick={() => {
            setFormError('');
            setEditingYC(null);
            setTransForm({
              TieuDe: '',
              MaDonVi: currentStaff?.MaDonVi || 'DV-5',
              MaHT: '',
              LoaiYC: 'Biên dịch tài liệu',
              MaCB: '',
              HanHoanThanh: '2027-01-20',
              TrangThai: 'Chờ phân công',
            });
            setTransOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#B81D24] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Gửi yêu cầu dịch
        </button>
      );
    }
    if (tab === 'intl-students' && canManageIntlStudents) {
      return (
        <button
          type="button"
          onClick={() => {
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
              MaCB: 'P-106',
              MaDonVi: 'DV-5',
              MaCT: '',
            });
            setSvqtOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#B81D24] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nhập hồ sơ SVQT
        </button>
      );
    }
    return null;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1F2428] uppercase">
            {policy.scopeMode === 'student'
              ? language === 'en'
                ? 'International Scholarships'
                : 'Học bổng quốc tế'
              : language === 'en'
              ? 'Other Activities'
              : 'Hoạt động khác'}
          </h2>
        </div>
        <div className="shrink-0">{renderPrimaryAction()}</div>
      </div>

      {/* Sub-tabs */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex items-center gap-1 rounded-lg bg-[#F1EDED] p-1">
          {[
            { id: 'scholarships', label: `${ACTIVITIES_TAB_LABELS[language].scholarships} (${db.HocBong.length})` },
            { id: 'projects', label: `${ACTIVITIES_TAB_LABELS[language].projects} (${visibleProjects.length})` },
            { id: 'conferences', label: `${ACTIVITIES_TAB_LABELS[language].conferences} (${visibleConferences.length})` },
            { id: 'translations', label: `${ACTIVITIES_TAB_LABELS[language].translations} (${visibleTranslations.length})` },
            { id: 'intl-students', label: `${ACTIVITIES_TAB_LABELS[language]['intl-students']} (${visibleIntlStudents.length})` },
            { id: 'erd-log', label: `${ACTIVITIES_TAB_LABELS[language]['erd-log']} (${db.NhatKy.length})` },
          ]
            .filter((item) => policy.allowedActivitiesTabs.includes(item.id as ActivitiesSubTab))
            .map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as ActivitiesSubTab)}
                className={`px-3 py-1.5 text-[13px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  tab === item.id
                    ? 'bg-white text-[#A61C1C] shadow-xs font-semibold'
                    : 'text-[#475569] hover:text-[#111827]'
                }`}
              >
                {item.label}
              </button>
            ))}
        </div>
      </div>

      {/* Scholarships */}
      {tab === 'scholarships' && (
        <div className="space-y-6">
          <section className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#F1EDED]">
              <h3 className="text-[14.5px] font-semibold text-[#111827]">Quỹ học bổng</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                    <th className="py-3 px-4">Tên học bổng</th>
                    <th className="py-3 px-4">Đối tác liên kết</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Giá trị</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                  {db.HocBong.map((hb) => (
                    <tr key={hb.MaHB} className="hover:bg-[#FCF8F8]">
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#111827]">{hb.TenHB}</div>
                        <div className="text-[12px] text-[#64748B]">{hb.NguonTaiTro}</div>
                      </td>
                      <td className="py-3 px-4 text-[13px]">
                        {hb.MaDoiTac ? (
                          <span className="text-[#475569]">{getDoiTacName(hb.MaDoiTac)}</span>
                        ) : canManageScholarships ? (
                          <button
                            type="button"
                            onClick={() => openEditHB(hb)}
                            className="inline-flex items-center gap-1 text-[#B81D24] font-medium hover:underline cursor-pointer"
                          >
                            <PencilLine className="h-3.5 w-3.5" />
                            Bổ sung đối tác
                          </button>
                        ) : (
                          <span className="text-[#94A3B8]">Nội bộ</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#111827] whitespace-nowrap">
                        {formatVND(hb.GiaTri)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedHBId(hb.MaHB)}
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
          </section>

          <section className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#F1EDED]">
              <h3 className="text-[14.5px] font-semibold text-[#111827]">
                Sinh viên đã nhận học bổng
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                    <th className="py-3 px-4">Sinh viên</th>
                    <th className="py-3 px-4">Học bổng</th>
                    <th className="py-3 px-4 whitespace-nowrap">Ngày cấp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                  {visibleAwards.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-[#64748B]">
                        Chưa có bản ghi nhận học bổng.
                      </td>
                    </tr>
                  ) : (
                    visibleAwards.map((aw) => {
                      const hb = db.HocBong.find((h) => h.MaHB === aw.MaHB);
                      return (
                        <tr key={`${aw.MaHB}-${aw.MaSV}-${aw.NgayCap}`} className="hover:bg-[#FCF8F8]">
                          <td className="py-3 px-4">
                            <span className="font-medium text-[#111827]">{getSinhVienName(aw.MaSV)}</span>
                            <span className="ml-2 font-mono text-[12px] text-[#64748B]">{aw.MaSV}</span>
                          </td>
                          <td className="py-3 px-4 text-[#334155]">{hb?.TenHB || aw.MaHB}</td>
                          <td className="py-3 px-4 font-mono text-[12.5px] text-[#475569] tabular-nums whitespace-nowrap">
                            {formatDateVN(aw.NgayCap)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Projects */}
      {tab === 'projects' && (
        <section className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">Tên dự án</th>
                  <th className="py-3 px-4">Nhà tài trợ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Kinh phí</th>
                  <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {visibleProjects.map((da) => (
                  <tr key={da.MaDA} className="hover:bg-[#FCF8F8]">
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#111827]">{da.TenDA}</div>
                      <div className="text-[12px] text-[#64748B]">{getDonViName(da.MaDonVi)}</div>
                    </td>
                    <td className="py-3 px-4 text-[#475569]">{da.NhaTaiTro}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#111827] whitespace-nowrap">
                      {formatCompactVND(da.KinhPhi)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusText label={da.TrangThai} tone={projectTone(da.TrangThai)} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedDAId(da.MaDA)}
                          className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Xem chi tiết
                        </button>
                        {canManageProjects && (
                          <button
                            type="button"
                            onClick={() => openEditDA(da)}
                            className="text-[12.5px] font-medium text-[#475569] hover:text-[#111827] hover:underline cursor-pointer"
                          >
                            Bổ sung
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Conferences */}
      {tab === 'conferences' && (
        <section className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">Tên hội thảo</th>
                  <th className="py-3 px-4 whitespace-nowrap">Ngày tổ chức</th>
                  <th className="py-3 px-4">Đối tác đồng tổ chức</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {visibleConferences.map((ht) => {
                  const partners = db.HoiThao_DoiTac.filter((l) => l.MaHT === ht.MaHT).map((l) =>
                    getDoiTacName(l.MaDoiTac)
                  );
                  return (
                    <tr key={ht.MaHT} className="hover:bg-[#FCF8F8]">
                      <td className="py-3 px-4 font-medium text-[#111827]">{ht.TenHT}</td>
                      <td className="py-3 px-4 font-mono text-[12.5px] text-[#475569] tabular-nums whitespace-nowrap">
                        {formatDateVN(ht.NgayToChuc)}
                      </td>
                      <td className="py-3 px-4 text-[13px]">
                        {partners.length > 0 ? (
                          <span className="text-[#475569]">{partners.join(', ')}</span>
                        ) : canManageConferences ? (
                          <button
                            type="button"
                            onClick={() => openEditHT(ht)}
                            className="inline-flex items-center gap-1 text-[#B81D24] font-medium hover:underline cursor-pointer"
                          >
                            <PencilLine className="h-3.5 w-3.5" />
                            Bổ sung đối tác
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedHTId(ht.MaHT)}
                            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Xem chi tiết
                          </button>
                          {canManageConferences && (
                            <button
                              type="button"
                              onClick={() => openEditHT(ht)}
                              className="text-[12.5px] font-medium text-[#475569] hover:text-[#111827] hover:underline cursor-pointer"
                            >
                              Sửa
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
        </section>
      )}

      {/* Translations */}
      {tab === 'translations' && (
        <section className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">Nội dung yêu cầu</th>
                  <th className="py-3 px-4 whitespace-nowrap">Cán bộ dịch</th>
                  <th className="py-3 px-4 whitespace-nowrap">Hạn hoàn thành</th>
                  <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {visibleTranslations.map((yc) => {
                  const dLeft = daysUntil(yc.HanHoanThanh);
                  return (
                    <tr key={yc.MaYC} className="hover:bg-[#FCF8F8]">
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#111827]">{yc.TieuDe}</div>
                        <div className="text-[12px] text-[#64748B]">
                          {yc.LoaiYC} · {yc.MaHT ? yc.MaHT : 'Chưa gắn hội thảo'}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[13px]">
                        {yc.MaCB ? (
                          <span className="text-[#334155]">{getCanBoName(yc.MaCB)}</span>
                        ) : canAssignTranslation ? (
                          <button
                            type="button"
                            onClick={() => openEditYC(yc)}
                            className="inline-flex items-center gap-1 text-[#B81D24] font-medium hover:underline cursor-pointer"
                          >
                            <PencilLine className="h-3.5 w-3.5" />
                            Bổ sung người dịch
                          </button>
                        ) : (
                          <span className="text-[#94A3B8]">Chưa phân công</span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono text-[12.5px] text-[#111827] tabular-nums">
                          {formatDateVN(yc.HanHoanThanh)}
                        </div>
                        {yc.TrangThai !== 'Hoàn thành' && (
                          <div
                            className={`text-[11.5px] ${
                              dLeft <= 10 ? 'text-[#B91C1C] font-medium' : 'text-[#64748B]'
                            }`}
                          >
                            {formatRemainingLabel(dLeft)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusText label={yc.TrangThai} tone={translationTone(yc.TrangThai)} />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedYCId(yc.MaYC)}
                            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Xem chi tiết
                          </button>
                          {canEditTranslation(yc) && (
                            <button
                              type="button"
                              onClick={() => openEditYC(yc)}
                              className="text-[12.5px] font-medium text-[#475569] hover:text-[#111827] hover:underline cursor-pointer"
                            >
                              {canAssignTranslation ? 'Bổ sung' : 'Cập nhật'}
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
        </section>
      )}

      {/* International Students */}
      {tab === 'intl-students' && (
        <section className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">Họ tên & quốc tịch</th>
                  <th className="py-3 px-4">Chương trình</th>
                  <th className="py-3 px-4 whitespace-nowrap">Hạn Visa</th>
                  <th className="py-3 px-4 whitespace-nowrap">Hạn Bảo hiểm</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {visibleIntlStudents.map((sv) => {
                  const visaDays = daysUntil(sv.HanVisa);
                  const insDays = daysUntil(sv.HanBaoHiem);
                  return (
                    <tr key={sv.MaSVQT} className="hover:bg-[#FCF8F8]">
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#111827]">{sv.HoTen}</div>
                        <div className="text-[12px] text-[#64748B]">{sv.QuocTich} · {sv.DienHoc}</div>
                      </td>
                      <td className="py-3 px-4 text-[13px] whitespace-nowrap">
                        {sv.MaCT ? (
                          <span className="font-mono text-[#334155]">{sv.MaCT}</span>
                        ) : canManageIntlStudents ? (
                          <button
                            type="button"
                            onClick={() => openEditSVQT(sv)}
                            className="inline-flex items-center gap-1 text-[#B81D24] font-medium hover:underline cursor-pointer"
                          >
                            <PencilLine className="h-3.5 w-3.5" />
                            Bổ sung CT
                          </button>
                        ) : (
                          <span className="text-[#94A3B8]">Chưa gắn CT</span>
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
                            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Xem chi tiết
                          </button>
                          {canManageIntlStudents && (
                            <button
                              type="button"
                              onClick={() => openEditSVQT(sv)}
                              className="text-[12.5px] font-medium text-[#475569] hover:text-[#111827] hover:underline cursor-pointer"
                            >
                              Bổ sung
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
        </section>
      )}

      {/* ERD v5 (42 bảng + 4 SQL Views) & Log */}
      {tab === 'erd-log' && (
        <div className="space-y-6">
          <V5DatabaseExplorer />

          <V5ErdDiagram />

          <section className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#F1EDED]">
              <h3 className="text-[15px] font-semibold text-[#111827]">Nhật ký thao tác</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                    <th className="py-3 px-4 whitespace-nowrap">Thời gian</th>
                    <th className="py-3 px-4 whitespace-nowrap">Người thực hiện</th>
                    <th className="py-3 px-4 whitespace-nowrap">Bảng</th>
                    <th className="py-3 px-4 whitespace-nowrap">Hành động</th>
                    <th className="py-3 px-4">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EDED] text-[13px]">
                  {db.NhatKy.map((nk) => (
                    <tr key={nk.id} className="hover:bg-[#FCF8F8]">
                      <td className="py-2.5 px-4 font-mono text-[12px] text-[#64748B] tabular-nums whitespace-nowrap">
                        {nk.thoiGian}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="font-medium text-[#111827]">{nk.nguoiThucHien}</span>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[12px] text-[#B81D24] whitespace-nowrap">
                        {nk.bang}
                      </td>
                      <td className="py-2.5 px-4 text-[#334155] whitespace-nowrap">{nk.hanhDong}</td>
                      <td className="py-2.5 px-4 text-[#334155]">{nk.moTa}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* DETAIL DRAWERS */}
      <Drawer
        open={Boolean(selectedHB)}
        onClose={() => setSelectedHBId(null)}
        title={selectedHB?.TenHB || ''}
        subtitle={selectedHB ? `${selectedHB.MaHB} · ${formatVND(selectedHB.GiaTri)}` : ''}
      >
        {selectedHB && (() => {
          const recipients = db.NhanHocBong.filter((n) => n.MaHB === selectedHB.MaHB);
          return (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-4 text-[13px]">
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Nguồn tài trợ</div>
                  <div className="text-[#111827] mt-0.5">{selectedHB.NguonTaiTro}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Đối tác liên kết</div>
                  <div className="text-[#111827] mt-0.5">
                    {selectedHB.MaDoiTac ? getDoiTacName(selectedHB.MaDoiTac) : 'Chưa gắn đối tác'}
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">
                  Danh sách nhận ({recipients.length})
                </h3>
                {recipients.length === 0 ? (
                  <p className="text-[13px] text-[#64748B]">Chưa có sinh viên nhận quỹ này.</p>
                ) : (
                  <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
                    {recipients.map((r) => (
                      <div key={`${r.MaSV}-${r.NgayCap}`} className="py-2.5 flex justify-between text-[13px]">
                        <span>{getSinhVienName(r.MaSV)} ({r.MaSV})</span>
                        <span className="font-mono text-[#64748B]">{formatDateVN(r.NgayCap)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {canManageScholarships && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => openEditHB(selectedHB)}
                    className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
                  >
                    Bổ sung / Sửa học bổng
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </Drawer>

      <Drawer
        open={Boolean(selectedDA)}
        onClose={() => setSelectedDAId(null)}
        title={selectedDA?.TenDA || ''}
        subtitle={selectedDA ? `${selectedDA.MaDA} · ${selectedDA.NhaTaiTro}` : ''}
      >
        {selectedDA && (() => {
          const members = db.DuAn_ThanhVien.filter((m) => m.MaDA === selectedDA.MaDA);
          const partners = db.DuAn_DoiTac.filter((p) => p.MaDA === selectedDA.MaDA);
          return (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-4 text-[13px]">
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Kinh phí</div>
                  <div className="font-mono font-semibold text-[#111827] mt-0.5">{formatVND(selectedDA.KinhPhi)}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Trạng thái</div>
                  <StatusText label={selectedDA.TrangThai} tone={projectTone(selectedDA.TrangThai)} className="mt-0.5" />
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Đơn vị chủ trì</div>
                  <div className="text-[#111827] mt-0.5">{getDonViName(selectedDA.MaDonVi)}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Thời gian</div>
                  <div className="font-mono text-[#111827] mt-0.5">
                    {formatDateVN(selectedDA.NgayBatDau)} – {formatDateVN(selectedDA.NgayKetThuc)}
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">
                  Đối tác tham gia ({partners.length})
                </h3>
                <p className="text-[13px] text-[#334155]">
                  {partners.map((p) => getDoiTacName(p.MaDoiTac)).join(' · ') || 'Chưa gắn đối tác'}
                </p>
              </div>
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">
                  Thành viên ({members.length})
                </h3>
                <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
                  {members.map((m) => (
                    <div key={m.MaCB} className="py-2 flex justify-between text-[13px]">
                      <span className="font-medium text-[#111827]">{getCanBoName(m.MaCB)}</span>
                      <span className="text-[#64748B]">{m.VaiTro}</span>
                    </div>
                  ))}
                </div>
              </div>
              {canManageProjects && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => openEditDA(selectedDA)}
                    className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
                  >
                    Bổ sung / Cập nhật dự án
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </Drawer>

      <Drawer
        open={Boolean(selectedHT)}
        onClose={() => setSelectedHTId(null)}
        title={selectedHT?.TenHT || ''}
        subtitle={selectedHT ? `${selectedHT.MaHT} · ${formatDateVN(selectedHT.NgayToChuc)}` : ''}
      >
        {selectedHT && (() => {
          const partners = db.HoiThao_DoiTac.filter((l) => l.MaHT === selectedHT.MaHT);
          const trans = db.YeuCauDichThuat.filter((y) => y.MaHT === selectedHT.MaHT);
          return (
            <div className="space-y-5">
              <div className="text-[13px] text-[#334155]">
                <span className="text-[#64748B]">Đơn vị chủ trì: </span>
                <span className="font-medium text-[#111827]">{getDonViName(selectedHT.MaDonVi)}</span>
              </div>
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-1.5">
                  Đối tác đồng tổ chức ({partners.length})
                </h3>
                <p className="text-[13px] text-[#334155]">
                  {partners.map((p) => getDoiTacName(p.MaDoiTac)).join(' · ') || 'Chưa gắn đối tác'}
                </p>
              </div>
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">
                  Yêu cầu dịch thuật gắn hội thảo ({trans.length})
                </h3>
                {trans.length === 0 ? (
                  <p className="text-[13px] text-[#64748B]">Chưa có yêu cầu dịch thuật.</p>
                ) : (
                  <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
                    {trans.map((t) => (
                      <div key={t.MaYC} className="py-2.5 flex justify-between gap-3 text-[13px]">
                        <span>{t.TieuDe}</span>
                        <StatusText label={t.TrangThai} tone={translationTone(t.TrangThai)} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {canManageConferences && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => openEditHT(selectedHT)}
                    className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] cursor-pointer"
                  >
                    Bổ sung / Sửa hội thảo
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </Drawer>

      <Drawer
        open={Boolean(selectedYC)}
        onClose={() => setSelectedYCId(null)}
        title={selectedYC?.TieuDe || ''}
        subtitle={selectedYC ? `${selectedYC.MaYC} · ${selectedYC.LoaiYC}` : ''}
      >
        {selectedYC && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-4 text-[13px]">
              <div>
                <div className="text-[11.5px] text-[#64748B]">Đơn vị gửi</div>
                <div className="text-[#111827] mt-0.5">{getDonViName(selectedYC.MaDonVi)}</div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">Hội thảo liên quan</div>
                <div className="font-mono text-[#111827] mt-0.5">{selectedYC.MaHT || 'Chưa gắn'}</div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">Người dịch</div>
                <div className="text-[#111827] mt-0.5">{selectedYC.MaCB ? getCanBoName(selectedYC.MaCB) : 'Chưa phân công'}</div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">Hạn hoàn thành</div>
                <div className="font-mono text-[#111827] mt-0.5">{formatDateVN(selectedYC.HanHoanThanh)}</div>
              </div>
              <div className="col-span-2">
                <div className="text-[11.5px] text-[#64748B]">Trạng thái</div>
                <StatusText
                  label={selectedYC.TrangThai}
                  tone={translationTone(selectedYC.TrangThai)}
                  className="mt-0.5"
                />
              </div>
            </div>
            {canEditTranslation(selectedYC) && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => openEditYC(selectedYC)}
                  className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] cursor-pointer"
                >
                  {canAssignTranslation ? 'Bổ sung / Phân công' : 'Cập nhật tiến độ'}
                </button>
              </div>
            )}
          </div>
        )}
      </Drawer>

      <Drawer
        open={Boolean(selectedSVQT)}
        onClose={() => setSelectedSVQTId(null)}
        title={selectedSVQT?.HoTen || ''}
        subtitle={selectedSVQT ? `${selectedSVQT.MaSVQT} · ${selectedSVQT.QuocTich} · ${selectedSVQT.DienHoc}` : ''}
      >
        {selectedSVQT && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-4 text-[13px]">
              <div>
                <div className="text-[11.5px] text-[#64748B]">Đối tác cử đi</div>
                <div className="text-[#111827] mt-0.5">{getDoiTacName(selectedSVQT.MaDoiTac)}</div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">Đơn vị tiếp nhận</div>
                <div className="text-[#111827] mt-0.5">{getDonViName(selectedSVQT.MaDonVi)}</div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">Chương trình</div>
                <div className="font-mono text-[#111827] mt-0.5">{selectedSVQT.MaCT || 'Chưa bổ sung'}</div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">Chuyên viên phụ trách</div>
                <div className="text-[#111827] mt-0.5">{getCanBoName(selectedSVQT.MaCB)}</div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">Hộ chiếu / Hạn</div>
                <div className="font-mono text-[#111827] mt-0.5">
                  {selectedSVQT.SoHoChieu} ({formatDateVN(selectedSVQT.HanHoChieu)})
                </div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">Hạn Visa</div>
                <StatusText
                  label={`${formatDateVN(selectedSVQT.HanVisa)} · ${formatRemainingLabel(daysUntil(selectedSVQT.HanVisa))}`}
                  tone={
                    daysUntil(selectedSVQT.HanVisa) <= 20
                      ? 'danger'
                      : daysUntil(selectedSVQT.HanVisa) <= 90
                      ? 'warning'
                      : 'success'
                  }
                  className="mt-0.5"
                />
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">Hạn Bảo hiểm</div>
                <StatusText
                  label={`${formatDateVN(selectedSVQT.HanBaoHiem)} · ${formatRemainingLabel(daysUntil(selectedSVQT.HanBaoHiem))}`}
                  tone={
                    daysUntil(selectedSVQT.HanBaoHiem) <= 20
                      ? 'danger'
                      : daysUntil(selectedSVQT.HanBaoHiem) <= 90
                      ? 'warning'
                      : 'success'
                  }
                  className="mt-0.5"
                />
              </div>
            </div>
            {canManageIntlStudents && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => openEditSVQT(selectedSVQT)}
                  className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
                >
                  Bổ sung chương trình / Gia hạn
                </button>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* MODALS */}
      <Modal
        open={hbModalOpen}
        onClose={() => setHbModalOpen(false)}
        title={editingHB ? `Cập nhật học bổng ${editingHB.MaHB}` : 'Thêm quỹ học bổng mới'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const payload = {
              TenHB: hbForm.TenHB,
              NguonTaiTro: hbForm.NguonTaiTro,
              GiaTri: Number(hbForm.GiaTri),
              MaDoiTac: hbForm.MaDoiTac || null,
            };
            const res = editingHB ? updateHocBong(editingHB.MaHB, payload) : addHocBong(payload);
            if (!res.ok) return setFormError(res.error || 'Không thể lưu học bổng.');
            setFormError('');
            setHbModalOpen(false);
          }}
          className="space-y-4"
        >
          {formError && (
            <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[13px] text-[#B91C1C]">
              {formError}
            </p>
          )}
          <div>
            <label className="block text-[12px] font-medium text-[#475569] mb-1">Tên học bổng *</label>
            <input
              required
              placeholder="Ví dụ: Học bổng trao đổi ASEAN"
              value={hbForm.TenHB}
              onChange={(e) => setHbForm((f) => ({ ...f, TenHB: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] focus:border-[#B81D24] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#475569] mb-1">Nguồn tài trợ *</label>
            <input
              required
              placeholder="Ví dụ: Quỹ JASSO / Đối tác"
              value={hbForm.NguonTaiTro}
              onChange={(e) => setHbForm((f) => ({ ...f, NguonTaiTro: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] focus:border-[#B81D24] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Giá trị (VNĐ) *</label>
              <input
                type="number"
                min={1}
                required
                value={hbForm.GiaTri}
                onChange={(e) => setHbForm((f) => ({ ...f, GiaTri: Number(e.target.value) }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] font-mono focus:border-[#B81D24] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Đối tác liên kết</label>
              <select
                value={hbForm.MaDoiTac}
                onChange={(e) => setHbForm((f) => ({ ...f, MaDoiTac: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
              >
                <option value="">Không gắn đối tác</option>
                {db.DoiTac.map((d) => (
                  <option key={d.MaDoiTac} value={d.MaDoiTac}>
                    {d.TenDoiTac}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setHbModalOpen(false)} className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] cursor-pointer">
              Hủy
            </button>
            <button type="submit" className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] cursor-pointer">
              Lưu
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={awardOpen} onClose={() => setAwardOpen(false)} title="Ghi nhận trao học bổng">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = awardHocBong(awardForm.MaHB, awardForm.MaSV, awardForm.NgayCap);
            if (!res.ok) return setFormError(res.error || 'Không thể ghi nhận học bổng.');
            setFormError('');
            setAwardOpen(false);
          }}
          className="space-y-4"
        >
          {formError && (
            <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[13px] text-[#B91C1C]">
              {formError}
            </p>
          )}
          <div>
            <label className="block text-[12px] font-medium text-[#475569] mb-1">Quỹ học bổng *</label>
            <select
              value={awardForm.MaHB}
              onChange={(e) => setAwardForm((f) => ({ ...f, MaHB: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
            >
              {db.HocBong.map((h) => (
                <option key={h.MaHB} value={h.MaHB}>{h.MaHB} — {h.TenHB}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#475569] mb-1">Sinh viên nhận *</label>
            <select
              value={awardForm.MaSV}
              onChange={(e) => setAwardForm((f) => ({ ...f, MaSV: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
            >
              {db.SinhVien.map((s) => (
                <option key={s.MaSV} value={s.MaSV}>{s.MaSV} — {s.HoTen}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#475569] mb-1">Ngày cấp *</label>
            <input
              type="date"
              required
              value={awardForm.NgayCap}
              onChange={(e) => setAwardForm((f) => ({ ...f, NgayCap: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] focus:border-[#B81D24] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAwardOpen(false)} className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] cursor-pointer">Hủy</button>
            <button type="submit" className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] cursor-pointer">Ghi nhận</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={projectOpen}
        onClose={() => setProjectOpen(false)}
        title={editingDA ? `Cập nhật dự án ${editingDA.MaDA}` : 'Thêm dự án quốc tế mới'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const doiTacIds = projectForm.doiTacId ? [projectForm.doiTacId] : [];
            const res = editingDA
              ? updateDuAn(
                  editingDA.MaDA,
                  {
                    TenDA: projectForm.TenDA,
                    NhaTaiTro: projectForm.NhaTaiTro,
                    KinhPhi: Number(projectForm.KinhPhi),
                    NgayBatDau: projectForm.NgayBatDau,
                    NgayKetThuc: projectForm.NgayKetThuc,
                    TrangThai: projectForm.TrangThai,
                    MaDonVi: projectForm.MaDonVi,
                    MaCB: projectForm.MaCB,
                  },
                  doiTacIds
                )
              : addDuAn(
                  {
                    TenDA: projectForm.TenDA,
                    NhaTaiTro: projectForm.NhaTaiTro,
                    KinhPhi: Number(projectForm.KinhPhi),
                    NgayBatDau: projectForm.NgayBatDau,
                    NgayKetThuc: projectForm.NgayKetThuc,
                    TrangThai: projectForm.TrangThai,
                    MaDonVi: projectForm.MaDonVi,
                    MaCB: projectForm.MaCB,
                  },
                  doiTacIds,
                  [projectForm.MaCB]
                );
            if (!res.ok) return setFormError(res.error || 'Không thể lưu dự án.');
            setFormError('');
            setProjectOpen(false);
          }}
          className="space-y-4"
        >
          {formError && (
            <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[13px] text-[#B91C1C]">
              {formError}
            </p>
          )}
          <div>
            <label className="block text-[12px] font-medium text-[#475569] mb-1">Tên dự án *</label>
            <input
              required
              placeholder="Ví dụ: Xây dựng năng lực chuyển đổi số"
              value={projectForm.TenDA}
              onChange={(e) => setProjectForm((f) => ({ ...f, TenDA: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] focus:border-[#B81D24] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Nhà tài trợ *</label>
              <input
                required
                placeholder="Tên tổ chức tài trợ"
                value={projectForm.NhaTaiTro}
                onChange={(e) => setProjectForm((f) => ({ ...f, NhaTaiTro: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] focus:border-[#B81D24] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Kinh phí (VNĐ) *</label>
              <input
                type="number"
                min={1}
                required
                value={projectForm.KinhPhi}
                onChange={(e) => setProjectForm((f) => ({ ...f, KinhPhi: Number(e.target.value) }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] font-mono focus:border-[#B81D24] focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Ngày bắt đầu *</label>
              <input
                type="date"
                required
                value={projectForm.NgayBatDau}
                onChange={(e) => setProjectForm((f) => ({ ...f, NgayBatDau: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] focus:border-[#B81D24] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Ngày kết thúc *</label>
              <input
                type="date"
                required
                value={projectForm.NgayKetThuc}
                onChange={(e) => setProjectForm((f) => ({ ...f, NgayKetThuc: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] focus:border-[#B81D24] focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Đơn vị chủ trì *</label>
              <select
                value={projectForm.MaDonVi}
                onChange={(e) => setProjectForm((f) => ({ ...f, MaDonVi: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
              >
                {db.DonVi.map((d) => <option key={d.MaDonVi} value={d.MaDonVi}>{d.TenDonVi}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Chủ nhiệm dự án *</label>
              <select
                value={projectForm.MaCB}
                onChange={(e) => setProjectForm((f) => ({ ...f, MaCB: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
              >
                {db.CanBo.map((cb) => <option key={cb.MaCB} value={cb.MaCB}>{cb.HoTen}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Đối tác tham gia</label>
              <select
                value={projectForm.doiTacId}
                onChange={(e) => setProjectForm((f) => ({ ...f, doiTacId: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
              >
                <option value="">Chưa gắn đối tác</option>
                {db.DoiTac.map((d) => <option key={d.MaDoiTac} value={d.MaDoiTac}>{d.TenDoiTac}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Trạng thái *</label>
              <select
                value={projectForm.TrangThai}
                onChange={(e) => setProjectForm((f) => ({ ...f, TrangThai: e.target.value as DuAn['TrangThai'] }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
              >
                <option value="Đề xuất">Đề xuất</option>
                <option value="Đang triển khai">Đang triển khai</option>
                <option value="Tạm dừng">Tạm dừng</option>
                <option value="Hoàn thành">Hoàn thành</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setProjectOpen(false)} className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] cursor-pointer">Hủy</button>
            <button type="submit" className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] cursor-pointer">Lưu dự án</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={confOpen}
        onClose={() => setConfOpen(false)}
        title={editingHT ? `Cập nhật hội thảo ${editingHT.MaHT}` : 'Thêm hội thảo quốc tế mới'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = editingHT
              ? updateHoiThao(editingHT.MaHT, { TenHT: confForm.TenHT, NgayToChuc: confForm.NgayToChuc, MaDonVi: confForm.MaDonVi }, confForm.doiTacIds)
              : addHoiThao({ TenHT: confForm.TenHT, NgayToChuc: confForm.NgayToChuc, MaDonVi: confForm.MaDonVi }, confForm.doiTacIds);
            if (!res.ok) return setFormError(res.error || 'Không thể lưu hội thảo.');
            setFormError('');
            setConfOpen(false);
          }}
          className="space-y-4"
        >
          {formError && (
            <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[13px] text-[#B91C1C]">
              {formError}
            </p>
          )}
          <div>
            <label className="block text-[12px] font-medium text-[#475569] mb-1">Tên hội thảo *</label>
            <input
              required
              placeholder="Tên hội thảo quốc tế"
              value={confForm.TenHT}
              onChange={(e) => setConfForm((f) => ({ ...f, TenHT: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] focus:border-[#B81D24] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Ngày tổ chức *</label>
              <input
                type="date"
                required
                value={confForm.NgayToChuc}
                onChange={(e) => setConfForm((f) => ({ ...f, NgayToChuc: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] focus:border-[#B81D24] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Đơn vị chủ trì *</label>
              <select
                value={confForm.MaDonVi}
                onChange={(e) => setConfForm((f) => ({ ...f, MaDonVi: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
              >
                {db.DonVi.map((d) => <option key={d.MaDonVi} value={d.MaDonVi}>{d.TenDonVi}</option>)}
              </select>
            </div>
          </div>
          <div>
            <div className="text-[12px] font-medium text-[#475569] mb-2">Đối tác đồng tổ chức</div>
            <div className="flex flex-wrap gap-2">
              {db.DoiTac.map((dt) => {
                const checked = confForm.doiTacIds.includes(dt.MaDoiTac);
                return (
                  <button
                    key={dt.MaDoiTac}
                    type="button"
                    onClick={() =>
                      setConfForm((f) => ({
                        ...f,
                        doiTacIds: checked ? f.doiTacIds.filter((id) => id !== dt.MaDoiTac) : [...f.doiTacIds, dt.MaDoiTac],
                      }))
                    }
                    className={`rounded-md px-2.5 py-1 text-[12px] border cursor-pointer ${
                      checked ? 'border-[#B81D24] bg-[#FDF2F2] text-[#B81D24] font-medium' : 'border-[#E6E2E2] text-[#475569] hover:border-[#CBD5E1]'
                    }`}
                  >
                    {dt.TenDoiTac}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setConfOpen(false)} className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] cursor-pointer">Hủy</button>
            <button type="submit" className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] cursor-pointer">Lưu hội thảo</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={transOpen}
        onClose={() => setTransOpen(false)}
        title={editingYC ? `Cập nhật yêu cầu ${editingYC.MaYC}` : 'Gửi yêu cầu dịch thuật'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = editingYC
              ? updateYeuCauDich(editingYC.MaYC, {
                  TieuDe: transForm.TieuDe,
                  MaDonVi: transForm.MaDonVi,
                  MaHT: transForm.MaHT || null,
                  LoaiYC: transForm.LoaiYC,
                  ...(canAssignTranslation ? { MaCB: transForm.MaCB || null } : {}),
                  HanHoanThanh: transForm.HanHoanThanh,
                  TrangThai: transForm.TrangThai,
                })
              : addYeuCauDich({
                  TieuDe: transForm.TieuDe,
                  MaDonVi: transForm.MaDonVi,
                  MaHT: transForm.MaHT || null,
                  LoaiYC: transForm.LoaiYC,
                  MaCB: canAssignTranslation ? transForm.MaCB || null : null,
                  HanHoanThanh: transForm.HanHoanThanh,
                });
            if (!res.ok) return setFormError(res.error || 'Không thể lưu yêu cầu dịch.');
            setFormError('');
            setTransOpen(false);
          }}
          className="space-y-4"
        >
          {formError && (
            <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[13px] text-[#B91C1C]">
              {formError}
            </p>
          )}
          <div>
            <label className="block text-[12px] font-medium text-[#475569] mb-1">Nội dung yêu cầu dịch *</label>
            <input
              required
              placeholder="Mô tả tài liệu hoặc phiên họp cần dịch"
              value={transForm.TieuDe}
              onChange={(e) => setTransForm((f) => ({ ...f, TieuDe: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] focus:border-[#B81D24] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Đơn vị gửi *</label>
              <select
                value={transForm.MaDonVi}
                onChange={(e) => setTransForm((f) => ({ ...f, MaDonVi: e.target.value }))}
                disabled={policy.scopeMode === 'unit' || policy.scopeMode === 'staff'}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white disabled:bg-[#F8F6F6] focus:border-[#B81D24] focus:outline-none"
              >
                {db.DonVi.map((d) => <option key={d.MaDonVi} value={d.MaDonVi}>{d.TenDonVi}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Loại yêu cầu *</label>
              <select
                value={transForm.LoaiYC}
                onChange={(e) => setTransForm((f) => ({ ...f, LoaiYC: e.target.value as YeuCauDichThuat['LoaiYC'] }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
              >
                <option value="Biên dịch tài liệu">Biên dịch tài liệu</option>
                <option value="Phiên dịch hội thảo">Phiên dịch hội thảo</option>
                <option value="Dịch công chứng">Dịch công chứng</option>
                <option value="Dịch thỏa thuận">Dịch thỏa thuận</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Hội thảo liên quan</label>
              <select
                value={transForm.MaHT}
                onChange={(e) => setTransForm((f) => ({ ...f, MaHT: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
              >
                <option value="">Không gắn hội thảo</option>
                {db.HoiThao.map((h) => <option key={h.MaHT} value={h.MaHT}>{h.MaHT} — {h.TenHT}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Hạn hoàn thành *</label>
              <input
                type="date"
                required
                value={transForm.HanHoanThanh}
                onChange={(e) => setTransForm((f) => ({ ...f, HanHoanThanh: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] focus:border-[#B81D24] focus:outline-none"
              />
            </div>
          </div>
          {canAssignTranslation && (
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Cán bộ phụ trách dịch</label>
              <select
                value={transForm.MaCB}
                onChange={(e) => setTransForm((f) => ({ ...f, MaCB: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
              >
                <option value="">Chưa phân công</option>
                {db.CanBo.map((cb) => <option key={cb.MaCB} value={cb.MaCB}>{cb.HoTen}</option>)}
              </select>
            </div>
          )}
          {editingYC && (canAssignTranslation || policy.scopeMode === 'staff') && (
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Trạng thái</label>
              <select
                value={transForm.TrangThai}
                onChange={(e) => setTransForm((f) => ({ ...f, TrangThai: e.target.value as TrangThaiDichThuat }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
              >
                {canAssignTranslation && <option value="Chờ phân công">Chờ phân công</option>}
                <option value="Đang dịch">Đang dịch</option>
                <option value="Hoàn thành">Hoàn thành</option>
              </select>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTransOpen(false)} className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] cursor-pointer">Hủy</button>
            <button type="submit" className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] cursor-pointer">Lưu</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={svqtOpen}
        onClose={() => setSvqtOpen(false)}
        title={editingSVQT ? `Bổ sung / gia hạn ${editingSVQT.MaSVQT}` : 'Nhập hồ sơ sinh viên quốc tế'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const payload = { ...svqtForm, MaCT: svqtForm.MaCT || null };
            const res = editingSVQT
              ? updateSinhVienQuocTe(editingSVQT.MaSVQT, payload)
              : addSinhVienQuocTe(payload);
            if (!res.ok) return setFormError(res.error || 'Không thể lưu hồ sơ sinh viên quốc tế.');
            setFormError('');
            setSvqtOpen(false);
          }}
          className="space-y-4"
        >
          {formError && (
            <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[13px] text-[#B91C1C]">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Họ và tên *</label>
              <input
                required
                placeholder="Họ và tên sinh viên"
                value={svqtForm.HoTen}
                onChange={(e) => setSvqtForm((f) => ({ ...f, HoTen: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] focus:border-[#B81D24] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Quốc tịch *</label>
              <input
                required
                placeholder="Ví dụ: Nhật Bản"
                value={svqtForm.QuocTich}
                onChange={(e) => setSvqtForm((f) => ({ ...f, QuocTich: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] focus:border-[#B81D24] focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Số hộ chiếu *</label>
              <input
                required
                placeholder="Ví dụ: TZ1234567"
                value={svqtForm.SoHoChieu}
                onChange={(e) => setSvqtForm((f) => ({ ...f, SoHoChieu: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] font-mono focus:border-[#B81D24] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Diện học *</label>
              <select
                value={svqtForm.DienHoc}
                onChange={(e) => setSvqtForm((f) => ({ ...f, DienHoc: e.target.value as SinhVienQuocTe['DienHoc'] }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
              >
                <option value="Trao đổi">Trao đổi</option>
                <option value="Liên kết">Liên kết</option>
                <option value="Hiệp định">Hiệp định</option>
                <option value="Tự túc">Tự túc</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Đối tác cử đi *</label>
              <select
                value={svqtForm.MaDoiTac}
                onChange={(e) => setSvqtForm((f) => ({ ...f, MaDoiTac: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
              >
                {db.DoiTac.map((d) => <option key={d.MaDoiTac} value={d.MaDoiTac}>{d.TenDoiTac}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Chương trình</label>
              <select
                value={svqtForm.MaCT}
                onChange={(e) => setSvqtForm((f) => ({ ...f, MaCT: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
              >
                <option value="">Chưa gắn chương trình</option>
                {db.ChuongTrinh.map((c) => <option key={c.MaCT} value={c.MaCT}>{c.MaCT} — {c.TenCT}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Đơn vị tiếp nhận *</label>
              <select
                value={svqtForm.MaDonVi}
                onChange={(e) => setSvqtForm((f) => ({ ...f, MaDonVi: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
              >
                {db.DonVi.map((d) => <option key={d.MaDonVi} value={d.MaDonVi}>{d.TenDonVi}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1">Chuyên viên phụ trách *</label>
              <select
                value={svqtForm.MaCB}
                onChange={(e) => setSvqtForm((f) => ({ ...f, MaCB: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white focus:border-[#B81D24] focus:outline-none"
              >
                {db.CanBo.map((cb) => <option key={cb.MaCB} value={cb.MaCB}>{cb.HoTen}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11.5px] text-[#64748B] mb-1">Hạn hộ chiếu *</label>
              <input
                type="date"
                required
                value={svqtForm.HanHoChieu}
                onChange={(e) => setSvqtForm((f) => ({ ...f, HanHoChieu: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-[12.5px] focus:border-[#B81D24] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11.5px] text-[#64748B] mb-1">Hạn Visa *</label>
              <input
                type="date"
                required
                value={svqtForm.HanVisa}
                onChange={(e) => setSvqtForm((f) => ({ ...f, HanVisa: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-[12.5px] focus:border-[#B81D24] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11.5px] text-[#64748B] mb-1">Hạn bảo hiểm *</label>
              <input
                type="date"
                required
                value={svqtForm.HanBaoHiem}
                onChange={(e) => setSvqtForm((f) => ({ ...f, HanBaoHiem: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-[12.5px] focus:border-[#B81D24] focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSvqtOpen(false)} className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] cursor-pointer">Hủy</button>
            <button type="submit" className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] cursor-pointer">Lưu hồ sơ</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
