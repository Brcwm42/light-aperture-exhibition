/**
 * 《光隙之間｜IN THE APERTURE》主要互動邏輯
 * 包含：採光時刻模擬器、作品篩選搜尋、互動 SVG 平面圖、活動時間軸、
 * 線上預約與動態名額管理、電子票券產生、語音導覽逐字稿與我的看展護照 CRUD
 */
(function () {
  "use strict";

  const DATA = window.EXHIBITION_DATA;
  if (!DATA) return;

  const STORAGE_KEYS = {
    bookings: "aperture_bookings_v1",
    bookmarks: "aperture_bookmarks_v1",
    notes: "aperture_notes_v1",
    theme: "aperture_theme_v1",
  };

  function readStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // ignore quota/private mode errors
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function generateOpenDates(count) {
    const dates = [];
    const weekdays = ["週日", "週一", "週二", "週三", "週四", "週五", "週六"];
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    cursor.setDate(cursor.getDate() + 1);

    while (dates.length < count) {
      if (cursor.getDay() !== 1) {
        const y = cursor.getFullYear();
        const m = String(cursor.getMonth() + 1).padStart(2, "0");
        const d = String(cursor.getDate()).padStart(2, "0");
        dates.push({
          iso: y + "-" + m + "-" + d,
          shortLabel: m + "/" + d,
          fullLabel: y + "/" + m + "/" + d + "（" + weekdays[cursor.getDay()] + "）",
          weekday: weekdays[cursor.getDay()],
        });
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    return dates;
  }

  const OPEN_DATES = generateOpenDates(8);

  const state = {
    theme: readStorage(STORAGE_KEYS.theme, "light"),
    heroMood: "dusk",
    simHour: 16.0,
    galleryZone: "ALL",
    gallerySearch: "",
    activeMapZone: "A",
    activeEventCategory: "talks",
    activeTransitTab: "mrt",
    selectedDate: OPEN_DATES[0].iso,
    selectedSlot: "15:30",
    ticketCounts: { regular: 2, student: 0, audio: 0 },
    bookings: readStorage(STORAGE_KEYS.bookings, []),
    bookmarks: readStorage(STORAGE_KEYS.bookmarks, []),
    notes: readStorage(STORAGE_KEYS.notes, {}),
    activePassTab: "bookings",
    editingBookingId: null,
    activeArtworkIndex: 0,
    activeTicket: null,
    audioPlaying: false,
    audioSoundEnabled: true,
    audioProgress: 0,
    audioTimer: null,
    audioCtx: null,
    heroScene: null,
  };

  if (!Array.isArray(state.bookings)) state.bookings = [];
  if (!Array.isArray(state.bookmarks)) state.bookmarks = [];
  if (!state.notes || typeof state.notes !== "object") state.notes = {};

  function showToast(message, isError) {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const el = document.createElement("div");
    el.className = "toast" + (isError ? " toast--error" : "");
    el.textContent = message;
    container.appendChild(el);
    window.setTimeout(function () {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      el.style.transition = "opacity 0.25s ease, transform 0.25s ease";
      window.setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 260);
    }, 2800);
  }

  function getRemainingQuota(dateIso, slotId, excludeBookingId) {
    const slot = DATA.timeSlots.find(function (s) {
      return s.id === slotId;
    });
    if (!slot) return 0;
    const used = state.bookings.reduce(function (sum, b) {
      if (b.date === dateIso && b.slot === slotId && b.id !== excludeBookingId) {
        return sum + (Number(b.totalCount) || 0);
      }
      return sum;
    }, 0);
    return Math.max(0, slot.baseCapacity - used);
  }

  function getDateRemainingTotal(dateIso) {
    return DATA.timeSlots.reduce(function (sum, s) {
      return sum + getRemainingQuota(dateIso, s.id);
    }, 0);
  }

  function getTotalSelectedTickets() {
    return Object.values(state.ticketCounts).reduce(function (sum, n) {
      return sum + (Number(n) || 0);
    }, 0);
  }

  function getTotalSelectedPrice() {
    return DATA.ticketTypes.reduce(function (sum, t) {
      return sum + t.price * (Number(state.ticketCounts[t.id]) || 0);
    }, 0);
  }

  function formatTicketSummary(ticketsMap) {
    if (!ticketsMap || typeof ticketsMap !== "object") return "";
    return DATA.ticketTypes
      .filter(function (t) {
        return Number(ticketsMap[t.id]) > 0;
      })
      .map(function (t) {
        return t.name + "×" + Number(ticketsMap[t.id]);
      })
      .join(" / ");
  }

  function formatDateDisplay(iso) {
    const found = OPEN_DATES.find(function (d) {
      return d.iso === iso;
    });
    if (found) return found.fullLabel;
    return iso.replace(/-/g, "/");
  }

  function formatHourLabel(hourFloat) {
    const h = Math.floor(hourFloat);
    const m = Math.round((hourFloat - h) * 60);
    return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
  }

  // Theme & Header Navigation
  function applyTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    if (state.theme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    const moon = document.getElementById("theme-icon-moon");
    const sun = document.getElementById("theme-icon-sun");
    if (moon && sun) {
      moon.style.display = state.theme === "dark" ? "none" : "block";
      sun.style.display = state.theme === "dark" ? "block" : "none";
    }
    writeStorage(STORAGE_KEYS.theme, state.theme);
  }

  function initHeaderAndTheme() {
    applyTheme(state.theme);

    const toggle = document.getElementById("theme-toggle");
    if (toggle) {
      toggle.addEventListener("click", function () {
        const next = state.theme === "dark" ? "light" : "dark";
        applyTheme(next);
        if (next === "dark") {
          setHeroMood("night");
          showToast("已切換至夜間光影模式");
        } else {
          setHeroMood("dusk");
          showToast("已切換至白晝策展模式");
        }
      });
    }

    const mobileNav = document.getElementById("mobile-nav");
    const hamburger = document.getElementById("hamburger-btn");
    const closeBtn = document.getElementById("mobile-nav-close");
    const backdrop = document.getElementById("mobile-nav-backdrop");

    function setMobileMenu(open) {
      if (!mobileNav || !hamburger) return;
      mobileNav.classList.toggle("is-open", open);
      mobileNav.setAttribute("aria-hidden", open ? "false" : "true");
      hamburger.setAttribute("aria-expanded", open ? "true" : "false");
    }

    if (hamburger) hamburger.addEventListener("click", function () { setMobileMenu(true); });
    if (closeBtn) closeBtn.addEventListener("click", function () { setMobileMenu(false); });
    if (backdrop) backdrop.addEventListener("click", function () { setMobileMenu(false); });
    document.querySelectorAll(".mobile-nav-link").forEach(function (link) {
      link.addEventListener("click", function () { setMobileMenu(false); });
    });

    const mobilePassBtn = document.getElementById("mobile-open-pass");
    if (mobilePassBtn) {
      mobilePassBtn.addEventListener("click", function () {
        setMobileMenu(false);
        openPassDrawer("bookings");
      });
    }

    const backTop = document.getElementById("back-to-top");
    if (backTop) {
      backTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    const progressBar = document.getElementById("scroll-progress");
    const navLinks = Array.prototype.slice.call(
      document.querySelectorAll(".nav-desktop .nav-link")
    );
    const sections = navLinks
      .map(function (l) {
        const id = l.getAttribute("href");
        return id && id.startsWith("#") ? document.querySelector(id) : null;
      })
      .filter(Boolean);

    window.addEventListener(
      "scroll",
      function () {
        const docHeight =
          document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0;
        if (progressBar) {
          progressBar.style.width = Math.min(100, Math.max(0, pct)) + "%";
        }
        const scrollPos = window.scrollY + 180;
        let currentId = "";
        sections.forEach(function (sec) {
          if (sec.offsetTop <= scrollPos) currentId = "#" + sec.id;
        });
        navLinks.forEach(function (link) {
          link.classList.toggle(
            "is-active",
            link.getAttribute("href") === currentId
          );
        });
      },
      { passive: true }
    );
  }

  // Hero Mood & Light Scene
  function setHeroMood(mood) {
    state.heroMood = mood;
    const hero = document.getElementById("hero");
    if (hero) hero.setAttribute("data-mood", mood);
    document.querySelectorAll(".mood-btn").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-mood") === mood);
    });
    if (state.heroScene && typeof state.heroScene.setMood === "function") {
      state.heroScene.setMood(mood);
    }
  }

  function initHero() {
    if (typeof window.initHeroLightScene === "function") {
      state.heroScene = window.initHeroLightScene("hero-light-canvas");
    }
    document.querySelectorAll(".mood-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setHeroMood(btn.getAttribute("data-mood"));
      });
    });
  }

  // Core Interactive: Daylight Aperture Simulator
  let currentSimRecommendedSlot = "15:30";

  function updateSimulator(hourFloat) {
    state.simHour = Math.min(20, Math.max(6, Number(hourFloat)));

    const timeDisplay = document.getElementById("sim-time-display");
    const phaseDisplay = document.getElementById("sim-phase-display");
    const kelvinEl = document.getElementById("sim-kelvin");
    const altitudeEl = document.getElementById("sim-altitude");
    const zoneRecEl = document.getElementById("sim-zone-rec");
    const descEl = document.getElementById("sim-desc-text");
    const angleLabel = document.getElementById("sim-angle-label");
    const beam = document.getElementById("sim-beam");
    const floorPatch = document.getElementById("sim-floor-patch");
    const sunOrb = document.getElementById("sim-sun-orb");
    const sky1 = document.getElementById("sim-sky-stop-1");
    const sky2 = document.getElementById("sim-sky-stop-2");
    const beam1 = document.getElementById("sim-beam-stop-1");
    const beam2 = document.getElementById("sim-beam-stop-2");
    const roomBg = document.getElementById("sim-room-bg");
    const nightSpot = document.getElementById("sim-night-spot");

    if (timeDisplay) timeDisplay.textContent = formatHourLabel(state.simHour);

    const dayRatio = Math.min(1, Math.max(0, (state.simHour - 6) / 12));
    const isNight = state.simHour >= 18;
    const altDeg = isNight
      ? 0
      : Math.round(Math.max(8, Math.sin(dayRatio * Math.PI) * 76));

    const sunX = 160 + dayRatio * 640;
    const sunY = isNight ? 18 : 88 - Math.sin(dayRatio * Math.PI) * 62;
    if (sunOrb) {
      sunOrb.setAttribute("cx", String(Math.round(sunX)));
      sunOrb.setAttribute("cy", String(Math.round(sunY)));
      sunOrb.setAttribute("opacity", isNight ? "0" : "0.88");
    }

    const shift = (0.5 - dayRatio) * 380;
    const fx1 = Math.max(126, Math.min(700, 410 + shift));
    const fx2 = Math.max(fx1 + 90, Math.min(834, 550 + shift));

    let phase = "";
    let kelvin = "";
    let zoneRec = "";
    let desc = "";
    let recSlot = "15:30";
    let skyTop = "#D7C7B2";
    let skyBot = "#EFE7DB";
    let beamColor = "#E5A663";
    let wallFill = "#ECE8DF";
    let beamOpacity = "0.72";

    if (state.simHour < 9.5) {
      phase = "晨曦漫射時刻";
      kelvin = "4600 K";
      zoneRec = "B 區稜鏡";
      recSlot = "10:00";
      desc = "清晨柔和斜光由東側天窗進入，光影層次溫潤清淡，適合靜觀 B 區水晶稜鏡在白灰泥牆上展開的細緻色散。";
      skyTop = "#B7C8CE";
      skyBot = "#ECE8DF";
      beamColor = "#B8DCE2";
      wallFill = "#E7EAEC";
    } else if (state.simHour < 12) {
      phase = "清透晨光時刻";
      kelvin = "5200 K";
      zoneRec = "B 區水鏡";
      recSlot = "10:00";
      desc = "空氣清澈且陽光仰角漸高，光線垂直折射至玄武岩水鏡池，天花板上的金色焦散波紋邊界最為銳利清楚。";
      skyTop = "#AFC6CE";
      skyBot = "#F0EFEA";
      beamColor = "#D6EAEB";
      wallFill = "#F0EFEA";
    } else if (state.simHour < 14.5) {
      phase = "正午頂光時刻";
      kelvin = "5800 K";
      zoneRec = "S 區中庭";
      recSlot = "13:00";
      desc = "高角度頂光如柱狀垂直落下，天光開口輪廓精準投影於石材地坪，空間呈現最純粹理性的建築比例。";
      skyTop = "#BDD1D8";
      skyBot = "#F5F3EE";
      beamColor = "#F7F3E8";
      wallFill = "#F4F2EC";
    } else if (state.simHour < 17.5) {
      phase = "暖琥珀斜光時刻";
      kelvin = "3600 K";
      zoneRec = "A 區光廊";
      recSlot = "15:30";
      desc = "午後斜射陽光以低角度切入狹縫長廊，暖琥珀色光帶沿著洞石與清水模牆面拉長，最適合預約 15:30「斜光場」細看光影邊緣。";
      skyTop = "#D6BFA4";
      skyBot = "#F0E4D4";
      beamColor = "#E5A663";
      wallFill = "#EAE3D7";
    } else if (state.simHour < 18.25) {
      phase = "暮藍交界時刻";
      kelvin = "3200 K";
      zoneRec = "S 區圓洞";
      recSlot = "15:30";
      desc = "天空色溫轉向靜謐灰藍，最後一道暖金圓盤斜落於中庭石灰岩長凳旁，是最具詩意的日夜交會時分。";
      skyTop = "#7A8796";
      skyBot = "#C7B29F";
      beamColor = "#D69557";
      beamOpacity = "0.48";
      wallFill = "#C9C3B8";
    } else {
      phase = "夜間微光時刻";
      kelvin = "2900 K";
      zoneRec = "C 區光擺";
      recSlot = "18:30";
      desc = "自然光退場後，館內啟動低照度線性導引光與 C 區黃銅動力雕塑聚光，陰影幾何與低頻泛音共振的張力達到最高。";
      skyTop = "#222831";
      skyBot = "#383F49";
      beamColor = "#D7A162";
      beamOpacity = "0.0";
      wallFill = "#33312C";
    }

    currentSimRecommendedSlot = recSlot;

    if (phaseDisplay) phaseDisplay.textContent = phase;
    if (kelvinEl) kelvinEl.textContent = kelvin;
    if (altitudeEl) altitudeEl.textContent = isNight ? "夜間人工光" : altDeg + "°";
    if (zoneRecEl) zoneRecEl.textContent = zoneRec;
    if (descEl) descEl.textContent = desc;
    if (angleLabel) {
      angleLabel.textContent = isNight ? "NIGHT MODE 2900K" : "ALTITUDE " + altDeg + "°";
      angleLabel.setAttribute("fill", isNight ? "#E3A767" : "#5E5C56");
    }

    if (sky1) sky1.setAttribute("stop-color", skyTop);
    if (sky2) sky2.setAttribute("stop-color", skyBot);
    if (beam1) {
      beam1.setAttribute("stop-color", beamColor);
      beam1.setAttribute("stop-opacity", beamOpacity);
    }
    if (beam2) {
      beam2.setAttribute("stop-color", beamColor);
      beam2.setAttribute("stop-opacity", isNight ? "0" : "0.08");
    }
    if (roomBg) roomBg.setAttribute("fill", wallFill);
    if (beam) {
      beam.setAttribute(
        "points",
        "410,58 550,58 " + Math.round(fx2) + ",290 " + Math.round(fx1) + ",290"
      );
    }
    if (floorPatch) {
      floorPatch.setAttribute("x1", String(Math.round(fx1)));
      floorPatch.setAttribute("x2", String(Math.round(fx2)));
      floorPatch.setAttribute("stroke", beamColor);
      floorPatch.setAttribute("opacity", isNight ? "0" : "0.78");
    }
    if (nightSpot) {
      nightSpot.setAttribute("opacity", isNight ? "0.28" : "0");
    }

    document.querySelectorAll(".preset-pill").forEach(function (btn) {
      const h = Number(btn.getAttribute("data-hour"));
      btn.classList.toggle("is-active", Math.abs(h - state.simHour) < 0.26);
    });
  }

  function initSimulator() {
    const slider = document.getElementById("sim-hour-slider");
    if (slider) {
      slider.addEventListener("input", function () {
        updateSimulator(slider.value);
      });
    }
    document.querySelectorAll(".preset-pill").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const h = Number(btn.getAttribute("data-hour"));
        if (slider) slider.value = String(h);
        updateSimulator(h);
      });
    });
    const bookSlotBtn = document.getElementById("sim-book-slot-btn");
    if (bookSlotBtn) {
      bookSlotBtn.addEventListener("click", function () {
        state.selectedSlot = currentSimRecommendedSlot;
        renderBookingSlots();
        updateBookingSummary();
        const section = document.getElementById("booking");
        if (section) section.scrollIntoView({ behavior: "smooth" });
        showToast("已帶入推薦時段 " + currentSimRecommendedSlot);
      });
    }
    updateSimulator(state.simHour);
  }

  // Gallery Rendering, Filter & Search
  function isBookmarked(artworkId) {
    return state.bookmarks.indexOf(artworkId) !== -1;
  }

  function toggleBookmark(artworkId) {
    const idx = state.bookmarks.indexOf(artworkId);
    if (idx === -1) {
      state.bookmarks.push(artworkId);
      showToast("已加入我的策展清單");
    } else {
      state.bookmarks.splice(idx, 1);
      showToast("已從策展清單移除");
    }
    writeStorage(STORAGE_KEYS.bookmarks, state.bookmarks);
    renderGallery();
    updatePassBadge();
    const drawer = document.getElementById("pass-drawer");
    if (drawer && drawer.classList.contains("is-open")) {
      renderPassDrawer();
    }
    const lbBtn = document.getElementById("lightbox-bookmark-btn");
    const activeArt = DATA.artworks[state.activeArtworkIndex];
    if (lbBtn && activeArt && activeArt.id === artworkId) {
      lbBtn.textContent = isBookmarked(artworkId) ? "★ 已收藏" : "☆ 收藏";
    }
  }

  function getFilteredArtworks() {
    const q = state.gallerySearch.trim().toLowerCase();
    return DATA.artworks.filter(function (art) {
      const zoneMatch =
        state.galleryZone === "ALL" || art.zone === state.galleryZone;
      if (!zoneMatch) return false;
      if (!q) return true;
      const haystack = [
        art.title,
        art.subtitle,
        art.artist,
        art.medium,
        art.zoneLabel,
        art.summary,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.indexOf(q) !== -1;
    });
  }

  function renderGallery() {
    const grid = document.getElementById("gallery-grid");
    const countEl = document.getElementById("gallery-count");
    const resetBtn = document.getElementById("gallery-reset-btn");
    if (!grid) return;

    const list = getFilteredArtworks();
    if (countEl) {
      countEl.textContent =
        "顯示 " + list.length + " / " + DATA.artworks.length + " 件作品";
    }
    if (resetBtn) {
      resetBtn.style.display =
        state.galleryZone !== "ALL" || state.gallerySearch.trim() !== ""
          ? "inline-flex"
          : "none";
    }

    if (list.length === 0) {
      grid.innerHTML =
        '<div class="empty-state">' +
        "<p>找不到符合目前篩選條件的作品，試試清除關鍵字或切換回全部展區。</p>" +
        '<button type="button" class="btn btn--secondary btn--sm" id="empty-reset-gallery">顯示全部作品</button>' +
        "</div>";
      const emptyBtn = document.getElementById("empty-reset-gallery");
      if (emptyBtn) emptyBtn.addEventListener("click", resetGalleryFilters);
      return;
    }

    grid.innerHTML = list
      .map(function (art) {
        const saved = isBookmarked(art.id);
        return (
          '<article class="artwork-card" data-artwork-id="' +
          escapeHtml(art.id) +
          '">' +
          '<div class="artwork-card__media" data-open-artwork="' +
          escapeHtml(art.id) +
          '">' +
          '<img src="' +
          escapeHtml(art.image) +
          '" alt="' +
          escapeHtml(art.title + " — " + art.artist) +
          '" loading="lazy">' +
          '<span class="artwork-card__zone">' +
          escapeHtml(art.zoneLabel) +
          "</span>" +
          '<button type="button" class="bookmark-btn ' +
          (saved ? "is-saved" : "") +
          '" data-bookmark-id="' +
          escapeHtml(art.id) +
          '" aria-label="' +
          (saved ? "取消收藏" : "收藏") +
          escapeHtml(art.title) +
          '">' +
          (saved ? "★" : "☆") +
          "</button>" +
          "</div>" +
          '<div class="artwork-card__body">' +
          '<div class="artwork-card__top">' +
          '<span class="artwork-card__code">WORK ' +
          escapeHtml(art.code) +
          "</span>" +
          '<span class="artwork-card__duration">約 ' +
          art.durationMin +
          " min</span>" +
          "</div>" +
          '<h3 class="artwork-card__title" data-open-artwork="' +
          escapeHtml(art.id) +
          '">' +
          escapeHtml(art.title) +
          "</h3>" +
          '<p class="artwork-card__artist">' +
          escapeHtml(art.artist) +
          "｜" +
          escapeHtml(art.year) +
          "</p>" +
          '<p class="artwork-card__summary">' +
          escapeHtml(art.summary) +
          "</p>" +
          '<div class="artwork-card__foot">' +
          '<span class="artwork-card__medium">' +
          escapeHtml(art.medium) +
          "</span>" +
          '<button type="button" class="link-arrow" data-open-artwork="' +
          escapeHtml(art.id) +
          '">導覽 →</button>' +
          "</div>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");

    grid.querySelectorAll("[data-bookmark-id]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        toggleBookmark(btn.getAttribute("data-bookmark-id"));
      });
    });

    grid.querySelectorAll("[data-open-artwork]").forEach(function (el) {
      el.addEventListener("click", function () {
        openArtworkModal(el.getAttribute("data-open-artwork"));
      });
    });
  }

  function resetGalleryFilters() {
    state.galleryZone = "ALL";
    state.gallerySearch = "";
    const input = document.getElementById("gallery-search");
    const clearBtn = document.getElementById("gallery-search-clear");
    if (input) input.value = "";
    if (clearBtn) clearBtn.classList.remove("is-visible");
    document.querySelectorAll("#gallery-filters .filter-pill").forEach(function (p) {
      p.classList.toggle("is-active", p.getAttribute("data-zone") === "ALL");
    });
    renderGallery();
  }

  function initGallery() {
    document
      .querySelectorAll("#gallery-filters .filter-pill")
      .forEach(function (pill) {
        pill.addEventListener("click", function () {
          state.galleryZone = pill.getAttribute("data-zone");
          document
            .querySelectorAll("#gallery-filters .filter-pill")
            .forEach(function (p) {
              p.classList.toggle("is-active", p === pill);
            });
          renderGallery();
        });
      });

    const input = document.getElementById("gallery-search");
    const clearBtn = document.getElementById("gallery-search-clear");
    if (input) {
      input.addEventListener("input", function () {
        state.gallerySearch = input.value;
        if (clearBtn) {
          clearBtn.classList.toggle("is-visible", input.value.length > 0);
        }
        renderGallery();
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        state.gallerySearch = "";
        if (input) {
          input.value = "";
          input.focus();
        }
        clearBtn.classList.remove("is-visible");
        renderGallery();
      });
    }
    const resetBtn = document.getElementById("gallery-reset-btn");
    if (resetBtn) resetBtn.addEventListener("click", resetGalleryFilters);

    renderGallery();
  }

  // Artwork Lightbox & Audio Guide Simulator
  function stopAudioGuide() {
    state.audioPlaying = false;
    if (state.audioTimer) {
      window.clearInterval(state.audioTimer);
      state.audioTimer = null;
    }
    const playBtn = document.getElementById("audio-play-btn");
    if (playBtn) {
      playBtn.classList.remove("is-playing");
      playBtn.textContent = "▶ 播放導覽";
    }
  }

  function playSoftChime() {
    if (!state.audioSoundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!state.audioCtx) state.audioCtx = new AudioCtx();
      const ctx = state.audioCtx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(528, ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.04, ctx.currentTime + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.25);
    } catch (e) {
      // ignore audio context restrictions
    }
  }

  function renderAudioSteps(artwork, activeIdx) {
    const stepsEl = document.getElementById("audio-steps");
    if (!stepsEl) return;
    stepsEl.innerHTML = artwork.audioGuideSteps
      .map(function (st, i) {
        return (
          '<div class="audio-step ' +
          (i === activeIdx ? "is-active" : "") +
          '" data-audio-step="' +
          i +
          '">' +
          "<strong>" +
          escapeHtml(st.time) +
          "｜" +
          escapeHtml(st.title) +
          "</strong>" +
          "<div>" +
          escapeHtml(st.text) +
          "</div>" +
          "</div>"
        );
      })
      .join("");

    stepsEl.querySelectorAll("[data-audio-step]").forEach(function (el) {
      el.addEventListener("click", function () {
        const idx = Number(el.getAttribute("data-audio-step"));
        state.audioProgress = Math.round((idx / 3) * 100) + 4;
        const bar = document.getElementById("audio-bar-fill");
        if (bar) bar.style.width = state.audioProgress + "%";
        renderAudioSteps(artwork, idx);
        playSoftChime();
      });
    });
  }

  function renderLightboxContent() {
    const art = DATA.artworks[state.activeArtworkIndex];
    if (!art) return;
    stopAudioGuide();
    state.audioProgress = 0;

    const img = document.getElementById("lightbox-img");
    const title = document.getElementById("lightbox-title");
    const subtitle = document.getElementById("lightbox-subtitle");
    const counter = document.getElementById("lightbox-counter");
    const specs = document.getElementById("lightbox-specs");
    const noteCur = document.getElementById("lightbox-note-curatorial");
    const tip = document.getElementById("lightbox-tip");
    const bmBtn = document.getElementById("lightbox-bookmark-btn");
    const bar = document.getElementById("audio-bar-fill");
    const noteInput = document.getElementById("lightbox-user-note");
    const noteStatus = document.getElementById("lightbox-note-status");

    if (img) {
      img.src = art.image;
      img.alt = art.title + " — " + art.artist;
    }
    if (title) title.textContent = art.title;
    if (subtitle) subtitle.textContent = art.subtitle;
    if (counter) counter.textContent = art.code + " / 0" + DATA.artworks.length;
    if (specs) {
      specs.innerHTML =
        "<div><span>藝術家</span><strong>" +
        escapeHtml(art.artist) +
        "</strong></div>" +
        "<div><span>展區位置</span><strong>" +
        escapeHtml(art.zoneLabel) +
        "</strong></div>" +
        "<div><span>作品媒材</span><strong>" +
        escapeHtml(art.medium) +
        "</strong></div>" +
        "<div><span>空間尺度</span><strong>" +
        escapeHtml(art.dimensions) +
        "</strong></div>";
    }
    if (noteCur) noteCur.textContent = art.curatorialNote;
    if (tip) tip.textContent = "觀展與拍攝建議：" + art.lightTip;
    if (bmBtn) bmBtn.textContent = isBookmarked(art.id) ? "★ 已收藏" : "☆ 收藏";
    if (bar) bar.style.width = "0%";
    renderAudioSteps(art, 0);

    const savedNote = state.notes[art.id] || "";
    if (noteInput) noteInput.value = savedNote;
    if (noteStatus) {
      noteStatus.textContent = savedNote ? "已載入上次儲存的筆記" : "尚未輸入筆記";
    }
  }

  function openArtworkModal(artworkId) {
    const idx = DATA.artworks.findIndex(function (a) {
      return a.id === artworkId;
    });
    state.activeArtworkIndex = idx >= 0 ? idx : 0;
    renderLightboxContent();
    const modal = document.getElementById("artwork-modal");
    if (modal) {
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
    }
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (modalId === "artwork-modal") stopAudioGuide();
  }

  function initModals() {
    document.querySelectorAll("[data-close-modal]").forEach(function (el) {
      el.addEventListener("click", function () {
        closeModal(el.getAttribute("data-close-modal"));
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeModal("artwork-modal");
        closeModal("ticket-modal");
        closePassDrawer();
      }
    });

    const prevBtn = document.getElementById("lightbox-prev");
    const nextBtn = document.getElementById("lightbox-next");
    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        state.activeArtworkIndex =
          (state.activeArtworkIndex - 1 + DATA.artworks.length) %
          DATA.artworks.length;
        renderLightboxContent();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        state.activeArtworkIndex =
          (state.activeArtworkIndex + 1) % DATA.artworks.length;
        renderLightboxContent();
      });
    }

    const bmBtn = document.getElementById("lightbox-bookmark-btn");
    if (bmBtn) {
      bmBtn.addEventListener("click", function () {
        const art = DATA.artworks[state.activeArtworkIndex];
        if (art) toggleBookmark(art.id);
      });
    }

    const saveNoteBtn = document.getElementById("lightbox-save-note");
    if (saveNoteBtn) {
      saveNoteBtn.addEventListener("click", function () {
        const art = DATA.artworks[state.activeArtworkIndex];
        const noteInput = document.getElementById("lightbox-user-note");
        const noteStatus = document.getElementById("lightbox-note-status");
        if (!art || !noteInput) return;
        const val = noteInput.value.trim();
        if (val) {
          state.notes[art.id] = val;
          if (!isBookmarked(art.id)) {
            state.bookmarks.push(art.id);
            writeStorage(STORAGE_KEYS.bookmarks, state.bookmarks);
            updatePassBadge();
            renderGallery();
          }
          if (noteStatus) noteStatus.textContent = "筆記已儲存並同步至護照";
          showToast("已儲存《" + art.title + "》觀展筆記");
        } else {
          delete state.notes[art.id];
          if (noteStatus) noteStatus.textContent = "已清除筆記";
          showToast("已清除筆記內容");
        }
        writeStorage(STORAGE_KEYS.notes, state.notes);
      });
    }

    const soundBtn = document.getElementById("audio-sound-toggle");
    if (soundBtn) {
      soundBtn.addEventListener("click", function () {
        state.audioSoundEnabled = !state.audioSoundEnabled;
        soundBtn.textContent = state.audioSoundEnabled ? "音效：開" : "音效：關";
      });
    }

    const playBtn = document.getElementById("audio-play-btn");
    if (playBtn) {
      playBtn.addEventListener("click", function () {
        const art = DATA.artworks[state.activeArtworkIndex];
        if (!art) return;
        if (state.audioPlaying) {
          stopAudioGuide();
          return;
        }
        state.audioPlaying = true;
        playBtn.classList.add("is-playing");
        playBtn.textContent = "❚❚ 暫停導覽";
        playSoftChime();
        const bar = document.getElementById("audio-bar-fill");
        let lastStep = -1;
        state.audioTimer = window.setInterval(function () {
          state.audioProgress += 2;
          if (state.audioProgress > 100) {
            state.audioProgress = 0;
            stopAudioGuide();
            if (bar) bar.style.width = "0%";
            showToast("本件作品導覽播放完畢");
            return;
          }
          if (bar) bar.style.width = state.audioProgress + "%";
          const stepIdx = Math.min(2, Math.floor(state.audioProgress / 34));
          if (stepIdx !== lastStep) {
            lastStep = stepIdx;
            renderAudioSteps(art, stepIdx);
          }
        }, 300);
      });
    }
  }

  // Interactive Floorplan & Program Timeline
  function renderZoneDetail(zoneId) {
    const card = document.getElementById("zone-detail-card");
    const zone = DATA.zones.find(function (z) {
      return z.id === zoneId;
    });
    if (!card || !zone) return;

    const statusClass =
      zone.crowdLevel === "low" ? "status-chip--low" : "status-chip--medium";
    const linkedArtworks = zone.artworkIds
      .map(function (id) {
        return DATA.artworks.find(function (a) {
          return a.id === id;
        });
      })
      .filter(Boolean);

    card.innerHTML =
      "<div>" +
      '<div class="zone-detail__meta">' +
      '<span class="status-chip ' +
      statusClass +
      '">● 人流：' +
      escapeHtml(zone.crowdLabel) +
      "</span>" +
      '<span style="font-family:var(--font-mono);font-size:12px;color:var(--ink-muted);">' +
      escapeHtml(zone.floorArea) +
      "</span>" +
      "</div>" +
      "<h3>" +
      escapeHtml(zone.name) +
      "</h3>" +
      '<p class="zone-detail__en">' +
      escapeHtml(zone.englishName) +
      "</p>" +
      '<p class="zone-detail__desc">' +
      escapeHtml(zone.description) +
      "</p>" +
      '<div class="zone-detail__specs">' +
      '<div class="spec-box"><span>最佳觀展時段</span><strong>' +
      escapeHtml(zone.bestTime) +
      "</strong></div>" +
      '<div class="spec-box"><span>收錄作品數</span><strong>' +
      linkedArtworks.length +
      " 件代表作</strong></div>" +
      "</div>" +
      '<ul class="zone-highlights">' +
      zone.highlights
        .map(function (h) {
          return "<li>" + escapeHtml(h) + "</li>";
        })
        .join("") +
      "</ul>" +
      "</div>" +
      '<div class="zone-artworks">' +
      '<span class="zone-artworks__label">本區作品快速導覽</span>' +
      linkedArtworks
        .map(function (art) {
          return (
            '<button type="button" class="zone-artwork-link" data-zone-open-art="' +
            escapeHtml(art.id) +
            '">' +
            "<span>" +
            escapeHtml(art.code) +
            "｜" +
            escapeHtml(art.title) +
            "</span>" +
            "<span>→</span>" +
            "</button>"
          );
        })
        .join("") +
      "</div>";

    card.querySelectorAll("[data-zone-open-art]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openArtworkModal(btn.getAttribute("data-zone-open-art"));
      });
    });
  }

  function selectMapZone(zoneId) {
    state.activeMapZone = zoneId;
    document.querySelectorAll(".map-zone").forEach(function (el) {
      el.classList.toggle(
        "is-active",
        el.getAttribute("data-zone-id") === zoneId
      );
    });
    renderZoneDetail(zoneId);
  }

  function renderTimeline() {
    const listEl = document.getElementById("timeline-list");
    if (!listEl) return;
    const filtered = DATA.events.filter(function (ev) {
      return ev.category === state.activeEventCategory;
    });

    listEl.innerHTML = filtered
      .map(function (ev) {
        const dObj =
          OPEN_DATES[ev.dateOffset % OPEN_DATES.length] || OPEN_DATES[0];
        return (
          '<article class="timeline-item">' +
          '<div class="timeline-date">' +
          "<strong>" +
          escapeHtml(dObj.shortLabel) +
          "（" +
          escapeHtml(dObj.weekday.replace("週", "")) +
          "）</strong>" +
          "<span>" +
          escapeHtml(ev.slotTime) +
          " 場次</span>" +
          "</div>" +
          '<div class="timeline-body">' +
          "<h4>" +
          escapeHtml(ev.title) +
          "</h4>" +
          '<div class="timeline-meta">' +
          escapeHtml(ev.speaker) +
          " ・ " +
          escapeHtml(ev.location) +
          " ・ 名額 " +
          ev.quota +
          " 位</div>" +
          "<p>" +
          escapeHtml(ev.description) +
          "</p>" +
          "</div>" +
          '<button type="button" class="btn btn--secondary btn--sm" data-book-event-date="' +
          escapeHtml(dObj.iso) +
          '" data-book-event-slot="' +
          escapeHtml(ev.slotTime) +
          '" data-book-event-title="' +
          escapeHtml(ev.title) +
          '">一鍵預約此場</button>' +
          "</article>"
        );
      })
      .join("");

    listEl.querySelectorAll("[data-book-event-date]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.selectedDate = btn.getAttribute("data-book-event-date");
        state.selectedSlot = btn.getAttribute("data-book-event-slot");
        const noteEl = document.getElementById("booking-note");
        if (noteEl) {
          noteEl.value = "參加活動：" + btn.getAttribute("data-book-event-title");
        }
        renderBookingDates();
        renderBookingSlots();
        updateBookingSummary();
        const bookingSection = document.getElementById("booking");
        if (bookingSection) {
          bookingSection.scrollIntoView({ behavior: "smooth" });
        }
        showToast("已將活動日期與時段帶入預約表單");
      });
    });
  }

  function initFloorplanAndEvents() {
    document.querySelectorAll(".map-zone").forEach(function (el) {
      el.addEventListener("click", function () {
        selectMapZone(el.getAttribute("data-zone-id"));
      });
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectMapZone(el.getAttribute("data-zone-id"));
        }
      });
    });
    selectMapZone(state.activeMapZone);

    document.querySelectorAll("#event-tabs .tab-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.activeEventCategory = btn.getAttribute("data-category");
        document
          .querySelectorAll("#event-tabs .tab-btn")
          .forEach(function (b) {
            const active = b === btn;
            b.classList.toggle("is-active", active);
            b.setAttribute("aria-selected", active ? "true" : "false");
          });
        renderTimeline();
      });
    });
    renderTimeline();
  }

  // Online Booking & E-Ticket Generator
  function renderBookingDates() {
    const container = document.getElementById("booking-dates");
    if (!container) return;
    container.innerHTML = OPEN_DATES.map(function (d) {
      const rem = getDateRemainingTotal(d.iso);
      const selected = d.iso === state.selectedDate;
      return (
        '<button type="button" class="date-card ' +
        (selected ? "is-selected" : "") +
        '" data-date="' +
        escapeHtml(d.iso) +
        '">' +
        '<span class="date-card__weekday">' +
        escapeHtml(d.weekday) +
        "</span>" +
        '<span class="date-card__day">' +
        escapeHtml(d.shortLabel) +
        "</span>" +
        '<span class="date-card__quota">餘 ' +
        rem +
        " 席</span>" +
        "</button>"
      );
    }).join("");

    container.querySelectorAll("[data-date]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.selectedDate = btn.getAttribute("data-date");
        renderBookingDates();
        renderBookingSlots();
        updateBookingSummary();
      });
    });
  }

  function renderBookingSlots() {
    const container = document.getElementById("booking-slots");
    if (!container) return;

    const currentRem = getRemainingQuota(state.selectedDate, state.selectedSlot);
    if (currentRem === 0) {
      const alt = DATA.timeSlots.find(function (s) {
        return getRemainingQuota(state.selectedDate, s.id) > 0;
      });
      if (alt) state.selectedSlot = alt.id;
    }

    container.innerHTML = DATA.timeSlots
      .map(function (s) {
        const rem = getRemainingQuota(state.selectedDate, s.id);
        const selected = s.id === state.selectedSlot && rem > 0;
        return (
          '<button type="button" class="slot-card ' +
          (selected ? "is-selected" : "") +
          '" data-slot="' +
          escapeHtml(s.id) +
          '" ' +
          (rem === 0 ? "disabled" : "") +
          ">" +
          '<div class="slot-card__top">' +
          '<span class="slot-card__time">' +
          escapeHtml(s.label) +
          "</span>" +
          '<span class="slot-card__badge">' +
          (rem === 0 ? "已額滿" : escapeHtml(s.tag) + "｜餘 " + rem) +
          "</span>" +
          "</div>" +
          '<span class="slot-card__desc">' +
          escapeHtml(s.moodDesc) +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    container.querySelectorAll("[data-slot]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.selectedSlot = btn.getAttribute("data-slot");
        renderBookingSlots();
        updateBookingSummary();
      });
    });
  }

  function renderBookingTickets() {
    const container = document.getElementById("booking-tickets");
    if (!container) return;
    const totalCount = getTotalSelectedTickets();
    container.innerHTML = DATA.ticketTypes
      .map(function (t) {
        const qty = Number(state.ticketCounts[t.id]) || 0;
        return (
          '<div class="ticket-row">' +
          '<div class="ticket-row__info">' +
          "<strong>" +
          escapeHtml(t.name) +
          "</strong>" +
          "<span>" +
          escapeHtml(t.note) +
          "</span>" +
          "</div>" +
          '<div class="ticket-row__right">' +
          '<span class="ticket-price">NT$ ' +
          t.price +
          "</span>" +
          '<div class="stepper">' +
          '<button type="button" data-ticket-dec="' +
          escapeHtml(t.id) +
          '" aria-label="減少' +
          escapeHtml(t.name) +
          '" ' +
          (qty <= 0 ? "disabled" : "") +
          ">−</button>" +
          "<span>" +
          qty +
          "</span>" +
          '<button type="button" data-ticket-inc="' +
          escapeHtml(t.id) +
          '" aria-label="增加' +
          escapeHtml(t.name) +
          '" ' +
          (totalCount >= 8 ? "disabled" : "") +
          ">+</button>" +
          "</div>" +
          "</div>" +
          "</div>"
        );
      })
      .join("");

    container.querySelectorAll("[data-ticket-dec]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-ticket-dec");
        state.ticketCounts[id] = Math.max(0, (state.ticketCounts[id] || 0) - 1);
        renderBookingTickets();
        updateBookingSummary();
      });
    });
    container.querySelectorAll("[data-ticket-inc]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-ticket-inc");
        if (getTotalSelectedTickets() >= 8) {
          showToast("單筆預約上限為 8 張", true);
          return;
        }
        state.ticketCounts[id] = (state.ticketCounts[id] || 0) + 1;
        renderBookingTickets();
        updateBookingSummary();
      });
    });
  }

  function updateBookingSummary() {
    const dateEl = document.getElementById("summary-date");
    const slotEl = document.getElementById("summary-slot");
    const ticketsEl = document.getElementById("summary-tickets");
    const countEl = document.getElementById("summary-count");
    const remEl = document.getElementById("summary-remaining");
    const totalEl = document.getElementById("summary-total");

    const slotObj = DATA.timeSlots.find(function (s) {
      return s.id === state.selectedSlot;
    });
    const parts = DATA.ticketTypes
      .filter(function (t) {
        return (state.ticketCounts[t.id] || 0) > 0;
      })
      .map(function (t) {
        return t.name + " ×" + state.ticketCounts[t.id];
      });
    const totalCount = getTotalSelectedTickets();
    const rem = getRemainingQuota(state.selectedDate, state.selectedSlot);

    if (dateEl) dateEl.textContent = formatDateDisplay(state.selectedDate);
    if (slotEl) slotEl.textContent = slotObj ? slotObj.label : "—";
    if (ticketsEl) ticketsEl.textContent = parts.length ? parts.join("、") : "尚未選擇";
    if (countEl) countEl.textContent = totalCount + " 位";
    if (remEl) {
      remEl.textContent = rem + " 位";
      remEl.style.color =
        totalCount > rem ? "var(--danger)" : "var(--ink-primary)";
    }
    if (totalEl) {
      totalEl.textContent =
        "NT$ " + getTotalSelectedPrice().toLocaleString("zh-TW");
    }
  }

  function setFieldError(fieldKey, msg) {
    const wrapper = document.getElementById("field-" + fieldKey);
    const err = document.getElementById("error-" + fieldKey);
    if (wrapper) wrapper.classList.toggle("has-error", Boolean(msg));
    if (err) err.textContent = msg || "";
  }

  function validateBookingForm() {
    const nameInput = document.getElementById("booking-name");
    const phoneInput = document.getElementById("booking-phone");
    const emailInput = document.getElementById("booking-email");
    const globalErr = document.getElementById("booking-global-error");

    const name = nameInput ? nameInput.value.trim() : "";
    const phoneRaw = phoneInput ? phoneInput.value.replace(/[\s-]/g, "") : "";
    const email = emailInput ? emailInput.value.trim() : "";
    const count = getTotalSelectedTickets();
    const rem = getRemainingQuota(state.selectedDate, state.selectedSlot);

    let ok = true;
    let globalMsg = "";

    if (count <= 0) {
      globalMsg = "請至少選擇 1 張門票。";
      ok = false;
    } else if (count > rem) {
      globalMsg =
        "此時段目前僅剩 " + rem + " 位名額，請減少張數或改選其他時段。";
      ok = false;
    }

    if (globalErr) {
      globalErr.textContent = globalMsg;
      globalErr.classList.toggle("is-visible", Boolean(globalMsg));
    }

    if (name.length < 2) {
      setFieldError("name", "請填寫至少 2 個字的聯絡人姓名");
      ok = false;
    } else {
      setFieldError("name", "");
    }

    if (!/^09\d{8}$/.test(phoneRaw)) {
      setFieldError("phone", "請輸入有效的台灣手機號碼（09 開頭共 10 碼）");
      ok = false;
    } else {
      setFieldError("phone", "");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError("email", "請輸入有效的電子信箱格式");
      ok = false;
    } else {
      setFieldError("email", "");
    }

    return ok
      ? {
          name: name,
          phone: phoneRaw.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1-$2-$3"),
          email: email,
          note: (document.getElementById("booking-note") || {}).value
            ? document.getElementById("booking-note").value.trim()
            : "",
        }
      : null;
  }

  function generateTicketCode() {
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    const tail = String(Date.now()).slice(-4);
    return "APT-" + tail + "-" + rand;
  }

  function buildBarcodeSvg(code) {
    let bars = "";
    let x = 8;
    for (let i = 0; i < code.length; i++) {
      const charCode = code.charCodeAt(i);
      const w1 = (charCode % 3) + 1.5;
      const gap1 = ((charCode >> 1) % 2) + 2;
      const w2 = ((charCode >> 2) % 3) + 1;
      bars +=
        '<rect x="' +
        x +
        '" y="4" width="' +
        w1 +
        '" height="44" fill="currentColor"/>';
      x += w1 + gap1;
      bars +=
        '<rect x="' +
        x +
        '" y="4" width="' +
        w2 +
        '" height="44" fill="currentColor"/>';
      x += w2 + 3.2;
    }
    return (
      '<svg viewBox="0 0 ' +
      Math.max(260, Math.ceil(x + 8)) +
      ' 52" role="img" aria-label="電子票券條碼">' +
      bars +
      "</svg>"
    );
  }

  function openTicketModal(booking) {
    state.activeTicket = booking;
    const card = document.getElementById("ticket-preview-card");
    if (!card) return;
    const slotObj = DATA.timeSlots.find(function (s) {
      return s.id === booking.slot;
    });
    const ticketSummary = formatTicketSummary(booking.tickets);

    card.innerHTML =
      '<div class="museum-ticket__top">' +
      '<span class="museum-ticket__brand">光隙之間｜特展入場券</span>' +
      '<span class="museum-ticket__code">' +
      escapeHtml(booking.id) +
      "</span>" +
      "</div>" +
      '<div class="museum-ticket__body">' +
      '<div class="ticket-field"><span>參觀日期</span><strong>' +
      escapeHtml(formatDateDisplay(booking.date)) +
      "</strong></div>" +
      '<div class="ticket-field"><span>入館時段</span><strong>' +
      escapeHtml(slotObj ? slotObj.label : booking.slot) +
      "</strong></div>" +
      '<div class="ticket-field"><span>預約人姓名</span><strong>' +
      escapeHtml(booking.name) +
      "</strong></div>" +
      '<div class="ticket-field"><span>聯絡電話</span><strong>' +
      escapeHtml(booking.phone) +
      "</strong></div>" +
      '<div class="ticket-field"><span>票種與人數</span><strong>' +
      escapeHtml(ticketSummary || booking.totalCount + " 位") +
      "（共 " +
      booking.totalCount +
      " 位）</strong></div>" +
      '<div class="ticket-field"><span>總金額（現場／展示）</span><strong>NT$ ' +
      Number(booking.totalPrice).toLocaleString("zh-TW") +
      "</strong></div>" +
      (booking.note
        ? '<div class="ticket-field" style="grid-column:1 / -1;"><span>備註</span><strong>' +
          escapeHtml(booking.note) +
          "</strong></div>"
        : "") +
      "</div>" +
      '<div class="museum-ticket__barcode">' +
      buildBarcodeSvg(booking.id) +
      "<small>" +
      escapeHtml(booking.id) +
      " ・ TAIPEI APERTURE PAVILION</small>" +
      "</div>";

    const modal = document.getElementById("ticket-modal");
    if (modal) {
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
    }
  }

  function initBooking() {
    renderBookingDates();
    renderBookingSlots();
    renderBookingTickets();
    updateBookingSummary();

    ["name", "phone", "email"].forEach(function (k) {
      const input = document.getElementById("booking-" + k);
      if (input) {
        input.addEventListener("input", function () {
          setFieldError(k, "");
        });
      }
    });

    const form = document.getElementById("booking-form");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        const valid = validateBookingForm();
        if (!valid) {
          showToast("請檢查表單欄位與票數", true);
          return;
        }
        const booking = {
          id: generateTicketCode(),
          date: state.selectedDate,
          slot: state.selectedSlot,
          tickets: Object.assign({}, state.ticketCounts),
          totalCount: getTotalSelectedTickets(),
          totalPrice: getTotalSelectedPrice(),
          name: valid.name,
          phone: valid.phone,
          email: valid.email,
          note: valid.note,
          createdAt: new Date().toISOString(),
        };
        state.bookings.unshift(booking);
        writeStorage(STORAGE_KEYS.bookings, state.bookings);

        const noteEl = document.getElementById("booking-note");
        if (noteEl) noteEl.value = "";
        renderBookingDates();
        renderBookingSlots();
        updateBookingSummary();
        updatePassBadge();
        openTicketModal(booking);
        showToast("預約成功！已產生電子票券 " + booking.id);
      });
    }

    const summaryPassBtn = document.getElementById("summary-open-pass");
    if (summaryPassBtn) {
      summaryPassBtn.addEventListener("click", function () {
        openPassDrawer("bookings");
      });
    }

    const copyBtn = document.getElementById("ticket-copy-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        if (!state.activeTicket) return;
        const text = state.activeTicket.id;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard
            .writeText(text)
            .then(function () {
              showToast("已複製票號：" + text);
            })
            .catch(function () {
              showToast("票號：" + text);
            });
        } else {
          showToast("票號：" + text);
        }
      });
    }

    const dlBtn = document.getElementById("ticket-download-btn");
    if (dlBtn) {
      dlBtn.addEventListener("click", function () {
        if (!state.activeTicket) return;
        const b = state.activeTicket;
        const slotObj = DATA.timeSlots.find(function (s) {
          return s.id === b.slot;
        });
        const ticketDetail = formatTicketSummary(b.tickets);
        const content = [
          "《光隙之間｜IN THE APERTURE》當代空間光影特展 — 電子入場憑證",
          "------------------------------------------------------------",
          "票號：" + b.id,
          "日期：" + formatDateDisplay(b.date),
          "時段：" + (slotObj ? slotObj.label : b.slot),
          "預約人：" + b.name + "（" + b.phone + "）",
          "信箱：" + b.email,
          "票種明細：" + (ticketDetail || b.totalCount + " 位"),
          "總人數：" + b.totalCount + " 位",
          "總金額：NT$ " + Number(b.totalPrice).toLocaleString("zh-TW"),
          "備註：" + (b.note || "無"),
          "館址：台北市中正區新生南路一段 108 號（台北當代空間光影館）",
          "提醒：請於預約時段前 10 分鐘抵達 S 區入口出示此憑證。",
        ].join("\n");
        const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = b.id + "_光隙之間入場憑證.txt";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(function () {
          URL.revokeObjectURL(url);
        }, 500);
        showToast("已下載電子票券文字憑證");
      });
    }

    const viewPassBtn = document.getElementById("ticket-view-pass-btn");
    if (viewPassBtn) {
      viewPassBtn.addEventListener("click", function () {
        closeModal("ticket-modal");
        openPassDrawer("bookings");
      });
    }
  }

  // My Pass Drawer (Full CRUD preserving ticket types & exact pricing)
  function updatePassBadge() {
    const total = state.bookings.length + state.bookmarks.length;
    const badge = document.getElementById("pass-badge");
    const cBook = document.getElementById("tab-count-bookings");
    const cMark = document.getElementById("tab-count-bookmarks");
    if (badge) badge.textContent = String(total);
    if (cBook) cBook.textContent = String(state.bookings.length);
    if (cMark) cMark.textContent = String(state.bookmarks.length);
  }

  function openPassDrawer(tab) {
    if (tab) state.activePassTab = tab;
    document.querySelectorAll(".drawer-tab").forEach(function (t) {
      const active = t.getAttribute("data-pass-tab") === state.activePassTab;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", active ? "true" : "false");
    });
    renderPassDrawer();
    const drawer = document.getElementById("pass-drawer");
    if (drawer) {
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
    }
  }

  function closePassDrawer() {
    const drawer = document.getElementById("pass-drawer");
    if (!drawer) return;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    state.editingBookingId = null;
  }

  function renderPassDrawer() {
    const body = document.getElementById("pass-drawer-body");
    if (!body) return;
    updatePassBadge();

    if (state.activePassTab === "bookings") {
      if (state.bookings.length === 0) {
        body.innerHTML =
          '<div class="empty-state">' +
          "<p>目前尚無預約票券紀錄。前往預約區塊挑選日期與光影時段，即可產生專屬電子票券。</p>" +
          '<button type="button" class="btn btn--primary btn--sm" id="drawer-go-booking">立即預約看展</button>' +
          "</div>";
        const goBtn = document.getElementById("drawer-go-booking");
        if (goBtn) {
          goBtn.addEventListener("click", function () {
            closePassDrawer();
            const el = document.getElementById("booking");
            if (el) el.scrollIntoView({ behavior: "smooth" });
          });
        }
        return;
      }

      body.innerHTML = state.bookings
        .map(function (b) {
          const slotObj = DATA.timeSlots.find(function (s) {
            return s.id === b.slot;
          });
          const isEditing = state.editingBookingId === b.id;
          const maxEditable = Math.min(
            8,
            getRemainingQuota(b.date, b.slot, b.id)
          );
          const ticketSummary = formatTicketSummary(b.tickets);
          const existingTickets =
            b.tickets && typeof b.tickets === "object"
              ? b.tickets
              : { regular: b.totalCount, student: 0, audio: 0 };

          return (
            '<div class="pass-item">' +
            '<div class="pass-item__head">' +
            '<span class="pass-item__id">' +
            escapeHtml(b.id) +
            "</span>" +
            '<span class="status-chip status-chip--low">已預約</span>' +
            "</div>" +
            '<div class="pass-item__meta"><strong>' +
            escapeHtml(formatDateDisplay(b.date)) +
            "</strong>｜" +
            escapeHtml(slotObj ? slotObj.label : b.slot) +
            "</div>" +
            '<div class="pass-item__meta">預約人：' +
            escapeHtml(b.name) +
            "｜共 " +
            b.totalCount +
            " 位｜NT$ " +
            Number(b.totalPrice).toLocaleString("zh-TW") +
            "</div>" +
            (ticketSummary
              ? '<div class="pass-item__meta">票種：' +
                escapeHtml(ticketSummary) +
                "</div>"
              : "") +
            (b.note
              ? '<div class="pass-item__meta">備註：' +
                escapeHtml(b.note) +
                "</div>"
              : "") +
            (isEditing
              ? '<div class="pass-edit-form">' +
                '<label style="font-size:12px;font-weight:500;">調整各票種張數（總人數上限 ' +
                Math.max(1, maxEditable) +
                " 位）</label>" +
                DATA.ticketTypes
                  .map(function (t) {
                    const currentVal = Number(existingTickets[t.id]) || 0;
                    return (
                      '<div class="pass-edit-ticket-row">' +
                      "<span>" +
                      escapeHtml(t.name) +
                      "<strong>NT$" +
                      t.price +
                      "</strong></span>" +
                      '<input type="number" id="edit-ticket-' +
                      escapeHtml(t.id) +
                      "-" +
                      escapeHtml(b.id) +
                      '" min="0" max="' +
                      Math.max(1, maxEditable) +
                      '" value="' +
                      currentVal +
                      '" aria-label="' +
                      escapeHtml(t.name) +
                      '張數">' +
                      "</div>"
                    );
                  })
                  .join("") +
                '<label style="font-size:12px;margin-top:4px;">更新備註</label>' +
                '<input type="text" id="edit-note-' +
                escapeHtml(b.id) +
                '" value="' +
                escapeHtml(b.note || "") +
                '" style="padding:8px;border:1px solid var(--line-strong);border-radius:4px;background:var(--bg-surface);">' +
                '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
                '<button type="button" class="btn btn--ghost btn--sm" data-cancel-edit="1">取消</button>' +
                '<button type="button" class="btn btn--primary btn--sm" data-save-edit="' +
                escapeHtml(b.id) +
                '">儲存變更</button>' +
                "</div>" +
                "</div>"
              : '<div class="pass-item__actions">' +
                '<button type="button" class="btn btn--primary btn--sm" data-view-ticket="' +
                escapeHtml(b.id) +
                '">檢視電子票</button>' +
                '<button type="button" class="btn btn--secondary btn--sm" data-edit-booking="' +
                escapeHtml(b.id) +
                '">修改</button>' +
                '<button type="button" class="btn btn--danger-outline btn--sm" data-delete-booking="' +
                escapeHtml(b.id) +
                '">取消預約</button>' +
                "</div>") +
            "</div>"
          );
        })
        .join("");

      body.querySelectorAll("[data-view-ticket]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const b = state.bookings.find(function (x) {
            return x.id === btn.getAttribute("data-view-ticket");
          });
          if (b) openTicketModal(b);
        });
      });

      body.querySelectorAll("[data-edit-booking]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.editingBookingId = btn.getAttribute("data-edit-booking");
          renderPassDrawer();
        });
      });

      body.querySelectorAll("[data-cancel-edit]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.editingBookingId = null;
          renderPassDrawer();
        });
      });

      body.querySelectorAll("[data-save-edit]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const id = btn.getAttribute("data-save-edit");
          const b = state.bookings.find(function (x) {
            return x.id === id;
          });
          if (!b) return;

          const maxEditable = Math.min(
            8,
            getRemainingQuota(b.date, b.slot, b.id)
          );
          const nextTickets = {};
          let nextTotalCount = 0;
          let nextTotalPrice = 0;

          for (let i = 0; i < DATA.ticketTypes.length; i++) {
            const t = DATA.ticketTypes[i];
            const input = document.getElementById("edit-ticket-" + t.id + "-" + id);
            const rawVal = input ? Number(input.value) : 0;
            const qty =
              Number.isFinite(rawVal) && rawVal > 0 ? Math.floor(rawVal) : 0;
            nextTickets[t.id] = qty;
            nextTotalCount += qty;
            nextTotalPrice += qty * t.price;
          }

          if (nextTotalCount < 1 || nextTotalCount > maxEditable) {
            showToast(
              "總人數需介於 1 至 " + Math.max(1, maxEditable) + " 位",
              true
            );
            return;
          }

          const noteInput = document.getElementById("edit-note-" + id);
          b.tickets = nextTickets;
          b.totalCount = nextTotalCount;
          b.totalPrice = nextTotalPrice;
          b.note = noteInput ? noteInput.value.trim() : b.note;

          state.editingBookingId = null;
          writeStorage(STORAGE_KEYS.bookings, state.bookings);
          renderBookingDates();
          renderBookingSlots();
          updateBookingSummary();
          renderPassDrawer();
          showToast("已更新預約票種與金額（" + b.id + "）");
        });
      });

      body.querySelectorAll("[data-delete-booking]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const id = btn.getAttribute("data-delete-booking");
          state.bookings = state.bookings.filter(function (x) {
            return x.id !== id;
          });
          writeStorage(STORAGE_KEYS.bookings, state.bookings);
          renderBookingDates();
          renderBookingSlots();
          updateBookingSummary();
          renderPassDrawer();
          showToast("已取消預約並釋出時段名額");
        });
      });
    } else {
      const savedArts = state.bookmarks
        .map(function (id) {
          return DATA.artworks.find(function (a) {
            return a.id === id;
          });
        })
        .filter(Boolean);

      if (savedArts.length === 0) {
        body.innerHTML =
          '<div class="empty-state">' +
          "<p>尚未收藏任何展區作品。點擊作品卡片右上角的星號「☆」，即可建立你的專屬看展清單並預估停留時間。</p>" +
          '<button type="button" class="btn btn--primary btn--sm" id="drawer-go-gallery">探索展區作品</button>' +
          "</div>";
        const goBtn = document.getElementById("drawer-go-gallery");
        if (goBtn) {
          goBtn.addEventListener("click", function () {
            closePassDrawer();
            const el = document.getElementById("gallery");
            if (el) el.scrollIntoView({ behavior: "smooth" });
          });
        }
        return;
      }

      const totalMin = savedArts.reduce(function (s, a) {
        return s + a.durationMin;
      }, 0);

      body.innerHTML =
        '<div class="pass-summary-bar">' +
        "<span>已收藏 " +
        savedArts.length +
        " 件作品</span>" +
        "<strong>預估停留約 " +
        totalMin +
        " 分鐘</strong>" +
        "</div>" +
        savedArts
          .map(function (art) {
            const noteText = state.notes[art.id] || "";
            return (
              '<div class="pass-item">' +
              '<div class="bookmark-card">' +
              '<img src="' +
              escapeHtml(art.image) +
              '" alt="' +
              escapeHtml(art.title) +
              '">' +
              "<div>" +
              '<div style="font-family:var(--font-serif);font-size:17px;">' +
              escapeHtml(art.title) +
              "</div>" +
              '<div style="font-size:12px;color:var(--ink-muted);">' +
              escapeHtml(art.zoneLabel) +
              " ・ 約 " +
              art.durationMin +
              " min</div>" +
              "</div>" +
              "</div>" +
              '<textarea class="bookmark-note-input" data-bm-note="' +
              escapeHtml(art.id) +
              '" placeholder="新增觀展筆記…">' +
              escapeHtml(noteText) +
              "</textarea>" +
              '<div class="pass-item__actions">' +
              '<button type="button" class="btn btn--primary btn--sm" data-bm-open="' +
              escapeHtml(art.id) +
              '">開啟導覽</button>' +
              '<button type="button" class="btn btn--secondary btn--sm" data-bm-save-note="' +
              escapeHtml(art.id) +
              '">儲存筆記</button>' +
              '<button type="button" class="btn btn--danger-outline btn--sm" data-bm-remove="' +
              escapeHtml(art.id) +
              '">移除</button>' +
              "</div>" +
              "</div>"
            );
          })
          .join("");

      body.querySelectorAll("[data-bm-open]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          closePassDrawer();
          openArtworkModal(btn.getAttribute("data-bm-open"));
        });
      });

      body.querySelectorAll("[data-bm-save-note]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const id = btn.getAttribute("data-bm-save-note");
          const textarea = body.querySelector('[data-bm-note="' + id + '"]');
          const val = textarea ? textarea.value.trim() : "";
          if (val) {
            state.notes[id] = val;
            showToast("筆記已更新");
          } else {
            delete state.notes[id];
            showToast("已清除筆記");
          }
          writeStorage(STORAGE_KEYS.notes, state.notes);
        });
      });

      body.querySelectorAll("[data-bm-remove]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          toggleBookmark(btn.getAttribute("data-bm-remove"));
        });
      });
    }
  }

  function initPassDrawer() {
    const openBtn = document.getElementById("open-pass-btn");
    const closeBtn = document.getElementById("pass-drawer-close");
    const backdrop = document.getElementById("pass-drawer-backdrop");
    if (openBtn) openBtn.addEventListener("click", function () { openPassDrawer(); });
    if (closeBtn) closeBtn.addEventListener("click", closePassDrawer);
    if (backdrop) backdrop.addEventListener("click", closePassDrawer);

    document.querySelectorAll(".drawer-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        openPassDrawer(tab.getAttribute("data-pass-tab"));
      });
    });

    updatePassBadge();
  }

  // Visit Info: Transit Tabs & FAQ Accordion
  function renderTransitPanel(tabId) {
    const panel = document.getElementById("transit-panel");
    const tab = DATA.transitTabs.find(function (t) {
      return t.id === tabId;
    });
    if (!panel || !tab) return;
    panel.innerHTML =
      "<h4>" +
      escapeHtml(tab.title) +
      "</h4>" +
      '<ul class="transit-list">' +
      tab.items
        .map(function (item) {
          return "<li>" + escapeHtml(item) + "</li>";
        })
        .join("") +
      "</ul>";
  }

  function initInfoAndFaq() {
    const tabsBar = document.getElementById("transit-tabs");
    if (tabsBar) {
      tabsBar.innerHTML = DATA.transitTabs
        .map(function (t) {
          return (
            '<button type="button" class="tab-btn ' +
            (t.id === state.activeTransitTab ? "is-active" : "") +
            '" data-transit="' +
            escapeHtml(t.id) +
            '" role="tab" aria-selected="' +
            (t.id === state.activeTransitTab ? "true" : "false") +
            '">' +
            escapeHtml(t.label) +
            "</button>"
          );
        })
        .join("");

      tabsBar.querySelectorAll("[data-transit]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.activeTransitTab = btn.getAttribute("data-transit");
          tabsBar.querySelectorAll("[data-transit]").forEach(function (b) {
            const active = b === btn;
            b.classList.toggle("is-active", active);
            b.setAttribute("aria-selected", active ? "true" : "false");
          });
          renderTransitPanel(state.activeTransitTab);
        });
      });
      renderTransitPanel(state.activeTransitTab);
    }

    const faqList = document.getElementById("faq-list");
    if (faqList) {
      faqList.innerHTML = DATA.faqs
        .map(function (item, idx) {
          return (
            '<div class="faq-item ' +
            (idx === 0 ? "is-open" : "") +
            '">' +
            '<button type="button" class="faq-trigger" aria-expanded="' +
            (idx === 0 ? "true" : "false") +
            '">' +
            "<span>" +
            escapeHtml(item.q) +
            "</span>" +
            '<span class="faq-icon" aria-hidden="true">+</span>' +
            "</button>" +
            '<div class="faq-panel"><div class="faq-panel__inner"><p>' +
            escapeHtml(item.a) +
            "</p></div></div>" +
            "</div>"
          );
        })
        .join("");

      faqList.querySelectorAll(".faq-trigger").forEach(function (trigger) {
        trigger.addEventListener("click", function () {
          const item = trigger.closest(".faq-item");
          if (!item) return;
          const willOpen = !item.classList.contains("is-open");
          item.classList.toggle("is-open", willOpen);
          trigger.setAttribute("aria-expanded", willOpen ? "true" : "false");
        });
      });
    }
  }

  // GSAP Scroll Animations
  function initAnimations() {
    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !window.gsap) return;

    const gsap = window.gsap;
    if (window.ScrollTrigger) {
      gsap.registerPlugin(window.ScrollTrigger);
    }

    gsap.from(".hero-anim", {
      y: 26,
      opacity: 0,
      duration: 0.9,
      stagger: 0.08,
      ease: "power3.out",
      clearProps: "transform,opacity",
    });

    if (window.ScrollTrigger) {
      document.querySelectorAll(".reveal-item").forEach(function (el) {
        gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.78,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
        });
      });

      const parallaxFrame = document.querySelector("[data-parallax]");
      if (parallaxFrame) {
        gsap.to(parallaxFrame, {
          y: -34,
          ease: "none",
          scrollTrigger: {
            trigger: "#hero",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }
    }
  }

  function init() {
    initHeaderAndTheme();
    initHero();
    initSimulator();
    initGallery();
    initFloorplanAndEvents();
    initBooking();
    initPassDrawer();
    initModals();
    initInfoAndFaq();
    initAnimations();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
