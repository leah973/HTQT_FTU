import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Eye, FileText, Loader2, PencilLine, Plus, Search, Upload, X } from 'lucide-react';
import { useFtuData } from '../context/FtuDataContext';
import { getRolePolicy } from '../config/roleAccess';
import { ChuongTrinh, CongNhanDiem, HoSoDangKy, TrangThaiHoSo } from '../types/erd';
import {
  computeEffectiveAgreementStatus,
  convertScore10To4,
  daysUntil,
  formatDateVN,
} from '../utils/dateAndCsv';
import { Drawer, Modal } from '../components/Modal';
import { StatusText, applicationTone, creditTone } from '../components/StatusText';

type ExchangeTab = 'applications' | 'status' | 'programs' | 'credits' | 'equivalents';

type MobilityStageKey = 'submitted' | 'nominated' | 'abroad' | 'returned' | 'withdrawn';

function formatTermLabel(term: string | null | undefined, en: boolean): string {
  if (!term) return '—';
  if (term.length === 5) {
    const year = term.slice(0, 4);
    const sem = term.slice(4);
    return en ? `Term ${sem} (${year})` : `HK${sem} · ${year}`;
  }
  return term;
}

function getMobilityStage(reqStatus: string): {
  key: MobilityStageKey;
  step: number;
  labelVi: string;
  labelEn: string;
  tone: 'neutral' | 'warning' | 'success' | 'danger';
} {
  switch (reqStatus) {
    case 'selected':
    case 'nominated':
      return {
        key: 'nominated',
        step: 2,
        labelVi: reqStatus === 'selected' ? 'Đã trúng tuyển' : 'Đã đề cử đối tác',
        labelEn: reqStatus === 'selected' ? 'Selected' : 'Nominated',
        tone: 'warning',
      };
    case 'accepted':
      return {
        key: 'abroad',
        step: 3,
        labelVi: 'Đang đi trao đổi',
        labelEn: 'Currently Abroad',
        tone: 'success',
      };
    case 'extended':
      return {
        key: 'abroad',
        step: 3,
        labelVi: 'Đang trao đổi (gia hạn)',
        labelEn: 'Abroad (Extended)',
        tone: 'warning',
      };
    case 'returned':
      return {
        key: 'returned',
        step: 4,
        labelVi: 'Đã hoàn thành & về nước',
        labelEn: 'Returned',
        tone: 'success',
      };
    case 'rejected':
    case 'cancelled':
      return {
        key: 'withdrawn',
        step: 0,
        labelVi: reqStatus === 'cancelled' ? 'Đã hủy trao đổi' : 'Không trúng tuyển',
        labelEn: reqStatus === 'cancelled' ? 'Cancelled' : 'Rejected',
        tone: 'danger',
      };
    case 'submitted':
    default:
      return {
        key: 'submitted',
        step: 1,
        labelVi: 'Đang chờ xét duyệt',
        labelEn: 'Pending Review',
        tone: 'neutral',
      };
  }
}

function getChangeReqLabel(reqType: string, en: boolean): string {
  switch (reqType) {
    case 'extension':
      return en ? 'Extension Request' : 'Đề nghị gia hạn';
    case 'return':
      return en ? 'Return Report' : 'Báo cáo về nước';
    case 'cancellation':
      return en ? 'Cancellation Request' : 'Đề nghị hủy trao đổi';
    default:
      return reqType;
  }
}

const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024;
const SAFE_PDF_URL_RE = /^\/api\/uploads\/pdf\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/i;

function isSafePdfUrl(url?: string | null): url is string {
  return Boolean(url && SAFE_PDF_URL_RE.test(url));
}

function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validatePdfSelection(file: File): string | null {
  const isPdfName = file.name.toLowerCase().endsWith('.pdf');
  const isPdfMime = !file.type || file.type === 'application/pdf';
  if (!isPdfName || !isPdfMime) {
    return 'Vui lòng chọn tệp định dạng PDF (.pdf).';
  }
  if (file.size === 0) {
    return 'Tệp PDF rỗng, vui lòng chọn tệp khác.';
  }
  if (file.size > MAX_PDF_SIZE_BYTES) {
    return 'Dung lượng tệp PDF tối đa là 10 MB.';
  }
  return null;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Không thể đọc tệp PDF.'));
      }
    };
    reader.onerror = () => reject(new Error('Không thể đọc tệp PDF.'));
    reader.readAsDataURL(file);
  });
}

async function uploadPdfToServer(
  file: File
): Promise<
  | { ok: true; fileName: string; sizeBytes: number; url: string }
  | { ok: false; error: string }
> {
  const validationError = validatePdfSelection(file);
  if (validationError) return { ok: false, error: validationError };
  try {
    const contentBase64 = await fileToBase64(file);
    const resp = await fetch('/api/uploads/pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileName: file.name, contentBase64 }),
    });
    const data = (await resp.json().catch(() => null)) as
      | { ok?: boolean; fileName?: string; sizeBytes?: number; url?: string; error?: string }
      | null;
    if (!resp.ok || !data?.ok || !isSafePdfUrl(data.url) || !data.fileName) {
      return { ok: false, error: data?.error || 'Tải tệp PDF lên thất bại.' };
    }
    return {
      ok: true,
      fileName: data.fileName,
      sizeBytes: Number(data.sizeBytes || file.size),
      url: data.url,
    };
  } catch {
    return { ok: false, error: 'Không thể kết nối máy chủ để tải tệp PDF.' };
  }
}

export const ExchangeView: React.FC = () => {
  const {
    db,
    v5Db,
    pendingNav,
    clearPendingNav,
    currentRole,
    currentStaff,
    currentStudent,
    getDoiTacName,
    getSinhVienName,
    getDonViName,
    submitHoSo,
    updateHoSoStatus,
    addChuongTrinh,
    addCongNhanDiem,
    updateCongNhanDiemStatus,
    language,
  } = useFtuData();
  const policy = getRolePolicy(currentRole);
  const en = language === 'en';

  const [tab, setTab] = useState<ExchangeTab>('applications');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [mobilityFilter, setMobilityFilter] = useState<'all' | MobilityStageKey | 'change'>('all');
  const [mobilitySearch, setMobilitySearch] = useState('');
  const [selectedMobilityAppId, setSelectedMobilityAppId] = useState<number | null>(null);

  // Detail drawers (live lookup by ID to prevent stale snapshots)
  const [selectedHSId, setSelectedHSId] = useState<string | null>(null);
  const [selectedCTId, setSelectedCTId] = useState<string | null>(null);
  const [selectedCreditKey, setSelectedCreditKey] = useState<{ MaHS: string; MaTD: string } | null>(null);
  const [selectedTDId, setSelectedTDId] = useState<string | null>(null);

  const selectedHS = useMemo(
    () => (selectedHSId ? db.HoSoDangKy.find((h) => h.MaHS === selectedHSId) || null : null),
    [selectedHSId, db.HoSoDangKy]
  );
  const selectedCT = useMemo(
    () => (selectedCTId ? db.ChuongTrinh.find((c) => c.MaCT === selectedCTId) || null : null),
    [selectedCTId, db.ChuongTrinh]
  );
  const selectedCredit = useMemo(
    () =>
      selectedCreditKey
        ? db.CongNhanDiem.find(
            (c) => c.MaHS === selectedCreditKey.MaHS && c.MaTD === selectedCreditKey.MaTD
          ) || null
        : null,
    [selectedCreditKey, db.CongNhanDiem]
  );
  const selectedTD = useMemo(
    () =>
      selectedTDId ? db.HocPhanTuongDuong.find((t) => t.MaTD === selectedTDId) || null : null,
    [selectedTDId, db.HocPhanTuongDuong]
  );

  // Modals
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyForm, setApplyForm] = useState({
    MaSV: currentStudent?.MaSV || db.SinhVien[0]?.MaSV || '',
    MaCT: db.ChuongTrinh[0]?.MaCT || '',
    ChungChiNN: '',
  });
  const [applyError, setApplyError] = useState('');
  const [applyPdfFile, setApplyPdfFile] = useState<File | null>(null);
  const [applyUploading, setApplyUploading] = useState(false);

  const [reviewTarget, setReviewTarget] = useState<HoSoDangKy | null>(null);
  const [reviewForm, setReviewForm] = useState({
    TrangThai: 'Đang xét duyệt' as TrangThaiHoSo,
    ChungChiNN: '',
    DiemXet: '',
    SoQuyetDinh: '',
  });
  const [reviewError, setReviewError] = useState('');
  const [reviewPdfFile, setReviewPdfFile] = useState<File | null>(null);
  const [removeExistingReviewPdf, setRemoveExistingReviewPdf] = useState(false);
  const [reviewUploading, setReviewUploading] = useState(false);

  const [editCreditTarget, setEditCreditTarget] = useState<CongNhanDiem | null>(null);
  const [editCreditScore, setEditCreditScore] = useState(8.0);
  const [editCreditError, setEditCreditError] = useState('');

  const [programOpen, setProgramOpen] = useState(false);
  const [programForm, setProgramForm] = useState({
    TenCT: '',
    LoaiCT: 'Trao đổi sinh viên' as ChuongTrinh['LoaiCT'],
    MaTT: '',
    HocKy: 'HK1 2027-2028',
    ChiTieu: 10,
    HanNop: '2027-04-30',
  });
  const [programError, setProgramError] = useState('');

  const [creditOpen, setCreditOpen] = useState(false);
  const [creditForm, setCreditForm] = useState({
    MaHS: '',
    MaTD: '',
    DiemGoc: 8.2,
  });
  const [creditError, setCreditError] = useState('');

  useEffect(() => {
    if (pendingNav?.screen === 'exchange' && pendingNav.tab) {
      setTab(pendingNav.tab as ExchangeTab);
      clearPendingNav();
    }
  }, [pendingNav, clearPendingNav]);

  const canApprove = policy.canApproveExchange;

  const activeAgreements = useMemo(
    () =>
      db.ThoaThuan.filter((t) => {
        const eff = computeEffectiveAgreementStatus(t.NgayHetHan, t.TrangThai);
        return eff === 'Còn hiệu lực' || eff === 'Sắp hết hạn';
      }),
    [db.ThoaThuan]
  );

  const filteredApplications = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.HoSoDangKy.filter((h) => {
      if (policy.scopeMode === 'student' && currentStudent && h.MaSV !== currentStudent.MaSV) {
        return false;
      }
      if (policy.scopeMode === 'unit' && currentStaff) {
        const sv = db.SinhVien.find((s) => s.MaSV === h.MaSV);
        if (sv?.MaDonVi !== currentStaff.MaDonVi) return false;
      }
      if (statusFilter !== 'ALL' && h.TrangThai !== statusFilter) return false;
      if (!q) return true;
      const ct = db.ChuongTrinh.find((c) => c.MaCT === h.MaCT);
      return (
        h.MaHS.toLowerCase().includes(q) ||
        getSinhVienName(h.MaSV).toLowerCase().includes(q) ||
        h.MaSV.toLowerCase().includes(q) ||
        (ct?.TenCT || '').toLowerCase().includes(q)
      );
    });
  }, [
    db.HoSoDangKy,
    db.ChuongTrinh,
    db.SinhVien,
    search,
    statusFilter,
    policy.scopeMode,
    currentStaff,
    currentStudent,
    getSinhVienName,
  ]);

  const eligibleApplicationsForCredit = useMemo(
    () => db.HoSoDangKy.filter((h) => h.TrangThai === 'Trúng tuyển' || h.TrangThai === 'Đang xét duyệt'),
    [db.HoSoDangKy]
  );

  const matchingEquivalents = useMemo(() => {
    const hs = db.HoSoDangKy.find((h) => h.MaHS === creditForm.MaHS);
    if (!hs) return [];
    const ct = db.ChuongTrinh.find((c) => c.MaCT === hs.MaCT);
    const tt = ct ? db.ThoaThuan.find((t) => t.MaTT === ct.MaTT) : undefined;
    if (!tt) return [];
    return db.HocPhanTuongDuong.filter(
      (td) => td.MaDoiTac === tt.MaDoiTac && daysUntil(td.HanHieuLuc) >= 0
    );
  }, [creditForm.MaHS, db.HoSoDangKy, db.ChuongTrinh, db.ThoaThuan, db.HocPhanTuongDuong]);

  const filteredCredits = useMemo(() => {
    if (policy.scopeMode === 'student' && currentStudent) {
      return db.CongNhanDiem.filter((c) => {
        const hs = db.HoSoDangKy.find((h) => h.MaHS === c.MaHS);
        return hs?.MaSV === currentStudent.MaSV;
      });
    }
    if (policy.scopeMode === 'unit' && currentStaff) {
      return db.CongNhanDiem.filter((c) => {
        const hs = db.HoSoDangKy.find((h) => h.MaHS === c.MaHS);
        const sv = hs ? db.SinhVien.find((s) => s.MaSV === hs.MaSV) : undefined;
        return sv?.MaDonVi === currentStaff.MaDonVi;
      });
    }
    return db.CongNhanDiem;
  }, [db.CongNhanDiem, db.HoSoDangKy, db.SinhVien, policy.scopeMode, currentStaff, currentStudent]);

  const mobilityRecords = useMemo(() => {
    const activeStudentPersonId =
      policy.scopeMode === 'student' && currentStudent
        ? Number((currentStudent.MaSV.match(/(\d+)$/) || [])[1] || 0)
        : 0;

    return v5Db.ia_outbound_app
      .map((app) => {
        const req = v5Db.fact_request.find((r) => r.request_id === app.request_id);
        const person = req
          ? v5Db.core_person.find((p) => p.person_id === req.person_id)
          : undefined;
        const prefs = v5Db.ia_outbound_preference
          .filter((op) => op.app_id === app.app_id)
          .sort((a, b) => a.pref_order - b.pref_order)
          .map((op) => {
            const prog = v5Db.ia_exchange_program.find((p) => p.program_id === op.program_id);
            const partner = prog
              ? v5Db.ia_partner.find((pt) => pt.partner_id === prog.partner_id)
              : undefined;
            return { ...op, prog, partner };
          });
        const activePref = prefs.find((p) => p.selection_status === 'matched') || prefs[0] || null;
        const changeReqs = v5Db.ia_outbound_change_req
          .filter((cr) => cr.app_id === app.app_id)
          .map((cr) => ({
            ...cr,
            reqStatus:
              v5Db.fact_request.find((r) => r.request_id === cr.request_id)?.status || 'submitted',
          }));
        const courses = v5Db.ia_learning_agreement.filter((la) => la.app_id === app.app_id);
        const approvals = v5Db.core_approval
          .filter((a) => a.request_id === app.request_id)
          .sort((a, b) => a.approved_at.localeCompare(b.approved_at));
        const stage = getMobilityStage(req?.status || 'submitted');

        return {
          app,
          req,
          person,
          fullName: person?.full_name || 'Sinh viên',
          participantType: app.participant_type,
          activePref,
          prefs,
          partnerName: activePref?.partner?.name || '—',
          partnerCountry: activePref?.partner?.country || '',
          term: req?.term || activePref?.prog?.term || null,
          stage,
          changeReqs,
          courses,
          approvals,
          hasChangeReq: changeReqs.length > 0,
        };
      })
      .filter((item) => {
        if (policy.scopeMode === 'student' && activeStudentPersonId) {
          return item.req?.person_id === activeStudentPersonId;
        }
        return true;
      })
      .sort((a, b) => b.stage.step - a.stage.step);
  }, [v5Db, policy.scopeMode, currentStudent]);

  const filteredMobility = useMemo(() => {
    const q = mobilitySearch.trim().toLowerCase();
    return mobilityRecords.filter((rec) => {
      if (mobilityFilter === 'change' && !rec.hasChangeReq) return false;
      if (
        mobilityFilter !== 'all' &&
        mobilityFilter !== 'change' &&
        rec.stage.key !== mobilityFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        rec.fullName.toLowerCase().includes(q) ||
        rec.partnerName.toLowerCase().includes(q) ||
        rec.partnerCountry.toLowerCase().includes(q)
      );
    });
  }, [mobilityRecords, mobilityFilter, mobilitySearch]);

  const selectedMobility = useMemo(
    () =>
      selectedMobilityAppId !== null
        ? mobilityRecords.find((m) => m.app.app_id === selectedMobilityAppId) || null
        : null,
    [selectedMobilityAppId, mobilityRecords]
  );

  const mobilityCounts = useMemo(() => {
    return {
      all: mobilityRecords.length,
      submitted: mobilityRecords.filter((r) => r.stage.key === 'submitted').length,
      nominated: mobilityRecords.filter((r) => r.stage.key === 'nominated').length,
      abroad: mobilityRecords.filter((r) => r.stage.key === 'abroad').length,
      returned: mobilityRecords.filter((r) => r.stage.key === 'returned').length,
      change: mobilityRecords.filter((r) => r.hasChangeReq).length,
    };
  }, [mobilityRecords]);

  const openApplyModal = (defaultMaCT?: string) => {
    setApplyError('');
    setApplyPdfFile(null);
    setApplyUploading(false);
    const svId = currentStudent?.MaSV || db.SinhVien[0]?.MaSV || '';
    const unappliedCT = db.ChuongTrinh.find(
      (ct) => !db.HoSoDangKy.some((h) => h.MaSV === svId && h.MaCT === ct.MaCT)
    );
    setApplyForm({
      MaSV: svId,
      MaCT: defaultMaCT || unappliedCT?.MaCT || db.ChuongTrinh[0]?.MaCT || '',
      ChungChiNN: '',
    });
    setApplyOpen(true);
  };

  const handleSelectApplyPdf = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const err = validatePdfSelection(file);
    if (err) {
      setApplyError(err);
      return;
    }
    setApplyError('');
    setApplyPdfFile(file);
  };

  const handleSubmitApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (applyUploading) return;
    setApplyError('');

    let pdfMeta: { PdfFileName?: string; PdfFileSize?: number; PdfUrl?: string } = {};
    if (applyPdfFile) {
      setApplyUploading(true);
      const uploaded = await uploadPdfToServer(applyPdfFile);
      setApplyUploading(false);
      if (!uploaded.ok) {
        setApplyError(uploaded.error);
        return;
      }
      pdfMeta = {
        PdfFileName: uploaded.fileName,
        PdfFileSize: uploaded.sizeBytes,
        PdfUrl: uploaded.url,
      };
    }

    const res = submitHoSo({
      ...applyForm,
      ...pdfMeta,
    });
    if (!res.ok) {
      setApplyError(res.error || 'Không thể nộp hồ sơ.');
      return;
    }
    setApplyPdfFile(null);
    setApplyOpen(false);
    setTab('applications');
  };

  const openReviewModal = (hs: HoSoDangKy) => {
    setReviewError('');
    setReviewPdfFile(null);
    setRemoveExistingReviewPdf(false);
    setReviewUploading(false);
    setReviewTarget(hs);
    setReviewForm({
      TrangThai: hs.TrangThai,
      ChungChiNN: hs.ChungChiNN === 'Chưa cập nhật' ? '' : hs.ChungChiNN,
      DiemXet: hs.DiemXet !== null ? String(hs.DiemXet) : '',
      SoQuyetDinh: hs.SoQuyetDinh || '',
    });
  };

  const handleSelectReviewPdf = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const err = validatePdfSelection(file);
    if (err) {
      setReviewError(err);
      return;
    }
    setReviewError('');
    setReviewPdfFile(file);
    setRemoveExistingReviewPdf(false);
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget || reviewUploading) return;
    setReviewError('');

    let pdfUpdate: { name: string; size: number; url: string } | null | undefined = undefined;
    if (reviewPdfFile) {
      setReviewUploading(true);
      const uploaded = await uploadPdfToServer(reviewPdfFile);
      setReviewUploading(false);
      if (!uploaded.ok) {
        setReviewError(uploaded.error);
        return;
      }
      pdfUpdate = {
        name: uploaded.fileName,
        size: uploaded.sizeBytes,
        url: uploaded.url,
      };
    } else if (removeExistingReviewPdf) {
      pdfUpdate = null;
    }

    const score = reviewForm.DiemXet.trim() === '' ? null : Number(reviewForm.DiemXet);
    const res = updateHoSoStatus(
      reviewTarget.MaHS,
      reviewForm.TrangThai,
      score,
      reviewForm.SoQuyetDinh.trim() || null,
      reviewForm.ChungChiNN.trim() || 'Chưa cập nhật',
      pdfUpdate
    );
    if (!res.ok) {
      setReviewError(res.error || 'Không thể cập nhật hồ sơ.');
      return;
    }
    setReviewPdfFile(null);
    setRemoveExistingReviewPdf(false);
    setReviewTarget(null);
  };

  const openCreditModal = () => {
    setCreditError('');
    const firstHS = eligibleApplicationsForCredit[0]?.MaHS || '';
    setCreditForm({ MaHS: firstHS, MaTD: '', DiemGoc: 8.2 });
    setCreditOpen(true);
  };

  const handleAddCredit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenTd = creditForm.MaTD || matchingEquivalents[0]?.MaTD || '';
    const res = addCongNhanDiem({
      MaHS: creditForm.MaHS,
      MaTD: chosenTd,
      DiemGoc: Number(creditForm.DiemGoc),
    });
    if (!res.ok) {
      setCreditError(res.error || 'Không thể thêm đề nghị công nhận điểm.');
      return;
    }
    setCreditOpen(false);
  };

  const handleAddProgram = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addChuongTrinh({
      ...programForm,
      MaTT: programForm.MaTT || activeAgreements[0]?.MaTT || '',
      ChiTieu: Number(programForm.ChiTieu),
    });
    if (!res.ok) {
      setProgramError(res.error || 'Không thể mở chương trình.');
      return;
    }
    setProgramOpen(false);
  };

  const handleUpdateCreditScore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCreditTarget) return;
    const res = updateCongNhanDiemStatus(
      editCreditTarget.MaHS,
      editCreditTarget.MaTD,
      'Chờ duyệt',
      Number(editCreditScore)
    );
    if (!res.ok) {
      setEditCreditError(res.error || 'Điểm gốc không hợp lệ.');
      return;
    }
    setEditCreditError('');
    setEditCreditTarget(null);
  };

  const canSupplementOwnHS = (hs: HoSoDangKy) =>
    canApprove || (currentRole === 'Sinh viên' && currentStudent?.MaSV === hs.MaSV);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1F2428] uppercase">
            {language === 'en'
              ? 'For FTU Students — Outbound Exchange'
              : 'Dành cho sinh viên FTU — Trao đổi & tín chỉ'}
          </h2>
          <p className="mt-1 text-[13.5px] text-[#475569] tabular-nums">
            {language === 'en'
              ? `${db.ChuongTrinh.length} programs · ${filteredApplications.length} applications · ${filteredCredits.length} credit transfers`
              : `${db.ChuongTrinh.length} chương trình · ${filteredApplications.length} hồ sơ · ${filteredCredits.length} công nhận điểm`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {policy.canOpenProgram && tab === 'programs' && (
            <button
              type="button"
              onClick={() => {
                setProgramError('');
                setProgramForm({
                  TenCT: '',
                  LoaiCT: 'Trao đổi sinh viên',
                  MaTT: activeAgreements[0]?.MaTT || '',
                  HocKy: 'HK1 2027-2028',
                  ChiTieu: 10,
                  HanNop: '2027-04-30',
                });
                setProgramOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#B81D24] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Mở chương trình
            </button>
          )}
          {canApprove && tab === 'credits' && (
            <button
              type="button"
              onClick={openCreditModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#B81D24] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Kê khai công nhận điểm
            </button>
          )}
          {policy.canSubmitExchange && (tab === 'applications' || currentRole === 'Sinh viên') && (
            <button
              type="button"
              onClick={() => openApplyModal()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#B81D24] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Nộp hồ sơ mới
            </button>
          )}
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#F1EDED] p-1 self-start">
          {[
            { id: 'applications', label: `${en ? 'Applications' : 'Hồ sơ đăng ký'} (${filteredApplications.length})` },
            { id: 'status', label: `${en ? 'Exchange Status' : 'Tình trạng SV đi trao đổi'} (${mobilityRecords.length})` },
            { id: 'programs', label: `${en ? 'Programs' : 'Chương trình'} (${db.ChuongTrinh.length})` },
            { id: 'credits', label: `${en ? 'Credit Transfer' : 'Công nhận điểm'} (${filteredCredits.length})` },
            { id: 'equivalents', label: `${en ? 'Course Equivalents' : 'Học phần tương đương'} (${db.HocPhanTuongDuong.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as ExchangeTab)}
              className={`px-3 py-1.5 text-[13px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === t.id
                  ? 'bg-white text-[#B81D24] shadow-xs'
                  : 'text-[#475569] hover:text-[#111827]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'applications' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm sinh viên, chương trình..."
                className="w-60 rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 py-1.5 text-[13px]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-[13px] cursor-pointer"
              aria-label="Lọc trạng thái hồ sơ"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="Đã nộp">Đã nộp</option>
              <option value="Đang kiểm tra">Đang kiểm tra</option>
              <option value="Đang xét duyệt">Đang xét duyệt</option>
              <option value="Trúng tuyển">Trúng tuyển</option>
              <option value="Từ chối">Từ chối</option>
            </select>
          </div>
        )}

        {tab === 'status' && (
          <div className="relative">
            <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={mobilitySearch}
              onChange={(e) => setMobilitySearch(e.target.value)}
              placeholder={en ? 'Search student or host university...' : 'Tìm sinh viên, trường đối tác...'}
              className="w-64 rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 py-1.5 text-[13px]"
            />
          </div>
        )}
      </div>

      {/* Outbound Exchange Student Status Summary Strip */}
      {tab === 'status' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 bg-white rounded-xl border border-[#E6E2E2] divide-y sm:divide-y-0 sm:divide-x divide-[#F1EDED]">
          {[
            { key: 'all', label: en ? 'Total Mobility' : 'Tổng người đi trao đổi', count: mobilityCounts.all },
            { key: 'nominated', label: en ? 'Selected / Nominated' : 'Trúng tuyển / Đề cử', count: mobilityCounts.nominated },
            { key: 'abroad', label: en ? 'Currently Abroad' : 'Đang đi trao đổi', count: mobilityCounts.abroad },
            { key: 'returned', label: en ? 'Returned' : 'Đã về nước', count: mobilityCounts.returned },
            { key: 'change', label: en ? 'Change Requests' : 'Có đơn phát sinh', count: mobilityCounts.change },
          ].map((item) => {
            const active = mobilityFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setMobilityFilter(item.key as 'all' | MobilityStageKey | 'change')}
                className={`p-4 text-left transition-colors cursor-pointer ${
                  active ? 'bg-[#FDF4F4]' : 'hover:bg-[#FCF8F8]'
                }`}
              >
                <div className={`text-[12px] font-medium ${active ? 'text-[#A61C1C]' : 'text-[#64748B]'}`}>
                  {item.label}
                </div>
                <div className={`mt-1 text-2xl font-bold tabular-nums ${active ? 'text-[#A61C1C]' : 'text-[#1F2428]'}`}>
                  {item.count}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Tab content */}
      <div className="bg-white rounded-xl border border-[#E6E2E2] overflow-hidden">
        {tab === 'applications' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">Sinh viên</th>
                  <th className="py-3 px-4">Chương trình</th>
                  <th className="py-3 px-4 whitespace-nowrap">Chứng chỉ NN</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Điểm xét</th>
                  <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {filteredApplications.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#64748B]">
                      Chưa có hồ sơ đăng ký phù hợp.
                    </td>
                  </tr>
                ) : (
                  filteredApplications.map((hs) => {
                    const ct = db.ChuongTrinh.find((c) => c.MaCT === hs.MaCT);
                    const sv = db.SinhVien.find((s) => s.MaSV === hs.MaSV);
                    const missingCert = !hs.ChungChiNN || hs.ChungChiNN === 'Chưa cập nhật';
                    const missingScore = hs.DiemXet === null;
                    const missingQd = hs.TrangThai === 'Trúng tuyển' && !hs.SoQuyetDinh;

                    return (
                      <tr key={hs.MaHS} className="hover:bg-[#FCF8F8] transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-[#111827]">{getSinhVienName(hs.MaSV)}</span>
                            {isSafePdfUrl(hs.PdfUrl) && (
                              <a
                                href={hs.PdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={hs.PdfFileName || 'Xem tệp PDF hồ sơ'}
                                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#B81D24] bg-[#FDF2F2] border border-[#F3D1D2] rounded px-1.5 py-0.5 hover:bg-[#FCE8E8]"
                              >
                                <FileText className="h-3 w-3" />
                                PDF
                              </a>
                            )}
                          </div>
                          <div className="text-[11.5px] font-mono text-[#64748B]">
                            {hs.MaSV} · GPA {sv?.GPA.toFixed(2)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-[#111827] leading-snug">{ct?.TenCT || hs.MaCT}</div>
                          <div className="text-[11.5px] text-[#64748B]">{ct?.HocKy}</div>
                        </td>
                        <td className="py-3 px-4 text-[13px] whitespace-nowrap">
                          {missingCert && canSupplementOwnHS(hs) ? (
                            <button
                              type="button"
                              onClick={() => openReviewModal(hs)}
                              className="inline-flex items-center gap-1 text-[#B81D24] font-medium hover:underline cursor-pointer"
                            >
                              <PencilLine className="h-3.5 w-3.5" />
                              Bổ sung CC
                            </button>
                          ) : (
                            <span className="text-[#334155]">{hs.ChungChiNN || '—'}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          {missingScore && canApprove ? (
                            <button
                              type="button"
                              onClick={() => openReviewModal(hs)}
                              className="text-[12.5px] font-sans font-medium text-[#B81D24] hover:underline cursor-pointer"
                            >
                              Bổ sung điểm
                            </button>
                          ) : (
                            <span className="text-[#111827]">
                              {hs.DiemXet !== null ? hs.DiemXet.toFixed(1) : '—'}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusText label={hs.TrangThai} tone={applicationTone(hs.TrangThai)} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setSelectedHSId(hs.MaHS)}
                              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Xem chi tiết
                            </button>
                            {(canApprove || missingCert || missingQd) && canSupplementOwnHS(hs) && (
                              <button
                                type="button"
                                onClick={() => openReviewModal(hs)}
                                className="text-[12.5px] font-medium text-[#475569] hover:text-[#111827] hover:underline cursor-pointer"
                              >
                                {canApprove ? 'Xử lý' : 'Bổ sung'}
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
        )}

        {tab === 'programs' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">Tên chương trình</th>
                  <th className="py-3 px-4">Đối tác</th>
                  <th className="py-3 px-4 whitespace-nowrap">Học kỳ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Chỉ tiêu</th>
                  <th className="py-3 px-4 whitespace-nowrap">Hạn nộp</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {db.ChuongTrinh.map((ct) => {
                  const tt = db.ThoaThuan.find((t) => t.MaTT === ct.MaTT);
                  const appCount = db.HoSoDangKy.filter((h) => h.MaCT === ct.MaCT).length;
                  const days = daysUntil(ct.HanNop);
                  return (
                    <tr key={ct.MaCT} className="hover:bg-[#FCF8F8] transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#111827]">{ct.TenCT}</div>
                        <div className="text-[12px] text-[#64748B]">{ct.LoaiCT}</div>
                      </td>
                      <td className="py-3 px-4 text-[#111827]">
                        {tt ? getDoiTacName(tt.MaDoiTac) : '—'}
                      </td>
                      <td className="py-3 px-4 text-[#334155] whitespace-nowrap">{ct.HocKy}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#334155] whitespace-nowrap">
                        {appCount}/{ct.ChiTieu}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono text-[12.5px] text-[#111827] tabular-nums">
                          {formatDateVN(ct.HanNop)}
                        </div>
                        <div
                          className={`text-[11.5px] ${
                            days <= 20 ? 'text-[#B45309] font-medium' : 'text-[#64748B]'
                          }`}
                        >
                          {days >= 0 ? `Còn ${days} ngày` : 'Đã đóng hạn'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedCTId(ct.MaCT)}
                            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Xem chi tiết
                          </button>
                          {policy.canSubmitExchange && (
                            <button
                              type="button"
                              onClick={() => openApplyModal(ct.MaCT)}
                              className="text-[12.5px] font-medium text-[#475569] hover:text-[#111827] hover:underline cursor-pointer"
                            >
                              Nộp HS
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

        {tab === 'credits' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">Sinh viên</th>
                  <th className="py-3 px-4">Học phần đối tác → FTU</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Điểm gốc</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Quy đổi</th>
                  <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {filteredCredits.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#64748B]">
                      Chưa có dữ liệu công nhận điểm.
                    </td>
                  </tr>
                ) : (
                  filteredCredits.map((c) => {
                    const hs = db.HoSoDangKy.find((h) => h.MaHS === c.MaHS);
                    const td = db.HocPhanTuongDuong.find((t) => t.MaTD === c.MaTD);
                    const hp = db.HocPhan.find((h) => h.MaHP === td?.MaHP);
                    return (
                      <tr key={`${c.MaHS}-${c.MaTD}`} className="hover:bg-[#FCF8F8]">
                        <td className="py-3 px-4 font-medium text-[#111827] whitespace-nowrap">
                          {hs ? getSinhVienName(hs.MaSV) : '—'}
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-[#111827]">{td?.TenHPDoiTac || c.MaTD}</div>
                          <div className="text-[12px] text-[#64748B]">
                            → {hp ? `${hp.MaHP} · ${hp.TenHP}` : td?.MaHP}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-[#334155]">
                          {c.DiemGoc.toFixed(1)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#111827]">
                          {c.DiemQuyDoi.toFixed(1)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusText label={c.TrangThai} tone={creditTone(c.TrangThai)} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setSelectedCreditKey({ MaHS: c.MaHS, MaTD: c.MaTD })}
                              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Xem chi tiết
                            </button>
                            {canApprove && c.TrangThai !== 'Đã duyệt' && (
                              <button
                                type="button"
                                onClick={() => updateCongNhanDiemStatus(c.MaHS, c.MaTD, 'Đã duyệt')}
                                className="text-[12.5px] font-medium text-[#15803D] hover:underline cursor-pointer"
                              >
                                Duyệt
                              </button>
                            )}
                            {c.TrangThai === 'Yêu cầu bổ sung' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditCreditError('');
                                  setEditCreditTarget(c);
                                  setEditCreditScore(c.DiemGoc);
                                }}
                                className="text-[12.5px] font-medium text-[#B45309] hover:underline cursor-pointer"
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
        )}

        {tab === 'equivalents' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">Đối tác</th>
                  <th className="py-3 px-4">Học phần đối tác</th>
                  <th className="py-3 px-4">Học phần FTU</th>
                  <th className="py-3 px-4 whitespace-nowrap">Hiệu lực đến</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {db.HocPhanTuongDuong.map((td) => {
                  const hp = db.HocPhan.find((h) => h.MaHP === td.MaHP);
                  const expired = daysUntil(td.HanHieuLuc) < 0;
                  return (
                    <tr key={td.MaTD} className="hover:bg-[#FCF8F8]">
                      <td className="py-3 px-4 text-[#334155]">{getDoiTacName(td.MaDoiTac)}</td>
                      <td className="py-3 px-4 font-medium text-[#111827]">{td.TenHPDoiTac}</td>
                      <td className="py-3 px-4 text-[#334155]">
                        <span className="font-mono text-[12px] text-[#64748B]">{td.MaHP}</span> · {hp?.TenHP}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusText
                          label={`${formatDateVN(td.HanHieuLuc)}${expired ? ' · Hết hạn' : ''}`}
                          tone={expired ? 'danger' : 'success'}
                        />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedTDId(td.MaTD)}
                          className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Xem chi tiết
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {tab === 'status' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6E2E2] bg-[#FCFBFB] text-[12px] font-medium text-[#64748B]">
                  <th className="py-3 px-4">{en ? 'Participant' : 'Sinh viên / Giảng viên'}</th>
                  <th className="py-3 px-4">{en ? 'Host University' : 'Trường đối tác tiếp nhận'}</th>
                  <th className="py-3 px-4 whitespace-nowrap">{en ? 'Term' : 'Học kỳ'}</th>
                  <th className="py-3 px-4 whitespace-nowrap">{en ? 'Mobility Progress' : 'Tình trạng hiện tại'}</th>
                  <th className="py-3 px-4">{en ? 'Updates / Requests' : 'Phát sinh (gia hạn / về nước / hủy)'}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{en ? 'Actions' : 'Thao tác'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDED] text-[13.5px]">
                {filteredMobility.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#64748B]">
                      {en
                        ? 'No exchange student records match the selected filter.'
                        : 'Không có hồ sơ tình trạng trao đổi phù hợp.'}
                    </td>
                  </tr>
                ) : (
                  filteredMobility.map((rec) => {
                    const latestChange = rec.changeReqs[rec.changeReqs.length - 1];
                    return (
                      <tr key={rec.app.app_id} className="hover:bg-[#FCF8F8] transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-[#111827]">{rec.fullName}</span>
                            {isSafePdfUrl(rec.app.pdf_url) && (
                              <a
                                href={rec.app.pdf_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={rec.app.pdf_file_name || 'Xem tệp PDF hồ sơ'}
                                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#B81D24] bg-[#FDF2F2] border border-[#F3D1D2] rounded px-1.5 py-0.5 hover:bg-[#FCE8E8]"
                              >
                                <FileText className="h-3 w-3" />
                                PDF
                              </a>
                            )}
                          </div>
                          <div className="text-[12px] text-[#64748B]">
                            {rec.participantType === 'lecturer'
                              ? en
                                ? 'Lecturer'
                                : 'Giảng viên'
                              : en
                              ? 'Student'
                              : 'Sinh viên'}
                            {rec.app.gpa_4 !== null ? ` · GPA ${rec.app.gpa_4.toFixed(2)}` : ''}
                            {rec.app.lang_score ? ` · ${rec.app.lang_score}` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-[#111827] font-medium">{rec.partnerName}</div>
                          {rec.partnerCountry && (
                            <div className="text-[12px] text-[#64748B]">{rec.partnerCountry}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[#334155] whitespace-nowrap tabular-nums">
                          {formatTermLabel(rec.term, en)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusText
                            label={en ? rec.stage.labelEn : rec.stage.labelVi}
                            tone={rec.stage.tone}
                          />
                          {rec.stage.step > 0 && (
                            <div className="mt-1.5 flex items-center gap-1 w-28" aria-hidden="true">
                              {[1, 2, 3, 4].map((step) => (
                                <span
                                  key={step}
                                  className={`h-1 flex-1 rounded-full ${
                                    step <= rec.stage.step ? 'bg-[#A61C1C]' : 'bg-[#EAE4E4]'
                                  }`}
                                />
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[12.5px]">
                          {latestChange ? (
                            <div className="space-y-0.5">
                              <div className="font-medium text-[#1F2428]">
                                {getChangeReqLabel(latestChange.req_type, en)}
                                {latestChange.new_end_term
                                  ? ` → ${formatTermLabel(latestChange.new_end_term, en)}`
                                  : ''}
                              </div>
                              <div className="text-[#64748B]">
                                {latestChange.reqStatus === 'approved'
                                  ? en
                                    ? 'Approved'
                                    : 'Đã phê duyệt'
                                  : latestChange.reqStatus === 'rejected'
                                  ? en
                                    ? 'Rejected'
                                    : 'Từ chối'
                                  : en
                                  ? 'Pending review'
                                  : 'Đang chờ duyệt'}
                                {latestChange.partner_confirmed === 1
                                  ? ` · ${en ? 'Partner confirmed' : 'Đối tác đã xác nhận'}`
                                  : ''}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[#94A3B8]">
                              {en ? 'No change requests' : 'Chưa có phát sinh'}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedMobilityAppId(rec.app.app_id)}
                            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            {en ? 'View Journey' : 'Xem lộ trình'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Outbound Mobility Journey Drawer */}
      <Drawer
        open={Boolean(selectedMobility)}
        onClose={() => setSelectedMobilityAppId(null)}
        title={selectedMobility ? selectedMobility.fullName : ''}
        subtitle={
          selectedMobility
            ? `${selectedMobility.partnerName}${selectedMobility.partnerCountry ? ` · ${selectedMobility.partnerCountry}` : ''}`
            : ''
        }
      >
        {selectedMobility && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-4 text-[13px]">
              <div>
                <div className="text-[11.5px] text-[#64748B]">
                  {en ? 'Current Status' : 'Tình trạng hiện tại'}
                </div>
                <StatusText
                  label={en ? selectedMobility.stage.labelEn : selectedMobility.stage.labelVi}
                  tone={selectedMobility.stage.tone}
                  className="mt-1"
                />
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">
                  {en ? 'Exchange Term' : 'Học kỳ trao đổi'}
                </div>
                <div className="font-medium text-[#1F2428] mt-1">
                  {formatTermLabel(selectedMobility.term, en)}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">
                  {en ? 'Language & GPA' : 'Ngoại ngữ & GPA'}
                </div>
                <div className="text-[#1F2428] mt-1 tabular-nums">
                  {selectedMobility.app.lang_score || '—'}
                  {selectedMobility.app.gpa_4 !== null
                    ? ` · GPA ${selectedMobility.app.gpa_4.toFixed(2)}`
                    : ''}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">
                  {en ? 'Decision No.' : 'Số quyết định'}
                </div>
                <div className="font-mono text-[#1F2428] mt-1">
                  {selectedMobility.app.decision_no || (en ? 'Not issued' : 'Chưa ban hành')}
                </div>
              </div>
            </div>

            {isSafePdfUrl(selectedMobility.app.pdf_url) && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] px-3.5 py-3">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 text-[#B81D24] shrink-0" />
                  <span className="text-[13px] font-medium text-[#1F2428] truncate">
                    {selectedMobility.app.pdf_file_name || 'ho-so-xet-duyet.pdf'}
                  </span>
                </div>
                <a
                  href={selectedMobility.app.pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {en ? 'Open PDF' : 'Xem PDF'}
                </a>
              </div>
            )}

            <div>
              <h4 className="text-[13.5px] font-bold text-[#1F2428] mb-2">
                {en
                  ? `Host Preferences (${selectedMobility.prefs.length})`
                  : `Nguyện vọng trao đổi (${selectedMobility.prefs.length})`}
              </h4>
              {selectedMobility.prefs.length === 0 ? (
                <p className="text-[13px] text-[#64748B]">
                  {en ? 'No preferences recorded.' : 'Chưa có nguyện vọng nào.'}
                </p>
              ) : (
                <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
                  {selectedMobility.prefs.map((p) => (
                    <div
                      key={`${p.app_id}-${p.pref_order}`}
                      className="py-2.5 flex items-center justify-between gap-3 text-[13px]"
                    >
                      <div>
                        <div className="font-medium text-[#1F2428]">
                          {en ? `Choice ${p.pref_order}` : `Nguyện vọng ${p.pref_order}`} ·{' '}
                          {p.partner?.name || '—'}
                        </div>
                        <div className="text-[12px] text-[#64748B]">
                          {p.partner?.country || ''}
                        </div>
                      </div>
                      <StatusText
                        label={
                          p.selection_status === 'matched'
                            ? en
                              ? 'Matched'
                              : 'Trúng tuyển'
                            : p.selection_status === 'waitlisted'
                            ? en
                              ? 'Waitlisted'
                              : 'Dự bị'
                            : p.selection_status === 'rejected'
                            ? en
                              ? 'Not matched'
                              : 'Không đạt'
                            : en
                            ? 'Pending'
                            : 'Chờ xét'
                        }
                        tone={
                          p.selection_status === 'matched'
                            ? 'success'
                            : p.selection_status === 'rejected'
                            ? 'danger'
                            : p.selection_status === 'waitlisted'
                            ? 'warning'
                            : 'neutral'
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-[13.5px] font-bold text-[#1F2428] mb-2">
                {en
                  ? `Learning Agreement (${selectedMobility.courses.length})`
                  : `Kế hoạch học tập tại đối tác (${selectedMobility.courses.length} môn)`}
              </h4>
              {selectedMobility.courses.length === 0 ? (
                <p className="text-[13px] text-[#64748B]">
                  {en ? 'No courses registered yet.' : 'Chưa kê khai học phần tại trường đối tác.'}
                </p>
              ) : (
                <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
                  {selectedMobility.courses.map((la) => (
                    <div
                      key={la.la_id}
                      className="py-2.5 flex items-center justify-between gap-3 text-[13px]"
                    >
                      <div>
                        <div className="font-medium text-[#1F2428]">{la.partner_course_name}</div>
                        <div className="text-[12px] text-[#64748B] tabular-nums">
                          {la.partner_credits} {en ? 'credits' : 'tín chỉ'}
                        </div>
                      </div>
                      <StatusText
                        label={
                          la.approval_status === 'approved'
                            ? en
                              ? 'Approved'
                              : 'Đã duyệt'
                            : la.approval_status === 'rejected'
                            ? en
                              ? 'Rejected'
                              : 'Từ chối'
                            : en
                            ? 'Pending'
                            : 'Chờ duyệt'
                        }
                        tone={
                          la.approval_status === 'approved'
                            ? 'success'
                            : la.approval_status === 'rejected'
                            ? 'danger'
                            : 'warning'
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-[13.5px] font-bold text-[#1F2428] mb-2">
                {en
                  ? `Mobility Updates (${selectedMobility.changeReqs.length})`
                  : `Đơn phát sinh trong quá trình trao đổi (${selectedMobility.changeReqs.length})`}
              </h4>
              {selectedMobility.changeReqs.length === 0 ? (
                <p className="text-[13px] text-[#64748B]">
                  {en
                    ? 'No return, extension, or cancellation requests submitted.'
                    : 'Chưa có đơn gia hạn, về nước hay hủy trao đổi.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {selectedMobility.changeReqs.map((cr) => (
                    <div
                      key={cr.change_id}
                      className="rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-3.5 space-y-1 text-[13px]"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold text-[#1F2428]">
                          {getChangeReqLabel(cr.req_type, en)}
                        </span>
                        <StatusText
                          label={
                            cr.reqStatus === 'approved'
                              ? en
                                ? 'Approved'
                                : 'Đã duyệt'
                              : cr.reqStatus === 'rejected'
                              ? en
                                ? 'Rejected'
                                : 'Từ chối'
                              : en
                              ? 'Pending'
                              : 'Chờ duyệt'
                          }
                          tone={
                            cr.reqStatus === 'approved'
                              ? 'success'
                              : cr.reqStatus === 'rejected'
                              ? 'danger'
                              : 'warning'
                          }
                        />
                      </div>
                      {cr.reason && <p className="text-[#475569]">{cr.reason}</p>}
                      <div className="text-[12px] text-[#64748B]">
                        {cr.new_end_term
                          ? `${en ? 'New end term' : 'Gia hạn đến'}: ${formatTermLabel(cr.new_end_term, en)} · `
                          : ''}
                        {cr.partner_confirmed === 1
                          ? en
                            ? 'Partner confirmed'
                            : 'Đối tác đã xác nhận'
                          : en
                          ? 'Awaiting partner confirmation'
                          : 'Chưa có xác nhận đối tác'}
                        {cr.decision_no ? ` · ${cr.decision_no}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Application Detail Drawer */}
      <Drawer
        open={Boolean(selectedHS)}
        onClose={() => setSelectedHSId(null)}
        title={selectedHS ? `Hồ sơ ${selectedHS.MaHS}` : ''}
        subtitle={
          selectedHS ? `${getSinhVienName(selectedHS.MaSV)} · ${selectedHS.MaSV}` : ''
        }
      >
        {selectedHS && (() => {
          const sv = db.SinhVien.find((s) => s.MaSV === selectedHS.MaSV);
          const ct = db.ChuongTrinh.find((c) => c.MaCT === selectedHS.MaCT);
          const tt = ct ? db.ThoaThuan.find((t) => t.MaTT === ct.MaTT) : undefined;
          const credits = db.CongNhanDiem.filter((c) => c.MaHS === selectedHS.MaHS);

          return (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-4 text-[13px]">
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Đơn vị sinh viên</div>
                  <div className="text-[#111827] mt-0.5">{sv ? getDonViName(sv.MaDonVi) : '—'}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">GPA</div>
                  <div className="font-mono text-[#111827] mt-0.5">{sv?.GPA.toFixed(2) || '—'}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Chứng chỉ ngoại ngữ</div>
                  <div className="text-[#111827] mt-0.5">{selectedHS.ChungChiNN || 'Chưa cập nhật'}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Trạng thái</div>
                  <StatusText label={selectedHS.TrangThai} tone={applicationTone(selectedHS.TrangThai)} className="mt-0.5" />
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Điểm xét tuyển</div>
                  <div className="font-mono text-[#111827] mt-0.5">
                    {selectedHS.DiemXet !== null ? selectedHS.DiemXet.toFixed(1) : 'Chưa chấm'}
                  </div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Số quyết định</div>
                  <div className="font-mono text-[#111827] mt-0.5">
                    {selectedHS.SoQuyetDinh || 'Chưa cấp'}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-1">Chương trình đăng ký</h3>
                <p className="text-[13.5px] text-[#111827]">{ct?.TenCT || selectedHS.MaCT}</p>
                <p className="text-[12px] text-[#64748B] mt-0.5">
                  {ct?.HocKy} · {tt ? `${getDoiTacName(tt.MaDoiTac)} (${tt.MaTT})` : ''}
                </p>
              </div>

              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">
                  Tệp hồ sơ PDF gửi phòng xét duyệt
                </h3>
                {isSafePdfUrl(selectedHS.PdfUrl) ? (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] px-3.5 py-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="h-5 w-5 text-[#B81D24] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[#111827] truncate">
                          {selectedHS.PdfFileName || 'ho-so-xet-duyet.pdf'}
                        </div>
                        {selectedHS.PdfFileSize ? (
                          <div className="text-[11.5px] text-[#64748B] tabular-nums">
                            PDF · {formatFileSize(selectedHS.PdfFileSize)}
                          </div>
                        ) : null}
                      </div>
                    </div>
                    <a
                      href={selectedHS.PdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#B81D24] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#B81D24] hover:bg-[#FDF2F2] whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Xem / Tải PDF
                    </a>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-[#CBD5E1] bg-[#FCFBFB] px-3.5 py-3">
                    <span className="text-[13px] text-[#64748B]">Chưa đính kèm tệp PDF hồ sơ.</span>
                    {canSupplementOwnHS(selectedHS) && (
                      <button
                        type="button"
                        onClick={() => openReviewModal(selectedHS)}
                        className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#B81D24] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Nộp PDF
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">
                  Bảng công nhận điểm ({credits.length})
                </h3>
                {credits.length === 0 ? (
                  <p className="text-[13px] text-[#64748B]">Chưa có học phần nào được kê khai quy đổi.</p>
                ) : (
                  <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
                    {credits.map((c) => {
                      const td = db.HocPhanTuongDuong.find((t) => t.MaTD === c.MaTD);
                      return (
                        <div key={c.MaTD} className="py-2.5 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-[13px] font-medium text-[#111827]">{td?.TenHPDoiTac || c.MaTD}</div>
                            <div className="text-[12px] font-mono text-[#64748B]">
                              {c.DiemGoc.toFixed(1)} → {c.DiemQuyDoi.toFixed(1)}/4.0
                            </div>
                          </div>
                          <StatusText label={c.TrangThai} tone={creditTone(c.TrangThai)} />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {canSupplementOwnHS(selectedHS) && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => openReviewModal(selectedHS)}
                    className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] cursor-pointer"
                  >
                    {canApprove ? 'Xử lý / Bổ sung thông tin' : 'Bổ sung chứng chỉ'}
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </Drawer>

      {/* Program Detail Drawer */}
      <Drawer
        open={Boolean(selectedCT)}
        onClose={() => setSelectedCTId(null)}
        title={selectedCT?.TenCT || ''}
        subtitle={selectedCT ? `${selectedCT.MaCT} · ${selectedCT.LoaiCT} · ${selectedCT.HocKy}` : ''}
      >
        {selectedCT && (() => {
          const tt = db.ThoaThuan.find((t) => t.MaTT === selectedCT.MaTT);
          const apps = db.HoSoDangKy.filter((h) => h.MaCT === selectedCT.MaCT);
          return (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-4 text-[13px]">
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Đối tác</div>
                  <div className="text-[#111827] mt-0.5">{tt ? getDoiTacName(tt.MaDoiTac) : '—'}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Thỏa thuận gắn kết</div>
                  <div className="font-mono text-[#111827] mt-0.5">{selectedCT.MaTT}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Chỉ tiêu / Đã nộp</div>
                  <div className="font-mono text-[#111827] mt-0.5">
                    {apps.length} / {selectedCT.ChiTieu} sinh viên
                  </div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Hạn nộp hồ sơ</div>
                  <div className="font-mono text-[#111827] mt-0.5">{formatDateVN(selectedCT.HanNop)}</div>
                </div>
              </div>

              {policy.scopeMode !== 'student' && (
                <div>
                  <h3 className="text-[13.5px] font-semibold text-[#111827] mb-2">
                    Danh sách hồ sơ đã nộp ({apps.length})
                  </h3>
                  {apps.length === 0 ? (
                    <p className="text-[13px] text-[#64748B]">Chưa có sinh viên nộp hồ sơ.</p>
                  ) : (
                    <div className="divide-y divide-[#F1EDED] border-t border-b border-[#F1EDED]">
                      {apps.map((a) => (
                        <div key={a.MaHS} className="py-2.5 flex items-center justify-between">
                          <div>
                            <div className="text-[13px] font-medium text-[#111827]">
                              {getSinhVienName(a.MaSV)}
                            </div>
                            <div className="text-[12px] font-mono text-[#64748B]">{a.MaHS}</div>
                          </div>
                          <StatusText label={a.TrangThai} tone={applicationTone(a.TrangThai)} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {policy.canSubmitExchange && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      const id = selectedCT.MaCT;
                      setSelectedCTId(null);
                      openApplyModal(id);
                    }}
                    className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] cursor-pointer"
                  >
                    Nộp hồ sơ chương trình này
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </Drawer>

      {/* Credit Detail Drawer */}
      <Drawer
        open={Boolean(selectedCredit)}
        onClose={() => setSelectedCreditKey(null)}
        title="Chi tiết công nhận tín chỉ"
        subtitle={selectedCredit ? `${selectedCredit.MaHS} · ${selectedCredit.MaTD}` : ''}
      >
        {selectedCredit && (() => {
          const hs = db.HoSoDangKy.find((h) => h.MaHS === selectedCredit.MaHS);
          const td = db.HocPhanTuongDuong.find((t) => t.MaTD === selectedCredit.MaTD);
          const hp = db.HocPhan.find((h) => h.MaHP === td?.MaHP);
          return (
            <div className="space-y-5 text-[13.5px]">
              <div className="grid grid-cols-2 gap-4 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-4">
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Sinh viên</div>
                  <div className="font-medium text-[#111827] mt-0.5">
                    {hs ? getSinhVienName(hs.MaSV) : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Trạng thái</div>
                  <StatusText label={selectedCredit.TrangThai} tone={creditTone(selectedCredit.TrangThai)} className="mt-0.5" />
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Điểm gốc (thang 10)</div>
                  <div className="font-mono text-lg font-semibold text-[#111827]">
                    {selectedCredit.DiemGoc.toFixed(1)}
                  </div>
                </div>
                <div>
                  <div className="text-[11.5px] text-[#64748B]">Điểm quy đổi (thang 4.0)</div>
                  <div className="font-mono text-lg font-semibold text-[#B81D24]">
                    {selectedCredit.DiemQuyDoi.toFixed(1)}
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <div>
                  <span className="text-[#64748B]">Học phần đối tác: </span>
                  <span className="font-medium text-[#111827]">{td?.TenHPDoiTac}</span>
                </div>
                <div>
                  <span className="text-[#64748B]">Học phần FTU: </span>
                  <span className="font-medium text-[#111827]">
                    {hp?.MaHP} — {hp?.TenHP} ({hp?.SoTinChi} tín chỉ)
                  </span>
                </div>
              </div>
              {canApprove && selectedCredit.TrangThai !== 'Đã duyệt' && (
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      updateCongNhanDiemStatus(selectedCredit.MaHS, selectedCredit.MaTD, 'Yêu cầu bổ sung');
                    }}
                    className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] font-medium text-[#B45309] hover:bg-[#FFFBEB] cursor-pointer"
                  >
                    Yêu cầu bổ sung
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateCongNhanDiemStatus(selectedCredit.MaHS, selectedCredit.MaTD, 'Đã duyệt');
                    }}
                    className="rounded-lg bg-[#15803D] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#166534] cursor-pointer"
                  >
                    Duyệt điểm
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </Drawer>

      {/* Equivalent Course Detail Drawer */}
      <Drawer
        open={Boolean(selectedTD)}
        onClose={() => setSelectedTDId(null)}
        title={selectedTD?.TenHPDoiTac || ''}
        subtitle={selectedTD ? `${selectedTD.MaTD} · ${getDoiTacName(selectedTD.MaDoiTac)}` : ''}
      >
        {selectedTD && (() => {
          const hp = db.HocPhan.find((h) => h.MaHP === selectedTD.MaHP);
          const expired = daysUntil(selectedTD.HanHieuLuc) < 0;
          return (
            <div className="grid grid-cols-2 gap-4 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] p-4 text-[13px]">
              <div>
                <div className="text-[11.5px] text-[#64748B]">Học phần FTU</div>
                <div className="font-medium text-[#111827] mt-0.5">{hp?.MaHP} — {hp?.TenHP}</div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">Số tín chỉ</div>
                <div className="font-mono text-[#111827] mt-0.5">{hp?.SoTinChi} tín chỉ</div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">Ngày duyệt</div>
                <div className="font-mono text-[#111827] mt-0.5">{formatDateVN(selectedTD.NgayDuyet)}</div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#64748B]">Hạn hiệu lực</div>
                <StatusText
                  label={`${formatDateVN(selectedTD.HanHieuLuc)}${expired ? ' · Hết hiệu lực' : ''}`}
                  tone={expired ? 'danger' : 'success'}
                  className="mt-0.5"
                />
              </div>
            </div>
          );
        })()}
      </Drawer>

      {/* Modal: Submit Application */}
      <Modal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title="Nộp hồ sơ trao đổi sinh viên"
      >
        <form onSubmit={handleSubmitApply} className="space-y-4">
          {applyError && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]">
              {applyError}
            </div>
          )}
          <div>
            <label htmlFor="ap-sv" className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Sinh viên
            </label>
            <select
              id="ap-sv"
              value={applyForm.MaSV}
              onChange={(e) => setApplyForm((f) => ({ ...f, MaSV: e.target.value }))}
              disabled={currentRole === 'Sinh viên' && Boolean(currentStudent)}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white disabled:bg-[#F1EDED]"
            >
              {db.SinhVien.map((sv) => (
                <option key={sv.MaSV} value={sv.MaSV}>
                  {sv.MaSV} — {sv.HoTen} (GPA {sv.GPA.toFixed(2)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ap-ct" className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Chương trình trao đổi
            </label>
            <select
              id="ap-ct"
              value={applyForm.MaCT}
              onChange={(e) => setApplyForm((f) => ({ ...f, MaCT: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
            >
              {db.ChuongTrinh.map((ct) => (
                <option key={ct.MaCT} value={ct.MaCT}>
                  {ct.MaCT} — {ct.TenCT}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ap-cc" className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Chứng chỉ ngoại ngữ (có thể bổ sung sau)
            </label>
            <input
              id="ap-cc"
              value={applyForm.ChungChiNN}
              onChange={(e) => setApplyForm((f) => ({ ...f, ChungChiNN: e.target.value }))}
              placeholder="Ví dụ: IELTS 7.0, TOEFL iBT 95..."
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
            />
          </div>
          <div>
            <div className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Tệp hồ sơ PDF (bản scan gửi phòng xét duyệt, tối đa 10 MB)
            </div>
            <input
              id="ap-pdf"
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleSelectApplyPdf}
              className="hidden"
            />
            {applyPdfFile ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] px-3 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 text-[#B81D24] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#111827] truncate">
                      {applyPdfFile.name}
                    </div>
                    <div className="text-[11.5px] text-[#64748B] tabular-nums">
                      {formatFileSize(applyPdfFile.size)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <label
                    htmlFor="ap-pdf"
                    className="text-[12px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                  >
                    Đổi tệp
                  </label>
                  <button
                    type="button"
                    onClick={() => setApplyPdfFile(null)}
                    aria-label="Xóa tệp PDF đã chọn"
                    className="rounded p-1 text-[#64748B] hover:text-[#111827] hover:bg-[#F1EDED] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <label
                htmlFor="ap-pdf"
                className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-[#B81D24]/50 bg-[#FDF7F7] px-4 py-3 text-[13px] font-medium text-[#B81D24] hover:bg-[#FCEEEE] transition-colors cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                Nộp tệp PDF lên phòng xét duyệt
              </label>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setApplyOpen(false)}
              disabled={applyUploading}
              className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] font-medium text-[#475569] hover:bg-[#F8F6F6] disabled:opacity-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={applyUploading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] disabled:opacity-60 cursor-pointer"
            >
              {applyUploading && <Loader2 className="h-4 w-4 animate-spin" />}
              {applyUploading ? 'Đang tải PDF...' : 'Gửi hồ sơ'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Review / Supplement Application */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={
          canApprove
            ? `Xét duyệt / bổ sung hồ sơ ${reviewTarget?.MaHS || ''}`
            : `Bổ sung thông tin ${reviewTarget?.MaHS || ''}`
        }
      >
        <form onSubmit={handleSaveReview} className="space-y-4">
          {reviewError && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]">
              {reviewError}
            </div>
          )}
          <div>
            <label htmlFor="rv-cc" className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Chứng chỉ ngoại ngữ
            </label>
            <input
              id="rv-cc"
              value={reviewForm.ChungChiNN}
              onChange={(e) => setReviewForm((f) => ({ ...f, ChungChiNN: e.target.value }))}
              placeholder="Ví dụ: IELTS 7.0"
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
            />
          </div>
          {canApprove && (
            <>
              <div>
                <label htmlFor="rv-st" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                  Trạng thái xử lý
                </label>
                <select
                  id="rv-st"
                  value={reviewForm.TrangThai}
                  onChange={(e) =>
                    setReviewForm((f) => ({ ...f, TrangThai: e.target.value as TrangThaiHoSo }))
                  }
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
                >
                  <option value="Đã nộp">Đã nộp</option>
                  <option value="Đang kiểm tra">Đang kiểm tra</option>
                  <option value="Đang xét duyệt">Đang xét duyệt</option>
                  <option value="Trúng tuyển">Trúng tuyển</option>
                  <option value="Từ chối">Từ chối</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rv-sc" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                    Điểm xét tuyển (thang 10)
                  </label>
                  <input
                    id="rv-sc"
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    value={reviewForm.DiemXet}
                    onChange={(e) => setReviewForm((f) => ({ ...f, DiemXet: e.target.value }))}
                    placeholder="Ví dụ: 8.5"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="rv-qd" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                    Số quyết định {reviewForm.TrangThai === 'Trúng tuyển' ? '*' : ''}
                  </label>
                  <input
                    id="rv-qd"
                    value={reviewForm.SoQuyetDinh}
                    onChange={(e) => setReviewForm((f) => ({ ...f, SoQuyetDinh: e.target.value }))}
                    placeholder="Ví dụ: 1502/QĐ-ĐHNT"
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] font-mono"
                  />
                </div>
              </div>
            </>
          )}
          <div>
            <div className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Tệp hồ sơ PDF (bổ sung hoặc thay thế, tối đa 10 MB)
            </div>
            <input
              id="rv-pdf"
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleSelectReviewPdf}
              className="hidden"
            />
            {reviewPdfFile ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] px-3 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 text-[#B81D24] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#111827] truncate">
                      {reviewPdfFile.name}
                    </div>
                    <div className="text-[11.5px] text-[#64748B] tabular-nums">
                      Tệp mới · {formatFileSize(reviewPdfFile.size)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewPdfFile(null)}
                  aria-label="Hủy tệp PDF mới chọn"
                  className="rounded p-1 text-[#64748B] hover:text-[#111827] hover:bg-[#F1EDED] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : !removeExistingReviewPdf && isSafePdfUrl(reviewTarget?.PdfUrl) ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] px-3 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 text-[#B81D24] shrink-0" />
                  <div className="min-w-0">
                    <a
                      href={reviewTarget.PdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[13px] font-medium text-[#B81D24] hover:underline truncate block"
                    >
                      {reviewTarget.PdfFileName || 'ho-so-xet-duyet.pdf'}
                    </a>
                    {reviewTarget.PdfFileSize ? (
                      <div className="text-[11.5px] text-[#64748B] tabular-nums">
                        {formatFileSize(reviewTarget.PdfFileSize)}
                      </div>
                    ) : null}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <label
                    htmlFor="rv-pdf"
                    className="text-[12px] font-medium text-[#B81D24] hover:underline cursor-pointer"
                  >
                    Thay PDF
                  </label>
                  <button
                    type="button"
                    onClick={() => setRemoveExistingReviewPdf(true)}
                    className="text-[12px] text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                  >
                    Gỡ
                  </button>
                </div>
              </div>
            ) : (
              <label
                htmlFor="rv-pdf"
                className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-[#B81D24]/50 bg-[#FDF7F7] px-4 py-2.5 text-[13px] font-medium text-[#B81D24] hover:bg-[#FCEEEE] transition-colors cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                Tải lên tệp PDF hồ sơ
              </label>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReviewTarget(null)}
              disabled={reviewUploading}
              className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] font-medium text-[#475569] hover:bg-[#F8F6F6] disabled:opacity-50 cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={reviewUploading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#96151B] disabled:opacity-60 cursor-pointer"
            >
              {reviewUploading && <Loader2 className="h-4 w-4 animate-spin" />}
              {reviewUploading ? 'Đang tải PDF...' : 'Lưu thông tin'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Supplement Credit Score */}
      <Modal
        open={Boolean(editCreditTarget)}
        onClose={() => setEditCreditTarget(null)}
        title="Bổ sung điểm gốc công nhận tín chỉ"
      >
        <form onSubmit={handleUpdateCreditScore} className="space-y-4">
          {editCreditError && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]">
              {editCreditError}
            </div>
          )}
          <div>
            <label htmlFor="ec-score" className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Điểm gốc (thang 10)
            </label>
            <input
              id="ec-score"
              type="number"
              step="0.1"
              min="0"
              max="10"
              value={editCreditScore}
              onChange={(e) => setEditCreditScore(Number(e.target.value))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] font-mono"
            />
          </div>
          <div className="text-[13px] text-[#475569]">
            Điểm quy đổi mới:{' '}
            <span className="font-mono font-semibold text-[#B81D24]">
              {convertScore10To4(Number(editCreditScore)).toFixed(1)} / 4.0
            </span>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditCreditTarget(null)}
              className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
            >
              Lưu & gửi duyệt lại
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Add Program */}
      <Modal
        open={programOpen}
        onClose={() => setProgramOpen(false)}
        title="Mở chương trình trao đổi mới"
      >
        <form onSubmit={handleAddProgram} className="space-y-4">
          {programError && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]">
              {programError}
            </div>
          )}
          <div>
            <label htmlFor="pr-name" className="block text-[12.5px] font-medium text-[#334155] mb-1">
              Tên chương trình *
            </label>
            <input
              id="pr-name"
              required
              value={programForm.TenCT}
              onChange={(e) => setProgramForm((f) => ({ ...f, TenCT: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pr-type" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Loại chương trình
              </label>
              <select
                id="pr-type"
                value={programForm.LoaiCT}
                onChange={(e) =>
                  setProgramForm((f) => ({ ...f, LoaiCT: e.target.value as ChuongTrinh['LoaiCT'] }))
                }
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
              >
                <option value="Trao đổi sinh viên">Trao đổi sinh viên</option>
                <option value="Chuyển tiếp tín chỉ">Chuyển tiếp tín chỉ</option>
                <option value="Trại hè quốc tế">Trại hè quốc tế</option>
                <option value="Liên kết ngắn hạn">Liên kết ngắn hạn</option>
              </select>
            </div>
            <div>
              <label htmlFor="pr-tt" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Thỏa thuận gắn kết (còn hiệu lực) *
              </label>
              <select
                id="pr-tt"
                value={programForm.MaTT}
                onChange={(e) => setProgramForm((f) => ({ ...f, MaTT: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
              >
                {activeAgreements.map((t) => (
                  <option key={t.MaTT} value={t.MaTT}>
                    {t.MaTT} ({t.Loai}) — {getDoiTacName(t.MaDoiTac)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pr-sem" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Học kỳ *
              </label>
              <input
                id="pr-sem"
                required
                value={programForm.HocKy}
                onChange={(e) => setProgramForm((f) => ({ ...f, HocKy: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
              />
            </div>
            <div>
              <label htmlFor="pr-quota" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Chỉ tiêu *
              </label>
              <input
                id="pr-quota"
                type="number"
                min={1}
                required
                value={programForm.ChiTieu}
                onChange={(e) => setProgramForm((f) => ({ ...f, ChiTieu: Number(e.target.value) }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] font-mono"
              />
            </div>
            <div>
              <label htmlFor="pr-due" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Hạn nộp hồ sơ *
              </label>
              <input
                id="pr-due"
                type="date"
                required
                value={programForm.HanNop}
                onChange={(e) => setProgramForm((f) => ({ ...f, HanNop: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setProgramOpen(false)}
              className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white cursor-pointer"
            >
              Tạo chương trình
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Add Credit Recognition */}
      <Modal
        open={creditOpen}
        onClose={() => setCreditOpen(false)}
        title="Kê khai công nhận điểm tín chỉ"
      >
        <form onSubmit={handleAddCredit} className="space-y-4">
          {creditError && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B91C1C]">
              {creditError}
            </div>
          )}
          <select
            value={creditForm.MaHS}
            onChange={(e) => setCreditForm((f) => ({ ...f, MaHS: e.target.value, MaTD: '' }))}
            className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
          >
            {eligibleApplicationsForCredit.map((h) => (
              <option key={h.MaHS} value={h.MaHS}>
                {h.MaHS} — {getSinhVienName(h.MaSV)} ({h.MaCT})
              </option>
            ))}
          </select>
          {matchingEquivalents.length === 0 ? (
            <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[12.5px] text-[#B45309]">
              Không có học phần tương đương còn hiệu lực khớp đối tác.
            </div>
          ) : (
            <select
              value={creditForm.MaTD || matchingEquivalents[0]?.MaTD || ''}
              onChange={(e) => setCreditForm((f) => ({ ...f, MaTD: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] bg-white"
            >
              {matchingEquivalents.map((td) => (
                <option key={td.MaTD} value={td.MaTD}>
                  {td.MaTD} — {td.TenHPDoiTac} → {td.MaHP}
                </option>
              ))}
            </select>
          )}
          <div className="grid grid-cols-2 gap-4 items-end">
            <div>
              <label htmlFor="cr-g" className="block text-[12.5px] font-medium text-[#334155] mb-1">
                Điểm gốc (thang 10)
              </label>
              <input
                id="cr-g"
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={creditForm.DiemGoc}
                onChange={(e) => setCreditForm((f) => ({ ...f, DiemGoc: Number(e.target.value) }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-[13.5px] font-mono"
              />
            </div>
            <div className="rounded-lg border border-[#E6E2E2] bg-[#FCFBFB] px-3.5 py-2">
              <div className="text-[11.5px] text-[#64748B]">Quy đổi (4.0)</div>
              <div className="font-mono text-lg font-semibold text-[#B81D24] tabular-nums">
                {convertScore10To4(Number(creditForm.DiemGoc)).toFixed(1)}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreditOpen(false)}
              className="rounded-lg border border-[#E6E2E2] px-4 py-2 text-[13px] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={matchingEquivalents.length === 0}
              className="rounded-lg bg-[#B81D24] px-4 py-2 text-[13px] font-medium text-white disabled:opacity-50 cursor-pointer"
            >
              Lưu công nhận điểm
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
