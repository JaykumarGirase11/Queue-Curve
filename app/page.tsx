"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import styles from "./landing.module.css";

export default function Home() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className={styles.page}>
      {/* NAVBAR */}
      <nav className={`${styles.nav} ${scrolled ? styles.navScrolled : ""}`}>
        <div className={styles.navContainer}>
          <Link href="/" className={styles.logo}>
            <div className={styles.logoBox}>🏥</div>
            <span className={styles.logoText}>Queue Cure</span>
          </Link>
          <div className={styles.navLinks}>
            <Link href="#features" className={styles.navLink}>Features</Link>
            <Link href="#how-it-works" className={styles.navLink}>How It Works</Link>
            <Link href="/login" className={styles.navLink}>Sign In</Link>
            <Link href="/login" className={styles.btnPrimary}>Get Started</Link>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className={styles.hero}>
        <div className={styles.heroBadge}>
          <span>✓</span>
          <span>REAL-TIME QUEUE MANAGEMENT</span>
        </div>
        <h1 className={styles.heroTitle}>
          No More Paper Tokens.<br />
          No More <span className={styles.gradient}>Chaos.</span>
        </h1>
        <p className={styles.heroSubtitle}>
          Transform your clinic operations with intelligent queue management. 
          Live sync across all devices. Zero manual intervention.
        </p>
        <div className={styles.heroCta}>
          <Link href="/login" className={styles.btnPrimary}>
            Start Managing Queue
          </Link>
          <Link href="/login" className={styles.btnSecondary}>
            View Patient Display
          </Link>
        </div>
      </section>

      {/* DARK CONTAINER SECTION */}
      <section className={styles.darkSection} id="features">
        <div className={styles.darkContainer}>
          <div className={styles.sectionBadge}>
            <span className={styles.badgeIndicator}></span>
            <span>BUILT FOR MODERN CLINICS</span>
            <span className={styles.badgeIndicator}></span>
          </div>
          <h2 className={styles.darkTitle}>
            Everything You Need for <span className={styles.gradientText}>Seamless Operations</span>
          </h2>
          <p className={styles.darkSubtitle}>
            Powerful features that eliminate chaos and bring order to your clinic
          </p>

          <div className={styles.featuresGrid}>
            <div className={styles.featureCard}>
              <span className={styles.stepNumber} style={{ color: "#60a5fa" }}>01</span>
              <h3>Real-Time Synchronization</h3>
              <p>
                Instant updates across all devices. Receptionist changes reflect immediately 
                on patient displays. No refresh needed.
              </p>
            </div>

            <div className={styles.featureCard}>
              <span className={styles.stepNumber} style={{ color: "#0891b2" }}>02</span>
              <h3>Smart Token Management</h3>
              <p>
                Automatic token generation, queue ordering, and status tracking. 
                Mark patients as served with a single click.
              </p>
            </div>

            <div className={styles.featureCard}>
              <span className={styles.stepNumber} style={{ color: "#10b981" }}>03</span>
              <h3>Multi-Display Support</h3>
              <p>
                Connect unlimited patient displays. Perfect for large clinics with 
                multiple waiting areas and departments.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* TIMELINE SECTION */}
      <section className={styles.timeline} id="how-it-works">
        <h2 className={styles.timelineTitle}>
          How It <span className={styles.gradientText}>Works</span>
        </h2>

        <div className={styles.timelineSteps}>
          <div className={styles.timelineLine}></div>

          <div className={styles.timelineItem}>
            <div className={`${styles.timelineCircle} ${styles.circle1}`}>1</div>
            <div className={styles.timelineCard}>
              <h3>Receptionist Creates Token</h3>
              <p>
                Enter patient name and click "Add Token". The system automatically 
                assigns a sequential token number and adds it to the queue.
              </p>
            </div>
          </div>

          <div className={styles.timelineItem}>
            <div className={`${styles.timelineCircle} ${styles.circle2}`}>2</div>
            <div className={styles.timelineCard}>
              <h3>Patient Sees Update Instantly</h3>
              <p>
                All connected patient displays update in real-time via WebSocket. 
                Patients can track their position in the queue live.
              </p>
            </div>
          </div>

          <div className={styles.timelineItem}>
            <div className={`${styles.timelineCircle} ${styles.circle3}`}>3</div>
            <div className={styles.timelineCard}>
              <h3>Mark as Served & Repeat</h3>
              <p>
                When consultation is complete, receptionist marks token as served. 
                It's removed from all displays instantly. No manual coordination needed.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* BENTO GRID */}
      <section className={styles.bentoSection}>
        <h2 className={styles.bentoTitle}>
          Built with <span className={styles.gradient}>Modern Tech</span>
        </h2>

        <div className={styles.bentoGrid}>
          <div className={styles.bentoCard}>
            <div style={{ fontSize: "32px", marginBottom: "12px" }}>⚡</div>
            <h3>Next.js 14</h3>
            <p>React framework with App Router and Server Components</p>
          </div>

          <div className={styles.bentoCard}>
            <div style={{ fontSize: "32px", marginBottom: "12px" }}>🔌</div>
            <h3>Socket.io</h3>
            <p>Real-time bidirectional communication</p>
          </div>

          <div className={styles.bentoCard}>
            <div style={{ fontSize: "32px", marginBottom: "12px" }}>📘</div>
            <h3>TypeScript</h3>
            <p>Type-safe code with better developer experience</p>
          </div>

          <div className={styles.bentoCard}>
            <div style={{ fontSize: "32px", marginBottom: "12px" }}>🎨</div>
            <h3>CSS Modules</h3>
            <p>Scoped styling with zero runtime overhead</p>
          </div>

          <div className={styles.bentoCard}>
            <div style={{ fontSize: "32px", marginBottom: "12px" }}>🚀</div>
            <h3>Zero Latency</h3>
            <p>Sub-100ms update propagation across devices</p>
          </div>

          <div className={styles.bentoCard}>
            <div style={{ fontSize: "32px", marginBottom: "12px" }}>📱</div>
            <h3>Responsive</h3>
            <p>Works perfectly on desktop, tablet, and mobile</p>
          </div>
        </div>
      </section>

      {/* CTA SECTION */}
      <section className={styles.ctaSection}>
        <div className={styles.ctaCard}>
          <div className={styles.ctaBadge}>READY TO USE</div>
          <h2>
            Start Managing Your <span className={styles.gradient}>Clinic Queue</span> Today
          </h2>
          <p>
            No installation required. No sign-up needed. Just open and start using.
          </p>
          <Link href="/receptionist" className={styles.btnPrimary}>
            Launch Receptionist Panel
          </Link>
        </div>
      </section>

      {/* FOOTER - Top Section (Light Background) */}
      <section className={styles.footerHero}>
        <div className={styles.footerHeroContent}>
          <div className={styles.footerBadge}>CREATED FOR</div>
          <h2 className={styles.footerHeroTitle}>
            Fynd <span>Hiring Challenge</span>
          </h2>
          
          <div className={styles.profileCard}>
            <div className={styles.profileAvatar}>
              <div className={styles.avatarCircle}>YN</div>
            </div>
            <h3 className={styles.profileName}>
              Jaykumar <span className={styles.profileNameLight}>Grase</span>
            </h3>
            <p className={styles.profileRole}>Full Stack Developer</p>
          </div>
        </div>
      </section>

      {/* FOOTER - Bottom Section (Dark Background) */}
      <footer className={styles.footer}>
        <div className={styles.footerContainer}>
          {/* Left - Logo & Description */}
          <div className={styles.footerLeft}>
            <div className={styles.footerLogo}>
              <div className={styles.footerLogoIcon}>🏥</div>
              <span className={styles.footerLogoText}>Queue Cure</span>
            </div>
            <p className={styles.footerDesc}>
              Intelligent automated reminder system that eliminates manual follow-ups. Built for teams who demand efficiency.
            </p>
            <div className={styles.footerChallengeBadge}>Fynd Hiring Challenge 2025</div>
          </div>

          {/* Middle - Product Links */}
          <div className={styles.footerColumn}>
            <h4>PRODUCT</h4>
            <Link href="/receptionist">Receptionist Panel</Link>
            <Link href="/patient">Patient Display</Link>
            <span>Documentation</span>
            <span>API Reference</span>
          </div>

          {/* Right - Built With */}
          <div className={styles.footerBuiltWith}>
            <h4>BUILT WITH</h4>
            <div className={styles.techBadges}>
              <span className={styles.techBadge}>Next.js 14</span>
              <span className={styles.techBadge}>Socket.io</span>
              <span className={styles.techBadge}>TypeScript</span>
              <span className={styles.techBadge}>CSS Modules</span>
            </div>
          </div>
        </div>

        {/* Bottom - Copyright & Social */}
        <div className={styles.footerBottom}>
          <p className={styles.footerCopyright}>© 2025 Queue Cure. Built for Fynd Hiring Challenge.</p>
          
          <div className={styles.socialIcons}>
            <a href="https://github.com/YOUR_ID" target="_blank" rel="noopener noreferrer" className={styles.socialIcon}>
              <svg fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
              </svg>
            </a>
            <a href="https://linkedin.com/in/YOUR_ID" target="_blank" rel="noopener noreferrer" className={styles.socialIcon}>
              <svg fill="currentColor" viewBox="0 0 24 24">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
              </svg>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
