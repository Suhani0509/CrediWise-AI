# CrediWise AI

CrediWise AI is a credit-health planning application combining a Next.js dashboard with a Python agent service. The codebase includes credit metrics and scenario tools, Supabase authentication/data access, AI API routes, and a LangGraph workflow service.

## Repository components

- **Web app:** Next.js 15, React 19, TypeScript, Tailwind CSS
- **Data/auth:** Supabase client and server integrations
- **AI routes:** Google GenAI package and an OpenRouter-backed API route
- **Agent service:** FastAPI and LangGraph, with PostgreSQL-backed checkpoints and Supabase JWT authentication

## Current product areas

The UI contains onboarding, authentication, a credit dashboard, financial metrics, recommendations, loan readiness/eligibility, and scenario/simulator components. Credit-score utilities and the agent service provide additional analysis workflows. Availability of these flows depends on external Supabase, model-provider, and database configuration.

## Run the web app

```bash
npm install
npm run dev
```

Create a local `.env.local` using the variable names referenced in source:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
OPENROUTER_API_KEY=
GEMINI_API_KEY=
AGENT_SERVICE_URL=
```

Configure only the providers used by the feature you are running. Never commit real credentials. The Supabase publishable key is intended for client use; protect privileged keys and enforce access through Supabase policies.

## Run the agent service

The service source is under `agent-service/`. Install its Python requirements and configure its environment, including `LANGGRAPH_DATABASE_URL` for PostgreSQL-backed LangGraph persistence and the Supabase settings required by the authentication/data-access modules.

```bash
cd agent-service
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The service requires a reachable PostgreSQL database and compatible schema/configuration. Check the service code for the exact Supabase environment names before deployment.

## Development

```bash
npm run lint
npm run build
```

Python tests are present in the repository for agent persistence/resume behavior. They require the matching database and service configuration; they have not been run as part of this documentation update.

## Important limitations

This project handles sensitive financial context. Treat generated guidance as educational planning support, not financial advice or a credit-bureau score. Validate calculations and provider error paths, document data retention, and secure Supabase row-level policies before using real user data. Several AI/data flows depend on external services and credentials.


