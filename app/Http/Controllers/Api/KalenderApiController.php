<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Kalender;
use App\Models\JenisPresensi;
use Illuminate\Http\Request;
use Carbon\Carbon;

class KalenderApiController extends Controller
{
    // GET /api/kalender?month=2&year=2026
    public function index(Request $request)
    {
        $month = (int) $request->get('month', now()->month);
        $year  = (int) $request->get('year',  now()->year);

        $start = Carbon::create($year, $month, 1)->startOfMonth();
        $end   = $start->copy()->endOfMonth();

        $kalender = Kalender::with('jenisPresensi')
            ->whereBetween('tanggal', [$start, $end])
            ->get()
            ->map(fn($k) => $this->formatEntry($k));

        return response()->json([
            'success' => true,
            'month'   => $month,
            'year'    => $year,
            'data'    => $kalender,
        ]);
    }

    // GET /api/kalender/bulan/2026/2
    public function byMonth($year, $month)
    {
        $start = Carbon::create($year, $month, 1)->startOfMonth();
        $end   = $start->copy()->endOfMonth();

        $kalender = Kalender::with('jenisPresensi')
            ->whereBetween('tanggal', [$start, $end])
            ->get()
            ->map(fn($k) => $this->formatEntry($k));

        $jenisPresensi = JenisPresensi::all();

        return response()->json([
            'success'        => true,
            'month'          => (int) $month,
            'year'           => (int) $year,
            'data'           => $kalender,
            'jenis_presensi' => $jenisPresensi,
        ]);
    }

    // GET /api/kalender/2026-02-17
    public function show($tanggal)
    {
        $entry = Kalender::with('jenisPresensi')
            ->where('tanggal', $tanggal)
            ->first();

        if (!$entry) {
            return response()->json([
                'success' => false,
                'message' => 'Tanggal tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data'    => $this->formatEntry($entry),
        ]);
    }

    // POST /api/kalender
    public function store(Request $request)
    {
        $validated = $request->validate([
            'tanggal'           => 'required|date',
            'id_jenis_presensi' => 'required|exists:t_jenis_presensi,id_jenis_presensi',
            'keterangan'        => 'nullable|string',
        ]);

        $entry = Kalender::updateOrCreate(
            ['tanggal' => $validated['tanggal']],
            $validated
        );

        return response()->json([
            'success' => true,
            'message' => 'Berhasil disimpan',
            'data'    => $this->formatEntry($entry->load('jenisPresensi')),
        ], 201);
    }

    // POST /api/kalender/bulk
    public function storeBulk(Request $request)
    {
        $validated = $request->validate([
            'tanggal'           => 'required|array',
            'tanggal.*'         => 'required|date',
            'id_jenis_presensi' => 'required|exists:t_jenis_presensi,id_jenis_presensi',
            'keterangan'        => 'nullable|string',
        ]);

        $saved = [];
        foreach ($validated['tanggal'] as $tanggal) {
            $entry = Kalender::updateOrCreate(
                ['tanggal' => $tanggal],
                [
                    'id_jenis_presensi' => $validated['id_jenis_presensi'],
                    'keterangan'        => $validated['keterangan'] ?? null,
                ]
            );
            $saved[] = $tanggal;
        }

        return response()->json([
            'success'       => true,
            'message'       => count($saved) . ' tanggal berhasil disimpan',
            'saved_count'   => count($saved),
            'saved_dates'   => $saved,
        ]);
    }

    // PUT /api/kalender/2026-02-17
    public function update(Request $request, $tanggal)
    {
        $entry = Kalender::where('tanggal', $tanggal)->first();

        if (!$entry) {
            return response()->json([
                'success' => false,
                'message' => 'Tanggal tidak ditemukan',
            ], 404);
        }

        $validated = $request->validate([
            'id_jenis_presensi' => 'sometimes|exists:t_jenis_presensi,id_jenis_presensi',
            'keterangan'        => 'nullable|string',
        ]);

        $entry->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Berhasil diupdate',
            'data'    => $this->formatEntry($entry->load('jenisPresensi')),
        ]);
    }

    // DELETE /api/kalender/{id}
    public function destroy($id)
    {
        $entry = Kalender::findOrFail($id);
        $entry->delete();

        return response()->json([
            'success' => true,
            'message' => 'Berhasil dihapus',
        ]);
    }

    private function formatEntry($k): array
    {
        return [
            'id'              => $k->id,
            'tanggal'         => $k->tanggal->format('Y-m-d'),
            'id_jenis_presensi' => $k->id_jenis_presensi,
            'jenis_presensi'  => $k->jenisPresensi->jenis_presensi,
            'jam_datang'      => $k->jenisPresensi->jam_datang,
            'jam_pulang'      => $k->jenisPresensi->jam_pulang,
            'minimal_jam_kerja' => $k->jenisPresensi->minimal_jam_kerja,
            'terlambat_mulai' => $k->jenisPresensi->terlambat_mulai,
            'terlambat_akhir' => $k->jenisPresensi->terlambat_akhir,
            'terlambat_plus_mulai' => $k->jenisPresensi->terlambat_plus_mulai,
            'terlambat_plus_akhir' => $k->jenisPresensi->terlambat_plus_akhir,
            'pulang_cepat_mulai' => $k->jenisPresensi->pulang_cepat_mulai,
            'pulang_cepat_akhir' => $k->jenisPresensi->pulang_cepat_akhir,
            'pulang_cepat_plus_mulai' => $k->jenisPresensi->pulang_cepat_plus_mulai,
            'pulang_cepat_plus_akhir' => $k->jenisPresensi->pulang_cepat_plus_akhir,
            'keterangan'      => $k->keterangan,
        ];
    }
}