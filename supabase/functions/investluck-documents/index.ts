// InvestLuck document engine: agreements and receipts as branded PDFs.
// Modes (POST JSON): { mode:'sync', web_base?, user_id? }  - generate any missing/outdated documents.
// A signed-in user syncs their own documents; admins (owner/super_admin/investment_admin/finance) may pass user_id or 'all'.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { PDFDocument, StandardFonts, rgb } from 'npm:pdf-lib@1.17.1'
import qrcode from 'npm:qrcode-generator@1.4.4'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } })
const NAVY = rgb(9 / 255, 36 / 255, 95 / 255), GREEN = rgb(0, 199 / 255, 138 / 255), GREY = rgb(0.42, 0.45, 0.5), LIGHT = rgb(0.95, 0.96, 0.97), INK = rgb(0.1, 0.13, 0.2)

const clean = (v: unknown) => String(v ?? '').replace(/₦/g, 'NGN ').replace(/[^\x20-\x7E\xA0-\xFF]/g, '?')
const money = (minor: number | null, cur: string | null) => `${(cur || 'NGN').trim()} ${((Number(minor) || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const fdate = (d?: string | null) => d ? new Date(d).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC' : '-'
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('')

async function embed(pdf: PDFDocument, bytes: Uint8Array | null) {
  if (!bytes || bytes.length < 8) return null
  try {
    if (bytes[0] === 0x89 && bytes[1] === 0x50) return await pdf.embedPng(bytes)
    if (bytes[0] === 0xff && bytes[1] === 0xd8) return await pdf.embedJpg(bytes)
  } catch (_) { /* unreadable image: skip */ }
  return null
}

type Ctx = { settings: any; webBase: string }

async function render(kind: 'agreement' | 'receipt', doc: any, d: any, ctx: Ctx): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  pdf.setTitle(`${kind === 'agreement' ? 'Investment Agreement' : 'Payment Receipt'} ${doc.reference}`)
  pdf.setProducer('InvestLuck'); pdf.setCreator('InvestLuck')
  const reg = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const s = ctx.settings
  const logo = s.logo_b64 ? await embed(pdf, b64(s.logo_b64)) : null
  const stamp = s.stamp_b64 ? await embed(pdf, b64(s.stamp_b64)) : null
  const sig = s.signature_b64 ? await embed(pdf, b64(s.signature_b64)) : null
  const photo = d.photoBytes ? await embed(pdf, d.photoBytes) : null
  const W = 595.28, H = 841.89, M = 48, CW = W - M * 2
  let page = pdf.addPage([W, H]); let y = H - M

  const text = (t: string, x: number, yy: number, size = 10, f = reg, color = INK) => page.drawText(clean(t), { x, y: yy, size, font: f, color })
  const wrap = (t: string, f: any, size: number, max: number) => {
    const out: string[] = []; for (const para of clean(t).split('\n')) { let line = ''
      for (const w of para.split(' ')) { const tryLine = line ? line + ' ' + w : w; if (f.widthOfTextAtSize(tryLine, size) > max && line) { out.push(line); line = w } else line = tryLine }
      out.push(line) } return out }
  const need = (h: number) => { if (y - h < 84) { page = pdf.addPage([W, H]); y = H - M } }
  const para = (t: string, size = 9.5, f = reg, indent = 0, gap = 4) => { for (const l of wrap(t, f, size, CW - indent)) { need(size + 4); text(l, M + indent, y, size, f); y -= size + 3.2 } y -= gap }
  const heading = (t: string) => { need(30); y -= 4; text(t.toUpperCase(), M, y, 8.5, bold, NAVY); y -= 5; page.drawRectangle({ x: M, y, width: 26, height: 2, color: GREEN }); y -= 13 }

  // header
  if (logo) { const lw = 150, lh = lw * (logo.height / logo.width); page.drawImage(logo, { x: M, y: y - lh + 6, width: lw, height: lh }) } else text('InvestLuck', M, y - 18, 20, bold, NAVY)
  const title = kind === 'agreement' ? 'INVESTMENT AGREEMENT' : 'PAYMENT RECEIPT'
  page.drawText(title, { x: W - M - bold.widthOfTextAtSize(title, 15), y: y - 8, size: 15, font: bold, color: NAVY })
  const refTxt = `Ref: ${doc.reference}`; page.drawText(clean(refTxt), { x: W - M - reg.widthOfTextAtSize(clean(refTxt), 9), y: y - 24, size: 9, font: reg, color: GREY })
  const issued = `Issued: ${fdate(doc.created_at)}`; page.drawText(clean(issued), { x: W - M - reg.widthOfTextAtSize(clean(issued), 9), y: y - 36, size: 9, font: reg, color: GREY })
  y -= 54; page.drawRectangle({ x: M, y, width: CW, height: 2.5, color: NAVY }); page.drawRectangle({ x: M, y, width: 70, height: 2.5, color: GREEN }); y -= 22

  const company = [s.company_name, s.address, s.rc_number ? `RC ${s.rc_number}` : null, s.support_email].filter(Boolean).join('  |  ')
  if (company) { para(company, 8.5, reg, 0, 6) }

  // investor panel (with passport photo)
  heading('Investor')
  const panelTop = y, photoW = 70, photoH = 90
  const rows: [string, string][] = [['Full legal name', d.legalName || d.profile?.full_name || '-'], ['Date of birth', d.dob || '-'], ['Country', d.country || '-'], ['Identity document', d.docType || '-'], ['Verification', d.kycVerified ? 'Verified by InvestLuck' : 'Not yet verified']]
  if (d.accountRef) rows.push(['Investment account', d.accountRef])
  let ry = y; for (const [k, v] of rows) { text(k, M, ry, 8.5, reg, GREY); text(v, M + 120, ry, 10, bold); ry -= 15 }
  const px = W - M - photoW
  page.drawRectangle({ x: px, y: panelTop - photoH + 10, width: photoW, height: photoH, borderColor: rgb(0.8, 0.83, 0.87), borderWidth: 0.8, color: LIGHT })
  if (photo) { const sc = Math.min((photoW - 4) / photo.width, (photoH - 4) / photo.height); const iw = photo.width * sc, ih = photo.height * sc; page.drawImage(photo, { x: px + (photoW - iw) / 2, y: panelTop - photoH + 10 + (photoH - ih) / 2, width: iw, height: ih }) }
  else { text('No photo', px + 20, panelTop - 40, 8, reg, GREY); text('on file', px + 24, panelTop - 51, 8, reg, GREY) }
  y = Math.min(ry, panelTop - photoH) - 6

  if (kind === 'agreement') {
    const p = d.product
    heading('Investment details')
    const det: [string, string][] = [['Product', p.name], ['Amount', money(doc.amount_minor, doc.currency)], ['Term', p.term_days ? `${Math.round(p.term_days / 30.4)} months (${p.term_days} days)` : 'As stated in the product terms'], ['Target rate', p.indicative_rate != null ? `${Number(p.indicative_rate)}% per annum (${p.rate_type === 'fixed' ? 'fixed' : 'target, not guaranteed'})` : 'Not specified'], ['Terms version', p.terms_version]]
    for (const [k, v] of det) { need(18); text(k, M, y, 8.5, reg, GREY); text(v, M + 120, y, 10, bold); y -= 15 }
    heading('Agreement')
    const parties = `1. Parties. This agreement is between ${s.company_name} ("the Company"), operating the InvestLuck platform, and the investor named above ("the Investor").`
    const invest = `2. Investment. The Investor invests ${money(doc.amount_minor, doc.currency)} in "${p.name}". The term runs for ${p.term_days ? p.term_days + ' days' : 'the period stated in the product terms'} from the date the investment starts.`
    const custom = String(p.agreement_terms || '').split(/\n+/).map((x: string) => x.trim()).filter(Boolean)
    const tail = [
      'Identity and compliance. The Investor confirms the information supplied is true and complete and consents to identity verification and record keeping required by law.',
      'Electronic acceptance. The Investor accepts this agreement electronically by typing their full legal name. The name, date, time and network address of acceptance are recorded and form part of this agreement.']
    const middle = custom.length ? custom : [
      `Target return. ${p.indicative_rate != null ? `The indicative rate of ${Number(p.indicative_rate)}% per annum is a ${p.rate_type === 'fixed' ? 'contracted' : 'target'} rate. ` : ''}Unless the product terms state otherwise, returns are not guaranteed, may be lower than the target, and the Investor's capital is at risk.`,
      "Payments and withdrawals. Payouts and withdrawals follow the product terms and the Company's withdrawal review process, and are paid to a bank account in the Investor's own name.",
      `Terms and law. Governing law, dispute resolution and further conditions are set out in the product terms (version ${p.terms_version}), which form part of this agreement.`]
    const clauses = [parties, invest, ...[...middle, ...tail].map((t: string, i: number) => `${i + 3}. ${t}`)]
    for (const c of clauses) para(c, 9, reg, 0, 3)
    heading('Risk disclosure')
    const rd = wrap(p.risk_disclosure || '', reg, 9, CW - 16); need(rd.length * 12 + 16)
    page.drawRectangle({ x: M, y: y - rd.length * 12 - 6, width: CW, height: rd.length * 12 + 14, color: LIGHT })
    let ty = y - 4; for (const l of rd) { text(l, M + 8, ty, 9); ty -= 12 } y -= rd.length * 12 + 20
  } else {
    heading('Payment details')
    const det: [string, string][] = [['Amount received', money(doc.amount_minor, doc.currency)], ['Method', d.funding.provider || '-'], ['Payment reference', d.funding.provider_reference || d.funding.id], ['Confirmed', fdate(d.funding.confirmed_at || d.funding.updated_at || d.funding.created_at)], ['Status', 'Received and credited to your InvestLuck account']]
    for (const [k, v] of det) { need(18); text(k, M, y, 8.5, reg, GREY); text(v, M + 120, y, 10, bold); y -= 15 }
    y -= 6; para('This receipt confirms that the amount above was received and credited to your InvestLuck account. Keep it for your records.', 9.5)
  }

  // signatures
  need(104); y -= 2
  const blockTop = y
  text(kind === 'agreement' ? 'For the Company' : 'Issued by', M, blockTop, 8.5, reg, GREY)
  if (sig) { const sc = Math.min(130 / sig.width, 46 / sig.height); page.drawImage(sig, { x: M, y: blockTop - 52, width: sig.width * sc, height: sig.height * sc }) }
  page.drawLine({ start: { x: M, y: blockTop - 58 }, end: { x: M + 170, y: blockTop - 58 }, thickness: 0.6, color: GREY })
  text(s.signatory_name || 'Authorised signatory', M, blockTop - 71, 9.5, bold); text(s.signatory_title || 'Authorised Signatory', M, blockTop - 83, 8.5, reg, GREY)
  if (stamp) page.drawImage(stamp, { x: M + 185, y: blockTop - 96, width: 84, height: 84, opacity: 0.95 })
  if (kind === 'agreement') {
    const ix = M + 300
    text('Investor acceptance', ix, blockTop, 8.5, reg, GREY)
    if (doc.accepted_at) {
      text(doc.accepted_name || '', ix, blockTop - 28, 13, bold, NAVY); page.drawLine({ start: { x: ix, y: blockTop - 36 }, end: { x: W - M, y: blockTop - 36 }, thickness: 0.6, color: GREY })
      text(`Accepted electronically on ${fdate(doc.accepted_at)}`, ix, blockTop - 49, 8, reg, GREY)
      if (doc.accepted_ip) text(`Network address: ${doc.accepted_ip}`, ix, blockTop - 60, 8, reg, GREY)
      text('EXECUTED', ix, blockTop - 80, 11, bold, GREEN)
    } else { page.drawLine({ start: { x: ix, y: blockTop - 36 }, end: { x: W - M, y: blockTop - 36 }, thickness: 0.6, color: GREY }); text('Awaiting investor acceptance in the InvestLuck app', ix, blockTop - 49, 8, reg, GREY); text('NOT YET EXECUTED', ix, blockTop - 80, 11, bold, rgb(0.75, 0.45, 0.1)) }
  }
  y = blockTop - 110

  // footer on every page: QR + verification
  const url = `${ctx.webBase}/investluck/verify/${doc.reference}`
  const qr = qrcode(0, 'M'); qr.addData(url); qr.make(); const n = qr.getModuleCount(), cell = 2.2
  const pages = pdf.getPages()
  pages.forEach((pg, i) => {
    pg.drawRectangle({ x: M, y: 70, width: CW, height: 0.6, color: rgb(0.85, 0.87, 0.9) })
    const qx = W - M - n * cell, qy = 22
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) pg.drawRectangle({ x: qx + c * cell, y: qy + (n - 1 - r) * cell, width: cell, height: cell, color: NAVY })
    pg.drawText(clean(`Verify this document: ${url}`), { x: M, y: 52, size: 7.5, font: reg, color: GREY })
    pg.drawText(clean(`${doc.reference}  |  Page ${i + 1} of ${pages.length}`), { x: M, y: 40, size: 7.5, font: reg, color: GREY })
    pg.drawText('Generated electronically by InvestLuck. Scan the code or open the link to check this document is genuine.', { x: M, y: 28, size: 7, font: reg, color: GREY })
  })
  return await pdf.save()
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const url = Deno.env.get('SUPABASE_URL')!, anon = Deno.env.get('SUPABASE_ANON_KEY')!, svcKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const auth = req.headers.get('Authorization') || ''
    const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } })
    const { data: ures } = await userClient.auth.getUser()
    const uid = ures?.user?.id
    if (!uid) return json({ error: 'Sign in first' }, 401)
    const svc = createClient(url, svcKey, { auth: { persistSession: false } })
    const body = await req.json().catch(() => ({}))

    const { data: adm } = await svc.from('admin_memberships').select('role').eq('user_id', uid).eq('is_active', true)
    const isAdmin = (adm || []).some((r: any) => ['owner', 'super_admin', 'investment_admin', 'finance'].includes(r.role))
    let scope: string | null = uid
    if (body.user_id && body.user_id !== uid) { if (!isAdmin) return json({ error: 'Not authorised' }, 403); scope = body.user_id === 'all' ? null : String(body.user_id) }

    const { data: settings, error: se } = await svc.rpc('investluck_service_get_document_settings'); if (se) throw se
    const webBase = String(Deno.env.get('INVESTLUCK_WEB_URL') || body.web_base || req.headers.get('origin') || '').replace(/\/$/, '')
    const ctx: Ctx = { settings, webBase }
    const out: any[] = []

    const buildData = async (userId: string) => {
      const [{ data: profile }, { data: kycs }, { data: acct }] = await Promise.all([
        svc.from('profiles').select('*').eq('id', userId).maybeSingle(),
        svc.from('kyc_submissions').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
        svc.from('investor_accounts').select('account_reference').eq('user_id', userId).order('created_at').limit(1).maybeSingle()])
      const kyc = (kycs || []).find((k: any) => k.status === 'verified') || null
      let photoBytes: Uint8Array | null = null
      if (kyc?.selfie_storage_path) { const { data: f } = await svc.storage.from('investluck-kyc').download(kyc.selfie_storage_path); if (f) photoBytes = new Uint8Array(await f.arrayBuffer()) }
      return { profile, legalName: kyc?.legal_name, dob: kyc?.date_of_birth || profile?.date_of_birth, country: kyc?.country_code || profile?.country_code, docType: kyc?.document_type, kycVerified: !!kyc, photoBytes, accountRef: acct?.account_reference }
    }
    const produce = async (doc: any, extra: any, executed: boolean) => {
      const base = await buildData(doc.user_id)
      const bytes = await render(doc.kind, doc, { ...base, ...extra }, ctx)
      const sha = hex(await crypto.subtle.digest('SHA-256', bytes))
      const path = `${doc.user_id}/${doc.reference}-${executed ? 'executed' : 'issued'}.pdf`
      const { error: ue } = await svc.storage.from('investluck-documents').upload(path, bytes, { contentType: 'application/pdf', upsert: true }); if (ue) throw ue
      const { error: fe } = await svc.rpc('investluck_service_finalize_document', { p_id: doc.id, p_path: path, p_sha: sha, p_executed: executed }); if (fe) throw fe
      out.push({ id: doc.id, reference: doc.reference, kind: doc.kind, executed })
    }

    // 1) agreements for approved applications
    let aq = svc.from('investment_applications').select('id,user_id,product_id,requested_amount_minor,currency,status').eq('status', 'approved'); if (scope) aq = aq.eq('user_id', scope)
    const { data: apps } = await aq
    for (const a of apps || []) {
      const { data: doc, error } = await svc.rpc('investluck_service_register_document', { p_kind: 'agreement', p_user_id: a.user_id, p_application_id: a.id, p_funding_id: null, p_amount: a.requested_amount_minor, p_currency: a.currency }); if (error) throw error
      if (!doc.storage_path && doc.status !== 'void') { const { data: product } = await svc.from('investment_products').select('*').eq('id', a.product_id).single(); await produce(doc, { product }, false) }
    }
    // 2) receipts for confirmed funding
    let fq = svc.from('funding_transactions').select('*').eq('status', 'confirmed'); if (scope) fq = fq.eq('user_id', scope)
    const { data: fundings } = await fq
    for (const f of fundings || []) {
      const { data: doc, error } = await svc.rpc('investluck_service_register_document', { p_kind: 'receipt', p_user_id: f.user_id, p_application_id: null, p_funding_id: f.id, p_amount: f.amount_minor, p_currency: f.currency }); if (error) throw error
      if (!doc.storage_path && doc.status !== 'void') await produce(doc, { funding: f }, false)
    }
    // 3) executed agreements still showing the unsigned PDF
    let eq = svc.from('documents').select('*').eq('kind', 'agreement').eq('status', 'executed').is('executed_pdf_at', null); if (scope) eq = eq.eq('user_id', scope)
    const { data: pend } = await eq
    for (const doc of pend || []) {
      const { data: app } = await svc.from('investment_applications').select('product_id').eq('id', doc.application_id).single()
      const { data: product } = await svc.from('investment_products').select('*').eq('id', app!.product_id).single()
      await produce(doc, { product }, true)
    }
    return json({ generated: out })
  } catch (e) {
    console.error('investluck-documents', e)
    return json({ error: (e as any)?.message || 'Document generation failed' }, 500)
  }
})
