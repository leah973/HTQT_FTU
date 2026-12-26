-- Q0 (Kiểm tra kết nối liên hệ thống): Gom 3 mã Edusoft/HRM/AIS về cùng 1 giảng viên
SELECT
    p.person_id,
    p.full_name,
    MAX(CASE WHEN ci.system_name = 'Edusoft' THEN ci.external_code END) AS edusoft_code,
    MAX(CASE WHEN ci.system_name = 'HRM' THEN ci.external_code END) AS hrm_code,
    MAX(CASE WHEN ci.system_name = 'AIS' THEN ci.external_code END) AS ais_code
FROM core_person p
JOIN core_identifier ci ON ci.person_id = p.person_id
GROUP BY p.person_id, p.full_name
HAVING COUNT(DISTINCT ci.system_name) >= 2;
-- Q1 (N1): Đối tác và thỏa thuận MOU/MOA còn hiệu lực TÍNH THEO NGÀY (hôm nay 2026-12-25), gồm MOU không thời hạn
SELECT
    p.name AS partner_name,
    p.country,
    a.agreement_no,
    a.agreement_type,
    a.exchange_quota,
    u.unit_name AS managing_unit,
    a.effective_to,
    CAST(julianday(a.effective_to) - julianday('2026-12-25') AS INTEGER) AS days_remaining -- NULL = không thời hạn
FROM ia_agreement a
JOIN ia_partner p ON p.partner_id = a.partner_id
LEFT JOIN core_unit u ON u.unit_id = a.managing_unit_id
WHERE a.status = 'active'
  AND '2026-12-25' BETWEEN a.effective_from AND COALESCE(a.effective_to, '9999-12-31')
ORDER BY COALESCE(a.effective_to, '9999-12-31');
-- Q2 (N2): Theo dõi dự án hợp tác quốc tế (COUNT DISTINCT tránh nhân bản dòng khi nối 2 bảng con)
SELECT
    p.project_code,
    p.title,
    u.unit_name AS lead_unit,
    mgr.full_name AS project_manager,
    p.budget_amount,
    p.currency,
    COUNT(DISTINCT pp.partner_id) AS partner_count,
    COUNT(DISTINCT CASE WHEN m.status = 'done' THEN m.milestone_id END) AS done_milestones,
    COUNT(DISTINCT m.milestone_id) AS total_milestones
FROM ia_project p
JOIN core_unit u ON u.unit_id = p.lead_unit_id
JOIN core_person mgr ON mgr.person_id = p.manager_id
LEFT JOIN ia_project_partner pp ON pp.project_id = p.project_id
LEFT JOIN ia_project_milestone m ON m.project_id = p.project_id
GROUP BY p.project_id, p.project_code, p.title, u.unit_name, mgr.full_name, p.budget_amount, p.currency;
-- Q3 (N3): Xét chọn Outbound (người học & giảng viên) kèm điểm quy đổi động & biểu mẫu phát sinh
SELECT
    r.app_id,
    pe.full_name,
    r.participant_type,
    r.term,
    r.gpa_4,
    r.priority_bonus,
    r.effective_score,
    pa.name AS matched_partner,
    op.pref_order,
    r.status AS app_status,
    cr.form_code AS follow_up_form,
    cr.new_end_term,
    fr.status AS central_request_status
FROM vw_ia_outbound_ranking r
JOIN core_person pe ON pe.person_id = r.person_id
JOIN fact_request fr ON fr.request_id = r.request_id
LEFT JOIN ia_outbound_preference op ON op.app_id = r.app_id AND op.selection_status = 'matched'
LEFT JOIN ia_exchange_program ep ON ep.program_id = op.program_id
LEFT JOIN ia_partner pa ON pa.partner_id = ep.partner_id
LEFT JOIN ia_outbound_change_req cr ON cr.app_id = r.app_id
ORDER BY r.term, r.effective_score DESC;
-- Q4 (N4): Truy vết liên phòng ban cho công nhận học phần & chuyển điểm
-- (đối tác lấy qua ia_transcript_verify; môn đối tác lấy từ danh mục tương đương của P. QLĐT)
SELECT
    tv.verify_id,
    tr.request_id AS transfer_request_id,
    sv.full_name AS student_name,
    p.name AS partner_university,
    eq.partner_course_name AS partner_course,
    c_tgt.name AS ftu_course,
    ti.grade AS converted_grade,
    eq.decision_no AS equivalence_decision,
    cv.full_name AS verified_by,
    tv.status AS verify_status,
    fr.status AS central_request_status
FROM ia_transcript_verify tv
JOIN ug_transfer_request tr ON tr.request_id = tv.transfer_request_id
JOIN fact_request fr ON fr.request_id = tr.request_id
JOIN ug_transfer_item ti ON ti.request_id = tr.request_id
JOIN ug_course_equivalence eq ON eq.equiv_id = ti.equiv_id
JOIN ug_course c_tgt ON c_tgt.course_id = ti.course_id
JOIN ia_partner p ON p.partner_id = tv.partner_id
JOIN core_person sv ON sv.person_id = tr.person_id
JOIN core_person cv ON cv.person_id = tv.verified_by
ORDER BY tr.request_id, ti.item_id;
-- Q5 (N5): Bảng điểm quy đổi động của sinh viên quốc tế (Inbound)
SELECT
    t.inbound_id,
    pe.full_name AS intl_student,
    pa.name AS home_university,
    c.name AS ftu_course,
    t.term,
    t.score_10,
    t.letter_grade,
    t.gpa_4
FROM vw_ia_inbound_transcript t
JOIN ia_inbound_app ia ON ia.inbound_id = t.inbound_id
JOIN core_person pe ON pe.person_id = t.person_id
LEFT JOIN ia_partner pa ON pa.partner_id = ia.home_partner_id
JOIN ug_course c ON c.course_id = t.course_id
ORDER BY t.inbound_id, c.course_id;
-- Q6 (N6): Hồ sơ chương trình chuyển tiếp, ngắn hạn, thực tập...
SELECT
    sp.program_type,
    sp.title,
    pa.name AS partner_name,
    pe.full_name AS applicant_name,
    fr.opened_at AS submitted_at,
    fr.status AS application_status
FROM ia_special_app sa
JOIN ia_special_program sp ON sp.sp_program_id = sa.sp_program_id
JOIN ia_partner pa ON pa.partner_id = sp.partner_id
JOIN fact_request fr ON fr.request_id = sa.request_id
JOIN core_person pe ON pe.person_id = fr.person_id
ORDER BY sp.term, fr.opened_at;
-- Q7 (N7): Quản lý đoàn ra – đoàn vào kèm danh sách thành viên
SELECT
    d.delegation_id,
    d.direction,
    d.title,
    pa.name AS partner_name,
    u.unit_name AS host_unit,
    d.start_date,
    d.end_date,
    d.security_status,
    d.status,
    GROUP_CONCAT(pe.full_name || ' (' || dm.role || ')', '; ') AS members
FROM ia_delegation d
LEFT JOIN ia_partner pa ON pa.partner_id = d.partner_id
JOIN core_unit u ON u.unit_id = d.host_unit_id
LEFT JOIN ia_delegation_member dm ON dm.delegation_id = d.delegation_id
LEFT JOIN core_person pe ON pe.person_id = dm.person_id
GROUP BY d.delegation_id, d.direction, d.title, pa.name, u.unit_name,
         d.start_date, d.end_date, d.security_status, d.status
ORDER BY d.start_date;
-- Q8a (N8): Báo cáo kế hoạch tổ chức hội thảo gửi các đơn vị chủ quản (nội dung + khách mời)
SELECT
    c.conference_id,
    c.event_type,
    c.title,
    c.theme_content AS noi_dung_hoi_thao,
    COALESCE(u.unit_name, r.governing_agency_name) AS don_vi_chu_quan,
    r.includes_guest_list,
    CASE WHEN r.includes_guest_list = 1 THEN GROUP_CONCAT(
        p.full_name || ' (' || g.guest_role ||
        COALESCE(', ' || pa.name, '') || ')',
        '; '
    ) END AS danh_sach_khach_moi,
    r.submitted_at,
    rf.status AS approval_status
FROM ia_conference c
JOIN ia_conference_report r ON r.conference_id = c.conference_id
JOIN fact_request rf ON rf.request_id = r.request_id
LEFT JOIN core_unit u ON u.unit_id = r.governing_unit_id
LEFT JOIN ia_conference_guest g ON g.conference_id = c.conference_id
LEFT JOIN core_person p ON p.person_id = g.person_id
LEFT JOIN ia_partner pa ON pa.partner_id = g.partner_id
GROUP BY c.conference_id, c.event_type, c.title, c.theme_content,
         r.report_id, u.unit_name, r.governing_agency_name,
         r.includes_guest_list, r.submitted_at, rf.status
ORDER BY c.conference_id, r.report_id;
-- Q8b (N8): Phân công biên, phiên dịch cho hội thảo và đoàn
SELECT
    it.task_id,
    COALESCE(c.title, d.title) AS attached_event,
    pe.full_name AS translator_name,
    it.task_type,
    it.language_pair,
    it.task_date,
    it.fee_amount,
    it.status
FROM ia_interpretation_task it
JOIN core_person pe ON pe.person_id = it.translator_id
LEFT JOIN ia_conference c ON c.conference_id = it.conference_id
LEFT JOIN ia_delegation d ON d.delegation_id = it.delegation_id
ORDER BY it.task_date;
-- Q10 (N1, N2, N7, N8 <-> trung tâm): mỗi nghiệp vụ gắn một dòng fact_request và lịch sử duyệt core_approval
SELECT 'N1' AS nghiep_vu, a.agreement_no AS ma, f.status AS request_status, ap.decision, pe.full_name AS nguoi_duyet, ap.approved_at
FROM ia_agreement a
JOIN fact_request f ON f.request_id = a.request_id
LEFT JOIN core_approval ap ON ap.request_id = f.request_id
LEFT JOIN core_person pe ON pe.person_id = ap.approver_id
UNION ALL
SELECT 'N2', p.project_code, f.status, ap.decision, pe.full_name, ap.approved_at
FROM ia_project p
JOIN fact_request f ON f.request_id = p.request_id
LEFT JOIN core_approval ap ON ap.request_id = f.request_id
LEFT JOIN core_person pe ON pe.person_id = ap.approver_id
UNION ALL
SELECT 'N7', 'DOAN-' || d.delegation_id, f.status, ap.decision, pe.full_name, ap.approved_at
FROM ia_delegation d
JOIN fact_request f ON f.request_id = d.request_id
LEFT JOIN core_approval ap ON ap.request_id = f.request_id
LEFT JOIN core_person pe ON pe.person_id = ap.approver_id
UNION ALL
SELECT 'N8', 'HT-' || c.conference_id, f.status, ap.decision, pe.full_name, ap.approved_at
FROM ia_conference c
JOIN fact_request f ON f.request_id = c.request_id
LEFT JOIN core_approval ap ON ap.request_id = f.request_id
LEFT JOIN core_person pe ON pe.person_id = ap.approver_id
ORDER BY nghiep_vu, ma;
-- Q11 (đối soát): các quy tắc liên bảng bị vi phạm. Kết quả mong đợi: 1 dòng (MOU-OXFORD-2021-01 đã hết hạn nhưng status vẫn 'active')
SELECT rule, ref_id, detail FROM vw_ia_rule_audit ORDER BY rule, ref_id;
-- Kiểm tra bảng trung tâm fact_request gom chung đơn từ nhiều phòng
SELECT u.unit_name, fr.type, COUNT(*) AS request_count
FROM fact_request fr
JOIN core_unit u ON u.unit_id = fr.unit_id
GROUP BY u.unit_name, fr.type
ORDER BY u.unit_name, fr.type;
