// app.js — OXOO! Museum (vanilla) SPA
// Uses zustand/vanilla from unpkg if available; otherwise falls back to a simple local store.
// Persistence uses localStorage so data survives reloads.

const createStore =
  window.createStore || (window.zustand && window.zustand.createStore) || null;

function makeFallbackStore() {
  let state = {};
  const listeners = new Set();
  return {
    setState(part) {
      state = Object.assign({}, state, part);
      listeners.forEach((fn) => fn(state));
    },
    getState() {
      return state;
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

const store = (function () {
  if (createStore) {
    return createStore((set, get) => ({
      lang: localStorage.getItem("oxoo_lang") || "en",
      user: JSON.parse(localStorage.getItem("oxoo_user") || "null"),
      users: JSON.parse(localStorage.getItem("oxoo_users") || "[]"),
      stories: JSON.parse(localStorage.getItem("oxoo_stories") || "[]"),
      events: JSON.parse(localStorage.getItem("oxoo_events") || "{}"), // calendar events keyed by date
      setLang: (l) => {
        localStorage.setItem("oxoo_lang", l);
        set({ lang: l });
      },
      register: (u) => {
        const users = get().users.concat(u);
        localStorage.setItem("oxoo_users", JSON.stringify(users));
        localStorage.setItem("oxoo_user", JSON.stringify(u));
        set({ users, user: u });
      },
      login: (email, password) => {
        const found = get().users.find(
          (x) => x.email === email && x.password === password
        );
        if (found) {
          localStorage.setItem("oxoo_user", JSON.stringify(found));
          set({ user: found });
          return true;
        }
        return false;
      },
      logout: () => {
        localStorage.removeItem("oxoo_user");
        set({ user: null });
      },
      addStory: (s) => {
        const stories = get().stories.concat(s);
        localStorage.setItem("oxoo_stories", JSON.stringify(stories));
        set({ stories });
      },
      removeStory: (id) => {
        const stories = get().stories.filter((s) => s.id !== id);
        localStorage.setItem("oxoo_stories", JSON.stringify(stories));
        set({ stories });
      },
      addEvent: (date, ev) => {
        const events = Object.assign({}, get().events);
        events[date] = events[date] || [];
        events[date].push(ev);
        localStorage.setItem("oxoo_events", JSON.stringify(events));
        set({ events });
      },
      removeEvent: (date, idx) => {
        const events = Object.assign({}, get().events);
        if (events[date]) {
          events[date].splice(idx, 1);
          localStorage.setItem("oxoo_events", JSON.stringify(events));
          set({ events });
        }
      },
    }));
  } else {
    const s = makeFallbackStore();
    s.setState({
      lang: localStorage.getItem("oxoo_lang") || "en",
      user: JSON.parse(localStorage.getItem("oxoo_user") || "null"),
      users: JSON.parse(localStorage.getItem("oxoo_users") || "[]"),
      stories: JSON.parse(localStorage.getItem("oxoo_stories") || "[]"),
      events: JSON.parse(localStorage.getItem("oxoo_events") || "{}"),
    });
    return {
      getState: () => s.getState(),
      subscribe: s.subscribe,
      setState: (p) => {
        const st = Object.assign({}, s.getState(), p);
        s.setState(st);
        if (p.lang) localStorage.setItem("oxoo_lang", p.lang);
        if (p.user !== undefined) {
          if (p.user) localStorage.setItem("oxoo_user", JSON.stringify(p.user));
          else localStorage.removeItem("oxoo_user");
        }
        if (p.users)
          localStorage.setItem("oxoo_users", JSON.stringify(p.users));
        if (p.stories)
          localStorage.setItem("oxoo_stories", JSON.stringify(p.stories));
        if (p.events)
          localStorage.setItem("oxoo_events", JSON.stringify(p.events));
      },
    };
  }
})();

// simple accessor when using createStore API
function getState() {
  return store.getState ? store.getState() : store.getState();
}
function setState(part) {
  if (store.setState) return store.setState(part);
  if (store.setState) return store.setState(part);
  if (store.setState === undefined && store.set) return store.set(part);
  if (store.setState === undefined && store.setState === undefined && store.set)
    return store.set(part);
  if (store.setState === undefined) return store.setState(part);
}

// TRANSLATIONS
const t = {
  en: {
    homeTitle: "OXOO! — museum of questions",
    homeSubtitle:
      "Build knowledge scaffolding from the past to shape the future.",
    learnMore: "Learn more",
    storyOfDay: "Story of the Day",
    addStory: "Add Story",
    loginRegister: "Login / Register",
    missionTitle: "Our mission",
    missionText:
      "Using playful formats and artifacts we cultivate critical thinking and make history feel close.",
    becomeMember: "Become part of the museum",
    registerNow: "Register now",
    searchPlaceholder: "Search stories by title, text or tag...",
  },
  ru: {
    homeTitle: "OXOO! — цифровой музей",
    homeSubtitle: "Строим знания прошлого, чтобы формировать будущее.",
    learnMore: "Узнать больше",
    storyOfDay: "История дня",
    addStory: "Добавить историю",
    loginRegister: "Войти / Регистрация",
    missionTitle: "Наша миссия",
    missionText:
      "Игровые форматы и артефакты развивают критическое мышление и приближают историю.",
    becomeMember: "Станьте частью музея",
    registerNow: "Зарегистрируйтесь",
  },
  ky: {
    homeTitle: "OXOO! — музей суроолор",
    homeSubtitle: "Өткөндөн билим курабыз, келечекти түзөбүз.",
    learnMore: "Көбүрөөк билүү",
    storyOfDay: "Күндүн тарыхы",
    addStory: "Окуя кошуу",
    loginRegister: "Кирүү / Тиркелүү",
    missionTitle: "Биздин максат",
    missionText:
      "Оюндун форматында жана артефакттар аркылуу сылык ой-жүктерди өстүрөбүз.",
    becomeMember: "Музейдин мүчөсү болуңуз",
    registerNow: "Тиркелүү",
  },
};

// DOM nodes
const main = document.getElementById("main");
const langSelect = document.getElementById("lang-switch");
const burger = document.getElementById("burger");
const offcanvas = document.getElementById("offcanvas");
const closeOffcanvas = document.getElementById("close-offcanvas");
const authBtn = document.getElementById("auth-btn");
const authArea = document.getElementById("auth-area");
const avatarImg = document.getElementById("user-avatar");

// helper
function uid(prefix = "id") {
  return prefix + "_" + Date.now() + "_" + Math.floor(Math.random() * 9999);
}

// router
function router() {
  const state = getState();
  const lang = state.lang || "en";
  langSelect.value = lang;
  const route = location.hash.slice(1) || "/";
  if (route === "/" || route === "/home") renderHome();
  else if (route.startsWith("/about")) renderAbout();
  else if (route.startsWith("/museum")) renderMuseum(route);
  else if (route.startsWith("/add-story")) renderAddStory();
  else if (route.startsWith("/auth")) renderAuth();
  else if (route.startsWith("/profile")) renderProfile();
  else if (route.startsWith("/story/")) renderStoryPage(route.split("/")[2]);
  else if (route.startsWith("/calendar")) renderCalendar();
  else renderNotFound();
  updateHeader();
}

// update header UI based on auth/lang
function updateHeader() {
  const state = getState();
  const user = state.user;
  if (user) {
    authBtn.textContent = "";
    authBtn.classList.add("hidden");
    avatarImg.src =
      user.avatar ||
      "https://cdn-icons-png.flaticon.com/512/7794/7794550.png";
    avatarImg.classList.remove("hidden");
    avatarImg.onclick = () => (location.hash = "#/profile");
  } else {
    authBtn.classList.remove("hidden");
    avatarImg.classList.add("hidden");
    authBtn.textContent = t[state.lang || "en"].loginRegister;
    authBtn.onclick = () => (location.hash = "#/auth");
  }
}

// RENDER PAGES

function renderHome() {
  const s = getState();
  const lang = s.lang || "en";
  const tr = t[lang];

  // random story
  const random =
    s.stories && s.stories.length
      ? s.stories[Math.floor(Math.random() * s.stories.length)]
      : null;

  main.innerHTML = `
    <section class="hero" aria-label="Hero">
      <div class="intro">
        <h1>${tr.homeTitle}</h1>
        <p class="small">${tr.homeSubtitle}</p>
        <div style="margin-top:1rem">
          <button class="btn" id="learn-more">${tr.learnMore}</button>
        </div>
        <p style="margin-top:1rem">OXOO! — музей, который соединяет прошлое и будущее, исследуя истории людей, событий и культур. Мы используем игры и интерактив, чтобы понять сложное просто.</p>
      </div>
      <div class="hero-image">
        <img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSS85AY8IoEoB7TGJtd_XMF8VOH125lmshYJg&s" alt="museum hero" style="width:100%;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,0.6)" />
      </div>
    </section>

    <h3 style="margin-top:0.6rem">Explore</h3>
    <div class="cards">
        <div class="card" data-target="family"><div class="card-overlay"><div class="title">Family</div><div class="small">Explore family histories</div></div></div>
        <div class="card" data-target="games"><div class="card-overlay"><div class="title">Games</div><div class="small">Interactive learning</div></div></div>
        <div class="card" data-target="tribes"><div class="card-overlay"><div class="title">Kyrgyz Tribes</div><div class="small">Learn about tribes and culture</div></div></div>
        <div class="card" data-target="events"><div class="card-overlay"><div class="title">Historical Events</div><div class="small">Calendar & events</div></div></div>
    </div>


    <div class="story-of-day" aria-live="polite">
      <h4>${tr.storyOfDay}</h4>
      <div id="sod">${
        random
          ? `<strong>${escapeHTML(
              random.title
            )}</strong><p class="small">${escapeHTML(
              random.text.slice(0, 150)
            )}...</p>`
          : "<em>No stories yet — be the first!</em>"
      }</div>
    </div>
  `;

  document.getElementById("learn-more").onclick = () =>
    (location.hash = "#/about");
  document.querySelectorAll(".card").forEach((card) => {
    card.onclick = () => {
      const target = card.dataset.target;
      if (target === "family") location.hash = "#/museum/family-tree";
      if (target === "games") location.hash = "#/museum/games";
      if (target === "tribes") location.hash = "#/museum/tribes";
      if (target === "events") location.hash = "#/museum/events";
    };
  });
}

function renderAbout() {
  const s = getState();
  const lang = s.lang || "en";
  const tr = t[lang];
  main.innerHTML = `
    <h1>About OXOO!</h1>
    <p class="small">${tr.missionText}</p>
    <div style="margin-top:1rem" class="cards">
      <div class="card"><div class="title">Games</div><div class="small">Playful interactions & learning</div></div>
      <div class="card"><div class="title">Stories</div><div class="small">Community histories & artifacts</div></div>
      <div class="card"><div class="title">Kyrgyz Tribes</div><div class="small">Ethnographic collections</div></div>
    </div>

    <h3 style="margin-top:1rem">Values</h3>
    <p class="small">Accessibility, curiosity, critical thinking, comfort.</p>

    <div style="margin-top:1rem">
      <button class="btn" id="cta-join">${tr.becomeMember}</button>
    </div>
  `;
  document.getElementById("cta-join").onclick = () =>
    (location.hash = "#/add-story");
}

function renderMuseum(route) {
  const s = getState();
  // if route is root museum or subpage
  if (route === "/museum" || route === "/museum/") {
    main.innerHTML = `
      <h1>Museum</h1>
      <div class="cards">
        <div class="card" data-href="#/museum/games"><div class="title">Games</div><div class="small">Playful interactions</div></div>
        <div class="card" data-href="#/museum/tribes"><div class="title">Kyrgyz Tribes</div><div class="small">Ethnographic materials</div></div>
        <div class="card" data-href="#/museum/family-tree"><div class="title">Family Tree</div><div class="small">Personal histories</div></div>
        <div class="card" data-href="#/museum/events"><div class="title">Historical Events</div><div class="small">Calendar & timeline</div></div>
      </div>
    `;
    document
      .querySelectorAll(".card[data-href]")
      .forEach((c) => (c.onclick = () => (location.hash = c.dataset.href)));
  } else if (route.startsWith("/museum/games")) {
    main.innerHTML = `
      <h2>Interactive Games</h2>
      <p class="small">Mini-educational experiences. Ниже — демо мини-игры «Выбери правду».</p>
      <div class="card" style="padding:1.4rem">
        <h3>Quiz - Что ты знаешь о прошлом?</h3>
        <div id="quiz-area"></div>
      </div>
    `;
    renderQuiz();
  } else if (route.startsWith("/museum/tribes")) {
    main.innerHTML = `
      <h2>Kyrgyz Tribes</h2>
      <p class="small">Краткие карточки по племенным группам — визуально и с фактами.</p>
      <div class="cards">
        <div class="card"><div class="title">Сарыбагыш</div><div class="small">Истории родословий и обычаев.</div></div>
        <div class="card"><div class="title">Саяки</div><div class="small">Материальная культура и ремёсла.</div></div>
      </div>
    `;
  } else if (route.startsWith("/museum/family-tree")) {
    main.innerHTML = `
      <h2>Family Tree (Interactive)</h2>
      <p class="small">Добавляйте родственников, соединяйте ветви — (минимальный прототип).</p>
      <div class="form">
        <input id="ft-name" class="input" placeholder="Name" />
        <input id="ft-parent" class="input" placeholder="Parent name (optional)" />
        <button class="btn" id="ft-add">Add person</button>
      </div>
      <div id="ft-list" style="margin-top:1rem"></div>
    `;
    bindFamilyTree();
  } else if (route.startsWith("/museum/events")) {
    location.hash = "#/calendar";
  } else {
    main.innerHTML = "<h3>Not found</h3>";
  }
}

function renderAddStory() {
  const s = getState();
  if (!s.user) {
    alert("Please login first");
    location.hash = "#/auth";
    return;
  }
  main.innerHTML = `
    <h2>Add a Story</h2>
    <div class="form">
      <label class="small">Your name</label>
      <input id="story-author" class="input" value="${escapeHTML(
        s.user.name
      )}" />
      <label class="small">Title</label>
      <input id="story-title" class="input" placeholder="Title" />
      <label class="small">Tags (separate with space, start with #)</label>
      <input id="story-tags" class="input" placeholder="#memory #family" />
      <label class="small">Text</label>
      <textarea id="story-text" rows="8" class="input" placeholder="Write the story..."></textarea>
      <label class="small">Image URL (optional)</label>
      <input id="story-photo" class="input" placeholder="https://..." />
      <div style="margin-top:1rem"><button class="btn" id="add-story-btn">Add Story</button></div>
    </div>
  `;
  document.getElementById("add-story-btn").onclick = () => {
    const title = document.getElementById("story-title").value.trim();
    const text = document.getElementById("story-text").value.trim();
    const tags = document
      .getElementById("story-tags")
      .value.trim()
      .split(" ")
      .filter(Boolean);
    const photo = document.getElementById("story-photo").value.trim();
    const author = document.getElementById("story-author").value.trim();
    if (!title || !text) {
      alert("Fill title & text");
      return;
    }
    const id = uid("s");
    const newStory = {
      id,
      title,
      text,
      author,
      tags,
      photo,
      created: new Date().toISOString(),
    };
    if (store.addStory) store.addStory(newStory);
    else
      store.setState({ stories: (getState().stories || []).concat(newStory) });
    alert("Story added");
    location.hash = "#/profile";
  };
}

function renderAuth() {
  const s = getState();
  const lang = s.lang || "en";
  const tr = t[lang];
  main.innerHTML = `
    <div class="form" style="display:flex;gap:1rem;flex-wrap:wrap">
      <div style="flex:1;min-width:300px">
        <h3>Register</h3>
        <input id="reg-name" class="input" placeholder="Name" />
        <input id="reg-email" class="input" placeholder="Email" />
        <input id="reg-pass" class="input" placeholder="Password" type="password" />
        <input id="reg-avatar" class="input" placeholder="Avatar URL (optional)" />
        <div style="margin-top:0.6rem"><button class="btn" id="do-register">Register</button></div>
      </div>

      <div style="flex:1;min-width:300px">
        <h3>Login</h3>
        <input id="log-email" class="input" placeholder="Email" />
        <input id="log-pass" class="input" placeholder="Password" type="password" />
        <div style="margin-top:0.6rem"><button class="btn" id="do-login">${tr.loginRegister}</button></div>
      </div>
    </div>
  `;

  document.getElementById("do-register").onclick = () => {
    const name = document.getElementById("reg-name").value.trim();
    const email = document.getElementById("reg-email").value.trim();
    const pass = document.getElementById("reg-pass").value;
    const avatar = document.getElementById("reg-avatar").value.trim();
    if (!name || !email || !pass) {
      alert("Fill all");
      return;
    }
    const u = { id: uid("u"), name, email, password: pass, avatar };
    if (store.register) store.register(u);
    else {
      const users = (getState().users || []).concat(u);
      store.setState({ users, user: u });
    }
    alert("Registered and logged in");
    router();
  };

  document.getElementById("do-login").onclick = () => {
    const email = document.getElementById("log-email").value.trim();
    const pass = document.getElementById("log-pass").value;
    let ok = false;
    if (store.login) ok = store.login(email, pass);
    else {
      const found = (getState().users || []).find(
        (x) => x.email === email && x.password === pass
      );
      if (found) {
        store.setState({ user: found });
        ok = true;
        localStorage.setItem("oxoo_user", JSON.stringify(found));
      }
    }
    if (ok) {
      alert("Logged in");
      router();
    } else alert("Invalid credentials");
  };
}




function renderProfile() {
  const s = getState();
  const user = s.user;
  if (!user) {
    alert("Please login");
    location.hash = "#/auth";
    return;
  }
  const my = (s.stories || []).filter((x) => x.author === user.name);
  main.innerHTML = `
    <h2>Your profile</h2>
    <div class="profile">
      <img src="${
        user.avatar ||
        "https://cdn-icons-png.flaticon.com/512/7794/7794550.png"
      }"  class="avatar-large" />
      <div>
        <h3>${escapeHTML(user.name)}</h3>
        <p class="small">${escapeHTML(user.email)}</p>
        <div style="margin-top:1rem">
          <button class="btn" id="logout">Logout</button>
        </div>
      </div>
    </div>

    <h3 style="margin-top:1rem">My stories</h3>
    <div class="story-list">
      ${
        my.length
          ? my
              .map(
                (s) =>
                  `<div class="card"><strong>${escapeHTML(
                    s.title
                  )}</strong><div class="small">${escapeHTML(
                    s.text.slice(0, 120)
                  )}...</div><div style="margin-top:.5rem"><button class="btn delete" data-id="${
                    s.id
                  }">Delete</button> <a href="#/story/${
                    s.id
                  }" class="small">Open</a></div></div>`
              )
              .join("")
          : "<em>No stories yet</em>"
      }
    </div>
    <div style="margin-top:1rem"><button class="btn" id="goto-add">Add story</button></div>
  `;
  document.getElementById("logout").onclick = () => {
    if (store.logout) store.logout();
    else store.setState({ user: null });
    localStorage.removeItem("oxoo_user");
    router();
  };
  document.getElementById("goto-add").onclick = () =>
    (location.hash = "#/add-story");
  document.querySelectorAll(".delete").forEach((b) => {
    b.onclick = () => {
      if (confirm("Delete?")) {
        const id = b.dataset.id;
        if (store.removeStory) store.removeStory(id);
        else
          store.setState({
            stories: (getState().stories || []).filter((x) => x.id !== id),
          });
        router();
      }
    };
  });
}

function renderStoryPage(id) {
  const s = (getState().stories || []).find((x) => x.id === id);
  if (!s) {
    main.innerHTML = "<h3>Not found</h3>";
    return;
  }
  main.innerHTML = `
    <div>
      <h1>${escapeHTML(s.title)}</h1>
      <p class="small">by ${escapeHTML(s.author)} on ${new Date(
    s.created
  ).toLocaleDateString()}</p>
      ${
        s.photo
          ? `<img src="${s.photo}" style="max-width:100%;border-radius:12px;margin-top:0.6rem">`
          : ""
      }
      <p style="margin-top:1rem">${escapeHTML(s.text)}</p>

      <div style="margin-top:1rem;display:flex;gap:.6rem">
        <button class="btn" id="prev">Previous</button>
        <button class="btn" id="next">Next</button>
      </div>

      <div style="margin-top:1.2rem">
        <h4>Search stories</h4>
        <input id="search-stories" class="input" placeholder="${escapeHTML(
          t[getState().lang || "en"].searchPlaceholder
        )}" />
        <div id="search-results"></div>
      </div>

      <div style="margin-top:1.2rem"><button class="btn" id="cta-add">Add Story</button></div>
    </div>
  `;
  const arr = getState().stories || [];
  const idx = arr.findIndex((x) => x.id === id);
  document.getElementById("prev").onclick = () => {
    if (arr.length === 0) return;
    const nid = arr[(idx - 1 + arr.length) % arr.length].id;
    location.hash = "#/story/" + nid;
  };
  document.getElementById("next").onclick = () => {
    if (arr.length === 0) return;
    const nid = arr[(idx + 1) % arr.length].id;
    location.hash = "#/story/" + nid;
  };
  document.getElementById("cta-add").onclick = () =>
    (location.hash = "#/add-story");

  // search
  const input = document.getElementById("search-stories");
  const results = document.getElementById("search-results");
  input.oninput = () => {
    const q = input.value.trim().toLowerCase();
    if (!q) {
      results.innerHTML = "";
      return;
    }
    const found = arr.filter((s) =>
      (s.title + s.text + (s.tags || []).join(" ")).toLowerCase().includes(q)
    );
    results.innerHTML = found
      .map(
        (f) =>
          `<div class="card" style="margin-top:6px"><strong>${escapeHTML(
            f.title
          )}</strong><div class="small">${escapeHTML(
            f.text.slice(0, 100)
          )}...</div><a href="#/story/${f.id}" class="small">Open</a></div>`
      )
      .join("");
  };
}

// Calendar page
function renderCalendar() {
  const s = getState();
  const events = s.events || {};
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-index
  main.innerHTML = `
    <h1>Historical Events - Calendar</h1>
    <p class="small">Click a date to view or add events.</p>
    <div id="calendar-wrap"></div>
  `;
  renderCalendarMonth(year, month);
}

function renderCalendarMonth(year, month) {
  const wrap = document.getElementById("calendar-wrap");
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const startDay = first.getDay(); // 0..6 Sun..Sat
  const days = last.getDate();
  // header
  wrap.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><strong>${first.toLocaleString(
    getState().lang || "en",
    { month: "long" }
  )} ${year}</strong><div><button class="btn" id="cal-prev">Prev</button> <button class="btn" id="cal-next">Next</button></div></div>`;
  // week names
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  let html =
    '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:.3rem;margin-top:.6rem">';
  for (let d of weekdays)
    html += `<div style="padding:.4rem;text-align:center;font-weight:600;background:rgba(255,255,255,0.02);border-radius:6px">${d}</div>`;
  html += "</div>";
  html += `<div class="calendar" id="cal-grid" aria-live="polite"></div>`;
  wrap.innerHTML += html;

  const grid = document.getElementById("cal-grid");
  grid.innerHTML = "";
  // blank placeholders
  for (let i = 0; i < startDay; i++) grid.innerHTML += `<div></div>`;
  for (let d = 1; d <= days; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(
      d
    ).padStart(2, "0")}`;
    const hasEvents =
      (getState().events || {})[dateStr] &&
      (getState().events || {})[dateStr].length > 0;
    grid.innerHTML += `<div class="day" data-date="${dateStr}">${d} ${
      hasEvents
        ? '<div class="small" style="margin-top:.4rem">• ' +
          (getState().events[dateStr] || []).length +
          " events</div>"
        : ""
    }</div>`;
  }

  // handlers
  document.querySelectorAll(".day").forEach((el) => {
    el.onclick = () => {
      const date = el.dataset.date;
      const existing = (getState().events || {})[date] || [];
      const list =
        existing
          .map((ev, i) => `${i + 1}. ${ev.title} — ${ev.note}`)
          .join("\\n") || "No events yet";
      const action = prompt(
        `Date ${date}\\nExisting:\\n${list}\\n\\nType "a" to add, "dN" to delete (e.g. d1), or Cancel to close:`
      );
      if (!action) return;
      if (action.toLowerCase().startsWith("a")) {
        const title = prompt("Event title");
        if (!title) return alert("Title required");
        const note = prompt("Short note/description (optional)") || "";
        const ev = {
          id: uid("ev"),
          title,
          note,
          createdAt: new Date().toISOString(),
        };
        if (store.addEvent) store.addEvent(date, ev);
        else {
          const evs = Object.assign({}, getState().events);
          evs[date] = evs[date] || [];
          evs[date].push(ev);
          store.setState({ events: evs });
        }
        alert("Saved");
        renderCalendarMonth(year, month);
      } else if (action.toLowerCase().startsWith("d")) {
        const idx = parseInt(action.slice(1).trim(), 10) - 1;
        if (isNaN(idx)) return alert("Invalid");
        if (confirm("Delete event?")) {
          if (store.removeEvent) store.removeEvent(date, idx);
          else {
            const evs = Object.assign({}, getState().events);
            evs[date].splice(idx, 1);
            store.setState({ events: evs });
          }
          renderCalendarMonth(year, month);
        }
      }
    };
  });

  document.getElementById("cal-prev").onclick = () => {
    const d = new Date(year, month - 1, 1);
    renderCalendarMonth(d.getFullYear(), d.getMonth());
  };
  document.getElementById("cal-next").onclick = () => {
    const d = new Date(year, month + 1, 1);
    renderCalendarMonth(d.getFullYear(), d.getMonth());
  };
}

// Small family-tree prototype
function bindFamilyTree() {
  const listWrap = document.getElementById("ft-list");
  const people = JSON.parse(localStorage.getItem("oxoo_family") || "[]");
  function renderList() {
    listWrap.innerHTML = people.length
      ? people
          .map(
            (p) =>
              `<div class="card"><strong>${escapeHTML(
                p.name
              )}</strong><div class="small">Parent: ${escapeHTML(
                p.parent || "-"
              )}</div></div>`
          )
          .join("")
      : "<em>No people yet</em>";
  }
  renderList();
  document.getElementById("ft-add").onclick = () => {
    const name = document.getElementById("ft-name").value.trim();
    const parent = document.getElementById("ft-parent").value.trim();
    if (!name) return alert("Name required");
    people.push({ id: uid("p"), name, parent });
    localStorage.setItem("oxoo_family", JSON.stringify(people));
    document.getElementById("ft-name").value = "";
    document.getElementById("ft-parent").value = "";
    renderList();
  };
}

// small quiz demo
function renderQuiz() {
  const qa = [
    {
      q: "When did the Kyrgyz state formation intensify?",
      a: ["19th century", "9th century", "20th century"],
      correct: 0,
    },
    {
      q: "Is oral history important?",
      a: ["Yes", "No", "Sometimes"],
      correct: 0,
    },
  ];
  const area = document.getElementById("quiz-area");
  let idx = 0,
    score = 0;
  function show() {
    const item = qa[idx];
    area.innerHTML = `<div style="padding:.8rem"><h4>${item.q}</h4>${item.a
      .map(
        (opt, i) =>
          `<button class="btn" data-i="${i}" style="margin:.4rem">${opt}</button>`
      )
      .join("")}</div><div class="small">Score: ${score}/${qa.length}</div>`;
    area.querySelectorAll("button[data-i]").forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.i);
        if (i === item.correct) score++;
        idx++;
        if (idx < qa.length) show();
        else
          area.innerHTML = `<div class="card"><h4>Finished</h4><p class="small">Your score: ${score}/${qa.length}</p></div>`;
      };
    });
  }
  show();
}

// Not found
function renderNotFound() {
  main.innerHTML = "<h3>Page not found</h3>";
}

// helpers
function escapeHTML(str = "") {
  return String(str).replace(
    /[&<>"']/g,
    (s) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[
        s
      ])
  );
}

// events & boot
langSelect.onchange = (e) => {
  const l = e.target.value;
  if (store.setState) store.setState({ lang: l });
  else if (store.setLang) store.setLang(l);
  localStorage.setItem("oxoo_lang", l);
  router();
};
// burger.onclick = ()=> { offcanvas.classList.remove('hidden'); offcanvas.setAttribute('aria-hidden','false'); };
// closeOffcanvas.onclick = ()=> { offcanvas.classList.add('hidden'); offcanvas.setAttribute('aria-hidden','true'); };

burger.onclick = () => {
  offcanvas.classList.toggle("hidden");
  offcanvas.setAttribute("aria-hidden", offcanvas.classList.contains("hidden"));
};

closeOffcanvas.onclick = () => {
  offcanvas.classList.add("hidden");
  offcanvas.setAttribute("aria-hidden", "true");
};

window.addEventListener("hashchange", () => router());
window.addEventListener("storage", () => router());

// initial render
updateHeader();
router();