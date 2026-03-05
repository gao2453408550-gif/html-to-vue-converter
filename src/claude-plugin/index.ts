/**
 * Claude Code Plugin for HTML to Vue Converter
 * 
 * This plugin provides slash commands for converting HTML/Vue files
 * directly within Claude Code environment.
 */

import type { ConvertOptions, ConversionResult } from '../types';
import { HTMLToVueConverter, VueUpgrader } from '../converter';
import { HTMLParser, VueParser } from '../parser';
import { generateComponentName, createLogger } from '../utils';

/**
 * Plugin command definitions
 */
export interface ClaudeCommand {
  name: string;
  description: string;
  usage: string;
  examples: string[];
  handler: (args: string[], context: PluginContext) => Promise<PluginResult>;
}

/**
 * Plugin execution context
 */
export interface PluginContext {
  cwd: string;
  fs: {
    readFile: (path: string) => Promise<string>;
    writeFile: (path: string, content: string) => Promise<void>;
    exists: (path: string) => Promise<boolean>;
    mkdir: (path: string) => Promise<void>;
  };
  output: (message: string) => void;
}

/**
 * Plugin execution result
 */
export interface PluginResult {
  success: boolean;
  message: string;
  data?: unknown;
  files?: Array<{
    path: string;
    content: string;
  }>;
}

/**
 * Available slash commands
 */
export const commands: ClaudeCommand[] = [
  {
    name: '/html2vue',
    description: 'Convert HTML content to Vue3 SFC',
    usage: '/html2vue <html-content-or-file> [options]',
    examples: [
      '/html2vue <div>Hello</div>',
      '/html2vue ./components/button.html --ts --element-plus',
      '/html2vue --file ./page.html --output ./src/components',
    ],
    handler: async (args: string[], context: PluginContext): Promise<PluginResult> => {
      return handleHtml2Vue(args, context);
    },
  },
  {
    name: '/vue-upgrade',
    description: 'Upgrade Vue file to Vue3 + TypeScript + Element Plus',
    usage: '/vue-upgrade <vue-file-path> [options]',
    examples: [
      '/vue-upgrade ./old-component.vue',
      '/vue-upgrade ./components/*.vue --output ./new-components',
    ],
    handler: async (args: string[], context: PluginContext): Promise<PluginResult> => {
      return handleVueUpgrade(args, context);
    },
  },
  {
    name: '/vue-analyze',
    description: 'Analyze a Vue file and show its structure',
    usage: '/vue-analyze <vue-file-path>',
    examples: [
      '/vue-analyze ./component.vue',
    ],
    handler: async (args: string[], context: PluginContext): Promise<PluginResult> => {
      return handleVueAnalyze(args, context);
    },
  },
  {
    name: '/html2vue-help',
    description: 'Show help for HTML to Vue converter commands',
    usage: '/html2vue-help [command]',
    examples: [
      '/html2vue-help',
      '/html2vue-help /html2vue',
    ],
    handler: async (args: string[], context: PluginContext): Promise<PluginResult> => {
      return handleHelp(args);
    },
  },
];

/**
 * Parse command options from arguments
 */
function parseOptions(args: string[]): { input: string; options: ConvertOptions } {
  const options: ConvertOptions = {
    typescript: true,
    elementPlus: true,
    prettier: true,
  };
  
  let input = '';
  
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    if (arg.startsWith('--')) {
      const [key, value] = arg.slice(2).split('=');
      
      switch (key) {
        case 'ts':
        case 'typescript':
          options.typescript = value !== 'false';
          break;
        case 'no-ts':
        case 'no-typescript':
          options.typescript = false;
          break;
        case 'element-plus':
          options.elementPlus = value !== 'false';
          break;
        case 'no-element-plus':
          options.elementPlus = false;
          break;
        case 'output':
        case 'o':
          options.outputDir = value || args[++i];
          break;
        case 'scoped':
          options.styleOptions = { ...options.styleOptions, scoped: value !== 'false' };
          break;
        case 'prettier':
          options.prettier = value !== 'false';
          break;
      }
    } else if (!arg.startsWith('-')) {
      input = arg;
    }
  }
  
  return { input, options };
}

/**
 * Handle /html2vue command
 */
async function handleHtml2Vue(
  args: string[],
  context: PluginContext
): Promise<PluginResult> {
  const { input, options } = parseOptions(args);
  
  if (!input) {
    return {
      success: false,
      message: 'No input provided. Usage: /html2vue <html-content-or-file> [options]',
    };
  }
  
  let html: string;
  let fileName: string;
  
  // Check if input is a file path or HTML content
  if (input.includes('<') && input.includes('>')) {
    // HTML content
    html = input;
    fileName = 'Component.vue';
  } else {
    // File path
    try {
      const exists = await context.fs.exists(input);
      if (!exists) {
        return {
          success: false,
          message: `File not found: ${input}`,
        };
      }
      html = await context.fs.readFile(input);
      fileName = input.split(/[/\\]/).pop() || 'Component.vue';
    } catch (error) {
      return {
        success: false,
        message: `Error reading file: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }
  
  // Convert
  const converter = new HTMLToVueConverter(options);
  const result = converter.convert(html, fileName, fileName.replace(/\.(html|htm)$/i, '.vue'));
  
  // Output file if output directory specified
  if (options.outputDir) {
    const outputPath = `${options.outputDir}/${fileName.replace(/\.(html|htm)$/i, '.vue')}`;
    await context.fs.mkdir(options.outputDir);
    await context.fs.writeFile(outputPath, result.content);
    
    return {
      success: true,
      message: `✓ Converted to ${outputPath}`,
      files: [{ path: outputPath, content: result.content }],
      data: result,
    };
  }
  
  return {
    success: true,
    message: 'Conversion successful',
    files: [{ path: fileName.replace(/\.(html|htm)$/i, '.vue'), content: result.content }],
    data: result,
  };
}

/**
 * Handle /vue-upgrade command
 */
async function handleVueUpgrade(
  args: string[],
  context: PluginContext
): Promise<PluginResult> {
  const { input, options } = parseOptions(args);
  
  if (!input) {
    return {
      success: false,
      message: 'No file path provided. Usage: /vue-upgrade <vue-file-path> [options]',
    };
  }
  
  try {
    const exists = await context.fs.exists(input);
    if (!exists) {
      return {
        success: false,
        message: `File not found: ${input}`,
      };
    }
    
    const content = await context.fs.readFile(input);
    const fileName = input.split(/[/\\]/).pop() || 'Component.vue';
    
    const upgrader = new VueUpgrader(options);
    const result = upgrader.upgrade(content, fileName, fileName);
    
    // Output file
    if (options.outputDir) {
      const outputPath = `${options.outputDir}/${fileName}`;
      await context.fs.mkdir(options.outputDir);
      await context.fs.writeFile(outputPath, result.content);
      
      return {
        success: true,
        message: `✓ Upgraded to ${outputPath}`,
        files: [{ path: outputPath, content: result.content }],
        data: result,
      };
    }
    
    return {
      success: true,
      message: 'Upgrade successful',
      files: [{ path: fileName, content: result.content }],
      data: result,
    };
  } catch (error) {
    return {
      success: false,
      message: `Error: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/**
 * Handle /vue-analyze command
 */
async function handleVueAnalyze(
  args: string[],
  context: PluginContext
): Promise<PluginResult> {
  const filePath = args[0];
  
  if (!filePath) {
    return {
      success: false,
      message: 'No file path provided. Usage: /vue-analyze <vue-file-path>',
    };
  }
  
  try {
    const exists = await context.fs.exists(filePath);
    if (!exists) {
      return {
        success: false,
        message: `File not found: ${filePath}`,
      };
    }
    
    const content = await context.fs.readFile(filePath);
    const parser = new VueParser();
    const parsed = parser.parse(content, filePath);
    
    const analysis = {
      file: filePath,
      vueVersion: parser.detectVueVersion(parsed),
      apiStyle: parser.isCompositionAPI(parsed) ? 'Composition API' : 'Options API',
      typescript: parser.isTypeScript(parsed),
      hasTemplate: !!parsed.template,
      hasScript: !!parsed.script || !!parsed.scriptSetup,
      stylesCount: parsed.styles.length,
      stylesScoped: parsed.styles.filter(s => s.scoped).length,
      imports: parser.extractImports(parsed),
      components: parser.extractComponentRegistrations(parsed),
    };
    
    return {
      success: true,
      message: 'Analysis complete',
      data: analysis,
    };
  } catch (error) {
    return {
      success: false,
      message: `Error: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

/**
 * Handle /html2vue-help command
 */
async function handleHelp(args: string[]): Promise<PluginResult> {
  const commandName = args[0];
  
  if (commandName) {
    const cmd = commands.find(c => c.name === commandName || c.name === `/${commandName}`);
    if (cmd) {
      const help = `
${cmd.name}
${'='.repeat(cmd.name.length)}

${cmd.description}

Usage:
  ${cmd.usage}

Examples:
${cmd.examples.map(e => `  ${e}`).join('\n')}
`;
      return {
        success: true,
        message: help,
      };
    }
    return {
      success: false,
      message: `Unknown command: ${commandName}`,
    };
  }
  
  const help = `
HTML to Vue Converter - Claude Code Plugin
===========================================

Available Commands:

${commands.map(cmd => `  ${cmd.name.padEnd(20)} ${cmd.description}`).join('\n')}

Use /html2vue-help <command> for detailed information about a command.

Options:
  --ts, --typescript      Use TypeScript (default: true)
  --no-ts                 Disable TypeScript
  --element-plus          Auto-import Element Plus (default: true)
  --no-element-plus       Disable Element Plus auto-import
  --output, -o <dir>      Output directory
  --scoped                Use scoped styles (default: true)
  --prettier              Format with Prettier (default: true)
`;
  
  return {
    success: true,
    message: help,
  };
}

/**
 * Execute a command
 */
export async function executeCommand(
  commandLine: string,
  context: PluginContext
): Promise<PluginResult> {
  const parts = commandLine.trim().split(/\s+/);
  const commandName = parts[0];
  const args = parts.slice(1);
  
  const cmd = commands.find(c => c.name === commandName);
  
  if (!cmd) {
    return {
      success: false,
      message: `Unknown command: ${commandName}. Use /html2vue-help to see available commands.`,
    };
  }
  
  return cmd.handler(args, context);
}

/**
 * Plugin definition for Claude Code
 */
export const plugin = {
  name: 'html-to-vue-converter',
  version: require('../../package.json').version,
  description: 'Convert HTML/Vue files to Vue3 + TypeScript + Element Plus',
  commands,
  execute: executeCommand,
};

export default plugin;
