import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUpRight, Menu, X, ShieldCheck, Wallet,
  TrendingUp, Landmark, Sprout, BriefcaseBusiness, CheckCircle2,
  ChevronDown, CircleHelp, LockKeyhole, BadgeCheck, MoveRight,
} from 'lucide-react'
import './Landing.css'

const services = [
  { icon: Wallet, number: '01', title: 'Get access to credit', label: 'FTI LOAN', copy: 'Financing designed to help individuals and businesses move forward. Explore loan options and a clear application process.', link: '/register', action: 'Explore borrowing', tone: 'mint' },
  { icon: TrendingUp, number: '02', title: 'Put your money to work', label: 'INVESTLUCK', copy: 'Explore structured savings and investment opportunities with transparent terms, clear timelines and ongoing visibility.', link: '#investlock', action: 'Explore investing', tone: 'gold' },
]

const steps = [
  ['Choose your path', 'Tell us what you want to achieve: access financing or explore an investment.'],
  ['Review the details', 'Understand the requirements, terms, timelines and relevant risks before proceeding.'],
  ['Move forward with clarity', 'Complete the relevant process and keep track of your account through the appropriate service.'],
]

const faqs = [
  ['Are FTI Loan and InvestLuck the same company?', 'They are two services within the same financial platform. FTI Loan focuses on lending, while InvestLuck focuses on savings and investments.'],
  ['Can I use both services?', 'Yes. You can explore either service based on your needs. Each service has its own onboarding and account processes.'],
  ['How do I apply for a loan?', 'Choose FTI Loan and follow the application process. Eligibility, required information and loan terms will be shown during the application.'],
  ['How do InvestLuck investments work?', 'Investment products will display their applicable terms, duration, payment schedule, fees and risks before you commit. Availability is subject to the relevant approvals.'],
  ['Are investment returns guaranteed?', 'No investment should be treated as risk-free. Any projected or contractual return, where offered, will be clearly described in the applicable product documents and remains subject to its terms and risks.'],
]

function Brand({ light = false }) {
  return <a className={`fti-brand ${light ? 'is-light' : ''}`} href="#top" aria-label="FTI Financial home">
    <img className="fti-brand-logo" src="https://video.showmine.ng/i/b82ae0f06e-fti-logo.png" alt="FTI Financial logo" />
    <span className="fti-brand-word">FTI<span>FINANCIAL</span></span>
  </a>
}

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [openFaq, setOpenFaq] = useState(0)
  const closeMenu = () => setMenuOpen(false)

  return <div className="fti-site" id="top">
    <div className="fti-topline"><span>FINANCIAL SOLUTIONS BUILT AROUND YOUR NEXT MOVE</span><span className="fti-topline-right"><ShieldCheck size={13}/> Clear terms. Responsible finance.</span></div>
    <header className="fti-header">
      <div className="fti-nav-wrap">
        <Brand />
        <nav className={`fti-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
          <a href="#services" onClick={closeMenu}>Our services</a>
          <a href="#how-it-works" onClick={closeMenu}>How it works</a>
          <a href="#about" onClick={closeMenu}>About us</a>
          <a href="#faq" onClick={closeMenu}>FAQs</a>
          <div className="fti-mobile-actions"><Link to="/login" onClick={closeMenu}>Log in</Link><Link className="fti-button fti-button-dark" to="/register" onClick={closeMenu}>Get started <ArrowUpRight size={16}/></Link></div>
        </nav>
        <div className="fti-nav-actions"><Link className="fti-login" to="/login">Log in</Link><Link className="fti-button fti-button-dark" to="/register">Get started <ArrowUpRight size={16}/></Link></div>
        <button className="fti-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>{menuOpen ? <X/> : <Menu/>}</button>
      </div>
    </header>

    <main>
      <section className="fti-hero">
        <div className="fti-hero-grid">
          <div className="fti-hero-copy">
            <div className="fti-eyebrow"><span className="fti-eyebrow-dot"/> ONE PLATFORM. TWO WAYS FORWARD.</div>
            <h1>Make your next<br/><em>move count.</em></h1>
            <p className="fti-hero-lede">Whether you're looking for financing or ready to grow your money, find a clearer way forward with FTI Financial.</p>
            <div className="fti-hero-actions"><a className="fti-button fti-button-lime" href="#services">Explore your options <ArrowRight size={17}/></a><a className="fti-text-link" href="#how-it-works">See how it works <MoveRight size={17}/></a></div>
            <div className="fti-hero-proof"><div className="fti-proof-icon"><ShieldCheck size={17}/></div><span>Transparent information at every step</span><span className="fti-proof-divider"/> <span>Built for real financial goals</span></div>
          </div>
          <div className="fti-hero-art" aria-label="Illustration of financial growth">
            <div className="fti-orbit fti-orbit-one"/><div className="fti-orbit fti-orbit-two"/>
            <div className="fti-art-glow"/>
            <div className="fti-art-label label-top"><span className="label-dot"/> YOUR FINANCIAL JOURNEY</div>
            <div className="fti-growth-card">
              <div className="fti-growth-head"><span>YOUR NEXT CHAPTER</span><span className="fti-growth-icon"><TrendingUp size={18}/></span></div>
              <div className="fti-growth-title">Progress starts<br/>with a decision.</div>
              <div className="fti-growth-chart"><svg viewBox="0 0 420 150" role="img" aria-label="Abstract rising line illustration"><path d="M0 125 C45 120 53 92 95 103 S150 120 183 76 S244 95 278 58 S333 65 365 27 S398 31 420 8" fill="none" stroke="#B8E878" strokeWidth="4" strokeLinecap="round"/><path d="M0 125 C45 120 53 92 95 103 S150 120 183 76 S244 95 278 58 S333 65 365 27 S398 31 420 8 L420 150 L0 150Z" fill="url(#chartFill)" opacity=".16"/><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#B8E878"/><stop offset="1" stopColor="#B8E878" stopOpacity="0"/></linearGradient></defs></svg></div>
              <div className="fti-growth-foot"><span>PLAN WITH PURPOSE</span><span className="fti-growth-arrow"><ArrowUpRight size={17}/></span></div>
            </div>
            <div className="fti-float-card fti-float-loan"><span className="fti-float-icon"><Wallet size={17}/></span><span><b>FTI Loan</b><small>Access financing</small></span><ArrowUpRight size={15}/></div>
            <div className="fti-float-card fti-float-invest"><span className="fti-float-icon"><TrendingUp size={17}/></span><span><b>InvestLuck</b><small>Explore investments</small></span><ArrowUpRight size={15}/></div>
            <div className="fti-art-label label-bottom">A FINANCIAL PLATFORM FOR WHAT'S NEXT</div>
          </div>
        </div>
        <div className="fti-hero-bottom"><span>FINANCING</span><span className="fti-bottom-line"/><span>SAVINGS & INVESTMENTS</span><span className="fti-bottom-line"/><span>ONE CONNECTED EXPERIENCE</span></div>
      </section>

      <section className="fti-services section-pad" id="services">
        <div className="fti-section-head"><div><div className="fti-kicker">TWO SERVICES, ONE DESTINATION</div><h2>What brings you here?</h2></div><p>Start with what you need today. We're bringing borrowing and investing together in one place.</p></div>
        <div className="fti-service-grid">
          <article className="fti-service-card service-loan">
            <div className="fti-service-top"><span className="fti-service-number">01 / FINANCING</span><span className="fti-service-icon"><Wallet size={22}/></span></div>
            <div className="fti-service-content"><div className="fti-service-brand">FTI <b>LOAN</b></div><h3>When you need<br/>capital to move.</h3><p>Access a lending experience built to make the journey from application to repayment easier to understand.</p><Link to="/register" className="fti-card-link">Explore FTI Loan <ArrowUpRight size={18}/></Link></div>
            <div className="fti-service-watermark">01</div>
          </article>
          <article className="fti-service-card service-invest" id="investlock">
            <div className="fti-service-top"><span className="fti-service-number">02 / SAVINGS & INVESTMENTS</span><span className="fti-service-icon"><TrendingUp size={22}/></span></div>
            <div className="fti-service-content"><div className="fti-service-brand">INVEST<b>LOCK</b></div><h3>When you're ready<br/>to build for tomorrow.</h3><p>Discover savings and investment opportunities with product information and terms designed to help you make informed decisions.</p><a href="#contact" className="fti-card-link">Explore InvestLuck <ArrowUpRight size={18}/></a></div>
            <div className="fti-service-watermark">02</div>
          </article>
        </div>
        <div className="fti-services-note"><LockKeyhole size={16}/><span>Each service has its own account processes and product terms, while sharing the FTI Financial platform.</span></div>
      </section>

      <section className="fti-how section-pad" id="how-it-works">
        <div className="fti-how-intro"><div className="fti-kicker fti-kicker-light">A CLEARER WAY FORWARD</div><h2>Simple steps.<br/><em>Informed decisions.</em></h2><p>Good financial decisions start with understanding your options. We make the next step easier to find.</p><a className="fti-button fti-button-outline" href="#services">Choose a service <ArrowRight size={17}/></a></div>
        <div className="fti-steps">{steps.map((step, i) => <div className="fti-step" key={step[0]}><div className="fti-step-num">0{i+1}</div><div><h3>{step[0]}</h3><p>{step[1]}</p></div><ArrowUpRight className="fti-step-arrow" size={19}/></div>)}</div>
      </section>

      <section className="fti-about section-pad" id="about">
        <div className="fti-about-visual"><div className="fti-about-stamp"><Landmark size={25}/><span>ONE FINANCIAL<br/>PLATFORM</span></div><div className="fti-about-big">A better<br/><em>way to</em><br/>move forward.</div><div className="fti-about-caption">BORROW WITH PURPOSE. INVEST WITH CLARITY.</div></div>
        <div className="fti-about-copy"><div className="fti-kicker">ABOUT FTI FINANCIAL</div><h2>Different goals.<br/>One trusted starting point.</h2><p>FTI Financial brings two important parts of personal and business finance into one connected experience.</p><p>Through FTI Loan, customers can explore credit and financing. Through InvestLuck, customers can explore savings and investment opportunities. Each service is designed around clear information, responsible processes and informed choices.</p><div className="fti-values"><div><CheckCircle2 size={18}/><span><b>Clarity first</b><small>Understand the terms before you proceed.</small></span></div><div><CheckCircle2 size={18}/><span><b>Purpose-led services</b><small>Distinct products for distinct financial goals.</small></span></div><div><CheckCircle2 size={18}/><span><b>Responsible approach</b><small>Important information and risks are not hidden.</small></span></div></div></div>
      </section>

      <section className="fti-faq section-pad" id="faq">
        <div className="fti-faq-heading"><div className="fti-kicker">GOOD QUESTIONS</div><h2>Before you take<br/><em>the next step.</em></h2><p>Here are a few things people often want to know.</p><div className="fti-faq-icon"><CircleHelp size={35}/></div></div>
        <div className="fti-faq-list">{faqs.map(([q,a], i) => <div className={`fti-faq-item ${openFaq===i?'active':''}`} key={q}><button onClick={() => setOpenFaq(openFaq===i ? -1 : i)} aria-expanded={openFaq===i}><span>{q}</span><ChevronDown size={19}/></button>{openFaq===i && <p>{a}</p>}</div>)}</div>
      </section>

      <section className="fti-contact section-pad" id="contact"><div className="fti-contact-inner"><div><div className="fti-kicker fti-kicker-light">YOUR NEXT MOVE STARTS HERE</div><h2>Let's move your<br/><em>plans forward.</em></h2><p>Choose the service that fits your goal and take the next step with FTI Financial.</p></div><div className="fti-contact-actions"><Link to="/register" className="fti-button fti-button-lime">Get started <ArrowUpRight size={17}/></Link><a href="mailto:info@ftiloan.com" className="fti-contact-email">Have a question? Contact our team <ArrowUpRight size={15}/></a></div><div className="fti-contact-orbit"/></div></section>
    </main>

    <footer className="fti-footer"><div className="fti-footer-main"><div><Brand light/><p>One platform for financing,<br/>savings and investment.</p></div><div className="fti-footer-links"><div><b>Explore</b><a href="#services">FTI Loan</a><a href="#investlock">InvestLuck</a><a href="#how-it-works">How it works</a></div><div><b>Company</b><a href="#about">About us</a><a href="#faq">FAQs</a><a href="#contact">Contact</a></div><div><b>Account</b><Link to="/login">Log in</Link><Link to="/register">Get started</Link></div></div></div><div className="fti-footer-bottom"><span>© {new Date().getFullYear()} FTI Financial. All rights reserved.</span><span>Financial decisions should be made after reviewing the applicable terms and risks.</span></div></footer>
  </div>
}
