// Mô hình dữ liệu chuẩn hóa v5 — khớp hoàn toàn 42 bảng SQL TINE313 v5
// (central.sql: 10, ia_schema.sql: 23, migration_008: 2, migration_009: 7) + bảng nhật ký audit_log

export type CoreIdentifierSystem = 'Edusoft' | 'HRM' | 'AIS' | 'Zamora';
export type CoreApprovalDecision = 'approved' | 'rejected' | 'returned';
export type IaPartnerType = 'university' | 'organization' | 'company' | 'government';
export type IaPartnerStatus = 'active' | 'inactive';
export type IaAgreementType = 'MOU' | 'MOA' | 'ADDENDUM';
export type IaAgreementStatus = 'draft' | 'active' | 'expired' | 'terminated';
export type IaProjectStatus =
  | 'prospecting'
  | 'proposed'
  | 'submitted'
  | 'awarded'
  | 'active'
  | 'completed'
  | 'rejected'
  | 'cancelled';
export type IaMilestoneStatus = 'pending' | 'in_progress' | 'done' | 'overdue';
export type IaDirection = 'outbound' | 'inbound';
export type IaProgramStatus = 'open' | 'closed' | 'cancelled';
export type IaParticipantType = 'student' | 'lecturer';
export type IaPrefStatus = 'pending' | 'matched' | 'waitlisted' | 'rejected';
export type IaLaStatus = 'pending' | 'approved' | 'rejected';
export type IaChangeReqType = 'return' | 'extension' | 'cancellation';
export type IaVerifyStatus = 'pending' | 'verified' | 'mismatch';
export type IaStudyType = 'exchange' | 'short_term' | 'full_time';
export type IaSpecialProgramType = 'transfer' | 'short_term' | 'internship' | 'dual_degree';
export type IaSecurityStatus = 'pending' | 'cleared' | 'flagged';
export type IaDelegationStatus = 'planned' | 'approved' | 'completed' | 'cancelled';
export type IaEventType = 'conference' | 'workshop' | 'seminar';
export type IaConferenceStatus = 'planning' | 'reported' | 'approved' | 'held' | 'cancelled';
export type IaGuestRole = 'keynote' | 'speaker' | 'guest' | 'organizer';
export type IaInvitationStatus = 'invited' | 'confirmed' | 'declined' | 'attended';
export type IaTaskType = 'translation' | 'interpretation';
export type IaTaskStatus = 'assigned' | 'completed' | 'cancelled';
export type IaReportType = 'term_summary' | 'annual_summary' | 'partner_review' | 'ad_hoc';
export type IaReportStatus = 'draft' | 'issued' | 'archived';

// ==========================================================
// central.sql (10 bảng)
// ==========================================================
export interface CoreUnit {
  unit_id: number;
  unit_name: string;
  unit_code: string | null;
}

export interface CorePerson {
  person_id: number;
  full_name: string;
  birth_date: string | null;
}

export interface CoreTerm {
  term: string;
  year: number;
  semester: 1 | 2 | 3;
}

export interface CoreIdentifier {
  identifier_id: number;
  person_id: number;
  system_name: CoreIdentifierSystem;
  external_code: string;
}

export interface FactRequest {
  request_id: number;
  person_id: number;
  unit_id: number;
  term: string | null;
  type: string;
  status: string;
  opened_at: string | null;
  closed_at: string | null;
}

export interface CoreApproval {
  approval_id: number;
  request_id: number;
  unit_id: number;
  approver_id: number;
  decision: CoreApprovalDecision;
  note: string | null;
  approved_at: string;
}

export interface UgCourse {
  course_id: number;
  name: string;
  credits: number;
}

export interface UgCourseEquivalence {
  equiv_id: number;
  course_id: number;
  partner_course_code: string;
  partner_course_name: string | null;
  partner_name: string;
  decision_no: string;
}

export interface UgTransferRequest {
  request_id: number;
  person_id: number;
  term: string;
  status: string;
}

export interface UgTransferItem {
  item_id: number;
  request_id: number;
  course_id: number;
  equiv_id: number;
  grade: number | null;
}

// ==========================================================
// ia_schema.sql (23 bảng)
// ==========================================================
export interface IaPartner {
  partner_id: number;
  name: string;
  country: string;
  partner_type: IaPartnerType;
  contact_email: string | null;
  website: string | null;
  status: IaPartnerStatus;
}

export interface IaAgreement {
  agreement_id: number;
  request_id: number;
  partner_id: number;
  agreement_no: string;
  agreement_type: IaAgreementType;
  scope: string | null;
  signed_date: string | null;
  effective_from: string;
  effective_to: string | null;
  exchange_quota: number;
  status: IaAgreementStatus;
  managing_unit_id: number | null;
}

export interface IaProject {
  project_id: number;
  request_id: number;
  project_code: string;
  title: string;
  sponsor_partner_id: number | null;
  lead_unit_id: number;
  manager_id: number;
  start_date: string | null;
  end_date: string | null;
  budget_amount: number;
  currency: string;
  status: IaProjectStatus;
}

export interface IaProjectPartner {
  project_id: number;
  partner_id: number;
  role: string;
}

export interface IaProjectMilestone {
  milestone_id: number;
  project_id: number;
  title: string;
  due_date: string;
  completed_at: string | null;
  status: IaMilestoneStatus;
}

export interface IaExchangeProgram {
  program_id: number;
  partner_id: number;
  agreement_id: number | null;
  term: string;
  direction: IaDirection;
  quota: number;
  min_gpa: number | null;
  lang_requirement: string | null;
  app_deadline: string | null;
  status: IaProgramStatus;
}

export interface IaOutboundApp {
  app_id: number;
  request_id: number;
  participant_type: IaParticipantType;
  gpa_4: number | null;
  lang_score: string | null;
  priority_bonus: number;
  commitment_signed: 0 | 1;
  decision_no: string | null;
  pdf_file_name?: string | null;
  pdf_file_size?: number | null;
  pdf_url?: string | null;
}

export interface IaOutboundPreference {
  app_id: number;
  pref_order: 1 | 2 | 3;
  program_id: number;
  selection_status: IaPrefStatus;
}

export interface IaLearningAgreement {
  la_id: number;
  app_id: number;
  partner_course_code: string;
  partner_course_name: string;
  partner_credits: number;
  ftu_course_id: number | null;
  approval_status: IaLaStatus;
}

export interface IaOutboundChangeReq {
  change_id: number;
  app_id: number;
  request_id: number;
  req_type: IaChangeReqType;
  form_code: '03-2024/CTTĐ' | '04-2024/CTTĐ' | '06-2024/CTTĐ';
  new_end_term: string | null;
  partner_confirmed: 0 | 1;
  commitment_signed: 0 | 1;
  reason: string | null;
  decision_no: string | null;
}

export interface IaTranscriptVerify {
  verify_id: number;
  transfer_request_id: number;
  app_id: number | null;
  partner_id: number;
  verified_by: number;
  verified_at: string;
  status: IaVerifyStatus;
}

export interface IaInboundApp {
  inbound_id: number;
  request_id: number;
  program_id: number | null;
  home_partner_id: number | null;
  study_type: IaStudyType;
  loa_no: string | null;
  visa_expiry: string | null;
}

export interface IaGradeScale {
  scale_id: number;
  min_score_10: number;
  max_score_10: number;
  letter_grade: string;
  gpa_4: number;
}

export interface IaInboundEnrollment {
  enroll_id: number;
  inbound_id: number;
  course_id: number;
  term: string;
  score_10: number | null;
}

export interface IaSpecialProgram {
  sp_program_id: number;
  partner_id: number;
  agreement_id: number | null;
  program_type: IaSpecialProgramType;
  title: string;
  term: string;
  quota: number | null;
  app_deadline: string | null;
  status: IaProgramStatus;
}

export interface IaSpecialApp {
  sp_app_id: number;
  request_id: number;
  sp_program_id: number;
}

export interface IaDelegation {
  delegation_id: number;
  request_id: number;
  direction: IaDirection;
  title: string;
  partner_id: number | null;
  host_unit_id: number;
  term: string;
  start_date: string;
  end_date: string;
  purpose: string | null;
  decision_no: string | null;
  security_status: IaSecurityStatus;
  status: IaDelegationStatus;
}

export interface IaDelegationMember {
  delegation_id: number;
  person_id: number;
  role: string;
  passport_no: string | null;
}

export interface IaConference {
  conference_id: number;
  request_id: number;
  event_type: IaEventType;
  title: string;
  theme_content: string;
  host_unit_id: number;
  term: string;
  start_date: string;
  end_date: string;
  venue: string | null;
  status: IaConferenceStatus;
}

export interface IaConferenceGuest {
  conference_id: number;
  person_id: number;
  partner_id: number | null;
  guest_role: IaGuestRole;
  invitation_status: IaInvitationStatus;
}

export interface IaInterpretationTask {
  task_id: number;
  conference_id: number | null;
  delegation_id: number | null;
  translator_id: number;
  task_type: IaTaskType;
  language_pair: string;
  task_date: string;
  fee_amount: number | null;
  status: IaTaskStatus;
}

export interface IaConferenceReport {
  report_id: number;
  request_id: number;
  conference_id: number;
  governing_unit_id: number | null;
  governing_agency_name: string | null;
  report_note: string | null;
  includes_guest_list: 0 | 1;
  submitted_at: string | null;
}

export interface IaRequestStatus {
  type: string;
  status: string;
}

// ==========================================================
// migration_008_ia_foreign_affairs_reporting.sql (2 bảng)
// ==========================================================
export interface IaReportLog {
  report_log_id: number;
  report_code: string;
  report_type: IaReportType;
  title: string;
  period_term: string;
  created_by: number;
  recipient_unit_id: number | null;
  generated_at: string;
  file_url: string | null;
  status: IaReportStatus;
}

export interface IaReportLogItem {
  report_log_id: number;
  report_id: number;
}

// ==========================================================
// migration_009_ia_support_services.sql (7 bảng)
// ==========================================================
export interface IaAgreementUnit {
  agreement_id: number;
  unit_id: number;
}

export interface IaProjectMember {
  project_id: number;
  person_id: number;
  role: string;
}

export interface IaInboundDocument {
  inbound_id: number;
  passport_no: string;
  passport_expiry: string;
  insurance_expiry: string | null;
}

export interface IaScholarship {
  scholarship_id: number;
  name: string;
  sponsor_partner_id: number | null;
  amount: number;
  currency: string;
}

export interface IaScholarshipAward {
  scholarship_id: number;
  person_id: number;
  awarded_at: string;
}

export interface IaOfficialPassport {
  passport_no: string;
  person_id: number;
  expiry_date: string;
}

export interface IaPassportLoan {
  loan_id: number;
  passport_no: string;
  delegation_id: number;
  borrowed_at: string;
  returned_at: string | null;
}

// ==========================================================
// Nhật ký thao tác ứng dụng (tách riêng khỏi ia_report_log)
// ==========================================================
export interface AuditLogRow {
  id: string;
  thoiGian: string;
  nguoiThucHien: string;
  vaiTro: string;
  bang: string;
  hanhDong: string;
  moTa: string;
}

// ==========================================================
// Database Container (42 bảng ERD v5 + audit_log = 43 tài liệu Firestore)
// ==========================================================
export interface FtuV5Database {
  // central.sql (10)
  core_unit: CoreUnit[];
  core_person: CorePerson[];
  core_term: CoreTerm[];
  core_identifier: CoreIdentifier[];
  fact_request: FactRequest[];
  core_approval: CoreApproval[];
  ug_course: UgCourse[];
  ug_course_equivalence: UgCourseEquivalence[];
  ug_transfer_request: UgTransferRequest[];
  ug_transfer_item: UgTransferItem[];

  // ia_schema.sql (23)
  ia_partner: IaPartner[];
  ia_agreement: IaAgreement[];
  ia_project: IaProject[];
  ia_project_partner: IaProjectPartner[];
  ia_project_milestone: IaProjectMilestone[];
  ia_exchange_program: IaExchangeProgram[];
  ia_outbound_app: IaOutboundApp[];
  ia_outbound_preference: IaOutboundPreference[];
  ia_learning_agreement: IaLearningAgreement[];
  ia_outbound_change_req: IaOutboundChangeReq[];
  ia_transcript_verify: IaTranscriptVerify[];
  ia_inbound_app: IaInboundApp[];
  ia_grade_scale: IaGradeScale[];
  ia_inbound_enrollment: IaInboundEnrollment[];
  ia_special_program: IaSpecialProgram[];
  ia_special_app: IaSpecialApp[];
  ia_delegation: IaDelegation[];
  ia_delegation_member: IaDelegationMember[];
  ia_conference: IaConference[];
  ia_conference_guest: IaConferenceGuest[];
  ia_interpretation_task: IaInterpretationTask[];
  ia_conference_report: IaConferenceReport[];
  ia_request_status: IaRequestStatus[];

  // migration_008 (2)
  ia_report_log: IaReportLog[];
  ia_report_log_item: IaReportLogItem[];

  // migration_009 (7)
  ia_agreement_unit: IaAgreementUnit[];
  ia_project_member: IaProjectMember[];
  ia_inbound_document: IaInboundDocument[];
  ia_scholarship: IaScholarship[];
  ia_scholarship_award: IaScholarshipAward[];
  ia_official_passport: IaOfficialPassport[];
  ia_passport_loan: IaPassportLoan[];

  // App audit log (1)
  audit_log: AuditLogRow[];
}

export type V5ErdTableName = Exclude<keyof FtuV5Database, 'audit_log'>;
export type V5StorageTableName = keyof FtuV5Database;

export const V5_ERD_TABLES: V5ErdTableName[] = [
  // central.sql (10)
  'core_unit',
  'core_person',
  'core_term',
  'core_identifier',
  'fact_request',
  'core_approval',
  'ug_course',
  'ug_course_equivalence',
  'ug_transfer_request',
  'ug_transfer_item',
  // ia_schema.sql (23)
  'ia_partner',
  'ia_agreement',
  'ia_project',
  'ia_project_partner',
  'ia_project_milestone',
  'ia_exchange_program',
  'ia_outbound_app',
  'ia_outbound_preference',
  'ia_learning_agreement',
  'ia_outbound_change_req',
  'ia_transcript_verify',
  'ia_inbound_app',
  'ia_grade_scale',
  'ia_inbound_enrollment',
  'ia_special_program',
  'ia_special_app',
  'ia_delegation',
  'ia_delegation_member',
  'ia_conference',
  'ia_conference_guest',
  'ia_interpretation_task',
  'ia_conference_report',
  'ia_request_status',
  // migration_008 (2)
  'ia_report_log',
  'ia_report_log_item',
  // migration_009 (7)
  'ia_agreement_unit',
  'ia_project_member',
  'ia_inbound_document',
  'ia_scholarship',
  'ia_scholarship_award',
  'ia_official_passport',
  'ia_passport_loan',
];

export const V5_STORAGE_TABLES: V5StorageTableName[] = [...V5_ERD_TABLES, 'audit_log'];

export const LEGACY_V1_TABLES = [
  'DonVi',
  'CanBo',
  'SinhVien',
  'TaiKhoan',
  'DoiTac',
  'ThoaThuan',
  'ThoaThuan_DonVi',
  'ChuongTrinh',
  'HoSoDangKy',
  'HocPhan',
  'HocPhanTuongDuong',
  'CongNhanDiem',
  'HocBong',
  'NhanHocBong',
  'SinhVienQuocTe',
  'DoanCongTac',
  'DoanCongTac_CanBo',
  'HoChieuCongVu',
  'MuonHoChieu',
  'DuAn',
  'DuAn_ThanhVien',
  'DuAn_DoiTac',
  'HoiThao',
  'HoiThao_DoiTac',
  'YeuCauDichThuat',
  'NhatKy',
] as const;

export interface V5TableGroupMeta {
  id: string;
  label: string;
  sqlFile: string;
  tables: V5ErdTableName[];
}

export const V5_TABLE_GROUPS: V5TableGroupMeta[] = [
  {
    id: 'central',
    label: 'Lõi dùng chung & QLĐT (10)',
    sqlFile: 'central.sql',
    tables: [
      'core_unit',
      'core_person',
      'core_term',
      'core_identifier',
      'fact_request',
      'core_approval',
      'ug_course',
      'ug_course_equivalence',
      'ug_transfer_request',
      'ug_transfer_item',
    ],
  },
  {
    id: 'ia_n1_n4',
    label: 'N1–N4: Đối tác, Dự án & Outbound (11)',
    sqlFile: 'ia_schema.sql',
    tables: [
      'ia_partner',
      'ia_agreement',
      'ia_project',
      'ia_project_partner',
      'ia_project_milestone',
      'ia_exchange_program',
      'ia_outbound_app',
      'ia_outbound_preference',
      'ia_learning_agreement',
      'ia_outbound_change_req',
      'ia_transcript_verify',
    ],
  },
  {
    id: 'ia_n5_n8',
    label: 'N5–N8: Inbound, Đoàn, Hội thảo (12)',
    sqlFile: 'ia_schema.sql',
    tables: [
      'ia_inbound_app',
      'ia_grade_scale',
      'ia_inbound_enrollment',
      'ia_special_program',
      'ia_special_app',
      'ia_delegation',
      'ia_delegation_member',
      'ia_conference',
      'ia_conference_guest',
      'ia_interpretation_task',
      'ia_conference_report',
      'ia_request_status',
    ],
  },
  {
    id: 'mig_008',
    label: 'N9: Báo cáo đối ngoại (2)',
    sqlFile: 'migration_008',
    tables: ['ia_report_log', 'ia_report_log_item'],
  },
  {
    id: 'mig_009',
    label: 'Dịch vụ hỗ trợ bổ sung (7)',
    sqlFile: 'migration_009',
    tables: [
      'ia_agreement_unit',
      'ia_project_member',
      'ia_inbound_document',
      'ia_scholarship',
      'ia_scholarship_award',
      'ia_official_passport',
      'ia_passport_loan',
    ],
  },
];

export const V5_TABLE_LABELS: Record<V5StorageTableName, { title: string; pk: string[] }> = {
  core_unit: { title: 'Đơn vị / Khoa / Phòng', pk: ['unit_id'] },
  core_person: { title: 'Nhân sự & Sinh viên', pk: ['person_id'] },
  core_term: { title: 'Học kỳ chuẩn', pk: ['term'] },
  core_identifier: { title: 'Ánh xạ mã liên hệ thống', pk: ['identifier_id'] },
  fact_request: { title: 'Đơn từ trung tâm (fact)', pk: ['request_id'] },
  core_approval: { title: 'Lịch sử phê duyệt', pk: ['approval_id'] },
  ug_course: { title: 'Học phần FTU', pk: ['course_id'] },
  ug_course_equivalence: { title: 'Danh mục môn tương đương', pk: ['equiv_id'] },
  ug_transfer_request: { title: 'Đơn chuyển điểm QLĐT', pk: ['request_id'] },
  ug_transfer_item: { title: 'Chi tiết môn chuyển điểm', pk: ['item_id'] },
  ia_partner: { title: 'Đối tác quốc tế', pk: ['partner_id'] },
  ia_agreement: { title: 'Thỏa thuận MOU/MOA/Addendum', pk: ['agreement_id'] },
  ia_project: { title: 'Dự án hợp tác quốc tế', pk: ['project_id'] },
  ia_project_partner: { title: 'Đối tác dự án', pk: ['project_id', 'partner_id'] },
  ia_project_milestone: { title: 'Mốc tiến độ dự án', pk: ['milestone_id'] },
  ia_exchange_program: { title: 'Chương trình trao đổi', pk: ['program_id'] },
  ia_outbound_app: { title: 'Hồ sơ Outbound', pk: ['app_id'] },
  ia_outbound_preference: { title: 'Nguyện vọng Outbound (1–3)', pk: ['app_id', 'pref_order'] },
  ia_learning_agreement: { title: 'Learning Agreement (Mẫu 09)', pk: ['la_id'] },
  ia_outbound_change_req: { title: 'Đơn phát sinh (Mẫu 03/04/06)', pk: ['change_id'] },
  ia_transcript_verify: { title: 'Xác nhận bảng điểm đối tác', pk: ['verify_id'] },
  ia_inbound_app: { title: 'Hồ sơ SV quốc tế (Inbound)', pk: ['inbound_id'] },
  ia_grade_scale: { title: 'Thang quy đổi điểm động', pk: ['scale_id'] },
  ia_inbound_enrollment: { title: 'Ghi danh & điểm Inbound', pk: ['enroll_id'] },
  ia_special_program: { title: 'Chương trình đặc thù (N6)', pk: ['sp_program_id'] },
  ia_special_app: { title: 'Hồ sơ chương trình đặc thù', pk: ['sp_app_id'] },
  ia_delegation: { title: 'Đoàn ra – Đoàn vào', pk: ['delegation_id'] },
  ia_delegation_member: { title: 'Thành viên đoàn', pk: ['delegation_id', 'person_id'] },
  ia_conference: { title: 'Hội nghị / Hội thảo quốc tế', pk: ['conference_id'] },
  ia_conference_guest: { title: 'Khách mời hội thảo', pk: ['conference_id', 'person_id'] },
  ia_interpretation_task: { title: 'Phân công biên/phiên dịch', pk: ['task_id'] },
  ia_conference_report: { title: 'Báo cáo kế hoạch hội thảo', pk: ['report_id'] },
  ia_request_status: { title: 'Danh mục trạng thái đơn ia_*', pk: ['type', 'status'] },
  ia_report_log: { title: 'Nhật ký báo cáo đối ngoại (N9)', pk: ['report_log_id'] },
  ia_report_log_item: { title: 'Liên kết báo cáo N9 ↔ N8', pk: ['report_log_id', 'report_id'] },
  ia_agreement_unit: { title: 'Đơn vị phối hợp thỏa thuận', pk: ['agreement_id', 'unit_id'] },
  ia_project_member: { title: 'Thành viên dự án', pk: ['project_id', 'person_id'] },
  ia_inbound_document: { title: 'Hộ chiếu & BH SV quốc tế', pk: ['inbound_id'] },
  ia_scholarship: { title: 'Quỹ học bổng', pk: ['scholarship_id'] },
  ia_scholarship_award: { title: 'Lịch sử trao học bổng', pk: ['scholarship_id', 'person_id', 'awarded_at'] },
  ia_official_passport: { title: 'Hộ chiếu công vụ', pk: ['passport_no'] },
  ia_passport_loan: { title: 'Mượn/trả hộ chiếu công vụ', pk: ['loan_id'] },
  audit_log: { title: 'Nhật ký thao tác web', pk: ['id'] },
};

// 4 SQL Views (tính động trong bộ nhớ, không lưu lặp trên Firestore)
export interface VwOutboundRankingRow {
  app_id: number;
  request_id: number;
  person_id: number;
  full_name: string;
  participant_type: IaParticipantType;
  term: string | null;
  gpa_4: number | null;
  priority_bonus: number;
  effective_score: number | null;
  status: string;
  matched_partner: string | null;
  pref_order: number | null;
}

export interface VwInboundTranscriptRow {
  enroll_id: number;
  inbound_id: number;
  person_id: number;
  full_name: string;
  course_id: number;
  course_name: string;
  term: string;
  score_10: number | null;
  letter_grade: string | null;
  gpa_4: number | null;
}

export interface VwRuleAuditRow {
  rule: string;
  ref_id: number;
  detail: string;
}

export interface VwForeignAffairsStatsRow {
  term: string;
  year: number;
  agreements_signed_in_year: number;
  agreements_active_in_year: number;
  projects_in_year: number;
  outbound_students: number;
  outbound_lecturers: number;
  inbound_students: number;
  special_participants: number;
  delegations: number;
  conferences: number;
  interpretation_tasks: number;
}
