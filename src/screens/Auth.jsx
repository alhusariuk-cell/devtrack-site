import React, { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Auth() {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  async function signIn() {
    setLoading(true); setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(error.message)
    setLoading(false)
  }

  return (
    <div className="auth-screen">
      <div className="auth-logo">Dev<span>Track</span></div>
      <div className="auth-sub">Site Companion</div>
      <div className="auth-card">
        {error && <div style={{ background:'var(--red-bg)', color:'var(--red-text)', padding:'10px 12px', borderRadius:8, fontSize:13, marginBottom:14 }}>{error}</div>}
        <div className="form-group">
          <label>Email</label>
          <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoCapitalize="none" />
        </div>
        <div className="form-group">
          <label>Password</label>
          <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" onKeyDown={e => e.key === 'Enter' && signIn()} />
        </div>
        <button className="btn btn-primary btn-full btn-lg" onClick={signIn} disabled={loading || !email || !password}>
          {loading ? 'Signing in…' : 'Sign In'}
        </button>
        <div style={{ textAlign:'center', marginTop:16, fontSize:12, color:'var(--text-muted)' }}>
          Use your DevTrack account credentials
        </div>
      </div>
    </div>
  )
}
