# StudyMate • HSTU CSE 24

The batch number tracks development order. Release scope follows feature acceptance. Carry open items forward, including work started early. Keep this file with the project and update it after each tested batch.

- [~] 01 Foundation. Separate Git repositories, Next App Router, TS, Tailwind, shadcn config and button, Inter, Plus Jakarta Sans and Hind Siliguri, Express, CORS, error handling, health, MongoDB driver, env templates and public catalogue. Outstanding live Atlas ping and GitHub remotes.
- [ ] 02 MongoDB collections and indexes, Better Auth, sessions and JWT verification, seeded admin, two roles, permission tests and admin 2FA.
- [ ] 03 Registration with unique student ID, photo, Google and email verification, login/logout, change and reset password. Pending, approved, rejected with reason and suspended states. Gate every private API, including Google accounts.
- [ ] 04 Public brand, hero, course preview, features, how it works, FAQ, about, calls to action, navbar and footer. Catalogue preview started.
- [ ] 05 Admin and student layouts, collapsible sidebar, mobile navigation, profile and settings. Welcome, quick actions, stats, today, deadlines, recent uploads and notices, upcoming exams, pending requests and continuation.
- [ ] 06 Persist 8 courses from page 4, verify topics against pages 24–27, teachers, credits, theory and lab templates, editable folders and semester archive. Keep CSE 305 distinct from ECN 305. Support future semesters.
- [ ] 07 Private object storage, signed access, upload validation, size limits, progress, drag/drop, bulk, preview, draft/publish, version/replace, rename, move, sort, delete/restore. PDF, Office, images, text and permitted external media, Drive and GitHub links.
- [ ] 08 Student course library, breadcrumbs, topic tags, teacher notes, lectures, books, references, suggestions, links, lab manuals, reports, code, exercises, viva, tools and project guidance. Approved access only.
- [ ] 09 PDF reader, pages, jump, zoom, rotate, fullscreen, thumbnails, text search and download.
- [ ] 10 Notice categories, course or batch audience, priority, pin, attachments, publish scheduling, expiry, archive, history, filter and read receipts.
- [ ] 11 Persistent Socket.IO notifications, offline history, deep links, preferences, unread counts, read one/all, reminders for exams, deadlines and changes.
- [ ] 12 Assignment dates, files, marks, submission links, countdown, personal completion, overdue and 3d/1d/3h reminders. Later private submissions.
- [ ] 13 Exam schedule, room, duration, marks, syllabus, countdown, linked study resources and preparation mode with checklist.
- [ ] 14 Daily and weekly routine, cancellation and rescheduling alerts, unified calendar for classes, exams, assignments, projects, viva and holidays. Asia/Dhaka time.
- [ ] 15 Question bank and solutions with filters by course, year, batch, exam, theory/lab, topic and solved status. Count repetitions only from verified tags.
- [ ] 16 Global search, bookmarks for materials/notices/questions/video/tasks, last page and continue reading.
- [ ] 17 Student management, resource requests, fulfillment alerts and reports for duplicates, incorrect files, missing pages and broken links.
- [ ] 18 Personal topic progress and GPA/CGPA calculator using verified HSTU grading rules.
- [ ] 19 Analytics, course and monthly charts, download counts, activity log and admin settings.
- [ ] 20 Mobile and desktop QA, keyboard accessibility, dark/light, Bengali content, loading/empty/error/404, dialogs, toasts, motion. Audit role access, private files, CORS, throttling, secrets, backups, restore and sharing permissions.
- [~] 21 Production deployment, GitHub remotes, hosting, database, storage, HTTPS, monitoring, smoke tests and student feedback.
- [~] 22 Installable PWA, selected offline content, opt-in push and email, full PDF search, AI with permission checks and file/page references, Bangla explanations, summaries, MCQs, repeated topics and study plans.

For each batch record changed paths, environment keys without values, API checks, browser results, known issues and separate client/server commits. Never count mock data as live functionality.

## 20.2 Student overview
- [~] Dashboard, reading, deadlines, notices, recent PDFs and shortcuts integrated. Verify live student and admin flows before acceptance. No new environment keys.


## Batch 20.3 — Final UI and QA

- [x] Admin dashboard layout
- [x] Admin quick actions
- [x] Keyboard focus styling
- [x] Skip navigation
- [x] Bengali semibold font
- [x] Custom 404 page
- [x] Error recovery page
- [x] Dashboard loading component
- [x] Reduced motion support
- [x] Feedback improvements
- [x] API response headers
- [x] Cross-origin write checks
- [x] Source backup support

### Remaining verification

- [ ] Local frontend build
- [ ] Local backend build
- [ ] Local permission tests
- [ ] Live Google authentication
- [ ] Private Drive material access
- [ ] Drive sharing permissions
- [ ] Production proxy throttling
- Deferred by owner: MongoDB backup and restore.
- [ ] Final student and admin acceptance



## Batch 21 — Production Deployment

### Phase 21.1 — Preparation

- [x] Separate GitHub repositories
- [x] Production Docker configuration
- [x] QPDF installation configuration
- [x] Frontend API rewrite
- [x] Production environment configuration

### Phase 21.2 — Deployment

- [x] Vercel deployment
- [x] Render deployment
- [x] MongoDB Atlas connectivity
- [x] HTTPS
- [x] Google OAuth configuration
- [x] Google Drive integration
- [x] Admin PDF upload
- [x] Student PDF reading
- [x] Student PDF download
- [x] Real-time notifications
- [x] Mobile testing reported by owner

### Phase 21.3 — Production Verification

- [~] Cold start handling
- [~] Homepage content update
- [~] Network error handling
- [~] API timeout optimization
- [~] Production monitoring script

### Remaining checks

- [ ] Production cold start verification
- [ ] Live Google authentication verification
- [ ] Permission test suite
- [ ] Private Drive sharing verification
- [ ] Production proxy throttling verification
- Deferred by owner: MongoDB backup and restore.
- [ ] Student feedback
- [ ] Final acceptance

### Changed files

Client

- src/app/page.tsx
- src/lib/auth-api.ts
- ROADMAP.md

Server

- tests/live.mjs

### Environment

No new production environment variables.

### Production URLs

Frontend

https://studymate-cse24.vercel.app

Backend

https://studymate-cse24-api.onrender.com

### Next batch

Batch 22 — PWA and AI features


## Batch 22 — PWA and AI Features

### Phase 22.1 — Installable Web App

- [~] Web app manifest
- [~] Android app icons
- [~] Apple touch icon
- [~] Standalone app experience
- [~] Service worker registration
- [~] Offline connection message
- [x] Android installation and offline message tested by owner
- [ ] iPhone installation testing
- [ ] Desktop installation testing
- [ ] Authentication verification

### Phase 22.2 — Offline and Notifications

- [~] Install StudyMate button
- [~] Encrypted offline PDF storage
- [~] Offline PDF viewer
- [~] Storage usage and removal
- [~] Offline connection page updated
- [~] Immediate publication push notifications
- [~] Notification preferences
- [ ] Live device verification
- [ ] Cross-account verification
- [ ] Scheduled notification delivery
- [ ] Email delivery integration

New server environment keys

- VAPID_PUBLIC_KEY
- VAPID_PRIVATE_KEY
- VAPID_SUBJECT

MongoDB backup remains deferred.


- [ ] Selected offline study materials
- [ ] Offline reading and storage management
- [ ] Opt-in push notifications
- [ ] Email notification preferences

### Phase 22.3 — Search and AI

- [ ] PDF full-text search
- [ ] Permission-aware AI integration
- [ ] File and page references

### Phase 22.4 — AI Study Assistant

- [ ] Bangla explanations
- [ ] Summaries
- [ ] MCQ generation
- [ ] Repeated topic identification
- [ ] Personalized study plans

### Notes

MongoDB backup implementation deferred.

No new production environment variables.

Private API responses and PDF files are not
cached by the Phase 22.1 service worker.
