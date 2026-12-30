# Playtest report, version 12 to version 13

Tested in Safari's engine (WebKit) by touch at 375x553, 430x739, 820x1087 and 1180x727, with a new player (days 1 to 10), a mid-game save (day 79) and a late save (day 333). Balance numbers are medians of full playthroughs of all 30 restaurants by a simulated player on a pretend clock: five careful runs and five casual runs (slower, 35% wasted picks). Speed was measured in Chrome at one quarter processor speed on a 20 Mbit connection, old and new taken in turn.

## Baseline and result

| Measure | Version 12 | Version 13 |
|---|---|---|
| First start, new game | 2.3 s | 1.3 s |
| First start, late save | 4.6 s | 3.3 s |
| Open recipe book, late save | 167 to 212 ms | 20 to 26 ms |
| Open Snacklings, late save | 60 to 82 ms | 27 to 31 ms |
| Drag, typical and 95th frame | 16.7 ms | 16.7 ms |
| Memory after 30 minutes | 4.3 MB, flat | 4.1 MB, flat |
| Game days to finish everything | 382 | 291 |
| Days per restaurant | 7 to 17 | 5 to 15 |
| Days spent only waiting for coins | 118 | 16 |
| Energy spent per day | 76 | 68 |
| Evenings cut short by energy | 0 | 0 |
| Free squares, mid-game (touch test) | 11 to 13 | 26 to 30 |
| Free squares, late game (touch test) | 23 to 26 | 42 to 45 |
| Snackling species met by the end | 208 | 185 (fewer days played) |
| Dish-ready ingredients taken by another customer | 34 | 0 |

The memory runs made 17,362 touches on version 12 and 10,130 on version 13, because the tester pauses longer after some taps.

## Flaws

| # | Severity | Flaw and how to see it | Evidence | Outcome |
|---|---|---|---|---|
| 1 | High | Serve every dish at a restaurant; the last repairs still need days of coins | 118 of 382 days | Fixed: coin purse for gems, spares sell for full value |
| 2 | High | Play to mid-game; fully grown food piles up with no use | 11 to 13 free squares of 81 | Fixed: Sell spares, with Undo |
| 3 | Medium | Gems have almost nothing to buy | about 7,500 left at the end | Fixed: purses, stirring eggs, card packs |
| 4 | Medium | Have a dish ready to cook while another guest wants one of its ingredients; the guest takes it | 34 times a game | Fixed: it is saved, with a Serve now button |
| 5 | Medium | Tap Parcels quickly until empty; the row shifts and Map opens | reproduced on first try | Fixed: unpacks in one tap, and the row ignores stray taps |
| 6 | Medium | Every parcel is a separate tap | 72 to 78 taps in ten days | Fixed: 45 to 48 |
| 7 | Low | Squares are tiny on the smallest phones in a browser tab (375x553) | 26 px | Improved to 28 px. The rest is screen height: playing from the Home Screen icon gives more room, and iPads are at 69 px or more |
| 8 | Medium | Nothing explains cooking when the first dish is ordered | coach ended on day 1 | Fixed: one pointer |
| 9 | Medium | Messages cover the top rows of the board | seen on all screens | Fixed: moved off the board |
| 10 | Medium | Recipe book is slow to open late in the game | 167 to 212 ms | Fixed |
| 11 | Low | "Clear a square first" appears with an empty board | 467 times in 216,000 random actions | Fixed: 0 |
| 12 | Low | Buttons above the board are 30 px tall on phones | measured | Fixed: tap area reaches 42 px or more |
| 13 | Low | Useful buttons slide off the right edge | ledger, cards | Improved: things to act on come first |
| 14 | Low | Basket text is cut on narrow and sideways phones | 3 of 8 sizes | Fixed: 0 of 8 |
| 15 | Low | Meeting an old friend stops play with a pop-up | seen in 7 of 12 tests | Fixed: short message instead |
| 16 | Low | A postponed growing-up choice is easy to forget | no reminder | Fixed: dot on Snacklings |
| 17 | Low | Quick-cook tickets pile up | 386 left | Improved: 148 left. Nightly ticket becomes coins above 20 |
| 18 | Low | Energy also piles up | thousands left | Left alone on purpose: running out is the thing she dislikes |

No dead ends were found in three random runs of 216,000 actions each.

## Taps for common actions

| Action | Before | After |
|---|---|---|
| Merge | 1 drag | 1 drag |
| Cook a wanted dish | 2 | 2 |
| Serve | 0 | 0 |
| Tidy | 1 | 1 |
| Store | 2 | 2 |
| Use every part | 1 | 1 |
| Find a recipe | 2 | 2 |
| Travel once finished | 2 | 1 |
| Unpack ten parcels | 10 | 1 |
| Empty a chest of seven | 7 | 1 hold |
| Collect five energy or coin pieces | 10 | 2 |
| Sell ten spares | 20 | 1 |

## Ideas, by benefit and effort

1. Sell spares with Undo (flaw 2, small). Built.
2. Gem shelf (flaws 1 and 3, small). Built.
3. Saved ingredients (flaw 4, small). Built.
4. Pin any item so nothing can take or sell it (flaw 4, small).
5. Merge all pairs button (merging is a third of all touches, small, but may remove the fun).
6. Extra board rows on tall screens (flaw 7, medium).
7. Decorations bought with gems (flaw 3, medium, needs art).
8. Special guests who bring a snackling still missing (species met, medium).
9. Weekly cooking challenge (late game sameness, medium).
10. Cloud saves between devices (large, needs accounts, so not advised).

## Not tested

No real iPhone or iPad, no real fingers, no sound check by ear, and no judgement of fun by a person.
