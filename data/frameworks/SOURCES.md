# Vendored standards sources

All four files come from `galacticpolymath/standardX`, pinned at commit
`cbf6666109ffedb564692d796cc447711de4fe0c`. Re-fetch and verify with
`npm run fetch:framework-sources`.

| File | Rows used | Notes |
|---|---|---|
| `formatted_CommonCoreELA.csv` | 989 | All four teacher-cited ELA codes match exactly. |
| `formatted_CommonCoreMath.csv` | 517 | 317 K–8 + 192 HS + 8 Mathematical Practices. |
| `CodesForNGSSelements_TedWillard.xlsx` | 208 (`PE Codes` sheet) | Use this sheet, not `formatted_ngss.csv`. |
| `formatted_c3SocialStudies.csv` | 280 | No CSIS document cites C3 yet; loaded for completeness. |

**`formatted_ngss.csv` is deliberately not vendored.** It carries 188 of the
real 201 performance expectations — 13 missing across 11 groups, including
`HS-PS1-2`, which the Grade 10 Chemistry scope & sequence cites directly.

Licensing: CCSS © NGA/CCSSO under public licence, NGSS under public licence, C3
public domain. The upstream repository's GPL-3.0 covers its R scripts, not the
standards data.
