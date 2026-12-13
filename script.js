/**
 * Jenrx Landing Page — Apple Keynote & macOS Genie Effect Scripts
 * Directional Dock-Targeted Genie Animations, Feature Card Minimize/Restore,
 * 3D Hardware Tilt, APK & Privacy Modals, and Interactive Previews
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  const navbar = document.getElementById('navbar');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const scrollProgressBar = document.getElementById('scrollProgressBar');
  const backToTopBtn = document.getElementById('backToTopBtn');

  // Dock Elements
  const dockApkBtn = document.getElementById('dockApkBtn');
  const dockPrivacyBtn = document.getElementById('dockPrivacyBtn');
  const dockThemeBtn = document.getElementById('dockThemeBtn');
  const dockMinimizedTray = document.getElementById('dockMinimizedTray');
  const dockSectionItems = document.querySelectorAll('.dock-item[data-dock-section]');
  const themeToggleBtn = document.getElementById('themeToggleBtn');

  // APK Modal & Download Elements
  const apkTriggers = document.querySelectorAll('.btn-apk-trigger');
  const apkDownloadLinks = document.querySelectorAll('.btn-apk-download');
  const apkModal = document.getElementById('apkModal');
  const apkWindow = apkModal ? apkModal.querySelector('.genie-window') : null;
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalMinimizeBtn = document.getElementById('modalMinimizeBtn');

  // Terms & Privacy Modal Elements
  const privacyTriggers = document.querySelectorAll('.btn-privacy-trigger');
  const termsModal = document.getElementById('termsModal');
  const termsWindow = termsModal ? termsModal.querySelector('.genie-window') : null;
  const termsCloseBtn = document.getElementById('termsCloseBtn');
  const termsMinimizeBtn = document.getElementById('termsMinimizeBtn');
  const termsDoneBtn = document.getElementById('termsDoneBtn');
  const tabBtnPrivacy = document.getElementById('tabBtnPrivacy');
  const tabBtnTerms = document.getElementById('tabBtnTerms');
  const panelPrivacy = document.getElementById('panelPrivacy');
  const panelTerms = document.getElementById('panelTerms');
  const termsScrollBody = document.querySelector('.terms-scroll-body');

  // Interactive Widgets
  const toastNotification = document.getElementById('toastNotification');
  const toastMessage = document.getElementById('toastMessage');
  const mockupScene = document.getElementById('mockupScene');
  const phoneDevice = document.getElementById('phoneDevice');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --- Helper: Compute Genie Vector toward a Target Element (Dock Icon) ---
  const setGenieTargetVector = (sourceEl, targetEl) => {
    if (!sourceEl) return;
    if (!targetEl) {
      sourceEl.style.setProperty('--genie-tx', '0px');
      sourceEl.style.setProperty('--genie-ty', '260px');
      return;
    }

    const srcRect = sourceEl.getBoundingClientRect();
    const tgtRect = targetEl.getBoundingClientRect();

    const srcCenterX = srcRect.left + srcRect.width / 2;
    const srcCenterY = srcRect.top + srcRect.height / 2;
    const tgtCenterX = tgtRect.left + tgtRect.width / 2;
    const tgtCenterY = tgtRect.top + tgtRect.height / 2;

    const dx = Math.round(tgtCenterX - srcCenterX);
    const dy = Math.round(tgtCenterY - srcCenterY);

    sourceEl.style.setProperty('--genie-tx', `${dx}px`);
    sourceEl.style.setProperty('--genie-ty', `${dy}px`);
  };

  const bounceDockItem = (dockEl) => {
    if (!dockEl || prefersReducedMotion) return;
    dockEl.classList.remove('dock-bounce');
    void dockEl.offsetWidth;
    dockEl.classList.add('dock-bounce');
  };

  // --- 0. Light (Default) & Dark Mode Toggle ---
  const applyTheme = (theme, announce = false) => {
    const isDark = theme === 'dark';
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', isDark ? '#000000' : '#ffffff');
    }

    const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('aria-label', label);
      themeToggleBtn.setAttribute('title', isDark ? 'Light Mode' : 'Dark Mode');
    }
    if (dockThemeBtn) {
      dockThemeBtn.setAttribute('aria-label', label);
      dockThemeBtn.setAttribute('data-tooltip', isDark ? 'Light Mode' : 'Dark Mode');
    }

    try {
      localStorage.setItem('jenrx-theme', isDark ? 'dark' : 'light');
    } catch (e) {}

    if (announce) {
      showToast(isDark ? 'Dark Mode enabled' : 'Light Mode enabled');
    }
  };

  // Sync initial button labels with applied theme (defaults to light)
  const initialTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  applyTheme(initialTheme, false);

  const toggleTheme = (fromDock = false) => {
    const nextTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme, true);
    if (fromDock) bounceDockItem(dockThemeBtn);
  };

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => toggleTheme(false));
  }
  if (dockThemeBtn) {
    dockThemeBtn.addEventListener('click', () => toggleTheme(true));
  }

  // --- 1. Sticky Navbar, GPU Scroll Progress & ScrollSpy (rAF-throttled) ---
  const sectionIds = ['home', 'about', 'features'];
  let sectionOffsets = [];
  let maxScroll = 1;

  const cacheLayoutMetrics = () => {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    sectionOffsets = sectionIds.map((id) => {
      const el = document.getElementById(id);
      return { id, top: el ? el.offsetTop : 0 };
    });
  };

  let scrollTicking = false;
  const updateOnScroll = () => {
    scrollTicking = false;
    const y = window.scrollY;

    if (navbar) {
      navbar.classList.toggle('scrolled', y > 20);
    }

    if (scrollProgressBar) {
      const ratio = Math.min(1, Math.max(0, y / maxScroll));
      scrollProgressBar.style.transform = `scaleX(${ratio})`;
    }

    let current = 'home';
    const scrollPos = y + 240;
    for (let i = 0; i < sectionOffsets.length; i++) {
      if (scrollPos >= sectionOffsets[i].top) {
        current = sectionOffsets[i].id;
      }
    }

    dockSectionItems.forEach((item) => {
      item.classList.toggle('active', item.getAttribute('data-dock-section') === current);
    });
  };

  const handleScroll = () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateOnScroll);
    }
  };

  cacheLayoutMetrics();
  window.addEventListener('resize', cacheLayoutMetrics, { passive: true });
  window.addEventListener('scroll', handleScroll, { passive: true });
  updateOnScroll();

  // --- 2. Mobile Menu Drawer Toggle ---
  const closeMobileDrawerIfOpen = () => {
    if (mobileDrawer && mobileDrawer.classList.contains('open')) {
      mobileDrawer.classList.remove('open');
      if (mobileMenuBtn) {
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileMenuBtn.children[0].style.transform = 'none';
        mobileMenuBtn.children[1].style.transform = 'none';
      }
    }
  };

  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = mobileDrawer.classList.toggle('open');
      mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
      if (isOpen) {
        mobileMenuBtn.children[0].style.transform = 'translateY(3.5px) rotate(45deg)';
        mobileMenuBtn.children[1].style.transform = 'translateY(-3.5px) rotate(-45deg)';
      } else {
        mobileMenuBtn.children[0].style.transform = 'none';
        mobileMenuBtn.children[1].style.transform = 'none';
      }
    });

    document.querySelectorAll('.mobile-nav-link').forEach((link) => {
      link.addEventListener('click', closeMobileDrawerIfOpen);
    });
  }

  // --- 3. Toast Notification ---
  let toastTimer = null;
  const showToast = (message) => {
    if (!toastNotification || !toastMessage) return;
    toastMessage.textContent = message;
    toastNotification.classList.add('active');

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastNotification.classList.remove('active');
    }, 3500);
  };

  // --- 4. Genie Modal Open / Close Helpers ---
  const openGenieModal = (backdropEl, windowEl, dockTargetEl) => {
    if (!backdropEl || !windowEl) return;
    backdropEl.classList.add('active');
    backdropEl.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    if (dockTargetEl) dockTargetEl.classList.add('active');

    if (!prefersReducedMotion) {
      windowEl.classList.remove('genie-anim-out', 'genie-anim-in');
      // Measure after backdrop becomes visible
      requestAnimationFrame(() => {
        setGenieTargetVector(windowEl, dockTargetEl);
        void windowEl.offsetWidth;
        windowEl.classList.add('genie-anim-in');
      });
    }
  };

  const closeGenieModal = (backdropEl, windowEl, dockTargetEl) => {
    if (!backdropEl || !windowEl || !backdropEl.classList.contains('active')) return;

    const finishClose = () => {
      backdropEl.classList.remove('active');
      backdropEl.setAttribute('aria-hidden', 'true');
      windowEl.classList.remove('genie-anim-out', 'genie-anim-in');
      document.body.style.overflow = '';
      if (dockTargetEl) {
        dockTargetEl.classList.remove('active');
        bounceDockItem(dockTargetEl);
      }
    };

    if (prefersReducedMotion) {
      finishClose();
      return;
    }

    setGenieTargetVector(windowEl, dockTargetEl);
    windowEl.classList.remove('genie-anim-in');
    void windowEl.offsetWidth;
    windowEl.classList.add('genie-anim-out');

    const onEnd = () => {
      windowEl.removeEventListener('animationend', onEnd);
      finishClose();
    };
    windowEl.addEventListener('animationend', onEnd);
  };

  // --- 5. APK Modal & Direct Download ---
  const openApkModal = () => openGenieModal(apkModal, apkWindow, dockApkBtn);
  const closeApkModal = () => closeGenieModal(apkModal, apkWindow, dockApkBtn);

  apkDownloadLinks.forEach((link) => {
    link.addEventListener('click', () => {
      closeMobileDrawerIfOpen();
      if (apkModal && apkModal.classList.contains('active')) {
        closeApkModal();
      }
      showToast('Downloading Jenrx Android APK...');
    });
  });

  apkTriggers.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      closeMobileDrawerIfOpen();
      openApkModal();
    });
  });

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeApkModal);
  if (modalMinimizeBtn) modalMinimizeBtn.addEventListener('click', closeApkModal);

  if (apkModal) {
    apkModal.addEventListener('click', (e) => {
      if (e.target === apkModal) closeApkModal();
    });
  }

  // --- 6. Terms of Service & Privacy Policy Modal ---
  const switchTermsTab = (tab) => {
    if (!tabBtnTerms || !tabBtnPrivacy || !panelTerms || !panelPrivacy) return;
    if (tab === 'terms') {
      tabBtnTerms.classList.add('active');
      tabBtnTerms.setAttribute('aria-selected', 'true');
      tabBtnPrivacy.classList.remove('active');
      tabBtnPrivacy.setAttribute('aria-selected', 'false');
      panelTerms.classList.add('active');
      panelPrivacy.classList.remove('active');
    } else {
      tabBtnPrivacy.classList.add('active');
      tabBtnPrivacy.setAttribute('aria-selected', 'true');
      tabBtnTerms.classList.remove('active');
      tabBtnTerms.setAttribute('aria-selected', 'false');
      panelPrivacy.classList.add('active');
      panelTerms.classList.remove('active');
    }
  };

  if (tabBtnPrivacy && tabBtnTerms) {
    tabBtnPrivacy.addEventListener('click', () => switchTermsTab('privacy'));
    tabBtnTerms.addEventListener('click', () => switchTermsTab('terms'));
  }

  const openTermsModal = (targetTab = 'privacy', scrollToId = null) => {
    switchTermsTab(targetTab);
    openGenieModal(termsModal, termsWindow, dockPrivacyBtn);

    if (scrollToId && termsScrollBody) {
      setTimeout(() => {
        const targetEl = document.getElementById(scrollToId);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 150);
    } else if (termsScrollBody) {
      termsScrollBody.scrollTop = 0;
    }
  };

  const closeTermsModal = () => closeGenieModal(termsModal, termsWindow, dockPrivacyBtn);

  privacyTriggers.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const tab = btn.getAttribute('data-target-tab') || 'privacy';
      const scrollTo = btn.getAttribute('data-scroll-to') || null;
      openTermsModal(tab, scrollTo ? `policy-${scrollTo}` : null);
    });
  });

  if (termsCloseBtn) termsCloseBtn.addEventListener('click', closeTermsModal);
  if (termsMinimizeBtn) termsMinimizeBtn.addEventListener('click', closeTermsModal);
  if (termsDoneBtn) termsDoneBtn.addEventListener('click', closeTermsModal);

  if (termsModal) {
    termsModal.addEventListener('click', (e) => {
      if (e.target === termsModal) closeTermsModal();
    });
  }

  // Global ESC Key Close for all Modals
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (apkModal && apkModal.classList.contains('active')) closeApkModal();
      if (termsModal && termsModal.classList.contains('active')) closeTermsModal();
    }
  });

  // --- 7. Playable Feature Card Genie Minimize & Restore to macOS Dock ---
  const createMinimizedDockIcon = (cardEl) => {
    if (!dockMinimizedTray) return null;
    const cardId = cardEl.getAttribute('data-card-id') || 'card';
    const label = cardEl.getAttribute('data-card-label') || 'Card';
    const initials = label
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dock-item active';
    btn.setAttribute('data-tooltip', `Restore ${label}`);
    btn.setAttribute('aria-label', `Restore ${label}`);
    btn.setAttribute('data-restores-card', cardId);
    btn.innerHTML = `
      <span class="dock-icon dock-icon-minimized">${initials}</span>
      <span class="dock-dot"></span>
    `;

    btn.addEventListener('click', () => {
      cardEl.classList.remove('card-minimized', 'genie-anim-out');
      cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });

      if (!prefersReducedMotion) {
        setGenieTargetVector(cardEl, btn);
        void cardEl.offsetWidth;
        cardEl.classList.add('genie-anim-in');
        cardEl.addEventListener(
          'animationend',
          () => cardEl.classList.remove('genie-anim-in'),
          { once: true }
        );
      }

      btn.remove();
      showToast(`${label} restored from Dock.`);
    });

    dockMinimizedTray.appendChild(btn);
    return btn;
  };

  document.querySelectorAll('.btn-card-minimize').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cardEl = btn.closest('.feature-card');
      if (!cardEl || cardEl.classList.contains('card-minimized')) return;

      const dockBtn = createMinimizedDockIcon(cardEl);
      const label = cardEl.getAttribute('data-card-label') || 'Feature';

      if (prefersReducedMotion) {
        cardEl.classList.add('card-minimized');
        showToast(`${label} minimized to Dock.`);
        return;
      }

      setGenieTargetVector(cardEl, dockBtn);
      cardEl.classList.remove('genie-anim-in');
      void cardEl.offsetWidth;
      cardEl.classList.add('genie-anim-out');

      cardEl.addEventListener(
        'animationend',
        () => {
          cardEl.classList.add('card-minimized');
          cardEl.classList.remove('genie-anim-out');
          bounceDockItem(dockBtn);
          showToast(`${label} minimized to Dock — click its icon to restore.`);
        },
        { once: true }
      );
    });
  });

  document.querySelectorAll('.btn-card-replay').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cardEl = btn.closest('.feature-card');
      if (!cardEl || prefersReducedMotion) return;

      const featuresDock = document.querySelector('.dock-item[data-dock-section="features"]');
      setGenieTargetVector(cardEl, featuresDock);
      cardEl.classList.remove('genie-anim-in', 'genie-anim-out');
      void cardEl.offsetWidth;
      cardEl.classList.add('genie-anim-in');
      cardEl.addEventListener(
        'animationend',
        () => cardEl.classList.remove('genie-anim-in'),
        { once: true }
      );
    });
  });

  // --- 8. Feature Demo Interactive Micro-actions ---
  // A) Log Now button inside Medicine Tracker preview
  const logActionBtn = document.querySelector('.btn-check-action');
  if (logActionBtn) {
    logActionBtn.addEventListener('click', () => {
      const parentRow = logActionBtn.closest('.med-row');
      if (parentRow) {
        parentRow.classList.remove('pending');
        parentRow.classList.add('taken');
        logActionBtn.outerHTML = '<span class="med-status-tag done">Taken</span>';
        showToast('Vitamin D3 logged! Daily streak updated.');
      }
    });
  }

  // B) 3D Mouse Tilt on Mockup (Desktop only, rAF-throttled)
  if (mockupScene && phoneDevice && window.matchMedia('(min-width: 992px)').matches && !prefersReducedMotion) {
    const wrap = document.querySelector('.hero-mockup-wrap');
    if (wrap) {
      let tiltRaf = null;
      wrap.addEventListener('mousemove', (e) => {
        if (tiltRaf) return;
        tiltRaf = requestAnimationFrame(() => {
          tiltRaf = null;
          const rect = wrap.getBoundingClientRect();
          const x = e.clientX - rect.left - rect.width / 2;
          const y = e.clientY - rect.top - rect.height / 2;

          const rotateY = (x / (rect.width / 2)) * 12 - 8;
          const rotateX = -(y / (rect.height / 2)) * 12 + 6;

          phoneDevice.style.transform = `rotateY(${rotateY.toFixed(2)}deg) rotateX(${rotateX.toFixed(2)}deg) rotateZ(1deg)`;
        });
      });

      wrap.addEventListener('mouseleave', () => {
        phoneDevice.style.transform = 'rotateY(-8deg) rotateX(6deg) rotateZ(1deg)';
      });
    }
  }

  // C) BP Interactive Bar Clicks
  const chartCols = document.querySelectorAll('.chart-col');
  const systolicValues = [122, 120, 119, 118, 121, 117, 118];
  chartCols.forEach((col, idx) => {
    col.setAttribute('title', `Systolic: ${systolicValues[idx] || 118} mmHg`);
    col.addEventListener('click', () => {
      chartCols.forEach((c) => c.classList.remove('active-bar'));
      col.classList.add('active-bar');
      const val = systolicValues[idx] || 118;
      const systEl = document.querySelector('.bp-big-number .systolic');
      if (systEl) systEl.textContent = String(val);
    });
  });

  // --- 9. Scroll-Triggered Genie Reveal Observer & Back-to-Top ---
  document.body.classList.add('js-scroll-anim');

  const revealElements = document.querySelectorAll('.genie-reveal');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -30px 0px',
      }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add('revealed'));
  }

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      bounceDockItem(backToTopBtn);
      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    });
  }
});
