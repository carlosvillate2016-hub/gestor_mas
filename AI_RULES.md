# 🤖 AI Development Rules - GESTOR_MAS

This document outlines the technical stack and architectural rules for maintaining and expanding the GESTOR_MAS application.

## 🛠 Tech Stack

- **Frontend Core:** React 18 with TypeScript for a type-safe, component-driven architecture.
- **Styling:** Tailwind CSS for all layouts and UI components, following a custom "Emerald & Gold" aesthetic.
- **Backend Bridge:** PHP acting as a REST API layer (`api.php`) to handle database operations.
- **Database:** MySQL (Hostinger) utilizing a suffix-based table system (`_j`, `_n`) for data isolation.
- **Data Visualization:** Recharts for all business statistics and performance dashboards.
- **Document Generation:** jsPDF for creating professional, high-fidelity PDFs for sales and orders.
- **Hardware Integration:** html5-qrcode for browser-based barcode and QR scanning.
- **Icons:** Lucide-React for consistent and lightweight vector iconography.

## 📏 Development Rules

### 1. Component Architecture
- Always use **Functional Components** with hooks.
- Prefer **Tailwind CSS** over custom CSS modules or files.
- Aim for high responsiveness using Tailwind's `sm:`, `md:`, `lg:` prefixes.
- Keep components focused and ideally under 150 lines.

### 2. State & Data
- Use **React State/Hooks** for local UI state.
- Use the `api.php?action=fetch&table=...` pattern for data retrieval.
- Always include `admin_id` in API calls to ensure proper data scoping.
- Global application view state is managed via the `ViewState` enum in `types.ts`.

### 3. Styling & UI
- **Border Radii:** Use large rounded corners (`rounded-[2.5rem]`, `rounded-[3rem]`) for main containers.
- **Typography:** Use `font-black` for headings and `font-bold` for body text to maintain the brand identity.
- **Colors:** Primary theme is Emerald (`text-emerald-600`, `bg-emerald-600`). Warnings use Rose (`text-rose-600`).
- **Icons:** Only use `lucide-react` icons.

### 4. Libraries & Utilities
- **Charts:** Only use `recharts`. Do not add D3 or Chart.js.
- **PDFs:** All PDF logic belongs in `lib/` using `jspdf`.
- **Forms:** Use controlled components. Ensure every form has a `Cancel` and `Save` action with loading states.
- **Toasts:** Use the custom toast notification system integrated in `App.tsx`.

### 5. API Guidelines
- New backend features must be added to `api.php`.
- Respect the `_j` and `_n` table mapping logic based on user identification.
- Ensure all responses are valid JSON.

---
*Following these rules ensures consistency, maintainability, and visual harmony across the GESTOR_MAS ecosystem.*