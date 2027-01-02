"use client";
import React, {
  createContext,
  useContext,
  isValidElement,
  cloneElement,
  useState,
  useEffect,
  useMemo,
  type ReactNode,
  type ReactElement,
} from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Copy,
  Info,
  Lightbulb,
  ShieldAlert,
} from "lucide-react";
import { MermaidRenderer } from "@/components/MermaidRenderer";
import { copyToClipboard } from "@/lib/clipboard";
import "katex/dist/katex.min.css";

interface MarkdownRendererProps {
  content: string;
  onToggleTask?: (lineIndex: number, checked: boolean) => void;
}

// Track parent task list item's source line index because rehype-raw/sanitize drops `position` on <input>.
const TaskLineContext = createContext<number | undefined>(undefined);

const SANITIZE_SCHEMA = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames || []), "mark"],
  attributes: {
    ...(defaultSchema.attributes || {}),
    code: [
      ...(defaultSchema.attributes?.code || []),
      ["className", /^language-./, "math-inline", "math-display"],
    ],
    div: [
      ...(defaultSchema.attributes?.div || []),
      ["className", "math-display"],
    ],
    span: [
      ...(defaultSchema.attributes?.span || []),
      ["className", "math-inline"],
    ],
    th: [...(defaultSchema.attributes?.th || []), "align"],
    td: [...(defaultSchema.attributes?.td || []), "align"],
  },
};

// ── Static Plugin Pipelines (hoisted to prevent unified re-initialization) ──
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const REMARK_PLUGINS: any[] = [remarkGfm, remarkMath];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const REHYPE_PLUGINS: any[] = [
  rehypeRaw,
  [rehypeSanitize, SANITIZE_SCHEMA],
  [rehypeKatex, { strict: false, trust: false }],
  [rehypeHighlight, { detect: false, ignoreMissing: true }],
  rehypeSlug,
];

// ── Alert Callout Config ──
type AlertType = "NOTE" | "TIP" | "IMPORTANT" | "WARNING" | "CAUTION";

const ALERT_STYLES: Record<
  AlertType,
  {
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    container: string;
    title: string;
  }
> = {
  NOTE: {
    label: "Note",
    icon: Info,
    container: "border-l-4 border-[var(--accent-sky)] bg-[var(--badge-bg)]",
    title: "text-[var(--accent-sky)]",
  },
  TIP: {
    label: "Tip",
    icon: Lightbulb,
    container: "border-l-4 border-[var(--status-success-text)] bg-[var(--status-success-bg)]",
    title: "text-[var(--status-success-text)]",
  },
  IMPORTANT: {
    label: "Important",
    icon: AlertCircle,
    container: "border-l-4 border-[var(--accent-indigo)] bg-[var(--badge-bg)]",
    title: "text-[var(--accent-indigo)]",
  },
  WARNING: {
    label: "Warning",
    icon: AlertTriangle,
    container: "border-l-4 border-[var(--status-warning-text)] bg-[var(--status-warning-bg)]",
    title: "text-[var(--status-warning-text)]",
  },
  CAUTION: {
    label: "Caution",
    icon: ShieldAlert,
    container: "border-l-4 border-[var(--status-danger-text)] bg-[var(--status-danger-bg)]",
    title: "text-[var(--status-danger-text)]",
  },
};

// ── Pure Helpers ──

function slugifyTarget(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-\s]/g, "")
    .replace(/[\s/]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Applies bidirectional [[slug]] links and ==highlight== outside fenced code blocks and inline code spans.
 */
function preprocessExtendedMarkdown(text: string): string {
  const hasLinks = text.includes("[[");
  const hasMarks = text.includes("==");
  if (!hasLinks && !hasMarks) return text;

  const parts = text.split(/(```[\s\S]*?```)/g);
  for (let i = 0; i < parts.length; i += 2) {
    const inlineParts = parts[i].split(/(`[^`]+`)/g);
    for (let j = 0; j < inlineParts.length; j += 2) {
      let segment = inlineParts[j];
      if (hasLinks && segment.includes("[[")) {
        segment = segment.replace(/\[\[(.*?)\]\]/g, (_match, p1: string) => {
          const label = p1.trim();
          const target = slugifyTarget(label) || encodeURIComponent(label);
          return `[${label}](/s/${target})`;
        });
      }
      if (hasMarks && segment.includes("==")) {
        segment = segment.replace(/==([^\n=`]+?)==/g, "<mark>$1</mark>");
      }
      inlineParts[j] = segment;
    }
    parts[i] = inlineParts.join("");
  }
  return parts.join("");
}

/**
 * Recursively extracts plain text from React nodes, strings, and elements.
 */
function extractText(node: ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (!node || typeof node === "boolean") return "";
  if (Array.isArray(node)) {
    let out = "";
    for (let i = 0; i < node.length; i++) {
      out += extractText(node[i]);
    }
    return out;
  }
  if (isValidElement(node)) {
    return extractText((node.props as { children?: ReactNode }).children);
  }
  return "";
}

function hasTaskCheckbox(children: ReactNode): boolean {
  if (!children) return false;
  if (isValidElement(children)) {
    const props = children.props as Record<string, unknown>;
    if (children.type === "input" && props.type === "checkbox") {
      return true;
    }
    if (props.children) {
      return hasTaskCheckbox(props.children as ReactNode);
    }
  }
  if (Array.isArray(children)) {
    for (let i = 0; i < children.length; i++) {
      if (hasTaskCheckbox(children[i])) return true;
    }
  }
  return false;
}

/** Strips `[!ALERT]` prefix token from the first paragraph child inside a blockquote. */
function parseAlertBlockquote(children: ReactNode): {
  type: AlertType;
  content: ReactNode;
} | null {
  const childArray = React.Children.toArray(children);
  const firstIdx = childArray.findIndex((c) => !(typeof c === "string" && !c.trim()));
  if (firstIdx === -1) return null;

  const first = childArray[firstIdx];
  if (!isValidElement<{ children?: ReactNode }>(first)) return null;

  const pChildren = React.Children.toArray(first.props.children);
  const firstTextNode = pChildren[0];
  if (typeof firstTextNode !== "string") return null;

  const match = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:\r?\n|\s+)?/i.exec(firstTextNode);
  if (!match) return null;

  const alertType = match[1].toUpperCase() as AlertType;
  const remainder = firstTextNode.slice(match[0].length);
  const updatedPChildren = remainder
    ? [remainder, ...pChildren.slice(1)]
    : pChildren.slice(1);

  const nextChildren = [...childArray];
  if (updatedPChildren.length > 0) {
    nextChildren[firstIdx] = cloneElement(first, {}, ...updatedPChildren);
  } else {
    nextChildren.splice(firstIdx, 1);
  }

  return { type: alertType, content: nextChildren };
}

// ── Copy Code Button ──

function CopyCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    const ok = await copyToClipboard(code);
    if (ok) setCopied(true);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Code copied to clipboard" : "Copy code to clipboard"}
      className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors cursor-pointer px-2 py-1 rounded-md hover:bg-[var(--bg-main)] min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
      title={copied ? "Copied!" : "Copy code"}
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
          <span className="text-[var(--accent-primary)]">Copied</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

// ── Static Component Map (Hoisted to avoid re-creation on every render) ──

const STATIC_COMPONENTS: Partial<Components> = {
  // Fenced code blocks container
  pre({ children }) {
    const codeElement = isValidElement(children)
      ? children
      : Array.isArray(children)
      ? children.find(isValidElement)
      : null;
    const className = (codeElement?.props as { className?: string } | undefined)?.className || "";
    const match = /language-([\w#+.-]+)/.exec(className);
    const lang = match?.[1];
    const rawCode = extractText(children).replace(/\n$/, "");

    if (lang === "mermaid") {
      return <MermaidRenderer chart={rawCode} />;
    }

    return (
      <div className="glass-layer-2 my-4 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2 bg-[var(--bg-surface)] border-b border-[var(--border-color)] select-none">
          <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] font-extrabold">
            {lang || "code"}
          </span>
          <CopyCodeButton code={rawCode} />
        </div>
        <pre className="p-4 overflow-x-auto text-sm font-mono m-0 bg-transparent text-[var(--text-main)]">
          {React.Children.map(children, (child) =>
            isValidElement(child)
              ? cloneElement(child as ReactElement<{ isBlock?: boolean }>, { isBlock: true })
              : child
          )}
        </pre>
      </div>
    );
  },

  // Code element: block code inside pre and inline code
  code({
    className,
    children,
    isBlock,
    node,
    ...props
  }: React.ComponentPropsWithoutRef<"code"> & { node?: unknown; isBlock?: boolean }) {
    void node;
    if (isBlock) {
      return (
        <code className={`${className || ""} bg-transparent p-0 block font-mono`} {...props}>
          {children}
        </code>
      );
    }

    return (
      <code
        className="px-2 py-0.5 rounded-md bg-[var(--badge-bg)] border border-[var(--badge-border)] font-mono text-xs text-[var(--text-main)] font-semibold break-all [overflow-wrap:anywhere]"
        {...props}
      >
        {children}
      </code>
    );
  },

  // Tables
  table: ({ children }) => (
    <div className="glass-layer-2 my-4 overflow-x-auto rounded-xl">
      <table className="min-w-full text-sm border-collapse">{children}</table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-[var(--bg-surface)] border-b-2 border-[var(--border-color)]">{children}</thead>
  ),
  tbody: ({ children }) => (
    <tbody className="divide-y divide-[var(--border-color)]">{children}</tbody>
  ),
  tr: ({ children }) => (
    <tr className="hover:bg-[var(--bg-surface)]/50 transition-colors">{children}</tr>
  ),
  th: ({ children, style, align }) => (
    <th
      style={{
        ...(align && align !== "char" ? { textAlign: align } : {}),
        ...style,
      }}
      className="px-4 py-2 text-left text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)] border-r border-[var(--border-color)] last:border-r-0 whitespace-nowrap [overflow-wrap:anywhere]"
    >
      {children}
    </th>
  ),
  td: ({ children, style, align }) => (
    <td
      style={{
        ...(align && align !== "char" ? { textAlign: align } : {}),
        ...style,
      }}
      className="px-4 py-2 border-r border-[var(--border-color)] last:border-r-0 break-words [overflow-wrap:anywhere] min-w-[8rem] max-w-[20rem]"
    >
      {children}
    </td>
  ),

  // Blockquotes & GitHub Alerts
  blockquote: ({ children }) => {
    const alert = parseAlertBlockquote(children);
    if (alert) {
      const cfg = ALERT_STYLES[alert.type];
      const Icon = cfg.icon;
      return (
        <div
          role="note"
          className={`my-4 pl-4 pr-4 py-3 rounded-r-xl text-[var(--text-main)] break-words [overflow-wrap:anywhere] ${cfg.container}`}
        >
          <div className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider mb-1 ${cfg.title}`}>
            <Icon size={14} className="shrink-0" aria-hidden="true" />
            <span>{cfg.label}</span>
          </div>
          <div className="not-italic text-sm [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
            {alert.content}
          </div>
        </div>
      );
    }

    return (
      <blockquote className="my-4 pl-4 border-l-4 border-[var(--accent-indigo)] bg-[var(--badge-bg)] text-[var(--text-main)] italic rounded-r-xl py-2 pr-4 break-words [overflow-wrap:anywhere]">
        {children}
      </blockquote>
    );
  },

  // Collapsible Details / Summary
  details: ({ children, ...props }) => (
    <details
      className="glass-layer-2 my-4 rounded-xl px-4 py-2 text-sm text-[var(--text-main)]"
      {...props}
    >
      {children}
    </details>
  ),
  summary: ({ children }) => (
    <summary className="cursor-pointer font-semibold text-[var(--text-main)] py-2 select-none hover:text-[var(--accent-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded">
      {children}
    </summary>
  ),

  // Links
  a: ({ href, children }) => (
    <a
      href={href}
      target={href?.startsWith("#") ? undefined : "_blank"}
      rel={href?.startsWith("#") ? undefined : "noopener noreferrer"}
      className="text-[var(--accent-sky)] underline underline-offset-2 decoration-[var(--accent-sky)]/40 hover:decoration-[var(--accent-sky)] transition-colors font-medium break-all [overflow-wrap:anywhere]"
    >
      {children}
    </a>
  ),

  // Images
  img: ({ src, alt }) => {
    if (!src) return null;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt || ""}
        className="my-4 rounded-xl max-w-full h-auto w-auto block border border-[var(--border-color)] shadow-md"
        loading="lazy"
      />
    );
  },

  // Horizontal Rule
  hr: () => <hr className="my-4 border-t-2 border-[var(--border-color)]" />,

  // Headings
  h1: ({ children, id }) => (
    <h1 id={id} className="text-4xl font-extrabold tracking-tight text-[var(--text-main)] pb-2 border-b border-[var(--border-color)] mt-6 mb-4 break-words [overflow-wrap:anywhere]">
      {children}
    </h1>
  ),
  h2: ({ children, id }) => (
    <h2 id={id} className="text-xl font-bold tracking-tight text-[var(--text-main)] pb-2 border-b border-[var(--border-color)]/60 mt-6 mb-2 break-words [overflow-wrap:anywhere]">
      {children}
    </h2>
  ),
  h3: ({ children, id }) => (
    <h3 id={id} className="text-xl font-bold text-[var(--accent-indigo)] mt-4 mb-2 break-words [overflow-wrap:anywhere]">
      {children}
    </h3>
  ),
  h4: ({ children, id }) => (
    <h4 id={id} className="text-sm font-bold text-[var(--text-main)] mt-4 mb-2 break-words [overflow-wrap:anywhere]">
      {children}
    </h4>
  ),
  h5: ({ children, id }) => (
    <h5 id={id} className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)] mt-4 mb-2 break-words [overflow-wrap:anywhere]">
      {children}
    </h5>
  ),
  h6: ({ children, id }) => (
    <h6 id={id} className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mt-2 mb-2 break-words [overflow-wrap:anywhere]">
      {children}
    </h6>
  ),

  // Lists
  ul: ({ children }) => (
    <ul className="my-2 pl-5 space-y-1 list-disc marker:text-[var(--accent-primary)]">{children}</ul>
  ),
  ol: ({ children, start }) => (
    <ol start={start} className="my-2 pl-5 space-y-1 list-decimal marker:text-[var(--text-muted)] marker:font-bold">
      {children}
    </ol>
  ),
  li({ className, children, node, ...props }: React.ComponentPropsWithoutRef<"li"> & { node?: { position?: { start?: { line?: number } } } }) {
    const isTask = className?.includes("task-list-item") || hasTaskCheckbox(children);
    const liLine = node?.position?.start?.line;

    if (isTask) {
      return (
        <TaskLineContext.Provider value={liLine}>
          <li
            className="my-1 list-none ml-0 pl-0 flex items-start gap-2 min-w-0 min-h-11 sm:min-h-7 break-words [overflow-wrap:anywhere] [&>p]:min-w-0 [&>p]:flex-1 [&>p]:break-words py-1 sm:py-0"
            {...props}
          >
            {children}
          </li>
        </TaskLineContext.Provider>
      );
    }
    return (
      <li className="my-0.5 pl-1 break-words [overflow-wrap:anywhere]" {...props}>
        {children}
      </li>
    );
  },

  // Paragraphs
  p({ children, node, ...props }: React.ComponentPropsWithoutRef<"p"> & { node?: unknown }) {
    void node;
    const singleChild = isValidElement(children)
      ? children
      : Array.isArray(children) && children.length === 1 && isValidElement(children[0])
      ? children[0]
      : null;
    if (singleChild && (singleChild.type === "img" || (singleChild as { type?: unknown }).type === "div")) {
      return <>{children}</>;
    }
    return (
      <p className="my-2 leading-relaxed break-words [overflow-wrap:anywhere]" {...props}>
        {children}
      </p>
    );
  },

  // Inline Formatting
  strong: ({ children }) => (
    <strong className="font-extrabold text-[var(--accent-indigo)]">{children}</strong>
  ),
  em: ({ children }) => (
    <em className="italic font-semibold">{children}</em>
  ),
  del: ({ children }) => (
    <del className="line-through text-[var(--text-muted)]">{children}</del>
  ),
  mark: ({ children }) => (
    <mark className="px-1 py-0.5 rounded bg-[var(--mark-bg)] text-[var(--text-main)]">{children}</mark>
  ),
};

function TaskCheckboxInput({
  checked,
  id,
  fallbackLine,
  onToggleTask,
  ...props
}: React.ComponentPropsWithoutRef<"input"> & {
  fallbackLine?: number;
  onToggleTask?: (lineIndex: number, checked: boolean) => void;
}) {
  const liLine = useContext(TaskLineContext);
  const resolvedLine = liLine ?? fallbackLine;

  return (
    <input
      type="checkbox"
      checked={Boolean(checked)}
      disabled={!onToggleTask || resolvedLine === undefined}
      onChange={(e) => {
        if (onToggleTask && resolvedLine !== undefined) {
          onToggleTask(resolvedLine - 1, e.target.checked);
        }
      }}
      id={id}
      aria-label="Toggle task checklist item"
      className={`rounded accent-[var(--accent-primary)] mr-2 mt-1 align-middle w-4 h-4 shrink-0 ${
        onToggleTask && resolvedLine !== undefined ? "cursor-pointer" : ""
      }`}
      {...props}
    />
  );
}

// ── MarkdownRenderer Component ──

/**
 * Full-featured Markdown renderer supporting:
 * - CommonMark + GitHub Flavored Markdown (tables with alignment, nested/interactive task lists, strikethrough, autolinks, footnotes)
 * - GitHub Alert callouts (> [!NOTE], > [!TIP], > [!IMPORTANT], > [!WARNING], > [!CAUTION])
 * - LaTeX math expressions ($inline$ and $$block$$ via KaTeX)
 * - Extended ==highlight== & sanitized safe HTML (<details>, <summary>, <kbd>, <sub>, <sup>, <mark>)
 * - Syntax-highlighted fenced code blocks + Mermaid diagrams
 * - Heading anchor IDs (`rehype-slug`) & bidirectional links (`[[slug]]`)
 */
export const MarkdownRenderer = React.memo(function MarkdownRenderer({
  content,
  onToggleTask,
}: MarkdownRendererProps) {
  const safeContent = typeof content === "string" ? content : "";
  const isEmpty = !safeContent.trim();

  const parsedContent = useMemo(
    () => (isEmpty ? "" : preprocessExtendedMarkdown(safeContent)),
    [safeContent, isEmpty]
  );

  const components = useMemo<Components>(
    () => ({
      ...STATIC_COMPONENTS,
      input({ type, checked, disabled, id, node, ...props }) {
        if (type === "checkbox") {
          return (
            <TaskCheckboxInput
              checked={checked}
              disabled={disabled}
              id={id}
              fallbackLine={node?.position?.start?.line}
              onToggleTask={onToggleTask}
              {...props}
            />
          );
        }
        return <input type={type} checked={checked} disabled={disabled} id={id} {...props} />;
      },
    }),
    [onToggleTask]
  );

  if (isEmpty) {
    return (
      <div className="h-full flex items-center justify-center text-xs font-mono text-[var(--text-muted)] italic select-none">
        Empty notes preview. Start typing in Write mode…
      </div>
    );
  }

  return (
    <div className="max-w-full min-w-0 break-words [overflow-wrap:anywhere] text-sm text-[var(--text-main)] select-text markdown-body">
      <ReactMarkdown
        remarkPlugins={REMARK_PLUGINS}
        rehypePlugins={REHYPE_PLUGINS}
        components={components}
      >
        {parsedContent}
      </ReactMarkdown>
    </div>
  );
});
