/**
 * CSS to SCSS Converter
 * 
 * Converts plain CSS to SCSS format with nested selectors, variables, and mixins
 */

/**
 * CSS AST Node types
 */
interface CSSNode {
  type: 'rule' | 'atrule' | 'declaration' | 'comment';
  selector?: string;
  property?: string;
  value?: string;
  name?: string;
  params?: string;
  children?: CSSNode[];
  nested?: CSSNode[];
}

/**
 * Parsed CSS structure
 */
interface ParsedCSS {
  rules: Map<string, CSSNode[]>;
  variables: Map<string, string>;
  mediaQueries: CSSNode[];
  keyframes: CSSNode[];
  comments: string[];
}

/**
 * Conversion options
 */
export interface CSSToSCSSOptions {
  /** Enable variable extraction for repeated values */
  extractVariables?: boolean;
  /** Minimum occurrences to extract as variable */
  variableThreshold?: number;
  /** Enable nesting */
  enableNesting?: boolean;
  /** Preserve comments */
  preserveComments?: boolean;
  /** Sort properties alphabetically */
  sortProperties?: boolean;
  /** Indent style (2 spaces, 4 spaces, or tab) */
  indentStyle?: '2spaces' | '4spaces' | 'tab';
  /** Convert colors to variables */
  extractColors?: boolean;
  /** Convert spacing values to variables */
  extractSpacing?: boolean;
}

/**
 * SCSS Variable
 */
export interface SCSSVariable {
  name: string;
  value: string;
}

/**
 * SCSS Conversion Result
 */
export interface SCSSConversionResult {
  scss: string;
  variables: SCSSVariable[];
}

/**
 * CSS to SCSS Converter Class
 */
export class CSSToSCSSConverter {
  private options: Required<CSSToSCSSOptions>;
  private extractedVariables: Map<string, { value: string; count: number }>;
  private colorMap: Map<string, string>;
  private spacingMap: Map<string, string>;

  constructor(options: CSSToSCSSOptions = {}) {
    this.options = {
      extractVariables: true,
      variableThreshold: 3,
      enableNesting: true,
      preserveComments: true,
      sortProperties: false,
      indentStyle: '2spaces',
      extractColors: true,
      extractSpacing: true,
      ...options,
    };
    this.extractedVariables = new Map();
    this.colorMap = new Map();
    this.spacingMap = new Map();
  }

  /**
   * Convert CSS string to SCSS
   */
  convert(css: string): SCSSConversionResult {
    // Reset state
    this.extractedVariables.clear();
    this.colorMap.clear();
    this.spacingMap.clear();

    // Clean and normalize CSS
    const normalizedCSS = this.normalizeCSS(css);

    // Parse CSS
    const parsed = this.parseCSS(normalizedCSS);

    // Extract variables if enabled
    if (this.options.extractVariables) {
      this.extractVariableCandidates(parsed);
    }

    // Generate SCSS
    let scss = this.generateSCSS(parsed);

    // Prepend variables
    const variablesSection = this.generateVariablesSection();
    if (variablesSection) {
      scss = variablesSection + '\n\n' + scss;
    }

    // Collect extracted variables
    const variables: SCSSVariable[] = [];
    this.extractedVariables.forEach((data, name) => {
      variables.push({ name, value: data.value });
    });

    return {
      scss: scss.trim(),
      variables,
    };
  }

  /**
   * Normalize CSS string
   */
  private normalizeCSS(css: string): string {
    return css
      // Remove BOM
      .replace(/^\uFEFF/, '')
      // Normalize newlines
      .replace(/\r\n/g, '\n')
      // Remove multiple spaces
      .replace(/[ \t]+/g, ' ')
      // Remove empty lines
      .replace(/\n\s*\n/g, '\n')
      .trim();
  }

  /**
   * Parse CSS into structured format
   */
  private parseCSS(css: string): ParsedCSS {
    const result: ParsedCSS = {
      rules: new Map(),
      variables: new Map(),
      mediaQueries: [],
      keyframes: [],
      comments: [],
    };

    // Remove and store comments
    if (this.options.preserveComments) {
      css = css.replace(/\/\*[\s\S]*?\*\//g, (match) => {
        result.comments.push(match);
        return '';
      });
    }

    // Parse CSS rules
    const ruleRegex = /([^{}]+)\{([^{}]*)\}/g;
    let match;

    while ((match = ruleRegex.exec(css)) !== null) {
      const selector = match[1].trim();
      const declarations = match[2].trim();

      if (selector.startsWith('@media')) {
        result.mediaQueries.push({
          type: 'atrule',
          name: 'media',
          params: selector.replace('@media', '').trim(),
          children: this.parseDeclarations(declarations),
        });
      } else if (selector.startsWith('@keyframes') || selector.startsWith('@-webkit-keyframes')) {
        result.keyframes.push({
          type: 'atrule',
          name: 'keyframes',
          params: selector.replace(/@(-webkit-)?keyframes/, '').trim(),
          children: this.parseKeyframes(declarations),
        });
      } else if (selector.startsWith('@')) {
        // Other at-rules
        result.mediaQueries.push({
          type: 'atrule',
          name: selector.split(' ')[0].replace('@', ''),
          params: selector.split(' ').slice(1).join(' ').trim(),
          children: this.parseDeclarations(declarations),
        });
      } else {
        // Regular rules
        if (!result.rules.has(selector)) {
          result.rules.set(selector, []);
        }
        result.rules.get(selector)!.push({
          type: 'rule',
          selector,
          children: this.parseDeclarations(declarations),
        });
      }
    }

    return result;
  }

  /**
   * Parse declarations from rule content
   */
  private parseDeclarations(content: string): CSSNode[] {
    const declarations: CSSNode[] = [];
    const parts = content.split(';').filter(p => p.trim());

    for (const part of parts) {
      const colonIndex = part.indexOf(':');
      if (colonIndex > 0) {
        const property = part.substring(0, colonIndex).trim();
        const value = part.substring(colonIndex + 1).trim();
        declarations.push({
          type: 'declaration',
          property,
          value,
        });
      }
    }

    return this.options.sortProperties 
      ? declarations.sort((a, b) => (a.property || '').localeCompare(b.property || ''))
      : declarations;
  }

  /**
   * Parse keyframe content
   */
  private parseKeyframes(content: string): CSSNode[] {
    const keyframes: CSSNode[] = [];
    const keyframeRegex = /(\d+%|from|to)\s*\{([^}]*)\}/g;
    let match;

    while ((match = keyframeRegex.exec(content)) !== null) {
      keyframes.push({
        type: 'rule',
        selector: match[1].trim(),
        children: this.parseDeclarations(match[2]),
      });
    }

    return keyframes;
  }

  /**
   * Extract variable candidates from parsed CSS
   */
  private extractVariableCandidates(parsed: ParsedCSS): void {
    const valueCounts = new Map<string, number>();

    // Count all property values
    parsed.rules.forEach((rules) => {
      rules.forEach((rule) => {
        rule.children?.forEach((child) => {
          if (child.type === 'declaration' && child.value) {
            const value = child.value.trim();
            valueCounts.set(value, (valueCounts.get(value) || 0) + 1);

            // Track colors
            if (this.options.extractColors && this.isColor(value)) {
              this.trackColor(value);
            }

            // Track spacing
            if (this.options.extractSpacing && this.isSpacing(value)) {
              this.trackSpacing(value);
            }
          }
        });
      });
    });

    // Extract values that appear frequently
    valueCounts.forEach((count, value) => {
      if (count >= this.options.variableThreshold && this.isWorthExtracting(value)) {
        const varName = this.generateVariableName(value);
        this.extractedVariables.set(varName, { value, count });
      }
    });
  }

  /**
   * Check if value is a color
   */
  private isColor(value: string): boolean {
    // Hex colors
    if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(value)) {
      return true;
    }
    // RGB/RGBA
    if (/^rgba?\s*\(/.test(value)) {
      return true;
    }
    // HSL/HSLA
    if (/^hsla?\s*\(/.test(value)) {
      return true;
    }
    // Named colors (basic check)
    const namedColors = ['red', 'blue', 'green', 'white', 'black', 'gray', 'yellow', 'orange', 'purple', 'pink', 'brown', 'cyan', 'magenta'];
    return namedColors.includes(value.toLowerCase());
  }

  /**
   * Track color for variable extraction
   */
  private trackColor(value: string): void {
    if (!this.colorMap.has(value)) {
      const colorName = this.generateColorName(value);
      this.colorMap.set(value, colorName);
    }
  }

  /**
   * Generate color variable name
   */
  private generateColorName(value: string): string {
    // Try to extract meaningful name from value
    if (value.startsWith('#')) {
      return `color-${value.slice(1)}`;
    }
    if (value.startsWith('rgb')) {
      const match = value.match(/\d+/g);
      if (match) {
        return `color-${match.join('-')}`;
      }
    }
    return `color-${this.sanitizeName(value)}`;
  }

  /**
   * Check if value is a spacing value
   */
  private isSpacing(value: string): boolean {
    // Pixel values
    if (/^\d+px$/.test(value)) return true;
    // Rem values
    if (/^\d+\.?\d*rem$/.test(value)) return true;
    // Em values
    if (/^\d+\.?\d*em$/.test(value)) return true;
    // Percentage
    if (/^\d+%$/.test(value)) return true;
    return false;
  }

  /**
   * Track spacing for variable extraction
   */
  private trackSpacing(value: string): void {
    if (!this.spacingMap.has(value)) {
      const spacingName = this.generateSpacingName(value);
      this.spacingMap.set(value, spacingName);
    }
  }

  /**
   * Generate spacing variable name
   */
  private generateSpacingName(value: string): string {
    if (value.endsWith('px')) {
      return `spacing-${value.replace('px', '')}`;
    }
    if (value.endsWith('rem')) {
      return `spacing-${value.replace('rem', '')}rem`;
    }
    if (value.endsWith('em')) {
      return `spacing-${value.replace('em', '')}em`;
    }
    return `spacing-${this.sanitizeName(value)}`;
  }

  /**
   * Check if value is worth extracting as variable
   */
  private isWorthExtracting(value: string): boolean {
    // Skip very short values
    if (value.length < 3) return false;
    // Skip inherit, initial, none, auto
    if (['inherit', 'initial', 'none', 'auto', 'normal', 'transparent'].includes(value)) {
      return false;
    }
    return true;
  }

  /**
   * Generate variable name from value
   */
  private generateVariableName(value: string): string {
    // Check if it's a color
    if (this.isColor(value)) {
      return this.colorMap.get(value) || this.generateColorName(value);
    }
    // Check if it's spacing
    if (this.isSpacing(value)) {
      return this.spacingMap.get(value) || this.generateSpacingName(value);
    }
    // Generic name
    return `value-${this.sanitizeName(value)}`;
  }

  /**
   * Sanitize string for use in variable name
   */
  private sanitizeName(str: string): string {
    return str
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 20);
  }

  /**
   * Generate SCSS from parsed CSS
   */
  private generateSCSS(parsed: ParsedCSS): string {
    const lines: string[] = [];
    const indent = this.getIndent();

    // Generate regular rules with nesting
    if (this.options.enableNesting) {
      const nestedRules = this.buildNestedStructure(parsed.rules);
      this.renderNestedRules(nestedRules, lines, indent, 0);
    } else {
      parsed.rules.forEach((rules, _selector) => {
        rules.forEach((rule) => {
          lines.push(this.renderRule(rule, indent, 0));
        });
      });
    }

    // Generate media queries
    if (parsed.mediaQueries.length > 0) {
      lines.push('');
      parsed.mediaQueries.forEach((mq) => {
        lines.push(this.renderMediaQuery(mq, indent));
      });
    }

    // Generate keyframes
    if (parsed.keyframes.length > 0) {
      lines.push('');
      parsed.keyframes.forEach((kf) => {
        lines.push(this.renderKeyframe(kf, indent));
      });
    }

    return lines.join('\n');
  }

  /**
   * Build nested rule structure
   */
  private buildNestedStructure(rules: Map<string, CSSNode[]>): Map<string, CSSNode> {
    const nested = new Map<string, CSSNode>();

    rules.forEach((ruleList, selector) => {
      ruleList.forEach((rule) => {
        // Check for potential nesting
        const parts = selector.split(/\s+/);
        
        if (parts.length > 1) {
          const parent = parts[0];
          const rest = parts.slice(1).join(' ');

          // Check if parent exists
          let parentNode = nested.get(parent);
          
          if (!parentNode) {
            parentNode = {
              type: 'rule',
              selector: parent,
              children: [],
              nested: [],
            };
            nested.set(parent, parentNode);
          }

          // Add nested rule
          if (!parentNode.nested) {
            parentNode.nested = [];
          }
          
          // Convert child selector to SCSS nesting
          const nestedSelector = this.convertToNesting(rest, parent);
          parentNode.nested.push({
            type: 'rule',
            selector: nestedSelector,
            children: rule.children,
          });
        } else {
          // Top-level rule
          if (!nested.has(selector)) {
            nested.set(selector, rule);
          } else {
            // Merge declarations
            const existing = nested.get(selector)!;
            if (existing.children && rule.children) {
              existing.children.push(...rule.children);
            }
          }
        }
      });
    });

    return nested;
  }

  /**
   * Convert selector to SCSS nesting syntax
   */
  private convertToNesting(childSelector: string, _parentSelector: string): string {
    // Handle pseudo-classes and pseudo-elements
    if (childSelector.startsWith(':') || childSelector.startsWith('::')) {
      return `&${childSelector}`;
    }
    
    // Handle class concatenation
    if (childSelector.startsWith('.')) {
      // Check if it's modifying the parent class
      return `&${childSelector}`;
    }

    // Handle descendant combinator
    return childSelector;
  }

  /**
   * Render nested rules
   */
  private renderNestedRules(
    rules: Map<string, CSSNode>,
    lines: string[],
    indent: string,
    level: number
  ): void {
    const currentIndent = indent.repeat(level);

    rules.forEach((rule) => {
      // Render selector
      lines.push(`${currentIndent}${rule.selector} {`);

      // Render declarations
      if (rule.children) {
        rule.children.forEach((child) => {
          if (child.type === 'declaration') {
            const value = this.replaceWithVariable(child.value || '');
            lines.push(`${currentIndent}${indent}${child.property}: ${value};`);
          }
        });
      }

      // Render nested rules
      if (rule.nested && rule.nested.length > 0) {
        lines.push(''); // Empty line before nested
        rule.nested.forEach((nestedRule) => {
          lines.push(`${currentIndent}${indent}${nestedRule.selector} {`);
          if (nestedRule.children) {
            nestedRule.children.forEach((child) => {
              if (child.type === 'declaration') {
                const value = this.replaceWithVariable(child.value || '');
                lines.push(`${currentIndent}${indent}${indent}${child.property}: ${value};`);
              }
            });
          }
          lines.push(`${currentIndent}${indent}}`);
        });
      }

      lines.push(`${currentIndent}}`);
      lines.push(''); // Empty line after rule
    });
  }

  /**
   * Render a single rule
   */
  private renderRule(rule: CSSNode, indent: string, level: number): string {
    const lines: string[] = [];
    const currentIndent = indent.repeat(level);

    lines.push(`${currentIndent}${rule.selector} {`);

    if (rule.children) {
      rule.children.forEach((child) => {
        if (child.type === 'declaration') {
          const value = this.replaceWithVariable(child.value || '');
          lines.push(`${currentIndent}${indent}${child.property}: ${value};`);
        }
      });
    }

    lines.push(`${currentIndent}}`);

    return lines.join('\n');
  }

  /**
   * Render media query
   */
  private renderMediaQuery(mq: CSSNode, indent: string): string {
    const lines: string[] = [];

    lines.push(`@media ${mq.params} {`);

    if (mq.children) {
      mq.children.forEach((child) => {
        if (child.type === 'declaration') {
          const value = this.replaceWithVariable(child.value || '');
          lines.push(`${indent}${child.property}: ${value};`);
        }
      });
    }

    lines.push('}');

    return lines.join('\n');
  }

  /**
   * Render keyframe
   */
  private renderKeyframe(kf: CSSNode, indent: string): string {
    const lines: string[] = [];

    lines.push(`@keyframes ${kf.params} {`);

    if (kf.children) {
      kf.children.forEach((child) => {
        if (child.type === 'rule') {
          lines.push(`${indent}${child.selector} {`);
          if (child.children) {
            child.children.forEach((decl) => {
              if (decl.type === 'declaration') {
                lines.push(`${indent}${indent}${decl.property}: ${decl.value};`);
              }
            });
          }
          lines.push(`${indent}}`);
        }
      });
    }

    lines.push('}');

    return lines.join('\n');
  }

  /**
   * Replace value with variable if extracted
   */
  private replaceWithVariable(value: string): string {
    const trimmed = value.trim();
    
    // Check if we have a variable for this value
    for (const [varName, data] of this.extractedVariables) {
      if (data.value === trimmed) {
        return `$${varName}`;
      }
    }

    return value;
  }

  /**
   * Generate variables section
   */
  private generateVariablesSection(): string {
    const lines: string[] = [];

    if (this.extractedVariables.size === 0) {
      return '';
    }

    lines.push('// Variables');

    // Group variables by type
    const colors: string[] = [];
    const spacings: string[] = [];
    const others: string[] = [];

    this.extractedVariables.forEach((data, varName) => {
      const line = `$${varName}: ${data.value};`;
      
      if (this.isColor(data.value)) {
        colors.push(line);
      } else if (this.isSpacing(data.value)) {
        spacings.push(line);
      } else {
        others.push(line);
      }
    });

    if (colors.length > 0) {
      lines.push('');
      lines.push('// Colors');
      colors.forEach(c => lines.push(c));
    }

    if (spacings.length > 0) {
      lines.push('');
      lines.push('// Spacing');
      spacings.forEach(s => lines.push(s));
    }

    if (others.length > 0) {
      lines.push('');
      lines.push('// Other');
      others.forEach(o => lines.push(o));
    }

    return lines.join('\n');
  }

  /**
   * Get indent string based on options
   */
  private getIndent(): string {
    switch (this.options.indentStyle) {
      case '4spaces':
        return '    ';
      case 'tab':
        return '\t';
      default:
        return '  ';
    }
  }
}

/**
 * Quick convert function
 */
export function cssToSCSS(css: string, options?: CSSToSCSSOptions): SCSSConversionResult {
  const converter = new CSSToSCSSConverter(options);
  return converter.convert(css);
}

/**
 * Create converter instance
 */
export function createCSSToSCSSConverter(options?: CSSToSCSSOptions): CSSToSCSSConverter {
  return new CSSToSCSSConverter(options);
}
