import { useEffect, useMemo, useState } from 'react'
import { AdminDocumentSettings } from './InvestLuckDocuments'
import { Link, useNavigate } from 'react-router-dom'
import { Activity, BadgeCheck, Banknote, Bell, ClipboardCheck, FileText, LayoutDashboard, LogOut, Package, Plus, Search, ShieldCheck, Users, Wallet, RefreshCw, Check, X, Eye, KeyRound } from 'lucide-react'
import { investluckSupabase as db } from '@/lib/investluckSupabase'
import './InvestLuck.css'

const roles = {
  owner: ['overview','customers','kyc','products','applications','accounts','funding','withdrawals','ledger','audit','team','statements','notifications','payments','documents','payouts','closures'],
  super_admin: ['overview','customers','kyc','products','applications','accounts','funding','withdrawals','ledger','audit','team','statements','notifications','payments','documents','payouts','closures'],
  investment_admin: ['overview','customers','kyc','products','applications','accounts'],
  finance: ['overview','accounts','funding','withdrawals','payouts','closures','ledger','statements'],
  compliance: ['overview','customers','kyc','products','applications','audit'],
  support: ['overview','customers','accounts','statements','notifications'],
  auditor: ['overview','customers','kyc','products','applications','accounts','funding','withdrawals','ledger','audit','statements']
}
const modules = [
  ['overview','Overview',LayoutDashboard],['customers','Customers',Users],['kyc','KYC review',BadgeCheck],
  ['products','Investment products',Package],['applications','Applications',ClipboardCheck],
  ['accounts','Investor accounts',Wallet],['funding','Funding records',Banknote],
  ['withdrawals','Withdrawals',Activity],['ledger','Ledger',FileText],['statements','Statements',FileText],
  ['notifications','Notifications',Bell],['audit','Audit trail',ShieldCheck],['team','Admin team',Users],['payments','Payment settings',KeyRound],['documents','Documents',FileText],['payouts','Monthly payouts',Banknote],['closures','Early closures',Activity]
]
const money = (n,c='NGN') => { try { return new Intl.NumberFormat('en-NG',{style:'currency',currency:c}).format((Number(n)||0)/100) } catch { return ((Number(n)||0)/100).toFixed(2)+' '+c } }
const date = v => v ? new Date(v).toLocaleString() : '—'
function Table({columns,rows,empty='No records found'}) {
  return <div className="il-table"><table><thead><tr>{columns.map(c=><th key={c.label}>{c.label}</th>)}</tr></thead><tbody>{rows.length?rows.map((r,i)=><tr key={r.id||r.user_id||i}>{columns.map(c=><td key={c.label}>{c.render?c.render(r):r[c.key]??'—'}</td>)}</tr>):<tr><td colSpan={columns.length}>{empty}</td></tr>}</tbody></table></div>
}
export default function InvestLuckAdminWorkspace() {
  const [session,setSession]=useState(null),[membership,setMembership]=useState(null),[adminProfile,setAdminProfile]=useState(null),[section,setSection]=useState('overview')
  const [data,setData]=useState([]),[stats,setStats]=useState({}),[query,setQuery]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false)
  const [docUrl,setDocUrl]=useState(''),[docLoading,setDocLoading]=useState(false)
  const [agr,setAgr]=useState({id:'',terms:'',risk:''}),[product,setProduct]=useState({code:'',name:'',description:'',currency:'NGN',minimum:'',maximum:'',term:'',rate:'',rateType:'fixed',risk:'',terms:'v1'})
  const [team,setTeam]=useState({userId:'',role:'support'})
  const [psKey,setPsKey]=useState(''),[paySt,setPaySt]=useState(null),[payForm,setPayForm]=useState({environment:'sandbox',productId:'',apiKey:'',webhookSecret:''}),[rec,setRec]=useState({account:'',amount:'',reference:''})
  const nav=useNavigate()
  const allowed=roles[membership?.role]||[]
  async function loadSection(target=section) {
    if(!membership)return
    setError('');setNotice('');setData([])
    const configs={
      customers:['profiles','id,full_name,phone,country_code,preferred_currency,created_at','created_at'],
      kyc:['kyc_submissions','id,user_id,status,legal_name,country_code,document_type,document_storage_path,selfie_storage_path,rejection_reason,created_at','created_at'],
      products:['investment_products','id,code,name,description,currency,minimum_amount_minor,maximum_amount_minor,term_days,indicative_rate,rate_type,risk_disclosure,agreement_terms,terms_version,is_published,accepts_applications','created_at'],
      applications:['investment_applications','id,user_id,product_id,requested_amount_minor,currency,status,decision_note,submitted_at','created_at'],
      accounts:['investor_accounts','id,user_id,account_reference,currency,status,created_at','created_at'],
      funding:['funding_transactions','id,user_id,investor_account_id,amount_minor,currency,provider,status,created_at','created_at'],
      withdrawals:['withdrawal_requests','id,user_id,investor_account_id,amount_minor,currency,status,rejection_reason,requested_at','requested_at'],
      ledger:['ledger_entries','id,ledger_account_id,entry_kind,amount_minor,currency,source_type,source_id,posted_at','posted_at'],
      statements:['statements','id,user_id,investor_account_id,period_start,period_end,generated_at','generated_at'],
      notifications:['notifications','id,user_id,title,category,read_at,created_at','created_at'],
      audit:['audit_logs','id,actor_user_id,action,entity_type,entity_id,before_data,after_data,created_at','created_at'],
      closures:['investment_closure_requests','id,investment_id,user_id,status,requested_at,reviewed_at,fee_minor,note','requested_at'],
      payouts:['investment_payouts','id,investment_id,user_id,kind,period_no,due_date,amount_minor,currency,status,paid_at','due_date'],
      documents:['documents','id,kind,reference,user_id,status,version,amount_minor,currency,created_at,storage_path,accepted_at','created_at'],
      team:['admin_memberships','user_id,role,is_active,created_at','created_at']
    }
    if(target==='payments') {
      const {data:st,error:e}=await db.rpc('investluck_payment_settings_status')
      if(e)setError(e.message);else{setPaySt(st);setPayForm(f=>({...f,environment:st.environment,productId:st.deposit_product_id||''}))}
      return
    }
    if(target==='overview') {
      const names=['profiles','kyc_submissions','investment_products','investment_applications','investor_accounts','funding_transactions','withdrawal_requests']
      const counts=await Promise.all(names.map(t=>db.from(t).select('*',{count:'exact',head:true})))
      setStats(Object.fromEntries(names.map((n,i)=>[n,counts[i].count||0])))
      const errs=counts.find(x=>x.error);if(errs)setError(errs.error.message)
      return
    }
    const cfg=configs[target];if(!cfg)return
    const {data:rows,error:e}=await db.from(cfg[0]).select(cfg[1]).order(cfg[2],{ascending:false}).limit(100)
    if(e)setError(e.message);else setData(rows||[])
  }
  useEffect(()=>{let alive=true;(async()=>{const {data:{session:s}}=await db.auth.getSession();if(!alive)return;setSession(s);if(!s){setLoading(false);return}
    const {data:m,error:e}=await db.from('admin_memberships').select('role,is_active').eq('user_id',s.user.id).maybeSingle()
    if(!alive)return;if(e||!m?.is_active){setError('This account does not have active InvestLuck administrator access.');setLoading(false);return}
    setMembership(m);const {data:profile}=await db.from('profiles').select('full_name').eq('id',s.user.id).maybeSingle();if(!alive)return;setAdminProfile(profile);setLoading(false)
  })();return()=>{alive=false}},[])
  useEffect(()=>{if(membership)loadSection(section)},[section,membership])
  const filtered=useMemo(()=>data.filter(r=>JSON.stringify(r).toLowerCase().includes(query.toLowerCase())),[data,query])
  async function signOut(){await db.auth.signOut();nav('/investluck/admin/login')}
  async function perform(label,fn){
    setBusy(true);setError('');setNotice('')
    try { const result=await fn();if(result?.error)throw result.error;setNotice(label);await loadSection(section) }
    catch(e){setError(e.message||'The action could not be completed.')}
    finally{setBusy(false)}
  }
  async function reviewKyc(row,status){
    const reason=status==='rejected'?window.prompt('Enter the reason for rejecting this KYC submission:'):null
    if(status==='rejected'&&!reason?.trim())return
    await perform('KYC decision saved and recorded in the audit trail.',()=>db.from('kyc_submissions').update({status,reviewed_by:session.user.id,reviewed_at:new Date().toISOString(),rejection_reason:status==='rejected'?reason.trim():null,updated_at:new Date().toISOString()}).eq('id',row.id))
  }
  async function reviewApplication(row,status){
    const note=status==='rejected'?window.prompt('Enter the reason for rejecting this application:'):window.prompt('Add an internal review note (optional):')
    if(status==='rejected'&&!note?.trim())return
    await perform('Application review saved and recorded in the audit trail.',()=>db.from('investment_applications').update({status,reviewed_by:session.user.id,reviewed_at:new Date().toISOString(),decision_note:note?.trim()||null,updated_at:new Date().toISOString()}).eq('id',row.id))
  }
  async function reviewWithdrawal(row,status){
    const reason=status==='rejected'?window.prompt('Enter the reason for rejecting this withdrawal:'):null
    if(status==='rejected'&&!reason?.trim())return
    await perform(status==='approved'?'Withdrawal approved for separate payment processing. No money has been sent.':'Withdrawal rejected and audited.',()=>db.from('withdrawal_requests').update({status,reviewed_by:session.user.id,reviewed_at:new Date().toISOString(),rejection_reason:status==='rejected'?reason.trim():null}).eq('id',row.id))
  }
  async function viewKycDocument(path){
    if(!path)return
    setDocLoading(true);setDocUrl('');setError('')
    const {data:result,error:e}=await db.storage.from('investluck-kyc').createSignedUrl(path,300)
    if(e)setError(e.message);else setDocUrl(result.signedUrl)
    setDocLoading(false)
  }
  async function saveProduct(e){
    e.preventDefault()
    const payload={code:product.code.trim().toUpperCase(),name:product.name.trim(),description:product.description.trim()||null,currency:product.currency.toUpperCase(),minimum_amount_minor:Math.round(Number(product.minimum)*100),maximum_amount_minor:product.maximum?Math.round(Number(product.maximum)*100):null,term_days:product.term?Number(product.term):null,indicative_rate:product.rate?Number(product.rate):null,rate_type:product.rateType,risk_disclosure:product.risk.trim(),agreement_terms:product.agreement?.trim()||null,terms_version:product.terms.trim(),is_published:false,accepts_applications:false}
    await perform('Investment product created as an unpublished draft.',()=>db.from('investment_products').insert(payload))
    setProduct({code:'',name:'',description:'',currency:'NGN',minimum:'',maximum:'',term:'',rate:'',rateType:'fixed',risk:'',terms:'v1',agreement:''})
  }
  async function saveAgreement(e){
    e.preventDefault()
    if(!agr.id){setError('Choose a product first.');return}
    await perform('Agreement terms and risk text saved. New agreements use this wording; agreements already issued are not changed.',()=>db.from('investment_products').update({agreement_terms:agr.terms.trim()||null,risk_disclosure:agr.risk.trim()}).eq('id',agr.id))
  }
  async function reviewClosure(r,approve){
    let fee=0,note=null
    if(approve){const v=window.prompt('Early-exit fee to keep, in naira (0 for none):','0');if(v===null)return;fee=Math.round(Number(v||0)*100);if(!(fee>=0)){setError('Enter a valid fee.');return}}
    else{note=window.prompt('Reason shown to the investor (optional):','')||null}
    await perform(approve?'Investment closed and capital returned to the wallet.':'Closure request declined.',()=>db.rpc('investluck_admin_review_closure',{p_id:r.id,p_approve:approve,p_fee_minor:fee,p_note:note}))
  }
  async function payDue(){
    const due=data.filter(r=>r.status==='scheduled'&&new Date(r.due_date)<=new Date())
    const tot=due.reduce((a,r)=>a+Number(r.amount_minor),0)
    if(!due.length){setError('Nothing is due right now.');return}
    if(!window.confirm('Pay '+due.length+' due payment(s) totalling '+money(tot,due[0].currency)+' into the investors\' wallets? This cannot be undone.'))return
    await perform('Due payouts have been credited to investor wallets.',()=>db.rpc('investluck_admin_pay_due',{p_ids:null}))
  }
  async function toggleProduct(row,field,value){
    if(field==='is_published'&&value&&(!row.risk_disclosure?.trim()||!row.terms_version?.trim())){setError('Add a risk disclosure and terms version before publishing this product.');return}
    await perform(field==='is_published'?(value?'Product published.':'Product unpublished.'):(value?'Applications opened.':'Applications closed.'),()=>db.from('investment_products').update({[field]:value}).eq('id',row.id))
  }
  async function savePayments(e){
    e.preventDefault()
    await perform('Payment settings saved. Secrets are stored encrypted and cannot be viewed again.',()=>db.rpc('investluck_save_payment_settings',{p_environment:payForm.environment,p_deposit_product_id:payForm.productId,p_api_key:payForm.apiKey||null,p_webhook_secret:payForm.webhookSecret||null}))
    setPayForm(f=>({...f,apiKey:'',webhookSecret:''}))
  }
  async function savePaystack(e){
    e.preventDefault()
    await perform('Paystack saved and set as the active provider. The key is stored encrypted and cannot be viewed again.',()=>db.rpc('investluck_save_paystack_settings',{p_secret_key:psKey||null,p_activate:true}))
    setPsKey('')
  }
  async function switchProvider(p){
    await perform('Active payment provider changed to '+p+'.',()=>db.rpc('investluck_set_payment_provider',{p_provider:p}))
  }
  async function confirmFunding(row){
    if(!window.confirm('Confirm that '+money(row.amount_minor,row.currency)+' has really been received? This credits the investor ledger and cannot be undone.'))return
    await perform('Funding confirmed and credited to the investor ledger.',()=>db.rpc('investluck_confirm_funding',{p_funding_id:row.id}))
  }
  async function recordTransfer(e){
    e.preventDefault()
    await perform('Transfer recorded as pending. Confirm it once the money is verified in the bank.',()=>db.rpc('investluck_record_funding',{p_account:rec.account.trim(),p_amount_minor:Math.round(Number(rec.amount)*100),p_reference:rec.reference}))
    setRec({account:'',amount:'',reference:''})
  }
  async function markPaid(row){
    const ref=window.prompt('Enter the bank or provider reference for this payout. The investor ledger will be debited '+money(row.amount_minor,row.currency)+':')
    if(!ref?.trim())return
    await perform('Withdrawal marked paid and the investor ledger debited.',()=>db.rpc('investluck_mark_withdrawal_paid',{p_withdrawal_id:row.id,p_provider_reference:ref.trim()}))
  }
  async function addAdmin(e){
    e.preventDefault()
    await perform('Administrator membership added.',()=>db.from('admin_memberships').insert({user_id:team.userId.trim(),role:team.role,is_active:true,created_by:session.user.id}))
    setTeam({userId:'',role:'support'})
  }
  async function updateAdmin(row,patch){
    if(row.user_id===session.user.id&&patch.is_active===false){setError('You cannot deactivate your own owner session.');return}
    await perform('Administrator access updated.',()=>db.from('admin_memberships').update(patch).eq('user_id',row.user_id))
  }
  if(loading)return <div className="il-loading">Checking administrator access…</div>
  if(!session)return <main className="il-auth"><section className="il-auth-intro"><Link to="/" className="il-brand"><img src="/investluck/InvestLuck_horizontal_reversed.svg" alt="InvestLuck" style={{height:34,width:"auto",display:"block"}}/></Link><div><small>INVESTLUCK ADMIN</small><h1>Administrator sign-in required.</h1><p>Use your approved InvestLuck administrator account.</p></div></section><section className="il-auth-form"><div className="il-form-inner"><h2>Sign in to InvestLuck</h2><Link to="/investluck/admin/login">Continue to administrator login →</Link></div></section></main>
  if(!membership)return <div className="il-content"><div className="il-empty"><ShieldCheck/><h2>Access restricted</h2><p>{error}</p><button onClick={signOut}>Sign out</button></div></div>
  const current=modules.find(m=>m[0]===section)||modules[0]
  const canInvest=['owner','super_admin','investment_admin'].includes(membership.role)
  const canReviewKyc=['owner','super_admin','investment_admin','compliance'].includes(membership.role)
  const canFinance=['owner','super_admin','finance'].includes(membership.role)
  const ActionButton=({children,onClick,disabled=false})=><button className="il-action-button" disabled={busy||disabled} onClick={onClick}>{children}</button>
  return <div className="il-shell"><aside className="il-side"><Link to="/investluck/admin" className="il-brand"><img src="/investluck/InvestLuck_horizontal_colour.svg" alt="InvestLuck" style={{height:34,width:"auto",display:"block"}}/></Link><small className="il-label">INVESTLUCK ADMIN</small><nav>{modules.filter(m=>allowed.includes(m[0])).map(([id,label,Icon])=><button key={id} className={section===id?'active':''} onClick={()=>{setSection(id);setQuery('')}}><Icon size={17}/>{label}</button>)}</nav><button className="il-signout" onClick={signOut}><LogOut size={17}/> Sign out</button></aside>
  <main className="il-main"><header className="il-admin-header"><div className="il-admin-header-title"><span>INVESTLUCK ADMINISTRATION</span><b className="il-role-pill">{membership.role.replaceAll('_',' ').toUpperCase()}</b></div><div className="il-admin-identity"><div className="il-admin-avatar">{(adminProfile?.full_name||session.user.email||'A').trim().charAt(0).toUpperCase()}</div><div className="il-admin-identity-copy"><strong>{adminProfile?.full_name||'InvestLuck Administrator'}</strong><small>{session.user.email}</small></div><button className="il-header-signout" onClick={signOut}><LogOut size={16}/> Sign out</button></div></header>
  <div className="il-content"><div className="il-title"><small>FTI FINANCIAL · INVESTLUCK</small><h1>{current[1]}</h1><p>Live operations workspace · {membership.role.replaceAll('_',' ')}</p></div>
  {error&&<p className="il-message">{error}</p>}{notice&&<p className="il-message" role="status">{notice}</p>}
  {section==='overview'?<><div className="il-stats">{[['Customers',stats.profiles],['KYC submissions',stats.kyc_submissions],['Products',stats.investment_products],['Applications',stats.investment_applications],['Investor accounts',stats.investor_accounts],['Funding records',stats.funding_transactions],['Withdrawal requests',stats.withdrawal_requests]].map(([l,v])=><article key={l}><small>{l.toUpperCase()}</small><strong>{v??'—'}</strong><span>Live database records</span></article>)}</div><div className="il-heading"><h2>Operations overview</h2><ActionButton onClick={()=>loadSection('overview')}><RefreshCw size={15}/> Refresh</ActionButton></div><div className="il-empty"><ShieldCheck/><h3>Audited operational controls enabled</h3><p>Manage customer verification, products, applications, administrator access and withdrawal decisions. Funding confirmations, ledger postings and actual payouts remain protected from manual dashboard edits.</p></div></>:
  <>
  <div className="il-heading"><h2>{current[1]} · latest 100</h2><label style={{display:'flex',gap:8,alignItems:'center'}}><Search size={16}/><input placeholder="Search records" value={query} onChange={e=>setQuery(e.target.value)}/></label><ActionButton onClick={()=>loadSection()}><RefreshCw size={15}/> Refresh</ActionButton></div>
  {section==='products'&&canInvest&&<form className="il-admin-form" onSubmit={saveAgreement}><h3>Agreement terms for an existing product</h3>
    <select value={agr.id} onChange={e=>{const r=filtered.find(x=>x.id===e.target.value);setAgr({id:e.target.value,terms:r?.agreement_terms||'',risk:r?.risk_disclosure||''})}}><option value="">Choose a product…</option>{filtered.map(r=><option key={r.id} value={r.id}>{r.name} ({r.code})</option>)}</select>
    <textarea rows={8} placeholder="Agreement terms, one clause per line. Each investor's PDF agreement for this product uses this wording." value={agr.terms} onChange={e=>setAgr({...agr,terms:e.target.value})}/>
    <textarea rows={3} placeholder="Risk disclosure" value={agr.risk} onChange={e=>setAgr({...agr,risk:e.target.value})}/>
    <button className="il-primary-button" disabled={busy||!agr.id}>Save agreement terms</button><small>Have a lawyer review the wording. Changes apply to new agreements only.</small></form>}
  {section==='products'&&canInvest&&<form className="il-admin-form" onSubmit={saveProduct}><h3><Plus size={17}/> Create investment product</h3><div className="il-form-grid">
    <input required placeholder="Product code (e.g. FIXED90)" value={product.code} onChange={e=>setProduct({...product,code:e.target.value})}/>
    <input required placeholder="Product name" value={product.name} onChange={e=>setProduct({...product,name:e.target.value})}/>
    <input placeholder="Description" value={product.description} onChange={e=>setProduct({...product,description:e.target.value})}/>
    <select value={product.currency} onChange={e=>setProduct({...product,currency:e.target.value})}><option>NGN</option><option>RWF</option><option>USD</option><option>GHS</option><option>KES</option></select>
    <input required type="number" min="0.01" step="0.01" placeholder="Minimum amount" value={product.minimum} onChange={e=>setProduct({...product,minimum:e.target.value})}/>
    <input type="number" min="0" step="0.01" placeholder="Maximum amount (optional)" value={product.maximum} onChange={e=>setProduct({...product,maximum:e.target.value})}/>
    <input type="number" min="1" placeholder="Term days" value={product.term} onChange={e=>setProduct({...product,term:e.target.value})}/>
    <input type="number" min="0" step="0.01" placeholder="Indicative rate (%)" value={product.rate} onChange={e=>setProduct({...product,rate:e.target.value})}/>
    <select value={product.rateType} onChange={e=>setProduct({...product,rateType:e.target.value})}><option value="fixed">Fixed rate</option><option value="variable">Variable rate</option><option value="target">Target rate</option><option value="none">No stated rate</option></select>
    <input required placeholder="Terms version (e.g. v1.0)" value={product.terms} onChange={e=>setProduct({...product,terms:e.target.value})}/>
    <textarea required placeholder="Risk disclosure shown to customers" value={product.risk} onChange={e=>setProduct({...product,risk:e.target.value})}/>
    <textarea rows={6} placeholder="Agreement terms for this product. One clause per line (returns, maturity, withdrawals, governing law). Leave blank to use the standard wording." value={product.agreement||''} onChange={e=>setProduct({...product,agreement:e.target.value})}/>
    </div><button className="il-primary-button" disabled={busy}><Plus size={16}/> Save as draft</button><small>New products are created unpublished. Publishing requires a complete risk disclosure and terms version.</small></form>}
  {section==='documents'&&<AdminDocumentSettings rows={filtered} reload={()=>loadSection('documents')} onNotice={setNotice} onError={setError}/>}
  {section==='payments'&&<form className="il-admin-form" onSubmit={savePaystack}><h3><KeyRound size={17}/> Paystack (recommended)</h3>
    <p>Active provider: <b>{paySt?.provider||'bachs'}</b> · Paystack key {paySt?.paystack_key_set?'saved (ends in '+paySt.paystack_hint+', '+paySt.paystack_mode+' mode)':'not set'}</p>
    <div className="il-form-grid"><input type="password" autoComplete="off" required={!paySt?.paystack_key_set} placeholder={paySt?.paystack_key_set?'New secret key (leave blank to keep current)':'Paystack secret key (sk_test_… or sk_live_…)'} value={psKey} onChange={e=>setPsKey(e.target.value)}/></div>
    <div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button className="il-primary-button" disabled={busy}>Save and use Paystack</button>
      {paySt?.provider==='paystack'&&paySt?.api_key_set&&<button type="button" className="il-action-button" disabled={busy} onClick={()=>switchProvider('bachs')}>Switch back to Bachs</button>}
      {paySt?.provider!=='paystack'&&paySt?.paystack_key_set&&<button type="button" className="il-action-button" disabled={busy} onClick={()=>switchProvider('paystack')}>Switch to Paystack</button>}</div>
    <small>In the Paystack dashboard open Settings, then API Keys and Webhooks. Copy the secret key (not the public key) and set the webhook URL (test and live) to: {db.supabaseUrl}/functions/v1/investluck-paystack-webhook</small>
    <small>Paystack signs webhooks with the same secret key, so there is no separate webhook secret. Test keys use Paystack's test cards and move no real money. The key is stored encrypted and never shown again.</small></form>}
  {section==='payments'&&<form className="il-admin-form" onSubmit={savePayments}><h3><KeyRound size={17}/> Bachs payment provider</h3>
    <p>Status: API key {paySt?.api_key_set?'saved (ends in '+paySt.api_key_hint+')':'not set'} · Webhook secret {paySt?.webhook_secret_set?'saved':'not set'} · Mode {paySt?.environment||'sandbox'}</p>
    <div className="il-form-grid">
    <select value={payForm.environment} onChange={e=>setPayForm({...payForm,environment:e.target.value})}><option value="sandbox">Sandbox (testing)</option><option value="live">Live (real money)</option></select>
    <input placeholder="Deposit product ID (prod_…)" value={payForm.productId} onChange={e=>setPayForm({...payForm,productId:e.target.value})}/>
    <input type="password" autoComplete="off" placeholder={paySt?.api_key_set?'New API key (leave blank to keep current)':'Bachs secret API key (sk_sandbox_… or sk_live_…)'} value={payForm.apiKey} onChange={e=>setPayForm({...payForm,apiKey:e.target.value})}/>
    <input type="password" autoComplete="off" placeholder={paySt?.webhook_secret_set?'New webhook signing secret (leave blank to keep current)':'Webhook signing secret'} value={payForm.webhookSecret} onChange={e=>setPayForm({...payForm,webhookSecret:e.target.value})}/>
    </div><button className="il-primary-button" disabled={busy}>Save payment settings</button>
    <small>Webhook URL to add in the Bachs developer portal (event: collection.succeeded): {db.supabaseUrl}/functions/v1/investluck-bachs-webhook</small>
    <small>Keys are stored encrypted and are never shown again after saving. The deposit product must be priced in the same currency as investor accounts. Switching between sandbox and live requires entering a matching key.</small></form>}
  {section==='funding'&&canFinance&&<form className="il-admin-form" onSubmit={recordTransfer}><h3><Plus size={17}/> Record a manual bank transfer</h3><div className="il-form-grid"><input required placeholder="Investor account ID" value={rec.account} onChange={e=>setRec({...rec,account:e.target.value})}/><input required type="number" min="0.01" step="0.01" placeholder="Amount received" value={rec.amount} onChange={e=>setRec({...rec,amount:e.target.value})}/><input required placeholder="Bank reference" value={rec.reference} onChange={e=>setRec({...rec,reference:e.target.value})}/></div><button className="il-primary-button" disabled={busy}>Record as pending</button><small>Recording does not credit the investor. Confirm the record after verifying the money in the bank statement.</small></form>}
  {section==='team'&&membership.role==='owner'&&<form className="il-admin-form" onSubmit={addAdmin}><h3><Plus size={17}/> Add existing registered user as administrator</h3><div className="il-form-grid"><input required placeholder="Existing user's Supabase UUID" value={team.userId} onChange={e=>setTeam({...team,userId:e.target.value})}/><select value={team.role} onChange={e=>setTeam({...team,role:e.target.value})}>{['super_admin','investment_admin','finance','compliance','support','auditor'].map(r=><option key={r} value={r}>{r.replaceAll('_',' ')}</option>)}</select></div><button className="il-primary-button" disabled={busy}>Grant administrator access</button><small>Only add an existing authenticated user ID. Do not share passwords or create an account from this screen.</small></form>}
  {section==='customers'&&<Table rows={filtered} columns={[{label:'Customer',key:'full_name'},{label:'Phone',key:'phone'},{label:'Country',key:'country_code'},{label:'Currency',key:'preferred_currency'},{label:'Joined',render:r=>date(r.created_at)}]}/>}
  {section==='kyc'&&<Table rows={filtered} columns={[{label:'Applicant',key:'legal_name'},{label:'User ID',key:'user_id'},{label:'Document',key:'document_type'},{label:'Country',key:'country_code'},{label:'Status',key:'status'},{label:'Submitted',render:r=>date(r.created_at)},{label:'Documents',render:r=><span className="il-row-actions"><ActionButton disabled={!r.document_storage_path||docLoading} onClick={()=>viewKycDocument(r.document_storage_path)}><Eye size={14}/> ID</ActionButton><ActionButton disabled={!r.selfie_storage_path||docLoading} onClick={()=>viewKycDocument(r.selfie_storage_path)}><Eye size={14}/> Selfie</ActionButton></span>},{label:'Decision',render:r=>canReviewKyc&&['pending','under_review'].includes(r.status)?<span className="il-row-actions"><ActionButton onClick={()=>reviewKyc(r,'verified')}><Check size={14}/> Verify</ActionButton><ActionButton onClick={()=>reviewKyc(r,'rejected')}><X size={14}/> Reject</ActionButton></span>:'—'}]}/>}
  {section==='products'&&<Table rows={filtered} columns={[{label:'Product',key:'name'},{label:'Code',key:'code'},{label:'Currency',key:'currency'},{label:'Minimum',render:r=>money(r.minimum_amount_minor,r.currency)},{label:'Term',render:r=>r.term_days?r.term_days+' days':'—'},{label:'Published',render:r=>r.is_published?'Yes':'No'},{label:'Applications',render:r=>r.accepts_applications?'Open':'Closed'},{label:'Controls',render:r=>canInvest?<span className="il-row-actions"><ActionButton onClick={()=>toggleProduct(r,'is_published',!r.is_published)}>{r.is_published?'Unpublish':'Publish'}</ActionButton><ActionButton disabled={!r.is_published} onClick={()=>toggleProduct(r,'accepts_applications',!r.accepts_applications)}>{r.accepts_applications?'Close applications':'Open applications'}</ActionButton></span>:'—'}]}/>}
  {section==='applications'&&<Table rows={filtered} columns={[{label:'Customer ID',key:'user_id'},{label:'Product ID',key:'product_id'},{label:'Requested',render:r=>money(r.requested_amount_minor,r.currency)},{label:'Status',key:'status'},{label:'Submitted',render:r=>date(r.submitted_at)},{label:'Decision',render:r=>canInvest&&['submitted','under_review'].includes(r.status)?<span className="il-row-actions"><ActionButton onClick={()=>reviewApplication(r,'under_review')}>Review</ActionButton><ActionButton onClick={()=>reviewApplication(r,'approved')}>Approve</ActionButton><ActionButton onClick={()=>reviewApplication(r,'rejected')}>Reject</ActionButton></span>:'—'}]}/>}
  {section==='accounts'&&<Table rows={filtered} columns={[{label:'Reference',key:'account_reference'},{label:'Customer ID',key:'user_id'},{label:'Currency',key:'currency'},{label:'Status',key:'status'}]}/>}
  {section==='funding'&&<Table rows={filtered} columns={[{label:'Customer ID',key:'user_id'},{label:'Amount',render:r=>money(r.amount_minor,r.currency)},{label:'Provider',key:'provider'},{label:'Status',key:'status'},{label:'Date',render:r=>date(r.created_at)},{label:'Action',render:r=>canFinance&&['initiated','pending'].includes(r.status)?<ActionButton onClick={()=>confirmFunding(r)}>Confirm received</ActionButton>:'—'}]}/>}
  {section==='closures'&&<Table rows={filtered} columns={[{label:'Investor ID',key:'user_id'},{label:'Investment ID',key:'investment_id'},{label:'Requested',render:r=>date(r.requested_at)},{label:'Status',key:'status'},{label:'Fee',render:r=>r.status==='approved'?money(r.fee_minor):'—'},{label:'Review',render:r=>canFinance&&r.status==='requested'?<span className="il-row-actions"><ActionButton onClick={()=>reviewClosure(r,true)}>Approve</ActionButton><ActionButton onClick={()=>reviewClosure(r,false)}>Decline</ActionButton></span>:'—'}]}/>}
  {section==='payouts'&&(()=>{const now=new Date();const due=data.filter(r=>r.status==='scheduled'&&new Date(r.due_date)<=now);const tot=due.reduce((a,r)=>a+Number(r.amount_minor),0);const paid=data.filter(r=>r.status==='paid').reduce((a,r)=>a+Number(r.amount_minor),0);const upcoming=data.filter(r=>r.status==='scheduled'&&new Date(r.due_date)>now).length
    return <><div className="il-stats"><article><small>DUE NOW</small><strong>{due.length}</strong><span>{money(tot)}</span></article><article><small>SCHEDULED LATER</small><strong>{upcoming}</strong><span>Not yet due</span></article><article><small>PAID SO FAR</small><strong>{money(paid)}</strong><span>Returns and capital</span></article></div>
    {canFinance&&<div className="il-admin-form"><h3>Approve this month's batch</h3><p>Review the list below, then pay everything that is due. The money is added to each investor's wallet and they can withdraw it. Monthly returns are targets set by the product terms.</p><button className="il-primary-button" disabled={busy||!due.length} onClick={payDue}>Pay all due ({due.length}) · {money(tot)}</button></div>}</>})()}
  {section==='payouts'&&<Table rows={filtered} columns={[{label:'Investor ID',key:'user_id'},{label:'Type',render:r=>r.kind==='capital'?'Capital back':'Monthly return '+r.period_no},{label:'Amount',render:r=>money(r.amount_minor,r.currency)},{label:'Due',render:r=>date(r.due_date)},{label:'Status',render:r=>r.status==='scheduled'&&new Date(r.due_date)<=new Date()?'due now':r.status}]}/>}
  {section==='withdrawals'&&<Table rows={filtered} columns={[{label:'Customer ID',key:'user_id'},{label:'Amount',render:r=>money(r.amount_minor,r.currency)},{label:'Account ID',key:'investor_account_id'},{label:'Status',key:'status'},{label:'Requested',render:r=>date(r.requested_at)},{label:'Review',render:r=>canFinance&&['requested','under_review'].includes(r.status)?<span className="il-row-actions"><ActionButton onClick={()=>reviewWithdrawal(r,'under_review')}>Review</ActionButton><ActionButton onClick={()=>reviewWithdrawal(r,'approved')}>Approve</ActionButton><ActionButton onClick={()=>reviewWithdrawal(r,'rejected')}>Reject</ActionButton></span>:canFinance&&['approved','processing'].includes(r.status)?<ActionButton onClick={()=>markPaid(r)}>Mark paid</ActionButton>:'—'}]}/>}
  {section==='ledger'&&<Table rows={filtered} columns={[{label:'Account ID',key:'ledger_account_id'},{label:'Entry',key:'entry_kind'},{label:'Amount',render:r=>money(r.amount_minor,r.currency)},{label:'Source',key:'source_type'},{label:'Posted',render:r=>date(r.posted_at)}]}/>}
  {section==='statements'&&<Table rows={filtered} columns={[{label:'Customer ID',key:'user_id'},{label:'Account ID',key:'investor_account_id'},{label:'Period',render:r=>r.period_start+' — '+r.period_end},{label:'Generated',render:r=>date(r.generated_at)}]}/>}
  {section==='notifications'&&<Table rows={filtered} columns={[{label:'Title',key:'title'},{label:'Category',key:'category'},{label:'Customer ID',key:'user_id'},{label:'Read',render:r=>r.read_at?'Yes':'No'}]}/>}
  {section==='audit'&&<Table rows={filtered} columns={[{label:'Actor',key:'actor_user_id'},{label:'Action',key:'action'},{label:'Entity',key:'entity_type'},{label:'Entity ID',key:'entity_id'},{label:'Date',render:r=>date(r.created_at)}]}/>}
  {section==='team'&&<Table rows={filtered} columns={[{label:'Admin user ID',key:'user_id'},{label:'Role',key:'role'},{label:'Active',render:r=>r.is_active?'Yes':'No'},{label:'Added',render:r=>date(r.created_at)},{label:'Access',render:r=>membership.role==='owner'?<span className="il-row-actions"><select aria-label="Administrator role" value={r.role} onChange={e=>updateAdmin(r,{role:e.target.value})}>{['super_admin','investment_admin','finance','compliance','support','auditor'].map(x=><option key={x}>{x}</option>)}</select><ActionButton onClick={()=>updateAdmin(r,{is_active:!r.is_active})}>{r.is_active?'Deactivate':'Reactivate'}</ActionButton></span>:'—'}]}/>}
  </>}
  {docUrl&&<div className="il-document-overlay" role="dialog" aria-modal="true"><div className="il-document-modal"><button onClick={()=>setDocUrl('')} aria-label="Close document preview">×</button><iframe title="KYC document preview" src={docUrl}/><a href={docUrl} target="_blank" rel="noreferrer">Open document in a new tab</a></div></div>}
  </div></main></div>
}
