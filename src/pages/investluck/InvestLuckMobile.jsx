import { useEffect, useState } from 'react'
import { NavLink, useNavigate, Link } from 'react-router-dom'
import { Bell, ChevronRight, Eye, EyeOff, FileText, Fingerprint, Home, LogOut, Plus, ShieldCheck, TrendingUp, User, Wallet, X, CreditCard, ScrollText, ArrowDownLeft } from 'lucide-react'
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
        <NavLink to="/investluck/portfolio"><TrendingUp size={22} /><span>Invest</span></NavLink>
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
  const [accounts, setAccounts] = useState([]), [balances, setBalances] = useState({}), [funding, setFunding] = useState([]), [loaded, setLoaded] = useState(false)
  useEffect(() => {
    (async () => {
      const [p, k, pr, a, f] = await Promise.all([
        db.from('profiles').select('full_name').eq('id', session.user.id).maybeSingle(),
        db.from('kyc_submissions').select('status').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(1),
        db.from('investment_products').select('id,name,description,currency,minimum_amount_minor,term_days').eq('is_published', true),
        db.from('investor_accounts').select('id,account_reference,currency').eq('user_id', session.user.id),
        db.from('funding_transactions').select('id,amount_minor,currency,status,created_at').eq('user_id', session.user.id).order('created_at', { ascending: false }).limit(5),
      ])
      setProfile(p.data); setKyc(k.data?.[0]?.status || 'not_started'); setProducts(pr.data || []); setAccounts(a.data || []); setFunding(f.data || []); setLoaded(true)
      const b = {}
      await Promise.all((a.data || []).map(async (x) => { const { data } = await db.rpc('investluck_account_balance', { p_account: x.id }); b[x.id] = data }))
      setBalances(b)
    })()
  }, [session.user.id])

  const first = profile?.full_name ? profile.full_name.split(' ')[0] : ''
  const acct = accounts[0]
  const bal = acct ? balances[acct.id] : null
  const kycText = kyc === 'verified' ? ['Identity verified', 'You are all set to invest.', 'ok'] : kyc === 'pending' ? ['Verification in review', 'We will let you know once it is checked.', 'wait'] : ['Verify your identity', 'Required before you can invest.', 'todo']

  return (
    <>
      <p className="ilm-hello">Hello{first ? ', ' + first : ''} 👋</p>
      <section className="ilm-hero">
        <small>Account balance</small>
        <strong>{!loaded ? '…' : acct ? (bal === null || bal === undefined ? '…' : fmt(bal, acct.currency)) : fmt(0, 'NGN')}</strong>
        <span>{acct ? acct.account_reference : 'No account yet'}</span>
        <div className="ilm-hero-actions">
          <Link to="/investluck/funding"><Plus size={18} /> Add money</Link>
          <Link to="/investluck/documents"><FileText size={18} /> Documents</Link>
        </div>
      </section>

      <Link to="/investluck/verification" className={'ilm-kyc ' + kycText[2]}>
        <Fingerprint size={22} />
        <div><b>{kycText[0]}</b><small>{kycText[1]}</small></div>
        <ChevronRight size={18} />
      </Link>

      <div className="ilm-h"><h2>Opportunities</h2></div>
      {loaded && !products.length && <p className="ilm-empty">No opportunities are open right now.</p>}
      <div className="ilm-cards">
        {products.map((p) => (
          <article key={p.id} className="ilm-product">
            <div className="ilm-product-top"><span className="ilm-badge">{p.term_days} days</span><TrendingUp size={18} /></div>
            <b>{p.name}</b>
            <p>{p.description}</p>
            <div className="ilm-product-foot"><small>From</small><strong>{fmt(p.minimum_amount_minor, p.currency)}</strong></div>
          </article>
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
