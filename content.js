const postSelector = 'article[data-testid="tweet"]';
const placementSelector = '[data-testid="placementTracking"]';
const sidebarSettings = new Map([
  ["what's happening", "hideHappening"],
  ["trends for you", "hideHappening"],
  ["trending now", "hideHappening"],
  ["today's news", "hideNews"],
  ["get grok bot with x premium", "hideGrokPromo"],
  ["you might like", "hideYouMightLike"],
  ["who to follow", "hideOtherSidebar"],
  ["subscribe to premium", "hideOtherSidebar"],
]);
const sidebarPanelSelector =
  'aside, section, [role="region"], [role="complementary"], [data-testid="trend"]';
const headingSelector = 'h1, h2, h3, [role="heading"]';
const nav = ':is(header, nav, [role="navigation"], [role="menu"])';
const control = ':is(a, button, [role="button"], [role="menuitem"])';
const chatRoutes = /^\/(?:i\/)?(?:messages|chat)(?:\/|$)/;
const buttonSelectors = {
  hideGrok: [
    `${nav} :is(a[href="/i/grok"], a[href^="/i/grok?"], [data-testid="GrokTab"])`,
    `${control}:is([data-testid*="grok" i], [aria-label*="Grok" i], [title*="Grok" i])`,
    '[data-testid="GrokDrawerHeader"], [data-testid="GrokDrawerLauncher"]',
  ],
  hideCalls: [
    `${nav} :is(a[href="/i/calls"], a[href^="/i/calls/"], [aria-label="Calls" i])`,
  ],
  hideChatCall: [
    `${control}:is([data-testid="callButton"], [data-testid="dmCallButton"], [data-testid="audioCallButton"], [data-testid="videoCallButton"], [aria-label="Call" i], [aria-label="Audio call" i], [aria-label="Video call" i], [aria-label^="Start a call" i], [aria-label^="Start an audio call" i], [aria-label^="Start a video call" i])`,
  ],
  hideBookmarks: [
    `${nav} :is(a[href="/i/bookmarks"], a[href^="/i/bookmarks/"], a[href="/bookmarks"], [aria-label="Bookmarks" i])`,
    `${postSelector} ${control}:is([data-testid*="bookmark" i], [aria-label*="bookmark" i], [aria-label="Save" i], [aria-label="Unsave" i])`,
  ],
  hideChat: [
    `${nav} :is(a[href="/messages"], a[href="/i/chat"], a[href="/chat"], a[href^="https://chat.x.com"], [aria-label="Chat" i], [aria-label="Messages" i])`,
    `${control}:is([data-testid="ChatDrawerToggle" i], [data-testid="DMDrawerToggle" i], [aria-label="Open chat" i], [aria-label="Open messages" i], [aria-label="Expand messages" i])`,
    '[data-testid="DMDrawerHeader"], [data-testid="ChatDrawerHeader"]',
  ],
  hideLists: [`${nav} :is(a[href="/i/lists"], a[href$="/lists"])`],
  hideCommunities: [`${nav} :is(a[href="/i/communities"], a[href$="/communities"])`],
  hidePremium: [`${nav} :is(a[href^="/i/premium"], a[href^="/i/verified-orgs"], [aria-label="Premium" i], [aria-label="Verified Organizations" i])`],
};

let settings;
let lastTabList;
let applyTimelinePreference = true;
let framePending = false;
let hiddenContainers = new Set();

function findTimelineTabs() {
  if (!/^\/home\/?$/.test(location.pathname)) return null;

  for (const tabList of document.querySelectorAll('[role="tablist"]')) {
    const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
    const following = tabs.find((tab) => tab.textContent.trim() === "Following");
    const forYou = tabs.find((tab) => tab.textContent.trim() === "For you");

    if (following && forYou) return { tabList, following, forYou };
  }

  return null;
}

function updateTimeline() {
  const tabs = findTimelineTabs();

  if (!tabs) {
    lastTabList = undefined;
    return;
  }

  const { tabList, following, forYou } = tabs;
  if (tabList !== lastTabList || applyTimelinePreference) {
    lastTabList = tabList;
    applyTimelinePreference = false;
    const target = settings.followingOnly ? following : forYou;
    if (target.getAttribute("aria-selected") !== "true") target.click();
  }
}

// A manual click on X's tabs also updates the saved timeline preference.
document.addEventListener("click", (event) => {
  if (!settings || !event.isTrusted || !(event.target instanceof Element)) return;

  const tab = event.target.closest('[role="tab"]');
  if (!tab) return;

  const tabs = findTimelineTabs();
  if (tab === tabs?.following || tab === tabs?.forYou) {
    saveSetting("followingOnly", tab === tabs.following).catch(reportTimelineError);
  }
}, true);

function reportTimelineError(error) {
  console.error("cleanclean could not save the timeline preference:", error);
  scheduleUpdate();
}

function adContainer(post) {
  const cell = post.closest('[data-testid="cellInnerDiv"]');
  const row = cell?.querySelectorAll("article").length === 1 ? cell : post;

  if (post.closest(placementSelector) || row.querySelector(placementSelector)) {
    return row;
  }

  const labelSelector = '[data-testid="socialContext"], [data-testid="adLabel"]';
  for (const label of row.querySelectorAll(labelSelector)) {
    if (/^(?:ad|promoted)$/i.test(label.textContent.trim())) return row;
  }

  return null;
}

function sidebarSetting(label = "") {
  const normalized = label.trim().toLowerCase().replace(/’/g, "'").replace(/^timeline:\s*/, "");
  return sidebarSettings.get(normalized);
}

function addSidebarPanels(hidden) {
  const sidebar = document.querySelector('[data-testid="sidebarColumn"]');
  if (!sidebar) return;

  sidebar.classList.toggle("x-cleaner-sidebar-outlines", settings.hideSidebarOutlines);
  const protectedContent = 'input, [role="search"]';
  const roundedCards = new Set();
  for (const card of sidebar.querySelectorAll('div, aside, section')) {
    const style = getComputedStyle(card);
    if (parseFloat(style.borderTopWidth) && parseFloat(style.borderTopLeftRadius)
        && !card.querySelector(protectedContent)) {
      roundedCards.add(card);
    }
  }

  // Some of X's cards use plain spans and divs for their titles and wrappers.
  const cardSettings = new Map();
  for (const label of sidebar.querySelectorAll(`${headingSelector}, span, div[dir], [aria-label]`)) {
    const setting = sidebarSetting(label.textContent) ?? sidebarSetting(label.getAttribute("aria-label") ?? "");
    if (!setting) continue;

    for (let card = label.parentElement; card && card !== sidebar; card = card.parentElement) {
      if (!roundedCards.has(card)) continue;

      if (!cardSettings.has(card)) cardSettings.set(card, new Set());
      cardSettings.get(card).add(setting);
      break;
    }
  }

  for (const [card, matches] of cardSettings) {
    // News stories can also carry a "Trending now" label.
    if (matches.has("hideNews")) matches.delete("hideHappening");
    if (matches.size === 1 && settings[matches.values().next().value]) hidden.add(card);
  }

  if (settings.hideSidebarOutlines) {
    for (const card of roundedCards) {
      if (!card.textContent.trim() && !card.querySelector("img, video, canvas, iframe")) {
        hidden.add(card);
      }
    }
  }

  for (const panel of sidebar.querySelectorAll(sidebarPanelSelector)) {
    if (panel.querySelector(protectedContent)) continue;

    const headingSettings = new Set();
    for (const heading of panel.querySelectorAll(headingSelector)) {
      const setting = sidebarSetting(heading.textContent);
      if (setting) headingSettings.add(setting);
    }

    // The visible heading can be more specific than X's accessibility label.
    if (headingSettings.size > 1) continue;
    const setting = headingSettings.values().next().value
      ?? sidebarSetting(panel.getAttribute("aria-label") ?? "")
      ?? (panel.dataset.testid === "trend" ? "hideHappening" : undefined);

    if (settings[setting]) hidden.add(panel);
  }
}

function addFollowSuggestions(hidden) {
  const primary = document.querySelector('[data-testid="primaryColumn"]');
  if (!primary) return;

  const rowSelector = '[data-testid="cellInnerDiv"]';
  const userSelector = '[data-testid="UserCell"]';
  const moduleSelector = 'aside, section, [role="region"], [data-testid="userCarousel"]';
  for (const label of primary.querySelectorAll(`${headingSelector}, span, [aria-label]`)) {
    const titles = [label.textContent, label.getAttribute("aria-label") ?? ""];
    if (!titles.some((title) => title.trim().toLowerCase() === "who to follow")
        || label.closest(postSelector)) continue;

    const row = label.closest(rowSelector);
    const module = label.closest(moduleSelector);
    if (module && module !== primary && module.querySelector(userSelector)
        && !module.querySelector(postSelector)) {
      hidden.add(module);
    } else if (row && !row.querySelector(postSelector)) {
      hidden.add(row);
      // Some timelines put each suggested account in a separate feed row.
      for (let next = row.nextElementSibling; next; next = next.nextElementSibling) {
        if (!next.matches(rowSelector) || !next.querySelector(userSelector)
            || next.querySelector(postSelector)) break;
        hidden.add(next);
      }
    }
  }
}

function addHiddenButtons(hidden) {
  for (const [setting, selectors] of Object.entries(buttonSelectors)) {
    if (setting === "hideChatCall") {
      if (!settings.hideCalls || !chatRoutes.test(location.pathname)) continue;
    } else if (!settings[setting]) {
      continue;
    }

    for (const control of document.querySelectorAll(selectors.join(", "))) {
      hidden.add(control);
    }
  }
}

function updatePage() {
  for (const obsoleteToggle of document.querySelectorAll(".x-cleaner-timeline-toggle")) {
    obsoleteToggle.remove();
  }
  updateTimeline();

  const hidden = new Set();
  const flaggedPhotos = new Set();
  addSidebarPanels(hidden);
  if (settings.hideOtherSidebar) addFollowSuggestions(hidden);
  addHiddenButtons(hidden);

  if (settings.hideAds || settings.hideAiImages) {
    for (const post of document.querySelectorAll(postSelector)) {
      const ad = settings.hideAds && adContainer(post);
      if (ad) {
        hidden.add(ad);
        continue;
      }

      if (!settings.hideAiImages) continue;

      const caption = post.querySelector('[data-testid="tweetText"]')?.textContent ?? "";
      const disclosedInCaption = disclosurePattern.test(caption);
      for (const photo of post.querySelectorAll('[data-testid="tweetPhoto"]')) {
        const image = photo.querySelector("img");
        if (image && (disclosedInCaption || disclosurePattern.test(image.alt))) {
          flaggedPhotos.add(photo);
        }
      }
    }
  }

  for (const element of hiddenContainers) {
    if (!hidden.has(element)) element.classList.remove(hiddenClass);
  }
  for (const element of hidden) element.classList.add(hiddenClass);
  hiddenContainers = hidden;

  updateAiImages(flaggedPhotos);
}

function scheduleUpdate() {
  if (!settings || framePending) return;

  framePending = true;
  requestAnimationFrame(() => {
    framePending = false;
    updatePage();
  });
}

watchSettings((nextSettings) => {
  if (settings?.followingOnly !== nextSettings.followingOnly) {
    applyTimelinePreference = true;
  }
  settings = nextSettings;
  scheduleUpdate();
});

const observer = new MutationObserver(scheduleUpdate);
observer.observe(document.body, {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ["aria-selected", "aria-label", "data-testid", "href", "title", "alt"],
});
window.addEventListener("popstate", scheduleUpdate);
