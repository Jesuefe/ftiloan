import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { BadgeCheck, Download, Eye, FileText, Fingerprint, ShieldCheck, Upload } from 'lucide-react'
import { investluckSupabase as db } from '@/lib/investluckSupabase'

const fmt = (n, c) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: c || 'NGN' }).format((Number(n) || 0) / 100)
// Android build runs on https://localhost, so QR/verify links must point at the hosted site.
const webBase = () => { const o = window.location.origin; const local = /localhost|127\.0\.0\.1|^capacitor:/.test(o); return (import.meta.env.VITE_INVESTLUCK_WEB_URL || (local ? 'https://feature-investluck-bachs-pay.ftiloan.pages.dev' : o)).replace(/\/$/, '') }
const KIND = { agreement: 'Investment agreement', receipt: 'Payment receipt' }
const STATUS = { pending_acceptance: 'Awaiting your acceptance', executed: 'Executed', issued: 'Issued', void: 'Void' }
const badge = (s) => <span className="il-role-pill" style={s === 'void' ? { background: '#fdecec', color: '#a33' } : s === 'pending_acceptance' ? { background: '#fff4e0', color: '#8a5200' } : undefined}>{STATUS[s] || s}</span>

export async function syncDocuments(userId) {
  const { data, error } = await db.functions.invoke('investluck-documents', { body: { web_base: webBase(), ...(userId ? { user_id: userId } : {}) } })
  if (error) { let m = error.message; try { m = (await error.context.json()).error || m } catch (_) { /* keep */ } throw new Error(m) }
  return data
}

function PdfPreview({ url, onClose }) {
  if (!url) return null
  return <div className="il-document-overlay" role="dialog" aria-modal="true"><div className="il-document-modal"><button onClick={onClose} aria-label="Close preview">×</button><iframe title="Document preview" src={url} /><a href={url} target="_blank" rel="noreferrer">Open in a new tab</a></div></div>
}

export function DocumentsPanel({ session }) {
  const [docs, setDocs] = useState(null), [msg, setMsg] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const [typed, setTyped] = useState({}), [agree, setAgree] = useState({}), [preview, setPreview] = useState('')
  const load = useCallback(async () => {
    const { data, error } = await db.from('documents').select('*').eq('user_id', session.user.id).order('created_at', { ascending: false })
    if (error) setErr(error.message); else setDocs(data)
  }, [session.user.id])
  useEffect(() => { (async () => { try { await syncDocuments() } catch (e) { setErr(e.message) } await load() })() }, [load])
  async function link(doc, download) {
    setErr('')
    const { data, error } = await db.storage.from('investluck-documents').createSignedUrl(doc.storage_path, 300, download ? { download: `${doc.reference}.pdf` } : undefined)
    if (error) { setErr(error.message); return }
    if (download) window.location.href = data.signedUrl; else setPreview(data.signedUrl)
  }
  async function accept(doc) {
    setBusy(true); setErr(''); setMsg('')
    try {
      const { error } = await db.rpc('investluck_accept_agreement', { p_document_id: doc.id, p_typed_name: typed[doc.id] || '' }); if (error) throw error
      await syncDocuments(); await load(); setMsg('Agreement accepted. Your executed copy is ready below.')
    } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  if (docs === null) return <div className="il-empty"><FileText /><h3>Preparing your documents…</h3></div>
  return <>
    {msg && <p className="il-message">{msg}</p>}{err && <p className="il-message" style={{ background: '#fdecec', color: '#a33' }}>{err}</p>}
    {!docs.length && <div className="il-empty"><FileText /><h3>No documents yet</h3><p>Your investment agreement appears here once an application is approved, and a receipt appears after each confirmed deposit.</p></div>}
    <div className="il-list">{docs.map(d => <article key={d.id}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div><b>{KIND[d.kind]}</b> · {fmt(d.amount_minor, d.currency)}<p>{d.reference} · {new Date(d.created_at).toLocaleDateString()}</p></div>{badge(d.status)}
      </div>
      {d.storage_path && d.status !== 'void' && <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
        <button className="il-action-button" onClick={() => link(d, false)}><Eye size={14} /> Preview</button>
        <button className="il-action-button" onClick={() => link(d, true)}><Download size={14} /> Download PDF</button></div>}
      {d.kind === 'agreement' && d.status === 'pending_acceptance' && <div style={{ marginTop: 14, display: 'grid', gap: 10, maxWidth: 460 }}>
        <p>Read the agreement, then type your full legal name exactly as on your profile to accept it electronically.</p>
        <input placeholder="Your full legal name" value={typed[d.id] || ''} onChange={e => setTyped({ ...typed, [d.id]: e.target.value })} style={{ padding: 12, border: '1px solid #dfe7e5', borderRadius: 7 }} />
        <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12 }}><input type="checkbox" checked={!!agree[d.id]} onChange={e => setAgree({ ...agree, [d.id]: e.target.checked })} /> I have read the agreement and the risk disclosure and I accept them. The time and network address of my acceptance will be recorded.</label>
        <button className="il-primary-button" disabled={busy || !agree[d.id] || !(typed[d.id] || '').trim()} onClick={() => accept(d)}>{busy ? 'Please wait…' : 'Accept agreement'}</button></div>}
      {d.status === 'void' && <p>Voided: {d.void_reason}</p>}
    </article>)}</div>
    <PdfPreview url={preview} onClose={() => setPreview('')} />
  </>
}

const ID_TYPES = ['International passport', 'National ID card', "Driver's licence", 'Voter card']
export function VerificationForm({ session, rows }) {
  const latest = [...rows].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0]
  const [f, setF] = useState({ legal_name: '', date_of_birth: '', country_code: 'NG', document_type: ID_TYPES[0] }), [idFile, setId] = useState(null), [photo, setPhoto] = useState(null)
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(false)
  const status = done ? 'pending' : latest?.status
  if (status === 'verified') return <div className="il-empty"><BadgeCheck /><h3>Your identity is verified</h3><p>You can open an account, fund it and invest.</p></div>
  if (status === 'pending' || status === 'under_review') return <div className="il-empty"><Fingerprint /><h3>Verification under review</h3><p>We received your documents and an administrator is reviewing them. You will be notified of the result.</p></div>
  async function submit(e) {
    e.preventDefault(); setMsg('')
    if (!idFile || !photo) { setMsg('Attach your ID document and a passport-style photo.'); return }
    if (!['image/jpeg', 'image/png'].includes(photo.type)) { setMsg('The photo must be a JPG or PNG.'); return }
    if (!['image/jpeg', 'image/png', 'application/pdf'].includes(idFile.type)) { setMsg('The ID document must be a JPG, PNG or PDF.'); return }
    if (idFile.size > 5e6 || photo.size > 5e6) { setMsg('Each file must be under 5 MB.'); return }
    setBusy(true)
    try {
      const uid = session.user.id, stamp = Date.now(), ext = (n) => (n.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '')
      const idPath = `${uid}/${stamp}-id.${ext(idFile.name)}`, photoPath = `${uid}/${stamp}-photo.${ext(photo.name)}`
      for (const [p, file] of [[idPath, idFile], [photoPath, photo]]) { const { error } = await db.storage.from('investluck-kyc').upload(p, file, { contentType: file.type }); if (error) throw error }
      const { error } = await db.from('kyc_submissions').insert({ user_id: uid, status: 'pending', legal_name: f.legal_name.trim(), date_of_birth: f.date_of_birth, country_code: f.country_code.toUpperCase(), document_type: f.document_type, document_storage_path: idPath, selfie_storage_path: photoPath })
      if (error) throw error
      await db.from('profiles').upsert({ id: uid, full_name: f.legal_name.trim(), country_code: f.country_code.toUpperCase(), date_of_birth: f.date_of_birth })
      setDone(true)
    } catch (e) { setMsg(e.message || 'Upload failed. Please try again.') } finally { setBusy(false) }
  }
  return <form className="il-profile" onSubmit={submit}>
    {status === 'rejected' && <p className="il-message" style={{ background: '#fdecec', color: '#a33' }}>Your last submission was not approved{latest?.rejection_reason ? `: ${latest.rejection_reason}` : ''}. Please submit again.</p>}
    <label>Full legal name (as on your ID)<input required value={f.legal_name} onChange={e => setF({ ...f, legal_name: e.target.value })} /></label>
    <label>Date of birth<input required type="date" value={f.date_of_birth} onChange={e => setF({ ...f, date_of_birth: e.target.value })} /></label>
    <label>Country (2-letter code)<input required maxLength={2} minLength={2} value={f.country_code} onChange={e => setF({ ...f, country_code: e.target.value })} /></label>
    <label>ID document type<select value={f.document_type} onChange={e => setF({ ...f, document_type: e.target.value })} style={{ padding: 12, border: '1px solid #dfe7e5', borderRadius: 7 }}>{ID_TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
    <label>ID document (JPG, PNG or PDF)<input required type="file" accept="image/jpeg,image/png,application/pdf" onChange={e => setId(e.target.files[0] || null)} /></label>
    <label>Passport-style photo (JPG or PNG, plain background, face clearly visible)<input required type="file" accept="image/jpeg,image/png" onChange={e => setPhoto(e.target.files[0] || null)} /></label>
    <button disabled={busy}><Upload size={15} /> {busy ? 'Uploading…' : 'Submit for verification'}</button>
    {msg && <p className="il-message" style={{ background: '#fdecec', color: '#a33' }}>{msg}</p>}
    <small className="il-disclaimer">Files are stored privately and only used for identity verification and your agreement documents. Do not email identity documents.</small>
  </form>
}

export function VerifyPage() {
  const { reference } = useParams(); const [res, setRes] = useState(null), [fileMsg, setFileMsg] = useState('')
  useEffect(() => { db.rpc('investluck_verify_document', { p_reference: reference }).then(({ data, error }) => setRes(error ? { error: error.message } : data)) }, [reference])
  async function checkFile(e) {
    const file = e.target.files[0]; if (!file) return
    const buf = await crypto.subtle.digest('SHA-256', await file.arrayBuffer()); const h = [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('')
    setFileMsg(h === res?.sha256 ? 'This file matches the document InvestLuck issued.' : 'This file does NOT match the issued document. It may have been changed, or it is an older version.')
  }
  return <main style={{ minHeight: '100vh', background: '#f6f9f8', display: 'grid', placeItems: 'center', padding: 20, fontFamily: "'DM Sans',sans-serif" }}>
    <div style={{ background: '#fff', border: '1px solid #e7edf1', borderRadius: 14, padding: 28, width: 'min(100%,520px)', display: 'grid', gap: 14 }}>
      <img src="/investluck/InvestLuck_horizontal_colour.svg" alt="InvestLuck" style={{ height: 36, width: 'auto', justifySelf: 'start' }} />
      <h2 style={{ margin: 0, color: '#09245F' }}>Document check</h2>
      {!res && <p>Checking…</p>}
      {res && res.found === false && <p className="il-message" style={{ background: '#fdecec', color: '#a33' }}>No document with reference <b>{reference}</b> was found. Check the reference and try again.</p>}
      {res?.found && <>
        <p className="il-message" style={res.status === 'void' ? { background: '#fdecec', color: '#a33' } : undefined}><ShieldCheck size={14} style={{ verticalAlign: -2 }} /> {res.status === 'void' ? 'This document has been voided and is no longer valid.' : 'This is a genuine InvestLuck document.'}</p>
        <table style={{ fontSize: 13, borderCollapse: 'collapse' }}><tbody>
          {[['Reference', reference], ['Type', KIND[res.kind]], ['Status', STATUS[res.status] || res.status], ['Holder', res.holder || '—'], ['Amount', fmt(res.amount_minor, res.currency)], ['Issued', new Date(res.issued_at).toLocaleString()], ...(res.accepted_at ? [['Accepted', new Date(res.accepted_at).toLocaleString()]] : [])].map(([k, v]) => <tr key={k}><td style={{ padding: '6px 14px 6px 0', color: '#718096' }}>{k}</td><td style={{ padding: '6px 0', fontWeight: 700 }}>{v}</td></tr>)}</tbody></table>
        {res.sha256 && <label style={{ fontSize: 12, color: '#536276', display: 'grid', gap: 6 }}>Have a copy? Check that it is unchanged:<input type="file" accept="application/pdf" onChange={checkFile} /></label>}
        {fileMsg && <p className="il-message" style={fileMsg.includes('NOT') ? { background: '#fdecec', color: '#a33' } : undefined}>{fileMsg}</p>}
      </>}
      {res?.error && <p className="il-message" style={{ background: '#fdecec', color: '#a33' }}>{res.error}</p>}
    </div></main>
}

const toB64 = (file) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(file) })

export function AdminDocumentSettings({ onNotice, onError, rows, reload }) {
  const [st, setSt] = useState(null), [form, setForm] = useState({ company_name: '', address: '', rc_number: '', signatory_name: '', signatory_title: '', support_email: '' }), [sigFile, setSig] = useState(null), [stampFile, setStamp] = useState(null), [busy, setBusy] = useState(false), [reason, setReason] = useState({})
  const load = useCallback(async () => { const { data, error } = await db.rpc('investluck_document_settings_status'); if (error) { onError(error.message); return } setSt(data); setForm({ company_name: data.company_name || '', address: data.address || '', rc_number: data.rc_number || '', signatory_name: data.signatory_name || '', signatory_title: data.signatory_title || '', support_email: data.support_email || '' }) }, [onError])
  useEffect(() => { load() }, [load])
  async function save(e, clearSig = false) {
    e?.preventDefault(); setBusy(true); onError('')
    try {
      const { error } = await db.rpc('investluck_save_document_settings', { p_company_name: form.company_name, p_address: form.address, p_rc_number: form.rc_number, p_signatory_name: form.signatory_name, p_signatory_title: form.signatory_title, p_support_email: form.support_email, p_signature_b64: sigFile ? await toB64(sigFile) : null, p_clear_signature: clearSig, p_stamp_b64: stampFile ? await toB64(stampFile) : null })
      if (error) throw error
      setSig(null); setStamp(null); await load(); onNotice('Document settings saved. New documents use them straight away.')
    } catch (err) { onError(err.message) } finally { setBusy(false) }
  }
  async function generateAll() {
    setBusy(true); onError('')
    try { const r = await syncDocuments('all'); onNotice(`Generated ${r.generated.length} document(s).`); await reload() } catch (e) { onError(e.message) } finally { setBusy(false) }
  }
  async function view(row) { const { data, error } = await db.storage.from('investluck-documents').createSignedUrl(row.storage_path, 300); if (error) onError(error.message); else window.open(data.signedUrl, '_blank', 'noreferrer') }
  async function voidDoc(row) { const { error } = await db.rpc('investluck_void_document', { p_id: row.id, p_reason: reason[row.id] || '' }); if (error) onError(error.message); else { onNotice('Document voided.'); reload() } }
  return <>
    <form className="il-admin-form" onSubmit={save}><h3><FileText size={17} /> Document settings</h3>
      <p>Stamp: {st?.has_stamp ? 'set' : 'missing'} · Signature: {st?.has_signature ? 'set' : 'not uploaded (documents show a blank signature line)'}</p>
      <div className="il-form-grid">
        <input required placeholder="Company legal name" value={form.company_name} onChange={e => setForm({ ...form, company_name: e.target.value })} />
        <input placeholder="Registered address" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
        <input placeholder="Registration number (RC)" value={form.rc_number} onChange={e => setForm({ ...form, rc_number: e.target.value })} />
        <input placeholder="Support email" value={form.support_email} onChange={e => setForm({ ...form, support_email: e.target.value })} />
        <input placeholder="Authorised signatory name" value={form.signatory_name} onChange={e => setForm({ ...form, signatory_name: e.target.value })} />
        <input placeholder="Signatory title" value={form.signatory_title} onChange={e => setForm({ ...form, signatory_title: e.target.value })} />
        <label style={{ fontSize: 12 }}>Signature image (PNG with transparent background, under 300 KB)<input type="file" accept="image/png,image/jpeg" onChange={e => setSig(e.target.files[0] || null)} /></label>
        <label style={{ fontSize: 12 }}>Replace company stamp (PNG, under 450 KB)<input type="file" accept="image/png,image/jpeg" onChange={e => setStamp(e.target.files[0] || null)} /></label>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button className="il-primary-button" disabled={busy}>Save settings</button>
        {st?.has_signature && <button type="button" className="il-action-button" disabled={busy} onClick={() => save(null, true)}>Remove signature</button>}
        <button type="button" className="il-action-button" disabled={busy} onClick={generateAll}>Generate missing documents for everyone</button></div>
      <small>Only use a signature and stamp you are authorised to apply. Existing documents keep the signature they were issued with; void and regenerate if a correction is needed.</small>
    </form>
    <div className="il-table"><table><thead><tr>{['Reference', 'Type', 'Status', 'Amount', 'Issued', 'Actions'].map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>
      {rows.length ? rows.map(r => <tr key={r.id}><td>{r.reference}</td><td>{KIND[r.kind]}</td><td>{STATUS[r.status] || r.status}</td><td>{fmt(r.amount_minor, r.currency)}</td><td>{new Date(r.created_at).toLocaleDateString()}</td>
        <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{r.storage_path && <button className="il-action-button" onClick={() => view(r)}>View</button>}
          {r.status !== 'void' && <><input placeholder="Reason to void" value={reason[r.id] || ''} onChange={e => setReason({ ...reason, [r.id]: e.target.value })} style={{ padding: 6, border: '1px solid #dfe7e5', borderRadius: 6, maxWidth: 140 }} /><button className="il-action-button" disabled={!(reason[r.id] || '').trim()} onClick={() => voidDoc(r)}>Void</button></>}</td></tr>) : <tr><td colSpan={6}>No documents yet</td></tr>}
    </tbody></table></div>
  </>
}
