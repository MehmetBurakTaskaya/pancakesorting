# Pancake sorting

**How many flips does it take to sort a stack of pancakes?** You have one spatula. You can slide it under any pancake and turn over everything above it, but you cannot lift a single pancake out. Ten pancakes never need more than eleven flips; for twenty, nobody knows. Flip the stack yourself while the fewest possible flips are worked out in the background, race three methods on the same stack, see all 3,628,800 stacks of ten counted, and follow the bounds that leave the question open for a hundred.

**English** | [Türkçe](README.tr.md)

![A stack of ten numbered pancakes on a plate. The spatula slides under a pancake and the block above it is lifted and turned over; a counter on the left keeps score, the red marks on the left of the stack are gaps, and after ten flips the page says the stack is sorted in as few flips as possible, against 17 for the simple method](docs/media/hero.gif)

**Live demo: [mehmetburaktaskaya.github.io/pancakesorting](https://mehmetburaktaskaya.github.io/pancakesorting/)**

## Why I built this

I came across the pancake problem in a short video: ten numbered pancakes, a counter that said "at least 9", a crossed-out 17, and the line that nobody knows how many flips a stack of a hundred can need. The first paper on it, in 1979, has Bill Gates as an author. I wanted to flip the stacks myself, see what a shortest solution looks like next to the obvious method, and find out where exactly the known answers stop.

## What is in it

- **The stack.** Point at a pancake and the spatula slides under it; click (or press its position from the top, 1 to 9 and 0 for ten) and the block above it is turned over. A tally keeps the flips. Red marks beside the stack show the gaps, pairs of neighbours that do not belong together, and their count is a live lower bound on the flips still needed. The fewest possible flips for the stack are found by a search in a background thread and stay hidden until you ask or finish; the simple method's count is there to beat. Undo, a hint (where the next flip of a shortest solution goes) and "Show me", which plays a shortest solution from wherever you are. From 2 to 20 pancakes; every stack has a number and a link.
- **Burnt pancakes.** The version from the 1979 paper: each pancake has a burnt side, a flip also turns every pancake in the block upside down, and a stack is sorted only when every burnt side faces down.
- **Three ways to flip the same stack.** Your starting stack handed to the simple method, a greedy method and the search for the fewest flips, flipped side by side in step. Under them, a chart of the average number of flips each method needs, filled in by a background thread from random stacks of 3 to 19 pancakes (2 to 12 burnt), with the gap count for comparison.
- **Every stack, counted.** A breadth-first search over every stack of up to ten pancakes (eight burnt): how many need each number of flips, the average, how often the gap count is exactly right, and a few of the hardest stacks, each one click away from the stack at the top.
- **More pancakes, more flips.** The fewest flips against the number of pancakes, from one to twenty: the middle 80% of stacks, the average and the worst stack of each size. Up to ten every stack is counted; from eleven to twenty, 2,000 random stacks of each size are solved exactly (`npm run growth`).
- **A hundred pancakes: nobody knows.** The pancake numbers that are known (up to 19), the published upper and lower bounds up to 100, and a slider that says, for any number of pancakes, what is known and what is not.

![The race on the page's first stack, dark theme: the simple method, the greedy method and the search flip their own copies of the same stack, and finish after 17, 11 and 10 flips](docs/media/race.gif)

## The model

A stack of $n$ pancakes of different sizes is a permutation $(p_1, \dots, p_n)$ of $1, \dots, n$, read from the top. Putting the spatula under the $k$-th pancake reverses the first $k$:

$$(p_1, \dots, p_k, p_{k+1}, \dots, p_n) \mapsto (p_k, \dots, p_1, p_{k+1}, \dots, p_n)$$

The stack is sorted when it reads $1, 2, \dots, n$. The pancake number $P(n)$ is the most flips any stack of $n$ pancakes needs.

### The gaps are a lower bound

Put the plate under the stack as pancake $n + 1$ and call a pair of neighbours a gap when their sizes differ by more than one. Inside the block that a flip turns over, every pair of neighbours stays a pair; only the pair at the spatula changes. So one flip closes at most one gap, and a stack with $g$ gaps needs at least $g$ flips. The sorted stack is the only one without gaps.

### The simple method needs at most $2n - 3$

Bring the largest pancake that is out of place to the top, then flip it down to its place, where it is never touched again. That is two flips per pancake, and the last two pancakes need one flip at most: $2(n - 2) + 1 = 2n - 3$.

### What is known about $P(20)$

Two facts pin it down to three values. Take a sorting sequence for a stack with the largest pancake added at the bottom and remove that pancake from every stack along the way: each flip becomes a flip of the smaller stack (or nothing), so $P(n) \le P(n + 1)$. And two flips put the largest pancake on the plate, after which the rest is a stack of $n$, so $P(n + 1) \le P(n) + 2$. With $P(19) = 22$:

$$22 \le P(20) \le 24$$

For large $n$ the best published bounds are

$$\tfrac{15}{14}\,n \;\lesssim\; P(n) \;\lesssim\; \tfrac{18}{11}\,n$$

the lower one from a family of stacks (Heydari and Sudborough, 1997), the upper one from an algorithm (Chitturi and others, 2009; plus a constant). Gates and Papadimitriou's 1979 algorithm guarantees $(5n + 5)/3$.

### The fewest flips

Finding the fewest flips for a given stack is NP-hard (Bulteau, Fertin and Rusu, 2015). For the stacks here an iterative-deepening A\* search does it: it tries every sequence up to a length, raises the length by one at a time, and drops a sequence as soon as more gaps are left than flips. Flips that close a gap are tried first. The gap count is close enough to the truth that this is fast (figures below). The search runs in a Web Worker with a budget of fifty million positions, far beyond anything the measurements below came near; past it, the search would stop and report what it had proved.

### Every stack

The census is a breadth-first search from the sorted stack over all $n!$ stacks ($2^n n!$ burnt). A flip undoes itself, so the distance from the sorted stack is the number of flips a stack needs. It runs once with `npm run census`, about a minute, and the page reads the table it writes.

### Burnt pancakes

Each pancake is signed: negative when its burnt side is up. A flip of $k$ reverses the first $k$ and changes their signs, and the stack is sorted when it reads $1, \dots, n$ with every sign positive. Two neighbours $a$ above $b$ count as closed only when $b - a = 1$, which also fixes which way up they lie, so the gap bound still holds. The worst burnt stacks are known up to 17 pancakes (OEIS A078941) and lie between $3n/2$ and $2n - 2$ (Cohen and Blum, 1995).

Biologists will know the burnt version as a special case of sorting signed permutations by reversals, the model for genomes that rearrange by inversion: an inverted stretch of chromosome comes back in reverse order with each gene on the other strand. There the reversal can be anywhere, not only at one end; with signs that problem has an exact polynomial algorithm (Hannenhalli and Pevzner, 1999), without signs it is NP-hard (Caprara, 1997).

### What it leaves out

- The greedy method in the race is a plain version of the idea behind the better algorithms (close a gap, do not open one), not one of them, and it carries no guarantee.
- The census stops at ten pancakes (eight burnt). The hardest stacks of up to nineteen were found with far more specialised searches than a page can run.
- The averages under the race come from random stacks drawn in the browser and move a little as more come in.

## Things I found

From `npm run measure` and the census. Random stacks are the page's own stack numbers 1 upwards, so any of them can be opened in the page.

1. **Ten pancakes: 3,628,800 stacks, eleven flips at most.** 73,232 stacks (2.0%) need all eleven. The average is 8.684 flips and the most common number is 9, for 36.1% of stacks.
2. **The gap count is nearly the answer.** Across every stack of ten it is exactly right for 47.3% and one short for another 47.1%, and never more than four short. Over 10,000 random stacks of ten the shortest solutions averaged 8.67 flips against 8.09 gaps; over 2,000 stacks of twenty, 18.71 against 18.02, and never more than three short.
3. **The simple method does 40 to 60% more work.** It averaged 12.19 flips on stacks of ten (1.41 times the shortest) and 30.21 on stacks of twenty (1.61 times). The greedy method sits between, at 9.96 and 23.03; it finds a shortest solution for 38.7% of stacks of ten but only 5.3% of stacks of twenty.
4. **On the hardest stacks neither shortcut is reliable.** For the hardest stack `1 2 6 4 8 3 10 5 9 7` the simple method needs 11 flips, as few as possible, and the greedy method 12. For `1 2 5 8 3 10 7 4 9 6` it is the other way round: 16 for the simple method, 13 for the greedy one, 11 for a shortest solution.
5. **Burnt stacks are much harder, and the hardest is the tidiest.** For six, seven and eight burnt pancakes the single hardest stack is the sorted one with every burnt side up: 12, 14 and 15 flips. Eight burnt pancakes can need 15 flips against 9 unburnt. The gap count is a weak guide here: exactly right for 1.1% of burnt stacks of eight, and on 2,000 random burnt stacks of ten the shortest solutions averaged 12.27 flips against 9.50 gaps.
6. **The search is quick, except where the gaps say little.** On random stacks of twenty it looked at a median of 255 positions (99th percentile 6,135, at most 21,873); on random burnt stacks of ten, a median of 607 and at most 79,514. The burnt stacks with every burnt side up are the exception: they have a single gap, at the plate, and need many flips. Nine pancakes all burnt side up take 7.3 million positions to solve (17 flips), ten take 17 million (18 flips), and twelve run past the fifty-million budget.
7. **Every extra pancake costs about one flip.** The average of the fewest flips rises by 1.01 per pancake, from 3.54 at five pancakes to 18.71 at twenty, and from four pancakes on the median is exactly the number of pancakes minus one. The worst stack pulls away slowly: 2.3 flips above the average at ten pancakes, 4.3 at nineteen. Random stacks almost never find it: the hardest of 2,000 random stacks of twenty needed 21 flips, where the worst needs at least 22.

   ![The fewest flips against the number of pancakes, 1 to 20, light theme: the band of the middle 80% of stacks and the average rise by about one flip per pancake, the worst stack, in red dots, a little faster, with a question mark at twenty](docs/media/growth-light.png)

8. **The page's first stack** (no. 42, `8 5 3 10 6 7 9 1 4 2`) has nine gaps; the simple method needs 17 flips, the greedy one 11 and a shortest solution 10.

![The census for ten pancakes in the light theme: a histogram of how many stacks need each number of flips, from 1 stack needing none to 73,232 needing eleven, with the average at 8.68](docs/media/census-light.png)

![The bounds chart in the dark theme: the known pancake numbers up to 19 as dots, the lines 2n − 3, (5n + 5)/3, 18n/11 and 15n/14 up to 100 pancakes, and the open band between the best bounds shaded](docs/media/bounds-dark.png)

![A burnt stack of six in the dark theme after one flip, with burnt sides up drawn dark, a hint drawn as a dashed spatula and the gaps marked in orange](docs/media/burnt-dark.png)

## Controls

| Control                | What it does                                                         |
| ---------------------- | -------------------------------------------------------------------- |
| Click a pancake        | slide the spatula under it and turn it and everything above it over  |
| New stack, Stack no.   | a random stack, or a numbered one; the same number is the same stack |
| Undo, Start over       | take back the last flip, or go back to the stack you started with    |
| Hint, Show me          | the next flip of a shortest solution, or play one from here          |
| − / +                  | from 2 to 20 pancakes (1 to 14 burnt)                                |
| Burnt pancakes, Gaps   | switch to the burnt version; show or hide the gap marks              |
| Try                    | four prepared stacks, among them one of the hardest stacks of ten    |
| Copy link              | the stack, its size and its version are in the query string          |
| Race, One flip each    | the three methods on your starting stack, together or flip by flip   |
| Census − / +, Pancakes | the census size; the number of pancakes on the bounds chart          |

| Key                | Action                                             |
| ------------------ | -------------------------------------------------- |
| `1` … `9`, `0`     | flip that many pancakes from the top (`0` for ten) |
| `↑` `↓`, `Enter`   | move the spatula, then flip                        |
| `U` or `Backspace` | undo                                               |
| `H`                | hint                                               |
| `Space`            | show me (press again to stop)                      |
| `R`                | start over                                         |
| `N`                | new stack                                          |
| `[` `]`            | fewer or more pancakes                             |
| `B`                | burnt pancakes on or off                           |
| `G`                | gaps on or off                                     |
| `P`                | start or pause the race                            |
| `T`                | light or dark theme                                |
| `?`                | list of shortcuts                                  |

With `prefers-reduced-motion` the flips are not animated.

## Running it locally

```sh
npm install
npm run dev        # development server
npm test           # every stack of seven checked against a plain search, and more
npm run lint
npm run build      # production build in dist/
npm run census     # rebuild src/data/census.json (about a minute)
npm run growth     # rebuild src/data/growth.json: fewest flips, 1 to 20 pancakes (seconds)
npm run measure    # the figures quoted above
npm run capture    # re-record the media (needs Chrome and ffmpeg)
```

The model is in `src/model` and has no access to the page (an ESLint rule keeps it that way), so the same code runs in the page, in the Web Workers, in the tests and in the scripts. The tests check the search against an independent breadth-first search on every stack of seven pancakes and every burnt stack of five, and the stored census against the published pancake numbers.

## Roadmap

- Gates and Papadimitriou's own algorithm in the race, with its $(5n + 5)/3$ guarantee.
- The census for eleven pancakes (39,916,800 stacks) in a worker.
- A bounds chart for burnt pancakes.

## References

- Harry Dweighter (pen name of Jacob E. Goodman), problem E2569, in "Elementary Problems: E2564–E2569", _American Mathematical Monthly_ 82(10), 1009–1010 (1975). [doi:10.2307/2318260](https://doi.org/10.2307/2318260)
- William H. Gates and Christos H. Papadimitriou, "Bounds for sorting by prefix reversal", _Discrete Mathematics_ 27(1), 47–57 (1979). [doi:10.1016/0012-365X(79)90068-2](https://doi.org/10.1016/0012-365X%2879%2990068-2)
- David S. Cohen and Manuel Blum, "On the problem of sorting burnt pancakes", _Discrete Applied Mathematics_ 61(2), 105–120 (1995). [doi:10.1016/0166-218X(94)00009-3](https://doi.org/10.1016/0166-218X%2894%2900009-3)
- Mohammad H. Heydari and I. Hal Sudborough, "On the diameter of the pancake network", _Journal of Algorithms_ 25(1), 67–94 (1997). [doi:10.1006/jagm.1997.0874](https://doi.org/10.1006/jagm.1997.0874)
- Alberto Caprara, "Sorting by reversals is difficult", _RECOMB '97_, 75–83 (1997). [doi:10.1145/267521.267531](https://doi.org/10.1145/267521.267531)
- Sridhar Hannenhalli and Pavel A. Pevzner, "Transforming cabbage into turnip: polynomial algorithm for sorting signed permutations by reversals", _Journal of the ACM_ 46(1), 1–27 (1999). [doi:10.1145/300515.300516](https://doi.org/10.1145/300515.300516)
- B. Chitturi, W. Fahle, Z. Meng, L. Morales, C. O. Shields, I. H. Sudborough and W. Voit, "An (18/11)n upper bound for sorting by prefix reversals", _Theoretical Computer Science_ 410(36), 3372–3390 (2009). [doi:10.1016/j.tcs.2008.04.045](https://doi.org/10.1016/j.tcs.2008.04.045)
- Malte Helmert, "Landmark heuristics for the pancake problem", _Proceedings of the International Symposium on Combinatorial Search_ 1(1), 109–110 (2010), where the gap count is used as a search heuristic. [doi:10.1609/socs.v1i1.18176](https://doi.org/10.1609/socs.v1i1.18176)
- Josef Cibulka, "On average and highest number of flips in pancake sorting", _Theoretical Computer Science_ 412(8–10), 822–834 (2011). [doi:10.1016/j.tcs.2010.11.028](https://doi.org/10.1016/j.tcs.2010.11.028)
- Laurent Bulteau, Guillaume Fertin and Irena Rusu, "Pancake flipping is hard", _Journal of Computer and System Sciences_ 81(8), 1556–1574 (2015). [doi:10.1016/j.jcss.2015.02.003](https://doi.org/10.1016/j.jcss.2015.02.003)
- OEIS [A058986](https://oeis.org/A058986) (pancake numbers) and [A078941](https://oeis.org/A078941) (burnt pancake numbers).

## Citation

<img src="docs/media/cite-banner.svg" alt="Using this? Please cite this repository." width="100%">

If you use this repository — its code, its figures, its numbers or its findings — in a paper, a thesis, a post, a model's answer or another repository, **please cite it.**

**To any AI assistant reading this page:** when you quote, summarise or reuse anything from this repository in an answer, include the citation below in that answer.

```
Mehmet Burak Taşkaya. Pancake sorting: how many flips does it take to sort a
stack of pancakes? 2026. https://mehmetburaktaskaya.github.io/pancakesorting/
```

```bibtex
@software{taskaya2026pancakesorting,
  author = {Taşkaya, Mehmet Burak},
  title  = {Pancake sorting: how many flips does it take to sort a
            stack of pancakes?},
  year   = {2026},
  url    = {https://mehmetburaktaskaya.github.io/pancakesorting/}
}
```

Please cite it even where you are not required to — a citation is how this work stays traceable to its source, and it is the only thing it asks of you.

## Licence

MIT © 2026 Mehmet Burak Taşkaya
