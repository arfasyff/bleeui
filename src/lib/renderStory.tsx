import React from 'react';

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--theme-ink,#18181B)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Lightweight, safe mini-blog renderer for product stories.
 * Supports:
 *   ## Heading / ### Subheading
 *   - Bullet item / • Bullet item
 *   **Bold text**
 *   Blank-line separated paragraphs
 */
export const ProductStoryContent: React.FC<{ content: string; className?: string }> = ({
  content,
  className = '',
}) => {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let bulletBuffer: string[] = [];
  let keyIdx = 0;

  const flushBullets = () => {
    if (bulletBuffer.length === 0) return;
    blocks.push(
      <ul key={`ul-${keyIdx++}`} className="list-disc pl-4 space-y-1 text-[12.5px] text-[#52525B] leading-relaxed">
        {bulletBuffer.map((item, i) => (
          <li key={i}>{renderInlineBold(item)}</li>
        ))}
      </ul>
    );
    bulletBuffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushBullets();
      continue;
    }

    if (line.startsWith('### ')) {
      flushBullets();
      blocks.push(
        <h4
          key={`h4-${keyIdx++}`}
          className="font-display text-[13px] font-bold text-[#18181B] pt-1.5"
        >
          {renderInlineBold(line.slice(4))}
        </h4>
      );
      continue;
    }

    if (line.startsWith('## ')) {
      flushBullets();
      blocks.push(
        <h3
          key={`h3-${keyIdx++}`}
          className="font-display text-[14px] font-bold text-[#18181B] pt-2"
        >
          {renderInlineBold(line.slice(3))}
        </h3>
      );
      continue;
    }

    if (line.startsWith('- ') || line.startsWith('• ') || line.startsWith('* ')) {
      bulletBuffer.push(line.slice(2).trim());
      continue;
    }

    flushBullets();
    blocks.push(
      <p key={`p-${keyIdx++}`} className="text-[12.5px] text-[#52525B] leading-relaxed">
        {renderInlineBold(line)}
      </p>
    );
  }
  flushBullets();

  if (blocks.length === 0) return null;

  return <div className={`space-y-2 ${className}`}>{blocks}</div>;
};
