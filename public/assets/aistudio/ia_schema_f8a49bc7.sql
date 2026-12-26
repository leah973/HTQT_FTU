PRAGMA foreign_keys = ON;
-- ==========================================================
-- N1: ĐỐI TÁC & THỎA THUẬN HỢP TÁC (MOU/MOA)
-- ==========================================================
CREATE TABLE ia_partner (
    partner_id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    country TEXT NOT NULL,
    partner_type TEXT NOT NULL DEFAULT 'university'
                   CHECK (partner_type IN ('university', 'organization', 'company', 'government')),
    contact_email TEXT,
    website TEXT,
    status TEXT NOT NULL DEFAULT 'active'
                   CHECK (status IN ('active', 'inactive'))
);
CREATE TABLE ia_agreement (
    agreement_id INTEGER PRIMARY KEY,
    request_id INTEGER NOT NULL UNIQUE REFERENCES fact_request(request_id), -- đơn đề xuất ký (type 'ia_agreement'), duyệt qua core_approval
    partner_id INTEGER NOT NULL REFERENCES ia_partner(partner_id),
    agreement_no TEXT NOT NULL UNIQUE,
    agreement_type TEXT NOT NULL CHECK (agreement_type IN ('MOU', 'MOA', 'ADDENDUM')),
    scope TEXT,
    signed_date TEXT,
    effective_from TEXT NOT NULL,
    effective_to TEXT, -- NULL = thỏa thuận không thời hạn
    exchange_quota INTEGER NOT NULL DEFAULT 0 CHECK (exchange_quota >= 0),
    status TEXT NOT NULL DEFAULT 'active'
                      CHECK (status IN ('draft', 'active', 'expired', 'terminated')),
    managing_unit_id INTEGER REFERENCES core_unit(unit_id),
    CHECK (effective_to IS NULL OR effective_to >= effective_from)
);
-- ==========================================================
-- N2: DỰ ÁN HỢP TÁC QUỐC TẾ
-- ==========================================================
CREATE TABLE ia_project (
    project_id INTEGER PRIMARY KEY,
    request_id INTEGER NOT NULL UNIQUE REFERENCES fact_request(request_id), -- type 'ia_project'
    project_code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    sponsor_partner_id INTEGER REFERENCES ia_partner(partner_id),
    lead_unit_id INTEGER NOT NULL REFERENCES core_unit(unit_id),
    manager_id INTEGER NOT NULL REFERENCES core_person(person_id),
    start_date TEXT, -- chưa có khi còn đang tìm kiếm / soạn đề xuất
    end_date TEXT,
    budget_amount REAL NOT NULL DEFAULT 0 CHECK (budget_amount >= 0),
    currency TEXT NOT NULL DEFAULT 'VND',
    -- vòng đời dự án từ tìm kiếm nguồn tài trợ (nhiệm vụ mới của phòng) đến hoàn thành
    status TEXT NOT NULL DEFAULT 'prospecting'
                        CHECK (status IN ('prospecting', 'proposed', 'submitted', 'awarded',
                                          'active', 'completed', 'rejected', 'cancelled')),
    CHECK (start_date IS NULL OR end_date IS NULL OR end_date >= start_date),
    CHECK (status NOT IN ('active', 'completed') OR (start_date IS NOT NULL AND end_date IS NOT NULL))
);
CREATE TABLE ia_project_partner (
    project_id INTEGER NOT NULL REFERENCES ia_project(project_id),
    partner_id INTEGER NOT NULL REFERENCES ia_partner(partner_id),
    role TEXT NOT NULL,
    PRIMARY KEY (project_id, partner_id)
);
CREATE TABLE ia_project_milestone (
    milestone_id INTEGER PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES ia_project(project_id),
    title TEXT NOT NULL,
    due_date TEXT NOT NULL,
    completed_at TEXT,
    status TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'in_progress', 'done', 'overdue'))
);
-- ==========================================================
-- N3 & N5: CHƯƠNG TRÌNH TRAO ĐỔI (DÙNG CHUNG CHỈ TIÊU)
-- ==========================================================
CREATE TABLE ia_exchange_program (
    program_id INTEGER PRIMARY KEY,
    partner_id INTEGER NOT NULL REFERENCES ia_partner(partner_id),
    agreement_id INTEGER REFERENCES ia_agreement(agreement_id),
    term TEXT NOT NULL REFERENCES core_term(term),
    direction TEXT NOT NULL CHECK (direction IN ('outbound', 'inbound')),
    quota INTEGER NOT NULL CHECK (quota >= 0),
    min_gpa REAL CHECK (min_gpa BETWEEN 0 AND 4.0),
    lang_requirement TEXT,
    app_deadline TEXT,
    status TEXT NOT NULL DEFAULT 'open'
                      CHECK (status IN ('open', 'closed', 'cancelled'))
);
-- ==========================================================
-- N3: TRAO ĐỔI ĐI (OUTBOUND - NGƯỜI HỌC & GIẢNG VIÊN)
-- ==========================================================
CREATE TABLE ia_outbound_app (
    app_id INTEGER PRIMARY KEY,
    -- Người nộp, kỳ, trạng thái xử lý: CHỈ lưu ở fact_request (một bảng gốc), lấy qua request_id.
    request_id INTEGER NOT NULL UNIQUE REFERENCES fact_request(request_id),
    participant_type TEXT NOT NULL DEFAULT 'student'
                       CHECK (participant_type IN ('student', 'lecturer')),
    gpa_4 REAL CHECK (gpa_4 BETWEEN 0 AND 4.0),
    lang_score TEXT,
    priority_bonus REAL NOT NULL DEFAULT 0 CHECK (priority_bonus >= 0),
    commitment_signed INTEGER NOT NULL DEFAULT 0 CHECK (commitment_signed IN (0, 1)), -- Mẫu 02-2024/CTTĐ
    decision_no TEXT,
    CHECK (participant_type <> 'student' OR gpa_4 IS NOT NULL)
);
CREATE TABLE ia_outbound_preference (
    app_id INTEGER NOT NULL REFERENCES ia_outbound_app(app_id),
    pref_order INTEGER NOT NULL CHECK (pref_order BETWEEN 1 AND 3),
    program_id INTEGER NOT NULL REFERENCES ia_exchange_program(program_id),
    selection_status TEXT NOT NULL DEFAULT 'pending'
                      CHECK (selection_status IN ('pending', 'matched', 'waitlisted', 'rejected')),
    PRIMARY KEY (app_id, pref_order),
    UNIQUE (app_id, program_id)
);
-- Mẫu 09-2024/CTTĐ (Thỏa thuận học tập)
CREATE TABLE ia_learning_agreement (
    la_id INTEGER PRIMARY KEY,
    app_id INTEGER NOT NULL REFERENCES ia_outbound_app(app_id),
    partner_course_code TEXT NOT NULL,
    partner_course_name TEXT NOT NULL,
    partner_credits REAL NOT NULL CHECK (partner_credits > 0),
    ftu_course_id INTEGER REFERENCES ug_course(course_id),
    approval_status TEXT NOT NULL DEFAULT 'pending'
                         CHECK (approval_status IN ('pending', 'approved', 'rejected'))
);
-- Mẫu 03 (tiếp nhận), 04+05 (gia hạn), 06 (hủy)
CREATE TABLE ia_outbound_change_req (
    change_id INTEGER PRIMARY KEY,
    app_id INTEGER NOT NULL REFERENCES ia_outbound_app(app_id),
    request_id INTEGER NOT NULL UNIQUE REFERENCES fact_request(request_id), -- trạng thái xử lý ở fact_request
    req_type TEXT NOT NULL CHECK (req_type IN ('return', 'extension', 'cancellation')),
    form_code TEXT NOT NULL,
    new_end_term TEXT REFERENCES core_term(term),
    partner_confirmed INTEGER NOT NULL DEFAULT 0 CHECK (partner_confirmed IN (0, 1)),
    commitment_signed INTEGER NOT NULL DEFAULT 0 CHECK (commitment_signed IN (0, 1)), -- Mẫu 05-2024/CTTĐ
    reason TEXT,
    decision_no TEXT,
    CHECK (
        (req_type = 'return' AND form_code = '03-2024/CTTĐ')
        OR (req_type = 'extension' AND form_code = '04-2024/CTTĐ')
        OR (req_type = 'cancellation' AND form_code = '06-2024/CTTĐ')
    ),
    CHECK (req_type <> 'extension' OR new_end_term IS NOT NULL)
);
-- ==========================================================
-- N4: XÁC NHẬN BẢNG ĐIỂM ĐỐI TÁC (NỐI SANG P. QLĐT)
-- ==========================================================
CREATE TABLE ia_transcript_verify (
    verify_id INTEGER PRIMARY KEY,
    transfer_request_id INTEGER NOT NULL REFERENCES ug_transfer_request(request_id),
    app_id INTEGER REFERENCES ia_outbound_app(app_id),
    partner_id INTEGER NOT NULL REFERENCES ia_partner(partner_id),
    verified_by INTEGER NOT NULL REFERENCES core_person(person_id),
    verified_at TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'verified', 'mismatch'))
);
-- ==========================================================
-- N5: TIẾP NHẬN & QUẢN LÝ SINH VIÊN QUỐC TẾ (INBOUND)
-- ==========================================================
CREATE TABLE ia_inbound_app (
    inbound_id INTEGER PRIMARY KEY,
    request_id INTEGER NOT NULL UNIQUE REFERENCES fact_request(request_id), -- người nộp, kỳ, trạng thái: ở fact_request
    program_id INTEGER REFERENCES ia_exchange_program(program_id),
    home_partner_id INTEGER REFERENCES ia_partner(partner_id),
    study_type TEXT NOT NULL CHECK (study_type IN ('exchange', 'short_term', 'full_time')),
    loa_no TEXT,
    visa_expiry TEXT
);
CREATE TABLE ia_grade_scale (
    scale_id INTEGER PRIMARY KEY,
    min_score_10 REAL NOT NULL CHECK (min_score_10 >= 0),
    max_score_10 REAL NOT NULL CHECK (max_score_10 <= 10),
    letter_grade TEXT NOT NULL UNIQUE,
    gpa_4 REAL NOT NULL CHECK (gpa_4 BETWEEN 0 AND 4.0),
    CHECK (min_score_10 <= max_score_10)
);
CREATE TABLE ia_inbound_enrollment (
    enroll_id INTEGER PRIMARY KEY,
    inbound_id INTEGER NOT NULL REFERENCES ia_inbound_app(inbound_id),
    course_id INTEGER NOT NULL REFERENCES ug_course(course_id),
    term TEXT NOT NULL REFERENCES core_term(term),
    score_10 REAL CHECK (score_10 BETWEEN 0 AND 10),
    UNIQUE (inbound_id, course_id, term)
);
-- ==========================================================
-- N6: CHƯƠNG TRÌNH CHUYỂN TIẾP, NGẮN HẠN, THỰC TẬP...
-- ==========================================================
CREATE TABLE ia_special_program (
    sp_program_id INTEGER PRIMARY KEY,
    partner_id INTEGER NOT NULL REFERENCES ia_partner(partner_id),
    agreement_id INTEGER REFERENCES ia_agreement(agreement_id),
    program_type TEXT NOT NULL CHECK (program_type IN ('transfer', 'short_term', 'internship', 'dual_degree')),
    title TEXT NOT NULL,
    term TEXT NOT NULL REFERENCES core_term(term),
    quota INTEGER CHECK (quota >= 0),
    app_deadline TEXT,
    status TEXT NOT NULL DEFAULT 'open'
                   CHECK (status IN ('open', 'closed', 'cancelled'))
);
CREATE TABLE ia_special_app (
    sp_app_id INTEGER PRIMARY KEY,
    request_id INTEGER NOT NULL UNIQUE REFERENCES fact_request(request_id), -- người nộp, ngày nộp (opened_at), trạng thái: ở fact_request
    sp_program_id INTEGER NOT NULL REFERENCES ia_special_program(sp_program_id)
);
-- ==========================================================
-- N7: ĐOÀN RA – ĐOÀN VÀO
-- ==========================================================
CREATE TABLE ia_delegation (
    delegation_id INTEGER PRIMARY KEY,
    request_id INTEGER NOT NULL UNIQUE REFERENCES fact_request(request_id), -- type 'ia_delegation'
    direction TEXT NOT NULL CHECK (direction IN ('outbound', 'inbound')),
    title TEXT NOT NULL,
    partner_id INTEGER REFERENCES ia_partner(partner_id),
    host_unit_id INTEGER NOT NULL REFERENCES core_unit(unit_id),
    term TEXT NOT NULL REFERENCES core_term(term),
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    purpose TEXT,
    decision_no TEXT,
    security_status TEXT NOT NULL DEFAULT 'pending'
                     CHECK (security_status IN ('pending', 'cleared', 'flagged')),
    status TEXT NOT NULL DEFAULT 'planned'
                     CHECK (status IN ('planned', 'approved', 'completed', 'cancelled')),
    CHECK (end_date >= start_date)
);
CREATE TABLE ia_delegation_member (
    delegation_id INTEGER NOT NULL REFERENCES ia_delegation(delegation_id),
    person_id INTEGER NOT NULL REFERENCES core_person(person_id),
    role TEXT NOT NULL,
    passport_no TEXT,
    PRIMARY KEY (delegation_id, person_id)
);
-- ==========================================================
-- N8: HỘI NGHỊ/HỘI THẢO QUỐC TẾ, BIÊN/PHIÊN DỊCH & BÁO CÁO
-- ==========================================================
CREATE TABLE ia_conference (
    conference_id INTEGER PRIMARY KEY,
    request_id INTEGER NOT NULL UNIQUE REFERENCES fact_request(request_id), -- type 'ia_conference'
    event_type TEXT NOT NULL DEFAULT 'workshop'
                   CHECK (event_type IN ('conference', 'workshop', 'seminar')),
    title TEXT NOT NULL,
    theme_content TEXT NOT NULL,
    host_unit_id INTEGER NOT NULL REFERENCES core_unit(unit_id),
    term TEXT NOT NULL REFERENCES core_term(term),
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    venue TEXT,
    status TEXT NOT NULL DEFAULT 'planning'
                   CHECK (status IN ('planning', 'reported', 'approved', 'held', 'cancelled')),
    CHECK (end_date >= start_date)
);
CREATE TABLE ia_conference_guest (
    conference_id INTEGER NOT NULL REFERENCES ia_conference(conference_id),
    person_id INTEGER NOT NULL REFERENCES core_person(person_id),
    partner_id INTEGER REFERENCES ia_partner(partner_id),
    guest_role TEXT NOT NULL CHECK (guest_role IN ('keynote', 'speaker', 'guest', 'organizer')),
    invitation_status TEXT NOT NULL DEFAULT 'invited'
                       CHECK (invitation_status IN ('invited', 'confirmed', 'declined', 'attended')),
    PRIMARY KEY (conference_id, person_id)
);
CREATE TABLE ia_interpretation_task (
    task_id INTEGER PRIMARY KEY,
    conference_id INTEGER REFERENCES ia_conference(conference_id),
    delegation_id INTEGER REFERENCES ia_delegation(delegation_id),
    translator_id INTEGER NOT NULL REFERENCES core_person(person_id),
    task_type TEXT NOT NULL CHECK (task_type IN ('translation', 'interpretation')),
    language_pair TEXT NOT NULL,
    task_date TEXT NOT NULL,
    fee_amount REAL CHECK (fee_amount >= 0),
    status TEXT NOT NULL DEFAULT 'assigned'
                   CHECK (status IN ('assigned', 'completed', 'cancelled')),
    CHECK (conference_id IS NOT NULL OR delegation_id IS NOT NULL)
);
CREATE TABLE ia_conference_report (
    report_id INTEGER PRIMARY KEY,
    request_id INTEGER NOT NULL UNIQUE REFERENCES fact_request(request_id), -- type 'ia_conference_report'; trạng thái duyệt ở fact_request
    conference_id INTEGER NOT NULL REFERENCES ia_conference(conference_id),
    governing_unit_id INTEGER REFERENCES core_unit(unit_id),
    governing_agency_name TEXT,
    report_note TEXT,
    includes_guest_list INTEGER NOT NULL DEFAULT 1 CHECK (includes_guest_list IN (0, 1)),
    submitted_at TEXT,
    CHECK (governing_unit_id IS NOT NULL OR governing_agency_name IS NOT NULL)
);
-- ==========================================================
-- Danh mục trạng thái hợp lệ của từng loại đơn ia_* trong fact_request.
-- fact_request là bảng dùng chung nên không thể CHECK trực tiếp; các trigger bên dưới
-- và view vw_ia_rule_audit đối chiếu với danh mục này.
-- ==========================================================
CREATE TABLE ia_request_status (
    type TEXT NOT NULL,
    status TEXT NOT NULL,
    PRIMARY KEY (type, status)
);
INSERT INTO ia_request_status (type, status) VALUES
    ('ia_agreement', 'submitted'), ('ia_agreement', 'in_review'), ('ia_agreement', 'approved'), ('ia_agreement', 'rejected'), ('ia_agreement', 'closed'),
    ('ia_project', 'submitted'), ('ia_project', 'in_review'), ('ia_project', 'approved'), ('ia_project', 'rejected'), ('ia_project', 'closed'),
    ('ia_delegation', 'submitted'),('ia_delegation', 'in_review'),('ia_delegation', 'approved'),('ia_delegation', 'rejected'),('ia_delegation', 'closed'),
    ('ia_conference', 'submitted'), ('ia_conference', 'in_review'), ('ia_conference', 'approved'), ('ia_conference', 'rejected'), ('ia_conference', 'closed'),
    ('ia_conference_report', 'draft'), ('ia_conference_report', 'submitted'), ('ia_conference_report', 'approved'), ('ia_conference_report', 'revision_required'),
    ('ia_outbound', 'submitted'), ('ia_outbound', 'selected'), ('ia_outbound', 'nominated'), ('ia_outbound', 'accepted'),
    ('ia_outbound', 'extended'), ('ia_outbound', 'returned'), ('ia_outbound', 'rejected'), ('ia_outbound', 'cancelled'),
    ('ia_return', 'submitted'), ('ia_return', 'approved'), ('ia_return', 'rejected'),
    ('ia_extension', 'submitted'), ('ia_extension', 'approved'), ('ia_extension', 'rejected'),
    ('ia_cancellation', 'submitted'), ('ia_cancellation', 'approved'), ('ia_cancellation', 'rejected'),
    ('ia_inbound', 'applied'), ('ia_inbound', 'accepted'), ('ia_inbound', 'enrolled'), ('ia_inbound', 'completed'), ('ia_inbound', 'withdrawn'),
    ('ia_special_program', 'submitted'), ('ia_special_program', 'selected'), ('ia_special_program', 'accepted'),
    ('ia_special_program', 'rejected'), ('ia_special_program', 'withdrawn');
-- ==========================================================
-- CHỈ MỤC (SQLite không tự tạo index cho FOREIGN KEY)
-- ==========================================================
CREATE INDEX ix_ia_agreement_partner ON ia_agreement(partner_id);
CREATE INDEX ix_ia_project_unit ON ia_project(lead_unit_id);
CREATE INDEX ix_ia_project_manager ON ia_project(manager_id);
CREATE INDEX ix_ia_exchange_prog_term ON ia_exchange_program(term);
CREATE INDEX ix_ia_change_req_app ON ia_outbound_change_req(app_id);
CREATE INDEX ix_ia_verify_transfer ON ia_transcript_verify(transfer_request_id);
CREATE INDEX ix_ia_special_app_prog ON ia_special_app(sp_program_id);
CREATE INDEX ix_ia_delegation_term ON ia_delegation(term);
CREATE INDEX ix_ia_conference_term ON ia_conference(term);
CREATE INDEX ix_ia_interp_translator ON ia_interpretation_task(translator_id);
CREATE INDEX ix_ia_conf_report_conf ON ia_conference_report(conference_id);
CREATE INDEX ix_ia_agreement_managing_unit_id ON ia_agreement(managing_unit_id);
CREATE INDEX ix_ia_project_sponsor_partner_id ON ia_project(sponsor_partner_id);
CREATE INDEX ix_ia_project_partner_partner_id ON ia_project_partner(partner_id);
CREATE INDEX ix_ia_project_milestone_project_id ON ia_project_milestone(project_id);
CREATE INDEX ix_ia_exchange_program_agreement_id ON ia_exchange_program(agreement_id);
CREATE INDEX ix_ia_exchange_program_partner_id ON ia_exchange_program(partner_id);
CREATE INDEX ix_ia_outbound_preference_program_id ON ia_outbound_preference(program_id);
CREATE INDEX ix_ia_learning_agreement_ftu_course_id ON ia_learning_agreement(ftu_course_id);
CREATE INDEX ix_ia_learning_agreement_app_id ON ia_learning_agreement(app_id);
CREATE INDEX ix_ia_outbound_change_req_new_end_term ON ia_outbound_change_req(new_end_term);
CREATE INDEX ix_ia_transcript_verify_verified_by ON ia_transcript_verify(verified_by);
CREATE INDEX ix_ia_transcript_verify_partner_id ON ia_transcript_verify(partner_id);
CREATE INDEX ix_ia_transcript_verify_app_id ON ia_transcript_verify(app_id);
CREATE INDEX ix_ia_inbound_app_home_partner_id ON ia_inbound_app(home_partner_id);
CREATE INDEX ix_ia_inbound_app_program_id ON ia_inbound_app(program_id);
CREATE INDEX ix_ia_inbound_enrollment_term ON ia_inbound_enrollment(term);
CREATE INDEX ix_ia_inbound_enrollment_course_id ON ia_inbound_enrollment(course_id);
CREATE INDEX ix_ia_special_program_term ON ia_special_program(term);
CREATE INDEX ix_ia_special_program_agreement_id ON ia_special_program(agreement_id);
CREATE INDEX ix_ia_special_program_partner_id ON ia_special_program(partner_id);
CREATE INDEX ix_ia_delegation_host_unit_id ON ia_delegation(host_unit_id);
CREATE INDEX ix_ia_delegation_partner_id ON ia_delegation(partner_id);
CREATE INDEX ix_ia_delegation_member_person_id ON ia_delegation_member(person_id);
CREATE INDEX ix_ia_conference_host_unit_id ON ia_conference(host_unit_id);
CREATE INDEX ix_ia_conference_guest_partner_id ON ia_conference_guest(partner_id);
CREATE INDEX ix_ia_conference_guest_person_id ON ia_conference_guest(person_id);
CREATE INDEX ix_ia_interpretation_task_delegation_id ON ia_interpretation_task(delegation_id);
CREATE INDEX ix_ia_interpretation_task_conference_id ON ia_interpretation_task(conference_id);
CREATE INDEX ix_ia_conference_report_governing_unit_id ON ia_conference_report(governing_unit_id);
-- Ràng buộc duy nhất bổ sung
CREATE UNIQUE INDEX ux_ia_pref_one_match ON ia_outbound_preference(app_id)
    WHERE selection_status = 'matched'; -- mỗi đơn chỉ trúng tuyển 1 nguyện vọng
-- (một người một chương trình: do trigger trg_ia_special_once đảm nhiệm, vì người nộp nằm ở fact_request)
-- ==========================================================
-- CÁC VIEW (đọc người nộp / kỳ / trạng thái từ fact_request, không lưu lặp)
-- ==========================================================
CREATE VIEW vw_ia_outbound_ranking AS
SELECT
    o.app_id,
    o.request_id,
    f.person_id,
    o.participant_type,
    f.term,
    o.gpa_4,
    o.priority_bonus,
    CASE
        WHEN o.gpa_4 IS NULL THEN NULL
        ELSE ROUND(MIN(4.0, o.gpa_4 + o.priority_bonus), 2)
    END AS effective_score,
    f.status
FROM ia_outbound_app o
JOIN fact_request f ON f.request_id = o.request_id;
CREATE VIEW vw_ia_inbound_transcript AS
SELECT
    e.enroll_id,
    e.inbound_id,
    f.person_id,
    e.course_id,
    e.term,
    e.score_10,
    gs.letter_grade,
    gs.gpa_4
FROM ia_inbound_enrollment e
JOIN ia_inbound_app ia ON ia.inbound_id = e.inbound_id
JOIN fact_request f ON f.request_id = ia.request_id
LEFT JOIN ia_grade_scale gs
    ON ROUND(e.score_10, 1) >= gs.min_score_10
   AND ROUND(e.score_10, 1) <= gs.max_score_10;
-- Đối soát các quy tắc mà trigger không thể chặn hết vì dữ liệu nằm ở bảng dùng chung
-- (fact_request, core_approval, ug_*) do nhóm khác sửa được. View phải trả về 0 dòng.
CREATE VIEW vw_ia_rule_audit AS
SELECT 'trang_thai_ngoai_danh_muc' AS rule, f.request_id AS ref_id,
       f.type || ':' || f.status AS detail
FROM fact_request f
WHERE f.type LIKE 'ia\_%' ESCAPE '\'
  AND NOT EXISTS (SELECT 1 FROM ia_request_status s WHERE s.type = f.type AND s.status = f.status)
UNION ALL
SELECT 'gia_han_duyet_thieu_xac_nhan', c.request_id, 'change_id=' || c.change_id
FROM ia_outbound_change_req c
JOIN fact_request f ON f.request_id = c.request_id
WHERE c.req_type = 'extension' AND f.status = 'approved'
  AND (c.partner_confirmed = 0 OR c.commitment_signed = 0)
UNION ALL
SELECT 'bang_diem_sai_doi_tac', i.request_id, 'item_id=' || i.item_id
FROM ia_transcript_verify v
JOIN ug_transfer_item i ON i.request_id = v.transfer_request_id
JOIN ug_course_equivalence e ON e.equiv_id = i.equiv_id
JOIN ia_partner p ON p.partner_id = v.partner_id
WHERE e.partner_name <> p.name
UNION ALL
SELECT 'vuot_chi_tieu', p.program_id, 'matched=' || COUNT(*) || ' quota=' || p.quota
FROM ia_exchange_program p
JOIN ia_outbound_preference op ON op.program_id = p.program_id AND op.selection_status = 'matched'
GROUP BY p.program_id, p.quota
HAVING COUNT(*) > p.quota
UNION ALL
SELECT 'thoa_thuan_het_han_nhung_con_active', a.agreement_id, a.agreement_no || ' het han ' || a.effective_to
FROM ia_agreement a
WHERE a.status = 'active' AND a.effective_to IS NOT NULL AND a.effective_to < date('now');
-- ==========================================================
-- TRIGGER: các quy tắc liên bảng mà CHECK/FK không diễn đạt được
-- Nhóm A. Mọi dòng ia_* gắn đúng một đơn trong fact_request: đúng loại đơn, đúng đơn vị
-- HTPTQT, trạng thái nằm trong danh mục ia_request_status (18 trigger)
-- Nhóm B. Phê duyệt qua core_approval trước khi N1, N2, N7, N8 sang trạng thái có hiệu lực (8)
-- Nhóm C. Chỉ tiêu, GPA tối thiểu, mỗi người một đơn / kỳ / chương trình (8)
-- Nhóm D. Khớp đối tác, kỳ học, người nộp giữa các bảng (14)
-- ==========================================================
-- ---------- Nhóm A ----------
CREATE TRIGGER trg_ia_agreement_request_ins
BEFORE INSERT ON ia_agreement
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_agreement' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don thoa thuan khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END; CREATE TRIGGER trg_ia_agreement_request_upd
BEFORE UPDATE ON ia_agreement
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_agreement' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don thoa thuan khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END; CREATE TRIGGER trg_ia_project_request_ins
BEFORE INSERT ON ia_project
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_project' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don du an khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END;
CREATE TRIGGER trg_ia_project_request_upd
BEFORE UPDATE ON ia_project
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_project' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don du an khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END;
CREATE TRIGGER trg_ia_outbound_request_ins
BEFORE INSERT ON ia_outbound_app
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_outbound' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don outbound khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END; CREATE TRIGGER trg_ia_outbound_request_upd
BEFORE UPDATE ON ia_outbound_app
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_outbound' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don outbound khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END; CREATE TRIGGER trg_ia_change_request_ins
BEFORE INSERT ON ia_outbound_change_req
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_' || NEW.req_type AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don phat sinh khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END; CREATE TRIGGER trg_ia_change_request_upd
BEFORE UPDATE ON ia_outbound_change_req
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_' || NEW.req_type AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don phat sinh khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END; CREATE TRIGGER trg_ia_inbound_request_ins
BEFORE INSERT ON ia_inbound_app
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_inbound' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don inbound khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END;
CREATE TRIGGER trg_ia_inbound_request_upd
BEFORE UPDATE ON ia_inbound_app
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_inbound' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don inbound khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END;
CREATE TRIGGER trg_ia_special_request_ins
BEFORE INSERT ON ia_special_app
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_special_program' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don chuong trinh dac thu khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END;
CREATE TRIGGER trg_ia_special_request_upd
BEFORE UPDATE ON ia_special_app
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_special_program' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don chuong trinh dac thu khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END;
CREATE TRIGGER trg_ia_delegation_request_ins
BEFORE INSERT ON ia_delegation
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_delegation' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don doan ra-vao khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END; CREATE TRIGGER trg_ia_delegation_request_upd
BEFORE UPDATE ON ia_delegation
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_delegation' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don doan ra-vao khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END; CREATE TRIGGER trg_ia_conference_request_ins
BEFORE INSERT ON ia_conference
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_conference' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don hoi thao khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END; CREATE TRIGGER trg_ia_conference_request_upd
BEFORE UPDATE ON ia_conference
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_conference' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don hoi thao khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END; CREATE TRIGGER trg_ia_confreport_request_ins
BEFORE INSERT ON ia_conference_report
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_conference_report' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don bao cao hoi thao khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END;
CREATE TRIGGER trg_ia_confreport_request_upd
BEFORE UPDATE ON ia_conference_report
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f
    JOIN core_unit u ON u.unit_id = f.unit_id
    JOIN ia_request_status s ON s.type = f.type AND s.status = f.status
    WHERE f.request_id = NEW.request_id AND f.type = 'ia_conference_report' AND u.unit_code = 'HTPTQT')
BEGIN SELECT RAISE(ABORT, 'Don bao cao hoi thao khong khop fact_request (loai don, don vi HTPTQT, trang thai hop le)'); END;
-- ---------- Nhóm B: cổng phê duyệt (bước duyệt gần nhất trong core_approval phải là 'approved') ----------
CREATE TRIGGER trg_ia_agreement_gate_ins
BEFORE INSERT ON ia_agreement
WHEN NEW.status IN ('active') AND NOT EXISTS (
    SELECT 1 FROM core_approval a
    WHERE a.request_id = NEW.request_id AND a.decision = 'approved'
      AND a.approval_id = (SELECT MAX(approval_id) FROM core_approval WHERE request_id = NEW.request_id))
BEGIN SELECT RAISE(ABORT, 'Thoa thuan chi co hieu luc khi don ky da duoc duyet (core_approval)'); END;
CREATE TRIGGER trg_ia_agreement_gate_upd
BEFORE UPDATE ON ia_agreement
WHEN NEW.status IN ('active') AND NOT EXISTS (
    SELECT 1 FROM core_approval a
    WHERE a.request_id = NEW.request_id AND a.decision = 'approved'
      AND a.approval_id = (SELECT MAX(approval_id) FROM core_approval WHERE request_id = NEW.request_id))
BEGIN SELECT RAISE(ABORT, 'Thoa thuan chi co hieu luc khi don ky da duoc duyet (core_approval)'); END;
CREATE TRIGGER trg_ia_project_gate_ins
BEFORE INSERT ON ia_project
WHEN NEW.status IN ('submitted', 'awarded', 'active', 'completed') AND NOT EXISTS (
    SELECT 1 FROM core_approval a
    WHERE a.request_id = NEW.request_id AND a.decision = 'approved'
      AND a.approval_id = (SELECT MAX(approval_id) FROM core_approval WHERE request_id = NEW.request_id))
BEGIN SELECT RAISE(ABORT, 'Du an chi duoc nop/trien khai khi chu truong da duoc duyet (core_approval)'); END;
CREATE TRIGGER trg_ia_project_gate_upd
BEFORE UPDATE ON ia_project
WHEN NEW.status IN ('submitted', 'awarded', 'active', 'completed') AND NOT EXISTS (
    SELECT 1 FROM core_approval a
    WHERE a.request_id = NEW.request_id AND a.decision = 'approved'
      AND a.approval_id = (SELECT MAX(approval_id) FROM core_approval WHERE request_id = NEW.request_id))
BEGIN SELECT RAISE(ABORT, 'Du an chi duoc nop/trien khai khi chu truong da duoc duyet (core_approval)'); END;
CREATE TRIGGER trg_ia_delegation_gate_ins
BEFORE INSERT ON ia_delegation
WHEN NEW.status IN ('approved', 'completed') AND NOT EXISTS (
    SELECT 1 FROM core_approval a
    WHERE a.request_id = NEW.request_id AND a.decision = 'approved'
      AND a.approval_id = (SELECT MAX(approval_id) FROM core_approval WHERE request_id = NEW.request_id))
BEGIN SELECT RAISE(ABORT, 'Doan chi duoc phe duyet/hoan thanh khi da co quyet dinh duyet (core_approval)'); END;
CREATE TRIGGER trg_ia_delegation_gate_upd
BEFORE UPDATE ON ia_delegation
WHEN NEW.status IN ('approved', 'completed') AND NOT EXISTS (
    SELECT 1 FROM core_approval a
    WHERE a.request_id = NEW.request_id AND a.decision = 'approved'
      AND a.approval_id = (SELECT MAX(approval_id) FROM core_approval WHERE request_id = NEW.request_id))
BEGIN SELECT RAISE(ABORT, 'Doan chi duoc phe duyet/hoan thanh khi da co quyet dinh duyet (core_approval)'); END;
CREATE TRIGGER trg_ia_conference_gate_ins
BEFORE INSERT ON ia_conference
WHEN NEW.status IN ('approved', 'held') AND NOT EXISTS (
    SELECT 1 FROM core_approval a
    WHERE a.request_id = NEW.request_id AND a.decision = 'approved'
      AND a.approval_id = (SELECT MAX(approval_id) FROM core_approval WHERE request_id = NEW.request_id))
BEGIN SELECT RAISE(ABORT, 'Hoi thao chi duoc phe duyet/to chuc khi ke hoach da duoc duyet (core_approval)'); END;
CREATE TRIGGER trg_ia_conference_gate_upd
BEFORE UPDATE ON ia_conference
WHEN NEW.status IN ('approved', 'held') AND NOT EXISTS (
    SELECT 1 FROM core_approval a
    WHERE a.request_id = NEW.request_id AND a.decision = 'approved'
      AND a.approval_id = (SELECT MAX(approval_id) FROM core_approval WHERE request_id = NEW.request_id))
BEGIN SELECT RAISE(ABORT, 'Hoi thao chi duoc phe duyet/to chuc khi ke hoach da duoc duyet (core_approval)'); END;
-- ---------- Nhóm C: chỉ tiêu, điều kiện GPA, một đơn mỗi kỳ ----------
CREATE TRIGGER trg_ia_pref_quota_ins
BEFORE INSERT ON ia_outbound_preference
WHEN NEW.selection_status = 'matched' AND
     (SELECT COUNT(*) FROM ia_outbound_preference op
      WHERE op.program_id = NEW.program_id AND op.selection_status = 'matched')
     >= (SELECT quota FROM ia_exchange_program WHERE program_id = NEW.program_id)
BEGIN SELECT RAISE(ABORT, 'Vuot chi tieu cua chuong trinh'); END;
CREATE TRIGGER trg_ia_pref_quota_upd
BEFORE UPDATE ON ia_outbound_preference
WHEN NEW.selection_status = 'matched' AND
     (SELECT COUNT(*) FROM ia_outbound_preference op
      WHERE op.program_id = NEW.program_id AND op.selection_status = 'matched'
        AND NOT (op.app_id = NEW.app_id AND op.pref_order = NEW.pref_order))
     >= (SELECT quota FROM ia_exchange_program WHERE program_id = NEW.program_id)
BEGIN SELECT RAISE(ABORT, 'Vuot chi tieu cua chuong trinh'); END;
CREATE TRIGGER trg_ia_pref_gpa_ins
BEFORE INSERT ON ia_outbound_preference
WHEN NEW.selection_status = 'matched' AND EXISTS (
    SELECT 1 FROM ia_outbound_app a, ia_exchange_program p
    WHERE a.app_id = NEW.app_id AND p.program_id = NEW.program_id
      AND a.gpa_4 IS NOT NULL AND p.min_gpa IS NOT NULL AND a.gpa_4 < p.min_gpa)
BEGIN SELECT RAISE(ABORT, 'GPA thap hon muc toi thieu cua chuong trinh'); END;
CREATE TRIGGER trg_ia_pref_gpa_upd
BEFORE UPDATE ON ia_outbound_preference
WHEN NEW.selection_status = 'matched' AND EXISTS (
    SELECT 1 FROM ia_outbound_app a, ia_exchange_program p
    WHERE a.app_id = NEW.app_id AND p.program_id = NEW.program_id
      AND a.gpa_4 IS NOT NULL AND p.min_gpa IS NOT NULL AND a.gpa_4 < p.min_gpa)
BEGIN SELECT RAISE(ABORT, 'GPA thap hon muc toi thieu cua chuong trinh'); END;
CREATE TRIGGER trg_ia_outbound_one_per_term
BEFORE INSERT ON ia_outbound_app
WHEN EXISTS (
    SELECT 1 FROM ia_outbound_app a
    JOIN fact_request fa ON fa.request_id = a.request_id
    JOIN fact_request fn ON fn.request_id = NEW.request_id
    WHERE fa.person_id = fn.person_id AND fa.term IS fn.term
      AND fa.status NOT IN ('rejected', 'cancelled'))
BEGIN SELECT RAISE(ABORT, 'Nguoi nop da co don outbound con hieu luc trong ky nay'); END;
CREATE TRIGGER trg_ia_special_once
BEFORE INSERT ON ia_special_app
WHEN EXISTS (
    SELECT 1 FROM ia_special_app s
    JOIN fact_request fs ON fs.request_id = s.request_id
    JOIN fact_request fn ON fn.request_id = NEW.request_id
    WHERE s.sp_program_id = NEW.sp_program_id AND fs.person_id = fn.person_id
      AND fs.status NOT IN ('rejected', 'withdrawn'))
BEGIN SELECT RAISE(ABORT, 'Nguoi nop da co ho so con hieu luc cho chuong trinh nay'); END;
CREATE TRIGGER trg_ia_change_ext_ins
BEFORE INSERT ON ia_outbound_change_req
WHEN NEW.req_type = 'extension' AND (NEW.partner_confirmed = 0 OR NEW.commitment_signed = 0)
     AND EXISTS (SELECT 1 FROM fact_request WHERE request_id = NEW.request_id AND status = 'approved')
BEGIN SELECT RAISE(ABORT, 'Gia han chi duoc duyet khi doi tac da xac nhan va da ky cam ket (Mau 05)'); END;
CREATE TRIGGER trg_ia_change_ext_upd
BEFORE UPDATE ON ia_outbound_change_req
WHEN NEW.req_type = 'extension' AND (NEW.partner_confirmed = 0 OR NEW.commitment_signed = 0)
     AND EXISTS (SELECT 1 FROM fact_request WHERE request_id = NEW.request_id AND status = 'approved')
BEGIN SELECT RAISE(ABORT, 'Gia han chi duoc duyet khi doi tac da xac nhan va da ky cam ket (Mau 05)'); END;
-- ---------- Nhóm D: khớp liên bảng ----------
CREATE TRIGGER trg_ia_change_person_ins
BEFORE INSERT ON ia_outbound_change_req
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f, ia_outbound_app a, fact_request fa
    WHERE f.request_id = NEW.request_id AND a.app_id = NEW.app_id
      AND fa.request_id = a.request_id AND f.person_id = fa.person_id)
BEGIN SELECT RAISE(ABORT, 'Don phat sinh khong cung nguoi nop voi don outbound goc'); END;
CREATE TRIGGER trg_ia_change_person_upd
BEFORE UPDATE ON ia_outbound_change_req
WHEN NOT EXISTS (
    SELECT 1 FROM fact_request f, ia_outbound_app a, fact_request fa
    WHERE f.request_id = NEW.request_id AND a.app_id = NEW.app_id
      AND fa.request_id = a.request_id AND f.person_id = fa.person_id)
BEGIN SELECT RAISE(ABORT, 'Don phat sinh khong cung nguoi nop voi don outbound goc'); END;
CREATE TRIGGER trg_ia_preference_program_ins
BEFORE INSERT ON ia_outbound_preference
WHEN NOT EXISTS (SELECT 1 FROM ia_outbound_app a
    JOIN fact_request f ON f.request_id = a.request_id
    JOIN ia_exchange_program p ON p.program_id = NEW.program_id
    WHERE a.app_id = NEW.app_id AND p.direction = 'outbound' AND p.term IS f.term)
BEGIN SELECT RAISE(ABORT, 'Nguyen vong phai la chuong trinh outbound cung hoc ky'); END;
CREATE TRIGGER trg_ia_preference_program_upd
BEFORE UPDATE ON ia_outbound_preference
WHEN NOT EXISTS (SELECT 1 FROM ia_outbound_app a
    JOIN fact_request f ON f.request_id = a.request_id
    JOIN ia_exchange_program p ON p.program_id = NEW.program_id
    WHERE a.app_id = NEW.app_id AND p.direction = 'outbound' AND p.term IS f.term)
BEGIN SELECT RAISE(ABORT, 'Nguyen vong phai la chuong trinh outbound cung hoc ky'); END;
CREATE TRIGGER trg_ia_inbound_program_ins
BEFORE INSERT ON ia_inbound_app
WHEN NEW.program_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ia_exchange_program p
    JOIN fact_request f ON f.request_id = NEW.request_id
    WHERE p.program_id = NEW.program_id AND p.direction = 'inbound' AND p.term IS f.term)
BEGIN SELECT RAISE(ABORT, 'Phai la chuong trinh inbound cung hoc ky'); END;
CREATE TRIGGER trg_ia_inbound_program_upd
BEFORE UPDATE ON ia_inbound_app
WHEN NEW.program_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ia_exchange_program p
    JOIN fact_request f ON f.request_id = NEW.request_id
    WHERE p.program_id = NEW.program_id AND p.direction = 'inbound' AND p.term IS f.term)
BEGIN SELECT RAISE(ABORT, 'Phai la chuong trinh inbound cung hoc ky'); END;
CREATE TRIGGER trg_ia_exchange_agreement_ins
BEFORE INSERT ON ia_exchange_program
WHEN NEW.agreement_id IS NOT NULL AND NEW.partner_id IS NOT
    (SELECT partner_id FROM ia_agreement WHERE agreement_id = NEW.agreement_id)
BEGIN SELECT RAISE(ABORT, 'Thoa thuan khong thuoc doi tac cua chuong trinh'); END;
CREATE TRIGGER trg_ia_exchange_agreement_upd
BEFORE UPDATE ON ia_exchange_program
WHEN NEW.agreement_id IS NOT NULL AND NEW.partner_id IS NOT
    (SELECT partner_id FROM ia_agreement WHERE agreement_id = NEW.agreement_id)
BEGIN SELECT RAISE(ABORT, 'Thoa thuan khong thuoc doi tac cua chuong trinh'); END;
CREATE TRIGGER trg_ia_special_agreement_ins
BEFORE INSERT ON ia_special_program
WHEN NEW.agreement_id IS NOT NULL AND NEW.partner_id IS NOT
    (SELECT partner_id FROM ia_agreement WHERE agreement_id = NEW.agreement_id)
BEGIN SELECT RAISE(ABORT, 'Thoa thuan khong thuoc doi tac cua chuong trinh'); END;
CREATE TRIGGER trg_ia_special_agreement_upd
BEFORE UPDATE ON ia_special_program
WHEN NEW.agreement_id IS NOT NULL AND NEW.partner_id IS NOT
    (SELECT partner_id FROM ia_agreement WHERE agreement_id = NEW.agreement_id)
BEGIN SELECT RAISE(ABORT, 'Thoa thuan khong thuoc doi tac cua chuong trinh'); END;
-- Bảng điểm xác nhận: đúng sinh viên của đơn outbound, đúng đối tác của chương trình đã trúng tuyển.
-- Đối tác của bảng điểm lấy qua ia_transcript_verify (ug_transfer_request không còn partner_id).
CREATE TRIGGER trg_ia_transcript_person_ins
BEFORE INSERT ON ia_transcript_verify
WHEN NEW.app_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM ug_transfer_request t
    JOIN ia_outbound_app a ON a.app_id = NEW.app_id
    JOIN fact_request f ON f.request_id = a.request_id
    WHERE t.request_id = NEW.transfer_request_id AND t.person_id = f.person_id)
BEGIN SELECT RAISE(ABORT, 'Bang diem khong khop sinh vien cua don outbound'); END;
CREATE TRIGGER trg_ia_transcript_person_upd
BEFORE UPDATE ON ia_transcript_verify
WHEN NEW.app_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM ug_transfer_request t
    JOIN ia_outbound_app a ON a.app_id = NEW.app_id
    JOIN fact_request f ON f.request_id = a.request_id
    WHERE t.request_id = NEW.transfer_request_id AND t.person_id = f.person_id)
BEGIN SELECT RAISE(ABORT, 'Bang diem khong khop sinh vien cua don outbound'); END;
CREATE TRIGGER trg_ia_transcript_partner_ins
BEFORE INSERT ON ia_transcript_verify
WHEN NEW.app_id IS NOT NULL AND NEW.partner_id IS NOT (
    SELECT p.partner_id FROM ia_outbound_preference op
    JOIN ia_exchange_program p ON p.program_id = op.program_id
    WHERE op.app_id = NEW.app_id AND op.selection_status = 'matched')
BEGIN SELECT RAISE(ABORT, 'Doi tac xac nhan bang diem khong khop chuong trinh da trung tuyen'); END;
CREATE TRIGGER trg_ia_transcript_partner_upd
BEFORE UPDATE ON ia_transcript_verify
WHEN NEW.app_id IS NOT NULL AND NEW.partner_id IS NOT (
    SELECT p.partner_id FROM ia_outbound_preference op
    JOIN ia_exchange_program p ON p.program_id = op.program_id
    WHERE op.app_id = NEW.app_id AND op.selection_status = 'matched')
BEGIN SELECT RAISE(ABORT, 'Doi tac xac nhan bang diem khong khop chuong trinh da trung tuyen'); END;
