export interface FaqItem {
  question: string;
  answer: string;
}

export const HOMEPAGE_FAQ: FaqItem[] = [
  {
    question: "Is FileShare free to use, and do I need to register?",
    answer:
      "Yes, FileShare is 100% free with zero registration required. There are no forms to fill out, no email confirmations, and no subscriptions. You can start typing or uploading immediately.",
  },
  {
    question: "What is the file size upload limit?",
    answer:
      "You can upload files up to 500 MB each. FileShare supports multi-file uploads including videos, zip archives, images, PDFs, and documents.",
  },
  {
    question: "How does real-time synchronization work?",
    answer:
      "FileShare syncs changes across connected browsers. When anyone edits notes or uploads a file, it appears automatically without refreshing.",
  },
  {
    question: "Can I protect my workspace with a password?",
    answer:
      "Yes. Click Lock Space in the top bar to set a password. Anyone visiting the link will need to enter your password to view or edit notes and files.",
  },
  {
    question: "How do I open my workspace on mobile devices?",
    answer:
      "Click the QR code button in the top bar. Scan it with your phone's camera to open and edit your workspace on mobile.",
  },
  {
    question:
      "How is FileShare different from Pastebin, Google Drive, or WeTransfer?",
    answer:
      "Unlike Pastebin, FileShare syncs your typing live, renders rich notes and diagrams, and supports 500MB file uploads. Unlike Google Drive or WeTransfer, there is no account to create, no email addresses needed, and workspaces open instantly with a link.",
  },
  {
    question: "Can I write Markdown and render Mermaid diagrams?",
    answer:
      "Yes. FileShare supports formatted text (headings, task lists, tables) and renders flowcharts and visual diagrams automatically in real time.",
  },
];
