# Overview

This is a Frigate Multi-Server Video Surveillance Dashboard - a web application that enables monitoring and managing camera feeds from multiple Frigate servers through a unified interface. Users can create custom views by composing camera tiles from different servers, save these layouts, and share them across teams. The application is designed for 24/7 surveillance environments with a focus on dark mode usability and efficient camera monitoring workflows.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript and Vite for fast development and building
- **Styling**: Tailwind CSS with shadcn/ui component library using the "new-york" style
- **Dark Mode**: Native dark mode design optimized for control room environments using next-themes
- **State Management**: TanStack Query for server state management with React hooks for local state
- **Routing**: Wouter for lightweight client-side routing
- **Design System**: Custom design tokens focused on surveillance dashboard requirements with Material Design influences

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Database**: PostgreSQL via Neon serverless with Drizzle ORM for type-safe database operations
- **API Pattern**: RESTful API structure with `/api` prefix routing
- **Session Management**: Express sessions with PostgreSQL session store (connect-pg-simple)
- **Build System**: ESBuild for production bundling with TypeScript compilation

## Data Storage Solutions
- **Primary Database**: PostgreSQL (Neon serverless) for production workloads
- **ORM**: Drizzle ORM with TypeScript schema definitions for type safety
- **Schema Design**: Multi-tenant architecture supporting users, groups, Frigate hosts, camera views, and permission management
- **Migrations**: Drizzle Kit for database schema versioning and migrations

## Authentication and Authorization
- **Current Implementation**: Local authentication with bcrypt password hashing and JWT tokens
- **Planned Enhancement**: OIDC/Keycloak integration for enterprise authentication
- **Permission Model**: Group-based camera permissions with granular access control (view, control, record, export)
- **User Management**: Role-based access with admin and regular user roles

## External Service Integrations
- **Frigate Servers**: Direct API consumption from multiple Frigate instances without modifications
- **Video Streaming**: Support for HLS, MP4, and JPEG streams from Frigate servers
- **Camera Management**: Dynamic discovery and status monitoring of cameras across servers
- **Shared Views**: Token-based sharing system for collaborative monitoring setups

## Key Design Patterns
- **Modular Components**: Reusable UI components for camera tiles, grids, and server management
- **Drag-and-Drop Interface**: Grid-based layout editor for composing custom surveillance views
- **Real-time Status**: Live monitoring of server and camera health with visual status indicators
- **Responsive Design**: Mobile-optimized interface using Tailwind's responsive utilities
- **Internationalization**: Built-in i18n support with English and Spanish translations