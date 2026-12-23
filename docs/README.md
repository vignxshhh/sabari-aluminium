# Sabari Aluminium Quotation Management System: project docs

Status: **approved to build on 23/12/2026.** Progress is tracked in the requirements checklist.

Read in this order:

1. [Overview](01-overview.md): what we are building, for whom, and what is out of scope
2. [Requirements checklist](02-requirements.md): every feature from the brief, numbered, with its build phase
3. [Decisions and open questions](03-decisions.md): where we changed the brief, and what the owner still needs to answer
4. [Architecture](04-architecture.md): parts, data flow and folder structure
5. [Database](05-database.md): tables, functions and history rules
6. [Business rules](06-business-rules.md): measurements, pricing, discount, GST, numbering and statuses
7. [Screens](07-screens.md): pages, behaviour and visual design
8. [PDF and printing](08-pdf-and-printing.md): layout, letterhead mode and sharing
9. [Security](09-security.md): access, permissions and data protection
10. [Implementation plan](10-implementation-plan.md): build phases and what "done" means for each
11. [Test plan](11-test-plan.md): automated tests and manual checks
12. [Setup and operations](12-setup-and-operations.md): Supabase, hosting, backups

## Rules for keeping these docs useful

- Each rule lives in one document; others link to it.
- If a build decision changes a rule, update the doc in the same commit.
- A requirement is ticked only after its check in the test plan passes.
