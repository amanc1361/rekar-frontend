# Rekar Accounting Frontend

Rekar Accounting Frontend is a web application for managing accounting workflows, built with **Next.js** and **Tailwind CSS**. The project is intended to provide a fast, responsive, and maintainable interface for an accounting system.

## Features

- Dashboard for accounting overview and key financial metrics
- Account and ledger management
- Income and expense tracking
- Invoice and transaction workflows
- Customer, supplier, and user account pages
- Responsive UI for desktop and mobile screens
- Modern styling with Tailwind CSS

## Tech Stack

- **Next.js** - React framework for production-ready web applications
- **React** - Component-based UI development
- **Tailwind CSS** - Utility-first CSS framework
- **TypeScript** - Optional static typing for safer development

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open the app in your browser:

```text
http://localhost:3000
```

## Available Scripts

```bash
npm run dev
```

Starts the local development server.

```bash
npm run build
```

Builds the application for production.

```bash
npm run start
```

Runs the production build.

```bash
npm run lint
```

Checks the codebase for linting issues.

## Project Structure

A typical structure for this project:

```text
.
├── app/ or pages/        # Application routes
├── components/           # Reusable UI components
├── lib/                  # Shared utilities and API helpers
├── public/               # Static assets
├── styles/               # Global styles
├── tailwind.config.js    # Tailwind CSS configuration
└── next.config.js        # Next.js configuration
```

## Environment Variables

Create a `.env.local` file in the project root for local environment values:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

Update the values based on your backend API configuration.

## Development Notes

- Keep UI components small and reusable.
- Use Tailwind utility classes for styling.
- Store API calls and shared business logic in a dedicated helper layer.
- Keep accounting calculations consistent between frontend and backend.
- Validate important financial inputs before sending them to the API.

## Deployment

Build the project before deployment:

```bash
npm run build
```

The application can be deployed to platforms that support Next.js, such as Vercel, Docker-based hosting, or a Node.js server.

## License

This project is private unless a license is added.
