# CyberGuard AI - Cybersecurity Vulnerability Scanner

## Overview

CyberGuard AI is a web-based cybersecurity scanning application that analyzes websites for OWASP Top 10 vulnerabilities. The application provides real-time scan monitoring, detailed vulnerability reports, and actionable security recommendations. Built with a modern stack featuring React for the frontend, Express for the backend, and PostgreSQL for data persistence, it offers an intuitive dark-themed interface with orange accent colors for a professional security-focused aesthetic.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript and Vite as the build tool
- **Routing**: Wouter for client-side routing (lightweight alternative to React Router)
- **State Management**: TanStack Query (React Query) for server state management and caching
- **UI Components**: Shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design system
  - Dark mode enabled by default
  - Custom color palette: Black (#000000), Orange (#FF6A00), White (#FFFFFF)
  - Mobile-first responsive design
- **Form Handling**: React Hook Form with Zod validation
- **Authentication**: Session-based auth with context provider pattern

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API architecture
- **Session Management**: Express-session with cookie-based sessions
- **Password Security**: Bcrypt for password hashing
- **ORM**: Drizzle ORM for type-safe database queries
- **Development Server**: Custom Vite middleware integration for HMR in development

### Database Schema
- **Database**: PostgreSQL (configured via Neon serverless driver)
- **Schema Management**: Drizzle Kit for migrations
- **Tables**:
  - `users`: User accounts with email, hashed password, name, and optional company
  - `scans`: Website security scans with URL, status, progress, depth settings, and results
  - `vulnerability_findings`: Individual OWASP vulnerability findings linked to scans with severity levels and technical details
- **Key Design Decisions**:
  - UUID primary keys for security and scalability
  - JSONB fields for flexible storage of scan results and technical details
  - Enum types for status fields (scan status, severity levels, depth options)
  - Foreign key relationships between users, scans, and findings

### Authentication & Authorization
- **Strategy**: Session-based authentication using express-session
- **Password Storage**: Bcrypt with salt rounds for secure password hashing
- **Session Storage**: In-memory storage (development) with support for PostgreSQL-backed sessions via connect-pg-simple
- **Protected Routes**: Middleware-based authentication checking on API endpoints
- **Frontend Auth**: React Context API provides user state across components
- **Security Features**:
  - HTTP-only cookies for session tokens
  - Secure flag enabled in production
  - 24-hour session expiration

### OWASP Top 10 Integration
- **Vulnerability Coverage**: All 10 OWASP vulnerabilities (A01-A10)
- **Scan Types**: Three depth levels - quick, standard, and deep scans
- **Progress Tracking**: Real-time progress updates through polling mechanism
- **Findings Structure**: Each vulnerability tracked separately with status (pending, in_progress, passed, failed)
- **Severity Levels**: Critical, High, Medium, Low classifications

## External Dependencies

### Third-Party Services
- **Neon Database**: Serverless PostgreSQL database hosting
  - Connection via `@neondatabase/serverless` package
  - Configured through `DATABASE_URL` environment variable
  - Supports connection pooling and edge function compatibility

### Key NPM Packages
- **UI Components**: 
  - `@radix-ui/*` - 20+ accessible component primitives
  - `class-variance-authority` - Type-safe component variants
  - `cmdk` - Command palette component
- **Data Fetching**: `@tanstack/react-query` for server state management
- **Form Handling**: 
  - `react-hook-form` - Performant form library
  - `@hookform/resolvers` - Validation resolvers
  - `zod` - TypeScript-first schema validation
- **Database**: 
  - `drizzle-orm` - TypeScript ORM
  - `drizzle-kit` - Schema migrations
- **Authentication**: 
  - `express-session` - Session middleware
  - `bcrypt` - Password hashing
- **Development Tools**:
  - `@replit/vite-plugin-*` - Replit-specific Vite plugins for development experience
  - `tsx` - TypeScript execution for development server

### Build & Development Pipeline
- **Build Process**: Vite for frontend bundling, esbuild for backend bundling
- **Development**: Concurrent frontend (Vite dev server) and backend (tsx watch mode)
- **Production**: Static frontend served by Express, compiled backend bundle
- **Type Checking**: TypeScript with strict mode enabled, shared types via `@shared` alias