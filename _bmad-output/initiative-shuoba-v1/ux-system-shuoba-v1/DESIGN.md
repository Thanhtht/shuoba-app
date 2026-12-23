---
name: ShuoBa
description: Visual system for the ShuoBa learner app (phone PWA) and admin website (desktop CMS). Light mode only in v1.
status: final
updated: "2026-12-24"
colors:
  # Brand (from the logo)
  brand-red: '#C8161D'
  brand-red-logo: '#A50A0F'
  brand-yellow: '#FFD60A'
  # Learner app: surfaces and text
  surface: '#FFFFFF'
  surface-muted: '#F8F8F8'
  tint-yellow: '#FFF4C7'
  tint-yellow-soft: '#FFFBE7'
  tint-red: '#FDECEC'
  divider: '#F2F2F2'
  neutral-200: '#E5E5E5'
  ink: '#131313'
  ink-secondary: '#5C5C5C'
  ink-disabled: '#8A8A8A'
  on-primary: '#FFFFFF'
  # Learner app: feedback
  success: '#2D8A3A'
  success-ink: '#22682C'
  success-tint: '#EBF7ED'
  error: '#D53F36'
  error-ink: '#A8261F'
  error-tint: '#FBECEB'
  video-surface: '#1E1E1E'
  # Admin website
  admin-canvas: '#F5F6F8'
  admin-ink: '#192A3E'
  admin-ink-table: '#323C47'
  admin-ink-secondary: '#707683'
  admin-ink-table-head: '#68778D'
  admin-divider: '#EBEFF2'
  admin-icon: '#C2CFE0'
  admin-field-border: '#D5D9E0'
  admin-dot-green: '#2ED47A'
  admin-dot-yellow: '#FFB946'
  admin-dot-grey: '#90A0B7'
  status-ok-bg: '#E3F8EC'
  status-ok-ink: '#17773F'
  status-warn-bg: '#FFF1DA'
  status-warn-ink: '#8A4B00'
  status-info-bg: '#EEF1F6'
  status-info-ink: '#334D6E'
  status-muted-bg: '#F0F1F3'
  status-muted-ink: '#5A6270'
typography:
  # Learner app (Be Vietnam Pro for Latin/Vietnamese, Noto Sans SC for Chinese)
  screen-title: { fontFamily: 'Be Vietnam Pro', fontSize: 22px, fontWeight: 700, lineHeight: 30px }
  section-title: { fontFamily: 'Be Vietnam Pro', fontSize: 18px, fontWeight: 700, lineHeight: 24px }
  item-title: { fontFamily: 'Be Vietnam Pro', fontSize: 17px, fontWeight: 600, lineHeight: 24px }
  body: { fontFamily: 'Be Vietnam Pro', fontSize: 16px, fontWeight: 400, lineHeight: 24px }
  button: { fontFamily: 'Be Vietnam Pro', fontSize: 17px, fontWeight: 700, lineHeight: 24px }
  label: { fontFamily: 'Be Vietnam Pro', fontSize: 14px, fontWeight: 600, lineHeight: 20px }
  caption: { fontFamily: 'Be Vietnam Pro', fontSize: 13px, fontWeight: 400, lineHeight: 18px }
  tab-label: { fontFamily: 'Be Vietnam Pro', fontSize: 12px, fontWeight: 500, lineHeight: 16px }
  hanzi-card: { fontFamily: 'Noto Sans SC', fontSize: 38px, fontWeight: 700, lineHeight: 44px }
  hanzi-sentence: { fontFamily: 'Noto Sans SC', fontSize: 30px, fontWeight: 700, lineHeight: 40px }
  hanzi-inline: { fontFamily: 'Noto Sans SC', fontSize: 16px, fontWeight: 500, lineHeight: 24px }
  pinyin: { fontFamily: 'Be Vietnam Pro', fontSize: 17px, fontWeight: 600, lineHeight: 22px }
  # Admin website
  admin-page-title: { fontFamily: 'Be Vietnam Pro', fontSize: 34px, fontWeight: 600, lineHeight: 44px }
  admin-modal-title: { fontFamily: 'Be Vietnam Pro', fontSize: 24px, fontWeight: 600, lineHeight: 32px }
  admin-section-title: { fontFamily: 'Be Vietnam Pro', fontSize: 18px, fontWeight: 600, lineHeight: 24px }
  admin-body: { fontFamily: 'Be Vietnam Pro', fontSize: 14px, fontWeight: 400, lineHeight: 20px }
  admin-input: { fontFamily: 'Be Vietnam Pro', fontSize: 15px, fontWeight: 400, lineHeight: 20px }
  admin-table-head: { fontFamily: 'Be Vietnam Pro', fontSize: 13px, fontWeight: 400, lineHeight: 18px }
  admin-caption: { fontFamily: 'Be Vietnam Pro', fontSize: 12px, fontWeight: 500, lineHeight: 16px }
rounded:
  xs: 4px
  sm: 6px
  md: 12px
  lg: 16px
  full: 9999px
spacing:
  '1': 4px
  '2': 8px
  '3': 12px
  '4': 16px
  '5': 20px
  '6': 24px
  '8': 32px
  '12': 48px
  screen-margin: 16px
  admin-page-margin: 48px
components:
  button-primary: { background: '{colors.brand-red}', text: '{colors.on-primary}', typography: '{typography.button}', height: 52px, rounded: '{rounded.md}' }
  button-secondary: { background: '{colors.surface-muted}', text: '{colors.ink}', typography: '{typography.button}', height: 52px, rounded: '{rounded.md}' }
  continue-card: { background: '{colors.tint-yellow}', text: '{colors.ink}', rounded: '{rounded.lg}', padding: '{spacing.4}' }
  lesson-marker-done: { fill: '{colors.success}', icon: '{colors.on-primary}', ring: '{colors.divider}', size: 56px }
  lesson-marker-current: { fill: '{colors.brand-red}', icon: '{colors.on-primary}', ring: '{colors.brand-red}', size: 56px }
  lesson-marker-locked: { fill: '{colors.surface-muted}', icon: '{colors.ink-disabled}', ring: '{colors.divider}', size: 56px }
  lesson-row-current: { background: '{colors.tint-yellow}', rounded: '{rounded.lg}' }
  progress-bar: { track: '{colors.divider}', fill: '{colors.brand-red}', height: 12px, rounded: '{rounded.full}' }
  step-chip-active: { background: '{colors.brand-red}', text: '{colors.on-primary}', typography: '{typography.label}', height: 40px, rounded: '{rounded.md}' }
  step-chip-done: { background: '{colors.tint-yellow}', text: '{colors.ink}', icon: '{colors.success}', height: 40px, rounded: '{rounded.md}' }
  step-chip-todo: { background: '{colors.surface-muted}', text: '{colors.ink}', height: 40px, rounded: '{rounded.md}' }
  video-player: { surface: '{colors.video-surface}', control-bar: '{colors.brand-red}', control-icon: '{colors.on-primary}', rounded: '{rounded.lg}' }
  video-watermark: { text: 'rgba(255,255,255,0.55)', typography: '{typography.label}' }
  vocab-card: { background: '{colors.surface-muted}', rounded: '{rounded.lg}', hanzi: '{typography.hanzi-card}', pinyin-color: '{colors.brand-red}', meaning-color: '{colors.ink-secondary}' }
  vocab-card-playing: { background: '{colors.tint-yellow}', border: '{colors.brand-red}' }
  audio-button: { size: 56px, background: '{colors.surface}', icon: '{colors.ink}', rounded: '{rounded.full}' }
  audio-button-playing: { background: '{colors.brand-red}', icon: '{colors.on-primary}' }
  answer-option: { background: '{colors.surface-muted}', text: '{colors.ink}', minHeight: 56px, rounded: '{rounded.md}' }
  answer-option-correct: { background: '{colors.success-tint}', border: '{colors.success}', label-color: '{colors.success-ink}' }
  answer-option-wrong: { background: '{colors.error-tint}', border: '{colors.error}', label-color: '{colors.error-ink}' }
  tab-bar: { background: '{colors.surface-muted}', height: 76px, active-pill: '{colors.tint-red}', active-color: '{colors.brand-red}', inactive-color: '{colors.ink-secondary}', label: '{typography.tab-label}' }
  admin-sidebar: { background: '{colors.surface}', width: 256px, shadow: '6px 0 18px rgba(0,0,0,0.06)', active-background: '{colors.tint-red}', active-text: '{colors.brand-red}' }
  admin-button-primary: { background: '{colors.brand-red}', text: '{colors.on-primary}', height: 42px, rounded: '{rounded.xs}', shadow: '0 4px 10px rgba(200,22,29,0.24)' }
  admin-button-secondary: { background: '{colors.surface}', text: '{colors.admin-ink-table}', border: '{colors.admin-divider}', height: 42px, rounded: '{rounded.xs}' }
  admin-search-strip: { background: '{colors.surface}', height: 56px, icon: '{colors.admin-icon}' }
  admin-table: { background: '{colors.surface}', head-text: '{colors.admin-ink-table-head}', body-text: '{colors.admin-ink-table}', divider: '{colors.admin-divider}', rounded: '{rounded.xs}' }
  admin-input: { background: '{colors.surface}', border: '{colors.admin-field-border}', focus-border: '{colors.brand-red}', height: 44px, rounded: '{rounded.sm}' }
  admin-modal: { background: '{colors.surface}', top-line: '{colors.brand-red}', rounded: 8px, shadow: '0 12px 32px rgba(25,42,62,0.16)' }
  status-pill: { rounded: '{rounded.sm}', typography: '{typography.admin-caption}' }
---

## Brand & Style

ShuoBa takes its colors from its logo (deep red, yellow, white) and its layouts from two Figma community files that Thành chose: the **Speaker** language-learning kit for the learner app and the **Web administrativa (CMS) 2024** template for the admin website (see [ux-system-shuoba-v1.md](ux-system-shuoba-v1.md#design-brief-and-foundation)). The learner app should feel **friendly**: clean white screens, soft yellow highlights, one clear red button per screen. The admin website is calm and data-first. Deep red is used sparingly in both (Thành, 2026-12-18).

## Colors

- **Brand red (`#C8161D`)** is the primary action color: primary buttons, progress fills, the current lesson marker, the active tab and step, links. It is slightly brighter than the logo red (`#A50A0F`), which stays for the logo only. White text on it measures 5.85:1. Never use it for large backgrounds or for decoration.
- **Yellow tint (`#FFF4C7`)** highlights "you are here": the continue card, the current lesson row, the playing word card, completed step chips. It keeps highlights warm without adding red. **Brand yellow (`#FFD60A`)** is reserved for small accents and illustrations; it is never a text color on white.
- **Surface muted (`#F8F8F8`)** is the default card and chip background; **divider (`#F2F2F2`)** separates and forms progress tracks.
- **Ink (`#131313`)** for text; **ink secondary (`#5C5C5C`, 6.7:1)** for supporting text; **ink disabled (`#8A8A8A`)** only for locked or disabled items.
- **Success** uses `#2D8A3A` for fills and icons and `#22682C` for text. **Error** uses `#D53F36` for borders and icons and `#A8261F` for text. Because error red is close to brand red, every right or wrong state also carries an icon (✓ or ✗) and a word ("Đúng" or "Sai").
- **Admin website** keeps the template's cool neutrals (`#192A3E` ink, `#323C47` table text, `#EBEFF2` dividers, `#F5F6F8` canvas) and its colored ring dots in the sidebar, with brand red replacing the template's navy and accent blue. Status pills use tinted backgrounds with dark text (all at least 5:1). Table header text is darkened to `#68778D` (4.55:1).

## Typography

- **Be Vietnam Pro** is the only Latin typeface in both surfaces. It is designed for Vietnamese diacritics and resembles the templates' SF Pro and Poppins. Poppins has no Vietnamese character set, and SF Pro is not on Android.
- **Noto Sans SC** renders all Chinese text (Simplified characters; Dũng, 2026-12-22). Chinese on a word card is at least 38 px; Chinese in a quiz question is at least 30 px.
- Learner app body text is never below 16 px (BRD); captions at 13 px are for secondary labels only; the tab label is 12 px under a 24 px icon.
- Admin website body is 14 px, table head 13 px, page title 34 px.

## Layout & Spacing

- Scale 4, 8, 12, 16, 20, 24, 32, 48 px.
- Learner app: single column, 16 px screen margins, designed for 360–430 px width, bottom tab bar 76 px. Within a lesson, the primary button sits at the bottom of the content area, above the tab bar.
- Admin website: sidebar 256 px (stacks above content below about 800 px wide), page margins 48 px, content in white cards on the grey canvas, wide tables scroll horizontally inside their card.

## Elevation & Depth

Flat by default. The admin sidebar has a soft right shadow; admin primary buttons have a soft red shadow; the admin modal has one large soft shadow. The learner app uses no shadows; highlight comes from tint and borders.

## Shapes

Learner app: 12 px corners on buttons, chips and answer options; 16 px on cards and the video player; round markers and audio buttons. Admin website: 4 px on buttons and table cards (from the template), 6 px on inputs and status pills, 8 px on modals.

## Components

Component tokens are in the frontmatter. Notes:
- **Lesson path:** 56 px round markers joined by a 2 px vertical line; done = green with a check, current = red with play and a yellow-tinted row, locked = grey with a lock.
- **Step chips:** one chip per lesson part (Video, Từ vựng, Ghi chú, Kiểm tra; the Video chip lists lecture and situation videos together in CMS order, each with its type as a small label); scroll sideways when they do not fit.
- **Video player:** dark video area, red control bar (play, seek bar, time, full screen), username watermark over the video in white at 55% opacity, once fixed in the bottom right corner and once moving about every 30 seconds.
- **Answer option:** letter badge, answer text, and after submission a ✓ Đúng or ✗ Sai tag.
- **Admin table:** plain table, light header text, thin row dividers, a status pill column and an edit icon column.

## Do's and Don'ts

- Do keep one red primary button per screen.
- Do pair every color-coded state with an icon and a word.
- Don't fill large areas with brand red (headers, full cards, backgrounds).
- Don't use yellow as a text color, or white text on yellow.
- Don't use the templates' blue or navy anywhere.
- Don't add dark mode tokens in v1.
