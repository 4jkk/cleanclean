const defaultSettings = Object.freeze({
  followingOnly: false,
  hideAds: true,
  cleanSidebar: true,
  hideAiImages: true,
  hideHappening: null,
  hideYouMightLike: null,
  hideOtherSidebar: null,
  hideNews: true,
  hideGrokPromo: true,
  hideSidebarOutlines: true,
  hideGrok: true,
  hideCalls: true,
  hideBookmarks: true,
  hideChat: true,
  hideLists: false,
  hideCommunities: false,
  hidePremium: true,
  redditFollowingOnly: false,
  redditHideAds: true,
  redditHideAiImages: true,
  redditHideSuggestions: true,
  redditHideTrends: true,
  redditHideRecent: true,
  redditHideOutlines: true,
  redditHideChat: false,
  redditHideNotifications: false,
  redditHideSaved: false,
  redditHidePremium: false,
  redditHidePopular: false,
});

function saveSetting(key, enabled) {
  return browser.storage.local.set({ [key]: enabled });
}

function watchSettings(update) {
  const settings = { ...defaultSettings };
  const updatedKeys = new Set();
  let ready = false;

  function notify() {
    // Older installs used one switch for sidebar cleanup.
    update({
      ...settings,
      hideHappening: settings.hideHappening ?? settings.cleanSidebar,
      hideYouMightLike: settings.hideYouMightLike ?? settings.cleanSidebar,
      hideOtherSidebar: settings.hideOtherSidebar ?? settings.cleanSidebar,
    });
  }

  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;

    for (const key of Object.keys(defaultSettings)) {
      if (!(key in changes)) continue;
      updatedKeys.add(key);
      settings[key] = changes[key].newValue ?? defaultSettings[key];
    }

    if (ready) notify();
  });

  browser.storage.local.get(defaultSettings).then((saved) => {
    for (const key of Object.keys(defaultSettings)) {
      if (!updatedKeys.has(key)) settings[key] = saved[key];
    }

    ready = true;
    notify();
  });
}
