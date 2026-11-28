# Instructor classroom controls

Instructors use the normal join page and instructor code, not an admin account.

- Students request microphone access when joining. Instructors can mute or invite them to unmute from participant tiles. An invitation unlocks the student's Mic button; it does not activate their microphone.
- Student cameras start disabled. The instructor selects **Camera Allow** on a participant tile. The student then selects **Enable camera** and accepts the browser prompt. **Camera Revoke** stops camera capture and removes the LiveKit camera publishing grant. Permissions last for the room's in-memory lifetime, not across server restarts.
- Students use **Raise hand / Lower hand**. The instructor sees a hand indicator on their tile. Hand state clears on disconnect.
- Screen sharing requests audio capture. For reliable video audio, use Chrome/Edge, share a browser tab, and select **Share tab audio**. System/window audio support depends on the operating system and browser. Microphone capture alone does not capture a video's sound.
- Receivers get an **Enable session audio** button if browser autoplay is blocked. Speakers/headphones and site audio permissions must also allow playback.

Camera grants are instructor-only and room-scoped. Existing administrator moderation is retained. Socket session registration now verifies the signed LiveKit token so an untrusted client cannot select an instructor role in the socket payload.

## Install on the Windows host

These repository changes do not automatically update a downloaded Windows copy.

1. Back up the host's `.env` securely; never publish it or overwrite it with example values.
2. Stop the `CPREC Livestream Proctor` scheduled task (and any manual server).
3. Update `server.js`, `public/index.html`, and `public/js/student.js` from this version, preserving `.env` and runtime `data/`.
4. Start the scheduled task. Check local and public `/health`.
5. Hard-refresh all clients. If Cloudflare caches older HTML/JS, purge those assets.

## Manual acceptance test (two devices)

1. Join as instructor; join another device as student. Confirm microphone prompt at join and camera off/disabled.
2. Raise/lower the student's hand; verify the instructor's tile indicator.
3. Allow camera. Confirm it stays off until the student clicks Enable camera. Revoke it and verify capture stops. Confirm students cannot grant themselves camera permission.
4. Mute the student, then invite to unmute. Confirm no automatic microphone activation; the student must click Mic.
5. Share a browser tab containing a video with tab audio selected. Verify video and audio on the second device. Test Enable session audio if playback is blocked.
6. End the room and rejoin. Confirm fresh camera restrictions and no stale hand indicator.

Automated validation: `npm test` covers HTTP/JWT smoke checks and socket classroom flows. Actual media capture, autoplay and live LiveKit permission enforcement require the manual browser test with real credentials.

## Personal notification bubbles

Every participant has **My popups → Chat popups**, enabled by default. Instructors additionally have **Raised-hand popups**. Each switch affects only this browser and is remembered on that browser; it does not disable chat, clear raised hands, or change another participant's settings. Disabling a type dismisses its current bubbles. Bubbles can also be dismissed individually and expire after eight seconds; at most three are visible. Notifications follow the fullscreen video tile.

Instructors receive a hand bubble when a student raises their hand. Lowering the hand or disconnecting clears that student's bubble. Chat popups show other participants' incoming messages, including while the chat panel is open. Own messages do not trigger popups.

Instructor participant tiles expose **Mute / Ask unmute**, **Camera Allow / Revoke**, **Screen sharing Allow / Revoke**, and **Remove**. Removing requires confirmation. These controls need an instructor session, not an admin login. Camera and microphone activation remain student-controlled; unmute is an invitation, not remote microphone activation. Removal disconnects a participant; it is not a permanent ban.

Additional acceptance checks:
- Disable chat popups on one device; messages remain in chat and other devices still get bubbles. Refresh and verify the setting persists.
- Disable instructor hand bubbles; the hand indicator must still update. Re-enable and raise a hand again.
- Check dismiss/expiry, fullscreen notification visibility, and readable moderation buttons on mobile-sized tiles.
- Grant/revoke student screen sharing from the instructor tile; confirm Remove disconnects the intended participant only.
