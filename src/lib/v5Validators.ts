import type { FtuV5Database, V5StorageTableName } from '../types/erdV5.ts';

export interface ValidationOutcome {
  ok: boolean;
  error?: string;
}

const OK: ValidationOutcome = { ok: true };

function latestApprovalIsApproved(v5: FtuV5Database, requestId: number): boolean {
  const list = v5.core_approval
    .filter((a) => a.request_id === requestId)
    .sort((a, b) => a.approval_id - b.approval_id);
  const last = list[list.length - 1];
  return last?.decision === 'approved';
}

function isValidHtptqtRequest(
  v5: FtuV5Database,
  requestId: number,
  expectedType: string
): ValidationOutcome {
  const f = v5.fact_request.find((r) => r.request_id === requestId);
  if (!f) return { ok: false, error: `Không tìm thấy fact_request #${requestId}.` };
  const unit = v5.core_unit.find((u) => u.unit_id === f.unit_id);
  if (unit?.unit_code !== 'HTPTQT') {
    return { ok: false, error: `Đơn #${requestId} không thuộc đơn vị HTPTQT.` };
  }
  if (f.type !== expectedType) {
    return { ok: false, error: `Loại đơn phải là '${expectedType}' (hiện tại '${f.type}').` };
  }
  const allowed = v5.ia_request_status.some(
    (s) => s.type === f.type && s.status === f.status
  );
  if (!allowed) {
    return { ok: false, error: `Trạng thái '${f.status}' không hợp lệ cho '${f.type}'.` };
  }
  return OK;
}

// Kiểm tra các ràng buộc liên bảng tương đương Trigger SQL TINE313 v5
export function validateV5Row(
  v5: FtuV5Database,
  table: V5StorageTableName,
  row: Record<string, unknown>,
  isUpdate = false
): ValidationOutcome {
  switch (table) {
    case 'fact_request': {
      const type = String(row.type || '');
      const status = String(row.status || '');
      if (type.startsWith('ia_')) {
        const valid = v5.ia_request_status.some(
          (s) => s.type === type && s.status === status
        );
        if (!valid) {
          return { ok: false, error: `Trạng thái '${status}' không nằm trong ia_request_status cho '${type}'.` };
        }
      }
      return OK;
    }

    case 'ia_agreement': {
      const reqId = Number(row.request_id);
      const reqCheck = isValidHtptqtRequest(v5, reqId, 'ia_agreement');
      if (!reqCheck.ok) return reqCheck;
      const from = String(row.effective_from || '');
      const to = row.effective_to ? String(row.effective_to) : null;
      if (to && to < from) {
        return { ok: false, error: 'effective_to phải lớn hơn hoặc bằng effective_from.' };
      }
      if (row.status === 'active' && !latestApprovalIsApproved(v5, reqId)) {
        return { ok: false, error: 'Thỏa thuận chỉ có hiệu lực khi đơn đã được duyệt (core_approval).' };
      }
      return OK;
    }

    case 'ia_project': {
      const reqId = Number(row.request_id);
      const reqCheck = isValidHtptqtRequest(v5, reqId, 'ia_project');
      if (!reqCheck.ok) return reqCheck;
      const status = String(row.status || 'prospecting');
      const start = row.start_date ? String(row.start_date) : null;
      const end = row.end_date ? String(row.end_date) : null;
      if (start && end && end < start) {
        return { ok: false, error: 'end_date phải lớn hơn hoặc bằng start_date.' };
      }
      if ((status === 'active' || status === 'completed') && (!start || !end)) {
        return { ok: false, error: 'Dự án active/completed bắt buộc có start_date và end_date.' };
      }
      if (['submitted', 'awarded', 'active', 'completed'].includes(status) && !latestApprovalIsApproved(v5, reqId)) {
        return { ok: false, error: 'Dự án chỉ được nộp/triển khai khi đã được duyệt trong core_approval.' };
      }
      return OK;
    }

    case 'ia_delegation': {
      const reqId = Number(row.request_id);
      const reqCheck = isValidHtptqtRequest(v5, reqId, 'ia_delegation');
      if (!reqCheck.ok) return reqCheck;
      const start = String(row.start_date || '');
      const end = String(row.end_date || '');
      if (end < start) {
        return { ok: false, error: 'end_date phải lớn hơn hoặc bằng start_date.' };
      }
      if (['approved', 'completed'].includes(String(row.status)) && !latestApprovalIsApproved(v5, reqId)) {
        return { ok: false, error: 'Đoàn chỉ được phê duyệt/hoàn thành khi đã có quyết định duyệt (core_approval).' };
      }
      return OK;
    }

    case 'ia_conference': {
      const reqId = Number(row.request_id);
      const reqCheck = isValidHtptqtRequest(v5, reqId, 'ia_conference');
      if (!reqCheck.ok) return reqCheck;
      const start = String(row.start_date || '');
      const end = String(row.end_date || '');
      if (end < start) {
        return { ok: false, error: 'end_date phải lớn hơn hoặc bằng start_date.' };
      }
      if (['approved', 'held'].includes(String(row.status)) && !latestApprovalIsApproved(v5, reqId)) {
        return { ok: false, error: 'Hội thảo chỉ được phê duyệt/tổ chức khi kế hoạch đã được duyệt (core_approval).' };
      }
      return OK;
    }

    case 'ia_outbound_app': {
      const reqId = Number(row.request_id);
      const reqCheck = isValidHtptqtRequest(v5, reqId, 'ia_outbound');
      if (!reqCheck.ok) return reqCheck;
      if (row.participant_type === 'student' && (row.gpa_4 === null || row.gpa_4 === undefined)) {
        return { ok: false, error: 'Hồ sơ sinh viên bắt buộc nhập gpa_4 (0.0 – 4.0).' };
      }
      if (!isUpdate) {
        const fNew = v5.fact_request.find((r) => r.request_id === reqId);
        if (fNew) {
          const dup = v5.ia_outbound_app.some((a) => {
            const fOld = v5.fact_request.find((r) => r.request_id === a.request_id);
            return (
              fOld &&
              fOld.person_id === fNew.person_id &&
              fOld.term === fNew.term &&
              fOld.status !== 'rejected' &&
              fOld.status !== 'cancelled'
            );
          });
          if (dup) {
            return { ok: false, error: 'Người nộp đã có đơn outbound còn hiệu lực trong kỳ này.' };
          }
        }
      }
      return OK;
    }

    case 'ia_outbound_preference': {
      const appId = Number(row.app_id);
      const programId = Number(row.program_id);
      const prefOrder = Number(row.pref_order);
      if (prefOrder < 1 || prefOrder > 3) {
        return { ok: false, error: 'pref_order phải từ 1 đến 3.' };
      }
      const app = v5.ia_outbound_app.find((a) => a.app_id === appId);
      const prog = v5.ia_exchange_program.find((p) => p.program_id === programId);
      const f = app ? v5.fact_request.find((r) => r.request_id === app.request_id) : undefined;
      if (!app || !prog || !f) {
        return { ok: false, error: 'Không tìm thấy hồ sơ outbound hoặc chương trình trao đổi.' };
      }
      if (prog.direction !== 'outbound' || prog.term !== f.term) {
        return { ok: false, error: 'Nguyện vọng phải là chương trình outbound cùng học kỳ.' };
      }
      if (row.selection_status === 'matched') {
        const alreadyMatched = v5.ia_outbound_preference.some(
          (op) =>
            op.app_id === appId &&
            op.selection_status === 'matched' &&
            op.pref_order !== prefOrder
        );
        if (alreadyMatched) {
          return { ok: false, error: 'Mỗi đơn chỉ được trúng tuyển tối đa 1 nguyện vọng.' };
        }
        const matchedCount = v5.ia_outbound_preference.filter(
          (op) =>
            op.program_id === programId &&
            op.selection_status === 'matched' &&
            !(op.app_id === appId && op.pref_order === prefOrder)
        ).length;
        if (matchedCount >= prog.quota) {
          return { ok: false, error: 'Vượt chỉ tiêu của chương trình.' };
        }
        if (app.gpa_4 !== null && prog.min_gpa !== null && app.gpa_4 < prog.min_gpa) {
          return { ok: false, error: `GPA (${app.gpa_4}) thấp hơn mức tối thiểu (${prog.min_gpa}) của chương trình.` };
        }
      }
      return OK;
    }

    case 'ia_outbound_change_req': {
      const reqId = Number(row.request_id);
      const reqType = String(row.req_type);
      const reqCheck = isValidHtptqtRequest(v5, reqId, `ia_${reqType}`);
      if (!reqCheck.ok) return reqCheck;
      const expectedCode =
        reqType === 'return'
          ? '03-2024/CTTĐ'
          : reqType === 'extension'
          ? '04-2024/CTTĐ'
          : '06-2024/CTTĐ';
      if (row.form_code !== expectedCode) {
        return { ok: false, error: `Biểu mẫu của '${reqType}' phải là '${expectedCode}'.` };
      }
      if (reqType === 'extension' && !row.new_end_term) {
        return { ok: false, error: 'Đơn gia hạn bắt buộc có new_end_term.' };
      }
      const f = v5.fact_request.find((r) => r.request_id === reqId);
      if (
        reqType === 'extension' &&
        f?.status === 'approved' &&
        (Number(row.partner_confirmed) === 0 || Number(row.commitment_signed) === 0)
      ) {
        return { ok: false, error: 'Gia hạn chỉ được duyệt khi đối tác đã xác nhận và đã ký cam kết (Mẫu 05).' };
      }
      return OK;
    }

    case 'ug_transfer_item': {
      const equivId = Number(row.equiv_id);
      const courseId = Number(row.course_id);
      const match = v5.ug_course_equivalence.some(
        (e) => e.equiv_id === equivId && e.course_id === courseId
      );
      if (!match) {
        return { ok: false, error: 'Khóa ngoại ghép (equiv_id, course_id) không khớp ug_course_equivalence.' };
      }
      return OK;
    }

    case 'ia_transcript_verify': {
      if (row.app_id) {
        const appId = Number(row.app_id);
        const app = v5.ia_outbound_app.find((a) => a.app_id === appId);
        const f = app ? v5.fact_request.find((r) => r.request_id === app.request_id) : undefined;
        const tr = v5.ug_transfer_request.find(
          (t) => t.request_id === Number(row.transfer_request_id)
        );
        if (!app || !f || !tr || tr.person_id !== f.person_id) {
          return { ok: false, error: 'Bảng điểm không khớp sinh viên của đơn outbound.' };
        }
        const matched = v5.ia_outbound_preference.find(
          (op) => op.app_id === appId && op.selection_status === 'matched'
        );
        const prog = matched
          ? v5.ia_exchange_program.find((p) => p.program_id === matched.program_id)
          : undefined;
        if (!prog || prog.partner_id !== Number(row.partner_id)) {
          return { ok: false, error: 'Đối tác xác nhận bảng điểm không khớp chương trình đã trúng tuyển.' };
        }
      }
      return OK;
    }

    case 'ia_passport_loan': {
      const passportNo = String(row.passport_no || '');
      const delegationId = Number(row.delegation_id);
      const borrowedAt = String(row.borrowed_at || '');
      const returnedAt = row.returned_at ? String(row.returned_at) : null;
      if (returnedAt && returnedAt < borrowedAt) {
        return { ok: false, error: 'returned_at không được trước borrowed_at.' };
      }
      const passport = v5.ia_official_passport.find((p) => p.passport_no === passportNo);
      const del = v5.ia_delegation.find((d) => d.delegation_id === delegationId);
      if (!passport || !del) {
        return { ok: false, error: 'Không tìm thấy hộ chiếu công vụ hoặc đoàn công tác.' };
      }
      const isMember = v5.ia_delegation_member.some(
        (m) => m.delegation_id === delegationId && m.person_id === passport.person_id
      );
      if (!isMember) {
        return { ok: false, error: 'Chỉ thành viên của đoàn mới được mượn hộ chiếu cho đoàn đó.' };
      }
      if (passport.expiry_date < del.end_date) {
        return { ok: false, error: `Hộ chiếu ${passportNo} hết hạn (${passport.expiry_date}) trước ngày về của đoàn (${del.end_date}).` };
      }
      if (!returnedAt) {
        const openLoan = v5.ia_passport_loan.find(
          (l) =>
            l.passport_no === passportNo &&
            l.returned_at === null &&
            l.loan_id !== Number(row.loan_id)
        );
        if (openLoan) {
          return { ok: false, error: `Hộ chiếu ${passportNo} đang có lượt mượn #${openLoan.loan_id} chưa trả.` };
        }
      }
      return OK;
    }

    case 'ia_interpretation_task': {
      if (!row.conference_id && !row.delegation_id) {
        return { ok: false, error: 'Phân công biên/phiên dịch phải gắn với hội thảo hoặc đoàn công tác.' };
      }
      return OK;
    }

    case 'ia_conference_report': {
      if (!row.governing_unit_id && !row.governing_agency_name) {
        return { ok: false, error: 'Báo cáo hội thảo bắt buộc có governing_unit_id hoặc governing_agency_name.' };
      }
      return isValidHtptqtRequest(v5, Number(row.request_id), 'ia_conference_report');
    }

    default:
      return OK;
  }
}
