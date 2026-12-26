PRAGMA foreign_keys = ON;
-- 1. Thêm bảng mới: nhật ký báo cáo đối ngoại (an toàn - không chạm bảng/truy vấn cũ)
CREATE TABLE ia_report_log (
    report_log_id INTEGER PRIMARY KEY,
    report_code TEXT NOT NULL UNIQUE,
    report_type TEXT NOT NULL
                       CHECK (report_type IN ('term_summary', 'annual_summary', 'partner_review', 'ad_hoc')),
    title TEXT NOT NULL,
    period_term TEXT NOT NULL REFERENCES core_term(term),
    created_by INTEGER NOT NULL REFERENCES core_person(person_id),
    recipient_unit_id INTEGER REFERENCES core_unit(unit_id),
    generated_at TEXT NOT NULL,
    file_url TEXT,
    status TEXT NOT NULL DEFAULT 'draft'
                       CHECK (status IN ('draft', 'issued', 'archived'))
);
CREATE INDEX ix_ia_report_log_term ON ia_report_log(period_term);
CREATE INDEX ix_ia_report_log_creator ON ia_report_log(created_by);
CREATE INDEX ix_ia_report_log_recipient ON ia_report_log(recipient_unit_id);
-- 2. Bảng nối n-n: một báo cáo kế hoạch hội thảo (N8) có thể nằm trong nhiều kỳ phát hành (N9)
CREATE TABLE ia_report_log_item (
    report_log_id INTEGER NOT NULL REFERENCES ia_report_log(report_log_id),
    report_id INTEGER NOT NULL REFERENCES ia_conference_report(report_id),
    PRIMARY KEY (report_log_id, report_id)
);
CREATE INDEX ix_ia_report_log_item_report ON ia_report_log_item(report_id);
-- 3. Tạo VIEW tổng hợp số liệu động từ N1–N8 (đọc kỳ, trạng thái, người nộp từ fact_request)
-- Lưu ý: 3 cột theo năm (*_in_year) tính trên t.year nên KHÔNG cộng gộp giữa các kỳ cùng năm
CREATE VIEW vw_ia_foreign_affairs_stats AS
SELECT
    t.term,
    t.year,
    (SELECT COUNT(*) FROM ia_agreement a
     WHERE a.signed_date IS NOT NULL
       AND CAST(substr(a.signed_date, 1, 4) AS INTEGER) = t.year) AS agreements_signed_in_year,
    (SELECT COUNT(*) FROM ia_agreement a
     WHERE a.status = 'active'
       AND CAST(substr(a.effective_from, 1, 4) AS INTEGER) <= t.year
       AND CAST(substr(COALESCE(a.effective_to, '9999-12-31'), 1, 4) AS INTEGER) >= t.year) AS agreements_active_in_year,
    (SELECT COUNT(*) FROM ia_project p
     WHERE p.status NOT IN ('cancelled', 'rejected')
       AND p.start_date IS NOT NULL AND p.end_date IS NOT NULL
       AND CAST(substr(p.start_date, 1, 4) AS INTEGER) <= t.year
       AND CAST(substr(p.end_date, 1, 4) AS INTEGER) >= t.year) AS projects_in_year,
    (SELECT COUNT(*) FROM ia_outbound_app o
     JOIN fact_request f ON f.request_id = o.request_id
     WHERE f.term = t.term AND o.participant_type = 'student'
       AND f.status IN ('selected', 'nominated', 'accepted', 'extended', 'returned')) AS outbound_students,
    (SELECT COUNT(*) FROM ia_outbound_app o
     JOIN fact_request f ON f.request_id = o.request_id
     WHERE f.term = t.term AND o.participant_type = 'lecturer'
       AND f.status IN ('selected', 'nominated', 'accepted', 'extended', 'returned')) AS outbound_lecturers,
    (SELECT COUNT(*) FROM ia_inbound_app i
     JOIN fact_request f ON f.request_id = i.request_id
     WHERE f.term = t.term
       AND f.status IN ('accepted', 'enrolled', 'completed')) AS inbound_students,
    (SELECT COUNT(*) FROM ia_special_app sa
     JOIN ia_special_program sp ON sp.sp_program_id = sa.sp_program_id
     JOIN fact_request f ON f.request_id = sa.request_id
     WHERE sp.term = t.term
       AND f.status IN ('selected', 'accepted')) AS special_participants,
    (SELECT COUNT(*) FROM ia_delegation d
     WHERE d.term = t.term AND d.status <> 'cancelled') AS delegations,
    (SELECT COUNT(*) FROM ia_conference c
     WHERE c.term = t.term AND c.status <> 'cancelled') AS conferences,
    (SELECT COUNT(*) FROM ia_interpretation_task it
     LEFT JOIN ia_conference c ON c.conference_id = it.conference_id
     LEFT JOIN ia_delegation d ON d.delegation_id = it.delegation_id
     WHERE COALESCE(c.term, d.term) = t.term
       AND it.status <> 'cancelled') AS interpretation_tasks
FROM core_term t;
-- 4. Dữ liệu mẫu thử nghiệm cho N9
INSERT INTO ia_report_log (report_log_id, report_code, report_type, title, period_term, created_by, recipient_unit_id, generated_at, file_url, status) VALUES
    (1, 'BC-HTPTQT-20261-01', 'term_summary', 'Báo cáo thống kê đối ngoại HK1 năm học 2026-2027', '20261', 106, 4, '2026-12-24', 'https://internal.ftu.example/reports/ia-20261.pdf', 'issued'),
    (2, 'BC-HTPTQT-20262-01', 'ad_hoc', 'Báo cáo tổng hợp kế hoạch hội nghị quốc tế HK2 2026-2027', '20262', 106, 4, '2026-12-25', 'https://internal.ftu.example/reports/ia-20262-conf.pdf', 'draft');
INSERT INTO ia_report_log_item (report_log_id, report_id) VALUES (2, 1);
-- 5. Q9a (N9): Báo cáo tổng hợp số liệu đối ngoại theo kỳ học kèm trạng thái phát hành
SELECT
    s.term,
    s.year,
    s.agreements_signed_in_year,
    s.agreements_active_in_year,
    s.projects_in_year,
    s.outbound_students,
    s.outbound_lecturers,
    s.inbound_students,
    s.special_participants,
    s.delegations,
    s.conferences,
    s.interpretation_tasks,
    COUNT(CASE WHEN rl.status = 'issued' THEN 1 END) AS issued_reports,
    COUNT(CASE WHEN rl.status = 'draft' THEN 1 END) AS draft_reports
FROM vw_ia_foreign_affairs_stats s
LEFT JOIN ia_report_log rl ON rl.period_term = s.term
GROUP BY s.term, s.year, s.agreements_signed_in_year, s.agreements_active_in_year,
         s.projects_in_year, s.outbound_students, s.outbound_lecturers,
         s.inbound_students, s.special_participants, s.delegations,
         s.conferences, s.interpretation_tasks
ORDER BY s.term;
-- 6. Q9b (N9 <-> N8): Truy vết các báo cáo kế hoạch hội thảo đã được đưa vào nhật ký báo cáo đối ngoại
SELECT
    rl.report_code,
    rl.title AS summary_report_title,
    rl.period_term,
    rl.status AS log_status,
    c.title AS conference_title,
    COALESCE(u.unit_name, cr.governing_agency_name) AS governing_unit,
    rf.status AS plan_approval_status,
    pe.full_name AS created_by_name
FROM ia_report_log rl
JOIN core_person pe ON pe.person_id = rl.created_by
LEFT JOIN ia_report_log_item li ON li.report_log_id = rl.report_log_id
LEFT JOIN ia_conference_report cr ON cr.report_id = li.report_id
LEFT JOIN fact_request rf ON rf.request_id = cr.request_id
LEFT JOIN ia_conference c ON c.conference_id = cr.conference_id
LEFT JOIN core_unit u ON u.unit_id = cr.governing_unit_id
ORDER BY rl.period_term, rl.report_log_id;
