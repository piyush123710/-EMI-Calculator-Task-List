# ClearLedger — Loan EMI Calculator & Minimalist Task List

A minimalist, responsive **React + JavaScript (`.jsx`/`.js`)** web application that pairs a validated **Loan EMI Calculator** (with a yearly/monthly amortization schedule) and a **`localStorage`-persisted Task List** with full light and dark mode support.

**Live Demo:** [https://emi-calculator-task-list-ohkt-ebon.vercel.app/](https://emi-calculator-task-list-ohkt-ebon.vercel.app/)

---

## Features

### 1. Loan EMI Calculator (`src/components/EmiCalculator.jsx`)
- **Interactive Inputs**:
  - **Loan Amount (`₹`)** — numeric input + synchronized range slider (`₹1,000` to `₹10,00,00,000`).
  - **Annual Interest Rate (`% p.a.`)** — numeric input + synchronized range slider (`0.1%` to `40%`).
  - **Loan Tenure** — numeric input + slider with a **Years / Months** segmented toggle that converts values accurately when switching units.
- **Input Validation (`src/utils/emi.js`)**:
  - Validates required fields, non-numeric/negative values, integer months, and min/max bounds.
  - Displays accessible inline error messages (`role="alert"`, `aria-invalid`, `aria-describedby`) and prevents invalid `NaN`/`Infinity` outputs.
- **Outputs**:
  - **Monthly EMI**
  - **Total Interest Payable**
  - **Total Payment** (`Principal + Total Interest`)
  - **Principal vs. Interest Ratio Bar** with percentage split
  - **Repayment Schedule (`src/components/AmortizationTable.jsx`)** with **Yearly** and **Monthly** views and tabular numeral alignment
- **One-Click Task Capture**: Save the calculated loan scenario directly into your Task List.

### 2. Minimalist Task List (`src/components/TaskManager.jsx`)
- **Add Tasks**: Validated input form preventing blank tasks.
- **Inline Edit**: Click the edit button (or double-click a task) to edit inline; press `Enter` to save or `Escape` to cancel.
- **Complete & Delete**: Toggle task completion status and remove tasks with a **4.5-second Undo banner**.
- **Filter & Cleanup**: Switch between `All`, `Active`, and `Completed` views and clear completed items in one click.
- **Efficient State Management (`src/reducers/taskReducer.js`)**: Powered by React `useReducer` for predictable immutable updates.

### 3. Dark Mode & Responsive UI
- **Light / Dark Theme Toggle (`src/hooks/useTheme.js`)**: Uses Tailwind CSS v4 `@custom-variant dark` and toggles `.dark` on `<html>`, persisted in `localStorage` with an early inline script in `index.html` to prevent theme flicker.
- **Responsive Layout**: Split-column desktop workspace (`Workspace`), focused single-tool views (`EMI Calculator`, `Task List`, `Schedule`), and a mobile-friendly tab switcher.

---

## Tech Stack

- **Framework**: React 19 (JavaScript `.jsx` / `.js`)
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS v4
- **Icons**: Lucide React

---

## Project Structure

```text
├── index.html                        # Entry HTML + Google Fonts + theme init script
├── package.json
├── vite.config.ts
└── src/
    ├── main.jsx                      # React root mount
    ├── App.jsx                       # Top-level workspace layout & reducer wiring
    ├── index.css                     # Tailwind CSS v4 config & @custom-variant dark
    ├── components/
    │   ├── Header.jsx                # 3-zone top bar with navigation & dark mode toggle
    │   ├── EmiCalculator.jsx         # Standalone reusable EMI calculator component
    │   ├── AmortizationTable.jsx     # Yearly/Monthly repayment schedule table
    │   └── TaskManager.jsx           # Minimalist task CRUD & filter component
    ├── hooks/
    │   └── useTheme.js               # Light/dark mode state & localStorage sync
    ├── reducers/
    │   └── taskReducer.js            # Pure task reducer & localStorage helpers
    └── utils/
        └── emi.js                    # EMI formula, validation, schedule & INR formatter
```

---

## EMI Calculation Formula & Validation Rules

### Formula
Monthly EMI is calculated using the standard reducing-balance formula:

$$\text{EMI} = P \times \frac{r(1 + r)^n}{(1 + r)^n - 1}$$

Where:
- **$P$** = Principal Loan Amount
- **$r$** = Monthly Interest Rate = $\frac{\text{Annual Rate}}{12 \times 100}$
- **$n$** = Loan Tenure in Months

*(If $r = 0$, the utility safely falls back to $P / n$.)*

### Validation Bounds

| Field | Rule |
| :--- | :--- |
| **Loan Amount** | Required, numeric, `₹1,000` to `₹10,00,00,000` |
| **Interest Rate** | Required, numeric, `0.1%` to `40%` p.a. |
| **Tenure** | Required, `1` to `360` months (whole number when in Months mode; up to `30` years in Years mode) |

---

## Local Storage Keys

All user state is persisted safely in browser `localStorage` with schema checks:

- `clearledger_tasks_v1` — Saved task list array
- `clearledger_emi_inputs_v1` — Last entered loan amount, rate, tenure, and unit
- `clearledger_theme` — Selected theme (`"light"` or `"dark"`)

---

## Standalone `EmiCalculator` Component Usage

`src/components/EmiCalculator.jsx` is self-contained and can be embedded independently in any React app:

```jsx
import { EmiCalculator } from './components/EmiCalculator';

function Example() {
  return (
    <EmiCalculator
      onValidChange={(data) => {
        // Optional: receives { principal, annualRate, totalMonths, summary } or null
      }}
      onAddToTasks={(summaryText) => {
        // Optional: handle saving EMI summary to a task list
      }}
    />
  );
}
```

---

## Getting Started

### Prerequisites
- Node.js `18+` and `npm`

### Installation & Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Build & Verify

```bash
npm run build
npm run lint
```
