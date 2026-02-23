// resources/js/types/kalender.ts
export interface JenisPresensi {
    id_jenis_presensi: number
    jenis_presensi: string
    jam_datang: string | null
    jam_pulang: string | null
    minimal_jam_kerja: number | null
    terlambat_mulai: string | null
    terlambat_akhir: string | null
    terlambat_plus_mulai: string | null
    terlambat_plus_akhir: string | null
    pulang_cepat_mulai: string | null
    pulang_cepat_akhir: string | null
    pulang_cepat_plus_mulai: string | null
    pulang_cepat_plus_akhir: string | null
    keterangan: string | null
}

export interface KalenderEntry {
    id: number
    id_jenis: number
    jenis_presensi: string
    jam_datang: string | null
    jam_pulang: string | null
    keterangan: string | null
}

export interface KalenderMap {
    [date: string]: KalenderEntry
}

export interface DayCell {
    date: number
    dateStr: string
    data: KalenderEntry | null
}