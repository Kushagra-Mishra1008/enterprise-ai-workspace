# Enterprise AI Workspace — Project Status

## Stack
- Frontend: React.js, Material UI (not started yet)
- Backend: FastAPI (Python 3.11)
- Database: MySQL
- Vector Database: ChromaDB (persisted to disk)
- AI Frameworks: LangChain (LangGraph planned for Phase 5)
- LLM: Groq (Llama 3.3 70B) for generation
- Embeddings: sentence-transformers (all-MiniLM-L6-v2, local/free)
- Auth: JWT — DONE (bcrypt password hashing + JWT tokens)

## Status as of July 22, 2026

### Phase 0 — RAG Proof of Concept — DONE
- Standalone script (`poc_rag.py`): load PDF -> chunk -> embed -> store in
  ChromaDB -> retrieve -> ask Groq -> answer
- Learned and demonstrated the vocabulary-mismatch problem in retrieval
  (question phrasing significantly affects which chunks get retrieved)
- Decided on **query rewriting** as the future fix for this (to be implemented
  in Phase 5, likely via LangGraph)

### Phase 1 — FastAPI Backend Skeleton — DONE
- `app/main.py` — app entry point, CORS middleware, router registration,
  startup event that calls `init_db()`
- `app/database.py` — SQLAlchemy engine/session setup, `Document` and `User`
  models, `get_db()` dependency
- `app/routes/documents.py` — `POST /documents/upload`, `GET /documents/list`
- `app/routes/chat.py` — `POST /chat/ask`
- `app/services/document_service.py` — MySQL-backed CRUD for document metadata
- `app/services/rag_service.py` — RAG pipeline as a reusable service, with
  ChromaDB persistence (`get_or_create_vectorstore`) so repeated questions on
  the same doc skip re-embedding (~5-6s -> <1s on repeat queries)

### Phase 2 — JWT Authentication — DONE
- `app/schemas.py` — Pydantic schemas: `UserCreate`, `UserLogin`, `UserOut`
- `app/security.py` — `hash_password()` / `verify_password()` via passlib+bcrypt
- `app/auth.py` — `create_access_token()`, `decode_access_token()`,
  `get_current_user()` dependency (validates JWT, loads user from DB)
- `app/routes/auth.py` — `POST /auth/register`, `POST /auth/login`
  (login returns `{access_token, token_type}`)
- `.env` now also holds `SECRET_KEY`, `ALGORITHM` (HS256),
  `ACCESS_TOKEN_EXPIRE_MINUTES` (60)
- `/documents/upload`, `/documents/list`, `/chat/ask` all now require
  `Authorization: Bearer <token>` via `get_current_user`
- `documents` table: added `user_id` (FK -> `users.id`, nullable for legacy
  rows), filename uniqueness changed from **global** to **per-user**
  (composite constraint `uq_user_filename` on `(user_id, filename)`) —
  two different users can each have their own `test.pdf`
- File storage on disk changed from `data/<filename>` to
  `data/<user_id>/<filename>` to prevent different users' same-named
  files from overwriting each other
- ChromaDB collection naming changed from `doc_<filename>` to
  `user_<id>_doc_<filename>` — critical fix, otherwise two users with a
  same-named file would share embeddings and could see each other's
  document content through chat answers
- Verified end-to-end via curl: register -> login -> upload (scoped to
  user) -> list (only own docs) -> chat/ask (correct user-scoped file +
  embeddings)

**Bugs hit and fixed during this phase (worth remembering):**
- `bcrypt`/`passlib` version incompatibility (`password cannot be longer
  than 72 bytes` on any password) — fixed by pinning `bcrypt==4.0.1`
- Accidentally duplicated the `Document` class in `database.py` (two
  classes, same `__tablename__`) — caused
  `Table 'documents' is already defined for this MetaData instance`
- `email-validator` package needed for Pydantic's `EmailStr`, easy to
  forget since it's a separate install from `pydantic` itself
- `register_document()` was only checking `filename` for duplicates
  (not scoped to user), causing new uploads to silently return an old,
  unrelated/ownerless document instead of creating a new one
- SQLAlchemy's `create_all()` only creates new tables, doesn't alter
  existing ones — schema changes to existing tables (e.g. adding
  `user_id`) need manual `ALTER TABLE` in MySQL directly

**Known loose end (not blocking):** one orphaned document row from before
auth existed (`id: 1`, `filename: test.pdf`, `user_id: NULL`) still exists
in the DB and at `data/test.pdf` (old path). Harmless, cleanup optional.

**Also learned:** venvs contain hardcoded absolute paths and break if the
project folder is moved/renamed — must be deleted and recreated, not
salvaged, if this happens. (Note: turned out the project was never
actually moved from `Desktop\projects\personal\enterprise-ai-workspace` —
an earlier assumption about this was wrong; don't assume a folder move
happened without confirming the actual working directory with `pwd`.)

### Phase 3 — React Frontend — NOT STARTED
Plan: upload UI, chat interface, workspace switcher, built against the
existing FastAPI endpoints. Rough UI direction discussed: 3-pane layout
(document sidebar, chat center, optional PDF viewer panel), always show
source pages on answers, visible upload/embedding progress states.

### Phase 4 — Additional Features — NOT STARTED
Plan: summarization, translation, SOP generation — new LangChain
chains/prompts reusing the existing RAG backbone.

### Phase 5 — LangGraph Orchestration + Retrieval Eval — NOT STARTED
Plan: multi-step workflows (e.g. summarize -> translate -> save as SOP),
query rewriting to fix vocabulary mismatch in retrieval, small eval set of
question/expected-answer pairs to measure retrieval quality.

### Future consideration — Deployment & ChromaDB persistence
Flagged during Phase 2 discussion: local ChromaDB persistence (`chroma_store/`
on disk) won't survive redeploys on most hosting platforms (ephemeral
filesystems) and doesn't work across multiple app instances. When
deployment comes up, will need either Chroma client-server mode with a
persistent volume, a managed vector DB (Pinecone/Qdrant/Weaviate Cloud),
or similar. Not urgent — a later-phase concern.

## Working style notes
- User is new to Docker, Git, and backend dev in general — go one step at a
  time, confirm each step works before giving the next one.
- Explain new concepts/tools before commands involving them are run.
- Flag security/best-practice issues (e.g. hardcoded secrets) proactively.
- User is on Windows 11, PowerShell, Python 3.11 venv (also has 3.14 installed
  system-wide — always use the venv's `python`/`pip`, not `py -3.11` directly,
  once venv is activated).
- Docker not yet set up (Docker Desktop install was started but project
  pivoted to code-first; Docker containerization is still a future step,
  likely once the frontend exists).
- Project lives at `Desktop\projects\personal\enterprise-ai-workspace`
  (confirmed via `pwd` after some confusion — this is the real, only copy).
- When debugging "hangs" or weird tool behavior, verify with `curl` directly
  to rule out GUI tool (Thunder Client) quirks before assuming server-side
  bugs.

  ### Phase 6 — Multi-Workspace & Team Collaboration — NOT STARTED
Deferred from Stitch design exploration (see design.md) — these screens were
generated as part of a broader "enterprise AI" concept but are out of scope
until there's an actual need for multi-user collaboration on the same
document set.

Plan (rough, revisit when relevant):
- Workspace concept: named groupings of documents shared across a team
  (vs. today's single-user document ownership model)
- Team members + role-based permissions (Owner / Editor / Viewer)
- Per-workspace data isolation controls
- Usage analytics dashboard (documents analyzed, AI interactions, storage
  consumption, processing queue status)
- Document library table view: multi-column sort/filter, Owner column,
  bulk actions
- Activity log (who did what, when, from which IP)

Backend implications when this gets picked up: `documents` table needs a
`workspace_id` (not just `user_id`), new `workspaces` and
`workspace_members` tables, permission-checking middleware, and probably a
move from "chat scoped to one document" to "chat scoped to a workspace's
full document set."