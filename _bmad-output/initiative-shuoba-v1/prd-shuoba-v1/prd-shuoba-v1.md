---
title: "ShuoBa v1 — Initiative PRD"
template: prd
label: "Initiative PRD"
version: 1.5.0
status: draft
created: "2026-12-16"
updated: "2026-12-16"
sources:
  - docs/client-input/shuoba-brd-v1.md
  - docs/client-input/shuoba-brd-v1-process-flow.png
  - docs/client-input/shuoba-logo.png
---

# ShuoBa v1 — Initiative PRD

## Table of Contents

## Problem and users
<!-- open -->
Readers: builders, architects and coding agents who slice ShuoBa v1 into epics. Builds on the client BRD v1 ([shuoba-brd-v1.md](../../../docs/client-input/shuoba-brd-v1.md)) and its process flow; BRD ids (HV-, QT-, BR-, S/A screens) are kept.

**Problem.** A Chinese-language training center prepares Vietnamese workers for factory jobs in Taiwan under labor-export programs. Learners therefore study Taiwanese Mandarin written in Traditional Chinese characters. Classes run in person. Between classes, learners need to review lecture and workplace-situation videos and vocabulary. Today the center can only share videos in Zalo groups, which causes three problems:
- Videos leave the center: anyone in a group can forward or download them.
- With many videos, learners cannot find the one they need again.
- The center cannot see how many learners study, or how far each one has got.

**What this is.** ShuoBa (说吧) has two parts that share one backend:
- A **learner app** for phones (PWA in v1; native apps on the App Store and Google Play later). Learners watch their course's videos in order, study vocabulary with pronunciation and take short quizzes. Only learners use it.
- An **admin website (CMS)** for computers. The center manages courses, content and accounts there, follows each learner's study, and reads product analytics. This replaces the BRD's "admin pages inside the same app".

**Who it serves.**
- **Learner:** a worker who is in, or preparing for, a factory job abroad; enrolled in a class at the center. Ages vary widely; many use low-cost Android phones. Job: review lessons between classes and arrive ready for the workplace.
- **Admin:** the center owner or a teacher, working on a computer in the admin website. Job: publish content once, control who sees it, and follow up with learners who fall behind.
- **Non-users in v1:** anyone not enrolled at the center. Accounts come only from the admin (BR-01).

**Business model.** v1 is free for learners enrolled in a class. Later, the center plans to sell the learner app on its own as a native app on the App Store and Google Play, with self sign-up and payment. v1 does not build those features, but its design shall leave room for them (see Scope and non-goals).

## OKRs
<!-- open -->

## Scope and non-goals
<!-- open -->

## Invariants
<!-- open -->

## Shared nouns and seams
<!-- open -->

## Journeys
<!-- open -->

## Capabilities Matrix
<!-- open -->

## Epic map
<!-- open -->

## Deferred decisions and risks
<!-- open -->
