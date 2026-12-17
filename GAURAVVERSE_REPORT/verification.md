# Publication ledger

Owner confirmation is the evidence for the three entries on the wall. No independent result sheets, certificates, personal event photographs or first-person lessons were supplied for this pass. The illustrated cards are original typography. They do not represent official credentials.

| Candidate | Status and evidence still needed |
|---|---|
| BHASHINI Hackathon | Published as Zariya's national Top 15 team result on owner confirmation. Obtain edition, organizer, date and result sheet. Keep other BHASHINI or police projects separate. |
| HealthTech & AI Innovation Hackathon | Owner-confirmed Top 3 only. Need team classification, contribution, event edition and proof. |
| CodeVeda | Hold résumé Top 5 pending event identity, result and attribution. |
| Hack-a-Pirate | Hold résumé Top 5 pending organizer, result and attribution. |
| Literary Competition | Hold gold claim pending category, exact competition and evidence. |
| Dastan 2025 | Hold bronze reference pending event, category, original post and permission. |
| AnytimeLLM | Published on founder account and approved engineering case. No customer names, invented counts or inferred revenue figures. |
| Kavyarang Literary Society | Hold Creative Head and Writer title pending dates, evidence and approval. |
| Lafzon Ke Legends | Confirm role and event from society announcement. No award inferred. |
| Edunet Foundation / AICTE | Confirm dates, scope and certificate. Separate from the existing internship. |
| Vice Head Boy | Confirm school, period and consent. |
| Techgenisis 2.0 | Obtain original post and participation details. No ranking inferred. |

Source leads include [Gaurav's profile](https://www.linkedin.com/in/gaurav-pawar-aa8a93276), [activity](https://www.linkedin.com/in/gaurav-pawar-aa8a93276/recent-activity/all/), [Kavyarang](https://in.linkedin.com/company/kavyarang) and [GitHub](https://github.com/code9099). Public search did not yield sufficient verification for additional published awards. No sign-in or access controls were bypassed.

## Owner export workflow

1. Work from the kit root with Python 3.11 or later. Run `python app/web/scripts/import_linkedin.py` to initialize the Git-excluded `private/raw` directory outside the web project. Keep raw exports local and out of hosting or sharing folders. This checkout is on a OneDrive path, so check your sync settings before placing private documents here.
2. Only copy owner-approved inputs. Use `Shares.csv`, `Posts.csv`, one LinkedIn post URL per line in `urls.txt`, and optional JPG, PNG, WebP or PDF files in `evidence/`. Use UTF-8 CSV with headers. Export messages and connections are never needed. The parser reads only the allowlisted names and rejects message-like header sets.
3. Run the script again. It overwrites `private/review.json` with unapproved proposals, quarantined records and a separate evidence list. Save review decisions separately. It normalizes common dates, strips URL queries for deduplication, preserves file/row and original URLs, hashes evidence and proposes a category and short extract. Standalone URLs require manual review. No network fetch or document execution occurs.
4. Visibility and sensitive-text checks are imperfect. Inspect every item, remove other people's data and confidential details, check ownership, event identity, dates, results, roles, and permission to reprint. Strip metadata and redact photos. Keep raw documents, private links and any unmatched evidence here. Use a safe image export of an approved certificate in the public folder.
5. Hand-copy only the approved short public extract and its stable source into the corresponding public JSON. Set both approval flags after review. Never copy the manifest into the app. Production validation rejects missing approvals, unsafe media paths and duplicate IDs. Everything under public and bundled JSON is public.
6. Run `python GAURAVVERSE_REPORT/import_test.py` to repeat the synthetic checks. No real export was available for verification.
