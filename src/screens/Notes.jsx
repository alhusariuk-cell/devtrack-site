// Site Notes screen — log notes + photos quickly
import React, { useEffect, useState, useRef, useCallback } from 'react'
import { useProject } from '../contexts/ProjectContext'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { today } from '../lib/format'

const TAGS = ['General','Health & Safety','Instruction','Issue','Inspection','Delivery','Weather']
const TAG_CLASSES = {
  'General':'tag-general','Health & Safety':'tag-hs','Issue':'tag-issue',
  'Instruction':'tag-instruction','Inspection':'tag-inspection','Delivery':'tag-delivery','Weather':'tag-general',
}

export default function Notes() {
  const { activeProject } = useProject()
  const { user } = useAuth()
  const fileRef = useRef()

  const [notes,     setNotes]     = useState([])
  const [loading,   setLoading]   = useState(true)
  const [showSheet, setShowSheet] = useState(false)
  const [form,      setForm]      = useState({ date: today(), tag:'General', author:'', note:'' })
  const [saving,    setSaving]    = useState(false)
  const [uploading, setUploading] = useState(false)
  const [newNoteId, setNewNoteId] = useState(null)

  const load = useCallback(async () => {
    if (!activeProject) return
    const { data } = await supabase.from('site_notes').select('*, site_note_photos(*)').eq('project_id', activeProject.id).order('date', { ascending: false }).limit(20)
    setNotes(data || [])
    setLoading(false)
  }, [activeProject])

  useEffect(() => { load() }, [load])

  async function saveNote() {
    if (!form.note.trim()) return
    setSaving(true)
    const { data } = await supabase.from('site_notes').insert({
      project_id: activeProject.id, user_id: user.id,
      date: form.date, tag: form.tag, author: form.author,
      note: form.note.trim(), created_at: new Date().toISOString(),
    }).select().single()
    if (data) { setNewNoteId(data.id); setForm({ date: today(), tag:'General', author: form.author, note:'' }) }
    setSaving(false)
    load()
  }

  async function uploadPhoto(file) {
    if (!newNoteId || !file) return
    setUploading(true)
    const path = `site-notes/${activeProject.id}/${newNoteId}_${Date.now()}_${file.name}`
    const { error } = await supabase.storage.from('project-docs').upload(path, file, { contentType: file.type })
    if (!error) {
      const { data: urlData } = supabase.storage.from('project-docs').getPublicUrl(path)
      await supabase.from('site_note_photos').insert({ note_id: newNoteId, user_id: user.id, storage_path: path, public_url: urlData.publicUrl, file_name: file.name, created_at: new Date().toISOString() })
    }
    setUploading(false); load()
  }

  return (
    <div className="fade-in">
      <div className="section-header">
        <div className="section-title">Site Notes</div>
        <button className="btn btn-primary" style={{ padding:'8px 16px', fontSize:13 }} onClick={() => { setShowSheet(true); setNewNoteId(null) }}>+ Add Note</button>
      </div>

      {loading ? (
        <div style={{ padding:'2rem', textAlign:'center', color:'var(--text-muted)' }}>Loading…</div>
      ) : notes.length === 0 ? (
        <div className="empty"><div className="empty-title">No notes yet</div><div className="empty-sub">Tap + Add Note to start your site diary</div></div>
      ) : (
        <div style={{ paddingBottom:8 }}>
          {notes.map(n => {
            const photos = n.site_note_photos || []
            const d = n.date ? new Date(n.date + 'T12:00:00') : null
            return (
              <div key={n.id} style={{ background:'var(--card)', borderBottom:'1px solid var(--border)', padding:'14px 16px' }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:6 }}>
                  {d && (
                    <div style={{ background:'var(--navy)', color:'#fff', borderRadius:6, padding:'3px 8px', textAlign:'center', flexShrink:0 }}>
                      <div style={{ fontSize:16, fontWeight:700, lineHeight:1 }}>{d.getDate()}</div>
                      <div style={{ fontSize:9, opacity:0.6, textTransform:'uppercase' }}>{d.toLocaleDateString('en-GB',{month:'short'})}</div>
                    </div>
                  )}
                  <span className={`tag ${TAG_CLASSES[n.tag]||'tag-general'}`}>{n.tag}</span>
                  {n.author && <span style={{ fontSize:11, color:'var(--text-muted)' }}>{n.author}</span>}
                  {photos.length > 0 && <span style={{ marginLeft:'auto', fontSize:11, color:'var(--text-muted)' }}>📷 {photos.length}</span>}
                </div>
                <div style={{ fontSize:14, color:'var(--text)', lineHeight:1.5 }}>{n.note}</div>
                {photos.length > 0 && (
                  <div className="photo-grid" style={{ marginTop:8 }}>
                    {photos.slice(0,3).map(p => (
                      <div key={p.id} className="photo-thumb"><img src={p.public_url} alt="" /></div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Add note sheet */}
      {showSheet && (
        <div className="sheet-overlay" onClick={e => { if (e.target === e.currentTarget) setShowSheet(false) }}>
          <div className="sheet" style={{ maxWidth:480, margin:'0 auto' }}>
            <div className="sheet-handle" />
            <div className="sheet-title">Add Site Note</div>
            <div className="sheet-body">
              <div className="form-group">
                <label>Date</label>
                <input className="input" type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Tag</label>
                <select className="input" value={form.tag} onChange={e => setForm(f => ({ ...f, tag: e.target.value }))}>
                  {TAGS.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Your name</label>
                <input className="input" value={form.author} onChange={e => setForm(f => ({ ...f, author: e.target.value }))} placeholder="e.g. Mahmoud" />
              </div>
              <div className="form-group">
                <label>Note *</label>
                <textarea className="input" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} rows={4} placeholder="What happened on site today…" autoFocus />
              </div>

              {newNoteId && (
                <div className="form-group">
                  <label>Add photos</label>
                  <input ref={fileRef} type="file" accept="image/*" capture="environment" style={{ display:'none' }} onChange={e => { if (e.target.files?.[0]) uploadPhoto(e.target.files[0]) }} />
                  <button className="btn btn-outline btn-full" onClick={() => fileRef.current?.click()} disabled={uploading}>
                    {uploading ? 'Uploading…' : '📷 Take / Add Photo'}
                  </button>
                </div>
              )}
            </div>
            <div className="sheet-footer">
              <button className="btn btn-outline" style={{ flex:1 }} onClick={() => setShowSheet(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex:2 }} onClick={saveNote} disabled={saving || !form.note.trim()}>
                {saving ? 'Saving…' : newNoteId ? 'Saved ✓ Add Another' : 'Save Note'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
