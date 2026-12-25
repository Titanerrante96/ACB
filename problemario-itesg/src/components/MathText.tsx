import { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
}

type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'math-inline'; value: string };

function tokenizeInline(input: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const regex = /(\$(?:\\.|[^$\\])+\$|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: input.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('$') && raw.endsWith('$')) {
      tokens.push({ type: 'math-inline', value: raw.slice(1, -1) });
    } else if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'bold', value: raw.slice(2, -2) });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    tokens.push({ type: 'text', value: input.slice(lastIndex) });
  }
  return tokens;
}

function renderKatex(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
    });
  } catch {
    return tex;
  }
}

function InlineLine({ text }: { text: string }) {
  const tokens = useMemo(() => tokenizeInline(text), [text]);
  return (
    <>
      {tokens.map((tok, idx) => {
        if (tok.type === 'math-inline') {
          return (
            <span
              key={idx}
              dangerouslySetInnerHTML={{
                __html: renderKatex(tok.value, false),
              }}
            />
          );
        }
        if (tok.type === 'bold') {
          return (
            <strong key={idx} className="font-semibold">
              {tok.value}
            </strong>
          );
        }
        return <span key={idx}>{tok.value}</span>;
      })}
    </>
  );
}

/**
 * Renderiza texto en Markdown ligero (párrafos, listas con guion y negritas)
 * combinado con fórmulas LaTeX en línea ($...$) y en bloque ($$...$$) usando KaTeX.
 */
export function MathText({ text, className = '' }: MathTextProps) {
  const blocks = useMemo(() => {
    const result: Array<{ type: 'block-math' | 'text'; value: string }> = [];
    const regex = /\$\$([\s\S]+?)\$\$/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        result.push({
          type: 'text',
          value: text.slice(lastIndex, match.index),
        });
      }
      result.push({ type: 'block-math', value: match[1].trim() });
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      result.push({ type: 'text', value: text.slice(lastIndex) });
    }
    return result;
  }, [text]);

  return (
    <div className={`space-y-2 leading-relaxed ${className}`}>
      {blocks.map((block, bIdx) => {
        if (block.type === 'block-math') {
          return (
            <div
              key={bIdx}
              className="overflow-x-auto py-1"
              dangerouslySetInnerHTML={{
                __html: renderKatex(block.value, true),
              }}
            />
          );
        }

        const paragraphs = block.value
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);

        return (
          <div key={bIdx} className="space-y-2">
            {paragraphs.map((para, pIdx) => {
              const lines = para.split('\n').map((l) => l.trim()).filter(Boolean);
              const isBulletList = lines.every((l) => l.startsWith('- '));
              if (isBulletList) {
                return (
                  <ul key={pIdx} className="list-disc pl-5 space-y-1">
                    {lines.map((line, lIdx) => (
                      <li key={lIdx}>
                        <InlineLine text={line.slice(2)} />
                      </li>
                    ))}
                  </ul>
                );
              }
              return (
                <p key={pIdx} className="m-0">
                  {lines.map((line, lIdx) => (
                    <span key={lIdx}>
                      {lIdx > 0 && <br />}
                      <InlineLine text={line} />
                    </span>
                  ))}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
