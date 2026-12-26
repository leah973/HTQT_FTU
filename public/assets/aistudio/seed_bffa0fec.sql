PRAGMA foreign_keys = ON;
-- 1. Dữ liệu dùng chung
INSERT INTO core_unit (unit_id, unit_name, unit_code) VALUES
    (1, 'Phòng Hợp tác Phát triển quốc tế', 'HTPTQT'),
    (2, 'Phòng Quản lý Đào tạo', 'QLDT'),
    (3, 'Phòng Kế hoạch - Tài chính', 'KHTC'),
    (4, 'Ban Giám hiệu', 'BGH'),
    (5, 'Khoa Kinh tế quốc tế', 'KTQT');
INSERT INTO core_term (term, year, semester) VALUES
    ('20261', 2026, 1),
    ('20262', 2026, 2),
    ('20271', 2027, 1);
INSERT INTO core_person (person_id, full_name, birth_date) VALUES
    (101, 'Nguyễn Minh Anh', '2005-04-12'),
    (102, 'Trần Quốc Huy', '2005-09-03'),
    (103, 'Lê Thu Trang', '1988-02-19'),
    (104, 'Kim Ji-hoon', '2004-07-22'),
    (105, 'Kenji Sato', '2003-11-08'),
    (106, 'Phạm Hoàng Nam', '1993-05-14'),
    (107, 'Vũ Lan Phương', '1979-08-30'),
    (108, 'Đỗ Hải Yến', '1996-01-25'),
    (109, 'Hoàng Đức Minh', '2004-12-02'),
    (110, 'Dr. Emma Clarke', '1981-06-11');
INSERT INTO core_identifier (identifier_id, person_id, system_name, external_code) VALUES
    (1, 103, 'Edusoft', 'GV-EDU-0103'),
    (2, 103, 'HRM', 'CB-HRM-2018-045'),
    (3, 103, 'AIS', 'AIS-FAC-8821'),
    (4, 101, 'Edusoft', 'SV-24110001'),
    (5, 102, 'Edusoft', 'SV-24110002'),
    (6, 104, 'Edusoft', 'INT-20261-004');
INSERT INTO ug_course (course_id, name, credits) VALUES
    (1, 'Kinh tế quốc tế', 3),
    (2, 'Tài chính quốc tế', 3),
    (3, 'Quản trị chiến lược toàn cầu', 3);
-- Môn của đối tác lưu trong danh mục tương đương, không lưu trong ug_course
INSERT INTO ug_course_equivalence (equiv_id, course_id, partner_course_code, partner_course_name, partner_name, decision_no) VALUES
    (1, 1, 'AJ-ECON301', 'International Economics', 'Ajou University', 'QĐ-DEMO-112/2026'),
    (2, 2, 'AJ-FIN302', 'International Finance', 'Ajou University', 'QĐ-DEMO-112/2026');
-- 2. N1: Đối tác & MOU/MOA
INSERT INTO ia_partner (partner_id, name, country, partner_type, contact_email, website, status) VALUES
    (1, 'Ajou University', 'Hàn Quốc', 'university', 'oia@ajou.example', 'https://ajou.example', 'active'),
    (2, 'Kobe University', 'Nhật Bản', 'university', 'intl@kobe.example', 'https://kobe.example', 'active'),
    (3, 'University of Oxford', 'Vương quốc Anh', 'university', 'ox@ox.example', 'https://ox.example',
'active'),
    (4, 'Janu Hotel Tokyo', 'Nhật Bản', 'company', 'hr@janu.example', 'https://janu.example', 'active'),
    (5, 'ARES Belgium', 'Bỉ', 'organization', 'grants@ares.example', 'https://ares.example', 'active');
-- Đơn đề xuất ký (fact_request 1101-1105) và phê duyệt (core_approval) được nạp ở mục 4,
-- vì trigger yêu cầu đơn và bước duyệt đã tồn tại trước khi thỏa thuận có hiệu lực.
-- Nạp ở phần "4b" bên dưới.
-- 3. N2: Dự án hợp tác quốc tế
-- Dự án (nạp ở phần "4b" sau khi có đơn và phê duyệt)
-- 4. Bảng trung tâm fact_request & core_approval (gồm đơn HTPTQT và đơn P. QLĐT)
-- Trạng thái chi tiết (selected, returned, enrolled...) nằm ở fact_request.status:
-- đây là nơi DUY NHẤT lưu trạng thái đơn; các bảng ia_* không có cột status cho đơn.
INSERT INTO fact_request (request_id, person_id, unit_id, term, type, status, opened_at, closed_at) VALUES
    -- N1: đơn đề xuất ký MOU/MOA
    (1101, 106, 1, NULL, 'ia_agreement', 'approved', '2024-04-01', '2024-05-10'),
    (1102, 106, 1, NULL, 'ia_agreement', 'approved', '2025-02-01', '2025-03-15'),
    (1103, 106, 1, NULL, 'ia_agreement', 'approved', '2026-01-10', '2026-02-20'),
    (1104, 106, 1, NULL, 'ia_agreement', 'approved', '2023-05-01', '2023-06-01'),
    (1105, 106, 1, NULL, 'ia_agreement', 'approved', '2021-01-15', '2021-03-01'),
    -- N2: hồ sơ dự án (1203 đang ở giai đoạn tìm kiếm, chưa qua phê duyệt)
    (1201, 106, 1, '20261', 'ia_project', 'approved', '2025-11-01', NULL),
    (1202, 106, 1, '20261', 'ia_project', 'approved', '2026-03-01', NULL),
    (1203, 106, 1, '20261', 'ia_project', 'submitted','2026-12-01', NULL),
    -- N7: đoàn ra, đoàn vào
    (1301, 106, 1, '20261', 'ia_delegation', 'approved', '2026-09-20', '2026-10-01'),
    (1302, 106, 1, '20262', 'ia_delegation', 'approved', '2026-11-20', '2026-12-02'),
    -- N8: kế hoạch hội thảo và các báo cáo gửi đơn vị chủ quản
    (1401, 106, 1, '20262', 'ia_conference', 'approved', '2026-11-01', '2026-11-18'),
    (1402, 106, 1, '20262', 'ia_conference_report', 'approved', '2026-11-20', '2026-11-25'),
    (1403, 106, 1, '20262', 'ia_conference_report', 'submitted','2026-11-22', NULL),
    -- N3-N6: đơn của người học / cán bộ. status = trạng thái nghiệp vụ chi tiết
    (1001, 101, 1, '20261', 'ia_outbound', 'returned', '2026-09-01', '2026-09-20'),
    (1002, 102, 1, '20261', 'ia_outbound', 'extended', '2026-09-02', '2026-09-22'),
    (1003, 103, 1, '20262', 'ia_outbound', 'accepted', '2026-10-05', '2026-10-25'),
    (1004, 101, 1, '20262', 'ia_return', 'approved', '2026-12-10', '2026-12-18'),
    (1005, 102, 1, '20262', 'ia_extension', 'approved', '2026-11-15', '2026-11-28'),
    (1006, 104, 1, '20261', 'ia_inbound', 'completed','2026-08-10', '2026-08-25'),
    (1007, 105, 1, '20261', 'ia_inbound', 'enrolled', '2026-08-12', '2026-08-26'),
    (1008, 109, 1, '20262', 'ia_special_program', 'accepted', '2026-09-15', '2026-10-02'),
    (1009, 101, 2, '20262', 'grade_transfer', 'closed', '2026-12-19', '2026-12-24');
-- Lịch sử phê duyệt 1-n (BGH ký duyệt / Lãnh đạo Phòng rà soát)
INSERT INTO core_approval (approval_id, request_id, unit_id, approver_id, decision, note, approved_at) VALUES
    (1, 1001, 4, 107, 'approved', 'Đạt điều kiện GPA và ngoại ngữ', '2026-09-20'),
    (2, 1005, 4, 107, 'approved', 'Đã có xác nhận đối tác và Mẫu 05', '2026-11-28'),
    (3, 1009, 2, 107, 'approved', 'Phê duyệt chuyển điểm tương đương', '2026-12-24'),
    (4, 1101, 4, 107, 'approved', 'BGH ký duyệt MOU', '2024-05-05'),
    (5, 1102, 4, 107, 'approved', 'BGH ký duyệt MOA', '2025-03-10'),
    (6, 1103, 4, 107, 'approved', 'BGH ký duyệt MOU', '2026-02-15'),
    (7, 1104, 4, 107, 'approved', 'BGH ký duyệt MOU không thời hạn', '2023-05-25'),
    (8, 1105, 4, 107, 'approved', 'BGH ký duyệt MOU', '2021-02-25'),
    (9, 1201, 4, 107, 'approved', 'BGH duyệt chủ trương dự án', '2025-12-20'),
    (10, 1202, 4, 107, 'approved', 'BGH duyệt chủ trương dự án', '2026-05-20'),
    (11, 1301, 4, 107, 'approved', 'BGH duyệt quyết định cử đoàn', '2026-09-30'),
    (12, 1302, 4, 107, 'approved', 'BGH duyệt đón đoàn', '2026-12-01'),
    (13, 1401, 4, 107, 'approved', 'BGH duyệt kế hoạch hội thảo', '2026-11-18'),
    (14, 1402, 4, 107, 'approved', 'BGH nhận kế hoạch và danh sách khách mời', '2026-11-25');
-- 4b. N1 và N2 (sau khi đã có đơn và phê duyệt)
INSERT INTO ia_agreement (agreement_id, request_id, partner_id, agreement_no, agreement_type, scope, signed_date, effective_from, effective_to, exchange_quota, status, managing_unit_id) VALUES
    (1, 1101, 1, 'MOU-AJOU-2024-01', 'MOU', 'Trao đổi sinh viên và giảng viên', '2024-05-10', '2024-05-10', '2029-05-09', 10, 'active', 1),
    (2, 1102, 2, 'MOA-KOBE-2025-02', 'MOA', 'Chương trình song bằng và trao đổi học kỳ', '2025-03-15', '2025-03-15', '2030-03-14', 8, 'active', 1),
    (3, 1103, 5, 'MOU-ARES-2026-01', 'MOU', 'Hợp tác dự án và học bổng quốc tế', '2026-02-20', '2026-02-20', '2028-12-31', 5, 'active', 1),
    -- MOU không thời hạn (effective_to NULL)
    (4, 1104, 4, 'MOU-JANU-2023-01', 'MOU', 'Hợp tác thực tập quốc tế', '2023-06-01', '2023-06-01', NULL, 0, 'active', 1),
    -- Đã quá hạn theo ngày nhưng status chưa được cập nhật: Q1 loại ra theo ngày, vw_ia_rule_audit cảnh báo
    (5, 1105, 3, 'MOU-OXFORD-2021-01', 'MOU', 'Hợp tác nghiên cứu và học bổng', '2021-03-01', '2021-03-01', '2026-03-01', 0, 'active', 1);
INSERT INTO ia_project (project_id, request_id, project_code, title, sponsor_partner_id, lead_unit_id, manager_id, start_date, end_date, budget_amount, currency, status) VALUES
    (1, 1201, 'PRJ-IMAGERI-2026', 'Dự án hỗ trợ đào tạo tiến sĩ quốc tế IMAGERI', 5, 5, 103, '2026-01-15', '2028-12-31', 120000.0, 'EUR', 'active'),
    (2, 1202, 'PRJ-CAPBLD-2026', 'Dự án nâng cao năng lực đào tạo và nghiên cứu (giả lập)', 2, 1, 103, '2026-06-01', '2027-06-30', 50000.0, 'USD', 'active'),
    -- Giai đoạn tìm kiếm nguồn tài trợ: chưa có ngày, chưa có ngân sách
    (3, 1203, 'PRJ-PROSPECT-2026', 'Cơ hội tài trợ học bổng khu vực ASEAN (đang tìm kiếm)', NULL, 1, 103, NULL, NULL, 0, 'VND', 'prospecting');
INSERT INTO ia_project_partner (project_id, partner_id, role) VALUES
    (1, 5, 'Nhà tài trợ chính'),
    (1, 2, 'Đối tác đồng hướng dẫn'),
    (2, 2, 'Đối tác học thuật'),
    (2, 1, 'Đối tác chia sẻ học liệu');
INSERT INTO ia_project_milestone (milestone_id, project_id, title, due_date, completed_at, status) VALUES
    (1, 1, 'Hoàn tất thỏa thuận tài trợ', '2026-03-31', '2026-03-20', 'done'),
    (2, 1, 'Báo cáo tiến độ năm thứ nhất', '2026-12-31', NULL, 'in_progress'),
    (3, 2, 'Tổ chức hội thảo khởi động dự án', '2026-09-15', '2026-09-14', 'done');
-- 5. N3 & N4: Chương trình trao đổi, Outbound, biểu mẫu phát sinh & chuyển điểm
INSERT INTO ia_exchange_program (program_id, partner_id, agreement_id, term, direction, quota, min_gpa, lang_requirement, app_deadline, status) VALUES
    (1, 1, 1, '20261', 'outbound', 5, 3.0, 'IELTS 6.0', '2026-09-10', 'closed'),
    (2, 2, 2, '20261', 'outbound', 4, 3.2, 'IELTS 6.5 / JLPT N2', '2026-09-10', 'closed'),
    (3, 1, 1, '20262', 'outbound', 5, 3.0, 'IELTS 6.0', '2026-11-04', 'open'),
    (4, 1, 1, '20261', 'inbound', 6, 2.8, 'English B2', '2026-07-01', 'closed'),
    (5, 2, 2, '20261', 'inbound', 4, 3.0, 'English B2', '2026-07-01', 'closed');
INSERT INTO ia_outbound_app (app_id, request_id, participant_type, gpa_4, lang_score, priority_bonus, commitment_signed, decision_no) VALUES
    (1, 1001, 'student', 3.70, 'IELTS 7.5', 0.2, 1, 'QĐ-DEMO-410'),
    (2, 1002, 'student', 3.45, 'IELTS 6.5', 0.0, 1, 'QĐ-DEMO-411'),
    (3, 1003, 'lecturer', NULL, 'IELTS 8.0', 0.0, 1, 'QĐ-DEMO-455');
INSERT INTO ia_outbound_preference (app_id, pref_order, program_id, selection_status) VALUES
    (1, 1, 1, 'matched'),
    (1, 2, 2, 'rejected'),
    (2, 1, 2, 'matched'),
    (2, 2, 1, 'waitlisted'),
    (3, 1, 3, 'matched');
INSERT INTO ia_learning_agreement (la_id, app_id, partner_course_code, partner_course_name, partner_credits, ftu_course_id, approval_status) VALUES
    (1, 1, 'AJ-ECON301', 'International Economics', 3.0, 1, 'approved'),
    (2, 1, 'AJ-FIN302', 'International Finance', 3.0, 2, 'approved'),
    (3, 2, 'KB-STRAT401', 'Global Strategy', 3.0, 3, 'pending');
INSERT INTO ia_outbound_change_req (change_id, app_id, request_id, req_type, form_code, new_end_term, partner_confirmed, commitment_signed, reason, decision_no) VALUES
    (1, 1, 1004, 'return', '03-2024/CTTĐ', NULL, 1, 0, 'Hoàn thành kỳ trao đổi mùa thu 2026', 'QĐ-DEMO-512'),
    (2, 2, 1005, 'extension', '04-2024/CTTĐ', '20271', 1, 1, 'Gia hạn thêm 1 học kỳ nghiên cứu', 'QĐ-DEMO-518');
INSERT INTO ug_transfer_request (request_id, person_id, term, status) VALUES
    (1009, 101, '20262', 'closed');
INSERT INTO ug_transfer_item (item_id, request_id, course_id, equiv_id, grade) VALUES
    (1, 1009, 1, 1, 8.8),
    (2, 1009, 2, 2, 8.2);
INSERT INTO ia_transcript_verify (verify_id, transfer_request_id, app_id, partner_id, verified_by, verified_at, status) VALUES
    (1, 1009, 1, 1, 106, '2026-12-20', 'verified');
-- 6. N5: Sinh viên quốc tế (Inbound) & thang quy đổi điểm
INSERT INTO ia_grade_scale (scale_id, min_score_10, max_score_10, letter_grade, gpa_4) VALUES
    (1, 8.5, 10.0, 'A', 4.0),
    (2, 8.0, 8.4, 'B+', 3.5),
    (3, 7.0, 7.9, 'B', 3.0),
    (4, 6.5, 6.9, 'C+', 2.5),
    (5, 5.5, 6.4, 'C', 2.0),
    (6, 5.0, 5.4, 'D+', 1.5),
    (7, 4.0, 4.9, 'D', 1.0),
    (8, 0.0, 3.9, 'F', 0.0);
INSERT INTO ia_inbound_app (inbound_id, request_id, program_id, home_partner_id, study_type, loa_no, visa_expiry) VALUES
    (1, 1006, 4, 1, 'exchange', 'LOA-2026-IN-01', '2027-01-31'),
    (2, 1007, 5, 2, 'exchange', 'LOA-2026-IN-02', '2027-02-15');
INSERT INTO ia_inbound_enrollment (enroll_id, inbound_id, course_id, term, score_10) VALUES
    (1, 1, 1, '20261', 8.7),
    (2, 1, 2, '20261', 7.6),
    (3, 2, 3, '20261', 8.2);
-- 7. N6: Chương trình chuyển tiếp, ngắn hạn, thực tập...
INSERT INTO ia_special_program (sp_program_id, partner_id, agreement_id, program_type, title, term, quota, app_deadline, status) VALUES
    (1, 4, NULL, 'internship', 'Thực tập quốc tế tại khách sạn Janu, Nhật Bản', '20262', 10, '2026-09-30', 'closed'),
    (2, 2, 2, 'dual_degree', 'Chương trình song bằng FTU - Kobe University 2027', '20271', 15, '2027-01-15', 'open'); INSERT INTO ia_special_app (sp_app_id, request_id, sp_program_id) VALUES
    (1, 1008, 1);
-- 8. N7: Đoàn ra – Đoàn vào
INSERT INTO ia_delegation (delegation_id, request_id, direction, title, partner_id, host_unit_id, term, start_date, end_date, purpose, decision_no, security_status, status) VALUES
    (1, 1301, 'outbound', 'Đoàn công tác xúc tiến hợp tác tại Hàn Quốc', 1, 1, '20261', '2026-10-12', '2026-10-17', 'Gia hạn MOU và mở rộng chỉ tiêu trao đổi', 'QĐ-DEMO-430', 'cleared', 'completed'),
    (2, 1302, 'inbound', 'Đoàn lãnh đạo Đại học Oxford thăm và làm việc', 3, 4, '20262', '2026-12-08', '2026-12-10', 'Thảo luận học bổng và hợp tác nghiên cứu', 'QĐ-DEMO-502', 'cleared', 'completed');
INSERT INTO ia_delegation_member (delegation_id, person_id, role, passport_no) VALUES
    (1, 103, 'Trưởng đoàn', 'P-DEMO-103'),
    (1, 106, 'Thư ký đoàn', 'P-DEMO-106'),
    (2, 110, 'Trưởng đoàn đối tác', 'P-DEMO-110');
-- 9. N8: Hội nghị/hội thảo quốc tế, biên/phiên dịch & báo cáo kế hoạch gửi đơn vị chủ quản
INSERT INTO ia_conference (conference_id, request_id, event_type, title, theme_content, host_unit_id, term, start_date, end_date, venue, status) VALUES
    (1, 1401, 'conference', 'Hội nghị quốc tế về Kinh tế và Thương mại bền vững 2026',
     'Chuyển đổi xanh, thương mại số và phát triển chuỗi cung ứng bền vững khu vực châu Á',
     5, '20262', '2026-12-15', '2026-12-16', 'Hội trường A - FTU', 'approved');
INSERT INTO ia_conference_guest (conference_id, person_id, partner_id, guest_role, invitation_status) VALUES
    (1, 110, 3, 'keynote', 'confirmed'),
    (1, 105, 2, 'speaker', 'confirmed'),
    (1, 103, NULL, 'organizer', 'confirmed');
INSERT INTO ia_interpretation_task (task_id, conference_id, delegation_id, translator_id, task_type, language_pair, task_date, fee_amount, status) VALUES
    (1, 1, NULL, 108, 'interpretation', 'EN-VI', '2026-12-15', 3500000.0, 'completed'),
    (2, NULL, 2, 108, 'interpretation', 'EN-VI', '2026-12-09', 2000000.0, 'completed');
INSERT INTO ia_conference_report (report_id, request_id, conference_id, governing_unit_id, governing_agency_name, report_note, includes_guest_list, submitted_at) VALUES
    (1, 1402, 1, 4, NULL, 'Kính trình BGH nội dung chương trình và danh sách khách mời quốc tế', 1, '2026-11-20'),
    (2, 1403, 1, NULL, 'Bộ Giáo dục và Đào tạo', 'Báo cáo kế hoạch tổ chức hội thảo có yếu tố nước ngoài', 1, '2026-11-22');
