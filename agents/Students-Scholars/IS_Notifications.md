IS Scholar Dashboard

[Progress](#) [Sessions](#) [Documents](#) [Profile](#)

IS-DR-2026-0047

Notifications

3 unread

📅

**Session 6 is in 2 days** — Tuesday, 28 Oct at 3:00 PM. Your mentor will share the Meet link before the session.

2 hours ago Session

📄

**New document from IS:** "Session 5 Feedback — Chapter 3 Review.pdf" has been shared with you.

Yesterday Document

🗓

**Your Phase 1 timeline has been updated.** Your mentor has adjusted your target completion date. View your Sessions screen for details.

3 days ago Timeline

✅

**Session 5 complete.** Your mentor has added feedback notes. Check your Sessions screen to read them.

5 days ago Session

🏅

**Phase 0 — Foundation complete!** Your certificate is ready to download from the Achievements screen.

3 weeks ago Achievement

[View all notifications](#)

**Mockup note:** The notification dropdown above is shown open. In the live dashboard, clicking the bell icon toggles it. Click the bell to try it.

Notifications — Design Spec

Bell icon in the top nav · dropdown overlay · no separate page

### Notification Types

#### 📅 Session Alerts

- Session in 2 days reminder
- Session in 1 hour reminder
- Meet link added — "Your mentor has added the meeting link for Session 6"
- Session feedback ready — "Your mentor has added notes for Session 5"

#### 📄 Document Alerts

- New document from IS — with filename
- Links directly to the Documents screen
- Upload confirmed — "Your file \[name\] has been received"
- Document auto-deleted from Recycle Bin — "A document was permanently deleted"

#### 🏅 Phase & Programme

- Phase complete — certificate ready to download
- Timeline updated by admin
- Programme paused — "contact your mentor to resume"
- New phase unlocked

#### Behaviour

- Red badge on bell shows unread count
- Unread items have gold left border + gold dot
- Clicking an item marks it read + navigates to relevant screen
- Mark All Read clears badge and all dots
- Dropdown closes on outside click

### Backend Requirements

**Server-generated notifications only.** Notifications are created server-side based on events — never client-side. Each notification record needs: student_id, type (session/document/phase/system), message, link_to (route), created_at, read_at (nullable). Unread count = records where read_at IS NULL.

#### Trigger events → notification

- Session date_time − 48h → "Session X is in 2 days"
- Session date_time − 1h → "Session X is in 1 hour"
- meet_link set on session → "Meeting link added for Session X"
- student_feedback written on session → "Mentor feedback ready for Session X"
- IS uploads a document to student → "New document from IS: \[filename\]"
- Admin adjusts student timeline → "Your Phase X timeline has been updated"
- Admin marks phase complete → "Phase X complete — certificate ready"
- Admin pauses programme → "Your programme is paused — contact your mentor"
- Recycle Bin document hard-deleted → "A document was permanently removed"