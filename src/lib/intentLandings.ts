export interface IntentLanding {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  intro: string[];
  sections: {
    heading: string;
    paragraphs: string[];
  }[];
  steps: {
    title: string;
    description: string;
  }[];
  comparisonTitle: string;
  alternativeLabel: string;
  comparisonRows: {
    feature: string;
    fileShare: string;
    alternative: string;
  }[];
  faq: {
    question: string;
    answer: string;
  }[];
  guideSection: string;
  articleSlugs: string[];
}

export const INTENT_LANDINGS: IntentLanding[] = [
  {
    slug: "phone-to-pc-transfer",
    title: "Transfer Files from Phone to PC with a QR Code",
    seoTitle: "Phone to PC File Transfer by QR Code",
    description:
      "Move files from your phone to a computer through a browser workspace. No app or account required; share a link or scan a QR code.",
    intro: [
      "Move a photo, PDF, or video from a phone to a computer without installing a transfer app. Open a FileShare workspace in your mobile browser, upload the file, then open the same workspace on the computer to download it.",
      "FileShare stores uploaded files in a shared workspace, so the two devices do not need to be online at the same moment. Each file can be up to 500 MB. Keep the workspace link private if the contents should not be public, and use the optional password lock when you need an additional access check.",
    ],
    sections: [
      {
        heading: "Transfer through a browser, not a device pairing app",
        paragraphs: [
          "A browser-based workspace is useful when you cannot install software on one of the devices, such as a work computer, borrowed laptop, or classroom machine. Open the workspace URL on your phone, choose a file from the device, and upload it over HTTPS. On the computer, open the same URL and download the uploaded file.",
          "The transfer is link-based rather than a direct peer-to-peer connection. That makes it possible to upload from one device and retrieve the file later, but it also means the file is stored by the service while the workspace exists. Do not use a public workspace for information that needs end-to-end encryption or a controlled retention guarantee.",
        ],
      },
      {
        heading: "Use the QR code when both screens are nearby",
        paragraphs: [
          "When both devices are in the same room, open the workspace on one screen and use its QR code to load that same link on the other. The QR code is a convenience for opening the URL; it is not a separate transfer protocol and does not change who can access a public workspace.",
          "If you are moving a file for someone else, share the URL directly or show the QR code in person. For a private transfer, set a password before sharing and send the password using a separate channel. Remember that anyone who has the link, and the password if one is set, can access the workspace.",
        ],
      },
      {
        heading: "Know when a stored workspace is the right fit",
        paragraphs: [
          "Peer-to-peer tools can be a better fit for a one-time transfer when both devices are online and can connect directly. FileShare is useful when you want the file to wait in a workspace for another device to retrieve, or when notes and files need to travel together under one URL.",
          "The per-file limit is 500 MB, so choose a different service for a larger video or archive. Workspace data is not permanent storage: inactive spaces may be cleaned up after 30 days. Download important files to a device you control rather than treating a temporary workspace as a backup.",
        ],
      },
    ],
    steps: [
      {
        title: "Open a workspace on your phone",
        description:
          "Create a workspace with a memorable name or use a random one. You do not need to register or install an app.",
      },
      {
        title: "Upload the file",
        description:
          "Choose the photo, document, or video in the file panel. Individual files can be up to 500 MB.",
      },
      {
        title: "Open the same link on your PC",
        description:
          "Type or scan the workspace URL on the computer, then download the file. The devices need not be online at the same time.",
      },
    ],
    comparisonTitle: "Browser workspace vs. direct device pairing",
    alternativeLabel: "Direct pairing tools",
    comparisonRows: [
      {
        feature: "Both devices need to be online together",
        fileShare: "No; upload first and retrieve later",
        alternative: "Usually yes",
      },
      {
        feature: "Install an app",
        fileShare: "No; use a browser",
        alternative: "Depends on the tool",
      },
      {
        feature: "Notes and files in one link",
        fileShare: "Yes",
        alternative: "Usually file transfer only",
      },
      {
        feature: "Maximum file size",
        fileShare: "500 MB per file",
        alternative: "Varies by service",
      },
    ],
    faq: [
      {
        question: "Do both devices need to be connected at the same time?",
        answer:
          "No. Upload from the phone first, then open the same workspace on the computer later to download the file. The workspace and file must still exist when you return.",
      },
      {
        question: "Do I need to install an app or create an account?",
        answer:
          "No. FileShare works in a modern browser and does not require registration. Use the workspace link to open the transfer on another device.",
      },
      {
        question: "Can I send a file larger than 500 MB?",
        answer:
          "No. The maximum upload size is 500 MB per file. Use a service with a higher limit for larger files.",
      },
      {
        question: "Is the file encrypted end to end?",
        answer:
          "No. Transfers use HTTPS, but FileShare is not end-to-end encrypted. Do not upload sensitive files that require zero-knowledge storage.",
      },
    ],
    guideSection: "section-8",
    articleSlugs: [
      "secure-file-sharing-without-email",
      "temporary-links-security-guide",
    ],
  },
  {
    slug: "shared-online-notepad",
    title: "A Shared Online Notepad with Live Sync and No Login",
    seoTitle: "Shared Online Notepad with Live Sync",
    description:
      "Write notes together in a browser-based shared notepad. Changes sync live, with no account, email, or app required.",
    intro: [
      "Need a place where a group can collect meeting notes, a checklist, or quick ideas without creating accounts? FileShare opens a shared notepad at a URL. Send that link to collaborators and edits appear in the workspace while everyone is connected.",
      "The editor supports Markdown, lists, tables, and diagrams, with a file panel for uploads up to 500 MB per file. It is designed for quick shared work rather than a permanent document archive: export anything important and remember that workspace links act as access paths.",
    ],
    sections: [
      {
        heading: "Collaborate without an invitation workflow",
        paragraphs: [
          "Most shared documents begin with an account, an invitation, and permission settings. A FileShare workspace begins with a link. That can reduce setup friction for a short meeting, study group, event, or incident channel where participants need to contribute quickly and should not have to join a new service.",
          "Anyone who can open an unprotected workspace link can edit its notes. Choose a hard-to-guess random name for casual privacy, or set an optional password when you need an access check. A password is not a substitute for end-to-end encryption, and the service can read workspace content.",
        ],
      },
      {
        heading: "Keep shared notes readable as they grow",
        paragraphs: [
          "Markdown headings provide lightweight structure without interrupting typing. Use one heading per topic, then add decisions, action items, or links underneath. Task lists help a group see what remains; tables work for compact comparisons; code fences keep snippets readable.",
          "When several people edit at once, agree on sections or assign a scribe. FileShare syncs content but does not merge simultaneous edits with a conflict-free editing algorithm. If two people change the same text at nearly the same time, one update can replace the other. Separate headings reduce that risk.",
        ],
      },
      {
        heading: "Use one workspace for notes and supporting files",
        paragraphs: [
          "Attach an agenda, screenshot, PDF, or other supporting file in the same workspace as the discussion. This keeps the note and its materials together under the same URL instead of scattering them across chat messages and email threads. Individual uploads are limited to 500 MB.",
          "Workspaces are meant to be lightweight and temporary. Spaces inactive for more than 30 days may be cleaned up. Export final notes and download important files to storage you control when the meeting or project is complete.",
        ],
      },
    ],
    steps: [
      {
        title: "Create a workspace",
        description:
          "Choose a short slug or create a random one. The editor opens without an account or email address.",
      },
      {
        title: "Write and organize",
        description:
          "Use headings, lists, checkboxes, tables, and code blocks to make the shared note easy to scan.",
      },
      {
        title: "Share and wrap up",
        description:
          "Send the URL, optionally set a password, then export anything that should outlive the temporary workspace.",
      },
    ],
    comparisonTitle: "Shared notepad vs. personal notes app",
    alternativeLabel: "Personal notes apps",
    comparisonRows: [
      {
        feature: "Collaborators edit one shared URL",
        fileShare: "Yes, with live sync",
        alternative: "Often not the primary workflow",
      },
      {
        feature: "Registration required",
        fileShare: "No",
        alternative: "Varies by product",
      },
      {
        feature: "Markdown and diagrams",
        fileShare: "Markdown plus Mermaid rendering",
        alternative: "Varies by product",
      },
      {
        feature: "Long-term personal library",
        fileShare: "Not its purpose",
        alternative: "Often a better fit",
      },
    ],
    faq: [
      {
        question: "Can several people edit the same note?",
        answer:
          "Yes. Share the workspace URL and connected collaborators can edit the same note. Use separate headings to reduce the chance of overwriting simultaneous edits.",
      },
      {
        question: "Do collaborators need to sign up?",
        answer:
          "No. A workspace opens from its URL without an account or email invitation. You can optionally add a password before sharing.",
      },
      {
        question: "Are notes saved forever?",
        answer:
          "No. Workspaces are intended for temporary sharing and may be cleaned up after 30 days of inactivity. Export notes you need to keep.",
      },
      {
        question: "Can I store private or confidential notes?",
        answer:
          "FileShare is not end-to-end encrypted. Use a password for an additional access check, but do not put content here that requires zero-knowledge storage.",
      },
    ],
    guideSection: "section-5",
    articleSlugs: [
      "best-practices-collaborative-note-taking",
      "productivity-workflows-shared-docs",
    ],
  },
  {
    slug: "markdown-editor-online",
    title: "Collaborative Markdown Editor Online, No Account Needed",
    seoTitle: "Collaborative Markdown Editor, No Account",
    description:
      "Edit Markdown together in a shared browser workspace with live sync, Mermaid diagrams, and no account or sign-up.",
    intro: [
      "A quick collaborative Markdown editor is useful when a team needs to draft a readme, outline a plan, or sketch a diagram without setting up a permanent project. FileShare provides a shared browser workspace that opens from a URL, with no account or email registration.",
      "Write Markdown and share the link to collaborate. The editor supports common formatting, code blocks, tables, task lists, and Mermaid diagrams. Files can be uploaded alongside notes up to 500 MB per file, while the workspace remains suitable for temporary work rather than long-term document management.",
    ],
    sections: [
      {
        heading: "Draft in Markdown without a setup checklist",
        paragraphs: [
          "Markdown keeps content portable because the source remains plain text. Headings, lists, code blocks, and tables are easy to review in a diff or export into another documentation system. The live preview helps contributors check the rendered result as they write.",
          "A workspace link is faster to share than an account-based invitation when contributors only need to review or edit a short-lived draft. The link is also the access path: anyone who knows it can open an unprotected workspace. Set an optional password for an additional barrier and share it separately.",
        ],
      },
      {
        heading: "Add diagrams and project files beside the draft",
        paragraphs: [
          "Mermaid code fences render diagrams in the preview, so a sequence or flow can sit beside its explanation. Keep the diagram source in the note; it can be copied into a repository or a permanent documentation site later. Code snippets and checklists work the same way as other Markdown.",
          "The file panel can hold supporting artifacts such as a screenshot or PDF. The maximum upload size is 500 MB for each file. If the work needs a versioned asset library, team permissions, or permanent retention, move the finished material into a tool built for that purpose.",
        ],
      },
      {
        heading: "Choose the right collaboration model",
        paragraphs: [
          "FileShare synchronizes notes across open workspaces, but it does not provide operational transforms or a CRDT to resolve every concurrent edit. For a short session, use section ownership and a shared outline. For sustained team documentation with detailed history and permissions, a durable collaborative editor may be a better fit.",
          "Workspaces are temporary: inactive spaces may be cleaned up after 30 days. Export the Markdown when a draft is ready to keep, and do not treat the workspace as the canonical copy of a policy, specification, or runbook.",
        ],
      },
    ],
    steps: [
      {
        title: "Open a Markdown workspace",
        description:
          "Choose a workspace name or generate one. No account creation is needed.",
      },
      {
        title: "Write with Markdown",
        description:
          "Use the preview for headings, tables, task lists, code blocks, and Mermaid diagrams.",
      },
      {
        title: "Invite collaborators by link",
        description:
          "Share the URL and divide work by headings. Export the final text when the draft is complete.",
      },
    ],
    comparisonTitle: "Quick Markdown workspace vs. permanent team editor",
    alternativeLabel: "Permanent team editors",
    comparisonRows: [
      {
        feature: "Start without an account",
        fileShare: "Yes",
        alternative: "Often account or team setup",
      },
      {
        feature: "Markdown, code, and diagrams",
        fileShare: "Yes",
        alternative: "Support varies",
      },
      {
        feature: "Long-term history and administration",
        fileShare: "Limited; export for retention",
        alternative: "Often a stronger fit",
      },
      {
        feature: "Shared files",
        fileShare: "Up to 500 MB per file",
        alternative: "Varies by product",
      },
    ],
    faq: [
      {
        question: "Does the editor render Markdown as I type?",
        answer:
          "Yes. The workspace provides a live preview for common Markdown formatting, code blocks, tables, task lists, and Mermaid diagrams.",
      },
      {
        question: "Can I collaborate without an account?",
        answer:
          "Yes. Share the workspace URL with collaborators. Anyone who can access an unprotected link can view and edit its content.",
      },
      {
        question: "Does FileShare keep a permanent version history?",
        answer:
          "No. It is intended for temporary workspaces, not permanent document history. Export important Markdown to a repository or storage service you control.",
      },
      {
        question: "Can FileShare resolve simultaneous edits?",
        answer:
          "Changes sync live, but the editor does not merge conflicting edits with a CRDT. Coordinate by section when multiple people are writing at once.",
      },
    ],
    guideSection: "section-4",
    articleSlugs: [
      "markdown-guide-developers",
      "collaborative-tools-comparison",
    ],
  },
  {
    slug: "share-large-files",
    title: "Share Files up to 500 MB for Free, Without Sign-Up",
    seoTitle: "Share Files up to 500 MB for Free",
    description:
      "Share files up to 500 MB from a browser workspace, with notes and a link in one place. No account or email required.",
    intro: [
      "Share a file without asking the recipient to create an account or install an app. Upload it to a FileShare workspace, then send the workspace link. Notes and related files can stay together in the same place, which is useful for a one-off handoff or a short collaboration.",
      "The maximum upload size is 500 MB per file. This is not a replacement for services that support multi-gigabyte transfers, managed access controls, or guaranteed long-term storage. FileShare is not end-to-end encrypted, and inactive workspaces may be cleaned up after 30 days.",
    ],
    sections: [
      {
        heading: "Share a file and its context together",
        paragraphs: [
          "A file link is easier to use when the recipient also knows what the file is, why it matters, and what to do next. Add a short Markdown note beside the upload with version details, review questions, or a checklist. The recipient can open the same URL to read the note and download the file.",
          "This pattern works for workshop materials, a draft handoff, or an artifact that needs a little explanation. It is less suitable for a formal delivery pipeline that needs audit logs, named recipients, revocation guarantees, or organization-wide retention controls.",
        ],
      },
      {
        heading: "Stay within the upload limit",
        paragraphs: [
          "Each individual file can be up to 500 MB. Check the file size before uploading, especially for video exports and compressed archives. If your file exceeds the limit, use a transfer service designed for larger payloads rather than splitting the file in a way that could confuse the recipient.",
          "The 500 MB cap is intentionally stated plainly: some dedicated transfer services advertise larger limits. FileShare's distinguishing workflow is bringing a file and collaborative notes together under one link, not competing on maximum storage size.",
        ],
      },
      {
        heading: "Share links with appropriate care",
        paragraphs: [
          "A workspace URL is a bearer link: a person who has it can access the workspace unless a password has been set. Random names are harder to guess, but they are not a substitute for authorization. Add the optional password before sharing files that should not be openly accessible.",
          "Transport uses HTTPS, but the service is not end-to-end encrypted and can read content. Do not upload malware, illegal material, or sensitive files that require a stronger security model. Download important files and keep a separate copy; temporary workspaces are not a backup service.",
        ],
      },
    ],
    steps: [
      {
        title: "Create a workspace",
        description:
          "Use a random slug or choose a clear name for the handoff. Add a password before uploading if you need an extra access check.",
      },
      {
        title: "Upload and describe the file",
        description:
          "Add files up to 500 MB each, then write any instructions or context in the notes area.",
      },
      {
        title: "Send the workspace URL",
        description:
          "Share the link with the recipient. Send any password through a separate communication channel.",
      },
    ],
    comparisonTitle: "Shared workspace vs. dedicated file-transfer service",
    alternativeLabel: "Dedicated transfer services",
    comparisonRows: [
      {
        feature: "Per-file limit",
        fileShare: "Up to 500 MB",
        alternative: "Varies; some allow larger files",
      },
      {
        feature: "Notes alongside files",
        fileShare: "Yes",
        alternative: "Often focused on file delivery",
      },
      {
        feature: "Recipient registration",
        fileShare: "Not required",
        alternative: "Varies by service",
      },
      {
        feature: "Long-term storage controls",
        fileShare: "Temporary workspace",
        alternative: "Varies; review each service",
      },
    ],
    faq: [
      {
        question: "What is the largest file I can upload?",
        answer:
          "The maximum size is 500 MB per file. A dedicated transfer provider may be a better choice for a larger upload.",
      },
      {
        question: "Does the recipient need an account?",
        answer:
          "No. The recipient opens the workspace URL in a browser. If you set a password, they will need that too.",
      },
      {
        question: "Can I revoke a file link later?",
        answer:
          "You can delete a file or workspace, but a recipient may already have downloaded a copy. Do not rely on link deletion to erase copies outside FileShare.",
      },
      {
        question: "Is FileShare suitable for confidential files?",
        answer:
          "FileShare is not end-to-end encrypted. Use a service with the security, access, and retention controls your confidential files require.",
      },
    ],
    guideSection: "section-6",
    articleSlugs: [
      "secure-file-sharing-without-email",
      "temporary-links-security-guide",
    ],
  },
  {
    slug: "for-workshops",
    title: "Share Workshop and Classroom Files by QR Code",
    seoTitle: "Share Workshop Files by QR Code",
    description:
      "Give workshop or classroom attendees one browser link for notes and files. Share it directly or display its QR code; no sign-up required.",
    intro: [
      "Give attendees a simple place to find a workshop handout, links, and shared notes. Create a FileShare workspace before the session, add the materials, and share its URL or QR code on a slide. Attendees open it in a browser without registering or installing an app.",
      "A workspace can hold Markdown notes and files up to 500 MB per file. It is a lightweight distribution option for short events, not a learning-management system: it does not provide named attendee accounts, course enrollment, or permanent class archives.",
    ],
    sections: [
      {
        heading: "Prepare materials before participants arrive",
        paragraphs: [
          "Make the top of the workspace useful at a glance. Add the session name, schedule, links, and a short note explaining which files are available. Upload slides, starter code, a PDF, or a small exercise file, keeping each upload within the 500 MB limit.",
          "Use a clear slug for a public event or a random slug for a smaller group. A slug is not a permission system: anyone who learns the URL can open an unprotected workspace. If access should be limited, set a password and distribute it only to attendees.",
        ],
      },
      {
        heading: "Make the link easy to open in the room",
        paragraphs: [
          "Show the URL in the event announcement, put it in a calendar invite, or display the workspace QR code on a presentation slide. Participants can scan the code using their phone camera and open the same page on a mobile browser. Keep a short written URL nearby for people who cannot scan.",
          "For a hybrid workshop, share the same link in the meeting chat. FileShare does not need a classroom projector or special device pairing; it simply opens the workspace in a browser. Ask attendees to download files they need to keep after the event.",
        ],
      },
      {
        heading: "Collect notes without making the workspace permanent",
        paragraphs: [
          "A shared note can hold questions, links, outcomes, and follow-up tasks while the session is active. Use headings to organize topics and ask participants to add their name only when appropriate; the service does not provide account identity or individual edit permissions.",
          "When the event is over, export any notes that should become part of the course or team archive. Inactive workspaces may be cleaned up after 30 days, so do not treat the event URL as a permanent repository or a reliable backup.",
        ],
      },
    ],
    steps: [
      {
        title: "Prepare the session page",
        description:
          "Create a workspace, add the agenda and useful links, and upload files within the 500 MB per-file limit.",
      },
      {
        title: "Share the URL or QR code",
        description:
          "Display the QR code or send the link in your event channel. Add a password if the materials should be restricted.",
      },
      {
        title: "Export what should last",
        description:
          "Collect questions and notes during the session, then export important content to your permanent archive.",
      },
    ],
    comparisonTitle: "One-off workshop workspace vs. course platform",
    alternativeLabel: "Course platforms",
    comparisonRows: [
      {
        feature: "Open quickly from a link",
        fileShare: "Yes; no registration",
        alternative: "Often involves enrollment",
      },
      {
        feature: "Session notes and files together",
        fileShare: "Yes",
        alternative: "Depends on the platform",
      },
      {
        feature: "Attendee identities and grades",
        fileShare: "Not provided",
        alternative: "Often supported",
      },
      {
        feature: "Long-term class archive",
        fileShare: "Export to keep",
        alternative: "Often a better fit",
      },
    ],
    faq: [
      {
        question: "Can attendees open the workspace without an app?",
        answer:
          "Yes. The workspace opens in a web browser. Attendees can type the URL or scan its QR code with a phone camera.",
      },
      {
        question: "Can I restrict access to workshop materials?",
        answer:
          "You can set an optional password, but there are no named attendee accounts or individual permissions. Share the password separately from the link.",
      },
      {
        question: "Can attendees edit the shared notes?",
        answer:
          "Yes. People with access to the workspace can edit the notes. Use headings and clear collaboration guidelines to keep contributions organized.",
      },
      {
        question: "Will the workspace remain available after the course?",
        answer:
          "Workspaces are temporary and inactive spaces may be cleaned up after 30 days. Export materials and notes you want to retain.",
      },
    ],
    guideSection: "section-8",
    articleSlugs: [
      "organize-temporary-workspaces",
      "productivity-workflows-shared-docs",
    ],
  },
  {
    slug: "hackmd-alternative",
    title: "A HackMD Alternative with No Sign-Up and File Sharing",
    seoTitle: "HackMD Alternative with No Sign-Up",
    description:
      "Try a no-account Markdown workspace for quick shared notes, diagrams, and files up to 500 MB. Compare its trade-offs with permanent editors.",
    intro: [
      "When you need to share a short Markdown draft without adding collaborators to another service, FileShare offers a workspace that opens from a URL. It supports live notes, Markdown preview, Mermaid diagrams, and file uploads without requiring an account or email invitation.",
      "This is a lightweight alternative for temporary work, not a one-for-one replacement for a long-lived documentation platform. FileShare has no named user accounts, detailed team roles, or permanent document history, and inactive spaces may be cleaned up after 30 days.",
    ],
    sections: [
      {
        heading: "Use a link for quick collaborative drafts",
        paragraphs: [
          "Create a workspace for a meeting outline, diagram, incident scratchpad, or small Markdown draft. Share the URL with collaborators and work in the same document. Markdown headings, lists, tables, task checkboxes, and code fences help keep a short draft readable.",
          "No registration means less setup for a one-time collaborator, but it also means the service does not know who each editor is. Anyone who can access an unprotected link can read and edit the workspace. Use an optional password for an extra access check, and do not put confidential content in a service that is not end-to-end encrypted.",
        ],
      },
      {
        heading: "Keep diagrams and files next to the notes",
        paragraphs: [
          "Write Mermaid syntax in a fenced block to render a diagram in the Markdown preview. Add supporting screenshots, PDFs, or archives in the file panel, up to 500 MB per file. A single URL can therefore point to both the working note and the artifacts being discussed.",
          "A permanent documentation tool may be a better choice when you need user accounts, review workflows, access roles, version history, or a durable searchable library. FileShare is strongest when speed and an account-free handoff matter more than ongoing administration.",
        ],
      },
      {
        heading: "Pick the tool by the lifecycle of the document",
        paragraphs: [
          "For a short-lived collaboration, a disposable workspace can keep everyone focused on one draft and avoid establishing a new team space. For company documentation, knowledge bases, or notes that need an owner and a history, a persistent editor will generally offer more suitable governance.",
          "At the end of a FileShare session, export Markdown and download any files that need to remain available. Treat the URL as a temporary collaboration link, not as the only copy of a specification or runbook.",
        ],
      },
    ],
    steps: [
      {
        title: "Create a temporary Markdown space",
        description:
          "Choose a slug or random workspace name. The editor opens without an account or email invitation.",
      },
      {
        title: "Draft and collaborate",
        description:
          "Use Markdown, Mermaid diagrams, and a shared file panel for the artifacts that support the draft.",
      },
      {
        title: "Export or move the finished work",
        description:
          "Copy the final Markdown into a permanent repository or documentation system if it needs history and retention.",
      },
    ],
    comparisonTitle: "Disposable workspace vs. permanent Markdown editor",
    alternativeLabel: "Permanent Markdown editors",
    comparisonRows: [
      {
        feature: "Start without an account",
        fileShare: "Yes",
        alternative: "May require an account",
      },
      {
        feature: "Live notes and diagrams",
        fileShare: "Yes",
        alternative: "Support varies",
      },
      {
        feature: "File attachments",
        fileShare: "Up to 500 MB per file",
        alternative: "Varies by product and plan",
      },
      {
        feature: "Identity, roles, and history",
        fileShare: "Limited; export to retain",
        alternative: "Often a better fit",
      },
    ],
    faq: [
      {
        question: "Is FileShare a full replacement for HackMD?",
        answer:
          "Not for every use case. FileShare is designed for temporary no-account collaboration; choose a permanent editor when you need named users, team administration, or durable document history.",
      },
      {
        question: "Can I write Markdown and render diagrams?",
        answer:
          "Yes. The workspace supports common Markdown formatting, code blocks, tables, task lists, and Mermaid diagrams.",
      },
      {
        question: "Can I upload files beside a Markdown draft?",
        answer:
          "Yes. The file panel accepts uploads up to 500 MB per file, so notes and supporting artifacts can share one workspace link.",
      },
      {
        question: "What happens to drafts when the workspace is inactive?",
        answer:
          "Inactive spaces may be cleaned up after 30 days. Export important Markdown and files to storage you control.",
      },
    ],
    guideSection: "section-2",
    articleSlugs: [
      "collaborative-tools-comparison",
      "markdown-guide-developers",
    ],
  },
];

export function getIntentLanding(slug: string): IntentLanding {
  const page = INTENT_LANDINGS.find((item) => item.slug === slug);
  if (!page) {
    throw new Error(`Unknown intent landing page: ${slug}`);
  }
  return page;
}
