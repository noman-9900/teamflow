import { useState } from "react";
import "../landing.css";
import { Link } from "react-router-dom";
import {
  ArrowRight, BarChart3, Check, CheckCircle2, ChevronDown, CircleHelp,
  Layers3, Menu, MessageSquare, ShieldCheck, UsersRound, X, Zap,
} from "lucide-react";

const productLinks = [
  { icon: Layers3, title: "Project management", detail: "Keep projects structured and visible", target: "#project-management" },
  { icon: CheckCircle2, title: "Task tracking", detail: "Move work from to-do to done", target: "#task-management" },
  { icon: MessageSquare, title: "Team collaboration", detail: "Keep conversations beside the work", target: "#collaboration" },
];
const solutionLinks = [
  { title: "For project managers", detail: "Coordinate people, priorities and progress", target: "#solutions" },
  { title: "For growing teams", detail: "Give everyone one shared workspace", target: "#solutions" },
  { title: "For busy teams", detail: "Make ownership and next steps clear", target: "#solutions" },
];

function Dropdown({ label, items, open, onToggle, onClose }) {
  return (
    <div className="landing-nav-dropdown">
      <button className={`landing-nav-trigger${open ? " is-open" : ""}`} type="button" aria-expanded={open} onClick={onToggle}>
        {label}<ChevronDown size={15} />
      </button>
      {open && <div className="landing-dropdown-panel">
        {items.map((item) => {
          const Icon = item.icon;
          return <a key={item.title} href={item.target} onClick={onClose} className="landing-dropdown-item">
            {Icon && <span className="landing-dropdown-icon"><Icon size={17} /></span>}
            <span><strong>{item.title}</strong><small>{item.detail}</small></span>
            <ArrowRight size={15} />
          </a>;
        })}
      </div>}
    </div>
  );
}

function ProductPreview() {
  return (
    <div className="landing-preview-wrap" aria-label="Illustrative TeamFlow project dashboard preview">
      <div className="landing-preview-glow" />
      <div className="landing-preview">
        <div className="preview-window-bar"><span /><span /><span /><small>TEAMFLOW WORKSPACE</small></div>
        <div className="preview-app">
          <aside className="preview-sidebar">
            <div className="preview-brand"><span>T</span> TeamFlow</div>
            <small>WORKSPACE</small>
            <div className="preview-side-active">▦ <span>Overview</span></div>
            <div>▤ <span>My tasks</span></div>
            <div>◫ <span>Projects</span></div>
            <div>♧ <span>Team</span></div>
            <div className="preview-side-bottom">⚙ <span>Settings</span></div>
          </aside>
          <div className="preview-main">
            <div className="preview-topline"><span>Workspace / Overview</span><span className="preview-user">N</span></div>
            <div className="preview-welcome"><div><small>MONDAY, YOUR WORKSPACE</small><h3>Good work starts here.</h3><p>Here's what's happening across your projects.</p></div><span className="preview-date">This week⌄</span></div>
            <div className="preview-metrics">
              <div><small>Active projects</small><strong>08</strong><span>Across your workspace</span></div>
              <div><small>Tasks in progress</small><strong>24</strong><span>Moving forward</span></div>
              <div><small>Completed tasks</small><strong>68</strong><span className="preview-positive">↑ Progress this month</span></div>
            </div>
            <div className="preview-board-heading"><strong>Project board</strong><small>View all projects →</small></div>
            <div className="preview-board">
              <div className="preview-column"><div><i className="dot-todo" /> To do <b>2</b></div><article><strong>Plan product launch</strong><small>Marketing website</small><footer><span>JD</span> <small>Today</small></footer></article><article><strong>Review wireframes</strong><small>Mobile experience</small><footer><span>AM</span> <small>Tomorrow</small></footer></article></div>
              <div className="preview-column"><div><i className="dot-progress" /> In progress <b>1</b></div><article><strong>Build dashboard</strong><small>Platform redesign</small><footer><span>NK</span> <small>Dec 12</small></footer></article></div>
              <div className="preview-column"><div><i className="dot-done" /> Done <b>1</b></div><article><strong>Set up workspace</strong><small>Internal operations</small><footer><span>SA</span> <small>Completed</small></footer></article></div>
            </div>
          </div>
        </div>
      </div>
      <div className="preview-floating-note"><span><Check size={15} /></span><div><strong>Team in sync</strong><small>Work is moving forward</small></div></div>
    </div>
  );
}

export default function LandingPage() {
  const [activeMenu, setActiveMenu] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeMenus = () => { setActiveMenu(""); setMobileOpen(false); };

  return (
    <main className="landing-page">
      <header className="landing-header">
        <div className="landing-nav-shell">
          <Link to="/" className="landing-brand" onClick={closeMenus}><span className="landing-brand-mark"><Layers3 size={20} /></span><span>TeamFlow</span></Link>
          <button className="landing-mobile-toggle" type="button" aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen} onClick={() => setMobileOpen((v) => !v)}>{mobileOpen ? <X /> : <Menu />}</button>
          <nav className={`landing-nav-links${mobileOpen ? " landing-nav-open" : ""}`} aria-label="Main navigation">
            <Dropdown label="Product" items={productLinks} open={activeMenu === "product"} onToggle={() => setActiveMenu(activeMenu === "product" ? "" : "product")} onClose={closeMenus} />
            <Dropdown label="Solutions" items={solutionLinks} open={activeMenu === "solutions"} onToggle={() => setActiveMenu(activeMenu === "solutions" ? "" : "solutions")} onClose={closeMenus} />
            <a href="#features" onClick={closeMenus}>Features</a>
            <a href="#about" onClick={closeMenus}>About</a>
            <a href="#contact" onClick={closeMenus}>Contact</a>
            <div className="landing-mobile-actions"><Link className="landing-login" to="/login" onClick={closeMenus}>Log in</Link><Link className="landing-nav-cta" to="/register" onClick={closeMenus}>Get started <ArrowRight size={15} /></Link></div>
          </nav>
          <div className="landing-desktop-actions"><Link className="landing-login" to="/login">Log in</Link><Link className="landing-nav-cta" to="/register">Get started <ArrowRight size={15} /></Link></div>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-inner">
          <div className="landing-hero-copy">
            <div className="landing-kicker"><span><Zap size={13} /></span> A CLEARER WAY TO WORK TOGETHER</div>
            <h1>Bring your team's work into <em>one place.</em></h1>
            <p className="landing-hero-description">Organize projects, track tasks and keep your entire team aligned — without the chaos. Everything your team needs to move forward, together.</p>
            <div className="landing-hero-actions"><Link to="/register" className="landing-primary-button">Start for free <ArrowRight size={17} /></Link><a href="#features" className="landing-secondary-button">Explore features <ArrowRight size={16} /></a></div>
            <div className="landing-trust-line"><span><CheckCircle2 size={15} /> Simple to get started</span><span><ShieldCheck size={15} /> Your workspace, your way</span></div>
          </div>
          <ProductPreview />
        </div>
        <div className="landing-hero-bottom"><span>ONE CONNECTED WORKSPACE</span><div><i /> Projects <i /> Tasks <i /> People <i /> Progress</div></div>
      </section>

      <section className="landing-features section-anchor" id="features">
        <div className="landing-section-heading"><span className="landing-section-eyebrow">MADE FOR THE WAY TEAMS WORK</span><h2>Less juggling. More <em>doing.</em></h2><p>Bring the moving parts of teamwork together in one focused, easy-to-use space.</p></div>
        <div className="landing-feature-grid">
          <article className="landing-feature-card" id="project-management"><div className="landing-feature-icon icon-violet"><Layers3 size={22} /></div><h3>Project management</h3><p>Keep projects organized, assign managers and members, and see what's happening across your workspace.</p><a href="#solutions">Explore project workflows <ArrowRight size={15} /></a></article>
          <article className="landing-feature-card" id="task-management"><div className="landing-feature-icon icon-blue"><CheckCircle2 size={22} /></div><h3>Task tracking</h3><p>Break work into clear tasks, set priorities and due dates, and follow progress from start to finish.</p><a href="#solutions">Explore task workflows <ArrowRight size={15} /></a></article>
          <article className="landing-feature-card" id="collaboration"><div className="landing-feature-icon icon-green"><UsersRound size={22} /></div><h3>Team collaboration</h3><p>Bring teammates into the conversation with comments, mentions, notifications and shared context.</p><a href="#solutions">Explore collaboration <ArrowRight size={15} /></a></article>
          <article className="landing-feature-card"><div className="landing-feature-icon icon-amber"><BarChart3 size={22} /></div><h3>Progress visibility</h3><p>Understand task status and project momentum with a clear view of work across your team.</p><a href="/register">Build your workspace <ArrowRight size={15} /></a></article>
        </div>
      </section>

      <section className="landing-solutions section-anchor" id="solutions">
        <div className="landing-solutions-copy"><span className="landing-section-eyebrow">ONE SPACE, SHARED DIRECTION</span><h2>Give everyone clarity on what matters next.</h2><p>Whether you're coordinating a project or contributing to the next task, TeamFlow keeps responsibilities and progress visible to the people who need them.</p><Link to="/register" className="landing-text-link">Create your workspace <ArrowRight size={16} /></Link></div>
        <div className="landing-solutions-list">
          <div><span>01</span><div><strong>For project managers</strong><p>Coordinate assignments, priorities and delivery in one place.</p></div><UsersRound size={21} /></div>
          <div><span>02</span><div><strong>For growing teams</strong><p>Give every teammate a shared view of projects and responsibilities.</p></div><Layers3 size={21} /></div>
          <div><span>03</span><div><strong>For focused work</strong><p>Turn busy workdays into clear next steps and visible progress.</p></div><Zap size={21} /></div>
        </div>
      </section>

      <section className="landing-about section-anchor" id="about">
        <div className="landing-about-mark"><Layers3 size={27} /></div>
        <span className="landing-section-eyebrow">ABOUT TEAMFLOW</span>
        <h2>Work should feel connected, not complicated.</h2>
        <p>TeamFlow brings projects, tasks and people together so teams can spend less time chasing updates and more time making progress.</p>
      </section>

      <section className="landing-cta" id="contact">
        <div><span className="landing-section-eyebrow">READY WHEN YOUR TEAM IS</span><h2>Make teamwork flow.</h2><p>Start with a workspace that keeps everyone moving in the same direction.</p></div>
        <Link to="/register" className="landing-primary-button">Get started with TeamFlow <ArrowRight size={17} /></Link>
      </section>

      <footer className="landing-footer"><Link to="/" className="landing-brand"><span className="landing-brand-mark"><Layers3 size={19} /></span><span>TeamFlow</span></Link><span>Projects, tasks and teamwork — in sync.</span><div><a href="#features">Features</a><a href="#about">About</a><Link to="/login">Login</Link><Link to="/register">Sign up</Link></div><small>© {new Date().getFullYear()} TeamFlow. All rights reserved.</small></footer>
    </main>
  );
}
