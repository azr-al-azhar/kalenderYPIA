import { useState, useMemo, useRef } from 'react'
import { router } from '@inertiajs/react'
import { PageProps } from '@/types'
import { JenisPresensi, KalenderMap, DayCell } from '@/types/kalender'

interface Props extends PageProps {
    kalender: KalenderMap
    jenisPresensi: JenisPresensi[]
    currentMonth: number
    currentYear: number
    isLoggedIn: boolean
}

const COLOR_MAP: Record<string, { bg: string; text: string; dot: string; border: string }> = {
    'Hari Kerja':   { bg: 'bg-blue-50',   text: 'text-blue-700',   dot: 'bg-blue-500',   border: 'border-blue-200'  },
    'Ramadhan':     { bg: 'bg-green-50',  text: 'text-green-700',  dot: 'bg-green-500',  border: 'border-green-200' },
    'Hari Libur':   { bg: 'bg-red-50',    text: 'text-red-700',    dot: 'bg-red-500',    border: 'border-red-200'   },
    'Hari Spesial': { bg: 'bg-yellow-50', text: 'text-yellow-700', dot: 'bg-yellow-500', border: 'border-yellow-200'},
}

const WEEKDAYS    = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const MONTH_NAMES = [
    'Januari','Februari','Maret','April','Mei','Juni',
    'Juli','Agustus','September','Oktober','November','Desember'
]

function formatTime(t: string | null) { return t ? t.slice(0, 5) : '—' }
function formatDate(dateStr: string) {
    const [y, m, d] = dateStr.split('-')
    return `${parseInt(d)} ${MONTH_NAMES[parseInt(m) - 1]} ${y}`
}

const Spinner = () => (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
    </svg>
)

export default function KalenderIndex({ kalender: initialKalender, jenisPresensi, currentMonth, currentYear, isLoggedIn }: Props) {
    const [month, setMonth] = useState(currentMonth)
    const [year, setYear]   = useState(currentYear)

    const cache    = useRef<Record<string, KalenderMap>>({})
    const cacheKey = `${year}-${month}`
    if (!cache.current[cacheKey]) cache.current[cacheKey] = initialKalender ?? {}

    const [kalender, setKalender] = useState<KalenderMap>(initialKalender ?? {})
    const [loading, setLoading]   = useState(false)

    // Single modal
    const [modal, setModal]       = useState(false)
    const [selected, setSelected] = useState<DayCell | null>(null)
    const [form, setForm]         = useState({ id_jenis_presensi: '', keterangan: '' })
    const [saving, setSaving]     = useState(false)

    // Multi select
    const [multiMode, setMultiMode]         = useState(false)
    const [selectedDates, setSelectedDates] = useState<Set<string>>(new Set())
    const [bulkModal, setBulkModal]         = useState(false)
    const [bulkForm, setBulkForm]           = useState({ id_jenis_presensi: '', keterangan: '' })
    const [bulkSaving, setBulkSaving]       = useState(false)

    // Aturan modal
    const [aturanModal, setAturanModal] = useState(false)

    const today = new Date().toISOString().slice(0, 10)

    // ── Navigation ────────────────────────────────────────────
    function navigate(dir: number) {
        let m = month + dir
        let y = year
        if (m > 12) { m = 1; y++ }
        if (m < 1)  { m = 12; y-- }

        const key = `${y}-${m}`
        if (cache.current[key]) {
            setMonth(m); setYear(y)
            setKalender(cache.current[key])
            setSelectedDates(new Set())
            return
        }

        setLoading(true); setMonth(m); setYear(y); setSelectedDates(new Set())
        router.get('/', { month: m, year: y }, {
            preserveState: true, preserveScroll: true,
            only: ['kalender', 'currentMonth', 'currentYear'],
            onSuccess: (page) => {
                const newKalender = (page.props as unknown as Props).kalender ?? {}
                cache.current[key] = newKalender
                setKalender(newKalender)
                setLoading(false)
            },
            onError: () => setLoading(false),
        })
    }

    function refreshKalender() {
        const key = `${year}-${month}`
        router.get('/', { month, year }, {
            preserveState: true, preserveScroll: true,
            only: ['kalender'],
            onSuccess: (page) => {
                const newKalender = (page.props as unknown as Props).kalender ?? {}
                cache.current[key] = newKalender
                setKalender(newKalender)
            },
        })
    }

    // ── Grid ──────────────────────────────────────────────────
    const days = useMemo<(DayCell | null)[]>(() => {
        const firstDay    = new Date(year, month - 1, 1).getDay()
        const daysInMonth = new Date(year, month, 0).getDate()
        const grid: (DayCell | null)[] = []
        for (let i = 0; i < firstDay; i++) grid.push(null)
        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(d).padStart(2,'0')}`
            grid.push({ date: d, dateStr, data: kalender[dateStr] ?? null })
        }
        return grid
    }, [month, year, kalender])

    // ── Single modal ──────────────────────────────────────────
    function openModal(day: DayCell) {
        if (!isLoggedIn) return
        if (multiMode) { toggleDate(day.dateStr); return }
        setSelected(day)
        setForm({
            id_jenis_presensi: day.data?.id_jenis?.toString() ?? '',
            keterangan: day.data?.keterangan ?? '',
        })
        setModal(true)
    }

    function save() {
        if (!selected || saving) return
        setSaving(true)
        router.post('/kalender', {
            tanggal: selected.dateStr,
            id_jenis_presensi: form.id_jenis_presensi,
            keterangan: form.keterangan,
        }, {
            preserveScroll: true,
            onSuccess: () => { setSaving(false); setModal(false); refreshKalender() },
            onError: () => setSaving(false),
        })
    }

    function remove() {
        if (!selected?.data?.id || saving) return
        setSaving(true)
        router.delete(`/kalender/${selected.data.id}`, {
            preserveScroll: true,
            onSuccess: () => { setSaving(false); setModal(false); refreshKalender() },
            onError: () => setSaving(false),
        })
    }

    // ── Multi select ──────────────────────────────────────────
    function toggleDate(dateStr: string) {
        setSelectedDates(prev => {
            const next = new Set(prev)
            next.has(dateStr) ? next.delete(dateStr) : next.add(dateStr)
            return next
        })
    }

    function selectAllWeekdays() {
        const s = new Set<string>()
        days.forEach((day, i) => { if (day && i % 7 !== 0 && i % 7 !== 6) s.add(day.dateStr) })
        setSelectedDates(s)
    }

    function selectAllWeekends() {
        const s = new Set<string>()
        days.forEach((day, i) => { if (day && (i % 7 === 0 || i % 7 === 6)) s.add(day.dateStr) })
        setSelectedDates(s)
    }

    function saveBulk() {
        if (!bulkForm.id_jenis_presensi || selectedDates.size === 0 || bulkSaving) return
        setBulkSaving(true)
        router.post('/kalender/bulk', {
            tanggal: Array.from(selectedDates),
            id_jenis_presensi: bulkForm.id_jenis_presensi,
            keterangan: bulkForm.keterangan,
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setBulkSaving(false); setBulkModal(false)
                setSelectedDates(new Set()); setMultiMode(false)
                refreshKalender()
            },
            onError: () => setBulkSaving(false),
        })
    }

    const selectedJenis = jenisPresensi.find(jp => jp.id_jenis_presensi === Number(form.id_jenis_presensi))
    const bulkJenis     = jenisPresensi.find(jp => jp.id_jenis_presensi === Number(bulkForm.id_jenis_presensi))

    const counts = useMemo(() => {
        const c: Record<number, number> = {}
        Object.values(kalender).forEach(k => { c[k.id_jenis] = (c[k.id_jenis] ?? 0) + 1 })
        return c
    }, [kalender])

    const datesWithNotes = useMemo(() => {
        return Object.entries(kalender)
            .filter(([, v]) => v.keterangan)
            .sort(([a], [b]) => a.localeCompare(b))
    }, [kalender])

    return (
        <div className="min-h-screen bg-gray-50">

            {/* Top navbar */}
            <nav className="bg-white border-b border-gray-200 px-4 md:px-8 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-gray-800">Kalender</span>
                    <span className="text-lg font-bold text-blue-600">YPIA</span>
                </div>
                <div>
                    {isLoggedIn ? (
                        <button
                            onClick={() => router.post('/logout')}
                            className="px-3 py-1.5 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition">
                            Keluar
                        </button>
                    ) : (
                        <button
                            onClick={() => router.visit('/login')}
                            className="px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition font-medium">
                            Masuk
                        </button>
                    )}
                </div>
            </nav>

            <div className="p-4 md:p-8">
                <div className="max-w-5xl mx-auto">

                    {/* Header */}
                    <div className="flex items-center justify-between mb-6">
                        <button onClick={() => navigate(-1)}
                            className="p-2 rounded-full hover:bg-white hover:shadow transition">
                            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
                            </svg>
                        </button>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-gray-800">
                                {MONTH_NAMES[month - 1]} {year}
                            </h1>
                            {loading && (
                                <svg className="w-5 h-5 text-blue-500 animate-spin" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                                </svg>
                            )}
                        </div>
                        <button onClick={() => navigate(1)}
                            className="p-2 rounded-full hover:bg-white hover:shadow transition">
                            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
                            </svg>
                        </button>
                    </div>

                    {/* Toolbar */}
                    <div className="flex flex-wrap items-center gap-2 mb-4">
                        <div className="flex flex-wrap gap-3 flex-1">
                            {jenisPresensi.map(jp => {
                                const c = COLOR_MAP[jp.jenis_presensi]
                                return (
                                    <div key={jp.id_jenis_presensi} className="flex items-center gap-1.5 text-sm text-gray-600">
                                        <span className={`w-2.5 h-2.5 rounded-full ${c?.dot ?? 'bg-gray-400'}`}/>
                                        {jp.jenis_presensi}
                                    </div>
                                )
                            })}
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => setAturanModal(true)}
                                className="px-3 py-1.5 rounded-lg text-sm font-medium bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 transition">
                                📋 Aturan
                            </button>
                            {/* Only show multi select if logged in */}
                            {isLoggedIn && (
                                <button
                                    onClick={() => { setMultiMode(m => !m); setSelectedDates(new Set()) }}
                                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition
                                        ${multiMode ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                                    {multiMode ? '✓ Mode Pilih' : '⊞ Pilih Banyak'}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Multi toolbar */}
                    {isLoggedIn && multiMode && (
                        <div className="flex flex-wrap items-center gap-2 mb-4 p-3 bg-blue-50 border border-blue-200 rounded-xl">
                            <span className="text-sm text-blue-700 font-medium">{selectedDates.size} tanggal dipilih</span>
                            <div className="flex gap-2 flex-wrap ml-auto">
                                <button onClick={selectAllWeekdays}
                                    className="px-3 py-1.5 text-xs bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600">
                                    Pilih Hari Kerja (Sen–Jum)
                                </button>
                                <button onClick={selectAllWeekends}
                                    className="px-3 py-1.5 text-xs bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600">
                                    Pilih Semua Weekend (Sab+Min)
                                </button>
                                <button onClick={() => setSelectedDates(new Set())}
                                    className="px-3 py-1.5 text-xs bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600">
                                    Bersihkan
                                </button>
                                <button onClick={() => setBulkModal(true)} disabled={selectedDates.size === 0}
                                    className="px-3 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-lg font-medium">
                                    Atur Jenis Presensi →
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Calendar */}
                    <div className={`bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100 transition-opacity ${loading ? 'opacity-50' : 'opacity-100'}`}>
                        <div className="grid grid-cols-7 border-b border-gray-100">
                            {WEEKDAYS.map((w, i) => (
                                <div key={w} className={`py-3 text-center text-xs font-semibold uppercase tracking-wide
                                    ${i === 0 || i === 6 ? 'text-red-400' : 'text-gray-400'}`}>
                                    {w}
                                </div>
                            ))}
                        </div>
                        <div className="grid grid-cols-7">
                            {days.map((day, i) => {
                                if (!day) return <div key={`blank-${i}`} className="h-24 bg-gray-50/50 border-b border-r border-gray-100"/>
                                const isToday    = day.dateStr === today
                                const isWeekend  = i % 7 === 0 || i % 7 === 6
                                const isSelected = selectedDates.has(day.dateStr)
                                const colors     = day.data ? COLOR_MAP[day.data.jenis_presensi] : null
                                return (
                                    <div key={day.dateStr}
                                        onClick={() => isLoggedIn ? openModal(day) : undefined}
                                        className={`h-24 border-b border-r border-gray-100 p-2 transition-all
                                            ${isLoggedIn ? 'cursor-pointer' : 'cursor-default'}
                                            ${isSelected ? 'bg-blue-100 ring-2 ring-inset ring-blue-400'
                                            : colors ? colors.bg
                                            : isLoggedIn ? 'hover:bg-gray-50' : ''}`}>
                                        <div className="flex justify-start mb-1">
                                            <span className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full
                                                ${isToday    ? 'bg-blue-600 text-white'
                                                : isSelected ? 'bg-blue-500 text-white'
                                                : isWeekend  ? 'text-red-400'
                                                : 'text-gray-700'}`}>
                                                {day.date}
                                            </span>
                                        </div>
                                        {day.data && colors && !isSelected && (
                                            <div>
                                                <span className={`inline-block text-[10px] font-medium px-1.5 py-0.5 rounded-md border
                                                    ${colors.bg} ${colors.text} ${colors.border}`}>
                                                    {day.data.jenis_presensi}
                                                </span>
                                                {day.data.jam_datang && (
                                                    <p className={`text-[10px] mt-0.5 ${colors.text} opacity-75`}>
                                                        {day.data.jam_datang.slice(0,5)} – {day.data.jam_pulang?.slice(0,5)}
                                                    </p>
                                                )}
                                                {day.data.keterangan && (
                                                    <p className="text-[10px] mt-0.5 text-gray-500 truncate">
                                                        {day.data.keterangan}
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                        {isSelected && (
                                            <div className="flex items-center justify-center mt-1">
                                                <span className="text-blue-600 text-lg">✓</span>
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* Summary counts */}
                    <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {jenisPresensi.map(jp => {
                            const c = COLOR_MAP[jp.jenis_presensi]
                            return (
                                <div key={jp.id_jenis_presensi}
                                    className={`rounded-xl p-4 text-center border ${c?.bg ?? 'bg-gray-50'} ${c?.border ?? 'border-gray-200'}`}>
                                    <p className={`text-3xl font-bold ${c?.text ?? 'text-gray-700'}`}>
                                        {counts[jp.id_jenis_presensi] ?? 0}
                                    </p>
                                    <p className={`text-xs mt-1 ${c?.text ?? 'text-gray-500'}`}>{jp.jenis_presensi}</p>
                                </div>
                            )
                        })}
                    </div>

                    {/* Dates with notes */}
                    {datesWithNotes.length > 0 && (
                        <div className="mt-6">
                            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
                                Catatan Bulan Ini
                            </h2>
                            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                                {datesWithNotes.map(([dateStr, entry], idx) => {
                                    const c = COLOR_MAP[entry.jenis_presensi]
                                    return (
                                        <div key={dateStr}
                                            className={`flex items-center gap-4 px-4 py-3
                                                ${idx !== datesWithNotes.length - 1 ? 'border-b border-gray-100' : ''}`}>
                                            <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${c?.dot ?? 'bg-gray-400'}`}/>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium text-gray-800 truncate">{entry.keterangan}</p>
                                                <p className="text-xs text-gray-400 mt-0.5">{entry.jenis_presensi}</p>
                                            </div>
                                            <span className="text-sm text-gray-500 flex-shrink-0">{formatDate(dateStr)}</span>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )}

                    {/* Guest notice */}
                    {!isLoggedIn && (
                        <p className="mt-6 text-center text-sm text-gray-400">
                            <button onClick={() => router.visit('/login')} className="text-blue-500 hover:underline">Masuk</button>
                            {' '}untuk mengatur kalender
                        </p>
                    )}

                </div>
            </div>

            {/* Aturan modal */}
            {aturanModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
                    onClick={() => setAturanModal(false)}>
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl p-6 max-h-[85vh] overflow-y-auto"
                        onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-5">
                            <h2 className="text-lg font-bold text-gray-800">Aturan Jenis Presensi</h2>
                            <button onClick={() => setAturanModal(false)}
                                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
                                </svg>
                            </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {jenisPresensi.map(jp => {
                                const c = COLOR_MAP[jp.jenis_presensi]
                                return (
                                    <div key={jp.id_jenis_presensi}
                                        className={`rounded-xl border p-4 ${c?.bg ?? 'bg-gray-50'} ${c?.border ?? 'border-gray-200'}`}>
                                        <div className="flex items-center gap-2 mb-3">
                                            <span className={`w-3 h-3 rounded-full flex-shrink-0 ${c?.dot ?? 'bg-gray-400'}`}/>
                                            <h3 className={`font-semibold text-sm ${c?.text ?? 'text-gray-700'}`}>{jp.jenis_presensi}</h3>
                                        </div>
                                        <div className="space-y-2 text-xs text-gray-600">
                                            {jp.jam_datang ? (
                                                <div className="flex justify-between">
                                                    <span className="text-gray-400">Jam Kerja</span>
                                                    <span className="font-medium">{formatTime(jp.jam_datang)} – {formatTime(jp.jam_pulang)}</span>
                                                </div>
                                            ) : (
                                                <div className="flex justify-between">
                                                    <span className="text-gray-400">Jam Kerja</span>
                                                    <span className="italic text-gray-400">Tidak ada aturan jam</span>
                                                </div>
                                            )}
                                            {jp.minimal_jam_kerja && (
                                                <div className="flex justify-between">
                                                    <span className="text-gray-400">Min. Jam Kerja</span>
                                                    <span className="font-medium">{jp.minimal_jam_kerja} jam</span>
                                                </div>
                                            )}
                                            {jp.terlambat_mulai && (
                                                <>
                                                    <div className="border-t border-dashed border-gray-200 my-1"/>
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-400">Terlambat</span>
                                                        <span className="font-medium">{formatTime(jp.terlambat_mulai)} – {formatTime(jp.terlambat_akhir)}</span>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-400">Terlambat+</span>
                                                        <span className="font-medium">{formatTime(jp.terlambat_plus_mulai)} – {formatTime(jp.terlambat_plus_akhir)}</span>
                                                    </div>
                                                </>
                                            )}
                                            {jp.pulang_cepat_mulai && (
                                                <>
                                                    <div className="border-t border-dashed border-gray-200 my-1"/>
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-400">Pulang Cepat</span>
                                                        <span className="font-medium">{formatTime(jp.pulang_cepat_mulai)} – {formatTime(jp.pulang_cepat_akhir)}</span>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-400">Pulang Cepat+</span>
                                                        <span className="font-medium">{formatTime(jp.pulang_cepat_plus_mulai)} – {formatTime(jp.pulang_cepat_plus_akhir)}</span>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                        {jp.keterangan && (
                                            <p className={`mt-3 text-xs italic border-t pt-2 ${c?.border ?? 'border-gray-200'} ${c?.text ?? 'text-gray-500'} opacity-75`}>
                                                {jp.keterangan}
                                            </p>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>
            )}

            {/* Single date modal - only renders if logged in */}
            {isLoggedIn && modal && selected && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
                    onClick={() => setModal(false)}>
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
                        onClick={e => e.stopPropagation()}>
                        <h2 className="text-lg font-bold text-gray-800">{selected.dateStr}</h2>
                        <p className="text-sm text-gray-400 mb-4">Atur jenis presensi untuk tanggal ini</p>

                        <label className="block text-sm font-medium text-gray-700 mb-1">Jenis Presensi</label>
                        <select value={form.id_jenis_presensi}
                            onChange={e => setForm(f => ({ ...f, id_jenis_presensi: e.target.value }))}
                            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-blue-300">
                            <option value="">-- Pilih --</option>
                            {jenisPresensi.map(jp => (
                                <option key={jp.id_jenis_presensi} value={jp.id_jenis_presensi}>{jp.jenis_presensi}</option>
                            ))}
                        </select>

                        {selectedJenis && (
                            <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-3 mb-3 space-y-1">
                                {selectedJenis.jam_datang
                                    ? <p>🕐 <strong>{formatTime(selectedJenis.jam_datang)}</strong> – <strong>{formatTime(selectedJenis.jam_pulang)}</strong></p>
                                    : <p>Tidak ada aturan jam khusus</p>
                                }
                                {selectedJenis.terlambat_mulai && (
                                    <p>⚠️ Terlambat: {formatTime(selectedJenis.terlambat_mulai)} – {formatTime(selectedJenis.terlambat_akhir)}</p>
                                )}
                                <p className="italic text-gray-400">{selectedJenis.keterangan}</p>
                            </div>
                        )}

                        <label className="block text-sm font-medium text-gray-700 mb-1">Keterangan</label>
                        <textarea value={form.keterangan}
                            onChange={e => setForm(f => ({ ...f, keterangan: e.target.value }))}
                            rows={2} placeholder="Catatan tambahan..."
                            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-blue-300"/>

                        <div className="flex gap-2">
                            <button onClick={save} disabled={!form.id_jenis_presensi || saving}
                                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-medium py-2 rounded-lg transition flex items-center justify-center gap-2">
                                {saving && <Spinner/>} Simpan
                            </button>
                            {selected.data?.id && (
                                <button onClick={remove} disabled={saving}
                                    className="px-4 bg-red-50 hover:bg-red-100 disabled:opacity-40 text-red-600 text-sm font-medium py-2 rounded-lg transition">
                                    Hapus
                                </button>
                            )}
                            <button onClick={() => setModal(false)}
                                className="px-4 bg-gray-100 hover:bg-gray-200 text-gray-600 text-sm font-medium py-2 rounded-lg transition">
                                Batal
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Bulk modal - only renders if logged in */}
            {isLoggedIn && bulkModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
                    onClick={() => setBulkModal(false)}>
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
                        onClick={e => e.stopPropagation()}>
                        <h2 className="text-lg font-bold text-gray-800">Atur Massal</h2>
                        <p className="text-sm text-gray-400 mb-4">
                            Mengatur <strong>{selectedDates.size}</strong> tanggal sekaligus
                        </p>
                        <div className="flex flex-wrap gap-1 mb-4 max-h-24 overflow-y-auto p-2 bg-gray-50 rounded-lg">
                            {Array.from(selectedDates).sort().map(d => (
                                <span key={d} className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                                    {d.slice(8)}
                                </span>
                            ))}
                        </div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Jenis Presensi</label>
                        <select value={bulkForm.id_jenis_presensi}
                            onChange={e => setBulkForm(f => ({ ...f, id_jenis_presensi: e.target.value }))}
                            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-blue-300">
                            <option value="">-- Pilih --</option>
                            {jenisPresensi.map(jp => (
                                <option key={jp.id_jenis_presensi} value={jp.id_jenis_presensi}>{jp.jenis_presensi}</option>
                            ))}
                        </select>
                        {bulkJenis && (
                            <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-3 mb-3 space-y-1">
                                {bulkJenis.jam_datang
                                    ? <p>🕐 <strong>{formatTime(bulkJenis.jam_datang)}</strong> – <strong>{formatTime(bulkJenis.jam_pulang)}</strong></p>
                                    : <p>Tidak ada aturan jam khusus</p>
                                }
                                <p className="italic text-gray-400">{bulkJenis.keterangan}</p>
                            </div>
                        )}
                        <label className="block text-sm font-medium text-gray-700 mb-1">Keterangan</label>
                        <textarea value={bulkForm.keterangan}
                            onChange={e => setBulkForm(f => ({ ...f, keterangan: e.target.value }))}
                            rows={2} placeholder="Catatan tambahan..."
                            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-blue-300"/>
                        <div className="flex gap-2">
                            <button onClick={saveBulk} disabled={!bulkForm.id_jenis_presensi || bulkSaving}
                                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-medium py-2 rounded-lg transition flex items-center justify-center gap-2">
                                {bulkSaving && <Spinner/>} Simpan {selectedDates.size} Tanggal
                            </button>
                            <button onClick={() => setBulkModal(false)}
                                className="px-4 bg-gray-100 hover:bg-gray-200 text-gray-600 text-sm font-medium py-2 rounded-lg transition">
                                Batal
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}