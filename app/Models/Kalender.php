<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Kalender extends Model
{
    protected $table = 't_kalender';
    protected $fillable = ['tanggal', 'id_jenis_presensi', 'keterangan'];

    protected $casts = [
        'tanggal' => 'date:Y-m-d',
    ];

    public function jenisPresensi()
    {
        return $this->belongsTo(JenisPresensi::class, 'id_jenis_presensi', 'id_jenis_presensi');
    }
}