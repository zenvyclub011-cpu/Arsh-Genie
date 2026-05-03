import DOMPurify from "dompurify";

/** Safely render a subset of bold markdown (**foo**) to HTML.
 *  Sanitised with DOMPurify to prevent XSS from AI-generated content.
 *  Allowed tags: <strong>. Everything else is stripped. */
export const renderBold = (text) => {
  if (!text) return "";
  const withBold = String(text).replace(
    /\*\*(.+?)\*\*/g,
    "<strong class='text-zinc-950'>$1</strong>",
  );
  return DOMPurify.sanitize(withBold, {
    ALLOWED_TAGS: ["strong"],
    ALLOWED_ATTR: ["class"],
  });
};
