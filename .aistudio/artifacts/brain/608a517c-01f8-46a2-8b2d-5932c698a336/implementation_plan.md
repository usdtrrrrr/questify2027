# Question Explanation Management, Informative Public Pages & SEO Suite

A unified architecture to view, filter, and manually edit question explanations for Administrators and Educators, alongside 4 publication-ready English informational pages (About, Privacy, Terms, Contact) with shared footer integration, and search engine discovery routes (`sitemap.ts`, `robots.txt`).

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Key preferences confirmed from Phase 1 clarifying questions:
> - **Explanation Visibility & Indicators**: Status badge/indicator (`Has explanation` vs `Missing explanation`) across Admin Question Bank and Educator Test Question tables, with dedicated quick-filters to isolate questions lacking explanations.
> - **Editing Experience**: Clean, focused **Manual Text Editing Modal** allowing instant viewing, rich markdown editing, and saving of explanations directly from question lists without navigating away.
> - **Static Pages & Legal Coverage**: 4 standalone English pages (`/about`, `/privacy`, `/terms`, `/contact`) with simulated interactive contact form, explicit cookie & 3rd-party ad disclaimers, and zero sensitive data collection disclosures.
> - **Crawler & SEO**: Dynamic Next.js standard `app/sitemap.ts` and `public/robots.txt` indexing public test catalogs and pages.

---

## 1. Overview & Core Concept

Questify enables students, educators, and administrators to practice and evaluate digital literacy and certification skills. 

1. **Question Explanation Quality Assurance**:
   - Both Educators and Admins need immediate visibility into whether questions have detailed rationale/explanations for student feedback.
   - Distinctive, non-intrusive status indicators highlight complete vs. missing explanations.
   - A dedicated **Edit Explanation Modal** allows one-click reviewing and saving of explanations.

2. **Public Informational & Legal Pages**:
   - `/about`: Mission statement, interactive engine capabilities, adaptive learning tracks, and certification standards.
   - `/privacy`: Comprehensive privacy policy detailing cookie usage, 3rd-party ad/analytics notice, strict protection of student data, and zero sensitive personal data collection.
   - `/terms`: Terms of service covering platform rules, intellectual property, academic integrity, and simulated evaluation licenses.
   - `/contact`: Interactive contact page featuring inquiry category selection, form validation, and feedback confirmation.

3. **SEO Infrastructure**:
   - `app/sitemap.ts`: Next.js App Router sitemap returning XML sitemap entries for all static pages (`/`, `/about`, `/privacy`, `/terms`, `/contact`, `/quests`) and public test entries.
   - `public/robots.txt`: Robots configuration guiding search engine bots, disallowing `/api/` and `/admin/` while referencing the sitemap.

---

## 2. User Experience & Visual Design

### Key User Flows

```
[Educator / Admin Dashboard]
        │
        ├──► [Question Table / Bank] ───► Visual Explanation Indicator (Complete / Missing)
        │                                        │
        │                                        ▼
        │                                 [Click "Edit Explanation"]
        │                                        │
        │                                        ▼
        │                                 [Manual Explanation Modal]
        │                                 - Question prompt preview
        │                                 - Markdown text editor
        │                                 - Save & instant table update
        │
[Public Visitor]
        │
        ├──► [Global Footer Links]
        │         ├──► /about    (Platform background, interactive features)
        │         ├──► /privacy  (Cookies, 3rd party ads, data safeguards)
        │         ├──► /terms    (Fair use, test taker code of conduct)
        │         └──► /contact  (Interactive message form with validation)
```

### Visual Identity & Theme
- **Dominant Neutral Canvas (60%)**: Light slate off-white background (`bg-slate-50/50`) with pure white card surfaces (`bg-white`).
- **Structural Surfaces (30%)**: Hairline borders (`border-slate-200/80`), subtle slate typography (`text-slate-600` / `text-slate-900`), and structured tabular matrices.
- **Accent Budget (10%)**: Questify Indigo Primary (`bg-indigo-600`, `text-indigo-600`), Emerald for complete explanations (`text-emerald-700`, `bg-emerald-50`), Amber for missing explanations (`text-amber-700`, `bg-amber-50`).
- **Typography**: Display headlines paired with `Plus Jakarta Sans` / system sans for crystal-clear readability and tabular numerals (`tabular-nums`) for metric accuracy.

---

## 3. Key Product Decisions & Trade-Offs

1. **Inline Explanation Modal vs. Full Page Navigation**:
   - *Chosen Approach*: Lightweight modal with question preview and markdown textarea.
   - *Why*: Allows educators and admins to audit and fill multiple missing explanations in rapid sequence without losing pagination, search queries, or filter state.

2. **Filterable Explanation Status in Question Tables**:
   - *Chosen Approach*: Add filter options (`All`, `With Explanation`, `Missing Explanation`) alongside search inputs in Admin Question Bank and Educator Test Editor.
   - *Why*: Reduces manual scanning time for curriculum managers curating hundreds of questions.

3. **Contact Form Simulation**:
   - *Chosen Approach*: Client-side validated form with responsive state machine (`idle` → `submitting` → `success`), simulated network response delay, and reset capabilities.
   - *Why*: Provides immediate, production-grade interactive UX without requiring third-party SMTP server secrets.

---

## 4. Technical Architecture & Data Strategy

```
┌───────────────────────────────────────────────────────────────────────────┐
│                          Questify Frontend Layer                          │
├───────────────────────────────┬───────────────────────────────────────────┤
│ Educator & Admin Management   │ Public Informational & Legal Pages        │
│ ├─ QuestionTable & TestEditor │ ├─ /about (Mission & Feature Spotlight)   │
│ ├─ ExplanationBadge Indicator │ ├─ /privacy (Cookie & 3rd Party Ad Policy)│
│ ├─ EditExplanationModal       │ ├─ /terms (Academic Integrity & Usage)    │
│ └─ ExplanationFilter Bar      │ ├─ /contact (Simulated Inquiry Form)      │
│                               │ └─ Global Footer (Navigation Links)       │
└───────────────────────────────┴───────────────────────────────────────────┘
                                    │
                                    ▼
┌───────────────────────────────────────────────────────────────────────────┐
│                      Next.js API & Metadata Routes                        │
├───────────────────────────────────────────────────────────────────────────┤
│ ├─ PATCH /api/admin/questions/[id] (Update explanation & metadata)        │
│ ├─ PATCH /api/educator/tests/[id]/questions/[qId] (Update test question)  │
│ ├─ GET /sitemap.xml (via app/sitemap.ts)                                  │
│ └─ /robots.txt (via public/robots.txt)                                    │
└───────────────────────────────────────────────────────────────────────────┘
```

### Core Components & Handlers

1. **`components/admin/EditExplanationModal.tsx` & `components/educator/EditExplanationModal.tsx`**:
   - Modal component taking `question`, `isOpen`, `onClose`, `onSave`.
   - Displays question stem, correct answer summary, and controlled textarea for explanation.
   - Handles saving with pending state and error toast feedback.

2. **`components/admin/QuestionTable.tsx` & `app/educator/tests/[id]/page.tsx`**:
   - Visual indicator badge:
     - If `explanation?.trim()` exists: Emerald subtle tag (`Explanation: Ready`).
     - If empty: Amber warning indicator (`Missing Explanation`) with click affordance `+ Add`.
   - Filter dropdown: Filter by explanation status (`all` | `has_explanation` | `missing_explanation`).

3. **Public Pages**:
   - `app/about/page.tsx`: English platform overview, interactive question types showcase, real-time analytics engine summary.
   - `app/privacy/page.tsx`: Explicit disclosure regarding cookie storage, analytics, third-party advertising partners, zero sensitive personal information collection, and GDPR/COPPA adherence.
   - `app/terms/page.tsx`: Comprehensive terms covering user accounts, educator assessment rights, intellectual property, and fair practice.
   - `app/contact/page.tsx`: Interactive form with full field validation (name, email, topic, message) and animated success confirmation state.

4. **SEO & Discovery**:
   - `app/sitemap.ts`: Dynamic metadata route generating sitemap objects with lastModified, changeFrequency, and priority.
   - `public/robots.txt`: Standard search engine crawler directives.
