import React, { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

const ProjectContext = createContext(null)

export function ProjectProvider({ children }) {
  const { user } = useAuth()
  const [projects,       setProjects]       = useState([])
  const [activeProject,  setActiveProject]  = useState(null)

  useEffect(() => {
    if (!user) return
    supabase.from('projects').select('*').eq('user_id', user.id).order('created_at').then(({ data }) => {
      setProjects(data || [])
      const saved = localStorage.getItem('activeProjectId')
      const found = data?.find(p => p.id === saved) || data?.[0]
      setActiveProject(found || null)
    })
  }, [user])

  function switchProject(id) {
    const p = projects.find(p => p.id === id)
    if (p) { setActiveProject(p); localStorage.setItem('activeProjectId', id) }
  }

  return (
    <ProjectContext.Provider value={{ projects, activeProject, setActiveProject, switchProject }}>
      {children}
    </ProjectContext.Provider>
  )
}

export const useProject = () => useContext(ProjectContext)
