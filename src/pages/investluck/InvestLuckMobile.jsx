import { useEffect, useState } from 'react'
import { NavLink, useNavigate, useParams, Link } from 'react-router-dom'
import { syncDocuments } from './InvestLuckDocuments'
import { Bell, Check, ChevronRight, Clock, Landmark,  Eye, EyeOff, FileText, Fingerprint, Home, LogOut, Plus, ShieldCheck, TrendingUp, User, Wallet, X, CreditCard, ScrollText, ArrowDownLeft } from 'lucide-react'
import { investluckSupabase as db } from '@/lib/investluckSupabase'
import './InvestLuckMobile.css'

export const IS_APP = import.meta.env.VITE_APP_TARGET === 'investluck'
const fmt = (n, c) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: c || 'NGN' }).format((Number(n) || 0) / 100)
const initials = (s) => (s || 'IL').split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase()
const webBase = () => {
  const o = window.location.origin
  const local = /localhost|127\.0\.0\.1|^capacitor:/.test(o)
  return (import.meta.env.VITE_INVESTLUCK_WEB_URL || (local ? 'https://feature-investluck-bachs-pay.ftiloan.pages.dev' : o)).replace(/\/$/, '')
}

/* ---------- Sign in / register ---------- */
export function MobileAuth() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [name, setName] = useState('')
  const [show, setShow] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [ok, setOk] = useState(false)
  const nav = useNavigate()
  const register = mode === 'register'

  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg(''); setOk(false)
    const r = register
      ? await db.auth.signUp({ email, password, options: { data: { full_name: name } } })
      : await db.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (r.error) { setMsg(r.error.message); return }
    if (register) {
      if (r.data.user) await db.from('profiles').upsert({ id: r.data.user.id, full_name: name })
      if (!r.data.session) { setOk(true); setMsg('Account created. Check your email to confirm it, then sign in.'); setMode('login'); return }
    }
    nav('/investluck')
  }
  async function forgot() {
    if (!email) { setMsg('Enter your email first.'); return }
    const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: webBase() + '/investluck/login' })
    setOk(!error); setMsg(error ? error.message : 'If that email has an account, a reset link is on its way.')
  }

  return (
    <div className="ilm ilm-auth">
      <div className="ilm-auth-top">
        <img src="/investluck/InvestLuck_horizontal_reversed.svg" alt="InvestLuck" />
        <h1>{register ? 'Start investing with confidence' : 'Welcome back'}</h1>
        <p>{register ? 'Create your account in a minute.' : 'Sign in to see your money and documents.'}</p>
      </div>
      <div className="ilm-auth-sheet">
        <div className="ilm-seg" role="tablist">
          <button type="button" className={!register ? 'on' : ''} onClick={() => { setMode('login'); setMsg('') }}>Sign in</button>
          <button type="button" className={register ? 'on' : ''} onClick={() => { setMode('register'); setMsg('') }}>Create account</button>
        </div>
        <form onSubmit={submit}>
          {register && <label>Full name<input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="As on your ID" /></label>}
          <label>Email<input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
          <label>Password
            <span className="ilm-pass">
              <input required minLength={register ? 8 : 1} type={show ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={register ? 'At least 8 characters' : 'Your password'} />
              <button type="button" aria-label="Show password" onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </span>
          </label>
          {msg && <p className={'ilm-msg ' + (ok ? 'ok' : 'bad')} role="status">{msg}</p>}
          <button className="ilm-btn" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
          {!register && <button type="button" className="ilm-link" onClick={forgot}>Forgot password?</button>}
        </form>
        <p className="ilm-fine"><ShieldCheck size={14} /> Your connection is encrypted. We never see your card details.</p>
      </div>
    </div>
  )
}

/* ---------- App shell with bottom tab bar ---------- */
export function MobileShell({ session, children }) {
  const [profile, setProfile] = useState(null)
  const [sheet, setSheet] = useState(false)
  const nav = useNavigate()
  useEffect(() => { db.from('profiles').select('full_name').eq('id', session.user.id).maybeSingle().then(({ data }) => setProfile(data)) }, [session.user.id])
  async function out() { await db.auth.signOut(); nav('/investluck/login') }
  const go = (to) => { setSheet(false); nav(to) }
  const more = [
    ['/investluck/profile', 'My profile', User],
    ['/investluck/verification', 'Identity verification', Fingerprint],
    ['/investluck/withdrawals', 'Withdrawals', CreditCard],
    ['/investluck/statements', 'Statements', ScrollText],
    ['/investluck/notifications', 'Notifications', Bell],
  ]
  return (
    <div className="ilm ilm-shell">
      <header className="ilm-top">
        <img src="/investluck/InvestLuck_horizontal_colour.svg" alt="InvestLuck" />
        <button className="ilm-avatar" aria-label="Menu" onClick={() => setSheet(true)}>{initials(profile?.full_name || session.user.email)}</button>
      </header>
      <main className="ilm-content il-content">{children}</main>
      <nav className="ilm-tabs" aria-label="Main">
        <NavLink end to="/investluck"><Home size={22} /><span>Home</span></NavLink>
        <NavLink to="/investluck/invest"><TrendingUp size={22} /><span>Invest</span></NavLink>
        <NavLink to="/investluck/funding" className="ilm-fab"><i><Plus size={26} /></i><span>Add money</span></NavLink>
        <NavLink to="/investluck/documents"><FileText size={22} /><span>Documents</span></NavLink>
        <button type="button" onClick={() => setSheet(true)} className={sheet ? 'active' : ''}><User size={22} /><span>More</span></button>
      </nav>
      {sheet && (
        <div className="ilm-sheet-bg" onClick={() => setSheet(false)}>
          <div className="ilm-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="More">
            <div className="ilm-sheet-head">
              <div className="ilm-avatar big">{initials(profile?.full_name || session.user.email)}</div>
              <div><b>{profile?.full_name || 'Investor'}</b><small>{session.user.email}</small></div>
              <button aria-label="Close" onClick={() => setSheet(false)}><X size={20} /></button>
            </div>
            {more.map(([to, label, I]) => <button key={to} className="ilm-row" onClick={() => go(to)}><I size={19} /><span>{label}</span><ChevronRight size={18} /></button>)}
            <button className="ilm-row danger" onClick={out}><LogOut size={19} /><span>Sign out</span></button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------- Home ---------- */
export function MobileHome({ session }) {
  const [profile, setProfile] = useState(null), [kyc, setKyc] = useState('not_started'), [products, setProducts] = useState([])
  const [accounts, setAccounts] = useState([]), [invs, setInvs] = useState([]), [pays, setPays] = useState([]), [sum, setSum] = useState(null), [funding, setFunding] = useState([]), [loaded, setLoaded] = useState(false)
  useEffect(() => {
    (async () => {
      const [p, k, pr, a, f, iv, py] = await Promise.all([
        db.from('profiles').select('full_name').eq('id', session.user.id).maybeSingle(),
        db.from('kyc_submissions').select('status').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(1),
        db.from('investment_products').select('id,name,description,currency,minimum_amount_minor,term_days').eq('is_published', true),
        db.from('investor_accounts').select('id,account_reference,currency').eq('user_id', session.user.id),
        db.from('funding_transactions').select('id,amount_minor,currency,status,created_at').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(5),
        db.from('investments').select('id,amount_minor,currency,status,started_at,matures_at,product_id').eq('user_id', session.user.id).eq('status', 'active'),
        db.from('investment_payouts').select('id,investment_id,kind,period_no,due_date,amount_minor,currency,status').eq('user_id', session.user.id),
      ])
      setProfile(p.data); setKyc(k.data?.[0]?.status || 'not_started'); setProducts(pr.data || []); setAccounts(a.data || []); setFunding(f.data || []); setInvs(iv.data || []); setPays(py.data || []); setLoaded(true)
      if (a.data?.[0]) { const { data } = await db.rpc('investluck_wallet_summary', { p_account: a.data[0].id }); setSum(data) }
    })()
  }, [session.user.id])

  const first = profile?.full_name ? profile.full_name.split(' ')[0] : ''
  const acct = accounts[0]
  const kycText = kyc === 'verified' ? ['Identity verified', 'You are all set to invest.', 'ok'] : kyc === 'pending' ? ['Verification in review', 'We will let you know once it is checked.', 'wait'] : ['Verify your identity', 'Required before you can invest.', 'todo']

  return (
    <>
      <p className="ilm-hello">Hello{first ? ', ' + first : ''} 👋</p>
      <section className="ilm-hero">
        <small>Wallet balance</small>
        <strong>{!loaded ? '…' : acct ? (sum ? fmt(sum.wallet_minor, acct.currency) : '…') : fmt(0, 'NGN')}</strong>
        <span>{acct ? 'Invested: ' + (sum ? fmt(sum.invested_minor, acct.currency) : '…') + '  ·  ' + acct.account_reference : 'No account yet'}</span>
        <div className="ilm-hero-actions">
          <Link to="/investluck/funding"><Plus size={18} /> Add money</Link>
          <Link to="/investluck/invest"><TrendingUp size={18} /> Invest</Link>
        </div>
      </section>

      {!!invs.length && (() => {
        const gs = invs.map((i) => growthOf(i, pays)), cur = invs[0].currency
        const inv = invs.reduce((a, i) => a + Number(i.amount_minor), 0), earned = gs.reduce((a, g) => a + g.paid, 0), acc = gs.reduce((a, g) => a + g.accrued, 0)
        const nexts = gs.map((g) => g.next).filter(Boolean).sort((a, b) => new Date(a.due_date) - new Date(b.due_date))
        return (
          <Link to="/investluck/invest" className="ilm-growth">
            <div className="ilm-growth-h"><b>Your investments are growing</b><ChevronRight size={18} /></div>
            <div className="ilm-grid2">
              <div><small>Invested</small><b>{fmt(inv, cur)}</b></div>
              <div><small>Returns paid</small><b>{fmt(earned, cur)}</b></div>
              <div><small>Growing this month</small><b>{fmt(acc, cur)}</b></div>
              <div><small>Withdrawable now</small><b>{sum ? fmt(sum.available_minor, cur) : '…'}</b></div>
            </div>
            {nexts[0] && <div className="ilm-next"><Clock size={16} /> Next payment <b>{fmt(nexts[0].amount_minor, cur)}</b> on {fdate(nexts[0].due_date)}</div>}
          </Link>
        )
      })()}

      <Link to="/investluck/verification" className={'ilm-kyc ' + kycText[2]}>
        <Fingerprint size={22} />
        <div><b>{kycText[0]}</b><small>{kycText[1]}</small></div>
        <ChevronRight size={18} />
      </Link>

      <div className="ilm-h"><h2>Opportunities</h2></div>
      {loaded && !products.length && <p className="ilm-empty">No opportunities are open right now.</p>}
      <div className="ilm-cards">
        {products.map((p) => (
          <Link key={p.id} to={'/investluck/invest/' + p.id} className="ilm-product">
            <div className="ilm-product-top"><span className="ilm-badge">{p.term_days} days</span><TrendingUp size={18} /></div>
            <b>{p.name}</b>
            <p>{p.description}</p>
            <div className="ilm-product-foot"><small>From</small><strong>{fmt(p.minimum_amount_minor, p.currency)}</strong></div>
          </Link>
        ))}
      </div>

      <div className="ilm-h"><h2>Recent activity</h2></div>
      {loaded && !funding.length && <p className="ilm-empty">Your deposits will show here.</p>}
      <div className="ilm-list">
        {funding.map((d) => (
          <div key={d.id} className="ilm-tx">
            <i><ArrowDownLeft size={18} /></i>
            <div><b>Deposit</b><small>{new Date(d.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}</small></div>
            <div className="ilm-tx-r"><b>{fmt(d.amount_minor, d.currency)}</b><small className={'st ' + d.status}>{d.status}</small></div>
          </div>
        ))}
      </div>
    </>
  )
}

/* ---------- Public page opened by the payment provider; hands the user back to the app ---------- */
export function ReturnPage() {
  const q = new URLSearchParams(window.location.search)
  const ref = q.get('reference') || q.get('trxref') || ''
  const deep = `investluck://funding?deposit=return&reference=${encodeURIComponent(ref)}`
  useEffect(() => { if (ref) window.location.href = deep }, [deep, ref])
  return (
    <div className="ilm ilm-return">
      <img src="/investluck/InvestLuck_icon_colour.svg" alt="InvestLuck" />
      <h1>Payment received</h1>
      <p>Opening the InvestLuck app so we can confirm it…</p>
      <a className="ilm-btn" href={deep}>Open InvestLuck</a>
      <small>If the app does not open, open it yourself. Your balance updates once the payment is confirmed.</small>
    </div>
  )
}

/* ---------- shared bits ---------- */
function useWallet(session) {
  const [acct, setAcct] = useState(null), [sum, setSum] = useState(null), [kyc, setKyc] = useState('not_started'), [ready, setReady] = useState(false)
  const reload = async () => {
    const [{ data: a }, { data: k }] = await Promise.all([
      db.from('investor_accounts').select('id,currency,account_reference').eq('user_id', session.user.id).order('created_at').limit(1),
      db.from('kyc_submissions').select('status').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(1)])
    setAcct(a?.[0] || null); setKyc(k?.[0]?.status || 'not_started')
    if (a?.[0]) { const { data } = await db.rpc('investluck_wallet_summary', { p_account: a[0].id }); setSum(data) }
    setReady(true)
  }
  useEffect(() => { reload() }, [session.user.id])
  return { acct, sum, kyc, ready, reload }
}
const rateText = (p) => p.indicative_rate != null ? `${Number(p.indicative_rate)}% a year${p.rate_type === 'fixed' ? '' : ' (target)'}` : 'Not stated'
const fdate = (d) => d ? new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'
const termText = (days) => !days ? 'As stated' : days >= 60 ? `${Math.round(days / 30.4)} months` : `${days} days`

function WalletStrip({ w }) {
  if (!w.acct) return null
  return (
    <div className="ilm-strip">
      <div><small>Wallet</small><b>{w.sum ? fmt(w.sum.available_minor, w.acct.currency) : '…'}</b></div>
      <div><small>Invested</small><b>{w.sum ? fmt(w.sum.invested_minor, w.acct.currency) : '…'}</b></div>
      <Link to="/investluck/funding"><Plus size={16} /> Add</Link>
    </div>
  )
}


/* growth maths: monthly returns are targets; accrual is the pro-rata part of the next payment */
function growthOf(inv, pays) {
  const mine = (pays || []).filter((p) => p.investment_id === inv.id && p.kind === 'return').sort((a, b) => a.period_no - b.period_no)
  const paidRows = mine.filter((p) => p.status === 'paid'), next = mine.find((p) => p.status === 'scheduled')
  const paid = paidRows.reduce((a, p) => a + Number(p.amount_minor), 0)
  let accrued = 0
  if (next && inv.status === 'active') {
    const start = new Date(paidRows.length ? paidRows[paidRows.length - 1].due_date : inv.started_at).getTime(), end = new Date(next.due_date).getTime()
    const frac = Math.max(0, Math.min(1, (Date.now() - start) / Math.max(1, end - start)))
    accrued = Math.round(Number(next.amount_minor) * frac)
  }
  const total = mine.reduce((a, p) => a + Number(p.amount_minor), 0)
  const elapsed = inv.matures_at ? Math.max(0, Math.min(1, (Date.now() - new Date(inv.started_at).getTime()) / (new Date(inv.matures_at).getTime() - new Date(inv.started_at).getTime()))) : 0
  return { mine, paid, accrued, next, total, elapsed }
}

function InvestmentCard({ inv, pays, name }) {
  const g = growthOf(inv, pays)
  return (
    <Link to={'/investluck/invest/my/' + inv.id} className="ilm-inv" style={{ textDecoration: 'none', color: 'inherit' }}>
      <div className="ilm-inv-top"><div><b>{name}</b><small>Started {fdate(inv.started_at)} · matures {fdate(inv.matures_at)}</small></div><span className={'ilm-badge ' + (inv.status !== 'active' ? 'grey' : '')}>{inv.status}</span></div>
      <div className="ilm-bar"><i style={{ width: Math.round(g.elapsed * 100) + '%' }} /></div>
      <div className="ilm-grid2">
        <div><small>Invested</small><b>{fmt(inv.amount_minor, inv.currency)}</b></div>
        <div><small>Earned so far</small><b>{fmt(g.paid + g.accrued, inv.currency)}</b></div>
      </div>
      {g.next && <div className="ilm-next"><Clock size={16} /> Next payment <b>{fmt(g.next.amount_minor, inv.currency)}</b> on {fdate(g.next.due_date)}</div>}
      <span className="ilm-cta" style={{ background: '#eef2f6', color: '#09245F' }}>See projection and details</span>
    </Link>
  )
}

/* ---------- Invest tab: products + my investments ---------- */
export function MobileInvest({ session }) {
  const w = useWallet(session)
  const [tab, setTab] = useState('products'), [products, setProducts] = useState([]), [mine, setMine] = useState([]), [pays, setPays] = useState([]), [done, setDone] = useState(false)
  useEffect(() => {
    (async () => {
      const [p, m, py] = await Promise.all([
        db.from('investment_products').select('id,name,description,currency,minimum_amount_minor,maximum_amount_minor,term_days,indicative_rate,rate_type,accepts_applications').eq('is_published', true),
        db.from('investments').select('id,amount_minor,currency,status,started_at,matures_at,product_id').eq('user_id', session.user.id).order('started_at', { ascending: false }),
        db.from('investment_payouts').select('id,investment_id,kind,period_no,due_date,amount_minor,currency,status').eq('user_id', session.user.id)])
      setProducts(p.data || []); setMine(m.data || []); setPays(py.data || []); setDone(true)
    })()
  }, [session.user.id])
  const name = (id) => products.find((x) => x.id === id)?.name || 'Investment'
  return (
    <>
      <h1 className="ilm-page">Invest</h1>
      <WalletStrip w={w} />
      <div className="ilm-seg slim">
        <button className={tab === 'products' ? 'on' : ''} onClick={() => setTab('products')}>Products</button>
        <button className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')}>My investments{mine.length ? ` (${mine.length})` : ''}</button>
      </div>
      {tab === 'products' && (
        <div className="ilm-cards">
          {done && !products.length && <p className="ilm-empty">No products are open right now. Please check back soon.</p>}
          {products.map((p) => (
            <Link key={p.id} to={'/investluck/invest/' + p.id} className="ilm-product">
              <div className="ilm-product-top"><span className="ilm-badge">{termText(p.term_days)}</span><ChevronRight size={18} /></div>
              <b>{p.name}</b>
              <p>{p.description}</p>
              <div className="ilm-facts"><div><small>Target return</small><b>{rateText(p)}</b></div><div><small>Minimum</small><b>{fmt(p.minimum_amount_minor, p.currency)}</b></div></div>
              <span className="ilm-cta">Read details and invest</span>
            </Link>
          ))}
        </div>
      )}
      {tab === 'mine' && (
        <div className="ilm-cards">
          {done && !mine.length && <p className="ilm-empty">You have no investments yet. Pick a product to start.</p>}
          {mine.map((i) => <InvestmentCard key={i.id} inv={i} pays={pays} name={name(i.product_id)} />)}
          {!!mine.length && <Link to="/investluck/documents" className="ilm-row" style={{ textDecoration: 'none', background: '#fff', borderRadius: 16, padding: 16 }}><FileText size={19} /><span>View my agreements</span><ChevronRight size={18} /></Link>}
        </div>
      )}
    </>
  )
}

/* ---------- Product page: details, agreement preview, invest ---------- */
export function MobileProduct({ session }) {
  const { id } = useParams(); const nav = useNavigate()
  const w = useWallet(session)
  const [p, setP] = useState(null), [missing, setMissing] = useState(false)
  const [amount, setAmount] = useState(''), [name, setName] = useState(''), [risk, setRisk] = useState(false), [agree, setAgree] = useState(false)
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [result, setResult] = useState(null)
  useEffect(() => {
    db.from('investment_products').select('*').eq('id', id).eq('is_published', true).maybeSingle().then(({ data }) => {
      if (!data) { setMissing(true); return }
      setP(data); setAmount(String(Number(data.minimum_amount_minor) / 100))
    })
  }, [id])
  if (missing) return <p className="ilm-empty">This product is not available.</p>
  if (!p) return <p className="ilm-empty">Loading…</p>

  const minor = Math.round(Number(amount) * 100)
  const avail = w.sum ? Number(w.sum.available_minor) : 0
  const inRange = Number.isInteger(minor) && minor >= Number(p.minimum_amount_minor) && (p.maximum_amount_minor == null || minor <= Number(p.maximum_amount_minor))
  const enough = minor <= avail
  const matures = p.term_days ? new Date(Date.now() + p.term_days * 86400000) : null
  const months = p.term_days ? Math.floor(p.term_days / 30) : 0
  const monthly = p.indicative_rate != null && inRange ? Math.round(minor * Number(p.indicative_rate) / 100 / 12) : 0
  const clauses = String(p.agreement_terms || '').split(/\n+/).map((x) => x.trim()).filter(Boolean)
  const std = [
    p.indicative_rate != null ? `Target return. ${Number(p.indicative_rate)}% a year is a ${p.rate_type === 'fixed' ? 'contracted' : 'target'} rate. Unless the product terms say otherwise, returns are not guaranteed and your capital is at risk.` : 'Returns are not guaranteed and your capital is at risk.',
    "Payments and withdrawals follow the product terms and the Company's withdrawal review process, and are paid to a bank account in your own name.",
    `Further conditions are in the product terms (version ${p.terms_version}), which form part of this agreement.`]
  const shown = clauses.length ? clauses : std
  const ready = w.kyc === 'verified' && w.acct && inRange && enough && risk && agree && name.trim().length > 3

  async function invest() {
    setBusy(true); setMsg('')
    const { data, error } = await db.rpc('investluck_invest', { p_account: w.acct.id, p_product: p.id, p_amount_minor: minor, p_accept_risk: risk })
    if (error) { setBusy(false); setMsg(error.message); return }
    let signed = false, note = ''
    try {
      await syncDocuments()
      const { data: doc } = await db.from('documents').select('id').eq('application_id', data.application_id).maybeSingle()
      if (doc) {
        const { error: ae } = await db.rpc('investluck_accept_agreement', { p_document_id: doc.id, p_typed_name: name.trim() })
        if (ae) note = ae.message; else { signed = true; await syncDocuments() }
      }
    } catch (e) { note = e.message }
    setBusy(false); setResult({ signed, note }); w.reload()
  }

  if (result) {
    return (
      <div className="ilm-done">
        <i><Check size={34} /></i>
        <h1>You are invested</h1>
        <p>{fmt(minor, p.currency)} is now invested in <b>{p.name}</b>.{matures ? ` It matures on ${fdate(matures)}.` : ''}</p>
        {result.signed ? <p>Your agreement is signed and saved in Documents.</p> : <p className="ilm-msg bad">Your investment started, but the agreement still needs your signature{result.note ? ` (${result.note})` : ''}. Open Documents to sign it.</p>}
        <Link className="ilm-btn" to="/investluck/documents">View my agreement</Link>
        <Link className="ilm-link" to="/investluck/invest">Back to Invest</Link>
      </div>
    )
  }

  return (
    <>
      <Link to="/investluck/invest" className="ilm-back">← Back</Link>
      <section className="ilm-phead">
        <span className="ilm-badge">{termText(p.term_days)}</span>
        <h1>{p.name}</h1>
        <p>{p.description}</p>
      </section>
      <div className="ilm-grid">
        <div><small>Target return</small><b>{rateText(p)}</b></div>
        <div><small>Term</small><b>{termText(p.term_days)}</b></div>
        <div><small>Minimum</small><b>{fmt(p.minimum_amount_minor, p.currency)}</b></div>
        <div><small>Maximum</small><b>{p.maximum_amount_minor == null ? 'No limit' : fmt(p.maximum_amount_minor, p.currency)}</b></div>
        <div className="wide"><small>If you invest today, it matures on</small><b>{matures ? fdate(matures) : 'As stated in the terms'}</b></div>
      </div>

      {monthly > 0 && months > 0 && (
        <div className="ilm-expect">
          <small>Expected monthly payment</small>
          <strong>{fmt(monthly, p.currency)}</strong>
          <span>for {months} months, paid into your wallet. Total expected return {fmt(monthly * months, p.currency)}. Your {fmt(minor, p.currency)} comes back at maturity.</span>
          <em>{p.rate_type === 'fixed' ? 'Fixed rate per the product terms.' : 'This is a target, not a guarantee.'}</em>
        </div>
      )}

      <button type="button" className="ilm-acc" onClick={() => setOpen(!open)}><ScrollText size={19} /><span>Read the agreement</span><ChevronRight size={18} style={{ transform: open ? 'rotate(90deg)' : 'none' }} /></button>
      {open && (
        <div className="ilm-agr">
          <ol>
            <li>Parties. This agreement is between the Company and you, the investor.</li>
            <li>Investment. You invest the amount you choose in {p.name} for {p.term_days ? p.term_days + ' days' : 'the stated period'}, starting when you confirm.</li>
            {shown.map((c, i) => <li key={i}>{c}</li>)}
            <li>Identity and compliance. You confirm your information is true and agree to identity checks and record keeping required by law.</li>
            <li>Electronic acceptance. You accept by typing your full legal name. The name, time and network address are recorded.</li>
          </ol>
          <div className="ilm-risk"><b>Risk warning</b><p>{p.risk_disclosure}</p></div>
          <small>You will receive the signed PDF agreement, with a QR code to check it is genuine, in Documents.</small>
        </div>
      )}

      <section className="ilm-box">
        <h2>Your investment</h2>
        <WalletStrip w={w} />
        {w.ready && w.kyc !== 'verified' && <Link to="/investluck/verification" className="ilm-msg bad" style={{ display: 'block' }}>Verify your identity first. Tap here to start.</Link>}
        {w.ready && !w.acct && <Link to="/investluck/funding" className="ilm-msg bad" style={{ display: 'block' }}>Open your wallet first. Tap here.</Link>}
        <label>Amount ({p.currency})<input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} /></label>
        {amount && !inRange && <p className="ilm-msg bad">Amount must be between {fmt(p.minimum_amount_minor, p.currency)} and {p.maximum_amount_minor == null ? 'no limit' : fmt(p.maximum_amount_minor, p.currency)}.</p>}
        {amount && inRange && !enough && w.acct && <p className="ilm-msg bad">Your wallet has {fmt(avail, p.currency)}. <Link to="/investluck/funding" style={{ fontWeight: 800 }}>Add money</Link></p>}
        <label className="ilm-check"><input type="checkbox" checked={risk} onChange={(e) => setRisk(e.target.checked)} /><span>I have read the risk warning. I understand returns are not guaranteed and I could lose money.</span></label>
        <label className="ilm-check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>I have read and accept the agreement for this product.</span></label>
        <label>Type your full legal name to sign<input value={name} onChange={(e) => setName(e.target.value)} placeholder="As on your ID" autoComplete="name" /></label>
        {msg && <p className="ilm-msg bad">{msg}</p>}
        <button className="ilm-btn" disabled={!ready || busy} onClick={invest}>{busy ? 'Please wait…' : `Invest ${inRange ? fmt(minor, p.currency) : ''} now`}</button>
      </section>
    </>
  )
}

/* ---------- Withdrawals ---------- */
export function MobileWithdraw({ session }) {
  const w = useWallet(session)
  const [rows, setRows] = useState([]), [amount, setAmount] = useState(''), [bank, setBank] = useState(''), [num, setNum] = useState(''), [holder, setHolder] = useState('')
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [ok, setOk] = useState(false)
  const load = async () => { const { data } = await db.from('withdrawal_requests').select('id,amount_minor,currency,status,requested_at,rejection_reason').eq('user_id', session.user.id).order('requested_at', { ascending: false }); setRows(data || []) }
  useEffect(() => { load() }, [session.user.id])
  const minor = Math.round(Number(amount) * 100)
  const avail = w.sum ? Number(w.sum.available_minor) : 0
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg(''); setOk(false)
    const { error } = await db.rpc('investluck_request_withdrawal', { p_account: w.acct.id, p_amount_minor: minor, p_destination: { bank_name: bank.trim(), account_number: num.trim(), account_name: holder.trim() } })
    setBusy(false)
    if (error) { setMsg(error.message); return }
    setOk(true); setMsg('Withdrawal requested. We will review it and pay it to your bank account.'); setAmount(''); load(); w.reload()
  }
  async function cancel(id) { const { error } = await db.rpc('investluck_cancel_withdrawal', { p_id: id }); if (error) setMsg(error.message); else { load(); w.reload() } }
  const label = { requested: 'Requested', under_review: 'In review', approved: 'Approved', processing: 'Processing', paid: 'Paid', rejected: 'Rejected', cancelled: 'Cancelled' }
  return (
    <>
      <h1 className="ilm-page">Withdraw</h1>
      <section className="ilm-hero small">
        <small>Available to withdraw</small>
        <strong>{w.sum ? fmt(w.sum.available_minor, w.acct.currency) : '…'}</strong>
        <span>Money inside an active investment cannot be withdrawn until it matures.</span>
      </section>
      {w.ready && w.kyc !== 'verified' && <Link to="/investluck/verification" className="ilm-msg bad" style={{ display: 'block', marginTop: 12 }}>Verify your identity before withdrawing. Tap here.</Link>}
      {w.acct && (
        <form className="ilm-box" onSubmit={submit}>
          <label>Amount ({w.acct.currency})<input required inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} /></label>
          <label>Bank name<input required value={bank} onChange={(e) => setBank(e.target.value)} placeholder="e.g. GTBank" /></label>
          <label>Account number<input required inputMode="numeric" pattern="[0-9]{10}" maxLength={10} value={num} onChange={(e) => setNum(e.target.value.replace(/\D/g, ''))} placeholder="10 digits" /></label>
          <label>Account name<input required value={holder} onChange={(e) => setHolder(e.target.value)} placeholder="Must match your ID name" /></label>
          {amount && minor > avail && <p className="ilm-msg bad">That is more than your available balance.</p>}
          {msg && <p className={'ilm-msg ' + (ok ? 'ok' : 'bad')}>{msg}</p>}
          <button className="ilm-btn" disabled={busy || w.kyc !== 'verified' || !(minor > 0) || minor > avail}>{busy ? 'Please wait…' : 'Request withdrawal'}</button>
          <small className="ilm-fine" style={{ margin: 0 }}><Landmark size={14} /> Payouts go only to a bank account in your own name.</small>
        </form>
      )}
      <div className="ilm-h"><h2>Your requests</h2></div>
      {!rows.length && <p className="ilm-empty">No withdrawal requests yet.</p>}
      <div className="ilm-list">
        {rows.map((r) => (
          <div key={r.id} className="ilm-tx">
            <i><Clock size={18} /></i>
            <div><b>{fmt(r.amount_minor, r.currency)}</b><small>{fdate(r.requested_at)}{r.rejection_reason ? ' · ' + r.rejection_reason : ''}</small></div>
            <div className="ilm-tx-r"><small className={'st ' + (r.status === 'paid' ? 'confirmed' : r.status === 'rejected' ? 'failed' : 'pending')}>{label[r.status] || r.status}</small>{r.status === 'requested' && <button className="ilm-link" onClick={() => cancel(r.id)}>Cancel</button>}</div>
          </div>
        ))}
      </div>
    </>
  )
}

/* ---------- One investment: projection, earnings, payments, close ---------- */
export function MobileInvestment({ session }) {
  const { id } = useParams(); const nav = useNavigate()
  const [inv, setInv] = useState(null), [prod, setProd] = useState(null), [pays, setPays] = useState([]), [req, setReq] = useState(null), [doc, setDoc] = useState(null)
  const [confirm, setConfirm] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState('')
  const load = async () => {
    const { data: i } = await db.from('investments').select('*').eq('id', id).eq('user_id', session.user.id).maybeSingle()
    setInv(i)
    if (!i) return
    const [{ data: p }, { data: py }, { data: r }, { data: d }] = await Promise.all([
      db.from('investment_products').select('name,indicative_rate,rate_type,term_days,risk_disclosure').eq('id', i.product_id).maybeSingle(),
      db.from('investment_payouts').select('id,investment_id,kind,period_no,due_date,amount_minor,currency,status,paid_at').eq('investment_id', id),
      db.from('investment_closure_requests').select('id,status,requested_at,note').eq('investment_id', id).order('requested_at', { ascending: false }).limit(1),
      db.from('documents').select('id,reference,status').eq('application_id', i.application_id).maybeSingle()])
    setProd(p); setPays(py || []); setReq(r?.[0] || null); setDoc(d)
  }
  useEffect(() => { load() }, [id])
  if (inv === null && !prod) return <p className="ilm-empty">Loading…</p>
  if (!inv) return <p className="ilm-empty">Investment not found.</p>

  const g = growthOf(inv, pays), cur = inv.currency, P = Number(inv.amount_minor)
  const projected = g.total, earned = g.paid + g.accrued
  const pct = projected ? Math.min(100, Math.round((earned / projected) * 100)) : 0
  const maxBar = Math.max(1, ...g.mine.map((p) => Number(p.amount_minor)))
  const active = inv.status === 'active', pending = req?.status === 'requested'
  const label = { active: 'Active', matured: 'Matured', closed: 'Closed early', cancelled: 'Cancelled' }

  async function close() {
    setBusy(true); setMsg('')
    const { error } = await db.rpc('investluck_request_closure', { p_investment: inv.id })
    setBusy(false); setConfirm(false)
    if (error) setMsg(error.message); else { setMsg('Closure requested. We will review it and tell you the result.'); load() }
  }
  async function cancelReq() { const { error } = await db.rpc('investluck_cancel_closure', { p_id: req.id }); if (error) setMsg(error.message); else { setMsg('Request cancelled.'); load() } }

  return (
    <>
      <Link to="/investluck/invest" className="ilm-back">← My investments</Link>
      <section className="ilm-phead">
        <span className="ilm-badge">{label[inv.status] || inv.status}</span>
        <h1>{prod?.name || 'Investment'}</h1>
        <p>Invested {fmt(P, cur)} on {fdate(inv.started_at)}. Matures {fdate(inv.matures_at)}.</p>
        <div className="ilm-bar light"><i style={{ width: Math.round(g.elapsed * 100) + '%' }} /></div>
        <small style={{ color: '#9fb3dc' }}>{Math.round(g.elapsed * 100)}% of the term has passed</small>
      </section>

      <h2 className="ilm-sec">Projection</h2>
      <div className="ilm-grid2 big">
        <div><small>Expected monthly payment</small><b>{g.mine[0] ? fmt(g.mine[0].amount_minor, cur) : '-'}</b></div>
        <div><small>Expected total return</small><b>{fmt(projected, cur)}</b></div>
        <div><small>Capital returned at maturity</small><b>{fmt(P, cur)}</b></div>
        <div><small>Expected value at maturity</small><b>{fmt(P + projected, cur)}</b></div>
      </div>
      {!!g.mine.length && (
        <div className="ilm-chart" aria-label="Monthly returns">
          {g.mine.map((p) => <i key={p.id} title={'Month ' + p.period_no} className={p.status === 'paid' ? 'paid' : ''} style={{ height: 8 + (Number(p.amount_minor) / maxBar) * 42 }} />)}
        </div>
      )}
      <small className="ilm-note">{prod?.rate_type === 'fixed' ? 'Fixed rate per the product terms.' : 'Returns are a target, not a guarantee, and capital is at risk.'} Dark bars are already paid.</small>

      <h2 className="ilm-sec">Earned so far</h2>
      <div className="ilm-grid2 big">
        <div><small>Paid to your wallet</small><b>{fmt(g.paid, cur)}</b></div>
        <div><small>Growing this month</small><b>{fmt(g.accrued, cur)}</b></div>
        <div className="wide"><small>Earned to date ({pct}% of expected total)</small><b>{fmt(earned, cur)}</b><div className="ilm-bar"><i style={{ width: pct + '%' }} /></div></div>
      </div>
      {g.next && <div className="ilm-next"><Clock size={16} /> Next payment <b>{fmt(g.next.amount_minor, cur)}</b> on {fdate(g.next.due_date)}</div>}

      <h2 className="ilm-sec">Payments</h2>
      <div className="ilm-list">
        {g.mine.map((p) => {
          const due = p.status === 'scheduled' && new Date(p.due_date) <= new Date()
          return <div key={p.id} className="ilm-pay"><div><b>Month {p.period_no}</b><small>{p.status === 'paid' ? 'Paid ' + fdate(p.paid_at) : 'Due ' + fdate(p.due_date)}</small></div><b>{fmt(p.amount_minor, p.currency)}</b><em className={p.status === 'paid' ? 'paid' : due ? 'due' : p.status === 'cancelled' ? 'x' : ''}>{p.status === 'paid' ? 'Paid' : due ? 'Awaiting approval' : p.status === 'cancelled' ? 'Cancelled' : 'Upcoming'}</em></div>
        })}
        {!g.mine.length && <p className="ilm-empty" style={{ margin: 14 }}>This product pays at maturity.</p>}
      </div>

      {doc && <Link to="/investluck/documents" className="ilm-acc" style={{ textDecoration: 'none', marginTop: 12 }}><FileText size={19} /><span>My agreement ({doc.reference})</span><ChevronRight size={18} /></Link>}

      {msg && <p className="ilm-msg ok" style={{ marginTop: 12 }}>{msg}</p>}
      {active && !pending && <button className="ilm-btn danger" style={{ marginTop: 16 }} onClick={() => setConfirm(true)}>Close this investment</button>}
      {pending && <div className="ilm-box"><b>Closure requested</b><p style={{ margin: 0, color: 'var(--mute)', fontSize: 14 }}>Waiting for review. Your investment keeps running until it is approved.</p><button className="ilm-link" onClick={cancelReq}>Cancel the request</button></div>}
      {req?.status === 'rejected' && <p className="ilm-msg bad" style={{ marginTop: 12 }}>Your last closure request was declined{req.note ? ': ' + req.note : '.'}</p>}

      {confirm && (
        <div className="ilm-sheet-bg" onClick={() => setConfirm(false)}>
          <div className="ilm-sheet" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ font: '800 20px Manrope', margin: '6px 0 10px' }}>Close this investment early?</h2>
            <p style={{ color: '#33425a', lineHeight: 1.5, fontSize: 14.5 }}>Closing early stops all future monthly payments. After review, your capital of {fmt(P, cur)} is returned to your wallet, less any early-exit fee set in the product terms. The part of this month's return that is still growing is not paid.</p>
            <button className="ilm-btn danger" disabled={busy} onClick={close}>{busy ? 'Please wait…' : 'Yes, request closure'}</button>
            <button className="ilm-link" style={{ width: '100%', marginTop: 8 }} onClick={() => setConfirm(false)}>Keep investing</button>
          </div>
        </div>
      )}
    </>
  )
}
