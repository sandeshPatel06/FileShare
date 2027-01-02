export interface AuthorRepository {
  name: string;
  fullName: string;
  url: string;
  homepage?: string;
  description: string;
  topics: readonly string[];
}

export interface VerifiedAuthor {
  slug: string;
  path: string;
  name: string;
  githubUsername: string;
  githubUrl: string;
  avatarUrl: string;
  bio: string;
  company: string;
  location: string;
  linkedinUrl: string;
  twitterHandle: string;
  twitterUrl: string;
  repositories: readonly AuthorRepository[];
}

/**
 * Verified public author profile sourced directly from GitHub
 * (`https://api.github.com/users/sandeshPatel06` & `/repos`).
 */
export const AUTHOR: VerifiedAuthor = {
  slug: "sandeshPatel06",
  path: "/author/sandeshPatel06",
  name: "SANDESH-PATEL",
  githubUsername: "sandeshPatel06",
  githubUrl: "https://github.com/sandeshPatel06",
  avatarUrl: "https://avatars.githubusercontent.com/u/176457127?v=4",
  bio: "Full-stack Web Developer & Cybersecurity Enthusiast | CSE Student @ Govt Polytechnic Narsinghpur | Associate Developer @ REAK INFOTECH",
  company: "REAK INFOTECH LLP",
  location: "Narsinghpur, MP, India",
  linkedinUrl: "https://www.linkedin.com/in/sandesh-patel07",
  twitterHandle: "@SandeshPat007",
  twitterUrl: "https://x.com/SandeshPat007",
  repositories: [
    {
      name: "FileShare",
      fullName: "sandeshPatel06/FileShare",
      url: "https://github.com/sandeshPatel06/FileShare",
      homepage: "https://filesp.pages.dev",
      description:
        "Real-time collaborative notes & file sharing vault with password-protected workspaces and live Markdown editor.",
      topics: ["Next.js 16", "TypeScript", "SSE", "SQLite / PostgreSQL", "Backblaze B2"],
    },
    {
      name: "todo",
      fullName: "sandeshPatel06/todo",
      url: "https://github.com/sandeshPatel06/todo",
      homepage: "https://sandeshpatel06.github.io/todo/",
      description:
        "Local-first / offline-first PWA task manager and focus timer built with Vanilla JavaScript.",
      topics: ["PWA", "Offline-First", "Accessibility", "Focus Timer", "JavaScript"],
    },
  ],
};
