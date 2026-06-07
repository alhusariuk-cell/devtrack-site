// Home — quick status dashboard
import React, { useEffect, useState } from 'react'
import { useProject } from '../contexts/ProjectContext'
import { supabase } from '../lib/supabase'
import { fmt, fmtDate } from '../lib/format'

export default function Home() {
  const { activeProject, projects, switchProject } = useProject()
  const [data, setData] = useState(null)

  useEffect(() => {
    if (!activeProject) return
    const pid = activeProject.id
    Promise.all([
      supabase.from('facility').select('amount,rate,lender,maturity_date').eq('project_id', pid).single(),
      supabase.from('drawdown_log').select('net_received').eq('project_id', pid),
      supabase.from('budget_items').select('budgeted_amount,spent_amount').eq('project_id', pid),
      supabase.from('stages').select('pct').eq('project_id', pid),
      supabase.from('milestones').select('name,target_date,status').eq('project_id', pid).neq('status','done').order('target_date').limit(1),
      supabase.from('tranches').select('gross_amount,status').eq('project_id', pid).eq('status','upcoming').order('release_date').limit(1),
    ]).then(([fac, dd, bud, st, ms, tr]) => {
      const totalFacility = parseFloat(fac.data?.amount || 0)
      const totalDrawn    = (dd.data||[]).reduce((s,d) => s+parseFloat(d.net_received||0), 0)
      const totalBudget   = (bud.data||[]).reduce((s,b) => s+parseFloat(b.budgeted_amount||0), 0)
      const totalSpent    = (bud.data||[]).reduce((s,b) => s+parseFloat(b.spent_amount||0), 0)
      const overallPct    = (st.data||[]).length > 0 ? Math.round((st.data||[]).reduce((s,x) => s+(x.pct||0),0)/(st.data||[]).length) : 0
      setData({
        totalFacility, totalDrawn,
        available: Math.max(0, totalFacility - totalDrawn),
        totalBudget, totalSpent,
        budgetLeft: totalBudget - totalSpent,
        overallPct,
        lender: fac.data?.lender || '—',
        rate: fac.data?.rate || 0,
        maturity: fac.data?.maturity_date,
        nextMs: ms.data?.[0] || null,
        nextTranche: tr.data?.[0] || null,
      })
    })
  }, [activeProject])

  if (!activeProject) return (
    <div className="empty fade-in" style={{ padding:'3rem 1rem' }}>
      <div className="empty-title">No project selected</div>
      <div className="empty-sub">You have no active project. Create one in the desktop app first.</div>
    </div>
  )

  return (
    <div className="fade-in">
      {/* Project switcher */}
      {projects.length > 1 && (
        <div style={{ padding:'12px 12px 0' }}>
          <select className="input" value={activeProject.id} onChange={e => switchProject(e.target.value)} style={{ fontSize:14, padding:'10px 36px 10px 12px' }}>
            {projects.map(p => <option key={p.id} value={p.id}>{p.project_name}</option>)}
          </select>
        </div>
      )}

      {/* KPI grid */}
      <div style={{ padding:'12px 12px 0' }}>
        <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--text-muted)', marginBottom:8 }}>Quick Status</div>
      </div>
      <div className="kpi-grid" style={{ paddingTop:0 }}>
        <div className="kpi-card">
          <div className="kpi-label">Build Progress</div>
          <div className="kpi-value">{data?.overallPct ?? '—'}%</div>
          <div style={{ marginTop:6 }}>
            <div className="bar-track"><div className="bar-fill" style={{ width:`${data?.overallPct||0}%`, background:'var(--navy)' }}/></div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Budget Left</div>
          <div className="kpi-value" style={{ fontSize:16, color: (data?.budgetLeft||0) >= 0 ? 'var(--green-text)' : 'var(--red)' }}>{fmt(data?.budgetLeft)}</div>
          <div className="kpi-sub">{data?.totalBudget > 0 ? `of ${fmt(data?.totalBudget)}` : 'No budget set'}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Drawn to Date</div>
          <div className="kpi-value" style={{ fontSize:16 }}>{fmt(data?.totalDrawn)}</div>
          <div className="kpi-sub">{data?.totalFacility > 0 ? `${Math.round((data?.totalDrawn/data?.totalFacility)*100)}% of facility` : '—'}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Available</div>
          <div className="kpi-value" style={{ fontSize:16, color:'var(--green-text)' }}>{fmt(data?.available)}</div>
          <div className="kpi-sub">to draw from {data?.lender}</div>
        </div>
      </div>

      {/* Facility info */}
      {data?.totalFacility > 0 && (
        <div className="card">
          <div className="card-title">Facility — {data.lender}</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
            {[
              ['Total Facility', fmt(data.totalFacility)],
              ['Profit Rate', `${data.rate}% p.a.`],
              ['Drawn', fmt(data.totalDrawn)],
              ['Settlement', fmtDate(data.maturity)],
            ].map(([label, value]) => (
              <div key={label} style={{ padding:'10px', background:'var(--bg)', borderRadius:8 }}>
                <div style={{ fontSize:10, fontWeight:600, color:'var(--text-muted)', textTransform:'uppercase', marginBottom:3 }}>{label}</div>
                <div style={{ fontSize:14, fontWeight:700, color:'var(--text)' }}>{value}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Next milestone */}
      {data?.nextMs && (
        <div className="card">
          <div className="card-title">Next Milestone</div>
          <div style={{ fontWeight:700, fontSize:15, color:'var(--text)', marginBottom:4 }}>{data.nextMs.name}</div>
          <div style={{ fontSize:13, color:'var(--text-muted)' }}>Target: {fmtDate(data.nextMs.target_date)}</div>
          {data.nextMs.target_date && new Date(data.nextMs.target_date) < new Date() && (
            <div style={{ marginTop:6 }}><span className="badge badge-red">⚠ Overdue</span></div>
          )}
        </div>
      )}

      {/* Next tranche */}
      {data?.nextTranche && (
        <div className="card" style={{ background:'var(--gold-pale)', borderColor:'rgba(184,134,11,0.2)' }}>
          <div className="card-title" style={{ color:'var(--gold)' }}>Next Tranche</div>
          <div style={{ fontWeight:700, fontSize:22, color:'var(--navy)' }}>{fmt(parseFloat(data.nextTranche.gross_amount||0))}</div>
          <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>Upcoming drawdown request</div>
        </div>
      )}
    </div>
  )
}
