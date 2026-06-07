// Spend — quick invoice/payment logging
import React, { useEffect, useState, useCallback } from 'react'
import { useProject } from '../contexts/ProjectContext'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { fmt, today, fmtDate } from '../lib/format'

const CATEGORIES = ['Construction','Professional Fees','Finance Costs','Planning & Legal','Sales & Marketing','Contingency','Other']

export default function Spend() {
  const { activeProject } = useProject()
  const { user } = useAuth()

  const [entries,   setEntries]   = useState([])
  const [loading,   setLoading]   = useState(true)
  const [showSheet, setShowSheet] = useState(false)
  const [form,      setForm]      = useState({ date: today(), category: CATEGORIES[0], supplier:'', description:'', amount:'', invoice_ref:'' })
  const [saving,    setSaving]    = useState(false)

  const load = useCallback(async () => {
    if (!activeProject) return
    const { data } = await supabase.from('spend_entries').select('*').eq('project_id', activeProject.id).order('date', { ascending: false }).limit(20)
    setEntries(data || [])
    setLoading(false)
  }, [activeProject])

  useEffect(() => { load() }, [load])

  async function saveEntry() {
    if (!form.amount || !form.description.trim()) return
    setSaving(true)
    await supabase.from('spend_entries').insert({
      project_id: activeProject.id, user_id: user.id,
      date: form.date, category: form.category, supplier: form.supplier,
      description: form.description.trim(), amount: parseFloat(form.amount),
      invoice_ref: form.invoice_ref, created_at: new Date().toISOString(),
    })
    setForm({ date: today(), category: CATEGORIES[0], supplier:'', description:'', amount:'', invoice_ref:'' })
    setSaving(false); setShowSheet(false); load()
  }

  const total = entries.reduce((s, e) => s + parseFloat(e.amount || 0), 0)

  return (
    <div className="fade-in">
      <div className="section-header">
        <div>
          <div className="section-title">Spend Log</div>
          <div style={{ fontSize:12, color:'var(--text-muted)' }}>Recent 20 entries · {fmt(total)} total</div>
        </div>
        <button className="btn btn-primary" style={{ padding:'8px 16px', fontSize:13 }} onClick={() => setShowSheet(true)}>+ Log</button>
      </div>

      {loading ? (
        <div style={{ padding:'2rem', textAlign:'center', color:'var(--text-muted)' }}>Loading…</div>
      ) : entries.length === 0 ? (
        <div className="empty"><div className="empty-title">No spend entries</div><div className="empty-sub">Tap + Log to record an invoice or payment</div></div>
      ) : (
        <div style={{ background:'var(--card)', borderRadius:12, margin:'0 12px', border:'1px solid var(--border)', overflow:'hidden' }}>
          {entries.map((e, i) => (
            <div key={e.id} className="list-item" style={{ background: i%2===0?'#fff':'var(--bg)' }}>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:14, fontWeight:600, color:'var(--text)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{e.description}</div>
                <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>{e.category} · {fmtDate(e.date)}</div>
              </div>
              <div style={{ fontWeight:700, fontSize:15, color:'var(--navy)', flexShrink:0 }}>{fmt(e.amount)}</div>
            </div>
          ))}
        </div>
      )}

      {showSheet && (
        <div className="sheet-overlay" onClick={e => { if (e.target === e.currentTarget) setShowSheet(false) }}>
          <div className="sheet">
            <div className="sheet-handle" />
            <div className="sheet-title">Log Spend Entry</div>
            <div className="sheet-body">
              <div className="form-group">
                <label>Date</label>
                <input className="input" type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Category</label>
                <select className="input" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Description *</label>
                <input className="input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="e.g. Brickwork payment" autoFocus />
              </div>
              <div className="form-group">
                <label>Supplier</label>
                <input className="input" value={form.supplier} onChange={e => setForm(f => ({ ...f, supplier: e.target.value }))} placeholder="e.g. Smith & Sons Ltd" />
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                <div className="form-group">
                  <label>Amount (£) *</label>
                  <input className="input" type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0" inputMode="decimal" />
                </div>
                <div className="form-group">
                  <label>Invoice Ref</label>
                  <input className="input" value={form.invoice_ref} onChange={e => setForm(f => ({ ...f, invoice_ref: e.target.value }))} placeholder="INV-001" />
                </div>
              </div>
            </div>
            <div className="sheet-footer">
              <button className="btn btn-outline" style={{ flex:1 }} onClick={() => setShowSheet(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex:2 }} onClick={saveEntry} disabled={saving || !form.amount || !form.description.trim()}>
                {saving ? 'Saving…' : 'Save Entry'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
