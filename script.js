const isChinese = document.documentElement.lang === "zh-Hans";
const languageLink = document.querySelector(".language-switch a");
const alternateLanguagePage = languageLink ? new URL(languageLink.href) : null;

function copyTextReliably(text) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text) {
  let ta;
  try {
    ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    ta?.remove();
  }
}

const sharedLanguageAnchors = {
  "/index.html": new Set(["a-place-to-begin", "audiences-title", "for-parents", "for-young-people", "home-hero", "home-title", "how-we-can-work", "how-we-title", "main", "meet-lu", "meet-lu-title", "place-to-begin-title", "site-navigation", "support", "support-adhd", "support-anxiety", "support-growth", "support-relationships", "support-school", "support-title", "support-trauma", "taking-first-step-title", "taking-the-first-step", "youth-and-parents", "youth-parent-title"]),
  "/about.html": new Set(["about-title", "clinical-hours-title", "guiding-principles", "main", "outside-therapy", "outside-title", "site-navigation", "training"]),
  "/working-together.html": new Set(["approach", "areas", "areas-title", "beyond-sessions", "beyond-sessions-title", "begin-title", "feedback", "feedback-title", "finding-a-place", "main", "making-sense", "making-sense-title", "page-title", "practice", "practice-title", "sessions", "sessions-title", "site-navigation"]),
  "/areas-of-practice.html": new Set(["adhd", "anxiety", "areas", "areas-meadow-break", "growth", "main", "ocd", "relationships", "school", "school-attendance", "services", "site-navigation", "trauma"]),
  "/moonlit-creek.html": new Set(["main", "moonlit-story-title", "site-navigation"]),
  "/get-started.html": new Set(["adults", "availability", "cancellations", "care-path", "consultation", "contact", "contact-title", "fees", "hours", "main", "path-title", "prep-result", "prepare", "privacy", "site-navigation", "start", "start-calm-break", "urgent-support", "young-people"]),
  "/privacy.html": new Set(["main", "site-navigation"]),
};

function updateLanguageLink() {
  if (!languageLink || !alternateLanguagePage) return;
  const alternate = new URL(alternateLanguagePage);
  const englishPath = alternate.pathname.replace(/^\/zh(?=\/)/, "");
  const section = targetFromHash(window.location.hash)?.id;
  const sharedAnchors = sharedLanguageAnchors[englishPath];
  if (section && sharedAnchors?.has(section)) {
    alternate.hash = section;
  } else {
    alternate.hash = "";
  }

  const audience = document.querySelector('[data-filter][aria-pressed="true"]')?.dataset.filter;
  if (audience && audience !== "all") {
    alternate.searchParams.set("for", audience);
  } else {
    alternate.searchParams.delete("for");
  }

  languageLink.href = alternate.href;
}

window.addEventListener("hashchange", updateLanguageLink);

function targetFromHash(hash) {
  if (!hash) return null;
  let id = hash.startsWith("#") ? hash.slice(1) : hash;
  try {
    id = decodeURIComponent(id);
  } catch {
    // Keep the original fragment if it is malformed.
  }
  return document.getElementById(id);
}

function selectButton(buttons, selected) {
  buttons.forEach((button) => button.setAttribute("aria-pressed", String(button === selected)));
}

const legacyServiceLinks = ["adhd", "ocd", "anxiety", "school", "school-attendance", "trauma", "relationships", "growth"];
if (window.location.pathname.endsWith("/working-together.html")
    && legacyServiceLinks.includes(window.location.hash.slice(1))) {
  window.location.replace(`areas-of-practice.html${window.location.search}${window.location.hash}`);
}

const serviceFilters = document.querySelector("[data-service-filters]");
if (serviceFilters) {
  const buttons = [...serviceFilters.querySelectorAll("[data-filter]")];
  const cards = [...document.querySelectorAll("[data-service]")];
  const audienceDetails = [...document.querySelectorAll("[data-detail-audiences]")];
  const status = document.querySelector("[data-filter-status]");

  function filterServices(selected, syncUrl = false) {
    selectButton(buttons, selected);
    const audience = selected.dataset.filter;
    cards.forEach((card) => {
      card.hidden = audience !== "all" && !card.dataset.audiences.split(" ").includes(audience);
    });
    audienceDetails.forEach((detail) => {
      detail.hidden = audience !== "all" && !detail.dataset.detailAudiences.split(" ").includes(audience);
    });
    const count = cards.filter((card) => !card.hidden).length;
    status.textContent = isChinese ? `共找到 ${count} 项相关内容。` : `${count} areas of support shown.`;
    if (syncUrl && window.history?.replaceState) {
      const nextUrl = new URL(window.location.href);
      if (audience && audience !== "all") {
        nextUrl.searchParams.set("for", audience);
      } else {
        nextUrl.searchParams.delete("for");
      }
      const activeTarget = targetFromHash(nextUrl.hash);
      if (activeTarget?.closest("[hidden]")) nextUrl.hash = "";
      window.history.replaceState(null, "", nextUrl);
    }
    updateLanguageLink();
  }

  function revealServiceFromHash() {
    const target = targetFromHash(window.location.hash);
    const card = target?.closest("[data-service]");
    if (!target || !card) return;
    if (target.closest("[hidden]")) filterServices(buttons[0], true);
    const details = card.querySelector("details");
    if (details) details.open = true;
    requestAnimationFrame(() => {
      if (!target.closest("[hidden]")) target.scrollIntoView({ block: "start" });
    });
  }

  serviceFilters.hidden = false;
  const audience = new URLSearchParams(window.location.search).get("for");
  const initial = buttons.find((button) => button.dataset.filter === audience) ?? buttons[0];
  filterServices(initial, false);
  revealServiceFromHash();
  window.addEventListener("hashchange", revealServiceFromHash);

  buttons.forEach((button) => button.addEventListener("click", () => filterServices(button, true)));
}

const prepOptions = document.querySelector("[data-prep-options]");
if (prepOptions) {
  const options = isChinese ? {
    self: {
      title: "为自己咨询",
      text: "了解个人预约、会谈安排、收费及保险报销。",
      subject: "预约 15 分钟免费初谈",
      body: "你好！\n\n我想预约一次 15 分钟的免费视频初谈，请问近期哪些时间段方便？\n\n谢谢！",
    },
    child: {
      title: "为孩子咨询",
      text: "了解首次会谈安排、青少年知情同意及家长参与方式。",
      subject: "为孩子预约 15 分钟免费初谈",
      body: "你好！\n\n我想了解一下孩子接受心理治疗的相关安排，请问近期什么时候方便进行 15 分钟免费初谈？\n\n谢谢！",
    },
    question: {
      title: "其他问题",
      text: "咨询其他与心理治疗服务有关的事项。",
      subject: "关于心理治疗的咨询问题",
      body: "你好！\n\n我想咨询以下问题：\n\n［请填写你的问题］\n\n谢谢！",
    },
  } : {
    self: {
      title: "For myself",
      text: "Ask about individual appointments, scheduling, fees, and insurance reimbursement.",
      subject: "15-minute consultation inquiry",
      body: "Hello,\n\nI’d like to arrange a free 15-minute video consultation. Could you let me know what times might be available?\n\nThank you,",
    },
    child: {
      title: "For my child",
      text: "Ask about initial session arrangements, youth consent, and parent involvement.",
      subject: "15-minute consultation for my child",
      body: "Hello,\n\nI’m writing to ask about therapy for my child and would like to arrange a free 15-minute video consultation.\n\nThank you,",
    },
    question: {
      title: "Other questions",
      text: "Ask any other practical questions about psychotherapy services.",
      subject: "Question about psychotherapy",
      body: "Hello,\n\nI would like to ask the following question:\n\n[Please write your question here]\n\nThank you,",
    },
  };
  const buttons = [...prepOptions.querySelectorAll("[data-prep-choice]")];
  const title = document.querySelector("[data-prep-title]");
  const description = document.querySelector("[data-prep-text]");
  const draft = document.querySelector("[data-email-draft]");
  const gmailDraft = document.querySelector("[data-gmail-draft]");
  const email = draft.getAttribute("href").split("?")[0];
  const rawEmail = email.replace(/^mailto:/i, "");
  const copyEmail = document.querySelector("[data-copy-email]");
  const emailStatus = document.querySelector("[data-email-status]");
  const contactCard = document.getElementById("contact");
  const contactHeading = contactCard?.querySelector("#contact-title");

  if (copyEmail) {
    copyEmail.hidden = false;
    copyEmail.addEventListener("click", async () => {
      const ok = await copyTextReliably(rawEmail);
      if (emailStatus) {
        emailStatus.textContent = ok
          ? (isChinese ? "已复制邮箱地址。" : "Email address copied.")
          : (isChinese ? "请选中上方邮箱地址手动复制。" : "Please select and copy the email address above.");
        emailStatus.classList.add("is-visible");
      }
    });
  }

  function focusContactHeading() {
    if (contactHeading) contactHeading.focus({ preventScroll: true });
  }

  if (window.location.hash === "#contact") {
    requestAnimationFrame(focusContactHeading);
  }

  document.querySelectorAll('a[href="#contact"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      if (!contactCard) return;
      e.preventDefault();
      if (window.location.hash !== "#contact" && window.history?.pushState) {
        const nextUrl = new URL(window.location.href);
        nextUrl.hash = "contact";
        window.history.pushState(null, "", nextUrl);
      }
      const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      (contactHeading || contactCard).scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      focusContactHeading();
      contactCard.classList.remove("is-highlighted");
      void contactCard.offsetWidth;
      contactCard.classList.add("is-highlighted");
      updateLanguageLink();
    });
  });

  function updatePreparation(button) {
    const option = options[button.dataset.prepChoice];
    selectButton(buttons, button);
    title.textContent = option.title;
    description.textContent = option.text;
    draft.href = `${email}?subject=${encodeURIComponent(option.subject)}&body=${encodeURIComponent(option.body)}`;
    if (gmailDraft) {
      gmailDraft.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(rawEmail)}&su=${encodeURIComponent(option.subject)}&body=${encodeURIComponent(option.body)}`;
    }
  }

  prepOptions.hidden = false;
  updatePreparation(buttons[0]);
  buttons.forEach((button) => button.addEventListener("click", () => updatePreparation(button)));
}

updateLanguageLink();
