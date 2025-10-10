# SmartBudget AI - Personal Finance Tracker

## Overview

SmartBudget AI is a full-stack personal finance management application that helps users track their income, expenses, budgets, and financial goals. The application features AI-powered insights, receipt scanning capabilities, and comprehensive budget tracking with visual analytics.

The system is built as a modern web application with a React frontend and Express backend, using PostgreSQL for data persistence and Replit's authentication system for user management.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript using Vite as the build tool

**UI Components**: Shadcn/ui component library built on Radix UI primitives
- Provides accessible, customizable components following the "new-york" style
- Uses Tailwind CSS for styling with CSS variables for theming
- Implements both light and dark mode support

**Routing**: Wouter for client-side routing
- Lightweight alternative to React Router
- Protected routes requiring authentication

**State Management**: TanStack Query (React Query)
- Server state management and caching
- Optimistic updates for better UX
- Automatic refetching and background updates

**Form Handling**: React Hook Form with Zod validation
- Type-safe form validation
- Integration with Shadcn/ui form components

**Charts**: Chart.js for data visualization
- Doughnut charts for spending by category
- Custom color schemes matching application theme

### Backend Architecture

**Framework**: Express.js with TypeScript
- ESM module system
- Development server with hot reload using tsx
- Production build using esbuild

**API Design**: RESTful API with the following route patterns:
- `/api/auth/*` - Authentication endpoints
- `/api/accounts` - Account management
- `/api/categories` - Category management
- `/api/transactions` - Transaction CRUD operations
- `/api/budgets` - Budget tracking
- `/api/savings-goals` - Savings goal management
- `/api/analytics/*` - Financial analytics and insights
- `/api/dashboard/summary` - Dashboard data aggregation

**Authentication**: Replit's OpenID Connect (OIDC) authentication
- Passport.js strategy for OIDC
- Express session management with PostgreSQL session store (connect-pg-simple)
- Session-based authentication with secure cookies
- Mandatory user operations (getUser, upsertUser) for Replit Auth integration

**Database Access Layer**: Storage pattern
- Abstraction layer between routes and database
- All database operations go through the `storage` interface
- Centralized data access logic in `server/storage.ts`

### Data Storage

**Database**: PostgreSQL via Neon serverless
- Connection pooling with @neondatabase/serverless
- WebSocket support for serverless environments

**ORM**: Drizzle ORM
- Type-safe database queries
- Schema-first approach with migrations
- PostgreSQL dialect

**Database Schema**:
- `sessions` - Session storage for authentication
- `users` - User profiles (email, name, profile image)
- `accounts` - Financial accounts (bank, credit card, cash, investment)
- `categories` - Transaction categories (food, transport, shopping, etc.)
- `transactions` - Income and expense records
- `budgets` - Budget limits by category and period
- `savings_goals` - User-defined savings targets

**Data Relationships**:
- Users have multiple accounts
- Users have multiple categories (with default categories)
- Transactions belong to accounts and categories
- Budgets are category-specific
- All entities cascade delete with user

### External Dependencies

**Third-Party Services**:
- Replit Authentication (OIDC provider)
- Neon Database (PostgreSQL hosting)
- Google Fonts (Inter and Roboto font families)

**Key Libraries**:
- Radix UI - Accessible component primitives
- Tailwind CSS - Utility-first CSS framework
- Chart.js - Data visualization
- date-fns - Date formatting and manipulation
- Zod - Schema validation
- memoizee - Function memoization for OIDC config caching

**Development Tools**:
- Vite plugins for Replit integration (cartographer, dev-banner, runtime-error-modal)
- TypeScript for type safety across frontend and backend
- ESLint and Prettier (implied by modern setup)

### Security Considerations

**Authentication**:
- Secure session management with HttpOnly cookies
- HTTPS enforcement in production
- Session TTL of 1 week
- OIDC integration with Replit's identity provider

**API Protection**:
- `isAuthenticated` middleware on protected routes
- User ID extracted from session claims
- Unauthorized error handling with redirect to login

**Data Access**:
- User-scoped queries (all data filtered by userId)
- Cascade deletion to prevent orphaned records

### Build and Deployment

**Development**:
- `npm run dev` - Starts development server with Vite HMR
- TypeScript compilation check with `npm run check`
- Database migrations with `npm run db:push`

**Production**:
- `npm run build` - Builds frontend (Vite) and backend (esbuild)
- `npm start` - Runs production server from dist folder
- Static files served from `dist/public`
- Server bundle in ESM format

**Environment Variables Required**:
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Session encryption secret
- `REPL_ID` - Replit application identifier
- `ISSUER_URL` - OIDC issuer URL (defaults to replit.com/oidc)
- `REPLIT_DOMAINS` - Allowed domains for authentication