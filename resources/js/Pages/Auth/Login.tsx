// resources/js/Pages/Auth/Login.tsx
import { useState, FormEvent } from 'react'
import { router } from '@inertiajs/react'
import { PageProps } from '@/types'

interface Props extends PageProps {
    errors: { username?: string; password?: string }
}

export default function Login({ errors }: Props) {
    const [form, setForm]       = useState({ username: '', password: '', remember: false })
    const [loading, setLoading] = useState(false)

    function submit(e: FormEvent) {
        e.preventDefault()
        setLoading(true)
        router.post('/login', form, {
            onFinish: () => setLoading(false),
        })
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">

            {/* Card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 w-full max-w-sm p-8">

                {/* Logo / Title */}
                <div className="text-center mb-8">
                    <h1 className="text-2xl font-bold text-gray-800">
                        Kalender <span className="text-blue-600">YPIA</span>
                    </h1>
                    <p className="text-sm text-gray-400 mt-1">Masuk untuk mengelola kalender</p>
                </div>

                <form onSubmit={submit} className="space-y-4">
                    {/* Username */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Username
                        </label>
                        <input
                            type="text"
                            value={form.username}
                            onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                            placeholder="admin"
                            autoFocus
                            className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300
                                ${errors.username ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                        />
                        {errors.username && (
                            <p className="text-xs text-red-500 mt-1">{errors.username}</p>
                        )}
                    </div>

                    {/* Password */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Password
                        </label>
                        <input
                            type="password"
                            value={form.password}
                            onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                            placeholder="••••••••"
                            className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300
                                ${errors.password ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                        />
                        {errors.password && (
                            <p className="text-xs text-red-500 mt-1">{errors.password}</p>
                        )}
                    </div>

                    {/* Remember me */}
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="remember"
                            checked={form.remember}
                            onChange={e => setForm(f => ({ ...f, remember: e.target.checked }))}
                            className="rounded border-gray-300 text-blue-600"
                        />
                        <label htmlFor="remember" className="text-sm text-gray-500">
                            Ingat saya
                        </label>
                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={loading || !form.username || !form.password}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-medium py-2 rounded-lg transition flex items-center justify-center gap-2">
                        {loading && (
                            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                            </svg>
                        )}
                        {loading ? 'Memproses...' : 'Masuk'}
                    </button>
                </form>
            </div>

            {/* Back link */}
            <button
                onClick={() => router.visit('/')}
                className="mt-4 text-sm text-gray-400 hover:text-gray-600 transition">
                ← Kembali ke Kalender
            </button>
        </div>
    )
}