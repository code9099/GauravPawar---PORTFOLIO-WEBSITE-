# The Curious Mind V2 · first review

Phase 0 is complete. The development branch development/curious-mind-v2 starts from 2f2a11a. The classic procedural portrait remains the default. The audited zip, static posters, owner model path, licenses, profile, GP identity, palette, chapters, camera timeline, reduced motion and fallbacks remain in place. No new runtime dependencies, paid services or external assets.

Phase 1 delivers an opt-in procedural prototype. The results support keeping this approach for small expressions and familiar camera angles. Use an authored mesh before relying on speech, exaggerated poses, full rotations or precise handset contact.

## Review locally

From app/web run `npm.cmd run dev -- --port 5192`. Open [classic](http://127.0.0.1:5192/) and [candidate](http://127.0.0.1:5192/?portrait=v2). Remove the parameter and reload to roll back. The development camera and individual weight overrides are excluded from production. Keep VITE_OWNER_MODEL off for this comparison.

With the server running, run `python PORTFOLIO_V2_REPORT/check.py measure still video` from the kit directory with Python Playwright, Chrome and Playwright's recording support. This replaces local evidence. Run the measurement alone on an otherwise idle machine for comparisons.

- [Character pipeline](CHARACTER_ASSET_CONTRACT.md) and [animation map](ANIMATION_STATE_MAP.md)
- [Visual review](VISUAL_COMPARISON.md) and [phone regression](CONTACT_ANIMATION_REPORT.md)
- [Measurements](PERFORMANCE_COMPARISON.md) and [decision gates](REMAINING_LIMITATIONS.md)

The milestone ends here. Phases 2–10 remain separate work. Phase 11 reporting applies to this checkpoint only.
