import { useEffect, useMemo, useState } from 'react'
import {
  Bus,
  CalendarBlank,
  Check,
  CheckCircle,
  Coffee,
  CookingPot,
  DeviceMobile,
  Footprints,
  Globe,
  Leaf,
  ListChecks,
  PiggyBank,
  Pizza,
  Plus,
  Receipt,
  ChartPie,
  ShoppingBag,
  ShoppingCart,
  Smiley,
  SmileyMeh,
  SmileySad,
  Sparkle,
  TShirt,
  Wallet,
  WifiHigh,
} from '@phosphor-icons/react'
import { detectLang, useDict, type Lang } from './i18n'

type Checkin = 'great' | 'okay' | 'tough'
type CategoryId = 'groceries' | 'transport' | 'bills' | 'fun'

interface Expense {
  id: string
  amount: number
  category: CategoryId
  note: string
  date: string
}

interface Persisted {
  monthKey: string
  balance: number
  spentDays: number[]
  checkins: Record<string, Checkin>
  rules: Record<string, boolean>
  billsPaid: string[]
  expenses: Expense[]
  categorySpent: Record<CategoryId, number>
}

const STORAGE_KEY = 'tendly-state-v1'
const MONTHLY_BUDGET = 640.58
const STARTING_BALANCE = 303.58

function isoLocal(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function daysAgo(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return isoLocal(d)
}

function defaultState(monthKey: string, todayNum: number): Persisted {
  return {
    monthKey,
    balance: STARTING_BALANCE,
    spentDays: [5, 9, 13].filter((d) => d < todayNum),
    checkins: {},
    rules: {},
    billsPaid: [],
    expenses: [
      { id: 'e1', amount: 24.5, category: 'groceries', note: 'Weekly shop at Tesco', date: daysAgo(2) },
      { id: 'e2', amount: 6.8, category: 'transport', note: 'Bus fare to work', date: daysAgo(1) },
      { id: 'e3', amount: 12.0, category: 'fun', note: 'Cinema ticket', date: daysAgo(4) },
    ],
    categorySpent: { groceries: 86.4, transport: 21.6, bills: 195.0, fun: 34.0 },
  }
}

function loadState(monthKey: string, todayNum: number): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Persisted
      if (parsed.monthKey === monthKey && typeof parsed.balance === 'number') return parsed
    }
  } catch {
    // corrupted storage — fall through to defaults
  }
  return defaultState(monthKey, todayNum)
}

const CATEGORY_META: { id: CategoryId; budget: number; icon: typeof ShoppingBag }[] = [
  { id: 'groceries', budget: 120, icon: ShoppingBag },
  { id: 'transport', budget: 40, icon: Bus },
  { id: 'bills', budget: 220, icon: Receipt },
  { id: 'fun', budget: 50, icon: Sparkle },
]

const RULES: { id: string; icon: typeof Coffee }[] = [
  { id: 'noCoffee', icon: Coffee },
  { id: 'noImpulse', icon: ShoppingCart },
  { id: 'cookAtHome', icon: CookingPot },
  { id: 'noTakeaway', icon: Pizza },
  { id: 'noNewClothes', icon: TShirt },
  { id: 'walkMore', icon: Footprints },
]

const BILLS: { id: string; amount: number; inDays: number; icon: typeof Receipt }[] = [
  { id: 'phone', amount: 18, inDays: 3, icon: DeviceMobile },
  { id: 'council', amount: 145, inDays: 12, icon: Receipt },
  { id: 'internet', amount: 32, inDays: 6, icon: WifiHigh },
]

const CHECKINS: { id: Checkin; icon: typeof Smiley; color: string; active: string }[] = [
  { id: 'great', icon: Smiley, color: 'text-[#1E5C3A]', active: 'bg-[#1E5C3A] text-white border-[#1E5C3A]' },
  { id: 'okay', icon: SmileyMeh, color: 'text-[#B7791F]', active: 'bg-[#D9A441] text-white border-[#D9A441]' },
  { id: 'tough', icon: SmileySad, color: 'text-[#B4452F]', active: 'bg-[#C65D45] text-white border-[#C65D45]' },
]

function gbp(n: number): string {
  return `£${n.toFixed(2)}`
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => detectLang())
  const { t } = useDict(lang)

  const now = useMemo(() => new Date(), [])
  const year = now.getFullYear()
  const month = now.getMonth()
  const todayNum = now.getDate()
  const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`
  const todayKey = isoLocal(now)

  const [state, setState] = useState<Persisted>(() => loadState(monthKey, todayNum))

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // storage unavailable — state still works in memory
    }
  }, [state])

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    try {
      localStorage.setItem('tendly-lang', lang)
    } catch {
      // ignore
    }
  }, [lang])

  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<CategoryId>('groceries')
  const [note, setNote] = useState('')
  const [justAdded, setJustAdded] = useState(false)

  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstWeekday = new Date(year, month, 1).getDay() // 0 = Sunday
  const spentSet = new Set(state.spentDays)
  const cleanCount = todayNum - state.spentDays.filter((d) => d <= todayNum).length
  const cleanPct = Math.round((cleanCount / todayNum) * 100)
  const spentThisMonth = (Object.values(state.categorySpent) as number[]).reduce((a, b) => a + b, 0)
  const todayCheckin = state.checkins[todayKey]
  const unpaidBills = BILLS.filter((b) => !state.billsPaid.includes(b.id))

  const locale = lang === 'ar' ? 'ar-EG' : 'en-GB'
  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(now)
  const weekdayNames = useMemo(() => {
    const sunday = new Date(now)
    sunday.setDate(sunday.getDate() - sunday.getDay())
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(sunday)
      d.setDate(sunday.getDate() + i)
      return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(d)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale])

  function toggleToday() {
    setState((s) => ({
      ...s,
      spentDays: spentSet.has(todayNum)
        ? s.spentDays.filter((d) => d !== todayNum)
        : [...s.spentDays, todayNum],
    }))
  }

  function setCheckin(c: Checkin) {
    setState((s) => ({ ...s, checkins: { ...s.checkins, [todayKey]: c } }))
  }

  function toggleRule(id: string) {
    setState((s) => ({ ...s, rules: { ...s.rules, [id]: !s.rules[id] } }))
  }

  function markBillPaid(id: string) {
    setState((s) => ({ ...s, billsPaid: [...s.billsPaid, id] }))
  }

  function addExpense(e: React.FormEvent) {
    e.preventDefault()
    const value = parseFloat(amount)
    if (!value || value <= 0) return
    const expense: Expense = {
      id: `e-${Date.now()}`,
      amount: Math.round(value * 100) / 100,
      category,
      note: note.trim() || t(`categories.${category}`),
      date: todayKey,
    }
    setState((s) => ({
      ...s,
      balance: Math.round((s.balance - expense.amount) * 100) / 100,
      expenses: [expense, ...s.expenses],
      categorySpent: { ...s.categorySpent, [category]: Math.round((s.categorySpent[category] + expense.amount) * 100) / 100 },
      spentDays: spentSet.has(todayNum) ? s.spentDays : [...s.spentDays, todayNum],
    }))
    setAmount('')
    setNote('')
    setJustAdded(true)
    window.setTimeout(() => setJustAdded(false), 2500)
  }

  function categoryIcon(id: CategoryId) {
    return CATEGORY_META.find((c) => c.id === id)?.icon ?? ShoppingBag
  }

  function formatExpenseDate(dateStr: string): string {
    if (dateStr === todayKey) return t('expense.today')
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(new Date(`${dateStr}T12:00:00`))
  }

  const ringR = 52
  const ringC = 2 * Math.PI * ringR

  const rulesList = (dark = false) => (
    <section id="rules" className={`rounded-3xl p-5 shadow-sm ring-1 ${dark ? 'bg-white/10 ring-white/10' : 'bg-white/60 ring-[#1E5C3A]/10'}`}>
      <div className="mb-1 flex items-center gap-2">
        <ListChecks size={20} weight="bold" className={dark ? 'text-[#7ED3A5]' : 'text-[#1E5C3A]'} />
        <h2 className={`text-base font-extrabold ${dark ? 'text-white' : 'text-[#1E5C3A]'}`}>{t('rules.title')}</h2>
      </div>
      <p className={`mb-4 text-xs ${dark ? 'text-[#CFE3D4]' : 'text-[#5A6B5E]'}`}>{t('rules.subtitle')}</p>
      <ul className="space-y-2">
        {RULES.map((rule) => {
          const Icon = rule.icon
          const checked = !!state.rules[rule.id]
          return (
            <li key={rule.id}>
              <button
                type="button"
                onClick={() => toggleRule(rule.id)}
                aria-pressed={checked}
                className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-start text-sm font-semibold transition ${
                  checked
                    ? 'bg-[#E7F2E9] text-[#1E5C3A] line-through opacity-90'
                    : dark
                      ? 'bg-white/5 text-[#F4EFE2] hover:bg-white/15'
                      : 'bg-white text-[#24402F] hover:bg-[#F1EFE6]'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                    checked
                      ? 'border-[#1E5C3A] bg-[#1E5C3A] text-white'
                      : dark
                        ? 'border-white/50 bg-transparent text-transparent'
                        : 'border-[#C9C2AF] bg-white text-transparent'
                  }`}
                >
                  <Check size={14} weight="bold" />
                </span>
                <Icon size={18} className="shrink-0 text-[#4CAF7D]" />
                <span>{t(`rules.${rule.id}`)}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )

  const categoriesCard = (dark = false) => (
    <section className={`rounded-3xl p-5 shadow-sm ring-1 ${dark ? 'bg-white/10 ring-white/10' : 'bg-white/60 ring-[#1E5C3A]/10'}`}>
      <div className="mb-4 flex items-center gap-2">
        <ChartPie size={20} weight="bold" className={dark ? 'text-[#7ED3A5]' : 'text-[#1E5C3A]'} />
        <h2 className={`text-base font-extrabold ${dark ? 'text-white' : 'text-[#1E5C3A]'}`}>{t('categories.title')}</h2>
      </div>
      <ul className="space-y-4">
        {CATEGORY_META.map((cat) => {
          const Icon = cat.icon
          const spent = state.categorySpent[cat.id]
          const pct = Math.min(100, Math.round((spent / cat.budget) * 100))
          return (
            <li key={cat.id}>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className={`flex items-center gap-2 font-semibold ${dark ? 'text-[#F4EFE2]' : 'text-[#24402F]'}`}>
                  <Icon size={17} className="text-[#4CAF7D]" />
                  {t(`categories.${cat.id}`)}
                </span>
                <span className={`font-bold ${dark ? 'text-white' : 'text-[#1E5C3A]'}`}>
                  {gbp(spent)}{' '}
                  <span className={`font-medium ${dark ? 'text-[#BFD8C6]' : 'text-[#8A938A]'}`}>/ {gbp(cat.budget)}</span>
                </span>
              </div>
              <div className={`h-2 overflow-hidden rounded-full ${dark ? 'bg-white/20' : 'bg-[#E9E4D4]'}`}>
                <div
                  className={`h-full rounded-full transition-all ${pct > 90 ? 'bg-[#E88A6D]' : 'bg-[#4CAF7D]'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )

  return (
    <div className="min-h-screen bg-[#FAF6EE] font-sans text-[#24402F]">
      {/* ---------- Sidebar (desktop) ---------- */}
      <aside className="fixed inset-y-0 start-0 hidden w-72 flex-col overflow-y-auto bg-[#1E5C3A] p-5 text-[#F4EFE2] lg:flex">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4CAF7D] text-white">
            <Leaf size={24} weight="fill" />
          </span>
          <div>
            <p className="text-xl font-extrabold leading-tight">{t('app.name')}</p>
            <p className="text-xs text-[#BFD8C6]">{t('app.tagline')}</p>
          </div>
        </div>

        <nav className="mb-6 space-y-1 text-sm font-semibold">
          {[
            { id: 'dashboard', icon: Wallet, href: '#dashboard' },
            { id: 'calendar', icon: CalendarBlank, href: '#calendar' },
            { id: 'expenses', icon: Receipt, href: '#expenses' },
            { id: 'bills', icon: CheckCircle, href: '#bills' },
          ].map((item) => (
            <a
              key={item.id}
              href={item.href}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-white/10"
            >
              <item.icon size={18} />
              {t(`nav.${item.id}`)}
            </a>
          ))}
        </nav>

        <div className="space-y-4">
          {rulesList(true)}
          {categoriesCard(true)}
        </div>

        <p className="mt-auto pt-6 text-center text-xs text-[#9DBFA9]">{t('footer.text')}</p>
      </aside>

      {/* ---------- Main ---------- */}
      <div className="lg:ps-72">
        <header className="sticky top-0 z-20 border-b border-[#E7E0CC] bg-[#FAF6EE]/90 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3 lg:hidden">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E5C3A] text-white">
                <Leaf size={20} weight="fill" />
              </span>
              <div>
                <p className="text-base font-extrabold leading-tight text-[#1E5C3A]">{t('app.name')}</p>
                <p className="text-[11px] text-[#7A857C]">{t('app.tagline')}</p>
              </div>
            </div>
            <p className="hidden text-sm font-semibold text-[#5A6B5E] lg:block">{t('app.greeting')}</p>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#E7F2E9] px-3 py-1 text-xs font-bold text-[#1E5C3A]">{t('app.demo')}</span>
              <button
                type="button"
                onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
                className="flex items-center gap-1.5 rounded-full bg-[#1E5C3A] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#16452C]"
              >
                <Globe size={14} weight="bold" />
                {t('lang.switch')}
              </button>
            </div>
          </div>
        </header>

        <main id="dashboard" className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
          {/* Balance + clean days */}
          <div className="grid gap-5 md:grid-cols-2">
            <section className="overflow-hidden rounded-3xl bg-[#1E5C3A] p-6 text-white shadow-sm">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#BFD8C6]">
                <Wallet size={18} />
                {t('balance.title')}
              </div>
              <p className="mt-2 text-5xl font-extrabold tracking-tight">{gbp(state.balance)}</p>
              <p className="mt-1 text-sm text-[#BFD8C6]">{t('balance.subtitle')}</p>
              <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-2xl bg-white/10 p-3">
                  <p className="text-xs text-[#BFD8C6]">{t('balance.spent')}</p>
                  <p className="mt-0.5 text-lg font-extrabold">{gbp(spentThisMonth)}</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-3">
                  <p className="text-xs text-[#BFD8C6]">{t('balance.saved')}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-lg font-extrabold">
                    <PiggyBank size={20} className="text-[#7ED3A5]" />
                    £86.00
                  </p>
                </div>
              </div>
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs text-[#BFD8C6]">
                  <span>{t('balance.budget')}</span>
                  <span>{gbp(MONTHLY_BUDGET)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-[#4CAF7D] transition-all"
                    style={{ width: `${Math.min(100, Math.round((state.balance / MONTHLY_BUDGET) * 100))}%` }}
                  />
                </div>
              </div>
            </section>

            <section className="flex items-center gap-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#1E5C3A]/10">
              <div className="relative h-[124px] w-[124px] shrink-0">
                <svg viewBox="0 0 124 124" className="h-full w-full -rotate-90">
                  <circle cx="62" cy="62" r={ringR} fill="none" stroke="#EDE8D8" strokeWidth="11" />
                  <circle
                    cx="62"
                    cy="62"
                    r={ringR}
                    fill="none"
                    stroke="#4CAF7D"
                    strokeWidth="11"
                    strokeLinecap="round"
                    strokeDasharray={ringC}
                    strokeDashoffset={ringC * (1 - cleanPct / 100)}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-extrabold text-[#1E5C3A]">
                    {cleanCount}
                    <span className="text-base text-[#8A938A]">/{todayNum}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[#8A938A]">{t('streak.days')}</span>
                </div>
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#1E5C3A]">{t('streak.title')}</h2>
                <p className="mt-1 text-sm text-[#5A6B5E]">
                  {cleanCount} {t('streak.of')} {todayNum} {t('streak.days')} — {t('streak.subtitle')}
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#E7F2E9] px-3 py-1 text-xs font-bold text-[#1E5C3A]">
                  <CheckCircle size={14} weight="fill" />
                  {t('streak.keepGoing')}
                </p>
              </div>
            </section>
          </div>

          {/* Calendar + check-in */}
          <div className="grid gap-5 md:grid-cols-5">
            <section id="calendar" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#1E5C3A]/10 md:col-span-3">
              <div className="mb-1 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#1E5C3A]">
                  <CalendarBlank size={20} weight="bold" />
                  {t('calendar.title')}
                </h2>
                <span className="text-sm font-bold text-[#5A6B5E]">{monthLabel}</span>
              </div>
              <p className="mb-4 text-xs text-[#8A938A]">{t('calendar.tapToday')}</p>
              <div className="mb-2 grid grid-cols-7 text-center text-xs font-bold text-[#8A938A]">
                {weekdayNames.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: firstWeekday }, (_, i) => (
                  <span key={`blank-${i}`} />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const day = i + 1
                  const isToday = day === todayNum
                  const isFuture = day > todayNum
                  const isSpent = spentSet.has(day)
                  return (
                    <button
                      key={day}
                      type="button"
                      disabled={isFuture}
                      onClick={isToday ? toggleToday : undefined}
                      title={isToday ? t('calendar.tapToday') : undefined}
                      className={`relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm font-bold transition ${
                        isToday
                          ? isSpent
                            ? 'bg-[#FBE9E4] text-[#B4452F] ring-2 ring-[#C65D45]'
                            : 'bg-[#1E5C3A] text-white ring-2 ring-[#4CAF7D] ring-offset-2 ring-offset-white'
                          : isFuture
                            ? 'cursor-default text-[#C6C0AC]'
                            : isSpent
                              ? 'bg-[#FBE9E4] text-[#B4452F]'
                              : 'bg-[#E7F2E9] text-[#1E5C3A]'
                      }`}
                    >
                      {day}
                      {!isFuture && (
                        <span
                          className={`mt-0.5 h-1.5 w-1.5 rounded-full ${isSpent ? 'bg-[#C65D45]' : 'bg-[#4CAF7D]'}`}
                        />
                      )}
                    </button>
                  )
                })}
              </div>
              <div className="mt-4 flex flex-wrap gap-4 text-xs font-semibold text-[#5A6B5E]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#4CAF7D]" /> {t('calendar.clean')}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#C65D45]" /> {t('calendar.spent')}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#E3DDC9]" /> {t('calendar.upcoming')}
                </span>
              </div>
            </section>

            <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#1E5C3A]/10 md:col-span-2">
              <h2 className="text-lg font-extrabold text-[#1E5C3A]">{t('checkin.title')}</h2>
              <p className="mt-1 text-sm text-[#5A6B5E]">{t('checkin.question')}</p>
              <div className="mt-4 space-y-2">
                {CHECKINS.map((opt) => {
                  const Icon = opt.icon
                  const selected = todayCheckin === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCheckin(opt.id)}
                      aria-pressed={selected}
                      className={`flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-sm font-bold transition ${
                        selected ? opt.active : `border-[#E9E4D4] bg-white ${opt.color} hover:border-[#C9C2AF]`
                      }`}
                    >
                      <Icon size={22} weight={selected ? 'fill' : 'regular'} />
                      {t(`checkin.${opt.id}`)}
                      {selected && <Check size={16} weight="bold" className="ms-auto" />}
                    </button>
                  )
                })}
              </div>
              {todayCheckin && (
                <p className="mt-3 flex items-center gap-1.5 text-xs font-bold text-[#1E5C3A]">
                  <CheckCircle size={15} weight="fill" className="text-[#4CAF7D]" />
                  {t('checkin.saved')}
                </p>
              )}
            </section>
          </div>

          {/* Bills + add expense */}
          <div className="grid gap-5 md:grid-cols-2">
            <section id="bills" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#1E5C3A]/10">
              <h2 className="mb-4 text-lg font-extrabold text-[#1E5C3A]">{t('bills.title')}</h2>
              {unpaidBills.length === 0 ? (
                <p className="flex items-center gap-2 rounded-2xl bg-[#E7F2E9] px-4 py-3 text-sm font-bold text-[#1E5C3A]">
                  <CheckCircle size={18} weight="fill" className="text-[#4CAF7D]" />
                  {t('bills.allPaid')}
                </p>
              ) : (
                <ul className="space-y-3">
                  {BILLS.map((bill) => {
                    const Icon = bill.icon
                    const paid = state.billsPaid.includes(bill.id)
                    const due = new Date(now)
                    due.setDate(due.getDate() + bill.inDays)
                    const dueLabel =
                      bill.inDays === 0
                        ? t('bills.dueToday')
                        : bill.inDays === 1
                          ? t('bills.dueTomorrow')
                          : t('bills.dueIn').replace('{days}', String(bill.inDays))
                    const dueDateLabel = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(due)
                    return (
                      <li
                        key={bill.id}
                        className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${
                          paid ? 'border-[#D8EADC] bg-[#F4F8F3] opacity-70' : 'border-[#E9E4D4] bg-[#FDFAF3]'
                        }`}
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E7F2E9] text-[#1E5C3A]">
                          <Icon size={20} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className={`truncate text-sm font-bold ${paid ? 'text-[#8A938A] line-through' : 'text-[#24402F]'}`}>
                            {t(`billNames.${bill.id}`)}
                          </p>
                          <p className="text-xs text-[#8A938A]">
                            {dueDateLabel} · {dueLabel}
                          </p>
                        </div>
                        <span className="text-sm font-extrabold text-[#1E5C3A]">{gbp(bill.amount)}</span>
                        {paid ? (
                          <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#E7F2E9] px-2.5 py-1 text-xs font-bold text-[#1E5C3A]">
                            <Check size={13} weight="bold" />
                            {t('bills.paid')}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => markBillPaid(bill.id)}
                            className="shrink-0 rounded-full bg-[#1E5C3A] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#16452C]"
                          >
                            {t('bills.markPaid')}
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>

            <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#1E5C3A]/10">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-[#1E5C3A]">
                <Plus size={20} weight="bold" />
                {t('expense.title')}
              </h2>
              <form onSubmit={addExpense} className="space-y-3">
                <div>
                  <label htmlFor="amount" className="mb-1 block text-xs font-bold text-[#5A6B5E]">
                    {t('expense.amount')}
                  </label>
                  <input
                    id="amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    inputMode="decimal"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-[#E0D9C4] bg-[#FDFAF3] px-3 py-2.5 text-base font-bold text-[#24402F] outline-none placeholder:text-[#B9B29E] focus:border-[#4CAF7D] focus:ring-2 focus:ring-[#4CAF7D]/30"
                  />
                </div>
                <div>
                  <label htmlFor="category" className="mb-1 block text-xs font-bold text-[#5A6B5E]">
                    {t('expense.category')}
                  </label>
                  <select
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CategoryId)}
                    className="w-full rounded-xl border border-[#E0D9C4] bg-[#FDFAF3] px-3 py-2.5 text-sm font-bold text-[#24402F] outline-none focus:border-[#4CAF7D] focus:ring-2 focus:ring-[#4CAF7D]/30"
                  >
                    {CATEGORY_META.map((c) => (
                      <option key={c.id} value={c.id}>
                        {t(`categories.${c.id}`)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="note" className="mb-1 block text-xs font-bold text-[#5A6B5E]">
                    {t('expense.note')}
                  </label>
                  <input
                    id="note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t('expense.notePlaceholder')}
                    className="w-full rounded-xl border border-[#E0D9C4] bg-[#FDFAF3] px-3 py-2.5 text-sm font-semibold text-[#24402F] outline-none placeholder:text-[#B9B29E] focus:border-[#4CAF7D] focus:ring-2 focus:ring-[#4CAF7D]/30"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#1E5C3A] py-3 text-sm font-extrabold text-white transition hover:bg-[#16452C]"
                >
                  {t('expense.add')}
                </button>
                {justAdded && (
                  <p className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#1E5C3A]">
                    <CheckCircle size={15} weight="fill" className="text-[#4CAF7D]" />
                    {t('expense.added')}
                  </p>
                )}
              </form>
            </section>
          </div>

          {/* Recent expenses */}
          <section id="expenses" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#1E5C3A]/10">
            <h2 className="mb-4 text-lg font-extrabold text-[#1E5C3A]">{t('expense.recent')}</h2>
            {state.expenses.length === 0 ? (
              <p className="text-sm text-[#8A938A]">{t('expense.noExpenses')}</p>
            ) : (
              <ul className="divide-y divide-[#F0EBDD]">
                {state.expenses.map((exp) => {
                  const Icon = categoryIcon(exp.category)
                  return (
                    <li key={exp.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E7F2E9] text-[#1E5C3A]">
                        <Icon size={19} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#24402F]">{exp.note}</p>
                        <p className="text-xs text-[#8A938A]">
                          {t(`categories.${exp.category}`)} · {formatExpenseDate(exp.date)}
                        </p>
                      </div>
                      <span className="text-sm font-extrabold text-[#B4452F]">−{gbp(exp.amount)}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {/* Mobile-only: rules + categories */}
          <div className="space-y-5 lg:hidden">
            {rulesList()}
            {categoriesCard()}
          </div>

          <footer className="pb-2 pt-2 text-center text-xs text-[#8A938A]">{t('footer.text')}</footer>
        </main>
      </div>
    </div>
  )
}
