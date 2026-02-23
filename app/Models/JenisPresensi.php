<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JenisPresensi extends Model
{
    protected $table = 't_jenis_presensi';
    protected $primaryKey = 'id_jenis_presensi';
    public $timestamps = false;

    public function kalender()
    {
        return $this->hasMany(Kalender::class, 'id_jenis_presensi', 'id_jenis_presensi');
    }
}