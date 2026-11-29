const redditPost = "shreddit-post";
const homeFeed = /^\/(?:home|best)?\/?$/;
const feedTabLists = '[role="tablist"], shreddit-feed-tabs, faceplate-tab-group, [data-testid="feed-tabs"]';
const feedTabControls = 'a, button, [role="tab"]';
const suggestedPost = '[recommended], [is-recommended="true"], [data-is-recommended="true"], [data-testid="recommended-post"]';
const recommendationReason = '[slot="recommendation-reason"], [data-testid="recommendation-reason"], shreddit-recommendation-reason';
const mediaSelector = '[slot="post-media-container"], shreddit-post-media, shreddit-gallery-carousel';
const sidebar = ':is(#right-sidebar, [data-testid="right-sidebar"], shreddit-subreddit-sidebar)';
const sidebarLabels = new Map([
  ["recommended communities", "redditHideSuggestions"],
  ["communities you might like", "redditHideSuggestions"],
  ["popular communities", "redditHideSuggestions"],
  ["trending today", "redditHideTrends"],
  ["trending on reddit", "redditHideTrends"],
  ["recent posts", "redditHideRecent"],
  ["recently viewed", "redditHideRecent"],
]);
const cssSettings = {
  redditHideAds: "data-cleanclean-reddit-ads",
  redditHideSuggestions: "data-cleanclean-reddit-suggestions",
  redditHideTrends: "data-cleanclean-reddit-trends",
  redditHideRecent: "data-cleanclean-reddit-recent",
  redditHideOutlines: "data-cleanclean-reddit-outlines",
  redditHideChat: "data-cleanclean-reddit-chat",
  redditHideNotifications: "data-cleanclean-reddit-notifications",
  redditHideSaved: "data-cleanclean-reddit-saved",
  redditHidePremium: "data-cleanclean-reddit-premium",
  redditHidePopular: "data-cleanclean-reddit-popular",
};

let settings;
let pending = false;
let feedChoice;
let hidden = new Set();

function chooseHomeFeed() {
  if (!homeFeed.test(location.pathname)) {
    feedChoice = undefined;
    return;
  }

  for (const list of document.querySelectorAll(feedTabLists)) {
    const choices = Array.from(list.querySelectorAll(feedTabControls));
    const following = choices.find((choice) => /^following$/i.test(choice.textContent.trim()));
    const forYou = choices.find((choice) => /^for you$/i.test(choice.textContent.trim()));
    if (!following || !forYou) continue;

    const target = settings.redditFollowingOnly ? following : forYou;
    if (feedChoice !== target) {
      feedChoice = target;
      if (!target.matches('[aria-selected="true"], [aria-current="page"], [aria-current="true"]')) {
        target.click();
      }
    }
    return;
  }

  feedChoice = undefined;
}

function addSidebarCards(nextHidden) {
  const cardSelector = 'section, aside, [role="region"], faceplate-card, [data-testid*="sidebar-card"]';
  for (const label of document.querySelectorAll(`${sidebar} :is(h2, h3, [role="heading"], [aria-label])`)) {
    const title = label.getAttribute("aria-label") || label.textContent;
    const setting = sidebarLabels.get(title.trim().toLowerCase());
    const card = label.closest(cardSelector);
    if (setting && settings[setting] && card && !card.matches(sidebar)
        && !card.querySelector('input, [role="search"]')) nextHidden.add(card);
  }
}

function updateReddit() {
  chooseHomeFeed();
  const nextHidden = new Set();
  const flaggedPhotos = new Set();
  const filterRecommendations = settings.redditFollowingOnly && homeFeed.test(location.pathname);
  addSidebarCards(nextHidden);

  for (const post of document.querySelectorAll(redditPost)) {
    if (filterRecommendations && (post.matches(suggestedPost) || post.querySelector(recommendationReason))) {
      nextHidden.add(post);
      continue;
    }

    if (!settings.redditHideAiImages) continue;

    const title = post.getAttribute("post-title") ?? post.querySelector('[slot="title"]')?.textContent ?? "";
    const caption = post.querySelector('[slot="text-body"], [data-post-click-location="text-body"]')?.textContent ?? "";
    const flair = post.querySelector('[slot="post-flair"]')?.textContent ?? "";
    const disclosed = disclosurePattern.test(`${title} ${caption} ${flair}`);

    for (const media of post.querySelectorAll(mediaSelector)) {
      const parentMedia = media.parentElement.closest(mediaSelector);
      if (parentMedia && post.contains(parentMedia)) continue;
      if (media.querySelector("video, shreddit-player, shreddit-async-loader[loading='video']")) continue;

      const images = Array.from(media.querySelectorAll("img"));
      if (images.length && (disclosed || images.some((image) => disclosurePattern.test(image.alt)))) {
        flaggedPhotos.add(media);
      }
    }
  }

  for (const element of hidden) {
    if (!nextHidden.has(element)) element.classList.remove(hiddenClass);
  }
  for (const element of nextHidden) element.classList.add(hiddenClass);
  hidden = nextHidden;
  updateAiImages(flaggedPhotos);
}

function scheduleRedditUpdate() {
  if (!settings || pending) return;

  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    updateReddit();
  });
}

watchSettings((next) => {
  if (settings?.redditFollowingOnly !== next.redditFollowingOnly) feedChoice = undefined;
  settings = next;

  for (const [key, attribute] of Object.entries(cssSettings)) {
    document.documentElement.toggleAttribute(attribute, settings[key]);
  }

  scheduleRedditUpdate();
});

new MutationObserver(scheduleRedditUpdate).observe(document.body, {
  subtree: true,
  childList: true,
  characterData: true,
  attributes: true,
  attributeFilter: ["aria-label", "aria-selected", "post-title", "alt", "recommended", "is-recommended", "data-is-recommended"],
});
window.addEventListener("popstate", scheduleRedditUpdate);
