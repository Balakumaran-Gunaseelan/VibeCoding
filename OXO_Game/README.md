# OXO Game

A browser-based Tic-Tac-Toe game with a clean dark UI, AI opponent, and two-player support.

## Features

- **vs AI** mode — play as X against the computer (Easy / Medium / Hard)
- **2 Players** mode — local hot-seat multiplayer
- **Minimax AI** with alpha-beta pruning (unbeatable on Hard)
- **Animated SVG win line** drawn through the winning cells
- **Cell hover preview** — see a faint X/O before you click
- **Pop animation** on every placed mark
- **Win streak counter** — tracks consecutive wins per player
- **Responsive layout** — scales cleanly on mobile and desktop
- **Auto-reset** between rounds with score persistence

## How to Play

Open `index.html` in any modern browser — no build step or dependencies required.

## Difficulty

| Level  | Behaviour |
|--------|-----------|
| Easy   | Fully random moves |
| Medium | 50% random, 50% optimal |
| Hard   | Perfect minimax — unbeatable |

## Project Structure

```
OXO_Game/
├── index.html   — layout and markup
├── style.css    — dark theme styling and animations
└── script.js    — game logic and AI
```
