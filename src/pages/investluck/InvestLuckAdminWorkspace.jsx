import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Activity, BadgeCheck, Banknote, Bell, ClipboardCheck, FileText, LayoutDashboard, LogOut, Package, Search, ShieldCheck, Users, Wallet } from 'lucide-react'
import { investluckSupabase as db } from '@/lib/investluckSupabase'
import './InvestLuck.css'

const roles = {
  owner: ['overview','customers','kyc','products','applications','accounts','funding','withdrawals','ledger','audit','team'],
  super_admin: ['overview','customers','kyc','products','applications','accounts','funding','withdrawals','ledger','audit','team'],
  investment_admin: ['overview','customers','kyc','products','applications','accounts'],
  finance: ['overview','accounts','funding','withdrawals','ledger','statements'],
  compliance: ['overview','customers','kyc','products','applications','audit'],
  support: ['overview','customers','accounts','statements','notifications'],
  auditor: ['overview','customers','kyc','products','applications','accounts','funding','withdrawals','ledger','audit','statements']
}
const modules = [
  ['overview','Overview',LayoutDashboard],['customers','Customers',Users],['kyc','KYC review',BadgeCheck],
  ['products','Investment products',Package],['applications','Applications',ClipboardCheck],
  ['accounts','Investor accounts',Wallet],['funding','Funding records',Banknote],
  ['withdrawals','Withdrawals',Activity],['ledger','Ledger',FileText],['statements','Statements',FileText],
  ['notifications','Notifications',Bell],['audit','Audit trail',ShieldCheck],['team','Admin team',Users]
]
const money = (n,c='NGN') => new Intl.NumberFormat('en-NG',{style:'currency',currency:c}).format((Number(n)||0)/100)
function Table({columns,rows,empty='No records found'}) {
  return <div className="il-table"><table><thead><tr>{columns.map(c=><th key={c.label}>{c.label}</th>)}</tr></thead><tbody>{rows.length?rows.map((r,i)=><tr key={r.id||i}>{columns.map(c=><td key={c.label}>{c.render?c.render(r):r[c.key]??'—'}</td>)}</tr>):<tr><td colSpan={columns.length}>{empty}</td></tr>}</tbody></table></div>
}
export default function InvestLuckAdminWorkspace() {
  const [session,setSession]=useState(null),[membership,setMembership]=useState(null),[adminProfile,setAdminProfile]=useState(null),[section,setSection]=useState('overview')
  const [data,setData]=useState([]),[stats,setStats]=useState({}),[query,setQuery]=useState(''),[error,setError]=useState(''),[loading,setLoading]=useState(true)
  const nav=useNavigate()
  useEffect(()=>{let alive=true;(async()=>{const {data:{session:s}}=await db.auth.getSession();if(!alive)return;setSession(s);if(!s){setLoading(false);return}const {data:m,error:e}=await db.from('admin_memberships').select('role,is_active').eq('user_id',s.user.id).maybeSingle();if(!alive)return;if(e||!m?.is_active){setError('This account does not have active InvestLuck administrator access.');setLoading(false);return}setMembership(m);const {data:profile}=await db.from('profiles').select('full_name').eq('id',s.user.id).maybeSingle();if(!alive)return;setAdminProfile(profile);setLoading(false)})();return()=>{alive=false}},[])
  const allowed=roles[membership?.role]||[]
  useEffect(()=>{if(!membership)return;let active=true;(async()=>{setError('');setData([]);const configs={
    customers:['profiles','id,full_name,phone,country_code,preferred_currency,created_at','created_at'],
    kyc:['kyc_submissions','id,user_id,status,legal_name,country_code,document_type,created_at','created_at'],
    products:['investment_products','id,code,name,currency,minimum_amount_minor,term_days,is_published,accepts_applications','created_at'],
    applications:['investment_applications','id,user_id,product_id,requested_amount_minor,currency,status,submitted_at','created_at'],
    accounts:['investor_accounts','id,user_id,account_reference,currency,status,created_at','created_at'],
    funding:['funding_transactions','id,user_id,investor_account_id,amount_minor,currency,provider,status,created_at','created_at'],
    withdrawals:['withdrawal_requests','id,user_id,investor_account_id,amount_minor,currency,status,requested_at','requested_at'],
    ledger:['ledger_entries','id,ledger_account_id,entry_kind,amount_minor,currency,source_type,source_id,posted_at','posted_at'],
    statements:['statements','id,user_id,investor_account_id,period_start,period_end,generated_at','generated_at'],
    notifications:['notifications','id,user_id,title,category,read_at,created_at','created_at'],
    audit:['audit_logs','id,actor_user_id,action,entity_type,entity_id,created_at','created_at'],
    team:['admin_memberships','user_id,role,is_active,created_at','created_at']
  }
  if(section==='overview'){
    const names=['profiles','kyc_submissions','investment_products','investment_applications','investor_accounts','funding_transactions','withdrawal_requests']
    const counts=await Promise.all(names.map(t=>db.from(t).select('*',{count:'exact',head:true})))
    if(active)setStats(Object.fromEntries(names.map((n,i)=>[n,counts[i].count||0])))
    return
  }
  const cfg=configs[section];if(!cfg)return
  const {data:rows,error:e}=await db.from(cfg[0]).select(cfg[1]).order(cfg[2],{ascending:false}).limit(100)
  if(active){if(e)setError(e.message);else setData(rows||[])}
  })();return()=>{active=false}},[section,membership])
  const filtered=useMemo(()=>data.filter(r=>JSON.stringify(r).toLowerCase().includes(query.toLowerCase())),[data,query])
  async function signOut(){await db.auth.signOut();nav('/investluck/admin/login')}
  if(loading)return <div className="il-loading">Checking administrator access…</div>
  if(!session)return <main className="il-auth"><section className="il-auth-intro"><Link to="/" className="il-brand"><b>FTI</b> FINANCIAL</Link><div><small>INVESTLUCK ADMIN</small><h1>Administrator sign-in required.</h1><p>Use your approved InvestLuck administrator account.</p></div></section><section className="il-auth-form"><div className="il-form-inner"><h2>Sign in to InvestLuck</h2><Link to="/investluck/admin/login">Continue to administrator login →</Link></div></section></main>
  if(!membership)return <div className="il-content"><div className="il-empty"><ShieldCheck/><h2>Access restricted</h2><p>{error}</p><button onClick={signOut}>Sign out</button></div></div>
  if(!allowed.includes(section))setSection('overview')
  const current=modules.find(m=>m[0]===section)||modules[0]
  return <div className="il-shell"><aside className="il-side"><Link to="/investluck/admin" className="il-brand"><b>FTI</b> FINANCIAL</Link><small className="il-label">INVESTLUCK ADMIN</small><nav>{modules.filter(m=>allowed.includes(m[0])).map(([id,label,Icon])=><button key={id} className={section===id?'active':''} onClick={()=>{setSection(id);setQuery('')}}><Icon size={17}/>{label}</button>)}</nav><button className="il-signout" onClick={signOut}><LogOut size={17}/> Sign out</button></aside><main className="il-main"><header className="il-admin-header"><div className="il-admin-header-title"><span>INVESTLUCK ADMINISTRATION</span><b className="il-role-pill">{membership.role.replaceAll('_',' ').toUpperCase()}</b></div><div className="il-admin-identity"><div className="il-admin-avatar">{(adminProfile?.full_name||session.user.email||'A').trim().charAt(0).toUpperCase()}</div><div className="il-admin-identity-copy"><strong>{adminProfile?.full_name||'InvestLuck Administrator'}</strong><small>{session.user.email}</small></div><button className="il-header-signout" onClick={signOut}><LogOut size={16}/> Sign out</button></div></header><div className="il-content"><div className="il-title"><small>FTI FINANCIAL · INVESTLUCK</small><h1>{current[1]}</h1><p>Read-only administration workspace · {membership.role.replace('_',' ')}</p></div>
  {section==='overview'?<><div className="il-stats">{[['Customers',stats.profiles],['KYC submissions',stats.kyc_submissions],['Products',stats.investment_products],['Applications',stats.investment_applications],['Investor accounts',stats.investor_accounts],['Funding records',stats.funding_transactions],['Withdrawal requests',stats.withdrawal_requests]].map(([l,v])=><article key={l}><small>{l.toUpperCase()}</small><strong>{v??'—'}</strong><span>Records in InvestLuck</span></article>)}</div><div className="il-empty"><ShieldCheck/><h3>Financial controls are protected</h3><p>This first admin release is read-only. KYC decisions, product publication, funding confirmation and withdrawal execution will be enabled only through audited server-side approval workflows.</p></div></>:<><div className="il-heading"><h2>{current[1]} · latest 100</h2><label style={{display:'flex',gap:8,alignItems:'center'}}><Search size={16}/><input placeholder="Search records" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>{error&&<p className="il-message">{error}</p>}{section==='customers'&&<Table rows={filtered} columns={[{label:'Customer',key:'full_name'},{label:'Phone',key:'phone'},{label:'Country',key:'country_code'},{label:'Currency',key:'preferred_currency'},{label:'Joined',render:r=>new Date(r.created_at).toLocaleDateString()}]}/ >}{section==='kyc'&&<Table rows={filtered} columns={[{label:'Applicant',key:'legal_name'},{label:'User ID',key:'user_id'},{label:'Document',key:'document_type'},{label:'Country',key:'country_code'},{label:'Status',key:'status'},{label:'Submitted',render:r=>new Date(r.created_at).toLocaleDateString()}]}/ >}{section==='products'&&<Table rows={filtered} columns={[{label:'Product',key:'name'},{label:'Code',key:'code'},{label:'Currency',key:'currency'},{label:'Minimum',render:r=>money(r.minimum_amount_minor,r.currency)},{label:'Term',render:r=>r.term_days? r.term_days+' days':'—'},{label:'Published',render:r=>r.is_published?'Yes':'No'},{label:'Applications',render:r=>r.accepts_applications?'Open':'Closed'}]}/ >}{section==='applications'&&<Table rows={filtered} columns={[{label:'Customer ID',key:'user_id'},{label:'Product ID',key:'product_id'},{label:'Requested',render:r=>money(r.requested_amount_minor,r.currency)},{label:'Status',key:'status'},{label:'Submitted',key:'submitted_at'}]}/ >}{section==='accounts'&&<Table rows={filtered} columns={[{label:'Reference',key:'account_reference'},{label:'Customer ID',key:'user_id'},{label:'Currency',key:'currency'},{label:'Status',key:'status'}]}/ >}{section==='funding'&&<Table rows={filtered} columns={[{label:'Customer ID',key:'user_id'},{label:'Amount',render:r=>money(r.amount_minor,r.currency)},{label:'Provider',key:'provider'},{label:'Status',key:'status'},{label:'Date',render:r=>new Date(r.created_at).toLocaleString()}]}/ >}{section==='withdrawals'&&<Table rows={filtered} columns={[{label:'Customer ID',key:'user_id'},{label:'Amount',render:r=>money(r.amount_minor,r.currency)},{label:'Account ID',key:'investor_account_id'},{label:'Status',key:'status'},{label:'Requested',render:r=>new Date(r.requested_at).toLocaleString()}]}/ >}{section==='ledger'&&<Table rows={filtered} columns={[{label:'Account ID',key:'ledger_account_id'},{label:'Entry',key:'entry_kind'},{label:'Amount',render:r=>money(r.amount_minor,r.currency)},{label:'Source',key:'source_type'},{label:'Posted',render:r=>new Date(r.posted_at).toLocaleString()}]}/ >}{section==='statements'&&<Table rows={filtered} columns={[{label:'Customer ID',key:'user_id'},{label:'Account ID',key:'investor_account_id'},{label:'Period',render:r=>r.period_start+' — '+r.period_end},{label:'Generated',render:r=>new Date(r.generated_at).toLocaleDateString()}]}/ >}{section==='notifications'&&<Table rows={filtered} columns={[{label:'Title',key:'title'},{label:'Category',key:'category'},{label:'Customer ID',key:'user_id'},{label:'Read',render:r=>r.read_at?'Yes':'No'}]}/ >}{section==='audit'&&<Table rows={filtered} columns={[{label:'Actor',key:'actor_user_id'},{label:'Action',key:'action'},{label:'Entity',key:'entity_type'},{label:'Entity ID',key:'entity_id'},{label:'Date',render:r=>new Date(r.created_at).toLocaleString()}]}/ >}{section==='team'&&<Table rows={filtered} columns={[{label:'Admin user ID',key:'user_id'},{label:'Role',key:'role'},{label:'Active',render:r=>r.is_active?'Yes':'No'},{label:'Added',render:r=>new Date(r.created_at).toLocaleDateString()}]}/ >}</>}
  </div></main></div>
}
