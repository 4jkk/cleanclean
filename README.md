# cleanclean

cleanclean is a desktop browser extension for Zen and Firefox that lets you customize your X and Reddit feeds. Each site has its own preferences.

## Features

| | X | Reddit |
| --- | --- | --- |
| Feed | Switch Home between **Following** and **For you** | Use **Following** where available and hide marked recommendations on Home |
| Ads and images | Hide recognized promoted posts and collapse likely AI images | Hide recognized promoted posts and ad panels and collapse likely AI images |
| Panels | Hide **Who to follow** in timelines and the sidebar, **You might like**, **What’s happening**, **Today’s News**, and Premium promotions | Hide community suggestions, trending panels, and recent posts |
| Layout | Remove sidebar card outlines and hide selected controls such as Grok, Chat, and Bookmarks | Remove sidebar card outlines and hide selected controls such as Chat, Saved, and Popular |

The AI-image filter looks for disclosure phrases in text associated with an image. It can miss undisclosed images or collapse an image by mistake. Use the reveal button to inspect a collapsed image. On Reddit, **Following only** can miss recommendations that Reddit does not mark. The Reddit preferences tab also links to Reddit’s own Home feed settings.

## Try it locally

1. Clone or download this repository.
2. In Zen or desktop Firefox, open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on** and select [`manifest.json`](manifest.json).
4. Open or refresh X or Reddit. Open **cleanclean** from the browser toolbar, or find it in `about:addons` and open **Preferences**. Choose the **X** or **Reddit** tab to change its settings.

Temporary installs are removed when the browser restarts. After editing the source, click **Reload** in `about:debugging` and refresh the site.

## Development

The extension uses Manifest V3 and plain JavaScript, HTML, and CSS. The browser loads the source files directly.

```sh
npx web-ext lint
npx web-ext build
```

The build writes a ZIP to `web-ext-artifacts/`. When testing changes, check both sites while signed in, including feed switching, newly loaded posts, and restoring hidden items. Both sites change their layouts, so some filters may need updates over time.

## Privacy

cleanclean runs on X and Reddit. It reads page content locally to apply your filters and saves preferences in browser extension storage. It does not send page content or preferences to an external service.
