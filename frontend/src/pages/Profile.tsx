import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { profileService } from '../services/api/profileService'
import { useAuth } from '../context/AuthContext'
import GlassBackdrop from '../components/GlassBackdrop'
import type { Profile } from '../types'
export default function ProfilePage() {
  const { setUser, logout } = useAuth(), nav = useNavigate()
  const [p, setP] = useState<Profile | null>(null), [edit, setEdit] = useState(false), [f, setF] = useState({ fullName: '', email: ''})
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' }), [msg, setMsg] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  useEffect(() => { profileService.get().then(x => { setP(x); setF({ fullName: x.fullName, email: x.email }) }).catch(e => setErr(e.message)) }, [])
  const run = async (fn: () => Promise<void>, ok: string) => { setBusy(true); setErr(''); setMsg(''); try { await fn(); setMsg(ok) } catch (e: any) { setErr(e.message) } finally { setBusy(false) } }
  const save = () => run(async () => { const x = await profileService.update(f); setP(x); setUser(x); setEdit(false) }, 'Profile saved.')
  const changePw = () => pw.newPassword.length < 8 ? setErr('New password must be at least 8 characters.') : run(async () => { await profileService.changePassword(pw); setPw({ currentPassword: '', newPassword: '' }) }, 'Password changed.')
  async function del() { if (!confirm('Delete your account and all chats? This cannot be undone.')) return; try { await profileService.deleteAccount(); setUser(null); nav('/') } catch (e: any) { setErr(e.message) } }
  return <div className="page-scroll"><GlassBackdrop /><div className="narrow">
    <Link to="/chat" className="back"><ArrowLeft size={18} />Back to chat</Link><h1>Profile</h1>
    {err && <p role="alert" className="err">{err}</p>}{msg && <p className="small mute">{msg}</p>}
    {!p ? !err && <p className="mute">Loading…</p> : <>
      <section className="glass pad stack"><div className="avatar lg">{p.fullName[0]?.toUpperCase()}</div>
        {edit ? <><input className="field" value={f.fullName} onChange={e => setF({ ...f, fullName: e.target.value })} aria-label="Full name" /><input className="field" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} aria-label="Email" />
          <div className="row"><button className="btn primary sm" disabled={busy} onClick={save}>Save changes</button><button className="btn ghost sm" onClick={() => { setEdit(false); setF({ fullName: p.fullName, email: p.email }) }}>Cancel</button></div></>
          : <><b className="big">{p.fullName}</b><span className="mute">{p.email}</span>{p.createdAt && <span className="small mute">Member since {new Date(p.createdAt).toLocaleDateString()}</span>}{p.status && <span className="small mute">Status: {p.status}</span>}<button className="btn primary sm" onClick={() => setEdit(true)}>Edit profile</button></>}</section>
      <section className="glass pad stack"><b>Change password</b>
        <input className="field" type="password" placeholder="Current password" value={pw.currentPassword} onChange={e => setPw({ ...pw, currentPassword: e.target.value })} />
        <input className="field" type="password" placeholder="New password" value={pw.newPassword} onChange={e => setPw({ ...pw, newPassword: e.target.value })} />
        <button className="btn primary sm" disabled={busy} onClick={changePw}>Change password</button></section>
      <div className="row"><button className="btn ghost" onClick={async () => { await logout(); nav('/login') }}>Log out</button><button className="btn danger" onClick={del}>Delete account</button></div></>}
  </div></div>
}
