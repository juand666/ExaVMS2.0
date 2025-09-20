# Contributing to ExaVMS 2.0

## Development Setup

1. Fork and clone the repository
2. Install dependencies: `npm install`
3. Set up database: `npm run db:push`
4. Start dev server: `npm run dev`

## Code Style

- Use TypeScript for all new code
- Follow existing patterns for API routes and components
- Use shadcn/ui components for consistent UI
- Write meaningful commit messages

## Branching

- `main`: Production-ready code
- `feature/*`: New features
- `bugfix/*`: Bug fixes
- `docs/*`: Documentation updates

## Testing

- Test API endpoints with curl/Postman
- Test UI components manually
- Ensure builds pass: `npm run build`

## Pull Requests

- Create PR against `main`
- Include description of changes
- Ensure CI passes
- Request review from maintainers