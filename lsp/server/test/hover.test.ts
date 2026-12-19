import { assert, describe, it, expect } from 'vitest';
import { MarkupContent, MarkupKind } from 'vscode-languageserver/node';
import { parseText, createMockDocument } from './setup.js';
import { getHoverInfo } from '../src/hover.js';

describe('Hover', () => {
  function getHover(content: string, line: number, character: number) {
    const tree = parseText(content);
    const document = createMockDocument(content);
    return getHoverInfo(tree, document, { line, character });
  }

  function getHoverValue(content: string, line: number, character: number) {
    const contents = getHover(content, line, character)?.contents;
    assert(MarkupContent.is(contents));
    expect(contents.kind).toBe(MarkupKind.Markdown);
    return contents.value;
  }

  describe('HTML tags', () => {
    it('provides hover for known HTML tag', () => {
      const value = getHoverValue('<div>content</div>', 0, 1);
      expect(value).toContain('div');
      expect(value).toContain('HTML Element');
    });

    it('provides hover for tag with description', () => {
      const value = getHoverValue('<p>paragraph</p>', 0, 1);
      expect(value).toContain('Paragraph');
    });

    it('provides hover for unknown tag', () => {
      const value = getHoverValue(
        '<custom-element>content</custom-element>',
        0,
        1,
      );
      expect(value).toContain('HTML Element');
    });

    it('provides hover for closing tag', () => {
      const value = getHoverValue('<div>content</div>', 0, 14);
      expect(value).toContain('div');
    });
  });

  describe('HTML attributes', () => {
    it('provides hover for known attribute', () => {
      const value = getHoverValue('<div class="container">content</div>', 0, 6);
      expect(value).toContain('class');
      expect(value).toContain('HTML Attribute');
    });

    it('provides hover for id attribute', () => {
      const value = getHoverValue('<div id="main">content</div>', 0, 6);
      expect(value).toContain('Unique identifier');
    });

    it('provides hover for unknown attribute', () => {
      const value = getHoverValue(
        '<div custom-attr="value">content</div>',
        0,
        6,
      );
      expect(value).toContain('HTML Attribute');
    });
  });

  describe('Mustache interpolation', () => {
    it('provides hover for mustache variable', () => {
      // Position 2-6 is the identifier "name" in {{name}}
      const value = getHoverValue('{{name}}', 0, 3);
      expect(value).toContain('name');
      expect(value).toContain('Mustache Variable');
    });

    it('provides hover for dotted path variable', () => {
      // Position 2 is the start of the identifier
      const value = getHoverValue('{{user.name}}', 0, 3);
      expect(value).toContain('Mustache Variable');
    });
  });

  describe('Mustache sections', () => {
    it('provides hover for section tag name', () => {
      // Position 3-8 is "items" in {{#items}}
      const value = getHoverValue('{{#items}}content{{/items}}', 0, 4);
      expect(value).toContain('items');
      expect(value).toContain('Mustache Variable');
    });

    it('provides hover for inverted section tag name', () => {
      // Position 3-8 is "empty" in {{^empty}}
      const value = getHoverValue('{{^empty}}content{{/empty}}', 0, 4);
      expect(value).toContain('empty');
    });
  });

  describe('Mustache special constructs', () => {
    it('provides hover for triple mustache variable', () => {
      // Position 3-10 is "rawHtml" in {{{rawHtml}}}
      const value = getHoverValue('{{{rawHtml}}}', 0, 4);
      expect(value).toContain('rawHtml');
      expect(value).toContain('Mustache Variable');
    });

    it('returns null inside a Mustache comment', () => {
      const hover = getHover('{{! this is a comment }}', 0, 5);
      expect(hover).toBeNull();
    });

    it('returns null inside a partial name', () => {
      const hover = getHover('{{> header}}', 0, 5);
      expect(hover).toBeNull();
    });
  });

  describe('hover ranges', () => {
    it('returns correct range for hovered element', () => {
      const hover = getHover('<div>content</div>', 0, 1);
      expect(hover?.range).toBeDefined();
      expect(hover?.range?.start.line).toBe(0);
      expect(hover?.range?.start.character).toBe(1);
    });
  });

  describe('edge cases', () => {
    it('returns null for whitespace', () => {
      const hover = getHover('<div>  </div>', 0, 6);
      expect(hover).toBeNull();
    });

    it('returns null for plain text', () => {
      const hover = getHover('<div>plain text</div>', 0, 7);
      expect(hover).toBeNull();
    });

    it('handles multi-line documents', () => {
      const content = `<div>
  {{name}}
</div>`;
      const hover = getHover(content, 1, 4);
      expect(hover).not.toBeNull();
    });
  });
});
