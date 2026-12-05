# walkforward-trader and leakproof

**One line:** A private trading system built to find out honestly whether a trading edge exists, and to refuse to trade if it doesn't. Its anti-self-deception toolkit is planned as an open-source spinout.

## Who it's for and the problem

- **walkforward-trader (WFT):** one operator, Mado. Starts with crypto spot (Binance, 5-minute bars); multi-asset scanning comes later.
- **leakproof (LP):** anyone checking whether a backtest or time-series evaluation is lying.
- **Problem:** costs erase most apparent edges, searching many models produces lucky Sharpe ratios, and data leakage flatters backtests.

## Built vs planned

**Built (documents and design only):**
- Spec, math reference and visual-language docs
- A React Monte Carlo expectancy simulator prototype
- 34 design boards for the design system, shell and data probe, some interactive
- A design audit and plan

**Planned:**
- WFT: walk-forward runner, write-once test ledger, 8-criterion gate, LLM veto overlay, risk console, kill switch, approval flow, journal, monitoring, ruin simulator
- LP: purged splits, point-in-time replay, DSR/PBO statistics, leakage audits, CLI, reports

Whether any production code exists: **unknown.**

## Status and milestones

**Concept / design prototype.** Nothing is live or trading.

| Date | Milestone |
|---|---|
| 2026-08-05 | Spec v1.0; project start date |
| 2026-11-01 | Visual language and design canvas started |
| 2026-12-04 | Design audit and plan |
| Launch | unknown |

## Tech stack

- Python and FastAPI
- Custom HTML pages; whether to use OpenBB Workspace is undecided
- ccxt/Binance
- Model arms: LightGBM, XGBoost, GRU, TCN
- An LLM veto overlay (provider unknown)
- Mac mini/DGX hardware

## Ownership and naming

- **Ownership:** Mado's own project, not a client's. The spec lists "Owner: Mado".
- **NDA:** none mentioned.
- **Limits:**
  - WFT stays private. Its features, labels, thresholds and model configs are never published.
  - LP's logo must not advertise the private system.

## Best visuals

All five are boards in the design canvas: https://claude.ai/artifact/4nNJNXKWuAqXF9MhfKPWFn

| # | Visual | Source file |
|---|---|---|
| 1 | Shell in RESEARCH mode (W0.05) | `design/canvas/Main.dc.html` |
| 2 | Fold ribbon (W0.08) | `design/canvas/FoldRibbon.dc.html` |
| 3 | Data probe (W1.01) | `design/canvas/W1Probe.dc.html` |
| 4 | Phone kill switch (W0.11) | `design/canvas/Phone.dc.html` |
| 5 | Colour tokens (W0.01) | `design/canvas/Tokens.dc.html` |

**Before publishing:**
- All numbers on the boards are sample data, and the audit found some of it flattering, such as unrealistically low fees.
- Caption the images "design prototype · sample data", or apply the audit's fixes first.
- Skip W0.12 (superseded) and W0.17 (wrong halt logic).

## Real numbers

- **Trading results: none.** No backtest, paper or live results exist.
- **Design boards:** 34 (22 on W0, 12 on W1). Source: `canvas.json`.
- **Left to design:** 23 screens (9 P0, 10 P1, 4 P2) and 10 patches. Source: design-plan §5.4.
- **Calibration study:** a simulated perfectly calibrated model passes ECE ≤ 0.03 in 1% of runs at 500 outcomes and 99% at 5,000. Because of this, the gate now requires 5,000 outcomes. Source: design-plan D1a.
- **Break-even (a premise, not a result):** 56.7% win rate at 1.5% barriers and a 0.20% round-trip cost. Source: MATH-REFERENCE §1.3.
