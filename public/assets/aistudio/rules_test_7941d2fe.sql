-- Kiểm thử các quy tắc đã ép. Chạy sau central -> ia_schema -> seed -> migration_008 -> migration_009, trên BẢN SAO cơ sở dữ liệu (tệp này ghi thêm dữ liệu).
-- Mỗi khối ngăn cách bằng dòng '-- TEST' ; '-- EXPECT: FAIL <chuỗi>' = câu lệnh phải bị từ chối với thông báo chứa chuỗi; 'EXPECT: OK' = phải chạy được.
-- Dữ liệu dựng thêm: chương trình 7 (quota 0), chương trình 8 (min_gpa 3.0)
PRAGMA foreign_keys = ON;
-- TEST 0 dựng dữ liệu
-- EXPECT: OK
INSERT INTO ia_exchange_program (program_id, partner_id, agreement_id, term, direction, quota, min_gpa) VALUES
  (7, 1, 1, '20262', 'outbound', 0, NULL),
  (8, 1, 1, '20262', 'outbound', 5, 3.0);
INSERT INTO fact_request (request_id, person_id, unit_id, term, type, status, opened_at) VALUES
  (2001, 102, 1, '20262', 'ia_outbound', 'submitted', '2026-10-01'),
  (2002, 105, 1, '20262', 'ia_outbound', 'submitted', '2026-10-01');
INSERT INTO ia_outbound_app (app_id, request_id, participant_type, gpa_4, commitment_signed) VALUES
  (10, 2001, 'student', 1.0, 1),
  (11, 2002, 'student', 3.8, 1);
-- TEST 1 vượt chỉ tiêu
-- EXPECT: FAIL Vuot chi tieu
INSERT INTO ia_outbound_preference (app_id, pref_order, program_id, selection_status) VALUES (11, 1, 7, 'matched');
-- TEST 2 GPA thấp hơn mức tối thiểu
-- EXPECT: FAIL GPA
INSERT INTO ia_outbound_preference (app_id, pref_order, program_id, selection_status) VALUES (10, 1, 8, 'matched');
-- TEST 3 GPA đủ thì ghép được
-- EXPECT: OK
INSERT INTO ia_outbound_preference (app_id, pref_order, program_id, selection_status) VALUES (11, 1, 8, 'matched');
-- TEST 4 cùng người, cùng kỳ nộp đơn outbound thứ hai
-- EXPECT: FAIL da co don outbound
INSERT INTO fact_request (request_id, person_id, unit_id, term, type, status, opened_at) VALUES (2003, 105, 1, '20262', 'ia_outbound', 'submitted', '2026-10-02');
INSERT INTO ia_outbound_app (app_id, request_id, participant_type, gpa_4, commitment_signed) VALUES (12, 2003, 'student', 3.8, 1);
-- TEST 5 đơn đã bị từ chối thì được nộp lại
-- EXPECT: OK
UPDATE fact_request SET status = 'rejected' WHERE request_id = 2002;
INSERT INTO ia_outbound_app (app_id, request_id, participant_type, gpa_4, commitment_signed) VALUES (12, 2003, 'student', 3.8, 1);
-- TEST 6 trạng thái ngoài danh mục
-- EXPECT: FAIL khong khop fact_request
UPDATE ia_outbound_app SET gpa_4 = 3.7 WHERE app_id = 1 AND 0 = (SELECT 1 FROM fact_request WHERE request_id = 1001 AND 0); UPDATE fact_request SET status = 'banana' WHERE request_id = 1001;
UPDATE ia_outbound_app SET lang_score = 'IELTS 7.5' WHERE app_id = 1;
-- TEST 7 sai đơn vị (đơn của P.QLĐT gắn vào bảng của HTPTQT)
-- EXPECT: FAIL khong khop fact_request
INSERT INTO ia_special_app (sp_app_id, request_id, sp_program_id) VALUES (9, 1009, 1);
-- TEST 8 thỏa thuận có hiệu lực khi chưa được duyệt
-- EXPECT: FAIL da duoc duyet
INSERT INTO fact_request (request_id, person_id, unit_id, type, status, opened_at) VALUES (2101, 106, 1, 'ia_agreement', 'submitted', '2026-12-01');
INSERT INTO ia_agreement (agreement_id, request_id, partner_id, agreement_no, agreement_type, effective_from, status, managing_unit_id) VALUES (9, 2101, 1, 'MOU-TEST', 'MOU', '2026-12-01', 'active', 1);
-- TEST 9 sau khi BGH duyệt thì được
-- EXPECT: OK
INSERT INTO core_approval (approval_id, request_id, unit_id, approver_id, decision, approved_at) VALUES (90, 2101, 4, 107, 'approved', '2026-12-05');
INSERT INTO ia_agreement (agreement_id, request_id, partner_id, agreement_no, agreement_type, effective_from, status, managing_unit_id) VALUES (9, 2101, 1, 'MOU-TEST', 'MOU', '2026-12-01', 'active', 1);
-- TEST 10 bước duyệt cuối cùng là 'rejected' thì không được lên trạng thái có hiệu lực
-- EXPECT: FAIL da duoc duyet
INSERT INTO fact_request (request_id, person_id, unit_id, type, status, opened_at) VALUES (2102, 106, 1, 'ia_agreement', 'submitted', '2026-12-01');
INSERT INTO core_approval (approval_id, request_id, unit_id, approver_id, decision, approved_at) VALUES (93, 2102, 4, 107, 'approved', '2026-12-05'), (94, 2102, 4, 107, 'rejected', '2026-12-06');
INSERT INTO ia_agreement (agreement_id, request_id, partner_id, agreement_no, agreement_type, effective_from, status, managing_unit_id) VALUES (10, 2102, 1, 'MOU-TEST2', 'MOU', '2026-12-01', 'active', 1);
-- TEST 11 dự án chưa duyệt không được 'submitted'
-- EXPECT: FAIL duoc duyet
UPDATE ia_project SET status = 'submitted' WHERE project_id = 3;
-- TEST 12 dự án đang tìm kiếm có thể không có ngày
-- EXPECT: OK
INSERT INTO fact_request (request_id, person_id, unit_id, type, status, opened_at) VALUES (2201, 106, 1, 'ia_project', 'submitted', '2026-12-02');
INSERT INTO ia_project (project_id, request_id, project_code, title, lead_unit_id, manager_id, status) VALUES (9, 2201, 'PRJ-X', 'Tim kiem', 1, 103, 'prospecting');
-- TEST 13 dự án 'active' phải có ngày
-- EXPECT: FAIL CHECK
INSERT INTO core_approval (approval_id, request_id, unit_id, approver_id, decision, approved_at) VALUES (92, 2201, 4, 107, 'approved', '2026-12-05');
UPDATE ia_project SET status = 'active' WHERE project_id = 9;
-- TEST 14 đoàn chưa duyệt không được 'approved'
-- EXPECT: FAIL quyet dinh duyet
INSERT INTO fact_request (request_id, person_id, unit_id, term, type, status, opened_at) VALUES (2301, 106, 1, '20262', 'ia_delegation', 'submitted', '2026-12-02');
INSERT INTO ia_delegation (delegation_id, request_id, direction, title, host_unit_id, term, start_date, end_date, status) VALUES (9, 2301, 'outbound', 'T', 1, '20262', '2026-12-10', '2026-12-12', 'approved');
-- TEST 15 hội thảo chưa duyệt không được 'held'
-- EXPECT: FAIL ke hoach da duoc duyet
INSERT INTO fact_request (request_id, person_id, unit_id, term, type, status, opened_at) VALUES (2401, 106, 1, '20262', 'ia_conference', 'submitted', '2026-12-02');
INSERT INTO ia_conference (conference_id, request_id, title, theme_content, host_unit_id, term, start_date, end_date, status) VALUES (9, 2401, 'T', 'T', 1, '20262', '2026-12-10', '2026-12-12', 'held');
-- TEST 16 gia hạn được duyệt khi chưa có xác nhận đối tác
-- EXPECT: FAIL xac nhan
INSERT INTO fact_request (request_id, person_id, unit_id, term, type, status, opened_at) VALUES (2501, 103, 1, '20262', 'ia_extension', 'approved', '2026-12-02');
INSERT INTO ia_outbound_change_req (change_id, app_id, request_id, req_type, form_code, new_end_term, partner_confirmed, commitment_signed) VALUES (9, 3, 2501, 'extension', '04-2024/CTTĐ', '20271', 0, 0);
-- TEST 17 bảng điểm do sai đối tác xác nhận
-- EXPECT: FAIL khong khop
INSERT INTO ia_transcript_verify (verify_id, transfer_request_id, app_id, partner_id, verified_by, verified_at, status) VALUES (9, 1009, 1, 2, 106, '2026-12-20', 'verified');
-- TEST 18 một người nộp hai lần cùng chương trình đặc thù
-- EXPECT: FAIL con hieu luc
INSERT INTO fact_request (request_id, person_id, unit_id, term, type, status, opened_at) VALUES (2601, 109, 1, '20262', 'ia_special_program', 'submitted', '2026-12-02');
INSERT INTO ia_special_app (sp_app_id, request_id, sp_program_id) VALUES (9, 2601, 1);
-- TEST 19 cột trùng lặp đã bị loại khỏi bảng đơn
-- EXPECT: FAIL no such column
SELECT status FROM ia_outbound_app;
-- TEST 20 MOU không thời hạn
-- EXPECT: OK
SELECT agreement_no FROM ia_agreement WHERE effective_to IS NULL;
-- TEST 21 ug_* không còn phụ thuộc ia_*
-- EXPECT: FAIL no such column
SELECT partner_id FROM ug_transfer_request;
-- TEST 22 chuyển điểm giữa hai môn không tương đương
-- EXPECT: FAIL FOREIGN KEY
INSERT INTO ug_transfer_item (item_id, request_id, course_id, equiv_id, grade) VALUES (9, 1009, 2, 1, 8.0);
-- TEST 23 người không thuộc đoàn mượn hộ chiếu cho đoàn
-- EXPECT: FAIL Ho chieu
INSERT INTO ia_passport_loan (loan_id, passport_no, delegation_id, borrowed_at) VALUES (9, 'PV-DEMO-103', 2, '2026-12-01');
-- TEST 24 một hộ chiếu có hai lượt mượn chưa trả
-- EXPECT: FAIL UNIQUE
INSERT INTO ia_passport_loan (loan_id, passport_no, delegation_id, borrowed_at) VALUES (9, 'PV-DEMO-106', 1, '2026-10-06');
-- TEST 25 ngày trả trước ngày mượn
-- EXPECT: FAIL CHECK
UPDATE ia_passport_loan SET returned_at = '2026-01-01' WHERE loan_id = 2;
-- TEST 26 trả hộ chiếu đúng ngày
-- EXPECT: OK
UPDATE ia_passport_loan SET returned_at = '2026-10-20' WHERE loan_id = 2;
-- TEST 27 trạng thái ở ug_transfer_request không được lệch fact_request
-- EXPECT: FAIL khong khop fact_request
UPDATE ug_transfer_request SET status = 'XYZ';
