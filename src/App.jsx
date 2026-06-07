import React, { useState } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ProjectProvider, useProject } from './contexts/ProjectContext'
import Auth    from './screens/Auth'
import Home    from './screens/Home'
import Notes   from './screens/Notes'
import Spend   from './screens/Spend'
import BC      from './screens/BC'
import Balance from './screens/Balance'

const NAV = [
  { id:'home',    label:'Status',  icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="22" height="22"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg> },
  { id:'notes',   label:'Notes',   icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="22" height="22"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> },
  { id:'spend',   label:'Spend',   icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="22" height="22"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg> },
  { id:'bc',      label:'BC',      icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="22" height="22"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg> },
  { id:'balance', label:'Balance', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="22" height="22"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg> },
]

function AppShell() {
  const { user, loading, signOut } = useAuth()
  const { activeProject } = useProject()
  const [tab, setTab] = useState('home')

  if (loading) return (
    <div style={{ height:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--navy)' }}>
      <div style={{ color:'rgba(255,255,255,0.4)', fontSize:16 }}>DevTrack</div>
    </div>
  )

  if (!user) return <Auth />

  const screens = { home:<Home/>, notes:<Notes/>, spend:<Spend/>, bc:<BC/>, balance:<Balance/> }

  return (
    <div className="app-shell">
      {/* Top bar */}
      <div className="top-bar">
        <div className="top-bar-logo">Dev<span>Track</span> <span style={{ fontSize:11, color:'rgba(255,255,255,0.4)', fontWeight:400 }}>Site</span></div>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          {activeProject && <div className="top-bar-project">{activeProject.project_name}</div>}
          <button onClick={signOut} style={{ background:'rgba(255,255,255,0.1)', border:'none', color:'rgba(255,255,255,0.5)', padding:'5px 10px', borderRadius:6, fontSize:11, cursor:'pointer' }}>
            Sign out
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="main-content">
        {screens[tab]}
      </div>

      {/* Bottom nav */}
      <nav className="bottom-nav">
        {NAV.map(n => (
          <button key={n.id} className={`nav-item ${tab===n.id?'active':''}`} onClick={() => setTab(n.id)} style={{ position:'relative' }}>
            {tab===n.id && <div className="nav-indicator"/>}
            {n.icon}
            <span className="nav-label">{n.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ProjectProvider>
        <AppShell />
      </ProjectProvider>
    </AuthProvider>
  )
}
