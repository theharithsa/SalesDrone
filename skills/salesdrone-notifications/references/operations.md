# Operational reference

Use the current source and [shared contract](../../SHARED.md) when applying these module-specific recipes. Release dates, prior approvals and screenshot versions are historical evidence in [CHANGELOG](../../../CHANGELOG.md) and [release plans](../../../releases/); they never authorize a new deployment.

## Material 3 v2  guidance

Material v2 styles the existing Radix overlay and tonal unread rows. Keep modal focus/Escape and read/unread actions; verify the notification-row selector, narrow overlay bounds and scroll containment. No inbox API or push registration policy changes.


Apple reminder delivery uses the same authorized FCM send as web. The APNs alert uses generic lock-screen text, expires after one hour and carries the existing in-app destination. A physical iPhone and a Firebase APNs signing key are required to verify remote display.
