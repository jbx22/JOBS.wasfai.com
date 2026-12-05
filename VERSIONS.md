# JOBS.wasfai.com — Versions Index

Sequential snapshots of the project. Each version is a frozen copy of the source tree at the time of the bump.

| Version | Date | Description |
| --- | --- | --- |
| jobs88 | 2026-12-05 | Improve mobile job discovery, touch actions and bilingual document editing |
| jobs87 | 2026-12-05 | Open source vacancies directly and guide applicants from résumé matches to tailored documents |
| jobs86 | 2026-12-05 | Carry vacancy-specific résumés and cover letters through application and follow-up |
| jobs85 | 2026-12-05 | Keep Arabic as the default and repair Arabic résumé extraction, profile autofill and coaching |
| jobs84 | 2026-11-29 | Restore the four-action applicant home with responsive Arabic and English navigation |
| jobs83 | 2026-11-29 | Fill the résumé fields immediately after text input on mobile |
| jobs82 | 2026-11-29 | Recover damaged résumé text, fill evidence-based profile fields and match qualifications to published jobs |
| jobs81 | 2026-11-24 15:56 | Centralize OpenRouter connection, billing and model preferences in the bilingual user profile for résumé and writing tools |
| jobs80 | 2026-11-24 15:34 | Add optional personal OpenRouter billing and provider selection for résumé coaching and application writing |
| jobs79 | 2026-11-24 14:55 | Improve subscription management, checkout and payment verification |
| jobs78 | 2026-11-24 14:00 | Simplify the mobile résumé, search and job application workflows |
| jobs77 | 2026-11-24 13:35 | Recover unreadable résumé uploads, strengthen DeepSeek coaching and guide applicants to relevant vacancies |
| jobs76 | 2026-11-23 19:22 | Add bilingual vacancy browsing and rank résumé matches using occupational evidence |
| jobs75 | 2026-11-23 19:05 | Use a dedicated encrypted DeepSeek binding for résumé coaching and selected-job CV generation |
| jobs74 | 2026-11-23 18:39 | Repair résumé extraction and generate complete, evidence-based DeepSeek résumés for the candidate or a selected job |
| jobs73 | 2026-11-23 14:25 | Make workspace and payment updates transactional and improve PostgreSQL gateway reliability |
| jobs72 | 2026-11-23 10:53 | Add department admin workspaces, scoped assignments, and source-backed operator dashboards |
| jobs71 | 2026-11-23 10:17 | Improve admin access and account controls and integrate JOBS with SAdmin |
| jobs70 | 2026-11-22 22:10 | Use Career-Ops employer ingestion for Saudi vacancies and restore the HiringCafe portal link |
| jobs69 | 2026-11-22 21:40 | Ingest official Saudi government vacancies and improve job-feed reliability |
| jobs68 | 2026-11-22 21:20 | Ground job-specific résumés and letters in requirement evidence |
| jobs67 | 2026-11-22 20:58 | Repair résumé coaching and upgrade to DeepSeek V4.1 Flash |
| jobs66 | 2026-11-22 20:33 | Let Google reuse an existing sign-in session |
| jobs65 | 2026-11-22 20:07 | Use bounded form-encoded requests for Google sign-in |
| jobs64 | 2026-11-22 20:02 | Recover cleanly from Google OAuth callback failures |
| jobs63 | 2026-11-22 19:47 | Log missing Google OAuth settings without exposing credential values |
| jobs62 | 2026-11-22 19:20 | Refresh browser pricing assets on deployment |
| jobs61 | 2026-11-22 18:57 | Prepare production billing: verify exact orders, preserve active plans, harden callback and Google provider requests. |
| jobs60 | 2026-11-22 18:04 | Add employer job feeds, evidence-based fit evaluation, vacancy import, screening and recruiter drafts, and follow-up calendar export. |
| jobs59 | 2026-11-22 | Repair Google OAuth and durable account restrictions; add moderated employer recruitment, private applications, verified public job pages and sitemaps; enforce admin scopes and idempotent payment activation. |
| jobs58 | 2026-09-14 00:25 | Add a first-class public release marker: functions/api/version.js publishes the JOBS_RELEASE constant (jobs58) at GET /api/version with an x-jobs-release header, replacing reliance on the service worker CACHE_NAME as the only deployed release identity |
| jobs55 | 2026-09-12 23:41 | Portability fixes for the PostgreSQL backend: explicit GROUP BY for the admin subscriber roll-up and a gateway statement allowlist (DML + idempotent CREATE TABLE/INDEX only) |
| jobs54 | 2026-09-12 23:31 | Migrate production relational data and server API storage from Cloudflare D1 (JOBS_DB) to the dedicated VPS PostgreSQL database via a token-authenticated server-side gateway; R2 RESUME_FILES retained |
| jobs53 | 2026-09-11 22:43 | Add server-only SAdmin service credential path to the admin API for reads and audited writes |
| jobs52 | 2026-07-23 21:27 | Add secure Moyasar checkout, subscription activation, payment webhooks, and Billing & Moyasar admin console |
| jobs51 | 2026-07-23 19:38 | Add private encrypted D1 and R2 resume file storage with validated upload, download, replacement, and deletion |
| jobs50 | 2026-07-23 19:22 | Finalize verified DeepSeek V4 Flash production QA and factual-review export gate diagnostics |
| jobs49 | 2026-07-23 19:20 | Make DeepSeek V4 Flash generation resilient when second-pass review is unavailable |
| jobs48 | 2026-07-23 19:17 | Refresh PWA cache for corrected header controls and account menu |
| jobs47 | 2026-07-23 19:16 | Fix inward-opening account menu, restore header language and theme controls, and refresh verified DeepSeek V4 Flash production key |
| jobs46 | 2026-07-23 18:57 | Finalize Google onboarding and QA release gate; extend AI provider timeout after production audit |
| jobs45 | 2026-07-23 18:51 | Add mobile account menu, dedicated Google signup, durable user records, consent, onboarding, and authenticated production QA |
| jobs44 | 2026-07-23 18:16 | Fix RTL sidebar branding, responsive overflow safeguards, and adaptive PWA orientation |
| jobs43 | 2026-07-14 20:41 | Production security hardening: same-origin API enforcement, request limits, safer sessions, stronger browser isolation and cache headers, and crawler/security metadata |
| jobs42 | 2026-07-14 20:18 | Harden live ingestion and KV cache, evidence-based matching, liveness and ATS review gates, offline PWA, incremental domain storage, metrics, and authenticated release QA |
| jobs41 | 2026-07-14 18:02 | Production Typst Arabic PDF container, protected DeepSeek health proof, normalized revisioned D1 state, and verified live Remotive feed |
| jobs40 | 2026-07-14 13:43 | Refresh PWA cache for English kit fix |
| jobs39 | 2026-07-14 13:42 | Enforce English application-kit output |
| jobs38 | 2026-07-14 13:23 | Fix Arabic resume upload and account localization |
| jobs37 | 2026-07-14 13:03 | Use the approved editable master resume in the browser AI fallback |
| jobs36 | 2026-07-14 13:00 | Make subscriber AI workflow editable with approved bilingual master resumes, per-job tailoring briefs, editable application documents, durable state, and mock interview coaching |
| jobs35 | 2026-07-14 12:46 | Add durable application tracker follow-up queue and safe partial job updates |
| jobs34 | 2026-07-14 12:37 | Add official Saudi enterprise career portals for Aramco SABIC stc PIF NEOM Maaden and SAB |
| jobs33 | 2026-07-14 11:58 | Stabilize production OAuth redirect QA without following the external Google redirect |
| jobs32 | 2026-07-14 11:57 | Add verified Saudi government and regional job portals with direct portal access |
| jobs31 | 2026-07-14 11:47 | Wire authenticated source scans to live ingestion worker results instead of placeholder jobs |
| jobs30 | 2026-07-14 11:36 | Add Arabic-English browser OCR for scanned resume PDFs and replace stale UI QA wiring |
| jobs29 | 2026-07-14 09:33 | Arabic-first resume journey, remove IT/Rust assumptions, safer PDF resume extraction |
| jobs28 | 2026-07-14 09:20 | pre-fix rollback before Arabic resume and AI assumption cleanup |
| jobs27 | 2026-07-14 07:02 | add browser-side AI fallback so package generation never hangs |
| jobs26 | 2026-07-14 06:59 | finalize AI timeout fallback for responsive website journey |
| jobs25 | 2026-07-14 06:55 | fix resume upload journey, find-jobs proxy and fallback, guest buttons, AI package visibility, and side-menu workflow |
| jobs24 | 2026-07-14 06:45 | pre-fix rollback before making buttons, AI, find-jobs, and resume upload reliable |
| jobs23 | 2026-07-14 06:14 | resume-first mobile journey with bigger logo, PDF upload, hidden source preview, and relevance-only jobs |
| jobs22 | 2026-07-14 06:07 | pre-change rollback before resume-first journey and logo sizing fixes |
| jobs21 | 2026-07-14 05:24 | Add uploaded JOBS logo and PWA install icon assets |
| jobs20 | 2026-07-14 05:15 | Scope production QA to live qa folder after Arabic theme tests |
| jobs19 | 2026-07-14 05:13 | Arabic-default landing, English switcher, and day-night theme toggle |
| jobs18 | 2026-07-14 05:00 | Mobile command home, authenticated D1 workspace persistence, source workflow, export validation, production QA |
| jobs17 | 2026-07-13 09:55 | Add assisted apply package CTA and follow-up tracker |
| jobs16 | 2026-07-13 09:29 | Add KV crawler cache and Google OAuth account foundation |
| jobs15 | 2026-07-13 07:47 | Tighten live crawler category filters after match smoke |
| jobs14 | 2026-07-13 07:44 | Implement resume-approved live job matching and clean crawler filters |
| jobs13 | 2026-07-13 06:17 | Add resume-first AI coach workflow and remove Kimi model |
| jobs12 | 2026-07-13 05:50 | Harden OpenRouter AI Writer JSON parsing |
| jobs11 | 2026-07-13 05:42 | Route MiniMax GLM and Kimi AI Writer models through OpenRouter |
| jobs10 | 2026-07-13 04:42 | Add Cloudflare ingestion worker, AI Writer model selection, approved DOCX/PDF exports, and interactive interview prep |
| jobs9 | 2026-07-13 04:05 | Add subscriber original resume editor, friendly how-it-works guidance, and deeper ghostwriter resume output |
| jobs8 | 2026-07-11 05:15 | Ignore user-owned data paths and finalize DeepSeek ghost writer defaults |
| jobs7 | 2026-07-11 05:14 | Set DeepSeek V4 Flash as default ghost writer AI provider |
| jobs6 | 2026-07-11 03:32 | Add production ghost writer for bilingual resume, cover letter, and interview preparation kits |
| jobs5 | 2026-07-11 02:56 | Finalize jobs.wasfai.com active custom-domain handoff after DNS verification |
| jobs4 | 2026-07-11 02:54 | Mobile-first responsive PWA polish with desktop layout fix, install icons, and upgraded offline cache |
| jobs3 | 2026-07-11 02:14 | Launch Cloudflare Pages production with Functions bootstrap API, deployment handoff, and jobs.wasfai.com custom-domain setup |
| jobs2 | 2026-07-11 01:37 | Add voice-dna.md, DATA_CONTRACT.md, tools/check-contract.mjs (system/user boundary + voice guardrail) |
| jobs1 | 2026-07-11 00:12 | Initial MENA job-search command center PWA prototype: Arabic-first RTL mobile UI, 5-tab bottom nav (البحث/الوظائف/الإعدادات/الحساب/النتيجة), multi-select + bulk-move, sources + فحص تلقائي with Rust background worker, JSON-LD/HTML live connectors (WUZZUF, Bayt, Khamsat, generic), approved-API guard for LinkedIn/Indeed, 52-test green cargo test --lib |
