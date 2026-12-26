import type { FtuV5Database } from '../types/erdV5.ts';

// Dữ liệu mẫu khớp 100% với bộ SQL TINE313 v5 (seed.sql + ia_request_status + migration_008 + migration_009)
export const SEED_V5_DATABASE: FtuV5Database = {
  // ==========================================================
  // central.sql (10 bảng)
  // ==========================================================
  core_unit: [
    { unit_id: 1, unit_name: 'Phòng Hợp tác Phát triển quốc tế', unit_code: 'HTPTQT' },
    { unit_id: 2, unit_name: 'Phòng Quản lý Đào tạo', unit_code: 'QLDT' },
    { unit_id: 3, unit_name: 'Phòng Kế hoạch - Tài chính', unit_code: 'KHTC' },
    { unit_id: 4, unit_name: 'Ban Giám hiệu', unit_code: 'BGH' },
    { unit_id: 5, unit_name: 'Khoa Kinh tế quốc tế', unit_code: 'KTQT' },
  ],

  core_term: [
    { term: '20261', year: 2026, semester: 1 },
    { term: '20262', year: 2026, semester: 2 },
    { term: '20271', year: 2027, semester: 1 },
  ],

  core_person: [
    { person_id: 101, full_name: 'Nguyễn Minh Anh', birth_date: '2005-04-12' },
    { person_id: 102, full_name: 'Trần Quốc Huy', birth_date: '2005-09-03' },
    { person_id: 103, full_name: 'Lê Thu Trang', birth_date: '1988-02-19' },
    { person_id: 104, full_name: 'Kim Ji-hoon', birth_date: '2004-07-22' },
    { person_id: 105, full_name: 'Kenji Sato', birth_date: '2003-11-08' },
    { person_id: 106, full_name: 'Phạm Hoàng Nam', birth_date: '1993-05-14' },
    { person_id: 107, full_name: 'Vũ Lan Phương', birth_date: '1979-08-30' },
    { person_id: 108, full_name: 'Đỗ Hải Yến', birth_date: '1996-01-25' },
    { person_id: 109, full_name: 'Hoàng Đức Minh', birth_date: '2004-12-02' },
    { person_id: 110, full_name: 'Dr. Emma Clarke', birth_date: '1981-06-11' },
    { person_id: 111, full_name: 'Lê Bảo Ngọc', birth_date: '2005-03-18' },
    { person_id: 112, full_name: 'Phạm Quốc Đạt', birth_date: '2004-10-27' },
    { person_id: 113, full_name: 'TS. Nguyễn Hải Đăng', birth_date: '1985-07-09' },
    { person_id: 114, full_name: 'Claire Moreau', birth_date: '2004-02-14' },
    { person_id: 115, full_name: 'Haruto Yamada', birth_date: '2003-08-21' },
    { person_id: 116, full_name: 'Min-seo Park', birth_date: '2004-05-19' },
    { person_id: 117, full_name: 'Oliver Bennett', birth_date: '2003-09-28' },
    { person_id: 118, full_name: 'Mei Ling Tan', birth_date: '2004-11-11' },
    { person_id: 119, full_name: 'Lucas Peeters', birth_date: '2003-03-07' },
    { person_id: 120, full_name: 'Yuki Takahashi', birth_date: '2005-01-30' },
    { person_id: 121, full_name: 'Camille Laurent', birth_date: '2004-06-15' },
  ],

  core_identifier: [
    { identifier_id: 1, person_id: 103, system_name: 'Edusoft', external_code: 'GV-EDU-0103' },
    { identifier_id: 2, person_id: 103, system_name: 'HRM', external_code: 'CB-HRM-2018-045' },
    { identifier_id: 3, person_id: 103, system_name: 'AIS', external_code: 'AIS-FAC-8821' },
    { identifier_id: 4, person_id: 101, system_name: 'Edusoft', external_code: 'SV-24110001' },
    { identifier_id: 5, person_id: 102, system_name: 'Edusoft', external_code: 'SV-24110002' },
    { identifier_id: 6, person_id: 104, system_name: 'Edusoft', external_code: 'INT-20261-004' },
    { identifier_id: 7, person_id: 103, system_name: 'Zamora', external_code: 'ZAM-103' },
    { identifier_id: 8, person_id: 111, system_name: 'Edusoft', external_code: 'SV-24110011' },
    { identifier_id: 9, person_id: 112, system_name: 'Edusoft', external_code: 'SV-24110012' },
    { identifier_id: 10, person_id: 113, system_name: 'HRM', external_code: 'CB-HRM-2020-113' },
    { identifier_id: 11, person_id: 114, system_name: 'Edusoft', external_code: 'INT-20262-114' },
    { identifier_id: 12, person_id: 115, system_name: 'Edusoft', external_code: 'INT-20262-115' },
    { identifier_id: 13, person_id: 116, system_name: 'Edusoft', external_code: 'INT-20262-116' },
    { identifier_id: 14, person_id: 117, system_name: 'Edusoft', external_code: 'INT-20262-117' },
    { identifier_id: 15, person_id: 118, system_name: 'Edusoft', external_code: 'INT-20262-118' },
    { identifier_id: 16, person_id: 119, system_name: 'Edusoft', external_code: 'INT-20271-119' },
    { identifier_id: 17, person_id: 120, system_name: 'Edusoft', external_code: 'INT-20261-120' },
    { identifier_id: 18, person_id: 121, system_name: 'Edusoft', external_code: 'INT-20262-121' },
  ],

  fact_request: [
    // N1: đơn đề xuất ký MOU/MOA
    { request_id: 1101, person_id: 106, unit_id: 1, term: null, type: 'ia_agreement', status: 'approved', opened_at: '2024-04-01', closed_at: '2024-05-10' },
    { request_id: 1102, person_id: 106, unit_id: 1, term: null, type: 'ia_agreement', status: 'approved', opened_at: '2025-02-01', closed_at: '2025-03-15' },
    { request_id: 1103, person_id: 106, unit_id: 1, term: null, type: 'ia_agreement', status: 'approved', opened_at: '2026-01-10', closed_at: '2026-02-20' },
    { request_id: 1104, person_id: 106, unit_id: 1, term: null, type: 'ia_agreement', status: 'approved', opened_at: '2023-05-01', closed_at: '2023-06-01' },
    { request_id: 1105, person_id: 106, unit_id: 1, term: null, type: 'ia_agreement', status: 'approved', opened_at: '2021-01-15', closed_at: '2021-03-01' },
    // N2: hồ sơ dự án
    { request_id: 1201, person_id: 106, unit_id: 1, term: '20261', type: 'ia_project', status: 'approved', opened_at: '2025-11-01', closed_at: null },
    { request_id: 1202, person_id: 106, unit_id: 1, term: '20261', type: 'ia_project', status: 'approved', opened_at: '2026-03-01', closed_at: null },
    { request_id: 1203, person_id: 106, unit_id: 1, term: '20261', type: 'ia_project', status: 'submitted', opened_at: '2026-12-01', closed_at: null },
    // N7: đoàn ra, đoàn vào
    { request_id: 1301, person_id: 106, unit_id: 1, term: '20261', type: 'ia_delegation', status: 'approved', opened_at: '2026-09-20', closed_at: '2026-10-01' },
    { request_id: 1302, person_id: 106, unit_id: 1, term: '20262', type: 'ia_delegation', status: 'approved', opened_at: '2026-11-20', closed_at: '2026-12-02' },
    // N8: hội thảo & báo cáo gửi đơn vị chủ quản
    { request_id: 1401, person_id: 106, unit_id: 1, term: '20262', type: 'ia_conference', status: 'approved', opened_at: '2026-11-01', closed_at: '2026-11-18' },
    { request_id: 1402, person_id: 106, unit_id: 1, term: '20262', type: 'ia_conference_report', status: 'approved', opened_at: '2026-11-20', closed_at: '2026-11-25' },
    { request_id: 1403, person_id: 106, unit_id: 1, term: '20262', type: 'ia_conference_report', status: 'submitted', opened_at: '2026-11-22', closed_at: null },
    // N3–N6: đơn của người học / cán bộ
    { request_id: 1001, person_id: 101, unit_id: 1, term: '20261', type: 'ia_outbound', status: 'returned', opened_at: '2026-09-01', closed_at: '2026-09-20' },
    { request_id: 1002, person_id: 102, unit_id: 1, term: '20261', type: 'ia_outbound', status: 'extended', opened_at: '2026-09-02', closed_at: '2026-09-22' },
    { request_id: 1003, person_id: 103, unit_id: 1, term: '20262', type: 'ia_outbound', status: 'accepted', opened_at: '2026-10-05', closed_at: '2026-10-25' },
    { request_id: 1004, person_id: 101, unit_id: 1, term: '20262', type: 'ia_return', status: 'approved', opened_at: '2026-12-10', closed_at: '2026-12-18' },
    { request_id: 1005, person_id: 102, unit_id: 1, term: '20262', type: 'ia_extension', status: 'approved', opened_at: '2026-11-15', closed_at: '2026-11-28' },
    { request_id: 1006, person_id: 104, unit_id: 1, term: '20261', type: 'ia_inbound', status: 'completed', opened_at: '2026-08-10', closed_at: '2026-08-25' },
    { request_id: 1007, person_id: 105, unit_id: 1, term: '20261', type: 'ia_inbound', status: 'enrolled', opened_at: '2026-08-12', closed_at: '2026-08-26' },
    { request_id: 1008, person_id: 109, unit_id: 1, term: '20262', type: 'ia_special_program', status: 'accepted', opened_at: '2026-09-15', closed_at: '2026-10-02' },
    { request_id: 1009, person_id: 101, unit_id: 2, term: '20262', type: 'grade_transfer', status: 'closed', opened_at: '2026-12-19', closed_at: '2026-12-24' },
    // Dữ liệu giả lập mở rộng để kiểm thử đồng bộ
    { request_id: 1106, person_id: 106, unit_id: 1, term: null, type: 'ia_agreement', status: 'approved', opened_at: '2022-01-10', closed_at: '2022-02-10' },
    { request_id: 1107, person_id: 106, unit_id: 1, term: null, type: 'ia_agreement', status: 'submitted', opened_at: '2026-12-20', closed_at: null },
    { request_id: 1108, person_id: 106, unit_id: 1, term: null, type: 'ia_agreement', status: 'approved', opened_at: '2026-04-01', closed_at: '2026-04-15' },
    { request_id: 1204, person_id: 113, unit_id: 1, term: '20262', type: 'ia_project', status: 'approved', opened_at: '2026-10-01', closed_at: '2026-10-20' },
    { request_id: 1205, person_id: 113, unit_id: 1, term: '20271', type: 'ia_project', status: 'submitted', opened_at: '2026-12-15', closed_at: null },
    { request_id: 1303, person_id: 106, unit_id: 1, term: '20262', type: 'ia_delegation', status: 'approved', opened_at: '2026-12-05', closed_at: '2026-12-12' },
    { request_id: 1304, person_id: 106, unit_id: 1, term: '20271', type: 'ia_delegation', status: 'submitted', opened_at: '2026-12-22', closed_at: null },
    { request_id: 1404, person_id: 106, unit_id: 1, term: '20262', type: 'ia_conference', status: 'approved', opened_at: '2026-12-01', closed_at: '2026-12-10' },
    { request_id: 1405, person_id: 106, unit_id: 1, term: '20262', type: 'ia_conference_report', status: 'submitted', opened_at: '2026-12-12', closed_at: null },
    { request_id: 1010, person_id: 111, unit_id: 1, term: '20262', type: 'ia_outbound', status: 'submitted', opened_at: '2026-12-18', closed_at: null },
    { request_id: 1011, person_id: 112, unit_id: 1, term: '20262', type: 'ia_outbound', status: 'selected', opened_at: '2026-12-14', closed_at: '2026-12-23' },
    { request_id: 1012, person_id: 111, unit_id: 1, term: '20262', type: 'ia_cancellation', status: 'submitted', opened_at: '2026-12-24', closed_at: null },
    { request_id: 1013, person_id: 114, unit_id: 1, term: '20262', type: 'ia_inbound', status: 'enrolled', opened_at: '2026-11-05', closed_at: '2026-11-20' },
    { request_id: 1014, person_id: 115, unit_id: 1, term: '20262', type: 'ia_inbound', status: 'accepted', opened_at: '2026-11-10', closed_at: '2026-11-25' },
    { request_id: 1015, person_id: 111, unit_id: 1, term: '20271', type: 'ia_special_program', status: 'submitted', opened_at: '2026-12-21', closed_at: null },
    { request_id: 1016, person_id: 116, unit_id: 5, term: '20262', type: 'ia_inbound', status: 'enrolled', opened_at: '2026-11-12', closed_at: '2026-11-26' },
    { request_id: 1017, person_id: 117, unit_id: 1, term: '20262', type: 'ia_inbound', status: 'accepted', opened_at: '2026-11-18', closed_at: '2026-12-03' },
    { request_id: 1018, person_id: 118, unit_id: 5, term: '20262', type: 'ia_inbound', status: 'enrolled', opened_at: '2026-11-20', closed_at: '2026-12-05' },
    { request_id: 1019, person_id: 119, unit_id: 1, term: '20271', type: 'ia_inbound', status: 'applied', opened_at: '2026-12-19', closed_at: null },
    { request_id: 1020, person_id: 120, unit_id: 5, term: '20261', type: 'ia_inbound', status: 'completed', opened_at: '2026-07-15', closed_at: '2026-12-15' },
    { request_id: 1021, person_id: 121, unit_id: 1, term: '20262', type: 'ia_inbound', status: 'withdrawn', opened_at: '2026-10-28', closed_at: '2026-12-01' },
  ],

  core_approval: [
    { approval_id: 1, request_id: 1001, unit_id: 4, approver_id: 107, decision: 'approved', note: 'Đạt điều kiện GPA và ngoại ngữ', approved_at: '2026-09-20' },
    { approval_id: 2, request_id: 1005, unit_id: 4, approver_id: 107, decision: 'approved', note: 'Đã có xác nhận đối tác và Mẫu 05', approved_at: '2026-11-28' },
    { approval_id: 3, request_id: 1009, unit_id: 2, approver_id: 107, decision: 'approved', note: 'Phê duyệt chuyển điểm tương đương', approved_at: '2026-12-24' },
    { approval_id: 4, request_id: 1101, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH ký duyệt MOU', approved_at: '2024-05-05' },
    { approval_id: 5, request_id: 1102, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH ký duyệt MOA', approved_at: '2025-03-10' },
    { approval_id: 6, request_id: 1103, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH ký duyệt MOU', approved_at: '2026-02-15' },
    { approval_id: 7, request_id: 1104, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH ký duyệt MOU không thời hạn', approved_at: '2023-05-25' },
    { approval_id: 8, request_id: 1105, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH ký duyệt MOU', approved_at: '2021-02-25' },
    { approval_id: 9, request_id: 1201, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH duyệt chủ trương dự án', approved_at: '2025-12-20' },
    { approval_id: 10, request_id: 1202, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH duyệt chủ trương dự án', approved_at: '2026-05-20' },
    { approval_id: 11, request_id: 1301, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH duyệt quyết định cử đoàn', approved_at: '2026-09-30' },
    { approval_id: 12, request_id: 1302, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH duyệt đón đoàn', approved_at: '2026-12-01' },
    { approval_id: 13, request_id: 1401, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH duyệt kế hoạch hội thảo', approved_at: '2026-11-18' },
    { approval_id: 14, request_id: 1402, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH nhận kế hoạch và danh sách khách mời', approved_at: '2026-11-25' },
    { approval_id: 15, request_id: 1106, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH duyệt ký MOA Waseda (test)', approved_at: '2022-02-05' },
    { approval_id: 16, request_id: 1108, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH duyệt ký MOU NUS (test)', approved_at: '2026-04-12' },
    { approval_id: 17, request_id: 1204, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH duyệt chủ trương dự án xanh (test)', approved_at: '2026-10-18' },
    { approval_id: 18, request_id: 1303, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH duyệt đoàn công tác Nhật Bản (test)', approved_at: '2026-12-10' },
    { approval_id: 19, request_id: 1404, unit_id: 4, approver_id: 107, decision: 'approved', note: 'BGH duyệt hội thảo chuyển đổi số (test)', approved_at: '2026-12-09' },
  ],

  ug_course: [
    { course_id: 1, name: 'Kinh tế quốc tế', credits: 3 },
    { course_id: 2, name: 'Tài chính quốc tế', credits: 3 },
    { course_id: 3, name: 'Quản trị chiến lược toàn cầu', credits: 3 },
    { course_id: 4, name: 'Thương mại điện tử xuyên biên giới', credits: 3 },
    { course_id: 5, name: 'Luật Thương mại quốc tế', credits: 3 },
    { course_id: 6, name: 'Marketing quốc tế', credits: 3 },
    { course_id: 7, name: 'Văn hóa & Kinh doanh Việt Nam', credits: 2 },
  ],

  ug_course_equivalence: [
    { equiv_id: 1, course_id: 1, partner_course_code: 'AJ-ECON301', partner_course_name: 'International Economics', partner_name: 'Ajou University', decision_no: 'QĐ-DEMO-112/2026' },
    { equiv_id: 2, course_id: 2, partner_course_code: 'AJ-FIN302', partner_course_name: 'International Finance', partner_name: 'Ajou University', decision_no: 'QĐ-DEMO-112/2026' },
    { equiv_id: 3, course_id: 4, partner_course_code: 'WS-ECOM401', partner_course_name: 'Cross-Border E-Commerce', partner_name: 'Waseda University', decision_no: 'QĐ-TEST-208/2026' },
  ],

  ug_transfer_request: [
    { request_id: 1009, person_id: 101, term: '20262', status: 'closed' },
  ],

  ug_transfer_item: [
    { item_id: 1, request_id: 1009, course_id: 1, equiv_id: 1, grade: 8.8 },
    { item_id: 2, request_id: 1009, course_id: 2, equiv_id: 2, grade: 8.2 },
  ],

  // ==========================================================
  // ia_schema.sql (23 bảng)
  // ==========================================================
  ia_partner: [
    { partner_id: 1, name: 'Ajou University', country: 'Hàn Quốc', partner_type: 'university', contact_email: 'oia@ajou.example', website: 'https://ajou.example', status: 'active' },
    { partner_id: 2, name: 'Kobe University', country: 'Nhật Bản', partner_type: 'university', contact_email: 'intl@kobe.example', website: 'https://kobe.example', status: 'active' },
    { partner_id: 3, name: 'University of Oxford', country: 'Vương quốc Anh', partner_type: 'university', contact_email: 'ox@ox.example', website: 'https://ox.example', status: 'active' },
    { partner_id: 4, name: 'Janu Hotel Tokyo', country: 'Nhật Bản', partner_type: 'company', contact_email: 'hr@janu.example', website: 'https://janu.example', status: 'active' },
    { partner_id: 5, name: 'ARES Belgium', country: 'Bỉ', partner_type: 'organization', contact_email: 'grants@ares.example', website: 'https://ares.example', status: 'active' },
    { partner_id: 6, name: 'Waseda University', country: 'Nhật Bản', partner_type: 'university', contact_email: 'intl@waseda.example', website: 'https://waseda.example', status: 'active' },
    { partner_id: 7, name: 'Université Paris-Saclay', country: 'Pháp', partner_type: 'university', contact_email: 'relations@paris-saclay.example', website: 'https://paris-saclay.example', status: 'active' },
    { partner_id: 8, name: 'National University of Singapore', country: 'Singapore', partner_type: 'university', contact_email: 'gro@nus.example', website: 'https://nus.example', status: 'active' },
  ],

  ia_agreement: [
    { agreement_id: 1, request_id: 1101, partner_id: 1, agreement_no: 'MOU-AJOU-2024-01', agreement_type: 'MOU', scope: 'Trao đổi sinh viên và giảng viên', signed_date: '2024-05-10', effective_from: '2024-05-10', effective_to: '2029-05-09', exchange_quota: 10, status: 'active', managing_unit_id: 1 },
    { agreement_id: 2, request_id: 1102, partner_id: 2, agreement_no: 'MOA-KOBE-2025-02', agreement_type: 'MOA', scope: 'Chương trình song bằng và trao đổi học kỳ', signed_date: '2025-03-15', effective_from: '2025-03-15', effective_to: '2030-03-14', exchange_quota: 8, status: 'active', managing_unit_id: 1 },
    { agreement_id: 3, request_id: 1103, partner_id: 5, agreement_no: 'MOU-ARES-2026-01', agreement_type: 'MOU', scope: 'Hợp tác dự án và học bổng quốc tế', signed_date: '2026-02-20', effective_from: '2026-02-20', effective_to: '2028-12-31', exchange_quota: 5, status: 'active', managing_unit_id: 1 },
    { agreement_id: 4, request_id: 1104, partner_id: 4, agreement_no: 'MOU-JANU-2023-01', agreement_type: 'MOU', scope: 'Hợp tác thực tập quốc tế', signed_date: '2023-06-01', effective_from: '2023-06-01', effective_to: null, exchange_quota: 0, status: 'active', managing_unit_id: 1 },
    { agreement_id: 5, request_id: 1105, partner_id: 3, agreement_no: 'MOU-OXFORD-2021-01', agreement_type: 'MOU', scope: 'Hợp tác nghiên cứu và học bổng', signed_date: '2021-03-01', effective_from: '2021-03-01', effective_to: '2026-03-01', exchange_quota: 0, status: 'active', managing_unit_id: 1 },
    { agreement_id: 6, request_id: 1106, partner_id: 6, agreement_no: 'MOA-WASEDA-2022-01', agreement_type: 'MOA', scope: 'Trao đổi tín chỉ & học bổng (sắp hết hạn)', signed_date: '2022-02-10', effective_from: '2022-02-10', effective_to: '2027-02-10', exchange_quota: 12, status: 'active', managing_unit_id: 1 },
    { agreement_id: 7, request_id: 1107, partner_id: 1, agreement_no: 'ADD-AJOU-2026-01', agreement_type: 'ADDENDUM', scope: 'Phụ lục tăng chỉ tiêu trao đổi (chờ duyệt)', signed_date: null, effective_from: '2027-01-01', effective_to: '2029-05-09', exchange_quota: 4, status: 'draft', managing_unit_id: 1 },
    { agreement_id: 8, request_id: 1108, partner_id: 8, agreement_no: 'MOU-NUS-2026-01', agreement_type: 'MOU', scope: 'Hợp tác nghiên cứu và khởi nghiệp sinh viên', signed_date: '2026-04-15', effective_from: '2026-04-15', effective_to: '2029-12-31', exchange_quota: 6, status: 'active', managing_unit_id: 1 },
  ],

  ia_project: [
    { project_id: 1, request_id: 1201, project_code: 'PRJ-IMAGERI-2026', title: 'Dự án hỗ trợ đào tạo tiến sĩ quốc tế IMAGERI', sponsor_partner_id: 5, lead_unit_id: 5, manager_id: 103, start_date: '2026-01-15', end_date: '2028-12-31', budget_amount: 120000, currency: 'EUR', status: 'active' },
    { project_id: 2, request_id: 1202, project_code: 'PRJ-CAPBLD-2026', title: 'Dự án nâng cao năng lực đào tạo và nghiên cứu (giả lập)', sponsor_partner_id: 2, lead_unit_id: 1, manager_id: 103, start_date: '2026-06-01', end_date: '2027-06-30', budget_amount: 50000, currency: 'USD', status: 'active' },
    { project_id: 3, request_id: 1203, project_code: 'PRJ-PROSPECT-2026', title: 'Cơ hội tài trợ học bổng khu vực ASEAN (đang tìm kiếm)', sponsor_partner_id: null, lead_unit_id: 1, manager_id: 103, start_date: null, end_date: null, budget_amount: 0, currency: 'VND', status: 'prospecting' },
    { project_id: 4, request_id: 1204, project_code: 'PRJ-GREEN-2027', title: 'Tăng cường giảng dạy Kinh tế xanh (test đồng bộ)', sponsor_partner_id: 7, lead_unit_id: 5, manager_id: 113, start_date: '2027-01-01', end_date: '2028-12-31', budget_amount: 180000, currency: 'EUR', status: 'active' },
    { project_id: 5, request_id: 1205, project_code: 'PRJ-AIEDU-2027', title: 'Ứng dụng công nghệ số trong đào tạo thương mại (test)', sponsor_partner_id: 8, lead_unit_id: 1, manager_id: 113, start_date: '2027-03-01', end_date: '2028-02-28', budget_amount: 35000, currency: 'USD', status: 'proposed' },
  ],

  ia_project_partner: [
    { project_id: 1, partner_id: 5, role: 'Nhà tài trợ chính' },
    { project_id: 1, partner_id: 2, role: 'Đối tác đồng hướng dẫn' },
    { project_id: 2, partner_id: 2, role: 'Đối tác học thuật' },
    { project_id: 2, partner_id: 1, role: 'Đối tác chia sẻ học liệu' },
    { project_id: 4, partner_id: 7, role: 'Điều phối Châu Âu' },
    { project_id: 4, partner_id: 6, role: 'Đối tác đồng nghiên cứu' },
    { project_id: 5, partner_id: 8, role: 'Đối tác công nghệ' },
  ],

  ia_project_milestone: [
    { milestone_id: 1, project_id: 1, title: 'Hoàn tất thỏa thuận tài trợ', due_date: '2026-03-31', completed_at: '2026-03-20', status: 'done' },
    { milestone_id: 2, project_id: 1, title: 'Báo cáo tiến độ năm thứ nhất', due_date: '2026-12-31', completed_at: null, status: 'in_progress' },
    { milestone_id: 3, project_id: 2, title: 'Tổ chức hội thảo khởi động dự án', due_date: '2026-09-15', completed_at: '2026-09-14', status: 'done' },
    { milestone_id: 4, project_id: 4, title: 'Xây dựng đề cương học phần ESG (test)', due_date: '2027-03-15', completed_at: null, status: 'pending' },
    { milestone_id: 5, project_id: 4, title: 'Ký biên bản phân bổ kinh phí đợt 1 (test)', due_date: '2026-12-10', completed_at: null, status: 'overdue' },
  ],

  ia_exchange_program: [
    { program_id: 1, partner_id: 1, agreement_id: 1, term: '20261', direction: 'outbound', quota: 5, min_gpa: 3.0, lang_requirement: 'IELTS 6.0', app_deadline: '2026-09-10', status: 'closed' },
    { program_id: 2, partner_id: 2, agreement_id: 2, term: '20261', direction: 'outbound', quota: 4, min_gpa: 3.2, lang_requirement: 'IELTS 6.5 / JLPT N2', app_deadline: '2026-09-10', status: 'closed' },
    { program_id: 3, partner_id: 1, agreement_id: 1, term: '20262', direction: 'outbound', quota: 5, min_gpa: 3.0, lang_requirement: 'IELTS 6.0', app_deadline: '2026-11-04', status: 'open' },
    { program_id: 4, partner_id: 1, agreement_id: 1, term: '20261', direction: 'inbound', quota: 6, min_gpa: 2.8, lang_requirement: 'English B2', app_deadline: '2026-07-01', status: 'closed' },
    { program_id: 5, partner_id: 2, agreement_id: 2, term: '20261', direction: 'inbound', quota: 4, min_gpa: 3.0, lang_requirement: 'English B2', app_deadline: '2026-07-01', status: 'closed' },
    { program_id: 6, partner_id: 6, agreement_id: 6, term: '20262', direction: 'outbound', quota: 6, min_gpa: 3.1, lang_requirement: 'IELTS 6.5', app_deadline: '2027-01-20', status: 'open' },
    { program_id: 7, partner_id: 8, agreement_id: 8, term: '20271', direction: 'outbound', quota: 4, min_gpa: 3.3, lang_requirement: 'IELTS 7.0', app_deadline: '2027-03-15', status: 'open' },
    { program_id: 8, partner_id: 7, agreement_id: null, term: '20262', direction: 'inbound', quota: 5, min_gpa: 2.8, lang_requirement: 'English B2 / DELF B2', app_deadline: '2027-01-05', status: 'open' },
    { program_id: 9, partner_id: 8, agreement_id: 8, term: '20262', direction: 'inbound', quota: 6, min_gpa: 3.0, lang_requirement: 'English B2', app_deadline: '2027-01-15', status: 'open' },
    { program_id: 10, partner_id: 2, agreement_id: 2, term: '20262', direction: 'inbound', quota: 5, min_gpa: 2.9, lang_requirement: 'English B2', app_deadline: '2027-01-25', status: 'open' },
    { program_id: 11, partner_id: 1, agreement_id: 1, term: '20271', direction: 'inbound', quota: 8, min_gpa: 2.8, lang_requirement: 'English B2', app_deadline: '2027-05-15', status: 'open' },
  ],

  ia_outbound_app: [
    { app_id: 1, request_id: 1001, participant_type: 'student', gpa_4: 3.7, lang_score: 'IELTS 7.5', priority_bonus: 0.2, commitment_signed: 1, decision_no: 'QĐ-DEMO-410' },
    { app_id: 2, request_id: 1002, participant_type: 'student', gpa_4: 3.45, lang_score: 'IELTS 6.5', priority_bonus: 0.0, commitment_signed: 1, decision_no: 'QĐ-DEMO-411' },
    { app_id: 3, request_id: 1003, participant_type: 'lecturer', gpa_4: null, lang_score: 'IELTS 8.0', priority_bonus: 0.0, commitment_signed: 1, decision_no: 'QĐ-DEMO-455' },
    { app_id: 4, request_id: 1010, participant_type: 'student', gpa_4: 3.68, lang_score: 'IELTS 7.0', priority_bonus: 0.1, commitment_signed: 1, decision_no: null },
    { app_id: 5, request_id: 1011, participant_type: 'student', gpa_4: 3.85, lang_score: 'IELTS 7.5', priority_bonus: 0.15, commitment_signed: 1, decision_no: 'QĐ-TEST-601' },
  ],

  ia_outbound_preference: [
    { app_id: 1, pref_order: 1, program_id: 1, selection_status: 'matched' },
    { app_id: 1, pref_order: 2, program_id: 2, selection_status: 'rejected' },
    { app_id: 2, pref_order: 1, program_id: 2, selection_status: 'matched' },
    { app_id: 2, pref_order: 2, program_id: 1, selection_status: 'waitlisted' },
    { app_id: 3, pref_order: 1, program_id: 3, selection_status: 'matched' },
    { app_id: 4, pref_order: 1, program_id: 3, selection_status: 'pending' },
    { app_id: 4, pref_order: 2, program_id: 6, selection_status: 'pending' },
    { app_id: 5, pref_order: 1, program_id: 6, selection_status: 'matched' },
  ],

  ia_learning_agreement: [
    { la_id: 1, app_id: 1, partner_course_code: 'AJ-ECON301', partner_course_name: 'International Economics', partner_credits: 3.0, ftu_course_id: 1, approval_status: 'approved' },
    { la_id: 2, app_id: 1, partner_course_code: 'AJ-FIN302', partner_course_name: 'International Finance', partner_credits: 3.0, ftu_course_id: 2, approval_status: 'approved' },
    { la_id: 3, app_id: 2, partner_course_code: 'KB-STRAT401', partner_course_name: 'Global Strategy', partner_credits: 3.0, ftu_course_id: 3, approval_status: 'pending' },
    { la_id: 4, app_id: 5, partner_course_code: 'WS-ECOM401', partner_course_name: 'Cross-Border E-Commerce', partner_credits: 3.0, ftu_course_id: 4, approval_status: 'approved' },
    { la_id: 5, app_id: 4, partner_course_code: 'AJ-ECON301', partner_course_name: 'International Economics', partner_credits: 3.0, ftu_course_id: 1, approval_status: 'pending' },
  ],

  ia_outbound_change_req: [
    { change_id: 1, app_id: 1, request_id: 1004, req_type: 'return', form_code: '03-2024/CTTĐ', new_end_term: null, partner_confirmed: 1, commitment_signed: 0, reason: 'Hoàn thành kỳ trao đổi mùa thu 2026', decision_no: 'QĐ-DEMO-512' },
    { change_id: 2, app_id: 2, request_id: 1005, req_type: 'extension', form_code: '04-2024/CTTĐ', new_end_term: '20271', partner_confirmed: 1, commitment_signed: 1, reason: 'Gia hạn thêm 1 học kỳ nghiên cứu', decision_no: 'QĐ-DEMO-518' },
    { change_id: 3, app_id: 4, request_id: 1012, req_type: 'cancellation', form_code: '06-2024/CTTĐ', new_end_term: null, partner_confirmed: 0, commitment_signed: 1, reason: 'Thay đổi kế hoạch cá nhân (test)', decision_no: null },
  ],

  ia_transcript_verify: [
    { verify_id: 1, transfer_request_id: 1009, app_id: 1, partner_id: 1, verified_by: 106, verified_at: '2026-12-20', status: 'verified' },
  ],

  ia_grade_scale: [
    { scale_id: 1, min_score_10: 8.5, max_score_10: 10.0, letter_grade: 'A', gpa_4: 4.0 },
    { scale_id: 2, min_score_10: 8.0, max_score_10: 8.4, letter_grade: 'B+', gpa_4: 3.5 },
    { scale_id: 3, min_score_10: 7.0, max_score_10: 7.9, letter_grade: 'B', gpa_4: 3.0 },
    { scale_id: 4, min_score_10: 6.5, max_score_10: 6.9, letter_grade: 'C+', gpa_4: 2.5 },
    { scale_id: 5, min_score_10: 5.5, max_score_10: 6.4, letter_grade: 'C', gpa_4: 2.0 },
    { scale_id: 6, min_score_10: 5.0, max_score_10: 5.4, letter_grade: 'D+', gpa_4: 1.5 },
    { scale_id: 7, min_score_10: 4.0, max_score_10: 4.9, letter_grade: 'D', gpa_4: 1.0 },
    { scale_id: 8, min_score_10: 0.0, max_score_10: 3.9, letter_grade: 'F', gpa_4: 0.0 },
  ],

  ia_inbound_app: [
    { inbound_id: 1, request_id: 1006, program_id: 4, home_partner_id: 1, study_type: 'exchange', loa_no: 'LOA-2026-IN-01', visa_expiry: '2027-01-31' },
    { inbound_id: 2, request_id: 1007, program_id: 5, home_partner_id: 2, study_type: 'exchange', loa_no: 'LOA-2026-IN-02', visa_expiry: '2027-02-15' },
    { inbound_id: 3, request_id: 1013, program_id: 8, home_partner_id: 7, study_type: 'exchange', loa_no: 'LOA-2026-IN-03', visa_expiry: '2027-01-18' },
    { inbound_id: 4, request_id: 1014, program_id: null, home_partner_id: 6, study_type: 'short_term', loa_no: 'LOA-2026-IN-04', visa_expiry: '2027-06-30' },
    { inbound_id: 5, request_id: 1016, program_id: 4, home_partner_id: 1, study_type: 'exchange', loa_no: 'LOA-2026-IN-05', visa_expiry: '2027-05-30' },
    { inbound_id: 6, request_id: 1017, program_id: null, home_partner_id: 3, study_type: 'exchange', loa_no: 'LOA-2026-IN-06', visa_expiry: '2027-07-15' },
    { inbound_id: 7, request_id: 1018, program_id: 9, home_partner_id: 8, study_type: 'exchange', loa_no: 'LOA-2026-IN-07', visa_expiry: '2027-02-28' },
    { inbound_id: 8, request_id: 1019, program_id: null, home_partner_id: 5, study_type: 'full_time', loa_no: null, visa_expiry: '2027-12-31' },
    { inbound_id: 9, request_id: 1020, program_id: 5, home_partner_id: 2, study_type: 'short_term', loa_no: 'LOA-2026-IN-09', visa_expiry: '2027-01-10' },
    { inbound_id: 10, request_id: 1021, program_id: 8, home_partner_id: 7, study_type: 'exchange', loa_no: 'LOA-2026-IN-10', visa_expiry: '2027-03-31' },
  ],

  ia_inbound_enrollment: [
    { enroll_id: 1, inbound_id: 1, course_id: 1, term: '20261', score_10: 8.7 },
    { enroll_id: 2, inbound_id: 1, course_id: 2, term: '20261', score_10: 7.6 },
    { enroll_id: 3, inbound_id: 2, course_id: 3, term: '20261', score_10: 8.2 },
    { enroll_id: 4, inbound_id: 3, course_id: 4, term: '20261', score_10: 9.1 },
    { enroll_id: 5, inbound_id: 4, course_id: 5, term: '20261', score_10: 6.8 },
    { enroll_id: 6, inbound_id: 5, course_id: 6, term: '20262', score_10: null },
    { enroll_id: 7, inbound_id: 5, course_id: 7, term: '20262', score_10: null },
    { enroll_id: 8, inbound_id: 6, course_id: 1, term: '20262', score_10: null },
    { enroll_id: 9, inbound_id: 6, course_id: 5, term: '20262', score_10: null },
    { enroll_id: 10, inbound_id: 7, course_id: 3, term: '20262', score_10: null },
    { enroll_id: 11, inbound_id: 7, course_id: 6, term: '20262', score_10: null },
    { enroll_id: 12, inbound_id: 7, course_id: 7, term: '20262', score_10: null },
    { enroll_id: 13, inbound_id: 8, course_id: 1, term: '20271', score_10: null },
    { enroll_id: 14, inbound_id: 9, course_id: 4, term: '20261', score_10: 8.5 },
    { enroll_id: 15, inbound_id: 9, course_id: 7, term: '20261', score_10: 9.0 },
  ],

  ia_special_program: [
    { sp_program_id: 1, partner_id: 4, agreement_id: null, program_type: 'internship', title: 'Thực tập quốc tế tại khách sạn Janu, Nhật Bản', term: '20262', quota: 10, app_deadline: '2026-09-30', status: 'closed' },
    { sp_program_id: 2, partner_id: 2, agreement_id: 2, program_type: 'dual_degree', title: 'Chương trình song bằng FTU - Kobe University 2027', term: '20271', quota: 15, app_deadline: '2027-01-15', status: 'open' },
  ],

  ia_special_app: [
    { sp_app_id: 1, request_id: 1008, sp_program_id: 1 },
    { sp_app_id: 2, request_id: 1015, sp_program_id: 2 },
  ],

  ia_delegation: [
    { delegation_id: 1, request_id: 1301, direction: 'outbound', title: 'Đoàn công tác xúc tiến hợp tác tại Hàn Quốc', partner_id: 1, host_unit_id: 1, term: '20261', start_date: '2026-10-12', end_date: '2026-10-17', purpose: 'Gia hạn MOU và mở rộng chỉ tiêu trao đổi', decision_no: 'QĐ-DEMO-430', security_status: 'cleared', status: 'completed' },
    { delegation_id: 2, request_id: 1302, direction: 'inbound', title: 'Đoàn lãnh đạo Đại học Oxford thăm và làm việc', partner_id: 3, host_unit_id: 4, term: '20262', start_date: '2026-12-08', end_date: '2026-12-10', purpose: 'Thảo luận học bổng và hợp tác nghiên cứu', decision_no: 'QĐ-DEMO-502', security_status: 'cleared', status: 'completed' },
    { delegation_id: 3, request_id: 1303, direction: 'outbound', title: 'Đoàn giảng viên tham dự diễn đàn Waseda (test)', partner_id: 6, host_unit_id: 5, term: '20262', start_date: '2027-01-18', end_date: '2027-01-24', purpose: 'Ký gia hạn MOA và trao đổi học thuật', decision_no: 'QĐ-TEST-701', security_status: 'cleared', status: 'approved' },
    { delegation_id: 4, request_id: 1304, direction: 'inbound', title: 'Đoàn đối tác Paris-Saclay làm việc dự án xanh (test)', partner_id: 7, host_unit_id: 5, term: '20271', start_date: '2027-02-08', end_date: '2027-02-12', purpose: 'Khởi động dự án PRJ-GREEN-2027', decision_no: null, security_status: 'pending', status: 'planned' },
  ],

  ia_delegation_member: [
    { delegation_id: 1, person_id: 103, role: 'Trưởng đoàn', passport_no: 'P-DEMO-103' },
    { delegation_id: 1, person_id: 106, role: 'Thư ký đoàn', passport_no: 'P-DEMO-106' },
    { delegation_id: 2, person_id: 110, role: 'Trưởng đoàn đối tác', passport_no: 'P-DEMO-110' },
    { delegation_id: 3, person_id: 113, role: 'Trưởng đoàn', passport_no: 'PV-TEST-113' },
    { delegation_id: 3, person_id: 106, role: 'Thành viên', passport_no: 'PV-DEMO-106' },
    { delegation_id: 4, person_id: 110, role: 'Đại diện đối tác', passport_no: 'P-DEMO-110' },
  ],

  ia_conference: [
    { conference_id: 1, request_id: 1401, event_type: 'conference', title: 'Hội nghị quốc tế về Kinh tế và Thương mại bền vững 2026', theme_content: 'Chuyển đổi xanh, thương mại số và phát triển chuỗi cung ứng bền vững khu vực châu Á', host_unit_id: 5, term: '20262', start_date: '2026-12-15', end_date: '2026-12-16', venue: 'Hội trường A - FTU', status: 'approved' },
    { conference_id: 2, request_id: 1404, event_type: 'workshop', title: 'Hội thảo Chuyển đổi số & ESG ASEAN - EU 2027 (test)', theme_content: 'Chuỗi cung ứng bền vững và thương mại số liên khu vực', host_unit_id: 5, term: '20262', start_date: '2027-02-25', end_date: '2027-02-26', venue: 'Hội trường D201 - FTU', status: 'approved' },
  ],

  ia_conference_guest: [
    { conference_id: 1, person_id: 110, partner_id: 3, guest_role: 'keynote', invitation_status: 'confirmed' },
    { conference_id: 1, person_id: 105, partner_id: 2, guest_role: 'speaker', invitation_status: 'confirmed' },
    { conference_id: 1, person_id: 103, partner_id: null, guest_role: 'organizer', invitation_status: 'confirmed' },
    { conference_id: 2, person_id: 114, partner_id: 7, guest_role: 'speaker', invitation_status: 'confirmed' },
    { conference_id: 2, person_id: 115, partner_id: 6, guest_role: 'guest', invitation_status: 'invited' },
  ],

  ia_interpretation_task: [
    { task_id: 1, conference_id: 1, delegation_id: null, translator_id: 108, task_type: 'interpretation', language_pair: 'EN-VI', task_date: '2026-12-15', fee_amount: 3500000, status: 'completed' },
    { task_id: 2, conference_id: null, delegation_id: 2, translator_id: 108, task_type: 'interpretation', language_pair: 'EN-VI', task_date: '2026-12-09', fee_amount: 2000000, status: 'completed' },
    { task_id: 3, conference_id: 2, delegation_id: null, translator_id: 108, task_type: 'translation', language_pair: 'FR-VI', task_date: '2027-02-20', fee_amount: 2800000, status: 'assigned' },
  ],

  ia_conference_report: [
    { report_id: 1, request_id: 1402, conference_id: 1, governing_unit_id: 4, governing_agency_name: null, report_note: 'Kính trình BGH nội dung chương trình và danh sách khách mời quốc tế', includes_guest_list: 1, submitted_at: '2026-11-20' },
    { report_id: 2, request_id: 1403, conference_id: 1, governing_unit_id: null, governing_agency_name: 'Bộ Giáo dục và Đào tạo', report_note: 'Báo cáo kế hoạch tổ chức hội thảo có yếu tố nước ngoài', includes_guest_list: 1, submitted_at: '2026-11-22' },
    { report_id: 3, request_id: 1405, conference_id: 2, governing_unit_id: 4, governing_agency_name: null, report_note: 'Báo cáo kế hoạch hội thảo ESG 2027 (test)', includes_guest_list: 1, submitted_at: '2026-12-12' },
  ],

  ia_request_status: [
    { type: 'ia_agreement', status: 'submitted' },
    { type: 'ia_agreement', status: 'in_review' },
    { type: 'ia_agreement', status: 'approved' },
    { type: 'ia_agreement', status: 'rejected' },
    { type: 'ia_agreement', status: 'closed' },
    { type: 'ia_project', status: 'submitted' },
    { type: 'ia_project', status: 'in_review' },
    { type: 'ia_project', status: 'approved' },
    { type: 'ia_project', status: 'rejected' },
    { type: 'ia_project', status: 'closed' },
    { type: 'ia_delegation', status: 'submitted' },
    { type: 'ia_delegation', status: 'in_review' },
    { type: 'ia_delegation', status: 'approved' },
    { type: 'ia_delegation', status: 'rejected' },
    { type: 'ia_delegation', status: 'closed' },
    { type: 'ia_conference', status: 'submitted' },
    { type: 'ia_conference', status: 'in_review' },
    { type: 'ia_conference', status: 'approved' },
    { type: 'ia_conference', status: 'rejected' },
    { type: 'ia_conference', status: 'closed' },
    { type: 'ia_conference_report', status: 'draft' },
    { type: 'ia_conference_report', status: 'submitted' },
    { type: 'ia_conference_report', status: 'approved' },
    { type: 'ia_conference_report', status: 'revision_required' },
    { type: 'ia_outbound', status: 'submitted' },
    { type: 'ia_outbound', status: 'selected' },
    { type: 'ia_outbound', status: 'nominated' },
    { type: 'ia_outbound', status: 'accepted' },
    { type: 'ia_outbound', status: 'extended' },
    { type: 'ia_outbound', status: 'returned' },
    { type: 'ia_outbound', status: 'rejected' },
    { type: 'ia_outbound', status: 'cancelled' },
    { type: 'ia_return', status: 'submitted' },
    { type: 'ia_return', status: 'approved' },
    { type: 'ia_return', status: 'rejected' },
    { type: 'ia_extension', status: 'submitted' },
    { type: 'ia_extension', status: 'approved' },
    { type: 'ia_extension', status: 'rejected' },
    { type: 'ia_cancellation', status: 'submitted' },
    { type: 'ia_cancellation', status: 'approved' },
    { type: 'ia_cancellation', status: 'rejected' },
    { type: 'ia_inbound', status: 'applied' },
    { type: 'ia_inbound', status: 'accepted' },
    { type: 'ia_inbound', status: 'enrolled' },
    { type: 'ia_inbound', status: 'completed' },
    { type: 'ia_inbound', status: 'withdrawn' },
    { type: 'ia_special_program', status: 'submitted' },
    { type: 'ia_special_program', status: 'selected' },
    { type: 'ia_special_program', status: 'accepted' },
    { type: 'ia_special_program', status: 'rejected' },
    { type: 'ia_special_program', status: 'withdrawn' },
  ],

  // ==========================================================
  // migration_008_ia_foreign_affairs_reporting.sql (2 bảng)
  // ==========================================================
  ia_report_log: [
    { report_log_id: 1, report_code: 'BC-HTPTQT-20261-01', report_type: 'term_summary', title: 'Báo cáo thống kê đối ngoại HK1 năm học 2026-2027', period_term: '20261', created_by: 106, recipient_unit_id: 4, generated_at: '2026-12-24', file_url: 'https://internal.ftu.example/reports/ia-20261.pdf', status: 'issued' },
    { report_log_id: 2, report_code: 'BC-HTPTQT-20262-01', report_type: 'ad_hoc', title: 'Báo cáo tổng hợp kế hoạch hội nghị quốc tế HK2 2026-2027', period_term: '20262', created_by: 106, recipient_unit_id: 4, generated_at: '2026-12-25', file_url: 'https://internal.ftu.example/reports/ia-20262-conf.pdf', status: 'draft' },
    { report_log_id: 3, report_code: 'BC-HTPTQT-20262-02', report_type: 'partner_review', title: 'Rà soát hiệu lực đối tác chiến lược Nhật Bản & Châu Âu (test)', period_term: '20262', created_by: 106, recipient_unit_id: 4, generated_at: '2026-12-26', file_url: 'https://internal.ftu.example/reports/ia-20262-partners.pdf', status: 'issued' },
  ],

  ia_report_log_item: [
    { report_log_id: 2, report_id: 1 },
    { report_log_id: 3, report_id: 3 },
  ],

  // ==========================================================
  // migration_009_ia_support_services.sql (7 bảng)
  // ==========================================================
  ia_agreement_unit: [
    { agreement_id: 1, unit_id: 2 },
    { agreement_id: 1, unit_id: 5 },
    { agreement_id: 2, unit_id: 5 },
    { agreement_id: 6, unit_id: 5 },
    { agreement_id: 8, unit_id: 2 },
  ],

  ia_project_member: [
    { project_id: 1, person_id: 103, role: 'Chủ nhiệm' },
    { project_id: 1, person_id: 106, role: 'Điều phối viên' },
    { project_id: 2, person_id: 106, role: 'Điều phối viên' },
    { project_id: 4, person_id: 113, role: 'Chủ nhiệm' },
    { project_id: 4, person_id: 103, role: 'Nghiên cứu viên chính' },
    { project_id: 5, person_id: 113, role: 'Đầu mối đề xuất' },
  ],

  ia_inbound_document: [
    { inbound_id: 1, passport_no: 'M-DEMO-104', passport_expiry: '2029-05-01', insurance_expiry: '2027-01-31' },
    { inbound_id: 2, passport_no: 'T-DEMO-105', passport_expiry: '2028-09-15', insurance_expiry: '2027-01-15' },
    { inbound_id: 3, passport_no: 'FR-TEST-114', passport_expiry: '2028-11-20', insurance_expiry: '2027-01-12' },
    { inbound_id: 4, passport_no: 'JP-TEST-115', passport_expiry: '2030-03-10', insurance_expiry: '2027-08-31' },
    { inbound_id: 5, passport_no: 'KR-2026-116', passport_expiry: '2029-11-18', insurance_expiry: '2027-06-15' },
    { inbound_id: 6, passport_no: 'GB-2026-117', passport_expiry: '2031-04-22', insurance_expiry: '2027-08-20' },
    { inbound_id: 7, passport_no: 'SG-2026-118', passport_expiry: '2029-09-05', insurance_expiry: '2027-02-10' },
    { inbound_id: 8, passport_no: 'BE-2027-119', passport_expiry: '2030-07-14', insurance_expiry: '2028-01-31' },
    { inbound_id: 9, passport_no: 'JP-2026-120', passport_expiry: '2028-05-30', insurance_expiry: '2027-01-08' },
    { inbound_id: 10, passport_no: 'FR-2026-121', passport_expiry: '2029-12-01', insurance_expiry: '2027-04-30' },
  ],

  ia_scholarship: [
    { scholarship_id: 1, name: 'Học bổng trao đổi ARES (giả lập)', sponsor_partner_id: 5, amount: 2000, currency: 'EUR' },
    { scholarship_id: 2, name: 'Học bổng JASSO — Waseda (test)', sponsor_partner_id: 6, amount: 45000000, currency: 'VND' },
    { scholarship_id: 3, name: 'Học bổng Hội nhập Quốc tế FTU (test)', sponsor_partner_id: null, amount: 30000000, currency: 'VND' },
  ],

  ia_scholarship_award: [
    { scholarship_id: 1, person_id: 101, awarded_at: '2026-09-25' },
    { scholarship_id: 2, person_id: 112, awarded_at: '2026-12-23' },
    { scholarship_id: 3, person_id: 111, awarded_at: '2026-12-19' },
    { scholarship_id: 3, person_id: 118, awarded_at: '2026-12-22' },
    { scholarship_id: 1, person_id: 119, awarded_at: '2026-12-20' },
  ],

  ia_official_passport: [
    { passport_no: 'PV-DEMO-103', person_id: 103, expiry_date: '2030-06-30' },
    { passport_no: 'PV-DEMO-106', person_id: 106, expiry_date: '2029-03-31' },
    { passport_no: 'PV-TEST-113', person_id: 113, expiry_date: '2030-12-31' },
  ],

  ia_passport_loan: [
    { loan_id: 1, passport_no: 'PV-DEMO-103', delegation_id: 1, borrowed_at: '2026-10-05', returned_at: '2026-10-20' },
    { loan_id: 2, passport_no: 'PV-DEMO-106', delegation_id: 1, borrowed_at: '2026-10-05', returned_at: null },
    { loan_id: 3, passport_no: 'PV-TEST-113', delegation_id: 3, borrowed_at: '2027-01-15', returned_at: null },
  ],

  // App audit log
  audit_log: [
    {
      id: 'NK-004',
      thoiGian: '2026-12-26 03:26',
      nguoiThucHien: 'Hệ thống',
      vaiTro: 'Quản trị hệ thống',
      bang: 'ia_partner',
      hanhDong: 'Nạp dữ liệu test',
      moTa: 'Bổ sung dữ liệu giả lập trên cả 42 bảng v5 (đối tác, MOU/MOA sắp hết hạn, dự án, outbound/inbound, đoàn, hội thảo, học bổng, hộ chiếu) để kiểm thử đồng bộ.',
    },
    {
      id: 'NK-001',
      thoiGian: '2026-12-26 03:15',
      nguoiThucHien: 'Hệ thống',
      vaiTro: 'Quản trị hệ thống',
      bang: 'ia_report_log',
      hanhDong: 'Đồng bộ ERD v5',
      moTa: 'Khởi tạo đầy đủ 42 bảng chuẩn SQL TINE313 v5.',
    },
    {
      id: 'NK-002',
      thoiGian: '2026-12-24 10:30',
      nguoiThucHien: 'Vũ Lan Phương',
      vaiTro: 'Lãnh đạo Phòng',
      bang: 'core_approval',
      hanhDong: 'Phê duyệt chuyển điểm',
      moTa: 'Phê duyệt yêu cầu chuyển điểm request_id=1009 (Nguyễn Minh Anh, Ajou University).',
    },
    {
      id: 'NK-003',
      thoiGian: '2026-12-20 14:15',
      nguoiThucHien: 'Phạm Hoàng Nam',
      vaiTro: 'Chuyên viên HTQT',
      bang: 'ia_transcript_verify',
      hanhDong: 'Xác nhận bảng điểm',
      moTa: 'Xác thực bảng điểm Ajou University cho transfer_request_id=1009.',
    },
  ],
};
