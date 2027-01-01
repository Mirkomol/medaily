import type { JSONContent } from "@tiptap/core";
import { renderToReactElement } from "@tiptap/static-renderer/pm/react";
import { mediaKeyOf, mediaSrcSet } from "@/modules/media/url";
import { CodeBlock } from "./code-block";
import { postExtensions } from "./extensions";

/** Saqlangan hujjatni HTML'ga aylantiradi. Brauzerga muharrir kodi ketmaydi. */
export function PostBody({
  content,
  copyLabels,
}: {
  content: JSONContent;
  copyLabels: { copy: string; copied: string };
}) {
  return (
    <div className="prose">
      {renderToReactElement({
        content,
        extensions: postExtensions,
        options: {
          nodeMapping: {
            codeBlock: ({ node, children }) => (
              <CodeBlock language={node.attrs.language} labels={copyLabels}>
                {children}
              </CodeBlock>
            ),
            image: ({ node }) => {
              const { src, alt, width, height } = node.attrs;
              const key = mediaKeyOf(src);
              if (!key) return null;
              return (
                // biome-ignore lint/performance/noImgElement: ölchamlar yuklash paytida tayyorlangan
                <img
                  src={src}
                  srcSet={mediaSrcSet(key, width ?? 0)}
                  sizes="(min-width: 728px) 680px, 100vw"
                  alt={alt ?? ""}
                  width={width ?? undefined}
                  height={height ?? undefined}
                  loading="lazy"
                />
              );
            },
          },
        },
      })}
    </div>
  );
}
