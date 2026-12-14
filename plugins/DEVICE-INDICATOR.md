# Device Indicator custom plugin

Paste `plugins/deviceindicator.js` into Yap++'s Custom Plugin editor and choose **Add plugin**.

## What it does
- Detects PC, mobile or tablet.
- Adds a small device symbol beside messages carrying a Device Indicator marker.
- With user permission, reports anonymous installation statistics to the Device Indicator dashboard.
- Sends a heartbeat every five minutes while the plugin is active.

## Telemetry and privacy
The optional report contains only a random installation UUID stored locally, device category, and first/last-seen timestamps. It does not include Yap++ usernames, message contents, location or passwords in the telemetry fields. As with any network request, Supabase receives ordinary connection metadata. Counts are installations, not verified unique people.

On first activation, choose **OK** to allow anonymous reporting or **Cancel** to keep reporting off. If you accepted and later want to stop reporting, disable the plugin; it will stop sending heartbeats. Inactive records are cleaned up after 30 days when a later heartbeat is received.

The included Supabase key is a public publishable key. No service-role key is included.
