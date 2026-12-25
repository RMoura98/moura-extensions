# moura-extensions

My Chrome extensions.

## Overtone

Identifies the music playing in the current tab, right on the page, then finds it on Google.

| Listening | Found |
| --- | --- |
| ![Glowing overlay with bars that follow the music](previews/overtone-listening.png) | ![Result card with the song, a Google search button and music apps](previews/overtone-match.png) |

- The bars and glow follow the tab's real audio
- One click to Google, Spotify, YouTube Music or Apple Music
- Choose which buttons to show, and whether one opens automatically
- Shows how many lookups you have left today, or how many you've used with your own token
- History with a link back to the page, and to the exact moment on YouTube, Twitch and Vimeo
- No analytics, and it only runs on a tab when you start it there

### Install

1. [Download this repo](https://github.com/RMoura98/moura-extensions/archive/refs/heads/main.zip) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and pick the `overtone` folder.
4. Open a tab that's playing music, then click the icon or press `Alt+Shift+S`.

### Recognition

Songs are recognised by [AudD](https://audd.io/). Without a token, Overtone uses AudD's public test token, which has a small daily limit. Add your own in Overtone's settings, from the [AudD dashboard](https://dashboard.audd.io/).

### Privacy

See the [privacy policy](overtone/PRIVACY.md).
