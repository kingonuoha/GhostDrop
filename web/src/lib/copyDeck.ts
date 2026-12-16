/**
 * Playful room feedback copy deck.
 * Source: docs/02-brand-persona-and-copy.md sections 3 and 4.
 *
 * Rules enforced here:
 * - every user facing string is plain English, zero emojis, zero em dashes
 * - raw transport and protocol text never reaches the screen
 * - components render these strings, they never build their own error text
 */

import type { TtlPreset } from '../types/protocol'

export type RoomFeedbackKey =
  | 'SUCCESS_PEER_JOINED'
  | 'SUCCESS_TEXT_SENT'
  | 'SUCCESS_TEXT_RECEIVED'
  | 'SUCCESS_COPIED'
  | 'SUCCESS_COPIED_IMAGE'
  | 'SUCCESS_SAVED'
  | 'SUCCESS_SHARED'
  | 'SUCCESS_FILE_SENT'
  | 'SUCCESS_FILE_RECEIVED'
  | 'SUCCESS_DROP_AND_NUKE'
  | 'SUCCESS_PWA_INSTALLED'
  | 'SUCCESS_SHARE_CAUGHT'
  | 'SUCCESS_SHARE_SENT'
  | 'ERR_SHARE_MISSED'
  | 'ERR_ROOM_NOT_FOUND'
  | 'ERR_PEER_DISCONNECTED'
  | 'ERR_LINK_BLOCKED'
  | 'ERR_CAMERA_DENIED'
  | 'ERR_COPY_BLOCKED'
  | 'ERR_CLIPBOARD_BLOCKED'
  | 'ERR_CHUNK_INTERRUPTED'
  | 'ERR_NOTE_TOO_LONG'
  | 'WARN_TTL_EXPIRING_SOON'
  | 'INFO_TTL_EXPIRED'
  | 'INFO_OFFLINE_READY'
  | 'INFO_OFFLINE_REPLY_READY'
  | 'ERR_OFFLINE_CODE_INVALID'
  | 'ERR_MIC_DENIED'

export type RoomFeedbackTone = 'success' | 'error' | 'warning' | 'info'

export interface RoomFeedback {
  key: RoomFeedbackKey
  tone: RoomFeedbackTone
  /** Laroka display headline. */
  title: string
  /** One short reassuring line. */
  body: string
  actionLabel: string
  /** Item name used by the Poof notice, when the caller knows it. */
  itemName?: string
  /** Preset that fired the notice, when the caller knows it. */
  preset?: TtlPreset
  roomCode?: string
}

export interface FeedbackContext {
  roomCode?: string
  fileName?: string
  itemName?: string
  preset?: TtlPreset
}

const FALLBACK_ITEM = 'that item'

function poofBody(preset: TtlPreset | undefined, itemName: string | undefined): string {
  const name = itemName ?? FALLBACK_ITEM

  switch (preset) {
    case 'BURN_ON_COPY':
      return `You copied it once, so we cleaned up ${name} for you.`
    case '15m':
      return `15 minutes passed, so we cleaned up ${name} for you.`
    case '24h':
      return `24 hours passed, so we cleaned up ${name} for you.`
    case 'TAB_CLOSE':
      return 'You closed the page, so everything was cleaned up for you.'
    case '50m':
    default:
      return `50 minutes passed, so we cleaned up ${name} for you.`
  }
}

/**
 * Builds one feedback card from a copy deck key.
 * Callers pass data (file name, room code), never a raw error message.
 */
export function buildFeedback(
  key: RoomFeedbackKey,
  context: FeedbackContext = {},
): RoomFeedback {
  const roomCode = context.roomCode
  const fileName = context.fileName
  const itemName = context.itemName

  switch (key) {
    case 'SUCCESS_PEER_JOINED':
      return {
        key,
        tone: 'success',
        title: 'Connected!',
        body: 'Your screens are linked. Pick a photo or note to send!',
        actionLabel: 'Got It',
      }
    case 'SUCCESS_TEXT_SENT':
      return {
        key,
        tone: 'success',
        title: 'Sent!',
        body: 'Your note just popped up on your other screen.',
        actionLabel: 'Done',
      }
    case 'SUCCESS_TEXT_RECEIVED':
      return {
        key,
        tone: 'success',
        title: 'New note arrived!',
        body: 'Tap copy below to use it.',
        actionLabel: 'Copy',
      }
    case 'SUCCESS_COPIED':
      return {
        key,
        tone: 'success',
        title: 'Copied!',
        body: 'Ready to paste wherever you need it.',
        actionLabel: 'Copied',
      }
    case 'SUCCESS_COPIED_IMAGE':
      // Images land on the picture clipboard, so the words name the picture.
      return {
        key,
        tone: 'success',
        title: 'Copied the picture!',
        body: 'Paste it into any app you like.',
        actionLabel: 'Copied',
      }
    case 'SUCCESS_SAVED':
      return {
        key,
        tone: 'success',
        title: 'Saved!',
        body: `${fileName ?? 'Your file'} is on this device now.`,
        actionLabel: 'Got It',
      }
    case 'SUCCESS_SHARED':
      return {
        key,
        tone: 'success',
        title: 'Off it goes!',
        body: 'Handed straight to your share sheet.',
        actionLabel: 'Done',
      }
    case 'SUCCESS_FILE_SENT':
      return {
        key,
        tone: 'success',
        title: 'All sent!',
        body: `${fileName ?? 'Your file'} is ready on your other screen.`,
        actionLabel: 'Save',
        roomCode,
      }
    case 'SUCCESS_FILE_RECEIVED':
      // The receiving side. The file already landed, so Save keeps it.
      return {
        key,
        tone: 'success',
        title: 'New file arrived!',
        body: `${fileName ?? 'Your file'} just landed on your screen.`,
        actionLabel: 'Save',
        roomCode,
      }
    case 'SUCCESS_DROP_AND_NUKE':
      return {
        key,
        tone: 'success',
        title: 'Sent and cleaned up!',
        body: `${fileName ?? 'Your file'} is safe on your computer and removed here.`,
        actionLabel: 'Done',
        roomCode,
      }
    case 'SUCCESS_PWA_INSTALLED':
      return {
        key,
        tone: 'success',
        title: 'Added to your phone!',
        body: 'Next time, open GhostDrop right from your home screen.',
        actionLabel: 'Great!',
      }
    case 'SUCCESS_SHARE_CAUGHT':
      // The share is safe in the pending store, so the words never promise a
      // send that already happened. Source: docs/02-brand-persona-and-copy.md 3.
      return {
        key,
        tone: 'success',
        title: 'Caught it from your share sheet!',
        body: 'It will send as soon as your other screen joins.',
        actionLabel: 'Got It',
      }
    case 'SUCCESS_SHARE_SENT':
      // Only raised when a peer was already linked and the send really ran.
      return {
        key,
        tone: 'success',
        title: 'Sent to your open room!',
        body: 'Your share went straight to the other screen.',
        actionLabel: 'Done',
      }
    case 'ERR_SHARE_MISSED':
      // The recovery is the picker on the page that raised it, so the action
      // label names that one step instead of a plain acknowledgement.
      return {
        key,
        tone: 'error',
        title: 'That share slipped away',
        body: 'Pick the file again, or drop it right here. Nothing was kept.',
        actionLabel: 'Pick a file',
      }
    case 'ERR_ROOM_NOT_FOUND':
      return {
        key,
        tone: 'error',
        title: 'Hmm, check that code',
        body: `We could not find ${roomCode ? `#${roomCode}` : 'that room'}. Check the 6 letters and try again!`,
        actionLabel: 'Try Again',
        roomCode,
      }
    case 'ERR_PEER_DISCONNECTED':
      return {
        key,
        tone: 'error',
        title: 'Screen disconnected',
        body: 'Your other screen closed the page. Tap below to reconnect!',
        actionLabel: 'Reconnect',
      }
    case 'ERR_LINK_BLOCKED':
      // A timeout or signaling failure says the network blocked the link. It
      // never blames the other screen, and the network is named, not a page.
      // Source: docs/02-brand-persona-and-copy.md section 4, decisions.md D-024.
      return {
        key,
        tone: 'error',
        title: 'That network is being shy',
        body: 'We tried to reach your other screen but the network blocked us. Try again, or put both screens on the same Wi-Fi.',
        actionLabel: 'Try Again',
      }
    case 'ERR_CAMERA_DENIED':
      return {
        key,
        tone: 'error',
        title: 'No camera? No problem!',
        body: 'Just type the 6-letter code shown on your other screen below.',
        actionLabel: 'Type Code',
      }
    case 'ERR_CHUNK_INTERRUPTED':
      return {
        key,
        tone: 'error',
        title: 'Almost there! Tap to retry',
        body: 'The connection blinked while sending. Tap below to finish!',
        actionLabel: 'Send Again',
      }
    case 'ERR_NOTE_TOO_LONG':
      // The 64 KiB budget. Gentle, never blaming, and the text stays in the
      // composer. Source: docs/02-brand-persona-and-copy.md section 4, D-025.
      return {
        key,
        tone: 'error',
        title: 'That note is a little big',
        body: 'Try splitting it into two notes, or send it as a text file.',
        actionLabel: 'Got It',
      }
    case 'ERR_COPY_BLOCKED':
      return {
        key,
        tone: 'error',
        title: 'Almost there! Tap to retry',
        body: 'Your browser held on to the code. Tap copy once more!',
        actionLabel: 'Try Again',
      }
    case 'ERR_CLIPBOARD_BLOCKED':
      // The note and picture clipboard path. The room code keeps ERR_COPY_BLOCKED.
      return {
        key,
        tone: 'error',
        title: 'Almost there! Tap to retry',
        body: 'Your browser blocked that copy. Tap once more!',
        actionLabel: 'Try Again',
      }
    case 'WARN_TTL_EXPIRING_SOON':
      return {
        key,
        tone: 'warning',
        title: 'Disappearing in 1 minute',
        body: `Save ${itemName ?? 'it'} now if you still want to keep it!`,
        actionLabel: 'Save Now',
        itemName,
      }
    case 'INFO_TTL_EXPIRED':
      return {
        key,
        tone: 'info',
        title: 'Poof! All gone.',
        body: poofBody(context.preset, itemName),
        actionLabel: 'Okay',
        itemName,
        preset: context.preset,
      }
    case 'INFO_OFFLINE_READY':
      // Offline direct step one. The words never name the transport.
      return {
        key,
        tone: 'info',
        title: 'Offline link ready!',
        body: 'No internet needed. Scan the QR code, then scan the reply QR from your other screen.',
        actionLabel: 'Got It',
      }
    case 'INFO_OFFLINE_REPLY_READY':
      // Offline direct step two. The guest holds the screen the host reads.
      return {
        key,
        tone: 'success',
        title: 'Almost linked!',
        body: 'Show this reply QR code to your other screen (or copy the reply code) to finish linking.',
        actionLabel: 'Copy code instead',
      }
    case 'ERR_OFFLINE_CODE_INVALID':
      return {
        key,
        tone: 'error',
        title: 'Hmm, check that offline code',
        body: 'That offline link code looks incomplete. Copy it again from your other screen!',
        actionLabel: 'Try Again',
      }
    case 'ERR_MIC_DENIED':
      // Sound is always a shortcut, never the only door, so this points at the
      // two paths that still work. Source: docs/02-brand-persona-and-copy.md 2.2.
      return {
        key,
        tone: 'error',
        title: 'Microphone is off',
        body: 'No problem! Scan the reply code with your camera or paste it below.',
        actionLabel: 'Got It',
      }
    default:
      return {
        key,
        tone: 'info',
        title: 'Poof! All gone.',
        body: poofBody(context.preset, itemName),
        actionLabel: 'Okay',
        itemName,
        preset: context.preset,
      }
  }
}

/** Short plain English label for a preset, used on timer pills. */
export function ttlPresetLabel(preset: TtlPreset): string {
  switch (preset) {
    case 'BURN_ON_COPY':
      return 'Delete after 1st copy'
    case '15m':
      return '15 mins'
    case '24h':
      return '24 hours'
    case 'TAB_CLOSE':
      return 'When I close this page'
    case '50m':
    default:
      return '50 mins'
  }
}

/*
  Prelaunch coming soon wall.
  Source: docs/02-brand-persona-and-copy.md section 2.1, decisions.md D-015.

  These strings are the whole visible teaser. None of them hints at how the
  wall unlocks: the gesture stays invisible by design, and the welcome line is
  the only post launch string.
*/
export const SOON_EYEBROW = 'Coming soon'
export const SOON_HEADLINE = 'GhostDrop is almost here'
export const SOON_SUB =
  'Send photos and text between your screens. Then watch them vanish.'
export const SOON_COUNTDOWN_LABEL = 'Doors open in'
export const SOON_STEP_ONE = 'Scan the code'
export const SOON_STEP_TWO = 'Drop it in'
export const SOON_STEP_THREE = 'It poofs when you say'
export const SOON_WELCOME = 'Welcome in. GhostDrop is live.'
export const SOON_FOOTNOTE = 'No accounts. No uploads. Nothing left behind.'

/*
  Hub pairing card.
  Source: docs/02-brand-persona-and-copy.md section 2, "Home and Pairing Screen".

  The card shows one code by default and keeps the no internet path as a quiet
  text link under it, so a first time reader meets the ordinary path first. No
  line here names a fixed device: the reader might already be holding the phone,
  so the partner is always "your other device".
*/
export const PAIRING_OFFLINE_PREPARING = 'Getting your no internet code ready...'
export const PAIRING_QR_TITLE_ONLINE = 'Scan this code with your other device'
export const PAIRING_QR_TITLE_OFFLINE =
  'Scan this code with your other device. No internet needed.'

/*
  Offline as a quiet secondary link, not a second first choice.
  Source: docs/02-brand-persona-and-copy.md section 2, rule 1.

  The link sits below the normal code at 11px, so it stays findable without
  competing with the QR. 26 characters measures about 150px at 11px, well inside
  the 328px a 360px screen leaves after page padding. If a build ever tightens the
  link to a narrow pill, ship "No internet? Link direct" (24 characters) instead
  and keep the same placement. The helper is read once inside the no internet
  view, never beside the link, so the closed state stays one short line.
*/
export const PAIRING_OFFLINE_LINK_CTA = 'No internet? Link directly'
export const PAIRING_ONLINE_RETURN_CTA = 'Back to the normal code'
export const PAIRING_OFFLINE_HELPER =
  'Works on the same Wi-Fi or hotspot. No internet needed.'

/*
  Offline direct linking.
  Source: docs/02-brand-persona-and-copy.md section 2.2, decisions.md D-016 item 2.

  Two screens, one short code each, no internet in between. Linking needs two
  exchanges because each screen has to learn the other's network details, so the
  Host body names both scans up front instead of letting the second one arrive
  as a surprise. Every line here is plain everyday English so a first time user
  never meets a network term.
*/
export const OFFLINE_BADGE_LABEL = 'Offline Wi-Fi / Hotspot Mode'
export const OFFLINE_HOST_STEP_TITLE = 'Finish linking without internet'
export const OFFLINE_HOST_STEP_BODY =
  'Two quick scans. Your other device scans this screen first, then point this camera at the code it shows.'
export const OFFLINE_SCAN_REPLY_CTA = 'Scan or Paste Reply'
export const OFFLINE_COPY_INVITE_CTA = 'Copy Offline Code'
export const OFFLINE_PASTE_LABEL = 'No camera? Paste the code here'
export const OFFLINE_PASTE_PLACEHOLDER = 'The code from your other device'
export const OFFLINE_PASTE_CTA = 'Use this code'
export const OFFLINE_GUEST_REPLY_TITLE = 'Show this reply to your other screen'
export const OFFLINE_GUEST_REPLY_BODY =
  'On your other screen, point its camera at this code. No camera on that screen? Copy this code and paste it there.'
export const OFFLINE_COPY_REPLY_CTA = 'Copy code instead'
export const OFFLINE_SWITCH_CTA = 'No internet? Link directly on Wi-Fi or Hotspot'

/*
  Offline sound handshake and the compact pairing card.
  Source: docs/02-brand-persona-and-copy.md section 2.2, step 15 brief section 5.

  Sound is a shortcut past the camera, never a replacement for it: the camera
  scan and the paste row stay on screen at all times. Nothing here names the
  sound itself, a signal, a channel or a device: the reader's partner is always
  "your other device". Every label is short enough for a 44px pill at 360px.
*/
export const OFFLINE_SOUND_SEND_CTA = 'Send Reply with Sound'
export const OFFLINE_SOUND_SENDING_LABEL = 'Playing sound wave...'
export const OFFLINE_SOUND_LISTEN_CTA = 'Listen for Sound'
// Longest pill label in the deck at 34 characters. If it wraps inside the pill
// at 360px, swap in the shorter 21 character "Listening for reply..." and keep
// the listening state word visible.
export const OFFLINE_SOUND_LISTENING_LABEL = 'Listening for your other device...'
export const OFFLINE_SOUND_STOP_CTA = 'Stop Listening'
// Sent state, 35 characters. It names the fallback out loud, so a quiet room or
// a missed sound never leaves the reader staring at a dead button.
export const OFFLINE_SOUND_SENT_LABEL = 'Sound sent. No link? Show the code.'
export const OFFLINE_SHARE_CODE_CTA = 'Share Code'
export const OFFLINE_COPY_INVITE_SHORT_CTA = 'Copy invite code'
export const OFFLINE_PASTE_ROW_PLACEHOLDER = 'Or paste reply code...'
export const PAIRING_SHORT_CODE_NOTE = 'Short code, quick scan'

/*
  Sound demoted to a secondary option, plus the system share path.
  Source: docs/02-brand-persona-and-copy.md section 2.2.

  The camera scan, the code and the two copy pills stay in view, so a quiet room
  or a missing share sheet never hides the link. Both notes say the same one
  thing in the same short shape: only the pairing code leaves, files stay on the
  wireless network the two devices already share. 60 characters each, so each
  note wraps to two short lines at 360px without shrinking the type.
*/
export const OFFLINE_MORE_WAYS_CTA = 'More ways to link'
export const OFFLINE_FEWER_WAYS_CTA = 'Hide extra ways'
export const OFFLINE_SOUND_NOTE =
  'Sound sends the pairing code only. Your files go over Wi-Fi.'
export const OFFLINE_SHARE_NOTE =
  'Share sends the pairing code only. Your files go over Wi-Fi.'
export const OFFLINE_SHARE_INVITE_CTA = 'Share invite'

/*
  Composer hint and honest connection help.
  Source: docs/02-brand-persona-and-copy.md section 2.3, decisions.md D-025.

  The help is two short lines and nothing more: same Wi-Fi is the fast route,
  and a private network or office wall can block the link. No line here promises
  a relay or a different network route, because cross network relay stays
  deferred (decisions.md D-024, plans/deferred-cross-network-relay.md). The
  composer hint is screen reader only, wired through aria-describedby, and never
  shown on mobile where Enter inserts a new line. Use same Wi-Fi instead is a
  quiet secondary action under the failure card, never a second filled button.
*/
export const CONNECTION_HELP_CTA = 'Connection help'
export const CONNECTION_HELP_SAME_WIFI = 'Same Wi-Fi is the fastest route.'
export const CONNECTION_HELP_FIREWALL =
  'A VPN or office firewall can block the link. Try turning it off for a moment.'
export const CONNECTION_OFFLINE_CTA = 'Use same Wi-Fi instead'
export const COMPOSER_HINT =
  'Press Enter to send. Press Shift and Enter for a new line.'

/*
  First run hierarchy, pending drop card and upload hints.
  Source: docs/02-brand-persona-and-copy.md section 2.4, decisions.md D-026.

  A drop picked before the two screens are linked stays on screen and sends
  itself later, so the card never shouts: the eyebrow, the title and the status
  pill carry the whole story in plain words. Waiting is normal, never an error,
  and no line here names a queue, a buffer, a channel or a connection protocol.
  The pending card carries no exclamation mark by design, because the moment it
  describes is reassurance, not celebration.
*/
export const PENDING_EYEBROW = 'Waiting to send'
export const PENDING_TITLE = 'Your drop is ready'
export const PENDING_BODY_WAITING = 'It sends itself the moment your other screen joins.'
// Same words as PENDING_STATUS_SENDING today. Both keys stay separate so the
// body line and the pill can move apart later without touching the other.
export const PENDING_BODY_SENDING = 'Sending now...'
// 24 characters, one line in the status pill at 360px. If a build ever wraps
// it, ship the shorter 'Waiting to link' and keep the waiting word visible.
export const PENDING_STATUS_WAITING = 'Waiting for a connection'
export const PENDING_STATUS_SENDING = 'Sending now...'
export const PENDING_CONNECT_CTA = 'Scan to connect'
export const PENDING_ADD_CTA = 'Pick another file'
export const PENDING_CLEAR_CTA = 'Clear this drop'
// Template only. Render it through pendingMoreFilesLabel so one extra file
// never reads as 'and 1 more files'.
export const PENDING_MORE_FILES = 'and {count} more files'

/** Fourth row label in the pending card. Singular at one file, plural above. */
export function pendingMoreFilesLabel(count: number): string {
  return count <= 1 ? 'and 1 more file' : `and ${count} more files`
}

/*
  Compact send card on mobile. It reads as a second invitation, never an error
  and never a rival to the pairing card, so it asks for one thing and promises
  that nothing is lost while the reader is away.
*/
export const SEND_CARD_COLLAPSED_TITLE = 'Pick something to send first'
export const SEND_CARD_COLLAPSED_BODY = 'It waits here until your other screen joins.'
export const SEND_CARD_HIDE_CTA = 'Hide'

/*
  Upload card hints. The paste line rides under the drag helper on desktop only,
  and the over label replaces that helper for the length of one drag.
*/
export const DROPZONE_PASTE_HINT = 'Paste works too'
export const DROPZONE_OVER_LABEL = 'Drop it right here'

/*
  Share sheet hint and the public teleport counter.
  Source: docs/02-brand-persona-and-copy.md section 2.6, decisions.md D-028.

  The share target only exists once the app is installed on Android, so the card
  states that plainly instead of promising what every browser cannot offer. The
  footnote names the browsers that do not support share targets, because "some
  browsers" would hide the one sentence a reader needs. The counter says files
  and notes, so a note is never left out of the sentence it appears in.
*/
export const SHARE_HINT_TITLE = 'Share straight from your gallery'
export const SHARE_HINT_BODY_INSTALLED =
  'Share a photo from any app and pick GhostDrop. It lands in your open room.'
export const SHARE_HINT_BODY_NOT_INSTALLED =
  'Add GhostDrop to your home screen, then share photos straight from your gallery.'
export const SHARE_HINT_FOOTNOTE =
  'Works on Android, ChromeOS, and Edge. iPhone and Firefox do not offer share targets.'
export const TELEPORT_COUNTER_LABEL = 'files and notes teleported safely'

/*
  Replayable guided tour.
  Source: docs/02-brand-persona-and-copy.md section 2.5, decisions.md D-027.

  Four steps, no more: the code, the send card, the cleanup timer and the no
  internet rescue. Every line is plain everyday English, so the reader never
  meets a transport word: no pairing, no peer, no session, no relay and no
  device id. Titles stay 3 to 5 words and each body stays under 16 words, so the
  tooltip reads in one glance on a phone. The counter is text, never a bare dot
  row, because "1 of 4" says where the reader stands. Skip is always visible and
  is never hidden behind a menu.
*/
export const TOUR_STEP_PAIRING_TITLE = 'Start with this code'
export const TOUR_STEP_PAIRING_BODY =
  'Open GhostDrop on your other screen and scan it. Or type the six letters.'
export const TOUR_STEP_SEND_TITLE = 'Pick what to send'
export const TOUR_STEP_SEND_BODY =
  'Choose a photo or file, or paste a note. It lands on your other screen.'
export const TOUR_STEP_TTL_TITLE = 'Watch it clean up'
export const TOUR_STEP_TTL_BODY =
  'Pick a timer. The default 50 minutes keeps your screens tidy.'
export const TOUR_STEP_OFFLINE_TITLE = 'No internet? Link directly'
export const TOUR_STEP_OFFLINE_BODY =
  'On the same Wi-Fi or hotspot, GhostDrop can link with no internet at all.'
export const TOUR_NEXT_CTA = 'Next'
export const TOUR_BACK_CTA = 'Back'
export const TOUR_DONE_CTA = 'Done'
// Exact label everywhere, including the button, the aria label and the docs row.
export const TOUR_SKIP_CTA = 'Skip tour'
// Exact replay label everywhere: both headers and the How It Works pill.
export const TOUR_HELP_LABEL = 'Show me around'
export const TOUR_DIALOG_LABEL = 'GhostDrop quick tour'
// Template only. Render it through tourStepCounter so the text never reads
// 'Step 1' and never ships with a raw placeholder in it.
export const TOUR_STEP_COUNTER = '{current} of {total}'

/** Step counter label, for example '1 of 4'. */
export function tourStepCounter(current: number, total: number): string {
  return TOUR_STEP_COUNTER.replace('{current}', String(current)).replace(
    '{total}',
    String(total),
  )
}
