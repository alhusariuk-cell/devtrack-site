// Building Control — quick stage update on site
import React, { useEffect, useState, useCallback } from 'react'
import { useProject } from '../contexts/ProjectContext'
import { supabase } from '../lib/supabase'
import { fmtDate } from '../lib/format'

const OUTCOMES = ['Not yet due','Notified','Awaiting visit','Passed','Advisory','Failed','Re-inspection required']
const OUTCOME_BADGE = {
  'Passed':                  'badge-green',
  'Failed':                  'badge-red',
  'Re-inspection required':  'badge-red',
  'Awaiting visit':          'badge-amber',
  'Advisory':                'badge-amber',
  'Notified':                'badge-blue',
  'Not yet due':             'badge-grey',
}

export default function BC() {
  const { activeProject } = useProject()
  const [stages,   setStages]   = useState([])
  const [loading,  setLoading]  = useState(true)
  const [updating, setUpdating] = useState(null)

  const load = useCallback(async () => {
    if (!activeProject) return
    const { data } = await supabase.from('building_control_stages').select('*').eq('project_id', activeProject.id).order('sort_order')
    setStages(data || [])
    setLoading(false)
  }, [activeProject])

  useEffect(() => { load() }, [load])

  async function updateOutcome(id, outcome) {
    setUpdating(id)
    await supabase.from('building_control_stages').update({ outcome, updated_at: new Date().toISOString() }).eq('id', id)
    setStages(p => p.map(s => s.id === id ? { ...s, outcome } : s))
    setUpdating(null)
  }

  const passed = stages.filter(s => s.outcome === 'Passed').length
  const pct    = stages.length > 0 ? Math.round((passed / stages.length) * 100) : 0

  return (
    <div className="fade-in">
      <div className="section-header">
        <div>
          <div className="section-title">Building Control</div>
          <div style={{ fontSize:12, color:'var(--text-muted)' }}>{passed}/{stages.length} stages passed</div>
        </div>
      </div>

      {stages.length > 0 && (
        <div style={{ padding:'0 12px 12px' }}>
          <div className="bar-track" style={{ height:8 }}>
            <div className="bar-fill" style={{ width:`${pct}%`, background: pct===100?'var(--green)':'var(--navy)' }} />
          </div>
          <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:4 }}>{pct}% complete</div>
        </div>
      )}

      {loading ? (
        <div style={{ padding:'2rem', textAlign:'center', color:'var(--text-muted)' }}>Loading…</div>
      ) : stages.length === 0 ? (
        <div className="empty"><div className="empty-title">No BC stages</div><div className="empty-sub">Add stages in the desktop app first</div></div>
      ) : (
        <div style={{ background:'var(--card)', borderRadius:12, margin:'0 12px', border:'1px solid var(--border)', overflow:'hidden' }}>
          {stages.map((s, i) => (
            <div key={s.id} style={{ padding:'14px 16px', borderBottom: i < stages.length-1 ? '1px solid var(--border)' : 'none', background: i%2===0?'#fff':'var(--bg)' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:8, marginBottom:8 }}>
                <div style={{ fontSize:14, fontWeight:600, color:'var(--text)', flex:1 }}>{s.stage_name}</div>
                <span className={`badge ${OUTCOME_BADGE[s.outcome]||'badge-grey'}`}>{s.outcome}</span>
              </div>
              {s.visit_date && <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:8 }}>Visit: {fmtDate(s.visit_date)}</div>}
              <select
                value={s.outcome || 'Not yet due'}
                onChange={e => updateOutcome(s.id, e.target.value)}
                disabled={updating === s.id}
                className="input"
                style={{ fontSize:13, padding:'8px 32px 8px 10px' }}>
                {OUTCOMES.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
