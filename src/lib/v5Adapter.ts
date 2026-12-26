import type { FtuDatabase, TrangThaiCongNhan, TrangThaiDoan, TrangThaiDuAn, TrangThaiHoSo, TrangThaiThoaThuan, VaiTroHeThong } from '../types/erd.ts';
import type { FtuV5Database } from '../types/erdV5.ts';
import { daysUntil } from '../utils/dateAndCsv.ts';

// Tỷ giá quy đổi tham chiếu để hiển thị ngân sách/học bổng thống nhất trên các biểu đồ cũ
const FX_TO_VND: Record<string, number> = {
  VND: 1,
  EUR: 27000,
  USD: 25400,
};

export function toVnd(amount: number, currency: string): number {
  return Math.round(amount * (FX_TO_VND[currency.toUpperCase()] ?? 1));
}

export function fmtUnitId(id: number): string {
  return `DV-${id}`;
}

export function fmtPersonId(id: number): string {
  return `P-${id}`;
}

export function fmtPartnerId(id: number): string {
  return `DT-${String(id).padStart(3, '0')}`;
}

export function fmtAgreementId(id: number): string {
  return `TT-${id}`;
}

export function fmtProgramId(id: number): string {
  return `CT-${String(id).padStart(2, '0')}`;
}

export function fmtAppId(id: number): string {
  return `HS-${String(id).padStart(3, '0')}`;
}

export function fmtDelegationId(id: number): string {
  return `DOAN-${id}`;
}

export function fmtProjectId(id: number): string {
  return `DA-${id}`;
}

export function fmtConferenceId(id: number): string {
  return `HT-${id}`;
}

export function fmtTaskId(id: number): string {
  return `YC-${String(id).padStart(2, '0')}`;
}

export function fmtScholarshipId(id: number): string {
  return `HB-${String(id).padStart(3, '0')}`;
}

export function fmtInboundId(id: number): string {
  return `SVQT-${String(id).padStart(3, '0')}`;
}

export function fmtLoanId(id: number): string {
  return `MHC-${String(id).padStart(3, '0')}`;
}

export function parseNumId(id: string | null | undefined): number {
  if (!id) return 0;
  const m = String(id).match(/(\d+)$/);
  return m ? Number(m[1]) : 0;
}

// Ánh xạ 6 vai trò demo sang person_id thật trong core_person (bản v5 không còn bảng TaiKhoan)
export const V5_ROLE_ACCOUNTS: {
  username: string;
  role: VaiTroHeThong;
  personId: number;
  isStudent: boolean;
}[] = [
  { username: 'admin.htqt', role: 'Quản trị hệ thống', personId: 106, isStudent: false },
  { username: 'truongphong.htqt', role: 'Lãnh đạo Phòng', personId: 107, isStudent: false },
  { username: 'chuyenvien.htqt', role: 'Chuyên viên HTQT', personId: 106, isStudent: false },
  { username: 'daumoi.ktkdqt', role: 'Đầu mối đơn vị', personId: 103, isStudent: false },
  { username: 'gv.minhanh', role: 'Cán bộ, giảng viên', personId: 103, isStudent: false },
  { username: 'sv.101', role: 'Sinh viên', personId: 101, isStudent: true },
];

function mapAgreementStatus(
  status: string,
  effectiveTo: string | null
): TrangThaiThoaThuan {
  if (status === 'draft') return 'Đang đàm phán';
  if (status === 'expired' || status === 'terminated') return 'Hết hạn';
  if (!effectiveTo) return 'Còn hiệu lực';
  const rem = daysUntil(effectiveTo);
  if (rem < 0) return 'Hết hạn';
  if (rem <= 90) return 'Sắp hết hạn';
  return 'Còn hiệu lực';
}

function mapOutboundStatus(status: string): TrangThaiHoSo {
  switch (status) {
    case 'selected':
    case 'nominated':
    case 'accepted':
    case 'extended':
    case 'returned':
      return 'Trúng tuyển';
    case 'rejected':
    case 'cancelled':
      return 'Từ chối';
    case 'submitted':
    default:
      return 'Đã nộp';
  }
}

function mapDelegationStatus(status: string): TrangThaiDoan {
  switch (status) {
    case 'approved':
      return 'Đã phê duyệt';
    case 'completed':
      return 'Đã hoàn thành';
    case 'cancelled':
    case 'planned':
    default:
      return 'Đề xuất';
  }
}

function mapProjectStatus(status: string): TrangThaiDuAn {
  switch (status) {
    case 'active':
    case 'awarded':
      return 'Đang triển khai';
    case 'completed':
      return 'Hoàn thành';
    case 'rejected':
    case 'cancelled':
      return 'Tạm dừng';
    default:
      return 'Đề xuất';
  }
}

function mapVerifyStatus(status: string): TrangThaiCongNhan {
  if (status === 'verified') return 'Đã duyệt';
  if (status === 'mismatch') return 'Yêu cầu bổ sung';
  return 'Chờ duyệt';
}

function score10ToGpa4Dynamic(v5: FtuV5Database, score10: number): number {
  const rounded = Math.round(score10 * 10) / 10;
  const gs = v5.ia_grade_scale.find(
    (s) => rounded >= s.min_score_10 && rounded <= s.max_score_10
  );
  return gs?.gpa_4 ?? 0;
}

// Chiếu trực tiếp 42 bảng chuẩn v5 → view-model FtuDatabase cho 5 màn hình hiện có (không lưu trùng trên Firestore!)
export function v5ToLegacyViewModel(v5: FtuV5Database): FtuDatabase {
  const staffUnitMap = new Map<number, string>([
    [103, fmtUnitId(5)],
    [106, fmtUnitId(1)],
    [107, fmtUnitId(4)],
    [108, fmtUnitId(1)],
    [110, fmtUnitId(1)],
  ]);

  const studentIds = new Set<number>([101, 102, 109]);
  v5.ia_outbound_app.forEach((o) => {
    if (o.participant_type === 'student') {
      const f = v5.fact_request.find((r) => r.request_id === o.request_id);
      if (f) studentIds.add(f.person_id);
    }
  });
  v5.ia_special_app.forEach((s) => {
    const f = v5.fact_request.find((r) => r.request_id === s.request_id);
    if (f) studentIds.add(f.person_id);
  });

  const DonVi: FtuDatabase['DonVi'] = v5.core_unit.map((u) => ({
    MaDonVi: fmtUnitId(u.unit_id),
    TenDonVi: u.unit_name,
    LoaiDonVi: u.unit_name.startsWith('Khoa')
      ? 'Khoa'
      : u.unit_name.startsWith('Viện')
      ? 'Viện'
      : 'Phòng ban',
  }));

  const staffRoleLabels: Record<number, string> = {
    103: 'Giảng viên / Chủ nhiệm dự án',
    106: 'Chuyên viên HTPTQT',
    107: 'Ban Giám hiệu (Phê duyệt)',
    108: 'Biên / Phiên dịch viên',
    110: 'Khách mời quốc tế',
  };

  const CanBo: FtuDatabase['CanBo'] = v5.core_person
    .filter((p) => !studentIds.has(p.person_id) && ![104, 105].includes(p.person_id))
    .map((p) => ({
      MaCB: fmtPersonId(p.person_id),
      HoTen: p.full_name,
      Email: `${p.person_id}@ftu.edu.vn`,
      ChucVu: staffRoleLabels[p.person_id] || 'Cán bộ',
      MaDonVi: staffUnitMap.get(p.person_id) || fmtUnitId(1),
    }));

  const SinhVien: FtuDatabase['SinhVien'] = v5.core_person
    .filter((p) => studentIds.has(p.person_id))
    .map((p) => {
      const app = v5.ia_outbound_app.find((o) => {
        const f = v5.fact_request.find((r) => r.request_id === o.request_id);
        return f?.person_id === p.person_id;
      });
      const edusoft = v5.core_identifier.find(
        (ci) => ci.person_id === p.person_id && ci.system_name === 'Edusoft'
      );
      return {
        MaSV: fmtPersonId(p.person_id),
        HoTen: p.full_name,
        Email: edusoft ? `${edusoft.external_code.toLowerCase()}@ftu.edu.vn` : `${p.person_id}@ftu.edu.vn`,
        GPA: app?.gpa_4 ?? 3.2,
        MaDonVi: fmtUnitId(5),
      };
    });

  const TaiKhoan: FtuDatabase['TaiKhoan'] = V5_ROLE_ACCOUNTS.map((acc) => ({
    TenDangNhap: acc.username,
    MatKhauHash: 'v5_auth_demo',
    VaiTro: acc.role,
    MaCB: acc.isStudent ? null : fmtPersonId(acc.personId),
    MaSV: acc.isStudent ? fmtPersonId(acc.personId) : null,
  }));

  const DoiTac: FtuDatabase['DoiTac'] = v5.ia_partner.map((p) => ({
    MaDoiTac: fmtPartnerId(p.partner_id),
    TenDoiTac: p.name,
    QuocGia: p.country,
    LoaiDoiTac:
      p.partner_type === 'university'
        ? 'Đại học'
        : p.partner_type === 'company'
        ? 'Doanh nghiệp'
        : 'Tổ chức quốc tế',
    EmailLienHe: p.contact_email || '',
  }));

  const ThoaThuan: FtuDatabase['ThoaThuan'] = v5.ia_agreement.map((a) => ({
    MaTT: a.agreement_no,
    MaDoiTac: fmtPartnerId(a.partner_id),
    Loai: a.agreement_type === 'MOA' ? 'MOA' : 'MOU',
    NgayKy: a.signed_date || a.effective_from,
    NgayHetHan: a.effective_to || '2099-12-31',
    TrangThai: mapAgreementStatus(a.status, a.effective_to),
    MaCB: fmtPersonId(
      v5.fact_request.find((r) => r.request_id === a.request_id)?.person_id ?? 106
    ),
  }));

  const agreementNoMap = new Map(v5.ia_agreement.map((a) => [a.agreement_id, a.agreement_no]));
  const ThoaThuan_DonVi: FtuDatabase['ThoaThuan_DonVi'] = v5.ia_agreement_unit.map((au) => ({
    MaTT: agreementNoMap.get(au.agreement_id) || fmtAgreementId(au.agreement_id),
    MaDonVi: fmtUnitId(au.unit_id),
  }));

  const ChuongTrinh: FtuDatabase['ChuongTrinh'] = v5.ia_exchange_program.map((p) => {
    const partner = v5.ia_partner.find((pt) => pt.partner_id === p.partner_id);
    return {
      MaCT: fmtProgramId(p.program_id),
      TenCT: `Trao đổi ${p.direction === 'outbound' ? 'đi' : 'đến'} — ${partner?.name || 'Đối tác'} (${p.term})`,
      LoaiCT: 'Trao đổi sinh viên',
      MaTT: p.agreement_id
        ? agreementNoMap.get(p.agreement_id) || fmtAgreementId(p.agreement_id)
        : v5.ia_agreement[0]?.agreement_no || '',
      HocKy: `HK${p.term.slice(-1)} ${p.term.slice(0, 4)}`,
      ChiTieu: p.quota,
      HanNop: p.app_deadline || '2026-12-31',
    };
  });

  const HoSoDangKy: FtuDatabase['HoSoDangKy'] = v5.ia_outbound_app.map((o) => {
    const f = v5.fact_request.find((r) => r.request_id === o.request_id);
    const matched = v5.ia_outbound_preference.find(
      (op) => op.app_id === o.app_id && op.selection_status === 'matched'
    );
    const fallbackPref = v5.ia_outbound_preference.find((op) => op.app_id === o.app_id);
    const progId = matched?.program_id ?? fallbackPref?.program_id ?? v5.ia_exchange_program[0]?.program_id ?? 1;
    const score10 =
      o.gpa_4 !== null ? Math.min(10, Math.round((o.gpa_4 + o.priority_bonus) * 2.5 * 10) / 10) : null;

    return {
      MaHS: fmtAppId(o.app_id),
      MaSV: fmtPersonId(f?.person_id ?? 101),
      MaCT: fmtProgramId(progId),
      NgayNop: f?.opened_at || '2026-09-01',
      ChungChiNN: o.lang_score || 'Chưa cập nhật',
      DiemXet: score10,
      TrangThai: mapOutboundStatus(f?.status || 'submitted'),
      SoQuyetDinh: o.decision_no,
      PdfFileName: o.pdf_file_name ?? null,
      PdfFileSize: o.pdf_file_size ?? null,
      PdfUrl: o.pdf_url ?? null,
    };
  });

  const HocPhan: FtuDatabase['HocPhan'] = v5.ug_course.map((c) => ({
    MaHP: `HP-${c.course_id}`,
    TenHP: c.name,
    SoTinChi: c.credits,
  }));

  const HocPhanTuongDuong: FtuDatabase['HocPhanTuongDuong'] = v5.ug_course_equivalence.map((e) => {
    const partner = v5.ia_partner.find((p) => p.name === e.partner_name);
    return {
      MaTD: `TD-${e.equiv_id}`,
      MaDoiTac: partner ? fmtPartnerId(partner.partner_id) : fmtPartnerId(1),
      TenHPDoiTac: `${e.partner_course_code} — ${e.partner_course_name || ''}`.trim(),
      MaHP: `HP-${e.course_id}`,
      NgayDuyet: '2026-01-15',
      HanHieuLuc: '2029-12-31',
    };
  });

  const CongNhanDiem: FtuDatabase['CongNhanDiem'] = v5.ug_transfer_item.map((item) => {
    const verify = v5.ia_transcript_verify.find(
      (tv) => tv.transfer_request_id === item.request_id
    );
    const appId = verify?.app_id ?? 1;
    const score = item.grade ?? 0;
    return {
      MaHS: fmtAppId(appId),
      MaTD: `TD-${item.equiv_id}`,
      DiemGoc: score,
      DiemQuyDoi: score10ToGpa4Dynamic(v5, score),
      TrangThai: mapVerifyStatus(verify?.status || 'pending'),
    };
  });

  const HocBong: FtuDatabase['HocBong'] = v5.ia_scholarship.map((s) => ({
    MaHB: fmtScholarshipId(s.scholarship_id),
    TenHB: s.name,
    NguonTaiTro:
      s.sponsor_partner_id
        ? v5.ia_partner.find((p) => p.partner_id === s.sponsor_partner_id)?.name || 'Đối tác'
        : 'Quỹ FTU',
    GiaTri: toVnd(s.amount, s.currency),
    MaDoiTac: s.sponsor_partner_id ? fmtPartnerId(s.sponsor_partner_id) : null,
  }));

  const NhanHocBong: FtuDatabase['NhanHocBong'] = v5.ia_scholarship_award.map((w) => ({
    MaHB: fmtScholarshipId(w.scholarship_id),
    MaSV: fmtPersonId(w.person_id),
    NgayCap: w.awarded_at,
  }));

  const SinhVienQuocTe: FtuDatabase['SinhVienQuocTe'] = v5.ia_inbound_app.map((i) => {
    const f = v5.fact_request.find((r) => r.request_id === i.request_id);
    const p = f ? v5.core_person.find((x) => x.person_id === f.person_id) : undefined;
    const doc = v5.ia_inbound_document.find((d) => d.inbound_id === i.inbound_id);
    const partner = i.home_partner_id
      ? v5.ia_partner.find((pt) => pt.partner_id === i.home_partner_id)
      : undefined;
    return {
      MaSVQT: fmtInboundId(i.inbound_id),
      HoTen: p?.full_name || `SVQT ${i.inbound_id}`,
      QuocTich: partner?.country || 'Quốc tế',
      SoHoChieu: doc?.passport_no || '—',
      HanHoChieu: doc?.passport_expiry || '2028-01-01',
      HanVisa: i.visa_expiry || '2027-01-01',
      HanBaoHiem: doc?.insurance_expiry || '2027-01-01',
      DienHoc:
        i.study_type === 'exchange'
          ? 'Trao đổi'
          : i.study_type === 'full_time'
          ? 'Chính quy'
          : 'Thực tập',
      MaDoiTac: i.home_partner_id ? fmtPartnerId(i.home_partner_id) : fmtPartnerId(1),
      MaCB: fmtPersonId(106),
      MaDonVi: f?.unit_id ? fmtUnitId(f.unit_id) : fmtUnitId(1),
      MaCT: i.program_id ? fmtProgramId(i.program_id) : null,
    };
  });

  const DoanCongTac: FtuDatabase['DoanCongTac'] = v5.ia_delegation.map((d) => ({
    MaDoan: fmtDelegationId(d.delegation_id),
    TenDoan: d.title,
    LoaiDoan: d.direction === 'outbound' ? 'Đoàn ra' : 'Đoàn vào',
    MaDoiTac: d.partner_id ? fmtPartnerId(d.partner_id) : fmtPartnerId(1),
    MaDonVi: fmtUnitId(d.host_unit_id),
    NgayDi: d.start_date,
    NgayVe: d.end_date,
    KinhPhi: 0,
    TrangThai: mapDelegationStatus(d.status),
  }));

  const DoanCongTac_CanBo: FtuDatabase['DoanCongTac_CanBo'] = v5.ia_delegation_member.map((m) => ({
    MaDoan: fmtDelegationId(m.delegation_id),
    MaCB: fmtPersonId(m.person_id),
    VaiTro: m.role.includes('Trưởng')
      ? 'Trưởng đoàn'
      : m.role.includes('Thư ký')
      ? 'Thư ký đoàn'
      : 'Thành viên',
  }));

  const HoChieuCongVu: FtuDatabase['HoChieuCongVu'] = v5.ia_official_passport.map((p) => ({
    SoHoChieu: p.passport_no,
    MaCB: fmtPersonId(p.person_id),
    NgayHetHan: p.expiry_date,
  }));

  const MuonHoChieu: FtuDatabase['MuonHoChieu'] = v5.ia_passport_loan.map((l) => ({
    MaMuon: fmtLoanId(l.loan_id),
    SoHoChieu: l.passport_no,
    MaDoan: fmtDelegationId(l.delegation_id),
    NgayMuon: l.borrowed_at,
    NgayTra: l.returned_at,
  }));

  const DuAn: FtuDatabase['DuAn'] = v5.ia_project.map((p) => ({
    MaDA: p.project_code,
    TenDA: p.title,
    NhaTaiTro: p.sponsor_partner_id
      ? v5.ia_partner.find((pt) => pt.partner_id === p.sponsor_partner_id)?.name || 'Đối tác'
      : 'Đang tìm kiếm nguồn tài trợ',
    KinhPhi: toVnd(p.budget_amount, p.currency),
    NgayBatDau: p.start_date || '2027-01-01',
    NgayKetThuc: p.end_date || '2027-12-31',
    TrangThai: mapProjectStatus(p.status),
    MaDonVi: fmtUnitId(p.lead_unit_id),
    MaCB: fmtPersonId(p.manager_id),
  }));

  const projectCodeMap = new Map(v5.ia_project.map((p) => [p.project_id, p.project_code]));
  const DuAn_ThanhVien: FtuDatabase['DuAn_ThanhVien'] = v5.ia_project_member.map((m) => ({
    MaDA: projectCodeMap.get(m.project_id) || fmtProjectId(m.project_id),
    MaCB: fmtPersonId(m.person_id),
    VaiTro: m.role,
  }));

  const DuAn_DoiTac: FtuDatabase['DuAn_DoiTac'] = v5.ia_project_partner.map((pp) => ({
    MaDA: projectCodeMap.get(pp.project_id) || fmtProjectId(pp.project_id),
    MaDoiTac: fmtPartnerId(pp.partner_id),
  }));

  const HoiThao: FtuDatabase['HoiThao'] = v5.ia_conference.map((c) => ({
    MaHT: fmtConferenceId(c.conference_id),
    TenHT: c.title,
    NgayToChuc: c.start_date,
    MaDonVi: fmtUnitId(c.host_unit_id),
  }));

  const seenConfPartner = new Set<string>();
  const HoiThao_DoiTac: FtuDatabase['HoiThao_DoiTac'] = [];
  for (const g of v5.ia_conference_guest) {
    if (!g.partner_id) continue;
    const key = `${g.conference_id}_${g.partner_id}`;
    if (seenConfPartner.has(key)) continue;
    seenConfPartner.add(key);
    HoiThao_DoiTac.push({
      MaHT: fmtConferenceId(g.conference_id),
      MaDoiTac: fmtPartnerId(g.partner_id),
    });
  }

  const YeuCauDichThuat: FtuDatabase['YeuCauDichThuat'] = v5.ia_interpretation_task.map((t) => ({
    MaYC: fmtTaskId(t.task_id),
    MaDonVi: fmtUnitId(1),
    MaHT: t.conference_id ? fmtConferenceId(t.conference_id) : null,
    LoaiYC: t.task_type === 'interpretation' ? 'Phiên dịch hội thảo' : 'Biên dịch tài liệu',
    TieuDe: `${t.task_type === 'interpretation' ? 'Phiên dịch' : 'Biên dịch'} ${t.language_pair}${t.delegation_id ? ` (Đoàn #${t.delegation_id})` : ''}`,
    MaCB: fmtPersonId(t.translator_id),
    HanHoanThanh: t.task_date,
    TrangThai: t.status === 'completed' ? 'Hoàn thành' : t.status === 'assigned' ? 'Đang dịch' : 'Chờ phân công',
  }));

  const NhatKy: FtuDatabase['NhatKy'] = v5.audit_log.map((row) => ({
    id: row.id,
    thoiGian: row.thoiGian,
    nguoiThucHien: row.nguoiThucHien,
    vaiTro: (row.vaiTro as VaiTroHeThong) || 'Chuyên viên HTQT',
    bang: row.bang,
    hanhDong: row.hanhDong,
    moTa: row.moTa,
  }));

  return {
    DonVi,
    CanBo,
    SinhVien,
    TaiKhoan,
    DoiTac,
    ThoaThuan,
    ThoaThuan_DonVi,
    ChuongTrinh,
    HoSoDangKy,
    HocPhan,
    HocPhanTuongDuong,
    CongNhanDiem,
    HocBong,
    NhanHocBong,
    SinhVienQuocTe,
    DoanCongTac,
    DoanCongTac_CanBo,
    HoChieuCongVu,
    MuonHoChieu,
    DuAn,
    DuAn_ThanhVien,
    DuAn_DoiTac,
    HoiThao,
    HoiThao_DoiTac,
    YeuCauDichThuat,
    NhatKy,
  };
}
