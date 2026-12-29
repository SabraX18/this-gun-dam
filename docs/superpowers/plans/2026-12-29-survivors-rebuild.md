# This Gun-Dam? Rebuild Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans task-by-task.

**Goal:** Land a playable original mech survival mission in the existing project.
**Architecture:** A deterministic TypeScript battle model owns run state and reward rules. Phaser displays it, with a DOM layer for touch controls and menus.
**Tech Stack:** Phaser 3, TypeScript, Vite, Node test.
**Spec:** docs/survivors-rebuild.md

- [ ] Test progression, draft pausing, compatibility, evolution, boss and settlement before implementing the model.
- [ ] Render the existing mech designs in one original arena with visibly distinct robots; connect touch, menus, wave clock and rewards to the same model.
- [ ] Verify phone-sized controls, combat, level-up and restart; capture actual gameplay. Preserve the legacy build and its save.
- [ ] Commit verified code on the rebuild branch; publish a separate playtest if authorized and available.

## Review focus
Pause must freeze time; missing hardpoints must create followers; incomplete recipes never evolve; final boss kill must settle exactly once; retry must reset transient state without clearing scrap.
