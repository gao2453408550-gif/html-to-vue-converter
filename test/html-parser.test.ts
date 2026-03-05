import { describe, it, expect } from 'vitest';
import { HTMLParser } from '../src/parser';

describe('HTMLParser', () => {
  const parser = new HTMLParser();

  describe('parse', () => {
    it('should parse basic HTML structure', () => {
      const html = `
        <!DOCTYPE html>
        <html>
          <head>
            <title>Test Page</title>
          </head>
          <body>
            <div class="container">
              <h1>Hello World</h1>
            </div>
          </body>
        </html>
      `;
      
      const result = parser.parse(html);
      
      expect(result.title).toBe('Test Page');
      expect(result.body).toContain('Hello World');
    });

    it('should extract inline styles', () => {
      const html = `
        <html>
          <head>
            <style>
              .container { padding: 20px; }
            </style>
          </head>
          <body></body>
        </html>
      `;
      
      const result = parser.parse(html);
      
      expect(result.styles).toHaveLength(1);
      expect(result.styles[0].content).toContain('padding: 20px');
    });

    it('should extract scripts', () => {
      const html = `
        <html>
          <head>
            <script>
              console.log('test');
            </script>
          </head>
          <body></body>
        </html>
      `;
      
      const result = parser.parse(html);
      
      expect(result.scripts).toHaveLength(1);
      expect(result.scripts[0].content).toContain("console.log('test')");
    });

    it('should extract meta tags', () => {
      const html = `
        <html>
          <head>
            <meta charset="UTF-8">
            <meta name="description" content="Test page">
          </head>
          <body></body>
        </html>
      `;
      
      const result = parser.parse(html);
      
      expect(result.meta).toHaveLength(2);
      expect(result.meta[0].charset).toBe('UTF-8');
      expect(result.meta[1].name).toBe('description');
    });

    it('should extract link tags', () => {
      const html = `
        <html>
          <head>
            <link rel="stylesheet" href="style.css">
          </head>
          <body></body>
        </html>
      `;
      
      const result = parser.parse(html);
      
      expect(result.links).toHaveLength(1);
      expect(result.links[0].rel).toBe('stylesheet');
      expect(result.links[0].href).toBe('style.css');
    });
  });

  describe('extractIds', () => {
    it('should extract all element IDs', () => {
      const html = `
        <div id="main">
          <span id="label">Test</span>
          <input id="username">
        </div>
      `;
      
      const ids = parser.extractIds(html);
      
      expect(ids).toEqual(['main', 'label', 'username']);
    });
  });

  describe('extractClasses', () => {
    it('should extract all class names', () => {
      const html = `
        <div class="container main">
          <span class="label">Test</span>
          <p class="text">Hello</p>
        </div>
      `;
      
      const classes = parser.extractClasses(html);
      
      expect(classes).toContain('container');
      expect(classes).toContain('main');
      expect(classes).toContain('label');
      expect(classes).toContain('text');
    });
  });

  describe('extractInlineEventHandlers', () => {
    it('should extract inline event handlers', () => {
      const html = `
        <button onclick="handleClick()">Click</button>
        <input onchange="handleChange()">
      `;
      
      const handlers = parser.extractInlineEventHandlers(html);
      
      expect(handlers).toHaveLength(2);
      expect(handlers[0].event).toBe('click');
      expect(handlers[0].handler).toBe('handleClick()');
    });
  });

  describe('extractFormElements', () => {
    it('should extract form elements', () => {
      const html = `
        <form>
          <input type="text" name="username" placeholder="Username">
          <input type="password" name="password">
          <select name="country">
            <option value="us">US</option>
          </select>
          <button type="submit">Submit</button>
        </form>
      `;
      
      const forms = parser.extractFormElements(html);
      
      expect(forms).toHaveLength(5);
      expect(forms[0].tagName).toBe('input');
      expect(forms[0].type).toBe('text');
      expect(forms[0].name).toBe('username');
    });
  });
});
