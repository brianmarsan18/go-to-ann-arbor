# Exhibit A — Heist Design

## Overview

**Exhibit A** is a short, nonviolent stealth mission set in a playful GTA-style version of the University of Michigan Law Quad and Hutchins Hall. The player joins a mock-trial “heist” to retrieve a sealed maize envelope labeled as an exam answer key, avoid faculty sightlines, and hand it to a teammate outside. The joke resolves with the only answer inside: **“It depends.”**

The exam is fictional set dressing for a staged campus game. The mission should read as a theatrical mock trial, not as real academic misconduct.

## Player experience

The player should feel like they are casing a familiar campus location, learning a readable patrol pattern, making a quick stealth run, and escaping back into the open air. The first mission teaches stealth through observation and level layout rather than combat or a long tutorial.

**Target length:** about three minutes for a clean first run.

**Tone:** campus satire, cinematic crime-game framing, low stakes, no violence.

## Setting and scope

- **Exterior:** the Law Quad, used for the briefing, mission start, and teammate handoff.
- **Interior:** a focused, game-authored excerpt of Hutchins Hall’s first floor, based on the public floor map. The playable route centers on a corridor and Classroom 100.
- **Room contents:** mock-trial benches, an evidence table, a projection screen, the envelope, and two faculty characters.
- **Accuracy boundary:** use the public plan for recognizable circulation and room placement. Furniture, dimensions, faculty activity, and the mock-trial setup are fictionalized for playability.

The detail budget belongs on a recognizable Quad approach, one legible interior room, and readable professor animation. Avoid expanding the floor plan until the first route is fun and clear.

## Mission flow

1. **Briefing — Law Quad.** The player approaches the maize mission marker and meets their teammate. The briefing establishes the staged heist and points toward the Hutchins Hall entrance.
2. **Enter — Hutchins Hall.** A labeled doorway marker invites the player inside. The mission switches to a compact first-floor stealth scene.
3. **Case the room.** The player can watch the lecturer turn between the projection screen and mock jury. A second professor paces the corridor. Their facing and visible areas communicate when it is safe to move.
4. **Take the envelope.** The player follows the corridor, uses benches and walls to break line of sight, and interacts with the maize envelope at the evidence table.
5. **Escape.** The patrol timing changes while the player carries the envelope. Return to the corridor entrance and exit to the Quad.
6. **Handoff.** Meet the teammate at the start marker. A mission-complete animation opens the maize envelope and reveals “It depends.” before fading back to free roam.

## Core mechanics

- **Stealth:** faculty use directional fields of view. Walls and high-backed benches block vision. The visible cone and detection check should use the same obstruction rules.
- **Detection:** entering a professor’s unobstructed field of view immediately triggers a short “Caught!” animation and resets the attempt at the doorway.
- **Interaction:** contextual prompts handle starting, entering, taking the envelope, exiting, and handing it over. No weapon or combat system is part of this mission.
- **Patrols:** the lecturer rotates between screen and jury; the second professor walks the corridor. Carrying the envelope alters pacing to make the return leg less predictable.
- **Retry:** being spotted costs a few seconds and restarts the interior attempt. The briefing and exterior approach do not need to be repeated.

## Characters and narrative

- **Player:** an accomplice in a campus mock-trial stunt.
- **Teammate:** waits in the Quad, gives the briefing, and receives the envelope.
- **Lecturer:** turns toward the projection screen while rehearsing the opening statement, creating the primary timing window.
- **Pacing professor:** patrols the corridor and creates pressure on the way in and out.

Dialogue should stay brief and readable. Suggested briefing: “Meet me back here with the exam envelope. The professors are in on it.” Suggested fail line: “Objection.”

## Interface and feedback

- A compact mission card names the current location and objective.
- Orange sightlines show where the player can be caught. The sightline that caught the player turns red during the restart animation.
- Use clear, distinct markers: maize for mission entry and handoff, green for the interior route or safe objective zone.
- Context prompts should reflect the current action and be available to keyboard, controller, and touch input where supported.
- The player should be able to infer professor facing and patrol direction at a glance.

## Success criteria

- A first-time player can identify the entrance, envelope, return route, and handoff without external instructions.
- The lecturer’s turn creates at least one safe window the player can learn by watching.
- Benches and walls visibly explain why a route is safe or exposed.
- Detection feels fair: the feedback corresponds to the same line-of-sight logic shown in the scene.
- A spotted player can retry quickly.
- The ending lands the “It depends” joke and returns the player to free roam cleanly.

## Current implementation notes

The active prototype has briefing, interior stealth, envelope pickup, escape, handoff, and completion. The corridor and classroom have two faculty sightlines, an animated caught screen, and a doorway retry. The layout and dimensions are game-authored, with Hutchins Hall’s public first-floor map used as a reference. See `Web/js/exhibit-a.js`, `Web/js/exhibit-a-floor.js`, and `Web/js/exhibit-a-scene.js` for the implementation.

## References

- [Michigan Law School maps](https://michigan.law.umich.edu/resource-center/law-school-maps) — first-floor layout reference.
- [Michigan Law architecture](https://michigan.law.umich.edu/about-michigan-law/michigan-law-architecture) — Law Quad and Hutchins Hall context.
