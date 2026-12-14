# Device Indicator custom plugin

Paste the contents of `plugins/deviceindicator.js` into Yap++'s Custom Plugin editor and choose **Add plugin**.

## Settings
- Open Yap++ Settings and go to **Custom Plugins**.
- Find **Device Indicator** and select its gear icon.
- Use **Show device icon** to turn the message badge on or off. There is no floating on/off button.

## What it does
- Detects whether the current client is a PC, mobile device, or tablet.
- Adds a small device symbol beside the current user's own messages.
- Re-scans after chat updates so the badge is less likely to disappear during message-list rerenders.
- Saves the display preference locally.

## Important limitation
This is a local preview. Other people cannot see your device type, and you cannot see theirs. Cross-user display needs a supported shared presence/device field from yapin or another authorized shared service. Do not add private API keys or service-role keys to a client plugin.
