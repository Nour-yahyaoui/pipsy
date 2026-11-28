# Illustration backlog

Candidates for upcoming commits, by category. Names are kebab-case and free
unless noted. One commit per illustration: `feat: add <name> illustration`.

## In the starter collection (phase 2)

- `pip` — characters — the Pipsy mascot: coral blob, antenna, waving
- `rocket` — objects — coral rocket, periwinkle porthole, flame, fins
- `potted-plant` — objects — mint leaves, periwinkle pot
- `empty-inbox` — scenes — periwinkle mailbox with face, floating letters
- `server-down` — scenes — sleeping server rack, zzz, curled cable
- `not-found` — scenes — floating cream ghost, ink question marks
- `sunrise` — nature — smiling sun between two hills on a cream ground blob
- `cloud-rain` — nature — smiling cloud, periwinkle raindrops
- `cat-nap` — characters — loaf cat asleep, zzz, curled tail
- `trophy` — celebrations — sunny-yellow cup, white star, confetti dots
- `party-popper` — celebrations — rotated coral cone, confetti burst, squiggles
- `love-letter` — communication — cream envelope, coral heart with face

## Next candidates

- `coffee-break` — objects — mug with steam swirls
- `empty-cart` — scenes — shopping cart with one lonely mint item
- `searching` — scenes — character with oversized magnifying glass
- `moon-stars` — nature — sleeping crescent moon, tiny stars
- `high-five` — celebrations — two mitt hands meeting, spark lines
- `chat-bubbles` — communication — two overlapping bubbles, one with heart
- `paper-plane` — communication — plane with dotted loop trail
- `growth-chart` — scenes — bar chart with a sprouting leaf on the last bar
- `error-oops` — scenes — spilled paint bucket / tangled wire ball
- `team-work` — scenes — three blobs carrying one big pencil together

## Notes for artists

- Follow STYLE.md end to end; the validator (`npm run generate`) is law.
- Reuse the face template: ink dot eyes + white highlight at the upper-left,
  single rounded-cap smile, flat low-opacity blush.
- The "outline trick" for merged shapes (clouds, foliage): draw the group with
  ink strokes first, then repeat the same shapes fill-only on top to hide
  interior strokes.
- Keep every coordinate inside 24…488; grounding ellipses may touch the edges.
