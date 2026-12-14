# Device Indicator

Enable **Device Indicator** in Yap++'s plugin list. There is no separate device-icon toggle.

## What it does

- Detects the current client category: PC, mobile, or tablet.
- Adds a small device icon beside messages sent by Yap++ users who have this plugin enabled.
- Works in channels and servers wherever those messages are visible.
- Re-scans message updates so badges survive normal chat-list rerenders.

## How device sharing works

When enabled, the plugin adds a short, invisible marker containing only the device category to messages you send. Other users running this plugin read that marker and display the matching icon. The marker is stored as part of the message content; users without this plugin may not see the icon.

The plugin does not use a database, Supabase credentials, device IDs, fingerprints, location, or an external tracking service. It does not collect hardware details.

## Limitations

- An icon appears only after that user sends a message while the plugin is enabled.
- It cannot identify silent members or show a reliable device icon for every person in a member list without a shared presence feature from yapin.
- Messages sent before the plugin was enabled do not contain a device marker.
