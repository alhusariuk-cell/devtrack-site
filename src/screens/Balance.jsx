// Balance — lender facility balance at a glance
import React, { useEffect, useState, useCallback } from 'react'
import { useProject } from '../contexts/ProjectContext'
import { supabase } from '../lib/supabase'
import { fmt, fmtDate } from '../lib/format'

export default function Balance() {
  const { activeProject } = useProject()
  const [facility,  setFacility]  = useState(null)
  const [tranches,  setTranches]  = useState([])
  const [drawdowns, setDrawdowns] = useState([])
  const [loading,   setLoading]   = useState(true)

  const load = useCallback(async () => {
    if (!activeProject) return
    const pid = activeProject.id
    const [fac, tr, dd] = await Promise.all([
      supabase.from('facility').select('*').eq('project_id', pid).single(),
      supabase.from('tranches').select('*').eq('project_id', pid).order('release_date'),
      supabase.from('drawdown_log').select('*').eq('project_id', pid).order('date', { ascending: false }).limit(10),
    ])
    setFacility(fac.data); setTranches(tr.data||[]); setDrawdowns(dd.data||[])
    setLoading(false)
  }, [activeProject])

  useEffect(() => { load() }, [load])

  const totalFacility = parseFloat(facility?.amount || 0)
  const rate          = parseFloat(facility?.rate || 0)
  const totalDrawn    = drawdowns.reduce((s, d) => s + parseFloat(d.net_received || 0), 0)
  const available     = Math.max(0, totalFacility - totalDrawn)
  const drawnPct      = totalFacility > 0 ? (totalDrawn / totalFacility) * 100 : 0

  const STATUS_COLORS = {
    received:     { bg:'var(--green-bg)', color:'var(--green-text)', label:'Received' },
    drawdown_req: { bg:'#e8f4f8', color:'#1a4a6b', label:'Requested' },
    qs_pending:   { bg:'var(--amber-bg)', color:'#7b4f00', label:'QS Pending' },
    upcoming:     { bg:'#f1f5f9', color:'#64748b', label:'Upcoming' },
  }

  return (
    <div className="fade-in">
      <div className="section-header">
        <div>
          <div className="section-title">Lender Balance</div>
          <div style={{ fontSize:12, color:'var(--text-muted)' }}>{facility?.lender || 'No facility set'}</div>
        </div>
      </div>

      {loading ? (
        <div style={{ padding:'2rem', textAlign:'center', color:'var(--text-muted)' }}>Loading…</div>
      ) : !facility ? (
        <div className="empty"><div className="empty-title">No facility set up</div><div className="empty-sub">Set up your funding facility in the desktop app first</div></div>
      ) : (
        <>
          {/* Available balance — big number */}
          <div style={{ background:'var(--navy)', margin:'0 12px 12px', borderRadius:14, padding:'20px' }}>
            <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.1em', color:'rgba(255,255,255,0.4)', marginBottom:8 }}>Available to Draw</div>
            <div style={{ fontSize:40, fontWeight:700, color:'#fff', fontVariantNumeric:'tabular-nums' }}>{fmt(available)}</div>
            <div style={{ fontSize:13, color:'rgba(255,255,255,0.4)', marginTop:4 }}>from {facility.lender}</div>
            <div style={{ marginTop:14 }}>
              <div className="bar-track" style={{ height:6, background:'rgba(255,255,255,0.1)' }}>
                <div className="bar-fill" style={{ width:`${Math.min(drawnPct,100)}%`, background:'var(--gold)' }} />
              </div>
              <div style={{ fontSize:11, color:'rgba(255,255,255,0.4)', marginTop:4 }}>{drawnPct.toFixed(1)}% of facility drawn</div>
            </div>
          </div>

          {/* Key metrics */}
          <div className="kpi-grid" style={{ paddingTop:0 }}>
            <div className="kpi-card">
              <div className="kpi-label">Total Facility</div>
              <div className="kpi-value" style={{ fontSize:17 }}>{fmt(totalFacility)}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Drawn to Date</div>
              <div className="kpi-value" style={{ fontSize:17 }}>{fmt(totalDrawn)}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Profit Rate</div>
              <div className="kpi-value" style={{ fontSize:17 }}>{rate}%</div>
              <div className="kpi-sub">per annum</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Settlement</div>
              <div className="kpi-value" style={{ fontSize:13 }}>{fmtDate(facility.maturity_date)}</div>
            </div>
          </div>

          {/* Tranche schedule */}
          {tranches.length > 0 && (
            <div className="card">
              <div className="card-title">Tranche Schedule</div>
              {tranches.map(tr => {
                const sc = STATUS_COLORS[tr.status] || STATUS_COLORS.upcoming
                return (
                  <div key={tr.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 0', borderBottom:'1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontSize:14, fontWeight:600, color:'var(--text)' }}>{tr.label || `Tranche`}</div>
                      <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>{fmtDate(tr.release_date)}</div>
                    </div>
                    <div style={{ textAlign:'right' }}>
                      <div style={{ fontSize:15, fontWeight:700, color:'var(--navy)' }}>{fmt(parseFloat(tr.gross_amount||0))}</div>
                      <span style={{ fontSize:10, fontWeight:700, padding:'2px 7px', borderRadius:10, background:sc.bg, color:sc.color }}>{sc.label}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Recent drawdowns */}
          {drawdowns.length > 0 && (
            <div className="card">
              <div className="card-title">Recent Drawdowns</div>
              {drawdowns.slice(0,5).map(d => (
                <div key={d.id} style={{ display:'flex', justifyContent:'space-between', padding:'8px 0', borderBottom:'1px solid var(--border)' }}>
                  <span style={{ fontSize:13, color:'var(--text-muted)' }}>{fmtDate(d.date)}</span>
                  <span style={{ fontSize:14, fontWeight:700, color:'var(--green-text)' }}>{fmt(parseFloat(d.net_received||0))}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
