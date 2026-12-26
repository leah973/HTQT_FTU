import type {
  FtuV5Database,
  VwForeignAffairsStatsRow,
  VwInboundTranscriptRow,
  VwOutboundRankingRow,
  VwRuleAuditRow,
} from '../types/erdV5.ts';
import { DEMO_TODAY } from '../utils/dateAndCsv.ts';

// 4 SQL Views tính động từ FtuV5Database (KHÔNG lưu lặp trong Firestore để tiết kiệm dung lượng & reads/writes)

export function selectOutboundRanking(v5: FtuV5Database): VwOutboundRankingRow[] {
  return v5.ia_outbound_app
    .map((o) => {
      const f = v5.fact_request.find((r) => r.request_id === o.request_id);
      const person = f ? v5.core_person.find((p) => p.person_id === f.person_id) : undefined;
      const matchedPref = v5.ia_outbound_preference.find(
        (op) => op.app_id === o.app_id && op.selection_status === 'matched'
      );
      const program = matchedPref
        ? v5.ia_exchange_program.find((ep) => ep.program_id === matchedPref.program_id)
        : undefined;
      const partner = program
        ? v5.ia_partner.find((pa) => pa.partner_id === program.partner_id)
        : undefined;

      const effective_score =
        o.gpa_4 === null || o.gpa_4 === undefined
          ? null
          : Math.round(Math.min(4.0, o.gpa_4 + o.priority_bonus) * 100) / 100;

      return {
        app_id: o.app_id,
        request_id: o.request_id,
        person_id: f?.person_id ?? 0,
        full_name: person?.full_name ?? `#${f?.person_id ?? 0}`,
        participant_type: o.participant_type,
        term: f?.term ?? null,
        gpa_4: o.gpa_4,
        priority_bonus: o.priority_bonus,
        effective_score,
        status: f?.status ?? 'submitted',
        matched_partner: partner?.name ?? null,
        pref_order: matchedPref?.pref_order ?? null,
      };
    })
    .sort((a, b) => {
      const t = (a.term ?? '').localeCompare(b.term ?? '');
      if (t !== 0) return t;
      return (b.effective_score ?? -1) - (a.effective_score ?? -1);
    });
}

export function selectInboundTranscript(v5: FtuV5Database): VwInboundTranscriptRow[] {
  return v5.ia_inbound_enrollment.map((e) => {
    const ia = v5.ia_inbound_app.find((x) => x.inbound_id === e.inbound_id);
    const f = ia ? v5.fact_request.find((r) => r.request_id === ia.request_id) : undefined;
    const person = f ? v5.core_person.find((p) => p.person_id === f.person_id) : undefined;
    const course = v5.ug_course.find((c) => c.course_id === e.course_id);
    const rounded = e.score_10 === null ? null : Math.round(e.score_10 * 10) / 10;
    const gs =
      rounded === null
        ? undefined
        : v5.ia_grade_scale.find(
            (s) => rounded >= s.min_score_10 && rounded <= s.max_score_10
          );

    return {
      enroll_id: e.enroll_id,
      inbound_id: e.inbound_id,
      person_id: f?.person_id ?? 0,
      full_name: person?.full_name ?? `#${f?.person_id ?? 0}`,
      course_id: e.course_id,
      course_name: course?.name ?? `#${e.course_id}`,
      term: e.term,
      score_10: e.score_10,
      letter_grade: gs?.letter_grade ?? null,
      gpa_4: gs?.gpa_4 ?? null,
    };
  });
}

export function selectRuleAudit(
  v5: FtuV5Database,
  today: string = DEMO_TODAY
): VwRuleAuditRow[] {
  const issues: VwRuleAuditRow[] = [];

  // 1. trang_thai_ngoai_danh_muc
  for (const f of v5.fact_request) {
    if (f.type.startsWith('ia_')) {
      const ok = v5.ia_request_status.some(
        (s) => s.type === f.type && s.status === f.status
      );
      if (!ok) {
        issues.push({
          rule: 'trang_thai_ngoai_danh_muc',
          ref_id: f.request_id,
          detail: `${f.type}:${f.status}`,
        });
      }
    }
  }

  // 2. gia_han_duyet_thieu_xac_nhan
  for (const c of v5.ia_outbound_change_req) {
    const f = v5.fact_request.find((r) => r.request_id === c.request_id);
    if (
      c.req_type === 'extension' &&
      f?.status === 'approved' &&
      (c.partner_confirmed === 0 || c.commitment_signed === 0)
    ) {
      issues.push({
        rule: 'gia_han_duyet_thieu_xac_nhan',
        ref_id: c.request_id,
        detail: `change_id=${c.change_id}`,
      });
    }
  }

  // 3. bang_diem_sai_doi_tac
  for (const tv of v5.ia_transcript_verify) {
    const partner = v5.ia_partner.find((p) => p.partner_id === tv.partner_id);
    const items = v5.ug_transfer_item.filter((i) => i.request_id === tv.transfer_request_id);
    for (const item of items) {
      const eq = v5.ug_course_equivalence.find((e) => e.equiv_id === item.equiv_id);
      if (eq && partner && eq.partner_name !== partner.name) {
        issues.push({
          rule: 'bang_diem_sai_doi_tac',
          ref_id: item.request_id,
          detail: `item_id=${item.item_id}`,
        });
      }
    }
  }

  // 4. vuot_chi_tieu
  for (const p of v5.ia_exchange_program) {
    const matchedCount = v5.ia_outbound_preference.filter(
      (op) => op.program_id === p.program_id && op.selection_status === 'matched'
    ).length;
    if (matchedCount > p.quota) {
      issues.push({
        rule: 'vuot_chi_tieu',
        ref_id: p.program_id,
        detail: `matched=${matchedCount} quota=${p.quota}`,
      });
    }
  }

  // 5. thoa_thuan_het_han_nhung_con_active
  for (const a of v5.ia_agreement) {
    if (a.status === 'active' && a.effective_to !== null && a.effective_to < today) {
      issues.push({
        rule: 'thoa_thuan_het_han_nhung_con_active',
        ref_id: a.agreement_id,
        detail: `${a.agreement_no} hết hạn ${a.effective_to}`,
      });
    }
  }

  return issues.sort((a, b) => a.rule.localeCompare(b.rule) || a.ref_id - b.ref_id);
}

export function selectForeignAffairsStats(v5: FtuV5Database): VwForeignAffairsStatsRow[] {
  return [...v5.core_term]
    .sort((a, b) => a.term.localeCompare(b.term))
    .map((t) => {
      const yr = t.year;
      const agreements_signed_in_year = v5.ia_agreement.filter(
        (a) => a.signed_date && Number(a.signed_date.slice(0, 4)) === yr
      ).length;
      const agreements_active_in_year = v5.ia_agreement.filter((a) => {
        if (a.status !== 'active') return false;
        const fromY = Number(a.effective_from.slice(0, 4));
        const toY = a.effective_to ? Number(a.effective_to.slice(0, 4)) : 9999;
        return fromY <= yr && toY >= yr;
      }).length;
      const projects_in_year = v5.ia_project.filter((p) => {
        if (p.status === 'cancelled' || p.status === 'rejected') return false;
        if (!p.start_date || !p.end_date) return false;
        return Number(p.start_date.slice(0, 4)) <= yr && Number(p.end_date.slice(0, 4)) >= yr;
      }).length;

      const outboundValid = new Set(['selected', 'nominated', 'accepted', 'extended', 'returned']);
      const outbound_students = v5.ia_outbound_app.filter((o) => {
        const f = v5.fact_request.find((r) => r.request_id === o.request_id);
        return f && f.term === t.term && o.participant_type === 'student' && outboundValid.has(f.status);
      }).length;
      const outbound_lecturers = v5.ia_outbound_app.filter((o) => {
        const f = v5.fact_request.find((r) => r.request_id === o.request_id);
        return f && f.term === t.term && o.participant_type === 'lecturer' && outboundValid.has(f.status);
      }).length;

      const inboundValid = new Set(['accepted', 'enrolled', 'completed']);
      const inbound_students = v5.ia_inbound_app.filter((i) => {
        const f = v5.fact_request.find((r) => r.request_id === i.request_id);
        return f && f.term === t.term && inboundValid.has(f.status);
      }).length;

      const specialValid = new Set(['selected', 'accepted']);
      const special_participants = v5.ia_special_app.filter((sa) => {
        const sp = v5.ia_special_program.find((p) => p.sp_program_id === sa.sp_program_id);
        const f = v5.fact_request.find((r) => r.request_id === sa.request_id);
        return sp && f && sp.term === t.term && specialValid.has(f.status);
      }).length;

      const delegations = v5.ia_delegation.filter(
        (d) => d.term === t.term && d.status !== 'cancelled'
      ).length;
      const conferences = v5.ia_conference.filter(
        (c) => c.term === t.term && c.status !== 'cancelled'
      ).length;
      const interpretation_tasks = v5.ia_interpretation_task.filter((it) => {
        if (it.status === 'cancelled') return false;
        const conf = it.conference_id
          ? v5.ia_conference.find((c) => c.conference_id === it.conference_id)
          : undefined;
        const del = it.delegation_id
          ? v5.ia_delegation.find((d) => d.delegation_id === it.delegation_id)
          : undefined;
        const rowTerm = conf?.term ?? del?.term;
        return rowTerm === t.term;
      }).length;

      return {
        term: t.term,
        year: yr,
        agreements_signed_in_year,
        agreements_active_in_year,
        projects_in_year,
        outbound_students,
        outbound_lecturers,
        inbound_students,
        special_participants,
        delegations,
        conferences,
        interpretation_tasks,
      };
    });
}
