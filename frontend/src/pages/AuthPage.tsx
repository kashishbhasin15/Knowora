import { FormEvent, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { authService } from '../services/api/authService'
import { useAuth } from '../context/AuthContext'
import GlassBackdrop from '../components/GlassBackdrop'
export default function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const s = mode === 'signup', nav = useNavigate(), loc: any = useLocation(), { setUser } = useAuth()
  const [f, setF] = useState({ fullName: '', email: '', password: '', confirm: '' }), [show, setShow] = useState(false), [remember, setRemember] = useState(false)
  const [err, setErr] = useState(loc.state?.expired ? 'Your session expired. Log in again.' : ''), [info, setInfo] = useState(''), [busy, setBusy] = useState(false)
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value })
  const validate = () => s && !f.fullName.trim() ? 'Enter your full name.' : !/^\S+@\S+\.\S+$/.test(f.email) ? 'Enter a valid email address.'
    : f.password.length < 8 ? 'Password must be at least 8 characters.' : s && f.password !== f.confirm ? 'Passwords do not match.' : ''
  async function submit(e: FormEvent) {
    e.preventDefault(); const v = validate(); if (v) return setErr(v); setBusy(true); setErr('')
    try { const u = s ? await authService.signup({ fullName: f.fullName, email: f.email, password: f.password }) : await authService.login({ email: f.email, password: f.password }, remember)
      setUser(u); nav(loc.state?.from || '/chat', { replace: true })
    } catch (x: any) { setErr(x.status === 401 ? 'Email or password is incorrect.' : x.message) } finally { setBusy(false) }
  }
  async function forgot() {
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Enter your email above first.')
    try { await authService.forgotPassword(f.email); setInfo('If that account exists, a reset message has been sent.'); setErr('') } catch (x: any) { setErr(x.message) }
  }
  return <div className="page-center"><GlassBackdrop />
    <form onSubmit={submit} className="glass card-auth" noValidate>
      <Link to="/" className="brand">KNOWORA</Link><h1>{s ? 'Create your account' : 'Welcome back'}</h1>
      {s && <input className="field" placeholder="Full name" value={f.fullName} onChange={set('fullName')} aria-label="Full name" />}
      <input className="field" type="email" placeholder="Email" value={f.email} onChange={set('email')} aria-label="Email" />
      <div className="pw"><input className="field" type={show ? 'text' : 'password'} placeholder="Password" value={f.password} onChange={set('password')} aria-label="Password" />
        <button type="button" onClick={() => setShow(!show)} aria-label="Toggle password visibility">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
      {s && <input className="field" type={show ? 'text' : 'password'} placeholder="Confirm password" value={f.confirm} onChange={set('confirm')} aria-label="Confirm password" />}
      {!s && <div className="row between small"><label className="row"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />Remember me</label><button type="button" className="link" onClick={forgot}>Forgot password?</button></div>}
      {err && <p role="alert" className="err">{err}</p>}{info && <p className="small mute">{info}</p>}
      <button className="btn primary" disabled={busy}>{busy ? 'Please wait…' : s ? 'Sign up' : 'Log in'}</button>
      <p className="small mute center">{s ? 'Already have an account?' : 'New here?'} <Link className="link" to={s ? '/login' : '/signup'}>{s ? 'Log in' : 'Sign up'}</Link></p>
    </form></div>
}
