/* ============================================================
   ADHYAYAN CLASSES — script.js  v4
   ============================================================ */

// Always start from home on fresh load (not hash restore)
history.replaceState(null, '', window.location.pathname);

// ── Language ─────────────────────────────────────────────────
let LANG = localStorage.getItem('adhyayan-lang') || 'hi';
function t(hi, en) { return LANG === 'hi' ? hi : en; }

function applyLang() {
  document.documentElement.lang = LANG === 'hi' ? 'hi' : 'en';
  document.querySelectorAll('[data-hi][data-en]').forEach(el => {
    el.textContent = el.dataset[LANG] || el.textContent;
  });
  document.getElementById('pillHi')?.classList.toggle('active', LANG === 'hi');
  document.getElementById('pillEn')?.classList.toggle('active', LANG === 'en');
}

function toggleLang() { setLang(LANG === 'hi' ? 'en' : 'hi'); }
function setLang(l) {
  LANG = l;
  localStorage.setItem('adhyayan-lang', LANG);
  applyLang();
  renderSubjectsGrid(selectedClass);
  if (currentSubject) renderPDFPanels(currentSubject.id, currentSubject.classKey, currentSection);
  updateClassDesc();
}

// ── Theme color meta (status bar) ────────────────────────────
const THEME_LIGHT_BG = '#f6f4ef';
const THEME_DARK_BG  = '#0f0e09';

function syncThemeColor(isDark) {
  const meta = document.getElementById('themeColorMeta');
  if (meta) meta.content = isDark ? THEME_DARK_BG : THEME_LIGHT_BG;
}

// ── Subject definitions ───────────────────────────────────────
// Each subject has an id, display info, and which class keys it belongs to.
// classKeys: '11','12','jee','neet'
// For JEE/NEET, PDFs come from both 11 and 12 combined.
const SUBJECTS_DEF = [
  { id:'physics',   name:'Physics',     nameHi:'भौतिक विज्ञान', emoji:'⚛', color:'#2d6be4', soft:'#e8effd', classes:['11','12','jee','neet'] },
  { id:'chemistry', name:'Chemistry',   nameHi:'रसायन विज्ञान', emoji:'🧪', color:'#27a264', soft:'#e5f7ef', classes:['11','12','jee','neet'] },
  { id:'maths',     name:'Mathematics', nameHi:'गणित',          emoji:'📐', color:'#e8611a', soft:'#fceee6', classes:['11','12','jee'] },
  { id:'biology',   name:'Biology',     nameHi:'जीव विज्ञान',   emoji:'🌿', color:'#7c44c4', soft:'#f0eafa', classes:['11','12','neet'] },
  { id:'english',   name:'English',     nameHi:'अंग्रेज़ी',     emoji:'📖', color:'#d4960a', soft:'#fef5dd', classes:['11','12'] },
  { id:'hindi',     name:'Hindi',       nameHi:'हिंदी',         emoji:'🔤', color:'#c0392b', soft:'#fce8e8', classes:['11','12'] },
];

const CLASS_META = {
  '11':  { hi:'11वीं बोर्ड',         en:'Class 11th',            desc:{ hi:'PHY · CHEM · MATHS · BIO · ENG · HIN', en:'PHY · CHEM · MATHS · BIO · ENG · HIN' } },
  '12':  { hi:'12वीं बोर्ड',         en:'Class 12th',            desc:{ hi:'PHY · CHEM · MATHS · BIO · ENG · HIN', en:'PHY · CHEM · MATHS · BIO · ENG · HIN' } },
  'jee': { hi:'JEE (Mains/Advanced)', en:'JEE (Mains/Advanced)',  desc:{ hi:'PHY + CHEM + MATHS (11वीं + 12वीं)', en:'PHY + CHEM + MATHS (11th + 12th)' } },
  'neet':{ hi:'NEET (UG)',            en:'NEET (UG)',              desc:{ hi:'PHY + CHEM + BIO (11वीं + 12वीं)',   en:'PHY + CHEM + BIO (11th + 12th)' } },
};

// ── NCERT PDF Data removed — content now managed via Firebase Upload ──


const SECTION_META = {
  recorded: { icon:'🎬', label:'Recorded Classes', labelHi:'रिकॉर्डेड क्लासेज' },
  notes:    { icon:'📝', label:'Notes',    labelHi:'नोट्स' },
  formulas: { icon:'📐', label:'Formulas', labelHi:'फॉर्मूले' },
  diagrams: { icon:'🖼',  label:'Diagrams', labelHi:'डायग्राम' },
  practice: { icon:'✏️', label:'Practice', labelHi:'अभ्यास' },
};

// ── State ─────────────────────────────────────────────────────
let currentSubject  = null;   // { id, classKey } — classKey = '11','12','jee','neet'
let currentSection  = 'recorded';
let selectedClass   = localStorage.getItem('adhyayan-class') || '11';

// ── Loader ────────────────────────────────────────────────────
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('loader').classList.add('hidden');
    initApp();
  }, 1500);
});

// ── Init ──────────────────────────────────────────────────────
function initApp() {
  const savedTheme = localStorage.getItem('adhyayan-theme') || 'light';
  document.documentElement.dataset.theme = savedTheme;
  syncDarkUI(savedTheme === 'dark');
  syncThemeColor(savedTheme === 'dark');

  applyLang();
  renderSubjectsGrid(selectedClass);
  syncClassTabs(selectedClass);
  updateClassDesc();

  // Always start at home on load
  navigate('home', false);
}

// ── Routing ───────────────────────────────────────────────────
function navigate(page, push = true) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const el = document.getElementById('page-' + page);
  if (el) el.classList.add('active');
  document.querySelectorAll('.nav-link').forEach(l => l.classList.toggle('active', l.dataset.page === page));
  if (push) history.pushState({ page }, '', window.location.pathname);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  closeMenu();
}

function openSubject(subjectId, classKey) {
  const def = SUBJECTS_DEF.find(s => s.id === subjectId);
  if (!def) return;
  currentSubject = { id: subjectId, classKey };
  currentSection = 'recorded';

  document.getElementById('subjectIcon').textContent = def.emoji;
  document.getElementById('subjectTitle').textContent = LANG === 'hi' ? def.nameHi : def.name;

  // For JEE/NEET show combined class label
  let descStr = '';
  if (classKey === 'jee')  descStr = t('JEE — 11वीं + 12वीं संयुक्त', 'JEE — Combined Class 11 + 12');
  else if (classKey === 'neet') descStr = t('NEET — 11वीं + 12वीं संयुक्त', 'NEET — Combined Class 11 + 12');
  else descStr = t(`कक्षा ${classKey === '11' ? '11वीं' : '12वीं'}`, `Class ${classKey}th`);
  document.getElementById('subjectDesc').textContent = descStr;

  const heroEl = document.getElementById('subjectHero');
  heroEl.style.borderBottom = `3px solid ${def.color}`;

  // Reset tabs
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelector('.tab-btn[data-section="recorded"]').classList.add('active');

  renderPDFPanels(subjectId, classKey, 'recorded');

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-subject').classList.add('active');
  history.pushState({ page: 'subject', subjectId, classKey }, '', window.location.pathname);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Handle browser back
window.addEventListener('popstate', e => {
  const state = e.state;
  if (!state || state.page === 'home') { navigate('home', false); return; }
  if (state.page === 'subjects') { navigate('subjects', false); return; }
  if (state.page === 'subject' && state.subjectId) {
    openSubject(state.subjectId, state.classKey || selectedClass);
  }
});

// ── Class switching ───────────────────────────────────────────
function switchClass(btn, cls) {
  selectedClass = cls;
  localStorage.setItem('adhyayan-class', cls);
  syncClassTabs(cls);
  syncSettingsGrid();
  updateClassDesc();
  renderSubjectsGrid(cls);
}

function syncClassTabs(cls) {
  document.querySelectorAll('.ctab').forEach(b => b.classList.toggle('active', b.dataset.class === cls));
}

function updateClassDesc() {
  const meta = CLASS_META[selectedClass];
  const el = document.getElementById('classDesc');
  if (el) el.textContent = LANG === 'hi' ? meta.desc.hi : meta.desc.en;
}

// Settings — set default class
function setDefaultClass(btn, cls) {
  selectedClass = cls;
  localStorage.setItem('adhyayan-class', cls);
  syncClassTabs(cls);
  syncSettingsGrid();
  updateClassDesc();
  renderSubjectsGrid(cls);
}
function syncSettingsGrid() {
  document.querySelectorAll('#settingClassGrid .scg-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.class === selectedClass);
  });
}

// ── Render subjects grid ──────────────────────────────────────
function renderSubjectsGrid(cls) {
  const grid = document.getElementById('subjectsGrid');
  const filtered = SUBJECTS_DEF.filter(s => s.classes.includes(cls));
  const clsLabel = LANG === 'hi' ? CLASS_META[cls].hi : CLASS_META[cls].en;

  if (!filtered.length) {
    grid.innerHTML = `<div class="no-results" style="grid-column:1/-1"><span>📂</span>${t('कोई विषय नहीं','No subjects')}</div>`;
    return;
  }
  grid.innerHTML = filtered.map((s, i) => {
    const name  = LANG === 'hi' ? s.nameHi : s.name;
    const subInfo = (cls === 'jee' || cls === 'neet')
      ? t('11वीं + 12वीं मिलाकर', '11th + 12th Combined')
      : t('टैप करके देखें', 'Tap to explore');
    return `
      <div class="subject-card"
           style="--card-color:${s.color};--card-soft:${s.soft};animation-delay:${i*.06}s"
           onclick="openSubject('${s.id}','${cls}')">
        <div class="subject-class-badge">${clsLabel}</div>
        <div class="subject-emoji">${s.emoji}</div>
        <div class="subject-name">${name}</div>
        <div class="subject-info">${subInfo}</div>
        <div class="subject-tags">
          <span class="subject-tag">🎬 ${t('रिकॉर्डेड','Recorded')}</span>
          <span class="subject-tag">📝 ${t('नोट्स','Notes')}</span>
        </div>
      </div>`;
  }).join('');
}

// ── Render PDF panels ─────────────────────────────────────────
// All content loaded from Firestore — no hardcoded data
function renderPDFPanels(subjectId, classKey, activeSection) {
  const container = document.getElementById('pdfPanels');
  const isAdmin   = window.ADHYAYAN_ROLE === 'admin';

  // Build skeleton for all panels with loading state
  container.innerHTML = Object.entries(SECTION_META).map(([key, meta]) => {
    const isRecorded = key === 'recorded';
    const label = LANG === 'hi' ? meta.labelHi : meta.label;

    const uploadBtn = isAdmin ? `
      <button class="panel-upload-btn" onclick="window.openUploadModal('${subjectId}','${classKey}','${key}')">
        ⬆ ${t('अपलोड','Upload')}
      </button>` : '';

    const listId = isRecorded
      ? `videoList-${subjectId}-${classKey}`
      : `pdfList-${subjectId}-${classKey}-${key}`;

    const listClass = isRecorded ? 'video-list' : 'pdf-list';

    return `
      <div class="pdf-panel ${key === activeSection ? 'active' : ''}" id="panel-${key}">
        <div class="panel-header">
          <div class="panel-icon">${meta.icon}</div>
          <div class="panel-title">${label}</div>
          <span class="panel-count" id="count-${key}"></span>
          ${uploadBtn}
        </div>
        <div class="${listClass}" id="${listId}">
          <div class="no-results"><span>⏳</span>${t('लोड हो रहा है…','Loading…')}</div>
        </div>
      </div>`;
  }).join('');

  // Load all sections async
  Object.keys(SECTION_META).forEach(key => {
    if (key === 'recorded') {
      if (window.loadRecordedVideos) window.loadRecordedVideos(subjectId, classKey);
    } else {
      if (window.loadPdfSection) window.loadPdfSection(subjectId, classKey, key);
    }
  });
}

function switchTab(btn, section) {
  currentSection = section;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.pdf-panel').forEach(p => p.classList.remove('active'));
  document.getElementById('panel-' + section)?.classList.add('active');
}

// ── PDF card ──────────────────────────────────────────────────
function pdfCardHTML(pdf, index) {
  const name = LANG === 'hi' ? (pdf.titleHi || pdf.title || 'Untitled') : (pdf.title || 'Untitled');
  const url  = pdf.url || '#';
  return `
    <div class="pdf-card" style="animation-delay:${index*.035}s">
      <div class="pdf-icon">📄</div>
      <div class="pdf-info">
        <div class="pdf-name" title="${name}">${name}</div>
        <div class="pdf-meta">PDF</div>
      </div>
      <div class="pdf-card-actions">
        <button class="btn-open" onclick="openPdfViewer('${url}','${name.replace(/'/g,"\\'")}',event)">${t('खोलें','Open')} →</button>
      </div>
    </div>`;
}

// ── Dark mode ─────────────────────────────────────────────────
function toggleDark() {
  const isDark = document.documentElement.dataset.theme === 'dark';
  applyTheme(!isDark);
}
function applyTheme(isDark) {
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  localStorage.setItem('adhyayan-theme', isDark ? 'dark' : 'light');
  syncDarkUI(isDark);
  syncThemeColor(isDark);
}
function syncDarkUI(isDark) {
  document.getElementById('darkPill')?.classList.toggle('on', isDark);
}

// ── Modals ────────────────────────────────────────────────────
function openModal(id) {
  // Sync settings state before opening
  if (id === 'settingsModal') {
    syncSettingsGrid();
    const isDark = document.documentElement.dataset.theme === 'dark';
    document.getElementById('darkPill')?.classList.toggle('on', isDark);
    document.getElementById('pillHi')?.classList.toggle('active', LANG === 'hi');
    document.getElementById('pillEn')?.classList.toggle('active', LANG === 'en');
  }
  document.getElementById(id).classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  document.body.style.overflow = '';
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    // Close PDF viewer
    if (document.getElementById('pdfViewerWrap')?.classList.contains('open')) {
      closePdfViewer(); return;
    }
    // Close sidebar
    if (document.getElementById('sidebar')?.classList.contains('open')) {
      closeSidebar(); return;
    }
    // Close modals
    document.querySelectorAll('.modal-overlay.open').forEach(m => {
      m.classList.remove('open');
      document.body.style.overflow = '';
    });
  }
});

// ── Cache clear ───────────────────────────────────────────────
function clearCache() {
  if ('caches' in window) {
    caches.keys().then(keys => Promise.all(keys.map(k => caches.delete(k)))).then(() => {
      alert(t('Cache साफ़ हो गया! App reload हो रहा है...', 'Cache cleared! App is reloading...'));
      location.reload();
    });
  } else {
    alert(t('Cache साफ़ हो गया', 'Cache cleared'));
  }
}

// ── Sidebar ───────────────────────────────────────────────────
function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('open');
  document.body.style.overflow = '';
}

// ── PDF Viewer (iframe + Google Docs) ────────────────────────
let _pdfCurrentHref = '';

function _pdfEl(id) { return document.getElementById(id); }

function openPdfViewer(href, title, e) {
  if (e) e.preventDefault();
  _pdfCurrentHref = href;

  // Title only (no subtitle)
  _pdfEl('pdfViewerTitle').textContent = title || 'PDF';

  // Download btn → opens Firebase URL directly in new tab
  // (CORS prevents <a download> from working cross-origin)
  const dlBtn = _pdfEl('pdfDownloadBtn');
  if (dlBtn) { dlBtn.href = href; dlBtn.removeAttribute('download'); }

  _pdfEl('pdfViewerExtLink').href = href;
  _pdfEl('pdfErrLink').href       = href;

  // Show viewer
  _pdfEl('pdfViewerWrap').classList.add('open');
  document.body.style.overflow = 'hidden';

  // States
  _pdfEl('pdfLoading').style.display   = 'flex';
  _pdfEl('pdfIframe').style.display    = 'none';
  _pdfEl('pdfLoadError').style.display = 'none';

  const iframe = _pdfEl('pdfIframe');
  iframe.src   = '';

  // Check if we have this PDF cached offline
  const CACHE = 'adhyayan-pdfs-v1';
  caches.open(CACHE).then(cache => cache.match(href)).then(cached => {
    if (cached) {
      // Serve from cache — use blob URL so iframe can render it
      cached.blob().then(blob => {
        const blobUrl = URL.createObjectURL(blob);
        _loadIframe(iframe, blobUrl, true);
      });
    } else {
      // Online — use Google Docs viewer
      const viewerUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(href)}&embedded=true`;
      _loadIframe(iframe, viewerUrl, false);
    }
  }).catch(() => {
    const viewerUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(href)}&embedded=true`;
    _loadIframe(iframe, viewerUrl, false);
  });
}

let _blobUrlToRevoke = null;

function _loadIframe(iframe, src, isBlob) {
  if (_blobUrlToRevoke) { URL.revokeObjectURL(_blobUrlToRevoke); _blobUrlToRevoke = null; }
  if (isBlob) _blobUrlToRevoke = src;

  // Google Docs viewer fires onload even on "PDF not available" page,
  // so we just trust it loaded and show after a short delay
  let shown = false;
  const show = () => {
    if (shown) return; shown = true;
    _pdfEl('pdfLoading').style.display = 'none';
    iframe.style.display = 'block';
  };

  // Timeout fallback for error state
  const timeout = setTimeout(() => {
    if (!shown) {
      _pdfEl('pdfLoading').style.display   = 'none';
      _pdfEl('pdfLoadError').style.display = 'flex';
    }
  }, 15000);

  iframe.onload = () => { clearTimeout(timeout); setTimeout(show, isBlob ? 0 : 400); };
  iframe.src    = src;
}

function closePdfViewer() {
  _pdfEl('pdfViewerWrap').classList.remove('open');
  document.body.style.overflow = '';
  setTimeout(() => {
    const iframe = _pdfEl('pdfIframe');
    if (iframe) { iframe.src = ''; iframe.style.display = 'none'; }
    if (_blobUrlToRevoke) { URL.revokeObjectURL(_blobUrlToRevoke); _blobUrlToRevoke = null; }
    _pdfEl('pdfLoading').style.display   = 'flex';
    _pdfEl('pdfLoadError').style.display = 'none';
  }, 350);
}

// Stub functions
function pdfPrevPage() {}
function pdfNextPage() {}
function pdfZoomIn()   {}
function pdfZoomOut()  {}

// ── Mobile menu ───────────────────────────────────────────────
function toggleMenu() {
  const menu = document.getElementById('mobileMenu');
  const btn  = document.getElementById('hamburger');
  const open = menu.classList.toggle('open');
  btn.classList.toggle('open', open);
}
function closeMenu() {
  document.getElementById('mobileMenu')?.classList.remove('open');
  document.getElementById('hamburger')?.classList.remove('open');
}

// ── Scroll shadow ─────────────────────────────────────────────
window.addEventListener('scroll', () => {
  document.getElementById('navbar').style.boxShadow =
    window.scrollY > 6 ? '0 2px 16px rgba(0,0,0,.1)' : 'none';
}, { passive: true });

// ── Expose globals ────────────────────────────────────────────
window.navigate           = navigate;
window.openSubject        = openSubject;
window.switchClass        = switchClass;
window.setDefaultClass    = setDefaultClass;
window.filterSubjectsByClass = switchClass; // alias
window.switchTab          = switchTab;
window.toggleDark         = toggleDark;
window.toggleLang         = toggleLang;
window.setLang            = setLang;
window.openModal          = openModal;
window.closeModal         = closeModal;
window.clearCache         = clearCache;
window.toggleMenu         = toggleMenu;
window.closeMenu          = closeMenu;
window.openSidebar        = openSidebar;
window.closeSidebar       = closeSidebar;
window.openPdfViewer      = openPdfViewer;
window.closePdfViewer     = closePdfViewer;
window.pdfPrevPage        = pdfPrevPage;
window.pdfNextPage        = pdfNextPage;
window.pdfZoomIn          = pdfZoomIn;
window.pdfZoomOut         = pdfZoomOut;
// Admin stubs (overridden by admin script module)
window.adminLoadCodes     = window.adminLoadCodes  || function(){};
window.adminAddCode       = window.adminAddCode    || function(){};
window.adminToggleCode    = window.adminToggleCode || function(){};
window.adminDeleteCode    = window.adminDeleteCode || function(){};

// ── Auth integration: expose internals ───────────────────────
window.pdfCardHTML     = pdfCardHTML;
window.renderPDFPanels = renderPDFPanels;

Object.defineProperty(window, 'currentSubject', {
  get: () => currentSubject, set: (v) => { currentSubject = v; }, configurable: true
});
Object.defineProperty(window, 'currentSection', {
  get: () => currentSection, set: (v) => { currentSection = v; }, configurable: true
});