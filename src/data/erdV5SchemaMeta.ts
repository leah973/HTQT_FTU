import type { V5StorageTableName } from '../types/erdV5';

export type ErdDomainId =
  | 'core'
  | 'ug'
  | 'n1_n2'
  | 'n3_n4'
  | 'n5_n6'
  | 'n7_n9';

export interface ErdColumnMeta {
  name: string;
  type: string;
  pk?: boolean;
  fk?: { table: V5StorageTableName; column: string };
  unique?: boolean;
  note?: string;
}

export interface ErdTableMeta {
  name: V5StorageTableName;
  domain: ErdDomainId;
  labelVi: string;
  labelEn: string;
  sqlSource: string;
  col: number; // grid column index (0..5)
  row: number; // vertical slot within column (0..n)
  columns: ErdColumnMeta[];
}

export interface ErdDomainMeta {
  id: ErdDomainId;
  labelVi: string;
  labelEn: string;
  headerBg: string;
  border: string;
  text: string;
}

export const ERD_DOMAINS: ErdDomainMeta[] = [
  {
    id: 'core',
    labelVi: 'Lõi dùng chung (6)',
    labelEn: 'Shared Core (6)',
    headerBg: '#1F2937',
    border: '#9CA3AF',
    text: '#1F2937',
  },
  {
    id: 'ug',
    labelVi: 'Đào tạo & Chuyển điểm (4)',
    labelEn: 'Academics & Transfer (4)',
    headerBg: '#334155',
    border: '#94A3B8',
    text: '#334155',
  },
  {
    id: 'n1_n2',
    labelVi: 'N1–N2: Đối tác & Dự án (7)',
    labelEn: 'N1–N2: Partners & Projects (7)',
    headerBg: '#A61C1C',
    border: '#DFA0A0',
    text: '#A61C1C',
  },
  {
    id: 'n3_n4',
    labelVi: 'N3–N4: Trao đổi đi (6)',
    labelEn: 'N3–N4: Outbound Exchange (6)',
    headerBg: '#7C2D12',
    border: '#D6B09E',
    text: '#7C2D12',
  },
  {
    id: 'n5_n6',
    labelVi: 'N5–N6: Inbound & Học bổng (8)',
    labelEn: 'N5–N6: Inbound & Scholarships (8)',
    headerBg: '#1E3A5F',
    border: '#9BB1CC',
    text: '#1E3A5F',
  },
  {
    id: 'n7_n9',
    labelVi: 'N7–N9: Đoàn, Hội thảo & BC (12)',
    labelEn: 'N7–N9: Delegations, Events & Logs (12)',
    headerBg: '#3F4F3A',
    border: '#A7B8A1',
    text: '#3F4F3A',
  },
];

// All 42 SQL TINE313 v5 tables + audit_log = 43 tables matching Firestore schemaVersion 2
export const ERD_V5_TABLES: ErdTableMeta[] = [
  // ================= Column 0: Shared Core (6) + UG (4) =================
  {
    name: 'core_unit',
    domain: 'core',
    labelVi: 'Đơn vị / Khoa / Phòng',
    labelEn: 'Units & Faculties',
    sqlSource: 'central.sql',
    col: 0,
    row: 0,
    columns: [
      { name: 'unit_id', type: 'INT', pk: true },
      { name: 'unit_name', type: 'TEXT' },
      { name: 'unit_code', type: 'TEXT', unique: true },
    ],
  },
  {
    name: 'core_person',
    domain: 'core',
    labelVi: 'Nhân sự & Sinh viên',
    labelEn: 'People (Staff & Students)',
    sqlSource: 'central.sql',
    col: 0,
    row: 1,
    columns: [
      { name: 'person_id', type: 'INT', pk: true },
      { name: 'full_name', type: 'TEXT' },
      { name: 'birth_date', type: 'TEXT' },
    ],
  },
  {
    name: 'core_term',
    domain: 'core',
    labelVi: 'Học kỳ chuẩn',
    labelEn: 'Academic Terms',
    sqlSource: 'central.sql',
    col: 0,
    row: 2,
    columns: [
      { name: 'term', type: 'TEXT', pk: true },
      { name: 'year', type: 'INT' },
      { name: 'semester', type: 'INT' },
    ],
  },
  {
    name: 'core_identifier',
    domain: 'core',
    labelVi: 'Ánh xạ mã liên hệ thống',
    labelEn: 'External Identifiers',
    sqlSource: 'central.sql',
    col: 0,
    row: 3,
    columns: [
      { name: 'identifier_id', type: 'INT', pk: true },
      { name: 'person_id', type: 'INT', fk: { table: 'core_person', column: 'person_id' } },
      { name: 'system_name', type: 'TEXT' },
      { name: 'external_code', type: 'TEXT' },
    ],
  },
  {
    name: 'fact_request',
    domain: 'core',
    labelVi: 'Đơn từ trung tâm (fact)',
    labelEn: 'Central Request Fact',
    sqlSource: 'central.sql',
    col: 0,
    row: 4,
    columns: [
      { name: 'request_id', type: 'INT', pk: true },
      { name: 'person_id', type: 'INT', fk: { table: 'core_person', column: 'person_id' } },
      { name: 'unit_id', type: 'INT', fk: { table: 'core_unit', column: 'unit_id' } },
      { name: 'term', type: 'TEXT', fk: { table: 'core_term', column: 'term' } },
      { name: 'type', type: 'TEXT' },
      { name: 'status', type: 'TEXT' },
      { name: 'opened_at', type: 'TEXT' },
      { name: 'closed_at', type: 'TEXT' },
    ],
  },
  {
    name: 'core_approval',
    domain: 'core',
    labelVi: 'Lịch sử phê duyệt',
    labelEn: 'Approval Decisions',
    sqlSource: 'central.sql',
    col: 0,
    row: 5,
    columns: [
      { name: 'approval_id', type: 'INT', pk: true },
      { name: 'request_id', type: 'INT', fk: { table: 'fact_request', column: 'request_id' } },
      { name: 'unit_id', type: 'INT', fk: { table: 'core_unit', column: 'unit_id' } },
      { name: 'approver_id', type: 'INT', fk: { table: 'core_person', column: 'person_id' } },
      { name: 'decision', type: 'TEXT' },
      { name: 'approved_at', type: 'TEXT' },
    ],
  },
  {
    name: 'ug_course',
    domain: 'ug',
    labelVi: 'Học phần FTU',
    labelEn: 'FTU Courses',
    sqlSource: 'central.sql',
    col: 0,
    row: 6,
    columns: [
      { name: 'course_id', type: 'INT', pk: true },
      { name: 'name', type: 'TEXT' },
      { name: 'credits', type: 'INT' },
    ],
  },
  {
    name: 'ug_course_equivalence',
    domain: 'ug',
    labelVi: 'Môn tương đương',
    labelEn: 'Course Equivalences',
    sqlSource: 'central.sql',
    col: 0,
    row: 7,
    columns: [
      { name: 'equiv_id', type: 'INT', pk: true },
      { name: 'course_id', type: 'INT', fk: { table: 'ug_course', column: 'course_id' } },
      { name: 'partner_course_code', type: 'TEXT' },
      { name: 'partner_name', type: 'TEXT' },
      { name: 'decision_no', type: 'TEXT' },
    ],
  },
  {
    name: 'ug_transfer_request',
    domain: 'ug',
    labelVi: 'Đơn chuyển điểm QLĐT',
    labelEn: 'Credit Transfer Requests',
    sqlSource: 'central.sql',
    col: 0,
    row: 8,
    columns: [
      { name: 'request_id', type: 'INT', pk: true, fk: { table: 'fact_request', column: 'request_id' } },
      { name: 'person_id', type: 'INT', fk: { table: 'core_person', column: 'person_id' } },
      { name: 'term', type: 'TEXT', fk: { table: 'core_term', column: 'term' } },
      { name: 'status', type: 'TEXT' },
    ],
  },
  {
    name: 'ug_transfer_item',
    domain: 'ug',
    labelVi: 'Chi tiết môn chuyển điểm',
    labelEn: 'Transfer Line Items',
    sqlSource: 'central.sql',
    col: 0,
    row: 9,
    columns: [
      { name: 'item_id', type: 'INT', pk: true },
      { name: 'request_id', type: 'INT', fk: { table: 'ug_transfer_request', column: 'request_id' } },
      { name: 'course_id', type: 'INT', fk: { table: 'ug_course', column: 'course_id' } },
      { name: 'equiv_id', type: 'INT', fk: { table: 'ug_course_equivalence', column: 'equiv_id' } },
      { name: 'grade', type: 'REAL' },
    ],
  },

  // ================= Column 1: N1–N2 Partners, Agreements, Projects (7) =================
  {
    name: 'ia_partner',
    domain: 'n1_n2',
    labelVi: 'Đối tác quốc tế',
    labelEn: 'International Partners',
    sqlSource: 'ia_schema.sql',
    col: 1,
    row: 0,
    columns: [
      { name: 'partner_id', type: 'INT', pk: true },
      { name: 'name', type: 'TEXT' },
      { name: 'country', type: 'TEXT' },
      { name: 'partner_type', type: 'TEXT' },
      { name: 'status', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_agreement',
    domain: 'n1_n2',
    labelVi: 'Thỏa thuận MOU/MOA',
    labelEn: 'Agreements',
    sqlSource: 'ia_schema.sql',
    col: 1,
    row: 1,
    columns: [
      { name: 'agreement_id', type: 'INT', pk: true },
      { name: 'request_id', type: 'INT', unique: true, fk: { table: 'fact_request', column: 'request_id' } },
      { name: 'partner_id', type: 'INT', fk: { table: 'ia_partner', column: 'partner_id' } },
      { name: 'agreement_no', type: 'TEXT', unique: true },
      { name: 'agreement_type', type: 'TEXT' },
      { name: 'managing_unit_id', type: 'INT', fk: { table: 'core_unit', column: 'unit_id' } },
      { name: 'effective_to', type: 'TEXT' },
      { name: 'status', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_agreement_unit',
    domain: 'n1_n2',
    labelVi: 'Đơn vị phối hợp MOU',
    labelEn: 'Agreement Units',
    sqlSource: 'migration_009',
    col: 1,
    row: 2,
    columns: [
      { name: 'agreement_id', type: 'INT', pk: true, fk: { table: 'ia_agreement', column: 'agreement_id' } },
      { name: 'unit_id', type: 'INT', pk: true, fk: { table: 'core_unit', column: 'unit_id' } },
    ],
  },
  {
    name: 'ia_project',
    domain: 'n1_n2',
    labelVi: 'Dự án hợp tác quốc tế',
    labelEn: 'International Projects',
    sqlSource: 'ia_schema.sql',
    col: 1,
    row: 3,
    columns: [
      { name: 'project_id', type: 'INT', pk: true },
      { name: 'request_id', type: 'INT', unique: true, fk: { table: 'fact_request', column: 'request_id' } },
      { name: 'project_code', type: 'TEXT', unique: true },
      { name: 'sponsor_partner_id', type: 'INT', fk: { table: 'ia_partner', column: 'partner_id' } },
      { name: 'lead_unit_id', type: 'INT', fk: { table: 'core_unit', column: 'unit_id' } },
      { name: 'manager_id', type: 'INT', fk: { table: 'core_person', column: 'person_id' } },
      { name: 'budget_amount', type: 'REAL' },
      { name: 'status', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_project_partner',
    domain: 'n1_n2',
    labelVi: 'Đối tác dự án',
    labelEn: 'Project Partners',
    sqlSource: 'ia_schema.sql',
    col: 1,
    row: 4,
    columns: [
      { name: 'project_id', type: 'INT', pk: true, fk: { table: 'ia_project', column: 'project_id' } },
      { name: 'partner_id', type: 'INT', pk: true, fk: { table: 'ia_partner', column: 'partner_id' } },
      { name: 'role', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_project_milestone',
    domain: 'n1_n2',
    labelVi: 'Mốc tiến độ dự án',
    labelEn: 'Project Milestones',
    sqlSource: 'ia_schema.sql',
    col: 1,
    row: 5,
    columns: [
      { name: 'milestone_id', type: 'INT', pk: true },
      { name: 'project_id', type: 'INT', fk: { table: 'ia_project', column: 'project_id' } },
      { name: 'title', type: 'TEXT' },
      { name: 'due_date', type: 'TEXT' },
      { name: 'status', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_project_member',
    domain: 'n1_n2',
    labelVi: 'Thành viên dự án',
    labelEn: 'Project Members',
    sqlSource: 'migration_009',
    col: 1,
    row: 6,
    columns: [
      { name: 'project_id', type: 'INT', pk: true, fk: { table: 'ia_project', column: 'project_id' } },
      { name: 'person_id', type: 'INT', pk: true, fk: { table: 'core_person', column: 'person_id' } },
      { name: 'role', type: 'TEXT' },
    ],
  },

  // ================= Column 2: N3–N4 Outbound Exchange (6) =================
  {
    name: 'ia_exchange_program',
    domain: 'n3_n4',
    labelVi: 'Chương trình trao đổi',
    labelEn: 'Exchange Programs',
    sqlSource: 'ia_schema.sql',
    col: 2,
    row: 0,
    columns: [
      { name: 'program_id', type: 'INT', pk: true },
      { name: 'partner_id', type: 'INT', fk: { table: 'ia_partner', column: 'partner_id' } },
      { name: 'agreement_id', type: 'INT', fk: { table: 'ia_agreement', column: 'agreement_id' } },
      { name: 'term', type: 'TEXT', fk: { table: 'core_term', column: 'term' } },
      { name: 'direction', type: 'TEXT' },
      { name: 'quota', type: 'INT' },
      { name: 'status', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_outbound_app',
    domain: 'n3_n4',
    labelVi: 'Hồ sơ Outbound (+ PDF)',
    labelEn: 'Outbound Apps (+ PDF)',
    sqlSource: 'ia_schema.sql + app',
    col: 2,
    row: 1,
    columns: [
      { name: 'app_id', type: 'INT', pk: true },
      { name: 'request_id', type: 'INT', unique: true, fk: { table: 'fact_request', column: 'request_id' } },
      { name: 'participant_type', type: 'TEXT' },
      { name: 'gpa_4', type: 'REAL' },
      { name: 'lang_score', type: 'TEXT' },
      { name: 'decision_no', type: 'TEXT' },
      { name: 'pdf_file_name', type: 'TEXT?', note: 'Mới bổ sung: tên tệp PDF hồ sơ xét duyệt' },
      { name: 'pdf_file_size', type: 'INT?', note: 'Mới bổ sung: dung lượng byte' },
      { name: 'pdf_url', type: 'TEXT?', note: 'Mới bổ sung: đường dẫn /api/uploads/pdf/:id' },
    ],
  },
  {
    name: 'ia_outbound_preference',
    domain: 'n3_n4',
    labelVi: 'Nguyện vọng (1–3)',
    labelEn: 'Outbound Preferences',
    sqlSource: 'ia_schema.sql',
    col: 2,
    row: 2,
    columns: [
      { name: 'app_id', type: 'INT', pk: true, fk: { table: 'ia_outbound_app', column: 'app_id' } },
      { name: 'pref_order', type: 'INT', pk: true },
      { name: 'program_id', type: 'INT', fk: { table: 'ia_exchange_program', column: 'program_id' } },
      { name: 'selection_status', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_learning_agreement',
    domain: 'n3_n4',
    labelVi: 'Learning Agreement (Mẫu 09)',
    labelEn: 'Learning Agreement',
    sqlSource: 'ia_schema.sql',
    col: 2,
    row: 3,
    columns: [
      { name: 'la_id', type: 'INT', pk: true },
      { name: 'app_id', type: 'INT', fk: { table: 'ia_outbound_app', column: 'app_id' } },
      { name: 'partner_course_code', type: 'TEXT' },
      { name: 'ftu_course_id', type: 'INT', fk: { table: 'ug_course', column: 'course_id' } },
      { name: 'approval_status', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_outbound_change_req',
    domain: 'n3_n4',
    labelVi: 'Đơn phát sinh (03/04/06)',
    labelEn: 'Mobility Change Requests',
    sqlSource: 'ia_schema.sql',
    col: 2,
    row: 4,
    columns: [
      { name: 'change_id', type: 'INT', pk: true },
      { name: 'app_id', type: 'INT', fk: { table: 'ia_outbound_app', column: 'app_id' } },
      { name: 'request_id', type: 'INT', unique: true, fk: { table: 'fact_request', column: 'request_id' } },
      { name: 'req_type', type: 'TEXT' },
      { name: 'new_end_term', type: 'TEXT', fk: { table: 'core_term', column: 'term' } },
      { name: 'partner_confirmed', type: 'INT' },
    ],
  },
  {
    name: 'ia_transcript_verify',
    domain: 'n3_n4',
    labelVi: 'Xác nhận bảng điểm đối tác',
    labelEn: 'Transcript Verification',
    sqlSource: 'ia_schema.sql',
    col: 2,
    row: 5,
    columns: [
      { name: 'verify_id', type: 'INT', pk: true },
      { name: 'transfer_request_id', type: 'INT', fk: { table: 'ug_transfer_request', column: 'request_id' } },
      { name: 'app_id', type: 'INT', fk: { table: 'ia_outbound_app', column: 'app_id' } },
      { name: 'partner_id', type: 'INT', fk: { table: 'ia_partner', column: 'partner_id' } },
      { name: 'verified_by', type: 'INT', fk: { table: 'core_person', column: 'person_id' } },
      { name: 'status', type: 'TEXT' },
    ],
  },

  // ================= Column 3: N5–N6 Inbound, Special, Scholarships (8) =================
  {
    name: 'ia_inbound_app',
    domain: 'n5_n6',
    labelVi: 'Hồ sơ SV quốc tế (Inbound)',
    labelEn: 'Inbound Applications',
    sqlSource: 'ia_schema.sql',
    col: 3,
    row: 0,
    columns: [
      { name: 'inbound_id', type: 'INT', pk: true },
      { name: 'request_id', type: 'INT', unique: true, fk: { table: 'fact_request', column: 'request_id' } },
      { name: 'program_id', type: 'INT', fk: { table: 'ia_exchange_program', column: 'program_id' } },
      { name: 'home_partner_id', type: 'INT', fk: { table: 'ia_partner', column: 'partner_id' } },
      { name: 'study_type', type: 'TEXT' },
      { name: 'visa_expiry', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_inbound_document',
    domain: 'n5_n6',
    labelVi: 'Hộ chiếu & BH SVQT',
    labelEn: 'Inbound Documents',
    sqlSource: 'migration_009',
    col: 3,
    row: 1,
    columns: [
      { name: 'inbound_id', type: 'INT', pk: true, fk: { table: 'ia_inbound_app', column: 'inbound_id' } },
      { name: 'passport_no', type: 'TEXT', unique: true },
      { name: 'passport_expiry', type: 'TEXT' },
      { name: 'insurance_expiry', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_grade_scale',
    domain: 'n5_n6',
    labelVi: 'Thang quy đổi điểm',
    labelEn: 'Grade Conversion Scale',
    sqlSource: 'ia_schema.sql',
    col: 3,
    row: 2,
    columns: [
      { name: 'scale_id', type: 'INT', pk: true },
      { name: 'min_score_10', type: 'REAL' },
      { name: 'max_score_10', type: 'REAL' },
      { name: 'letter_grade', type: 'TEXT', unique: true },
      { name: 'gpa_4', type: 'REAL' },
    ],
  },
  {
    name: 'ia_inbound_enrollment',
    domain: 'n5_n6',
    labelVi: 'Ghi danh & điểm Inbound',
    labelEn: 'Inbound Enrollments',
    sqlSource: 'ia_schema.sql',
    col: 3,
    row: 3,
    columns: [
      { name: 'enroll_id', type: 'INT', pk: true },
      { name: 'inbound_id', type: 'INT', fk: { table: 'ia_inbound_app', column: 'inbound_id' } },
      { name: 'course_id', type: 'INT', fk: { table: 'ug_course', column: 'course_id' } },
      { name: 'term', type: 'TEXT', fk: { table: 'core_term', column: 'term' } },
      { name: 'score_10', type: 'REAL' },
    ],
  },
  {
    name: 'ia_special_program',
    domain: 'n5_n6',
    labelVi: 'Chương trình đặc thù (N6)',
    labelEn: 'Special Programs',
    sqlSource: 'ia_schema.sql',
    col: 3,
    row: 4,
    columns: [
      { name: 'sp_program_id', type: 'INT', pk: true },
      { name: 'partner_id', type: 'INT', fk: { table: 'ia_partner', column: 'partner_id' } },
      { name: 'agreement_id', type: 'INT', fk: { table: 'ia_agreement', column: 'agreement_id' } },
      { name: 'program_type', type: 'TEXT' },
      { name: 'term', type: 'TEXT', fk: { table: 'core_term', column: 'term' } },
      { name: 'status', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_special_app',
    domain: 'n5_n6',
    labelVi: 'Hồ sơ CT đặc thù',
    labelEn: 'Special Program Apps',
    sqlSource: 'ia_schema.sql',
    col: 3,
    row: 5,
    columns: [
      { name: 'sp_app_id', type: 'INT', pk: true },
      { name: 'request_id', type: 'INT', unique: true, fk: { table: 'fact_request', column: 'request_id' } },
      { name: 'sp_program_id', type: 'INT', fk: { table: 'ia_special_program', column: 'sp_program_id' } },
    ],
  },
  {
    name: 'ia_scholarship',
    domain: 'n5_n6',
    labelVi: 'Quỹ học bổng',
    labelEn: 'Scholarship Funds',
    sqlSource: 'migration_009',
    col: 3,
    row: 6,
    columns: [
      { name: 'scholarship_id', type: 'INT', pk: true },
      { name: 'name', type: 'TEXT' },
      { name: 'sponsor_partner_id', type: 'INT', fk: { table: 'ia_partner', column: 'partner_id' } },
      { name: 'amount', type: 'REAL' },
      { name: 'currency', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_scholarship_award',
    domain: 'n5_n6',
    labelVi: 'Lịch sử trao học bổng',
    labelEn: 'Scholarship Awards',
    sqlSource: 'migration_009',
    col: 3,
    row: 7,
    columns: [
      { name: 'scholarship_id', type: 'INT', pk: true, fk: { table: 'ia_scholarship', column: 'scholarship_id' } },
      { name: 'person_id', type: 'INT', pk: true, fk: { table: 'core_person', column: 'person_id' } },
      { name: 'awarded_at', type: 'TEXT', pk: true },
    ],
  },

  // ================= Column 4: N7–N9 Delegations, Passports, Events, Reporting (12) =================
  {
    name: 'ia_delegation',
    domain: 'n7_n9',
    labelVi: 'Đoàn ra – Đoàn vào',
    labelEn: 'Delegations',
    sqlSource: 'ia_schema.sql',
    col: 4,
    row: 0,
    columns: [
      { name: 'delegation_id', type: 'INT', pk: true },
      { name: 'request_id', type: 'INT', unique: true, fk: { table: 'fact_request', column: 'request_id' } },
      { name: 'partner_id', type: 'INT', fk: { table: 'ia_partner', column: 'partner_id' } },
      { name: 'host_unit_id', type: 'INT', fk: { table: 'core_unit', column: 'unit_id' } },
      { name: 'term', type: 'TEXT', fk: { table: 'core_term', column: 'term' } },
      { name: 'status', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_delegation_member',
    domain: 'n7_n9',
    labelVi: 'Thành viên đoàn',
    labelEn: 'Delegation Members',
    sqlSource: 'ia_schema.sql',
    col: 4,
    row: 1,
    columns: [
      { name: 'delegation_id', type: 'INT', pk: true, fk: { table: 'ia_delegation', column: 'delegation_id' } },
      { name: 'person_id', type: 'INT', pk: true, fk: { table: 'core_person', column: 'person_id' } },
      { name: 'role', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_official_passport',
    domain: 'n7_n9',
    labelVi: 'Hộ chiếu công vụ',
    labelEn: 'Official Passports',
    sqlSource: 'migration_009',
    col: 4,
    row: 2,
    columns: [
      { name: 'passport_no', type: 'TEXT', pk: true },
      { name: 'person_id', type: 'INT', fk: { table: 'core_person', column: 'person_id' } },
      { name: 'expiry_date', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_passport_loan',
    domain: 'n7_n9',
    labelVi: 'Mượn/trả hộ chiếu CV',
    labelEn: 'Passport Loans',
    sqlSource: 'migration_009',
    col: 4,
    row: 3,
    columns: [
      { name: 'loan_id', type: 'INT', pk: true },
      { name: 'passport_no', type: 'TEXT', fk: { table: 'ia_official_passport', column: 'passport_no' } },
      { name: 'delegation_id', type: 'INT', fk: { table: 'ia_delegation', column: 'delegation_id' } },
      { name: 'borrowed_at', type: 'TEXT' },
      { name: 'returned_at', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_conference',
    domain: 'n7_n9',
    labelVi: 'Hội nghị / Hội thảo',
    labelEn: 'Conferences',
    sqlSource: 'ia_schema.sql',
    col: 4,
    row: 4,
    columns: [
      { name: 'conference_id', type: 'INT', pk: true },
      { name: 'request_id', type: 'INT', unique: true, fk: { table: 'fact_request', column: 'request_id' } },
      { name: 'host_unit_id', type: 'INT', fk: { table: 'core_unit', column: 'unit_id' } },
      { name: 'term', type: 'TEXT', fk: { table: 'core_term', column: 'term' } },
      { name: 'status', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_conference_guest',
    domain: 'n7_n9',
    labelVi: 'Khách mời hội thảo',
    labelEn: 'Conference Guests',
    sqlSource: 'ia_schema.sql',
    col: 4,
    row: 5,
    columns: [
      { name: 'conference_id', type: 'INT', pk: true, fk: { table: 'ia_conference', column: 'conference_id' } },
      { name: 'person_id', type: 'INT', pk: true, fk: { table: 'core_person', column: 'person_id' } },
      { name: 'partner_id', type: 'INT', fk: { table: 'ia_partner', column: 'partner_id' } },
      { name: 'guest_role', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_interpretation_task',
    domain: 'n7_n9',
    labelVi: 'Biên / Phiên dịch',
    labelEn: 'Translation Tasks',
    sqlSource: 'ia_schema.sql',
    col: 4,
    row: 6,
    columns: [
      { name: 'task_id', type: 'INT', pk: true },
      { name: 'conference_id', type: 'INT', fk: { table: 'ia_conference', column: 'conference_id' } },
      { name: 'delegation_id', type: 'INT', fk: { table: 'ia_delegation', column: 'delegation_id' } },
      { name: 'translator_id', type: 'INT', fk: { table: 'core_person', column: 'person_id' } },
      { name: 'status', type: 'TEXT' },
    ],
  },
  {
    name: 'ia_conference_report',
    domain: 'n7_n9',
    labelVi: 'Báo cáo kế hoạch HT',
    labelEn: 'Conference Reports',
    sqlSource: 'ia_schema.sql',
    col: 4,
    row: 7,
    columns: [
      { name: 'report_id', type: 'INT', pk: true },
      { name: 'request_id', type: 'INT', unique: true, fk: { table: 'fact_request', column: 'request_id' } },
      { name: 'conference_id', type: 'INT', fk: { table: 'ia_conference', column: 'conference_id' } },
      { name: 'governing_unit_id', type: 'INT', fk: { table: 'core_unit', column: 'unit_id' } },
    ],
  },
  {
    name: 'ia_request_status',
    domain: 'n7_n9',
    labelVi: 'Danh mục trạng thái đơn',
    labelEn: 'Request Status Catalog',
    sqlSource: 'ia_schema.sql',
    col: 4,
    row: 8,
    columns: [
      { name: 'type', type: 'TEXT', pk: true },
      { name: 'status', type: 'TEXT', pk: true },
    ],
  },
  {
    name: 'ia_report_log',
    domain: 'n7_n9',
    labelVi: 'Nhật ký báo cáo (N9)',
    labelEn: 'Foreign Affairs Reports',
    sqlSource: 'migration_008',
    col: 4,
    row: 9,
    columns: [
      { name: 'report_log_id', type: 'INT', pk: true },
      { name: 'report_code', type: 'TEXT', unique: true },
      { name: 'period_term', type: 'TEXT', fk: { table: 'core_term', column: 'term' } },
      { name: 'created_by', type: 'INT', fk: { table: 'core_person', column: 'person_id' } },
      { name: 'recipient_unit_id', type: 'INT', fk: { table: 'core_unit', column: 'unit_id' } },
    ],
  },
  {
    name: 'ia_report_log_item',
    domain: 'n7_n9',
    labelVi: 'Liên kết báo cáo N9 ↔ N8',
    labelEn: 'Report Log Items',
    sqlSource: 'migration_008',
    col: 4,
    row: 10,
    columns: [
      { name: 'report_log_id', type: 'INT', pk: true, fk: { table: 'ia_report_log', column: 'report_log_id' } },
      { name: 'report_id', type: 'INT', pk: true, fk: { table: 'ia_conference_report', column: 'report_id' } },
    ],
  },
  {
    name: 'audit_log',
    domain: 'n7_n9',
    labelVi: 'Nhật ký thao tác web',
    labelEn: 'App Audit Log',
    sqlSource: 'app',
    col: 4,
    row: 11,
    columns: [
      { name: 'id', type: 'TEXT', pk: true },
      { name: 'thoiGian', type: 'TEXT' },
      { name: 'nguoiThucHien', type: 'TEXT' },
      { name: 'bang', type: 'TEXT' },
      { name: 'hanhDong', type: 'TEXT' },
    ],
  },
];

export interface ErdEdge {
  id: string;
  fromTable: V5StorageTableName;
  fromCol: string;
  toTable: V5StorageTableName;
  toCol: string;
}

export const ERD_V5_EDGES: ErdEdge[] = ERD_V5_TABLES.flatMap((tbl) =>
  tbl.columns
    .filter((c) => Boolean(c.fk))
    .map((c) => ({
      id: `${tbl.name}.${c.name}->${c.fk!.table}.${c.fk!.column}`,
      fromTable: tbl.name,
      fromCol: c.name,
      toTable: c.fk!.table,
      toCol: c.fk!.column,
    }))
);
