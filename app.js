(() => {
  'use strict';

  const STORAGE_KEY = 'reverse-clock-calendar-prefs-v1';
  const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const MS_PER_DAY = 86400000;

  const els = {
    html: document.documentElement,
    themeMeta: document.querySelector('meta[name="theme-color"]'),
    calendarCard: document.getElementById('calendarCard'),
    calendarTag: document.getElementById('calendarTag'),
    normalDate: document.getElementById('normalDate'),
    daysRemaining: document.getElementById('daysRemaining'),
    daysCaption: document.getElementById('daysCaption'),
    dayProgressText: document.getElementById('dayProgressText'),
    yearElapsedText: document.getElementById('yearElapsedText'),
    yearProgressBar: document.getElementById('yearProgressBar'),
    subHorizonA: document.getElementById('subHorizonA'),
    subLabelA: document.getElementById('subLabelA'),
    subMetaA: document.getElementById('subMetaA'),
    subValueA: document.getElementById('subValueA'),
    subUnitA: document.getElementById('subUnitA'),
    subBarA: document.getElementById('subBarA'),
    subHorizonB: document.getElementById('subHorizonB'),
    subLabelB: document.getElementById('subLabelB'),
    subMetaB: document.getElementById('subMetaB'),
    subValueB: document.getElementById('subValueB'),
    subUnitB: document.getElementById('subUnitB'),
    subBarB: document.getElementById('subBarB'),
    normalTime: document.getElementById('normalTime'),
    timeRemaining: document.getElementById('timeRemaining'),
    dayPercentLeft: document.getElementById('dayPercentLeft'),
    dayProgressBar: document.getElementById('dayProgressBar'),
    themeBtn: document.getElementById('themeBtn'),
    settingsBtn: document.getElementById('settingsBtn'),
    fullscreenBtn: document.getElementById('fullscreenBtn'),
    settingsPanel: document.getElementById('settingsPanel'),
    closeSettingsBtn: document.getElementById('closeSettingsBtn'),
    customStartGroup: document.getElementById('customStartGroup'),
    customStartInput: document.getElementById('customStartInput'),
    focusBtns: document.querySelectorAll('[data-focus]'),
    cycleBtns: document.querySelectorAll('[data-cycle]'),
    weekStartBtns: document.querySelectorAll('[data-weekstart]'),
    inclusiveBtns: document.querySelectorAll('[data-inclusive]'),
    clockFmtBtns: document.querySelectorAll('[data-clockfmt]'),
    accentBtns: document.querySelectorAll('[data-accent]'),
    wakeLockGroup: document.getElementById('wakeLockGroup'),
    wakeLockBtns: document.querySelectorAll('[data-wakelock]')
  };

  function toISODateLocal(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function loadPrefs() {
    const defaults = {
      theme: 'dark',
      accent: 'ember',
      focus: 'year',
      cycle: 'year',
      weekStart: 'mon',
      inclusive: true,
      clockFmt: '24',
      wakeLock: false,
      customStart: toISODateLocal(new Date())
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      return { ...defaults, ...JSON.parse(raw) };
    } catch {
      return defaults;
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  }

  let prefs = loadPrefs();
  let lastDateKey = '';

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function formatNormalTime(date) {
    const h = date.getHours();
    const m = pad2(date.getMinutes());
    const s = pad2(date.getSeconds());
    if (prefs.clockFmt === '12') {
      const period = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 || 12;
      return `${pad2(h12)}:${m}:${s} ${period}`;
    }
    return `${pad2(h)}:${m}:${s}`;
  }

  function formatNormalDate(date) {
    const wd = WEEKDAYS[date.getDay()];
    const day = pad2(date.getDate());
    const mon = MONTHS[date.getMonth()];
    const year = date.getFullYear();
    return `${wd} · ${day} ${mon} ${year}`;
  }

  function computeYearHorizon(now) {
    const year = now.getFullYear();
    const month = now.getMonth();
    const day = now.getDate();
    const todayUTC = Date.UTC(year, month, day);

    if (prefs.cycle === 'custom') {
      const [sy, sm, sd] = (prefs.customStart || toISODateLocal(now)).split('-').map(Number);
      const startUTC = Number.isFinite(sy) && Number.isFinite(sm) && Number.isFinite(sd)
        ? Date.UTC(sy, sm - 1, sd)
        : todayUTC;

      const totalDays = 365;
      const rawIndex = Math.floor((todayUTC - startUTC) / MS_PER_DAY) + 1;

      if (rawIndex < 1) {
        const untilStart = 1 - rawIndex;
        return {
          key: 'year',
          tag: '365 SPRINT',
          shortLabel: '365 SPRINT',
          daysLeft: totalDays,
          caption: 'DAYS IN SPRINT',
          leftMeta: `STARTS IN ${untilStart}D`,
          subMeta: `-${untilStart}D`,
          rightMeta: `${prefs.customStart}`,
          fractionLeft: 1
        };
      }

      if (rawIndex > totalDays) {
        return {
          key: 'year',
          tag: '365 SPRINT',
          shortLabel: '365 SPRINT',
          daysLeft: 0,
          caption: 'SPRINT COMPLETE',
          leftMeta: `DAY ${totalDays} / ${totalDays}`,
          subMeta: `${totalDays}/${totalDays}`,
          rightMeta: '0.0% LEFT',
          fractionLeft: 0
        };
      }

      const daysLeft = prefs.inclusive ? totalDays - rawIndex + 1 : totalDays - rawIndex;
      const fractionLeft = Math.max(0, Math.min(1, daysLeft / totalDays));
      return {
        key: 'year',
        tag: '365 SPRINT',
        shortLabel: '365 SPRINT',
        daysLeft,
        caption: daysLeft === 1 ? 'DAY LEFT IN SPRINT' : 'DAYS LEFT IN SPRINT',
        leftMeta: `DAY ${rawIndex} / ${totalDays}`,
        subMeta: `${rawIndex}/${totalDays}`,
        rightMeta: `${(fractionLeft * 100).toFixed(1)}% LEFT`,
        fractionLeft
      };
    }

    const totalDays = isLeapYear(year) ? 366 : 365;
    const jan1UTC = Date.UTC(year, 0, 1);
    const dayOfYear = Math.floor((todayUTC - jan1UTC) / MS_PER_DAY) + 1;
    const daysLeft = prefs.inclusive ? totalDays - dayOfYear + 1 : totalDays - dayOfYear;
    const fractionLeft = Math.max(0, Math.min(1, daysLeft / totalDays));

    return {
      key: 'year',
      tag: 'YEAR PAGE',
      shortLabel: `YEAR ${year}`,
      daysLeft,
      caption: daysLeft === 1 ? `DAY LEFT IN ${year}` : `DAYS LEFT IN ${year}`,
      leftMeta: `DAY ${dayOfYear} / ${totalDays}`,
      subMeta: `${dayOfYear}/${totalDays}`,
      rightMeta: `${(fractionLeft * 100).toFixed(1)}% LEFT`,
      fractionLeft
    };
  }

  function computeMonthHorizon(now) {
    const year = now.getFullYear();
    const month = now.getMonth();
    const dayOfMonth = now.getDate();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthName = MONTHS[month];
    const daysLeft = prefs.inclusive ? daysInMonth - dayOfMonth + 1 : daysInMonth - dayOfMonth;
    const fractionLeft = Math.max(0, Math.min(1, daysLeft / daysInMonth));

    return {
      key: 'month',
      tag: 'MONTH PAGE',
      shortLabel: `MONTH (${monthName})`,
      daysLeft,
      caption: daysLeft === 1 ? `DAY LEFT IN ${monthName}` : `DAYS LEFT IN ${monthName}`,
      leftMeta: `DAY ${dayOfMonth} / ${daysInMonth}`,
      subMeta: `${dayOfMonth}/${daysInMonth}`,
      rightMeta: `${(fractionLeft * 100).toFixed(1)}% LEFT`,
      fractionLeft
    };
  }

  function computeWeekHorizon(now) {
    const rawDay = now.getDay();
    const isMonStart = prefs.weekStart !== 'sun';
    const dayOfWeek = isMonStart ? (rawDay === 0 ? 7 : rawDay) : rawDay + 1;
    const totalDays = 7;
    const daysLeft = prefs.inclusive ? totalDays - dayOfWeek + 1 : totalDays - dayOfWeek;
    const fractionLeft = Math.max(0, Math.min(1, daysLeft / totalDays));
    const spanLabel = isMonStart ? 'MON–SUN' : 'SUN–SAT';

    return {
      key: 'week',
      tag: 'WEEK PAGE',
      shortLabel: `WEEK (${spanLabel})`,
      daysLeft,
      caption: daysLeft === 1 ? 'DAY LEFT IN WEEK' : 'DAYS LEFT IN WEEK',
      leftMeta: `DAY ${dayOfWeek} / ${totalDays}`,
      subMeta: `${dayOfWeek}/${totalDays}`,
      rightMeta: `${(fractionLeft * 100).toFixed(1)}% LEFT`,
      fractionLeft
    };
  }

  function triggerPageFlip() {
    els.calendarCard.classList.remove('flipping');
    void els.calendarCard.offsetWidth;
    els.calendarCard.classList.add('flipping');
  }

  function renderSubHorizon(slot, data) {
    const btn = slot === 'A' ? els.subHorizonA : els.subHorizonB;
    const label = slot === 'A' ? els.subLabelA : els.subLabelB;
    const meta = slot === 'A' ? els.subMetaA : els.subMetaB;
    const val = slot === 'A' ? els.subValueA : els.subValueB;
    const unit = slot === 'A' ? els.subUnitA : els.subUnitB;
    const bar = slot === 'A' ? els.subBarA : els.subBarB;

    btn.dataset.horizon = data.key;
    btn.title = `Show ${data.shortLabel} as main focus`;
    label.textContent = data.shortLabel;
    meta.textContent = data.subMeta;
    val.textContent = String(data.daysLeft);
    unit.textContent = data.daysLeft === 1 ? 'DAY LEFT' : 'DAYS LEFT';
    bar.style.transform = `scaleX(${data.fractionLeft.toFixed(4)})`;
  }

  function renderCalendar(now) {
    const dateKey = toISODateLocal(now);
    if (lastDateKey && lastDateKey !== dateKey) {
      triggerPageFlip();
    }
    lastDateKey = dateKey;

    const horizons = {
      year: computeYearHorizon(now),
      month: computeMonthHorizon(now),
      week: computeWeekHorizon(now)
    };

    const primaryKey = horizons[prefs.focus] ? prefs.focus : 'year';
    const primary = horizons[primaryKey];
    const [subAKey, subBKey] = ['year', 'month', 'week'].filter((k) => k !== primaryKey);

    els.calendarTag.textContent = primary.tag;
    els.normalDate.textContent = formatNormalDate(now);
    els.normalDate.setAttribute('datetime', dateKey);
    els.daysRemaining.textContent = String(primary.daysLeft);
    els.daysCaption.textContent = primary.caption;
    els.dayProgressText.textContent = primary.leftMeta;
    els.yearElapsedText.textContent = primary.rightMeta;
    els.yearProgressBar.style.transform = `scaleX(${primary.fractionLeft.toFixed(4)})`;

    renderSubHorizon('A', horizons[subAKey]);
    renderSubHorizon('B', horizons[subBKey]);
  }

  function renderClock(now) {
    const h = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();
    const ms = now.getMilliseconds();

    const secElapsed = h * 3600 + m * 60 + s;
    const secRemaining = 86400 - secElapsed;

    const remH = Math.floor(secRemaining / 3600);
    const remM = Math.floor((secRemaining % 3600) / 60);
    const remS = secRemaining % 60;

    els.timeRemaining.textContent = `${pad2(remH)}:${pad2(remM)}:${pad2(remS)}`;
    els.normalTime.textContent = formatNormalTime(now);
    els.normalTime.setAttribute('datetime', `${pad2(h)}:${pad2(m)}:${pad2(s)}`);

    const msElapsed = secElapsed * 1000 + ms;
    const fractionLeft = Math.max(0, Math.min(1, (MS_PER_DAY - msElapsed) / MS_PER_DAY));
    els.dayPercentLeft.textContent = `${(fractionLeft * 100).toFixed(1)}% DAY LEFT`;
    els.dayProgressBar.style.transform = `scaleX(${fractionLeft.toFixed(5)})`;
  }

  function applyPrefs() {
    els.html.setAttribute('data-theme', prefs.theme);
    els.html.setAttribute('data-accent', prefs.accent);
    if (els.themeMeta) {
      els.themeMeta.setAttribute('content', prefs.theme === 'dark' ? '#0b0b0d' : '#efede7');
    }

    els.focusBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.focus === prefs.focus);
    });
    els.cycleBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cycle === prefs.cycle);
    });
    els.weekStartBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.weekstart === prefs.weekStart);
    });
    els.inclusiveBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.inclusive === String(prefs.inclusive));
    });
    els.clockFmtBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.clockfmt === prefs.clockFmt);
    });
    els.accentBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.accent === prefs.accent);
    });
    els.wakeLockBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.wakelock === String(prefs.wakeLock));
    });

    if (els.wakeLockGroup) {
      els.wakeLockGroup.hidden = !('wakeLock' in navigator);
    }

    els.customStartGroup.hidden = prefs.cycle !== 'custom';
    els.customStartInput.value = prefs.customStart;
  }

  let wakeLockSentinel = null;

  async function syncWakeLock() {
    if (!('wakeLock' in navigator)) return;
    if (prefs.wakeLock && document.visibilityState === 'visible') {
      if (!wakeLockSentinel) {
        try {
          wakeLockSentinel = await navigator.wakeLock.request('screen');
          wakeLockSentinel.addEventListener('release', () => {
            wakeLockSentinel = null;
          });
        } catch {
          wakeLockSentinel = null;
        }
      }
    } else if (wakeLockSentinel) {
      try {
        await wakeLockSentinel.release();
      } catch {
        // Ignore release errors.
      }
      wakeLockSentinel = null;
    }
  }

  function toggleTheme() {
    prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark';
    applyPrefs();
    savePrefs();
  }

  function toggleSettings(forceOpen) {
    const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : els.settingsPanel.hidden;
    els.settingsPanel.hidden = !shouldOpen;
    els.settingsBtn.setAttribute('aria-expanded', String(shouldOpen));
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.()
        .then(() => {
          screen.orientation?.lock?.('landscape').catch(() => {});
        })
        .catch(() => {});
    } else {
      screen.orientation?.unlock?.();
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function bindEvents() {
    els.themeBtn.addEventListener('click', toggleTheme);
    els.settingsBtn.addEventListener('click', () => toggleSettings());
    els.closeSettingsBtn.addEventListener('click', () => toggleSettings(false));
    els.fullscreenBtn.addEventListener('click', toggleFullscreen);

    els.focusBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        prefs.focus = btn.dataset.focus;
        applyPrefs();
        savePrefs();
        renderCalendar(new Date());
      });
    });

    [els.subHorizonA, els.subHorizonB].forEach((pill) => {
      pill.addEventListener('click', () => {
        if (!pill.dataset.horizon) return;
        prefs.focus = pill.dataset.horizon;
        applyPrefs();
        savePrefs();
        triggerPageFlip();
        renderCalendar(new Date());
      });
    });

    els.cycleBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        prefs.cycle = btn.dataset.cycle;
        applyPrefs();
        savePrefs();
        renderCalendar(new Date());
      });
    });

    els.weekStartBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        prefs.weekStart = btn.dataset.weekstart;
        applyPrefs();
        savePrefs();
        renderCalendar(new Date());
      });
    });

    els.inclusiveBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        prefs.inclusive = btn.dataset.inclusive === 'true';
        applyPrefs();
        savePrefs();
        renderCalendar(new Date());
      });
    });

    els.clockFmtBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        prefs.clockFmt = btn.dataset.clockfmt;
        applyPrefs();
        savePrefs();
        renderClock(new Date());
      });
    });

    els.accentBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        prefs.accent = btn.dataset.accent;
        applyPrefs();
        savePrefs();
      });
    });

    els.wakeLockBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        prefs.wakeLock = btn.dataset.wakelock === 'true';
        applyPrefs();
        savePrefs();
        syncWakeLock();
      });
    });

    document.addEventListener('visibilitychange', () => {
      syncWakeLock();
    });

    els.customStartInput.addEventListener('change', (e) => {
      if (e.target.value) {
        prefs.customStart = e.target.value;
        savePrefs();
        renderCalendar(new Date());
      }
    });

    document.addEventListener('click', (e) => {
      if (
        !els.settingsPanel.hidden &&
        !els.settingsPanel.contains(e.target) &&
        !els.settingsBtn.contains(e.target)
      ) {
        toggleSettings(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 't') toggleTheme();
      else if (key === 'f') toggleFullscreen();
      else if (key === 's') toggleSettings();
      else if (key === 'escape' && !els.settingsPanel.hidden) toggleSettings(false);
    });
  }

  let lastSecond = -1;
  function tick() {
    const now = new Date();
    renderClock(now);
    const currentSecond = now.getSeconds();
    if (currentSecond !== lastSecond) {
      lastSecond = currentSecond;
      renderCalendar(now);
    }
    requestAnimationFrame(tick);
  }

  applyPrefs();
  bindEvents();
  syncWakeLock();
  const initial = new Date();
  renderCalendar(initial);
  renderClock(initial);
  requestAnimationFrame(tick);

  if (
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.protocol === 'http:')
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();
