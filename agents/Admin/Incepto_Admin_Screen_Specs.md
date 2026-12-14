Sessions

10A · Session Mgmt

10B · Dual Notes

10C · Google Meet

Documents

11A · Doc Uploads

11B · Recycle Bin

11C · Student Detail

Notifications

14A · Notifications

Programme

20A · Phase Structure

21A · DBA Blocks

20B · Resume/Revisit

20C · Achievements

20D · Cohort Mgmt

20E · Mentor Workload

20F · Email Templates

20G · Admissions

Students

30A · Enrolment

30B · Student Profile

30C · Payments

Admin

30D · Roles

Calendar

Calendar Full View

10A — Session Management

Schedule, timeline, admin actions per session · §10A

Students › **Priya Sharma** › Sessions Incepto Crest

Dashboard

Sessions

Timeline

Notes

Documents

All

P0 · Foundation

P1 · Exploration

P2 · Build

P3 · Launch

P4–P8

All

D · Diagnostic

B1 · Problem Stmt

B2 · Lit & Gap

B3 · Research Q

B4 · Methodology

B5–6 · Contribution

★ Audit

| # | Date | Time | Type | Mentor | Status | Meet Link | Actions |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | 12 Sep 2026 | 10:00 AM | Orientation | Dr. Pavitra | Completed | Expired |  |
| S-02 | 19 Sep 2026 | 10:00 AM | Discovery | Dr. Pavitra | Completed | Expired |  |
| S-03 | 26 Oct 2026 | 11:00 AM | Goal Setting | Dr. Pavitra | **Upcoming** |  |  |
| S-04 | 2 Nov 2026 | 10:00 AM | Skills Audit | Dr. Pavitra | Scheduled | No link yet |  |
| S-05 | 9 Nov 2026 | 10:00 AM | Industry Map | Dr. Pavitra | Scheduled | Not set |  |

P0 · Foundation — 2 of 5 sessions complete 40%

Spec · §10A Session Management

DB Table

sessions (id, student_id, phase_id, session_no, scheduled_at, session_type, meet_url, status, completed_at, created_by)

Session Status

scheduled → upcoming → completed | cancelled | missed

Admin Actions

Create, Edit (date/time/type), Cancel, Mark Completed, Add Notes, Attach Meet URL

Phase tabs

Filter sessions by phase; count badge per tab shows total / completed

Join button logic

Active 15 min before → 30 min after scheduled_at. Requires meet_url. See §10C.

Session numbering

PhD — Rise: S-01…S-13 · Climb: S-01…S-18 · Crest: S-01…S-24 · Soar: S-01…S-50.\
DBA — Focus: S-01…S-10 · Comprehensive: S-01…S-20. Auto-increment on creation.

programme_type

enrolments.programme_type ENUM('phd','dba') — controls which phase/block tab set renders. Admin panel reads this field on student load.

**⚠ No auto-Meet creation.** Pavitra pastes the Meet URL manually. System alerts admin if upcoming session has no meet_url 48 hrs before. See §10C for full alert spec.

10B — Dual Mentor Notes

student_feedback vs internal_notes · RLS enforcement · API security · §10B

Viewing student: ISC-2026-0041 ↳ sessions.student_id = selected student

Students › **Priya Sharma** › Session S-03 Notes

All Sessions

S-03 Notes

Student Feedback

Visible to Student

student_feedback column

This note is included in the **student API response**. Keep it constructive and student-appropriate.

Internal Notes

🔒 Mentor-Only

internal_notes column · RLS: mentor + admin only

⚠ NEVER included in student API. RLS-enforced at database level.

Note Version History

Current · 23 Oct 2026 11:42 · Dr. Pavitra

23 Oct 2026 10:15 · Dr. Pavitra

22 Oct 2026 18:30 · Dr. Pavitra (draft)

Spec · §10B Dual Notes System

DB Schema

session_notes (\
id uuid PRIMARY KEY,\
session_id uuid REFERENCES sessions,\
student_feedback text, -- visible to student\
internal_notes text, -- mentor + admin only\
created_by uuid,\
updated_at timestamptz,\
version int DEFAULT 1\
)

**🔴 RLS Policy — internal_notes** student_feedback: SELECT allowed for authenticated (student reads own row)\
internal_notes: SELECT only for role IN ('mentor','administrator','developer')\
Student API endpoint MUST exclude internal_notes column entirely — use a DB view or column exclusion.

**📌 API Security Rule** The student-facing /api/sessions/:id/notes endpoint must use:\
\
SELECT id, student_feedback FROM session_notes WHERE session_id = $1\
\
Never SELECT * — a misconfigured query would leak internal_notes.

Versioning

Append-only log in session_notes_log table. On every UPDATE, trigger inserts old row into log with editor + timestamp.

Admin view

Both columns editable. Red/green visual distinction. Internal notes show warning banner.

Student view

Only student_feedback displayed. No indication internal notes exist.

10C — Google Meet Integration

Manual workflow · Join button state machine · 48-hr alert · §10C

Meet Link — State Machine

📅

Session Scheduled

No meet_url

→

⚠️

48h Alert Fires

If no URL still

→

🔗

URL Pasted

meet_url saved

→

🟢

Join Button Active

−15 min to +30 min

→

⏱

Link Expired

+30 min after

Student: Session:

Timezone: sessions.scheduled_at stored in UTC

Sessions › **S-04 · Priya Sharma** · 2 Nov 2026 10:00 AM IST

Needs Meet Link

Session Details

Meet Setup

Notes

Documents

**⚠ Alert: Session in 9 days — no Meet link added yet.** Please paste the Google Meet URL below before the 48-hour deadline (31 Oct 2026 10:00 AM). After that, the student receives an alert notification.

Add Google Meet Link

Google Meet URL

Must be a valid meet.google.com URL. Validated on save. Stored in sessions.meet_url.

How Meet Links Work

Who creates link

Dr. Pavitra / admin — manually, in Google Meet or Google Calendar

Where to paste

This field. Or in the session edit form. Stored as plain URL.

Student sees

Join button in dashboard, active window: 15 min before → 30 min after session

URL validation

Regex: ^https://meet\\.google\\.com/\[a-z\]{3}-\[a-z\]{4}-\[a-z\]{3}$

Join Button States (Student View Preview)

No URL / too early

URL missing \<48h out

Active window

+30 min after

Spec · §10C Google Meet

DB field

sessions.meet_url TEXT, sessions.meet_added_at TIMESTAMPTZ, sessions.meet_added_by UUID

Active window

scheduled_at − 15 min ≤ NOW() ≤ scheduled_at + 30 min AND meet_url IS NOT NULL

48h alert trigger

Cron job every 30 min. If session.scheduled_at − NOW() ≤ 48h AND meet_url IS NULL → insert admin notification (type: 'meet_missing')

Student notification

When meet_url added: insert student notification (type: 'session_meet_added'). No notification if added >48h in advance.

No Google API

System does NOT integrate with Google Calendar API. URL is a plain text field. No OAuth required.

11A — Document Uploads

uploaded_by · visible_to_student flag · deleted_at · §11A

Documents › **All Students**

documents.student_id filtered

Sessions

Documents

Recycle Bin

📎

Drop files here or click to upload

PDF, DOCX, PPTX, JPG, PNG — max 10MB per file

| File Name | Type | Uploaded By | Date | Visible to Student | Session | Actions |
| --- | --- | --- | --- | --- | --- | --- |
| 📄 Priya_Goals_Draft.pdf | PDF | Dr. Pavitra | 19 Oct 2026 | [x]  Visible | S-02 |  |
| 📊 SkillsAudit_Internal.xlsx | XLSX | Dr. Pavitra | 23 Oct 2026 | [ ]  Hidden | — |  |
| 📝 Session1_Orientation_Notes.docx | DOCX | Priya Sharma | 12 Sep 2026 | [x]  Visible | S-01 |  |

Spec · §11A Document Uploads

DB Table

documents (id, student_id, session_id NULLABLE, file_name, file_url, file_type, file_size_bytes, uploaded_by, visible_to_student BOOL DEFAULT TRUE, deleted_at TIMESTAMPTZ, created_at)

Storage

Supabase Storage bucket: documents/{student_id}/{year}/{filename}. Signed URLs (1-hour expiry) for download.

visible_to_student

Admin toggle. When FALSE: doc excluded from student API. Student never sees it or knows it exists.

uploaded_by

UUID → users table. Displayed as mentor name or student name in admin view.

Soft delete

Sets deleted_at = NOW(). File remains in storage. See §11B for Recycle Bin.

Max file size

10MB enforced client-side and in Supabase storage policy.

11B — Document Recycle Bin

Soft-delete → 30-day retention → auto hard-delete · §11B

Documents › **Recycle Bin**

Files auto-deleted after 30 days

Sessions

Documents

🗑 Recycle Bin

**Recycle Bin — 30-day retention.** Files deleted more than 30 days ago are automatically hard-deleted by a nightly cron job. Restore before then to recover.

| File Name | Student | Deleted By | Deleted At | Expires | Actions |
| --- | --- | --- | --- | --- | --- |
| 📄 OldCV_Draft.pdf | Priya Sharma | Dr. Pavitra | 15 Oct 2026 | Expires 14 Nov 2026 (22 days) |  |
| 📊 CareerMap_v1.xlsx | Rohan Mehta | Rohan Mehta | 1 Oct 2026 | Expires 31 Oct 2026 (8 days) |  |

Spec · §11B Recycle Bin

Soft delete

sets documents.deleted_at = NOW(). File remains in Supabase Storage.

Hard delete cron

Nightly job: DELETE FROM documents WHERE deleted_at \< NOW() − INTERVAL '30 days'. Then delete from storage bucket.

Restore action

sets deleted_at = NULL. File reappears in document list immediately.

Admin-only

Students cannot see recycle bin. Admins see all deleted docs across all students.

Expiry warning

Amber: >14 days left. Red: ≤14 days left. Calculated as: deleted_at + 30 days − NOW().

11C — Student Detail & Lifecycle Controls

Full student profile · Sessions · Documents · Payments · Feedback · Audit log · §11C

ADMIN ONLY — NEVER SHOWN TO STUDENTS

Navigate to:

Student 2 of 12

A

Ananya Sharma

ACTIVE

🎓 ISC-2025-0042 📋 Soar Programme · Cohort 2025-A 👩‍🏫 Mentor: Dr. Priya Mehta 📅 Enrolled: 5 Jan 2025

7

Sessions done

P2

Current phase

72

DIMS score

✓

Payments current

LIFECYCLE ACTIONS

DIMS Score Breakdown

Idea Clarity

15/20

Academic Foundation

14/20

Programme Clarity

17/20

Life Readiness

12/20

Drive & Purpose

14/20

Total DIMS 72 / 100

Phase Progress (Soar · 50 sessions)

✓ P0 Integrity & Orientation

✓ P1 Research Idea

→ P2 Literature (in progress)

P3 Full Research Proposal

P4 Supervisor Strategy

P5 Methodology Chapter

P6 Data & Fieldwork

P7 Writing

P8 Viva Preparation

§SD-ADMIN-INTEGRATION · Two-way data binding

Shared key

enrolments.student_id = auth.uid() — every student query is scoped by RLS to the same UUID the admin reads.

Admin writes

Admin sets enrolments.status = 'deferred' → Supabase Realtime NOTIFY → student dashboard re-queries enrolments WHERE student_id = auth.uid() → banner renders immediately (no page reload required).

Document visibility

student-documents bucket, path: {student_id}/{phase_slug}/{filename}. Admin has service-role read on the bucket; student has RLS-scoped read on own prefix only. Admin §11A table and student My Documents screen query the same documents table WHERE student_id = :id.

Feedback propagation

Mentor writes to session_feedback (session_id, content, created_by). Student Feedback & Prep screen queries session_feedback JOIN sessions WHERE sessions.student_id = auth.uid(). No extra column or flag needed — same rows, different RLS perspective.

Payment status

invoices table — admin edits status ('unpaid'→'paid'); student Payments screen queries WHERE student_id = auth.uid(). Realtime subscription on invoices updates badge count in student sidebar.

DIMS score

dims_responses (student_id, dimension, score, recorded_at) — admin can see and edit; student sees read-only aggregate. No separate table needed.

7 of 50 sessions completed

| Sess # | Phase | Scheduled | Status | Mentor | Feedback |
| --- | --- | --- | --- | --- | --- |
| S01 | P0 | 12 Jan 2025 | Completed | Dr. Priya Mehta | ✓ Filed |
| S02 | P0 | 19 Jan 2025 | Completed | Dr. Priya Mehta | ✓ Filed |
| S07 | P2 | 5 Oct 2025 | Completed | Dr. Priya Mehta | ⚠ Pending |
| S08 | P2 | 28 Oct 2026 | Upcoming | Dr. Priya Mehta | — |

§SD-SESSIONS · sessions table (relevant columns)

email trigger

sessions.scheduled_at (NOT starts_at). Supabase Edge Function fires 24 h before: SELECT * FROM sessions WHERE scheduled_at BETWEEN NOW() AND NOW() + INTERVAL '25 hours' AND reminder_sent = false → send via Resend API → set reminder_sent = true.

RLS

Students see own sessions: auth.uid() = student_id. Mentors see their sessions: auth.uid() = mentor_id. Admins have service-role bypass.

4 files across 2 phases · 1 withdrawn (soft-deleted)

| File | Phase | Uploaded | Status | Actions |
| --- | --- | --- | --- | --- |
| 📄 Ethics Declaration Form.pdf | P0 | 15 Oct 2026 | Reviewed ✓ |  |
| 📄 Literature Map v1.pdf Withdrawn | P2 | 2 Oct 2026 | Withdrawn by student |  |
| 📄 Literature Map v2.pdf | P2 | 10 Oct 2026 | Pending review |  |

§11C-DOCS · Admin document actions

Restore soft-delete

UPDATE documents SET withdrawn_by_student = false, withdrawn_at = NULL WHERE id = :doc_id — file remains in storage; student regains visibility immediately via RLS re-read.

Hard delete

Admin-only. DELETE FROM documents WHERE id = :doc_id → then supabase.storage.from('student-documents').remove(\[path\]). Only available after 90-day grace (see §11B) OR explicit admin override. Requires RBAC role = 'administrator'.

Admin upload

Admin can upload a file on behalf of student (e.g. a corrected template). Sets documents.uploaded_by_admin = true, actor_id = auth.uid(). Student sees it labelled "Uploaded by admin".

| Invoice ID | Description | Amount | Due | Status | Actions |
| --- | --- | --- | --- | --- | --- |
| INV-2025-001-A | Registration fee | ₹10,000 | 15 Jan 2025 | Paid |  |
| INV-2025-002-A | Term 1 fee | ₹45,000 | 1 Mar 2025 | Paid |  |
| INV-2025-003-A | Term 2 fee | ₹45,000 | 1 Nov 2026 | Overdue |  |

Session S07 — P2 Literature

Dr. Priya Mehta · 5 Oct 2026 · Student has not read yet

Mentor feedback pending student read

Ananya has made good progress on her literature map but needs to expand coverage of post-colonial education frameworks. Suggested three additional papers from the reading list...

Session S06 — P2 Literature

Dr. Priya Mehta · 18 Sep 2026 · Read by student

Read ✓

Strong engagement this session. Literature review structure is taking shape...

All lifecycle events · enrolment_events table · chronological (most recent first)

| Timestamp | Event | Actor | Note |
| --- | --- | --- | --- |
| 2026-10-23 09:14 IST | status_updated | Admin · Authorised Signatory | Reactivated from deferred |
| 2026-09-01 11:30 IST | deferred | Admin · Authorised Signatory | Student requested deferral — family emergency. Approved for 6 weeks. |
| 2025-01-05 10:00 IST | enrolled | System | Initial enrolment · Soar Programme · Cohort 2025-A |

§11C-LIFECYCLE · enrolments.status ENUM + enrolment_events table

status ENUM (full)

'active' | 'deferred' | 'reactivated' | 'completed' | 'withdrawn' | 'suspended' | 'archived' — stored on enrolments.status (TEXT with CHECK constraint or pg ENUM type).

Defer

status = 'deferred', deferred_at = NOW(), deferred_reason = :note. Student dashboard shows amber banner; upload zone + Join button locked; sessions still visible read-only.

Reactivate

status = 'reactivated' (then → 'active' after 1st session post-reactivation, OR immediately if admin decides). reactivated_at = NOW(). Green banner shown briefly on student dashboard.

Mark Complete

status = 'completed', completed_at = NOW(). Student dashboard shows alumni mode (read-only gold banner). All uploads/sessions locked. Certificate issuance triggered if automated.

Withdraw

status = 'withdrawn', withdrawn_at = NOW(), withdrawal_reason = :note. 90-day grace period: auto_archive() PG function sets status='archived' WHERE withdrawn_at \< NOW() - INTERVAL '90 days'. Student sees red banner; access locked.

Suspend

status = 'suspended', suspended_at = NOW(), suspension_reason = :note. Admin hold — immediate lock. Student sees red dashed border banner. No grace period; must be explicitly reactivated.

Archive

status = 'archived'. Final state. Happens automatically after 90-day withdrawn grace period (pg function) OR manual admin action. Data retained, zero access for student, excluded from active dashboards.

enrolment_events table

id UUID PK · enrolment_id UUID FK → enrolments.id · event_type TEXT · actor_id UUID FK → profiles.id · note TEXT · created_at TIMESTAMPTZ DEFAULT NOW(). Every lifecycle action inserts a row here (trigger or application layer). RLS: admin can read all; student cannot read this table.

auto_archive function

CREATE OR REPLACE FUNCTION auto_archive() RETURNS void AS $$ UPDATE enrolments SET status='archived' WHERE status='withdrawn' AND withdrawn_at \< NOW() - INTERVAL '90 days'; $$ LANGUAGE sql; — scheduled via pg_cron or Supabase Edge Function cron trigger (daily at 02:00 UTC).

⏸

Defer enrolment?

This pauses the student's programme. They will see an amber banner on their dashboard and cannot join sessions or upload documents until reactivated.

Reason / note (required — written to audit log)

14A — Notifications System

Table schema · 6 trigger types · Admin notification log · §14A

Admin Notification Log

📅

Meet link missing — Priya Sharma S-04

Session in 9 days · No meet_url added · **meet_missing**

23 Oct 2026 09:00 AM

📈

Phase completion ready — Rohan Mehta

P0 all sessions complete · Admin review required · **phase_complete**

22 Oct 2026 06:00 PM

📎

Document uploaded — Priya Sharma

Session1_Orientation_Notes.docx · **document_uploaded**

12 Sep 2026 11:30 AM

⚙️

Phase resumed — Rohan Mehta (admin action)

P1 → P0 by Dr. Pavitra · Reason logged · **phase_resumed**

10 Sep 2026 03:15 PM

Student Notification Preview (Priya Sharma)

What the student sees in their dashboard

🎥

Your next session is tomorrow

S-03 · Goal Setting · 26 Oct 2026 11:00 AM

📄

New document shared with you

Priya_Goals_Draft.pdf · by Dr. Pavitra

🎉

You've completed Phase 0!

Foundation phase complete · Starting Exploration

Spec · §14A Notifications

notifications (\
id uuid PRIMARY KEY,\
student_id uuid REFERENCES students -- NULL = admin-only notification\
admin_only boolean DEFAULT false,\
type text NOT NULL, -- see trigger types below\
title text NOT NULL,\
body text,\
created_at timestamptz DEFAULT now(),\
read_at timestamptz, -- NULL = unread\
action_url text -- deep link path in dashboard\
)

Trigger Types

| type value | Who receives | Trigger |
| --- | --- | --- |
| session_upcoming | Student | 24h before session |
| session_meet_added | Student | meet_url saved ≤48h out |
| document_shared | Student | visible_to_student set TRUE |
| phase_advanced | Student | Phase completion confirmed |
| meet_missing | Admin only | Cron: session \<48h, no URL |
| phase_complete | Admin only | All phase sessions done |

Implementation Notes

Read state

read_at = NOW() when student opens notification panel. Unread count = COUNT WHERE read_at IS NULL.

Admin log

admin_only=TRUE notifications shown in admin notification log, not in student dashboard.

No email (MVP)

All notifications are in-app only for MVP. Email integration is post-MVP. See §20F for email templates.

RLS

Students SELECT only WHERE student_id = auth.uid(). Admin sees all.

Send Manual Notification

Push a custom in-app notification to one student or an entire cohort · type value = admin_manual

Send To *

Notification Title *

Keep under 80 characters · shown as the notification headline

Message Body

Deep Link (optional)

If set, tapping the notification takes the student directly to that section. Leave blank to show notification only.

**Cohort sends are bulk INSERTs.** One notifications row is inserted per student. For Autumn 2026 (12 students) this creates 12 rows. Always preview the recipient count before sending. Sent notifications cannot be unsent — they appear in the student's inbox immediately.

20A — Programme Structure (PhD Phases & DBA Blocks)

PhD phases P0–P8 · DBA blocks D, B1–B6, ★Audit · Programme session counts · §20A

PhD Programmes

Incepto Rise

13

sessions · 3–5 months · ₹75,000

P0–P4 (Basic) · Ends at Supervisor Strategy

4 deliverables · 2 reviews · 3 approval gates

Incepto Climb

18

sessions · 5–7 months · ₹1,10,000

P0–P4 (Full) + P5 Foundation · Methodology intro

6 deliverables · 3 reviews · 4 approval gates

Incepto Crest

24

sessions · 8–10 months · ₹1,55,000

P0–P5 (Full) · Methodology chapter draft approved

8 deliverables · 5 reviews · 5 approval gates

Incepto Soar

50

sessions · 24 months · ₹2,75,000

P0–P8 · Full PhD journey to Viva

12+ deliverables · 10+ reviews · 8 approval gates

DBA Programmes

DBA Focus

8–10

sessions · 2–4 months · ₹2,00,000 / $2,800

D · B1–B6 · ★ Audit · All 8 blocks

For candidates with clear professional problem & institutional access

DBA Comprehensive

16–20

sessions · 5–8 months · ₹2,40,000 / $3,200

All Focus blocks + C1–C5 (Programme Selection → Transition)

For candidates who need programme matching & application support

PhD Phase Coverage by Programme

| Phase | Name | Rise 13 sessions | Climb 18 sessions | Crest 24 sessions | Soar 50 sessions |
| --- | --- | --- | --- | --- | --- |
| P0 | Integrity & Orientation | ✅ | ✅ | ✅ | ✅ |
| P1 | Research Idea | ✅ | ✅ | ✅ | ✅ |
| P2 | Literature | ✅ | ✅ | ✅ | ✅ |
| P3 | Full Research Proposal | ✅ | ✅ | ✅ | ✅ |
| P4 | Supervisor Strategy | Basic | Full + Meth Intro | Full + Meth Intro | Full + Meth Intro |
| P5 | Methodology Chapter | — | Foundation only | ✅ Full + Draft | ✅ Full + Draft |
| P6 | Data & Fieldwork | — | — | — | ✅ |
| P7 | Writing (Chapter by Chapter) | — | — | — | ✅ |
| P8 | Viva Preparation | — | — | — | ✅ |

Shaded rows (P6–P8) are Incepto Soar exclusive.

DBA Block Coverage by Tier

| Block | Name | Focus 8–10 sessions | Comprehensive 16–20 sessions |
| --- | --- | --- | --- |
| D | Diagnostic | ✅ | ✅ |
| B1 | Problem Statement | ✅ | ✅ |
| B2 | Literature & Gap | ✅ | ✅ |
| B3 | Research Question | ✅ | ✅ |
| B4 | Methodology | ✅ | ✅ |
| B5–6 | Contribution & Implications | ✅ | ✅ |
| ★ | Golden Thread Audit | ✅ | ✅ |
| C1 | Programme Selection | — | ✅ |
| C2 | Supervisor Matching | — | ✅ |
| C3 | SOP & CV | — | ✅ |
| C4 | Interview Preparation | — | ✅ |
| C5 | Early-Doctorate Transition | — | ✅ |

Pink rows (C1–C5) are DBA Comprehensive exclusive.

View phase progress for:

PS

Priya Sharma

Incepto Crest · Autumn 2026 Cohort · Mentor: Dr. Pavitra

Incepto Crest Currently P0

Phase Timeline — Incepto Crest (24 sessions)

P0\
2 sessions

P1\
4 sessions

P2\
3 sessions

P3\
4 sessions

P4\
5 sessions

P5\
6 sessions

| Phase | Name | Sessions | Started At | Completed At | Status |
| --- | --- | --- | --- | --- | --- |
| P0 | Integrity & Orientation | 2 | 12 Oct 2026 | — | In Progress (1/2) |
| P1 | Research Idea | 4 | — | — | 🔒 Locked |
| P2 | Literature | 3 | — | — | 🔒 Locked |
| P3 | Full Research Proposal | 4 | — | — | 🔒 Locked |
| P4 | Supervisor Strategy | 5 | — | — | 🔒 Locked |
| P5 | Methodology Chapter | 6 | — | — | 🔒 Locked |

RS

Rahul Singh

DBA Focus · Autumn 2026 Cohort · Mentor: Dr. Pavitra

DBA Focus Block D In Progress

Block Timeline — DBA Focus (8–10 sessions)

D\
Diagnostic

B1\
Problem

B2\
Lit & Gap

B3\
Res. Q

B4\
Method.

B5–6\
Contribution

★\
Audit

| Block | Name | Sessions | Started At | Completed At | Status |
| --- | --- | --- | --- | --- | --- |
| D | Diagnostic | 1 | 12 Oct 2026 | — | In Progress |
| B1 | Problem Statement | 1–2 | — | — | 🔒 Locked |
| B2 | Literature & Gap | 1–2 | — | — | 🔒 Locked |
| B3 | Research Question | 1 | — | — | 🔒 Locked |
| B4 | Methodology | 1–2 | — | — | 🔒 Locked |
| B5–6 | Contribution & Implications | 2 | — | — | 🔒 Locked |
| ★ | Golden Thread Audit | 1 | — | — | 🔒 Locked |

Spec · §20A Programme Structure

phases table

phases (id, programme_id, phase_no INT, label TEXT, block_code VARCHAR(10), session_count INT, description)

phase_assignments

phase_assignments (id, student_id, phase_id, started_at, completed_at, status, resumed_by, resumed_at, resume_reason)

PhD phase counts

Rise: P0–P4 (13 sessions) · Climb: P0–P5 foundation (18 sessions) · Crest: P0–P5 full (24 sessions) · Soar: P0–P8 (50 sessions)

DBA block counts

Focus: D + B1–B6 + ★Audit (8–10 sessions) · Comprehensive: all Focus + C1–C5 (16–20 sessions). block_code stores D, B1, B2, B3, B4, B5, B6, AUDIT, C1–C5.

programme_type

enrolments.programme_type ENUM('phd','dba') — controls whether phase or block view renders

dba_tier

enrolments.dba_tier ENUM('focus','comprehensive') NULLABLE — determines whether C1–C5 blocks are included

Cohort system

4 cohorts per year — Winter (Jan–Mar) · Spring (Apr–Jun) · Summer (Jul–Sep) · Autumn (Oct–Dec). cohorts table: (id, name TEXT, season ENUM, year INT, programme_id, starts_at DATE, ends_at DATE)

Advancement rule

Phase/block advances when all sessions in that phase have status = 'completed'. Admin confirms — not automatic.

Locking

Next phase/block locked until previous status = 'completed'. No skipping.

Resume/Revisit

See §20B. Administrator-only. Requires reason. Logged in audit trail.

21A — DBA Block Structure

6 proposal blocks · Focus (8–10 sessions) · Comprehensive (16–20 sessions) · §21A

DBA Focus DBA Comprehensive

DBA Focus

8–10 sessions · 2–4 months

Covers the 6 proposal blocks + Diagnostic + Golden Thread Audit. Designed for candidates who already have strong institutional access and a clear professional problem.

India ₹2,00,000 US $2,800

DBA Comprehensive

16–20 sessions · 5–8 months

All Focus blocks + 5 extra components: Programme Selection, Supervisor Matching, SOP/CV, Interview Prep, Early-Doctorate Transition Support.

India ₹2,40,000 US $3,200

Block Structure — All Tiers

| Block | Name | Description | Focus | Comprehensive | Approx Sessions |
| --- | --- | --- | --- | --- | --- |
| D | Diagnostic & Problem Framing | Define professional context, the real-world problem, and DBA's unique contribution | ✓ | ✓ | 1–2 |
| B1 | Problem Statement | Articulate what is broken, why it matters, why you are the right researcher | ✓ | ✓ | 1–2 |
| B2 | Literature & Gap | Practitioner and academic literature review; what is known, unknown, practically missing | ✓ | ✓ | 1–2 |
| B3 | Research Question | Precise, answerable research question grounded in professional practice | ✓ | ✓ | 1 |
| B4 | Methodology | Action research, case study, or mixed methods design appropriate to management practice | ✓ | ✓ | 1–2 |
| B5–6 | Contribution & Feasibility | Original contribution to management practice; access, ethics, timeline feasibility | ✓ | ✓ | 1–2 |
| ★ | Golden Thread Audit | Full proposal review — does every block connect coherently from problem to contribution? | ✓ | ✓ | 1 |
| C1 | Programme Selection & Fit | Best-fit DBA programmes globally — research focus, supervisor alignment, format | — | ✓ | 2–3 |
| C2 | Supervisor Matching | Research potential supervisors; craft tailored outreach; manage responses | — | ✓ | 2 |
| C3 | SOP & Academic CV | Statement of Purpose and CV shaped for doctoral admissions panels | — | ✓ | 2 |
| C4 | Interview Preparation | Mock interviews, panel Q&A practice, admissions confidence | — | ✓ | 2 |
| C5 | Early-Doctorate Transition | First-semester support — supervisor expectations, workload as a senior professional | — | ✓ | 2–3 |

Pink rows = Comprehensive-only components

Spec · §21A DBA Block Structure

DB field

enrolments.programme_type ENUM('phd','dba') — when 'dba', show block UI instead of phase UI everywhere in admin

DBA tier field

enrolments.dba_tier ENUM('focus','comprehensive') — determines session cap and whether C1–C5 blocks are active

Block vs Phase

DBA uses blocks (B1–B6 + D + Audit + C1–C5 for Comprehensive). The phases table should support both — add a programme_type column and a block_code column (D, B1, B2, B3, B4, B5, B6, AUDIT, C1–C5).

Session numbering

DBA Focus: S-01…S-10 · DBA Comprehensive: S-01…S-20. Same sessions table, same structure.

Admin display rule

If enrolments.programme_type = 'dba': show block tabs (D, B1–B6, ★Audit, C1–C5) instead of phase tabs (P0–P8) in all session/progress screens. Phase pie chart → block progress bar.

No PhD phases for DBA

DBA students never have P0–P8. Do not create phase records for them. The phases table uses programme_type to distinguish.

**📌 Schema addition needed** Add to enrolments table: programme_type ENUM('phd','dba') NOT NULL DEFAULT 'phd' and dba_tier ENUM('focus','comprehensive') NULLABLE (null for PhD students). Also add block_code VARCHAR(10) to the phases table to support DBA block tracking.

20B — Resume / Revisit Controls

Administrator-only · Audit trail · Reason required · §20B

**🔴 Administrator-Only Actions.** Resume and Revisit controls are restricted to users with role = 'administrator'. Editors, Mentors and Developers cannot access these controls. Enforce via RLS and UI RBAC check.

Students › **Rohan Mehta** › Phase Management Incepto Climb

Sessions

Phase Mgmt

Audit Log

Current Phase: P1 · Exploration

Started 5 Oct 2026 · 1 of 4 sessions complete

Phase History

| Phase | Full Phase Name | Started | Completed | Sessions | Action Taken |
| --- | --- | --- | --- | --- | --- |
| P0 | Integrity & Orientation | 1 Sep 2026 | 4 Oct 2026 | 2/2 | — |
| P0 Revisit | Integrity & Orientation | 5 Oct 2026 | 9 Oct 2026 | 1 extra | ↩ Revisit by Dr. Pavitra · "Student needed more clarity on career direction before moving to P1" |
| P1 | Research Idea | 10 Oct 2026 | — | 1/4 | Current |

Initiate Phase Action

↩ Revisit (Go Back)

Move student back to a previous phase. All sessions in that phase are re-opened. Current phase is paused.

▶ Resume (Move Forward)

Advance student to the next phase without completing all sessions. Use when sessions are waived by admin decision.

Spec · §20B Resume / Revisit

RBAC

role = 'administrator' only. UI hides buttons for other roles. Backend RLS enforces.

Revisit action

Sets current phase_assignment.status = 'paused'. Creates new phase_assignment row for target phase with reason + resumed_by + resumed_at.

Resume action

Marks current phase_assignment.completed_at = NOW() (even if sessions not all done). Creates next phase_assignment. Logs reason.

Audit trail

phase_audit_log (id, student_id, action, from_phase_id, to_phase_id, reason TEXT NOT NULL, performed_by, created_at)

Reason required

Backend validates: reason must be ≥ 10 characters. UI disables confirm button until filled.

Student notification

Insert notification type 'phase_resumed' or 'phase_advanced' after action completes.

20C — Achievements vs Scholar Vault

Distinction between milestone badges and persistent output vault · §20C

🏅 Achievements badges

Auto-awarded milestone badges. Cannot be removed or added manually.

🌱

First Session

Awarded 12 Sep 2026

🗺️

Phase 0 Complete

In progress

🧭

Goal Setter

Locked

⭐

Document Pro

Locked

**Admin: View only.** Achievements are auto-triggered by system events. No manual award or removal.

🗄️ Scholar Vault outputs

Persistent repository of key programme outputs. Manually curated by admin/mentor.

Career Goals Statement

Added from S-03 · Oct 2026

Mentor Network List (Draft)

Added from S-02 · Sep 2026

**Admin: Add/Remove outputs.** Scholar Vault items are documents or notes promoted here manually. They persist and are always visible to the student in their profile.

Spec · §20C Achievements vs Scholar Vault

Achievements DB

achievement_types (id, slug, title, icon, trigger_event)\
student_achievements (id, student_id, achievement_type_id,\
awarded_at, triggered_by TEXT)

Trigger events

session_completed, phase_completed, document_uploaded, goal_set, programme_enrolled

Scholar Vault DB

scholar_vault_items (id, student_id, document_id NULLABLE,\
note_text NULLABLE, title, added_by, added_at,\
removed_at NULLABLE)

Key distinction

Achievements = auto-awarded, immutable. Scholar Vault = manually curated, can be removed.

20D — Cohort Management

Group students into cohorts · Bulk actions · Cohort-level analytics · §20D

| Cohort | Programme | Start Date | Students | Avg Progress | Status | Actions |
| --- | --- | --- | --- | --- | --- | --- |
| Crest · Oct 2026 | Incepto Crest | 12 Sep 2026 | 8 students | 38% | Active |  |
| Rise · Aug 2026 | Incepto Rise | 3 Aug 2026 | 5 students | 72% | Active |  |
| Climb · Jun 2026 | Incepto Climb | 5 Jun 2026 | 6 students | 95% | Completing |  |
| DBA Focus · Oct 2026 | DBA Focus | 12 Oct 2026 | 2 students | 15% | Active |  |
| DBA Comp · Oct 2026 | DBA Comp | 18 Oct 2026 | 1 student | 8% | Active |  |

Create New Cohort

Season *

Year *

Auto-generates name: Autumn 2027

Programme *

Max Capacity

Soft limit — admin can override. Warning shown when reached.

Intake Opens *

Intake Closes *

Cohort will appear as: **Autumn 2027 · Incepto Crest** across all dropdowns once created.

Spec · §20D Cohort Management

cohorts table

cohorts (id UUID PK, name TEXT e.g. 'Autumn 2026', season ENUM('winter','spring','summer','autumn'), year INT, programme_id UUID NULLABLE, starts_at DATE, ends_at DATE, capacity INT, status ENUM('open','active','closed','archived'), created_by UUID, created_at)

Cohort name

Auto-generated: '{Season} {Year}'. Unique per season+year+programme combination. Displayed as 'Autumn 2026 (Oct–Dec)' in student-facing UI.

Season → months

Winter = Jan–Mar · Spring = Apr–Jun · Summer = Jul–Sep · Autumn = Oct–Dec. starts_at and ends_at set automatically from season+year.

Mixed cohort

programme_id = NULL means the cohort accepts students from any programme. Still grouped by the cohort name for bulk actions.

Bulk actions

Email All (triggers §20F template modal), Export CSV, Assign Default Mentor.

Avg Progress

Calculated: AVG(completed_sessions / total_sessions) per cohort. Refreshed on page load.

20E — Mentor Workload View

Sessions this week · Student load per mentor · Upcoming sessions · §20E

Your Workload

YOU · Dr. Pavitra Mishra

Logged-in admin: auth.uid() → **Dr. Pavitra Mishra**. Left card always shows the logged-in user's own load.

12

Active Students

4

Sessions This Week

2

Notes Pending

Your Upcoming Sessions

Priya Sharma · S-03 26 Oct 11:00

Rohan Mehta · S-05 27 Oct 10:00

Aisha Khan · S-08 28 Oct 14:00

All Mentor Load Overview

Admin-only view. enrolments.mentor_id grouped by mentor. You are highlighted below.

| Mentor | PhD | DBA | Total | This Week | Notes Due |
| --- | --- | --- | --- | --- | --- |
| **Dr. Pavitra Mishra** YOU | 10 | 2 | 12 | 4 sessions | 2 |
| Neha Tewari | 0 | 0 | 0 | — | — |
| + Add Mentor | — | — | — | — | — |

**Note:** A mentor logging in sees only their own students. This full table is admin-only. enrolments.mentor_id = auth.uid() in mentor RLS.

Spec · §20E Mentor Workload

Data source

sessions JOIN users ON sessions.mentor_id. Filtered by THIS_WEEK range and NEXT 7 DAYS.

Notes pending

COUNT sessions WHERE status='completed' AND id NOT IN (SELECT session_id FROM session_notes WHERE student_feedback IS NOT NULL)

RBAC

Full workload view: administrator only. A mentor logs in and sees only their own students and sessions.

20F — Email Template Management

Post-MVP · Template library · Variable substitution · §20F

Post-MVP

**📅 Post-MVP Feature.** Email templates are scoped for Phase 2 build. In MVP, all communication is manual (WhatsApp/personal email). This screen is included for Aishu to understand the intended data model.

Template Library (Post-MVP)

| Template Name | Trigger | Variables | Status |
| --- | --- | --- | --- |
| Welcome Email | programme_enrolled | {{student_name}}, {{programme_name}}, {{mentor_name}}, {{first_session_date}} | Draft |
| Session Reminder | session_upcoming (24h) | {{student_name}}, {{session_no}}, {{session_date}}, {{meet_url}} | Draft |
| Phase Complete Congratulations | phase_complete | {{student_name}}, {{phase_name}}, {{next_phase_name}} | Draft |
| Programme Completion | programme_complete | {{student_name}}, {{programme_name}}, {{certificate_url}} | Draft |
| Cohort Announcement | cohort_announcement | {{student_name}} + custom body per send | Draft |

Spec · §20F Email Templates

DB

email_templates (id, slug, name, subject, body_html, body_text, variables JSON, active BOOL)

Engine

Handlebars or Mustache variable substitution. Variables listed in templates.variables JSON array.

Send method

Supabase Edge Function calls Resend API (or similar). Triggered by notification event or manual send.

MVP state

Table exists but active=false on all templates. No emails sent in MVP. Manual comms only.

Anonymized sender

From: no-reply@inceptoscholars.com (display name: "Incepto Scholars Team"). No founder names.

Template → trigger map

| Slug | Display name | Trigger event | Sender |
| --- | --- | --- | --- |
| welcome | Welcome to Incepto Scholars | Enrolment created (§30A) → status = active | Auto |
| offer_sent | Your Incepto Scholars Offer | Application status → offer_sent (§20G) | Auto |
| rejection | Application Update | Manual send after status → rejected (§20G). Never auto-sent. | Manual |
| session_upcoming | Upcoming Session Reminder | Cron job T−24 h before sessions.scheduled_at (§Calendar) | Auto |
| phase_complete | Phase Complete — What's Next | phase_assignments.status → completed (§11B) | Auto |
| programme_complete | Programme Completion | enrolments.status → completed (§30A / §30B) | Auto |
| cohort_announcement | \[Custom subject per send\] | Bulk send from §20D Cohort Management. Subject + body entered at time of send. | Manual |

20G — Application Workflow

State machine: Received → Review → Shortlisted → Interview → Offer → Enrolled / Rejected · PhD & DBA · §20G

Application State Machine

📥

Received

→

🔍

Under Review

→

⭐

Shortlisted

→

📅

Interview\
Scheduled

→

📨

Offer Sent

→

✅

Enrolled

✗

Rejected

Rejection is possible from any stage. Enrolled triggers the §30A enrolment flow automatically.

PhD Pipeline — All Programmes applications.programme_type filter applied server-side

📥 Received

4

Kavya Nair

Incepto Soar · 22 Oct 2026

Siddharth Jain

Incepto Crest · 21 Oct 2026

Vikram Nair

23 Oct 2026

DBA Focus

🔍 Under Review

3

Divya Sharma

Incepto Crest · 14 Oct 2026

Arjun Patel

Incepto Crest · 13 Oct 2026

⭐ Shortlisted

2

Ananya Reddy

Incepto Climb · 15 Oct 2026

Interview note: strong profile, check research intent

📅 Interview

1

Rahul Bose

Incepto Soar · 10 Oct 2026

📅 Interview: 27 Oct 2026, 3pm (Google Meet)

📨 Offer / Done

4

Priya Sharma

Incepto Crest

✅ Enrolled 12 Oct

Meera Pillai

Incepto Rise

✗ Rejected · programme fit

📥 Received

2

Vikram Nair

23 Oct 2026

DBA Focus

Reena Bhat

20 Oct 2026

DBA Comp

🔍 Under Review

1

Suresh Nambiar

12 Oct 2026

DBA Focus

⭐ Shortlisted

0

No DBA applicants shortlisted yet

📅 Interview

0

No DBA interviews scheduled

📨 Offer / Done

1

Meena Pillai

DBA Comp

✅ Enrolled 18 Oct

Application Detail — Rahul Bose Interview Scheduled

Prog. Type

PhD programme_type = 'phd'

Programme

Incepto Soar

Applied

10 Oct 2026

University

IIM Ahmedabad (Executive)

Degree

PhD in Strategy

Supervisor

Prof. Sunil Sharma

Source

Referral

Admin Notes (internal)

Status History — Rahul Bose

| From | To | Changed By | Date & Time | Note |
| --- | --- | --- | --- | --- |
| — | Received | System (form submit) | 10 Oct 2026 · 4:12pm | — |
| Received | Under Review | Dr. Pavitra | 12 Oct 2026 · 10:30am | — |
| Under Review | Shortlisted | Dr. Pavitra | 14 Oct 2026 · 2:00pm | "Strong research fit for Soar" |
| Shortlisted | Interview Scheduled | Dr. Pavitra | 16 Oct 2026 · 9:00am | Interview: 27 Oct 3pm · Google Meet link sent |

POST-MVP PREVIEW

Swimlane Kanban — by Programme

📥 Received

🔍 Review

⭐ Shortlisted

📅 Interview

📨 Offer

✅ Enrolled

Incepto

Rise

5 apps

**Simran K.**

20 Oct

**Tariq M.**

21 Oct

**Pooja V.**

18 Oct

**Meena R.**

Enrolled

Incepto

Crest

8 apps

**Siddharth J.**

21 Oct

**Divya S.**

14 Oct

**Arjun P.**

13 Oct

**Nisha T.**

12 Oct

⚠ 3 in review

**Ananya R.**

15 Oct

**Priya S.**

Enrolled

Incepto

Soar

4 apps

**Kavya N.**

22 Oct

**Rahul B.**

27 Oct mtg

DBA

Focus

2 apps

**Vikram N.**

23 Oct

**Priya M.**

Enrolled

Incepto

Climb

2 apps

**Laleh M.**

Offer sent

The bottleneck is immediately visible — Crest has 3 applicants stacked in Review. No filtering needed. No DB change required; swimlanes are a frontend grouping on `applications.programme_id`.

Spec · §20G Application Workflow

applications table

applications (id UUID PK, full_name TEXT, email TEXT, phone TEXT, university TEXT, degree_type TEXT, programme_type ENUM('phd','dba') NOT NULL DEFAULT 'phd', dba_tier ENUM('focus','comprehensive') NULLABLE, programme_id UUID, source TEXT, personal_statement TEXT, submitted_at TIMESTAMPTZ, status ENUM, assigned_to UUID, notes TEXT, form_data JSONB, created_at)

Status ENUM

'received' | 'under_review' | 'shortlisted' | 'interview_scheduled' | 'offer_sent' | 'enrolled' | 'rejected'

application_status_log

application_status_log (id, application_id, from_status, to_status, changed_by UUID, changed_at TIMESTAMPTZ, note TEXT) — append-only, no deletes

Allowed transitions

received → under_review → shortlisted → interview_scheduled → offer_sent → enrolled. Rejection allowed from any stage. Enrolled is terminal (cannot un-enrol via this flow). No skipping stages — enforced server-side.

Enrolled trigger

When status → 'enrolled': auto-create students row + enrolments row (§30A flow). Set enrolments.application_id = this application's UUID (links the enrolment back to the originating application — see §30A FK note). application.email becomes students.email. Duplicate email check runs first.

Rejection

Sets status = 'rejected'. Optional rejection_reason TEXT. Does NOT send automatic email in MVP — admin manually sends via §20F template. Rejected applications are kept for 12 months then archived.

Interview scheduling

interview_at TIMESTAMPTZ and interview_meet_url TEXT stored on applications row. Not integrated with Google Calendar in MVP — admin enters manually.

Admin notes

applications.notes is free text, admin-only (RLS: admin/editor only). Not shown to applicant. Updated on every stage change via PATCH.

Public form (future)

In MVP, applications are entered manually by admin via a simple form. A public-facing application form on the Incepto Scholars website (post-MVP) will INSERT directly into this table with status='received'.

RBAC

Administrator + Editor: full access. Mentor: read own shortlisted applicants only. Developer: read-only.

**⚠ One application per programme per email.** UNIQUE constraint on (email, programme_id). If the same person applies to a different programme, a new row is created. If they reapply to the same programme after rejection, admin must manually update status — no new row allowed.

🗂 Post-MVP: Swimlane Kanban by Programme

In MVP the Kanban is a single flat board (all programmes mixed). Post-MVP, replace with **swimlanes**: six horizontal rows (Rise / Climb / Crest / Soar + DBA Focus / DBA Comprehensive), each with the same six active-pipeline columns (Received → Under Review → Shortlisted → Interview → Offer → Enrolled). Rejected applications are excluded from the swimlane view — they are visible via the filter/status dropdown above the board. This lets the admin instantly see pipeline health per programme — e.g. "8 applicants stuck in Review for Crest" — without filtering. No DB change required; swimlanes are a frontend grouping on `applications.programme_type + dba_tier`.

Calendar — Full View

All sessions across all students · Filter by mentor / programme · Month + week views

October 2026

Mon

Tue

Wed

Thu

Fri

Sat

Sun

28

29

30

1

2

3

4

5

Rohan · S-04 10am

6

7

Aisha · S-07 2pm

8

9

10

11

12

13

Meera · S-02 11am

14

15

16

17

18

19

Priya · S-02 10am

20

21

Rohan · S-05 3pm

22

23

24

25

26

🎥 Priya · S-03 11am

27

Rohan · S-05 10am

28

Aisha · S-08 2pm

29

30

31

1

Incepto Rise/Crest (P0)

Incepto Climb (P1)

Phase 2 sessions

Incepto Soar (P4)

Today / Active Meet

Session Event Interaction

Click: Session Detail Modal

Session S-07 · Aisha Khan

Date & Time

7 Oct 2026 · 2:00pm IST

Phase

P2 Literature

Programme

Incepto Crest

Mentor

Dr. Pavitra

Status

Completed

Google Meet

[meet.google.com/abc-xyz](#)

View Differences by Role

| Feature | Admin | Mentor | Student |
| --- | --- | --- | --- |
| Sees all students' sessions | ✅ | ✗ | ✗ |
| Sees own students only | — | ✅ | — |
| Sees own sessions only | — | — | ✅ |
| Filter by mentor | ✅ | ✗ | ✗ |
| Filter by programme | ✅ | ✗ | ✗ |
| Click → session detail | ✅ | ✅ | ✅ |
| See student name on pill | ✅ | ✅ | ✗ (just phase) |
| Schedule new session | ✅ | ✗ | ✗ |

Colour Coding Logic

| Colour | Condition | Sessions row field |
| --- | --- | --- |
| Blue | programme = Rise **or** Crest, current_phase = P0 | programme_id → colour_class |
| Yellow | programme = Climb, current_phase = P1 | programme_id → colour_class |
| Green | any programme, current_phase = P2 | enrolments.current_phase |
| Purple | programme = Soar, current_phase ≥ P4 | programme_id + current_phase |
| Navy | session is today, status = scheduled / in-progress | session_date = TODAY() |

Colour logic is derived at query time (no stored field). The frontend resolves programme_id + current_phase to a CSS class via a lookup map (`CAL_COLOUR_MAP`), identical to `PROG_PHASES` pattern on 20A.

Spec · Calendar / Sessions DB

sessions table

sessions (id UUID PK, student_id UUID, enrolment_id UUID, mentor_id UUID, session_number INT, phase SMALLINT, scheduled_at TIMESTAMPTZ, duration_mins INT DEFAULT 60, meet_url TEXT, status ENUM('scheduled','completed','cancelled','no_show'), pre_notes TEXT, post_notes TEXT, cancelled_reason TEXT, created_by UUID, created_at TIMESTAMPTZ)

meet_url

Admin pastes Google Meet link manually at scheduling time (MVP). meet_url is nullable — a session can be created without a link and updated later. Not auto-generated by the platform.

Calendar query

SELECT s.\*, st.full_name, e.current_phase, e.programme_id, p.name AS programme_name FROM sessions s JOIN students st ON s.student_id = st.id JOIN enrolments e ON s.enrolment_id = e.id JOIN programmes p ON e.programme_id = p.id WHERE s.scheduled_at BETWEEN :month_start AND :month_end ORDER BY s.scheduled_at

RLS rule

Admin: all rows. Mentor: WHERE sessions.mentor_id = auth.uid(). Student: WHERE sessions.student_id = auth.uid().

No recurring sessions

MVP: every session is one-off, created individually. No recurrence rules, no RRULE, no parent_session_id. Each session has its own scheduled_at.

Upcoming notification

Supabase cron job runs every hour: SELECT * FROM sessions WHERE scheduled_at BETWEEN NOW() + INTERVAL '23h' AND NOW() + INTERVAL '25h' AND status = 'scheduled' AND notified_24h = false. Fires session_upcoming edge function → updates notified_24h = true. Sends email + in-app notification to student and mentor.

Status transitions

scheduled → completed (admin/mentor marks after session). scheduled → cancelled (any time before session; reason required). scheduled → no_show (auto-set if session_date passed + 2h and not marked completed).

Calendar views

Month view (default): one pill per session per cell. Week view (planned post-MVP): hourly grid. The calendar renders server-side data only — no client-side drag-to-reschedule in MVP.

30A — Student Enrolment

Add new student · Assign programme & cohort · Assign mentor · Trigger welcome · §30A

1 Personal Details

2 Programme & Cohort

3 Mentor & Payment

4 Confirm & Send Welcome

Step 1 — Personal Details

Full Name *

Email Address *

Phone (WhatsApp) *

Gender

University / Institution *

Degree Type *

Supervisor Name

Research Topic (brief)

Application Source

Website Referral LinkedIn Instagram Event / Webinar Other

Step 2 — Programme & Cohort (complete Step 1 first)

Programme Type *

Maps to enrolments.programme_type ENUM('phd','dba')

Programme Tier *

DBA options: maps to enrolments.dba_tier ENUM('focus','comprehensive')

Cohort *

Enrolment Date *

Expected Completion

Auto-filled from programme duration once selected

Step 3 — Mentor & Payment (complete Step 2 first)

Assigned Mentor *

Active student count shown. Capacity: max 8 per mentor.

Payment Plan *

Invoice Amount (₹) *

Auto-filled from programme. Override if discounted.

First Payment Status

Step 4 — Confirm & Send Welcome (complete Step 3 first)

Summary

Student

Priya Sharma

Programme

Incepto Crest · 24 sessions

Cohort

Autumn 2026 (Oct–Dec)

Mentor

Dr. Pavitra Mishra

Invoice

₹1,55,000 · 50/50 plan

Phase 0 starts

Immediately on save

Welcome Notification (auto-sent)

**Subject:** Welcome to Incepto Crest, Priya!\
\
You've been enrolled in **Incepto Crest** as part of the **Autumn 2026** cohort. Your mentor **Dr. Pavitra** will be in touch to schedule Session 1.\
\
Sent via: In-app notification + Email (if email enabled)

Spec · §30A Student Enrolment

DB Tables touched

students, enrolments, payment_records, phase_assignments (P0 auto-created), notifications

students table

students (id UUID PK, full_name TEXT, email TEXT UNIQUE, phone TEXT, gender TEXT, university TEXT, degree_type TEXT, supervisor_name TEXT, research_topic TEXT, source TEXT, created_at, created_by UUID)

enrolments table

enrolments (id, student_id, application_id UUID NULLABLE FK → applications.id, programme_id, cohort_id, mentor_id, enrolled_at, expected_completion DATE, status ENUM('active','paused','withdrawn','completed'), enrolled_by UUID)

application_id FK

Set automatically when enrolment is created from the §20G admissions flow — links the student record back to their original application. NULL for manually-created enrolments (admin creates student directly, bypassing the application pipeline).

On save (transaction)

1\. INSERT students · 2. INSERT enrolments · 3. INSERT payment_records (first instalment) · 4. INSERT phase_assignments row for P0 (status='active') · 5. INSERT welcome notification · 6. Send welcome email if enabled

Email uniqueness

students.email UNIQUE constraint. On conflict → show error "A student with this email already exists" and link to their profile.

Mentor capacity

Warn (not block) if assigned mentor already has 8+ active enrolments. Admin can override with confirmation.

Expected completion

Auto-calculated: enrolled_at + programme duration (Rise +5mo, Climb +7mo, Crest +10mo, Soar +24mo). Editable by admin.

Application source

ENUM: website, referral, linkedin, instagram, event, other. Stored in students.source for marketing attribution.

RBAC

role IN ('administrator', 'editor') only. Mentors cannot enrol students.

Post-enrolment

Admin is redirected to the new student's Profile (§30B) after save. Student appears in all programme dashboards immediately.

**⚠ P0 is auto-created on enrolment.** The first phase_assignment row (P0 · Integrity & Orientation) is inserted automatically as part of the enrolment transaction. Admin does not need to manually start Phase 0.

30B — Student Profile

View & edit student record · Enrolment history · Status management · §30B

Viewing student: ISC-2026-0041 ↳ students.id = selected

P

Priya Sharma

priya.sharma@example.com · +91 98765 43210

Incepto Crest ● Active Autumn 2026 Cohort P0 In Progress

Enrolled: 12 Oct 2026

Expected completion: Aug 2027

Student ID: ISC-2026-0041

Personal Details

Full Name

Priya Sharma

Email

priya.sharma@example.com

Phone

+91 98765 43210

Gender

Female

University

University of Delhi

Degree Type

DBA

Supervisor

Prof. Anand Mehta

Research Topic

Leadership & Organisational Resilience

Enrolment & Programme

Prog. Type

PhD programme_type = 'phd'

Programme

Incepto Crest · 24 sessions

Cohort

Autumn 2026 (Oct–Dec 2026)

Mentor

Dr. Pavitra Mishra

Enrolled by

Admin (Dr. Pavitra)

Enrolled on

12 Oct 2026

Expected end

Aug 2027

Source

LinkedIn

Status

Active

Session Progress

1

Completed

1

Upcoming

22

Remaining

P0

Current Phase

1 of 24 sessions complete (4%)

Payment Summary

| Instalment | Amount | Due Date | Received On | Status | Invoice |
| --- | --- | --- | --- | --- | --- |
| 1st — 50% upfront | ₹77,500 | 12 Oct 2026 | 11 Oct 2026 | Received | [INV-2026-041-A](#) |
| 2nd — 50% at S-12 | ₹77,500 | \~Mar 2027 | — | Pending | Not yet raised |

Admin Actions

**⚠ Withdraw vs Delete.** "Withdraw" sets enrolments.status = 'withdrawn' and freezes all sessions. Student record is never deleted — for audit trail. Use only when student has formally exited the programme.

Spec · §30B Student Profile

Student ID format

ISC-{YYYY}-{4-digit seq} — e.g. ISC-2026-0041. Auto-generated on INSERT.

Status values

active · paused · withdrawn · completed. Only admin/editor can change. Paused = sessions freeze, progress locked. Withdrawn = permanent freeze.

Change mentor

Updates enrolments.mentor_id. Old mentor loses access to student's sessions. Logged in audit_log.

Change programme

Creates new enrolment row. Previous enrolment marked 'withdrawn'. Phase assignments carry over where phase exists in new programme. Requires admin confirmation dialog.

RBAC — view

Administrator, Editor: full profile. Mentor: own students only, no payment tab. Student: own profile, no admin actions.

Audit trail

All edits logged in audit_log (id, table_name, record_id, field_changed, old_value, new_value, changed_by, changed_at).

30C — Payment Management

All payment records · Overdue alerts · Invoice tracker · §30C

₹4.8L

Received this quarter

₹1.2L

Pending (due soon)

₹77.5K

Overdue (>7 days)

12

Active paying students

**⚠ 1 overdue payment — action required** Rahul Mehta (Incepto Soar) — 2nd instalment of ₹77,500 was due 10 Oct 2026. 13 days overdue.

All Payment Records

| Student | Programme | Instalment | Amount | Due Date | Status | Invoice |  |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Priya Sharma** | Crest | 1st (50%) | ₹77,500 | 12 Oct 2026 | Received | INV-2026-041-A |  |
| **Priya Sharma** | Crest | 2nd (50%) at S-12 | ₹77,500 | \~Mar 2027 | Pending | — |  |
| **Rahul Mehta** | Soar | 2nd (33%) | ₹91,667 | 10 Oct 2026 | Overdue | INV-2026-039-B |  |
| **Ananya Reddy** | Climb | Full payment | ₹1,10,000 | 5 Oct 2026 | Received | INV-2026-038-A |  |

Spec · §30C Payments

payment_records table

payment_records (id, enrolment_id, instalment_no INT, amount_due NUMERIC, amount_paid NUMERIC, due_date DATE, paid_at TIMESTAMPTZ, status ENUM, payment_mode TEXT, invoice_no TEXT, notes TEXT, recorded_by UUID, created_at)

Status values

pending · received · overdue · partial · waived. Overdue = auto-set by cron when due_date \< TODAY AND status = 'pending'.

Payment plans

full · 50-50 (at enrolment + S-12) · 3-instalment (at enrolment, S-8, S-16 for Soar). Plan stored in enrolments.payment_plan ENUM.

Invoice number

Format: INV-{YYYY}-{student_seq}-{instalment_letter}. e.g. INV-2026-041-A. Auto-generated. Stored as TEXT.

Overdue cron

Nightly: UPDATE payment_records SET status='overdue' WHERE due_date \< CURRENT_DATE AND status='pending'. Also inserts admin notification.

Payment mode

Bank transfer · UPI · Cheque · Razorpay (future). Manually recorded by admin for MVP — no payment gateway integration in V1.

RBAC

Administrator only. Mentors and students cannot see payment amounts or status.

No gateway (MVP)

All payments recorded manually. Razorpay or Cashfree integration is post-MVP scope.

30D — Roles & Permissions

User accounts · Role assignment · Access matrix · §30D

Permission Matrix

| Action | Administrator | Editor / SSM | Mentor | Developer |
| --- | --- | --- | --- | --- |
| Students |  |  |  |  |
| Enrol new student | ✅ | ✅ | — | — |
| View student profile | ✅ | ✅ | Own only | Read-only |
| Edit student details | ✅ | ✅ | — | — |
| Withdraw student | ✅ | — | — | — |
| Sessions |  |  |  |  |
| Create / edit sessions | ✅ | ✅ | Own only | — |
| Mark session completed | ✅ | ✅ | Own only | — |
| Add/edit session notes | ✅ | ✅ | Own only | — |
| Phases & Programme |  |  |  |  |
| Resume / revisit phase | ✅ | — | — | — |
| View phase progress | ✅ | ✅ | Own only | Read-only |
| Manage cohorts | ✅ | ✅ | — | — |
| Payments |  |  |  |  |
| View payments | ✅ | — | — | — |
| Record payment | ✅ | — | — | — |
| System |  |  |  |  |
| Invite / manage users | ✅ | — | — | — |
| Assign roles | ✅ | — | — | — |
| View audit log | ✅ | — | — | ✅ |
| Send notifications | ✅ | ✅ | Own only | — |

Active Users

| Name | Email | Role | Active Students | Last Login | Status |  |
| --- | --- | --- | --- | --- | --- | --- |
| **Dr. Pavitra Mishra** | pavitra@prismpoint.in | Administrator | 5 | Today, 11:42am | Active |  |
| **Ritu Verma** | ritu.v@prismpoint.in | Mentor | 3 | Yesterday | Active |  |
| **Aishu \[Developer\]** | dev@prismpoint.in | Developer | — | Today, 09:15am | Active |  |
| **Neha \[SSM\]** | neha@prismpoint.in | Editor / SSM | — | 22 Oct 2026 | Active |  |

Invite New User

Full Name *

Email *

Role *

**How invites work.** An invite email with a magic link is sent to the user. On first login they set their password via Supabase Auth. The link expires in 48 hours. Role is assigned immediately on account creation.

Spec · §30D Roles & Permissions

users table

users (id UUID PK — matches auth.uid(), full_name, email, role ENUM, is_active BOOL, invited_by UUID, invited_at, last_login_at)

Role enforcement

Two layers: (1) UI hides buttons/tabs for unauthorised roles. (2) Supabase RLS policies enforce at DB level — UI layer is never trusted alone.

Administrator

Full access. Should be limited to 2 people max (Dr. Pavitra + one backup). Can assign any role including Administrator.

Editor / SSM

Can manage students, sessions, cohorts, documents, notifications. Cannot touch payments, phases, or user management.

Mentor

Sees only their own assigned students. Can write session notes, upload documents, view phase progress. Cannot enrol students or touch any admin panel.

Developer

Read-only across all data. Can view audit logs. Cannot modify any record. For debugging and monitoring only.

Supabase Auth

Magic link invite via supabase.auth.admin.inviteUserByEmail(). Role stored in public.users table, not in JWT metadata, for flexibility.

Deactivate user

Sets users.is_active = FALSE. Supabase session invalidated via admin API. User cannot log in. Records remain (audit trail). Cannot hard-delete users.