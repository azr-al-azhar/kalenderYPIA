<?php
namespace App\Http\Controllers;

use App\Models\Kalender;
use App\Models\JenisPresensi;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Carbon\Carbon;

class KalenderController extends Controller
{
    public function index(Request $request)
    {
        $month = (int) $request->get('month', now()->month);
        $year  = (int) $request->get('year',  now()->year);

        $start = Carbon::create($year, $month, 1)->startOfMonth();
        $end   = $start->copy()->endOfMonth();

        $kalender = Kalender::with('jenisPresensi')
            ->whereBetween('tanggal', [$start, $end])
            ->get()
            ->mapWithKeys(fn($k) => [
                $k->tanggal->format('Y-m-d') => [
                    'id'             => $k->id,
                    'id_jenis'       => $k->id_jenis_presensi,
                    'jenis_presensi' => $k->jenisPresensi->jenis_presensi,
                    'jam_datang'     => $k->jenisPresensi->jam_datang,
                    'jam_pulang'     => $k->jenisPresensi->jam_pulang,
                    'keterangan'     => $k->keterangan,
                ]
            ]);

        $jenisPresensi = JenisPresensi::all();

       return Inertia::render('Kalender/Index', [
            'kalender'      => $kalender,
            'jenisPresensi' => $jenisPresensi,
            'currentMonth'  => $month,
            'currentYear'   => $year,
            'isLoggedIn'    => auth()->check(),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'tanggal'           => 'required|date',
            'id_jenis_presensi' => 'required|exists:t_jenis_presensi,id_jenis_presensi',
            'keterangan'        => 'nullable|string',
        ]);

        Kalender::updateOrCreate(
            ['tanggal' => $validated['tanggal']],
            $validated
        );

        // Return only updated kalender for the current month
        $month = (int) now()->month;
        $year  = (int) now()->year;

        // Parse month/year from the submitted date
        $date  = Carbon::parse($validated['tanggal']);
        $start = $date->copy()->startOfMonth();
        $end   = $date->copy()->endOfMonth();

        $kalender = Kalender::with('jenisPresensi')
            ->whereBetween('tanggal', [$start, $end])
            ->get()
            ->mapWithKeys(fn($k) => [
                $k->tanggal->format('Y-m-d') => [
                    'id'             => $k->id,
                    'id_jenis'       => $k->id_jenis_presensi,
                    'jenis_presensi' => $k->jenisPresensi->jenis_presensi,
                    'jam_datang'     => $k->jenisPresensi->jam_datang,
                    'jam_pulang'     => $k->jenisPresensi->jam_pulang,
                    'keterangan'     => $k->keterangan,
                ]
            ]);

        return back()->with('kalender', $kalender);
    }

    public function storeBulk(Request $request)
    {
        $validated = $request->validate([
            'tanggal'           => 'required|array',
            'tanggal.*'         => 'required|date',
            'id_jenis_presensi' => 'required|exists:t_jenis_presensi,id_jenis_presensi',
            'keterangan'        => 'nullable|string',
        ]);

        foreach ($validated['tanggal'] as $tanggal) {
            Kalender::updateOrCreate(
                ['tanggal' => $tanggal],
                [
                    'id_jenis_presensi' => $validated['id_jenis_presensi'],
                    'keterangan'        => $validated['keterangan'] ?? null,
                ]
            );
        }

        return back();
    }

    public function destroy($id)
    {
        Kalender::findOrFail($id)->delete();
        return back();
    }
}