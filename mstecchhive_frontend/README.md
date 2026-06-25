# Frontend - MSTechHive

A modern, scalable frontend application built with Next.js 16, React 19, TypeScript, and Tailwind CSS.

## Features

- ✅ Next.js 16 with App Router
- ✅ TypeScript for type safety
- ✅ Tailwind CSS v4 for styling
- ✅ JWT Authentication integration
- ✅ Protected routes
- ✅ Reusable UI components
- ✅ Context API for state management
- ✅ Axios for API communication
- ✅ Responsive design with dark mode support

## Project Structure

```
frontend/
├── app/                    # Next.js App Router pages
│   ├── dashboard/          # Protected dashboard page
│   ├── login/              # Login page
│   ├── register/           # Registration page
│   ├── layout.tsx          # Root layout with AuthProvider
│   └── page.tsx            # Home page
├── components/
│   ├── auth/               # Authentication components
│   │   └── ProtectedRoute.tsx
│   ├── layout/              # Layout components
│   │   ├── Header.tsx
│   │   └── Footer.tsx
│   └── ui/                  # Reusable UI components
│       ├── Button.tsx
│       ├── Card.tsx
│       └── Input.tsx
├── contexts/                # React contexts
│   └── AuthContext.tsx     # Authentication context
├── hooks/                   # Custom React hooks
│   └── useAuth.ts          # Auth hook
├── lib/                     # Library code
│   ├── api.ts              # Axios instance & interceptors
│   └── services/           # API services
│       └── authService.ts  # Authentication API calls
├── types/                   # TypeScript types
│   └── index.ts            # Shared type definitions
├── utils/                   # Utility functions
│   └── constants.ts        # App constants
└── public/                  # Static assets
```

## Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create environment file:**
   ```bash
   cp .env.example .env
   ```

3. **Configure environment variables:**
   Edit `.env` file:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5001/api
   NEXT_PUBLIC_FRONTEND_URL=http://localhost:3000
   NODE_ENV=development
   ```

4. **Start the development server:**
```bash
npm run dev
   ```

   The application will be available at `http://localhost:3000`

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

## Pages & Routes

- `/` - Home page
- `/login` - User login
- `/register` - User registration
- `/dashboard` - Protected dashboard (requires authentication)

## Authentication Flow

1. User registers/logs in through the auth pages
2. JWT token is stored in localStorage
3. Token is automatically included in API requests via axios interceptors
4. Protected routes check authentication status
5. Unauthorized users are redirected to login

## Components

### UI Components
- **Button** - Reusable button with variants (primary, secondary, outline, danger)
- **Input** - Form input with label, error, and helper text support
- **Card** - Container component with optional title and footer

### Layout Components
- **Header** - Navigation header with auth status
- **Footer** - Application footer

### Auth Components
- **ProtectedRoute** - Wrapper component for protected pages

## API Integration

The frontend communicates with the backend API through:

- **lib/api.ts** - Axios instance with interceptors for token management
- **lib/services/** - Service layer for API calls
- **contexts/AuthContext.tsx** - Global authentication state

## Styling

- Tailwind CSS v4 for utility-first styling
- Dark mode support via `dark:` classes
- Responsive design with mobile-first approach
- Custom color scheme defined in `globals.css`

## TypeScript

All components and utilities are fully typed. Types are defined in:
- `types/index.ts` - Shared type definitions

## Adding New Features

1. **New Page**: Create a new folder in `app/` with `page.tsx`
2. **New Component**: Add to `components/` (ui, layout, or feature-specific)
3. **New API Service**: Add to `lib/services/`
4. **New Type**: Add to `types/index.ts`
5. **Protected Route**: Wrap with `<ProtectedRoute>` component

## Environment Variables

- `NEXT_PUBLIC_API_URL` - Backend API base URL (default: http://localhost:5000/api)

## Development Tips

- Use TypeScript for all new files
- Follow the existing component patterns
- Use the UI components from `components/ui/` for consistency
- Leverage the AuthContext for authentication state
- Check `utils/constants.ts` for shared constants
