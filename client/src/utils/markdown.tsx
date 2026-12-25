import React from 'react';

const renderInline = (text: string): React.ReactNode[] => {
  const tokens: React.ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={key++}
          className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-accent dark:bg-slate-800"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-semibold text-slate-900 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        const safeHref = href.startsWith('http://') || href.startsWith('https://') ? href : '#';
        tokens.push(
          <a
            key={key++}
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent underline underline-offset-2 hover:opacity-80"
          >
            {label}
          </a>
        );
      } else {
        tokens.push(token);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
};

export const MarkdownPreview: React.FC<{ content: string }> = ({ content }) => {
  if (!content.trim()) {
    return (
      <p className="text-sm italic text-slate-400 dark:text-slate-500">
        Nothing written yet. Switch to Edit or start typing Markdown...
      </p>
    );
  }

  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code blocks
    if (line.trim().startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      elements.push(
        <pre
          key={`code-${i}`}
          className="my-3 overflow-x-auto rounded-xl border border-slate-200 bg-slate-900 p-3.5 font-mono text-xs text-slate-100 dark:border-slate-700"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      i += 1;
      continue;
    }

    if (line.startsWith('### ')) {
      elements.push(
        <h3
          key={`h3-${i}`}
          className="mt-4 mb-1.5 text-base font-semibold text-slate-900 dark:text-white"
        >
          {renderInline(line.slice(4))}
        </h3>
      );
      i += 1;
      continue;
    }

    if (line.startsWith('## ')) {
      elements.push(
        <h2
          key={`h2-${i}`}
          className="mt-5 mb-2 text-lg font-semibold text-slate-900 dark:text-white"
        >
          {renderInline(line.slice(3))}
        </h2>
      );
      i += 1;
      continue;
    }

    if (line.startsWith('# ')) {
      elements.push(
        <h1
          key={`h1-${i}`}
          className="mt-4 mb-2.5 text-xl font-bold text-slate-900 dark:text-white"
        >
          {renderInline(line.slice(2))}
        </h1>
      );
      i += 1;
      continue;
    }

    if (line.startsWith('> ')) {
      elements.push(
        <blockquote
          key={`quote-${i}`}
          className="my-2 border-l-2 border-accent pl-3 text-sm italic text-slate-600 dark:text-slate-300"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
      i += 1;
      continue;
    }

    if (/^[-*] \[[ xX]\] /.test(line)) {
      const checked = line[3].toLowerCase() === 'x';
      elements.push(
        <div key={`chk-${i}`} className="my-1 flex items-center gap-2 text-sm">
          <span
            className={`inline-flex h-4 w-4 items-center justify-center rounded border text-[10px] ${
              checked
                ? 'border-accent bg-accent text-white'
                : 'border-slate-300 dark:border-slate-600'
            }`}
          >
            {checked ? '✓' : ''}
          </span>
          <span
            className={
              checked ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-200'
            }
          >
            {renderInline(line.slice(6))}
          </span>
        </div>
      );
      i += 1;
      continue;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      const listItems: React.ReactNode[] = [];
      while (i < lines.length && (lines[i].startsWith('- ') || lines[i].startsWith('* '))) {
        listItems.push(
          <li key={`li-${i}`} className="text-sm text-slate-700 dark:text-slate-200">
            {renderInline(lines[i].slice(2))}
          </li>
        );
        i += 1;
      }
      elements.push(
        <ul key={`ul-${i}`} className="my-2 list-disc space-y-1 pl-5">
          {listItems}
        </ul>
      );
      continue;
    }

    if (!line.trim()) {
      elements.push(<div key={`sp-${i}`} className="h-2" />);
      i += 1;
      continue;
    }

    elements.push(
      <p
        key={`p-${i}`}
        className="my-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200"
      >
        {renderInline(line)}
      </p>
    );
    i += 1;
  }

  return <div className="space-y-0.5">{elements}</div>;
};
