# Device Indicator custom plugin

Paste the contents of `plugins/deviceindicator.js` into Yap++'s Custom Plugin editor and choose **Add plugin**.

## What this first version does
- Detects whether the current client is a PC, mobile device, or tablet.
- Adds a small device symbol to the current user's own chat messages.
- Includes a small on/off control in the bottom-right corner.
- Shares no device data with anyone.

## Important limitation
This is a local preview. Other people cannot see your device type, and you cannot see theirs, yet. Cross-user display needs a supported shared presence/device field from yapin or another authorized shared service. Do not add private API keys or service-role keys to a client plugin.
