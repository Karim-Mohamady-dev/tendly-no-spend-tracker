# Tendly — No-Spend Challenge Tracker

An original rebuild of the "Tendly" no-spend challenge tracker shown in a Code & Chill video. All code was written from scratch for this project; nothing was copied from the seller's templates or source code.

## What it does

- **Remaining balance card** — starts at £303.58 of a £640.58 monthly budget, with spent-this-month and saved-vs-usual figures and a budget progress bar. The balance updates live when an expense is added.
- **Clean-days tracker** — a progress ring showing clean days out of the days elapsed this month, plus a full monthly calendar. Clean days carry a green dot, spent days a red dot, future days are greyed out. **Today is tappable**: tap it to toggle between clean and spent, and the clean-days count updates live.
- **Daily check-in** — "How was today?" with three options (Great / Okay / Tough). The selection is saved per day and shown as selected.
- **Upcoming bills** — Phone £18 (due in 3 days), Council tax £145 (due in 12 days), Internet £32 (due in 6 days), each with a due date and a "Mark paid" button that marks it paid.
- **Challenge rules** — a checklist in the sidebar (No takeaway coffee, No impulse buys, Cook at home, No takeaway meals, No new clothes, Walk instead of a taxi) with tickable checkboxes.
- **Spending by category** — Groceries, Transport, Bills and Fun, each with spent-vs-budget progress bars that grow when expenses are added.
- **Add an expense** — amount (£), category dropdown and note. Submitting subtracts from the balance, prepends the expense to the recent-expenses list, updates the category total, and marks today as a spent day.
- **Bilingual (EN / العربية)** — full English and Arabic translations with RTL layout, toggled from the header. The language choice is remembered.
- **Persistence** — balance, clean/spent days, check-ins, rules, paid bills and expenses are all saved in `localStorage` (key `tendly-state-v1`) and survive reloads. State resets automatically when a new month starts.

## Demo data

All figures shown on first load are **demo data**, labelled with a "Demo data" badge in the header: the £303.58 balance, the seeded clean/spent days, the three sample expenses and the category totals. Everything is editable through the UI — add an expense or tap today and the numbers change for real.

## Tech

React 19 + TypeScript + Vite + Tailwind CSS v4. No backend; state lives in `localStorage`.

## Run it

```bash
npm run dev     # development server
npm run build   # production build (tsc + vite)
npm run preview # preview the production build
```
