import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div
      className={cn(
        "prose prose-notebook max-w-[68ch] text-[16px] leading-[1.7] prose-p:my-3 prose-headings:text-ink prose-pre:my-4 prose-table:my-4 prose-th:font-semibold",
        className
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}
