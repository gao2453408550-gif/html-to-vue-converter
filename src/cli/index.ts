#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import ora, { Ora } from 'ora';
import * as fglob from 'fast-glob';
import * as path from 'path';
import * as fs from 'fs-extra';
import { HTMLToVueConverter } from '../converter';
import { VueUpgrader } from '../converter';
import type { ConvertOptions, BatchConversionResult } from '../types';
import { createLogger } from '../utils';

const packageJson = require('../../package.json');

const program = new Command();

/**
 * CLI entry point
 */
program
  .name('html2vue')
  .description('Convert HTML/Vue files to Vue3 + TypeScript + Element Plus components')
  .version(packageJson.version);

/**
 * Convert command
 */
program
  .command('convert <input>')
  .description('Convert HTML or Vue files to Vue3 SFC')
  .option('-o, --output <dir>', 'Output directory', './output')
  .option('-t, --typescript', 'Use TypeScript', true)
  .option('--no-typescript', 'Disable TypeScript')
  .option('-e, --element-plus', 'Auto-import Element Plus components', true)
  .option('--no-element-plus', 'Disable Element Plus auto-import')
  .option('-p, --prettier', 'Format output with Prettier', true)
  .option('--no-prettier', 'Disable Prettier formatting')
  .option('-s, --scoped', 'Use scoped styles', true)
  .option('--scss', 'Convert CSS to SCSS format with variables and nesting', false)
  .option('--scss-extract-colors', 'Extract colors as SCSS variables', true)
  .option('--scss-extract-spacing', 'Extract spacing as SCSS variables', true)
  .option('-w, --overwrite', 'Overwrite existing files', false)
  .option('-v, --verbose', 'Verbose output', false)
  .option('-c, --config <file>', 'Configuration file path')
  .option('--component-mappings <json>', 'Custom component mappings (JSON string)')
  .action(async (input: string, options) => {
    const spinner = ora('Processing...').start();
    const logger = createLogger(options.verbose);
    
    try {
      const convertOptions: ConvertOptions = {
        outputDir: options.output,
        typescript: options.typescript,
        elementPlus: options.elementPlus,
        prettier: options.prettier,
        overwrite: options.overwrite,
        verbose: options.verbose,
        styleOptions: {
          scoped: options.scoped,
          scss: options.scss,
          extractColors: options.scssExtractColors,
          extractSpacing: options.scssExtractSpacing,
        },
      };

      // Parse custom component mappings
      if (options.componentMappings) {
        try {
          convertOptions.componentMappings = JSON.parse(options.componentMappings);
        } catch {
          spinner.fail('Invalid component mappings JSON');
          process.exit(1);
        }
      }

      // Check if input is a file or directory
      const inputPath = path.resolve(input);
      const stats = await fs.stat(inputPath);
      
      if (stats.isFile()) {
        // Single file conversion
        await convertSingleFile(inputPath, convertOptions, spinner, logger);
      } else if (stats.isDirectory()) {
        // Batch conversion
        await convertDirectory(inputPath, convertOptions, spinner, logger);
      }
    } catch (error) {
      spinner.fail('Conversion failed');
      console.error(chalk.red(error instanceof Error ? error.message : String(error)));
      process.exit(1);
    }
  });

/**
 * Upgrade command
 */
program
  .command('upgrade <input>')
  .description('Upgrade Vue files to Vue3 + TypeScript + Element Plus')
  .option('-o, --output <dir>', 'Output directory', './output')
  .option('-t, --typescript', 'Use TypeScript', true)
  .option('--no-typescript', 'Disable TypeScript')
  .option('-e, --element-plus', 'Convert Element UI to Element Plus', true)
  .option('--no-element-plus', 'Disable Element Plus conversion')
  .option('-w, --overwrite', 'Overwrite existing files', false)
  .option('-v, --verbose', 'Verbose output', false)
  .action(async (input: string, options) => {
    const spinner = ora('Upgrading...').start();
    const logger = createLogger(options.verbose);
    
    try {
      const convertOptions: ConvertOptions = {
        outputDir: options.output,
        typescript: options.typescript,
        elementPlus: options.elementPlus,
        overwrite: options.overwrite,
        verbose: options.verbose,
      };

      const inputPath = path.resolve(input);
      const stats = await fs.stat(inputPath);
      
      if (stats.isFile()) {
        await upgradeSingleFile(inputPath, convertOptions, spinner, logger);
      } else if (stats.isDirectory()) {
        await upgradeDirectory(inputPath, convertOptions, spinner, logger);
      }
    } catch (error) {
      spinner.fail('Upgrade failed');
      console.error(chalk.red(error instanceof Error ? error.message : String(error)));
      process.exit(1);
    }
  });

/**
 * Info command
 */
program
  .command('info <file>')
  .description('Display information about a Vue file')
  .action(async (file: string) => {
    const filePath = path.resolve(file);
    
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const { VueParser } = await import('../parser');
      const parser = new VueParser();
      const parsed = parser.parse(content, filePath);
      
      console.log(chalk.bold('\n📁 File Information:'));
      console.log(`  Path: ${filePath}`);
      console.log(`  Vue Version: ${parser.detectVueVersion(parsed)}`);
      console.log(`  API Style: ${parser.isCompositionAPI(parsed) ? 'Composition API' : 'Options API'}`);
      console.log(`  TypeScript: ${parser.isTypeScript(parsed) ? 'Yes' : 'No'}`);
      
      if (parsed.styles.length > 0) {
        console.log(chalk.bold('\n🎨 Styles:'));
        parsed.styles.forEach((style, index) => {
          console.log(`  [${index + 1}] Lang: ${style.lang || 'css'}, Scoped: ${style.scoped ? 'Yes' : 'No'}`);
        });
      }
      
      const imports = parser.extractImports(parsed);
      if (imports.length > 0) {
        console.log(chalk.bold('\n📦 Imports:'));
        imports.forEach(imp => {
          console.log(`  - ${imp.specifiers.join(', ')} from '${imp.source}'`);
        });
      }
      
      const components = parser.extractComponentRegistrations(parsed);
      if (components.length > 0) {
        console.log(chalk.bold('\n🧩 Components:'));
        components.forEach(comp => {
          console.log(`  - ${comp}`);
        });
      }
      
    } catch (error) {
      console.error(chalk.red(error instanceof Error ? error.message : String(error)));
      process.exit(1);
    }
  });

/**
 * CSS to SCSS command
 */
program
  .command('css-to-scss <input>')
  .description('Convert CSS files to SCSS format')
  .option('-o, --output <dir>', 'Output directory', './output')
  .option('--extract-variables', 'Extract CSS values as SCSS variables', true)
  .option('--extract-colors', 'Extract colors as SCSS variables', true)
  .option('--extract-spacing', 'Extract spacing as SCSS variables', true)
  .option('--enable-nesting', 'Enable nested rules', true)
  .option('-w, --overwrite', 'Overwrite existing files', false)
  .option('-v, --verbose', 'Verbose output', false)
  .action(async (input: string, options) => {
    const spinner = ora('Converting CSS to SCSS...').start();
    const logger = createLogger(options.verbose);

    try {
      const { CSSToSCSSConverter } = await import('../converter');
      type SCSSConversionResult = { scss: string; variables: Array<{ name: string; value: string }> };
      const converter = new CSSToSCSSConverter({
        extractVariables: options.extractVariables,
        extractColors: options.extractColors,
        extractSpacing: options.extractSpacing,
        enableNesting: options.enableNesting,
      });
      const convertCSS = (css: string): SCSSConversionResult => converter.convert(css) as SCSSConversionResult;

      const inputPath = path.resolve(input);
      const stats = await fs.stat(inputPath);

      if (stats.isFile()) {
        // Single file
        const css = await fs.readFile(inputPath, 'utf-8');
        const result = convertCSS(css);
        
        const outputPath = path.join(
          options.output,
          path.basename(inputPath).replace(/\.css$/i, '.scss')
        );
        
        await fs.ensureDir(path.dirname(outputPath));
        
        if (!options.overwrite && await fs.pathExists(outputPath)) {
          spinner.warn(`File exists: ${outputPath}`);
          return;
        }
        
        await fs.writeFile(outputPath, result.scss);
        spinner.succeed(`Converted: ${path.basename(inputPath)} -> ${outputPath}`);
        
        if (result.variables.length > 0) {
          console.log(chalk.bold('\n🎨 Extracted Variables:'));
          result.variables.forEach(v => {
            console.log(chalk.gray(`  $${v.name}: ${v.value};`));
          });
        }
      } else if (stats.isDirectory()) {
        // Batch conversion
        const files = await fglob.glob(['**/*.css'], {
          cwd: inputPath,
          absolute: true,
        });

        if (files.length === 0) {
          spinner.warn('No CSS files found');
          return;
        }

        let success = 0;
        let failed = 0;

        for (const file of files) {
          try {
            const css = await fs.readFile(file, 'utf-8');
            const result = convertCSS(css);
            
            const relativePath = path.relative(inputPath, file);
            const outputPath = path.join(
              options.output,
              relativePath.replace(/\.css$/i, '.scss')
            );
            
            await fs.ensureDir(path.dirname(outputPath));
            
            if (!options.overwrite && await fs.pathExists(outputPath)) {
              logger.warn(`Skipping existing file: ${outputPath}`);
              continue;
            }
            
            await fs.writeFile(outputPath, result.scss);
            success++;
            logger.info(`Converted: ${relativePath}`);
          } catch (err) {
            failed++;
            logger.error(`Failed to convert ${file}: ${err}`);
          }
        }

        spinner.succeed(`Converted ${success} files (${failed} failed)`);
      }
    } catch (error) {
      spinner.fail('Conversion failed');
      console.error(chalk.red(error instanceof Error ? error.message : String(error)));
      process.exit(1);
    }
  });

/**
 * Init command - generate config file
 */
program
  .command('init')
  .description('Generate a configuration file')
  .option('-f, --format <format>', 'Configuration format (json/js/ts)', 'json')
  .action(async (options) => {
    const fileName = `html2vue.config.${options.format}`;
    const config = {
      outputDir: './output',
      typescript: true,
      elementPlus: true,
      prettier: true,
      scoped: true,
      componentMappings: {
        button: 'el-button',
        input: 'el-input',
        select: 'el-select',
      },
    };
    
    try {
      let content: string;
      
      switch (options.format) {
        case 'js':
          content = `module.exports = ${JSON.stringify(config, null, 2)};`;
          break;
        case 'ts':
          content = `import type { HTMLToVueConfig } from 'html-to-vue-converter';\n\nconst config: HTMLToVueConfig = ${JSON.stringify(config, null, 2)};\n\nexport default config;`;
          break;
        default:
          content = JSON.stringify(config, null, 2);
      }
      
      await fs.writeFile(fileName, content);
      console.log(chalk.green(`✓ Created ${fileName}`));
    } catch (error) {
      console.error(chalk.red(error instanceof Error ? error.message : String(error)));
      process.exit(1);
    }
  });

// Parse command line arguments
program.parse();

/**
 * Convert a single file
 */
async function convertSingleFile(
  inputPath: string,
  options: ConvertOptions,
  spinner: Ora,
  _logger: ReturnType<typeof createLogger>
): Promise<void> {
  const fileName = path.basename(inputPath);
  const ext = path.extname(inputPath).toLowerCase();
  
  if (ext === '.vue') {
    spinner.fail('Use "upgrade" command for Vue files');
    return;
  }
  
  if (!['.html', '.htm'].includes(ext)) {
    spinner.fail('Only HTML files are supported for conversion');
    return;
  }
  
  spinner.text = `Converting ${fileName}...`;
  _logger.debug(`Reading file: ${inputPath}`);
  
  const content = await fs.readFile(inputPath, 'utf-8');
  const converter = new HTMLToVueConverter(options);
  
  const outputPath = path.join(
    options.outputDir || './output',
    fileName.replace(/\.(html|htm)$/, '.vue')
  );
  
  const result = converter.convert(content, fileName, outputPath);
  
  // Ensure output directory exists
  await fs.ensureDir(path.dirname(outputPath));
  
  // Write output file
  await fs.writeFile(outputPath, result.content);
  
  spinner.succeed(`Converted: ${fileName} -> ${outputPath}`);
  
  if (result.warnings.length > 0) {
    result.warnings.forEach(w => console.log(chalk.yellow(`  ⚠ ${w}`)));
  }
  
  if (result.elementPlusComponents.length > 0) {
    console.log(chalk.blue(`  Element Plus components: ${result.elementPlusComponents.map(c => c.importName).join(', ')}`));
  }
}

/**
 * Convert all files in a directory
 */
async function convertDirectory(
  inputDir: string,
  options: ConvertOptions,
  spinner: Ora,
  _logger: ReturnType<typeof createLogger>
): Promise<void> {
  const startTime = Date.now();
  
  spinner.text = 'Scanning files...';
  
  const files = await fglob.glob(['**/*.html', '**/*.htm'], {
    cwd: inputDir,
    absolute: true,
  });
  
  if (files.length === 0) {
    spinner.warn('No HTML files found');
    return;
  }
  
  console.log(chalk.bold(`\nFound ${files.length} file(s) to convert\n`));
  
  const converter = new HTMLToVueConverter(options);
  const result: BatchConversionResult = {
    successful: [],
    failed: [],
    total: files.length,
    duration: 0,
  };
  
  for (const file of files) {
    const fileName = path.basename(file);
    const relativePath = path.relative(inputDir, file);
    spinner.text = `Converting ${relativePath}...`;
    
    try {
      const content = await fs.readFile(file, 'utf-8');
      const outputPath = path.join(
        options.outputDir || './output',
        relativePath.replace(/\.(html|htm)$/, '.vue')
      );
      
      const conversionResult = converter.convert(content, fileName, outputPath);
      
      await fs.ensureDir(path.dirname(outputPath));
      await fs.writeFile(outputPath, conversionResult.content);
      
      result.successful.push(conversionResult);
      
      console.log(chalk.green(`  ✓ ${relativePath}`));
      
      if (conversionResult.warnings.length > 0 && options.verbose) {
        conversionResult.warnings.forEach(w => console.log(chalk.yellow(`    ⚠ ${w}`)));
      }
    } catch (error) {
      result.failed.push({
        inputPath: file,
        error: error instanceof Error ? error.message : String(error),
      });
      console.log(chalk.red(`  ✗ ${relativePath}: ${error instanceof Error ? error.message : String(error)}`));
    }
  }
  
  result.duration = Date.now() - startTime;
  
  // Print summary
  console.log(chalk.bold('\n📊 Summary:'));
  console.log(`  Total: ${result.total}`);
  console.log(chalk.green(`  Successful: ${result.successful.length}`));
  if (result.failed.length > 0) {
    console.log(chalk.red(`  Failed: ${result.failed.length}`));
  }
  console.log(`  Duration: ${(result.duration / 1000).toFixed(2)}s`);
  
  spinner.stop();
}

/**
 * Upgrade a single Vue file
 */
async function upgradeSingleFile(
  inputPath: string,
  options: ConvertOptions,
  spinner: Ora,
  logger: ReturnType<typeof createLogger>
): Promise<void> {
  const fileName = path.basename(inputPath);
  
  spinner.text = `Upgrading ${fileName}...`;
  logger.debug(`Reading file: ${inputPath}`);
  
  const content = await fs.readFile(inputPath, 'utf-8');
  const upgrader = new VueUpgrader(options);
  
  const outputPath = path.join(
    options.outputDir || path.dirname(inputPath),
    fileName
  );
  
  const result = upgrader.upgrade(content, fileName, outputPath);
  
  await fs.ensureDir(path.dirname(outputPath));
  await fs.writeFile(outputPath, result.content);
  
  spinner.succeed(`Upgraded: ${fileName} -> ${outputPath}`);
  
  if (result.warnings.length > 0) {
    result.warnings.forEach(w => console.log(chalk.yellow(`  ⚠ ${w}`)));
  }
}

/**
 * Upgrade all Vue files in a directory
 */
async function upgradeDirectory(
  inputDir: string,
  options: ConvertOptions,
  spinner: Ora,
  _logger: ReturnType<typeof createLogger>
): Promise<void> {
  const startTime = Date.now();
  
  spinner.text = 'Scanning Vue files...';
  
  const files = await fglob.glob(['**/*.vue'], {
    cwd: inputDir,
    absolute: true,
  });
  
  if (files.length === 0) {
    spinner.warn('No Vue files found');
    return;
  }
  
  console.log(chalk.bold(`\nFound ${files.length} file(s) to upgrade\n`));
  
  const upgrader = new VueUpgrader(options);
  const result: BatchConversionResult = {
    successful: [],
    failed: [],
    total: files.length,
    duration: 0,
  };
  
  for (const file of files) {
    const fileName = path.basename(file);
    const relativePath = path.relative(inputDir, file);
    spinner.text = `Upgrading ${relativePath}...`;
    
    try {
      const content = await fs.readFile(file, 'utf-8');
      const outputPath = path.join(
        options.outputDir || inputDir,
        relativePath
      );
      
      const conversionResult = upgrader.upgrade(content, fileName, outputPath);
      
      await fs.ensureDir(path.dirname(outputPath));
      await fs.writeFile(outputPath, conversionResult.content);
      
      result.successful.push(conversionResult);
      
      console.log(chalk.green(`  ✓ ${relativePath}`));
      
      if (conversionResult.warnings.length > 0 && options.verbose) {
        conversionResult.warnings.forEach(w => console.log(chalk.yellow(`    ⚠ ${w}`)));
      }
    } catch (error) {
      result.failed.push({
        inputPath: file,
        error: error instanceof Error ? error.message : String(error),
      });
      console.log(chalk.red(`  ✗ ${relativePath}: ${error instanceof Error ? error.message : String(error)}`));
    }
  }
  
  result.duration = Date.now() - startTime;
  
  // Print summary
  console.log(chalk.bold('\n📊 Summary:'));
  console.log(`  Total: ${result.total}`);
  console.log(chalk.green(`  Successful: ${result.successful.length}`));
  if (result.failed.length > 0) {
    console.log(chalk.red(`  Failed: ${result.failed.length}`));
  }
  console.log(`  Duration: ${(result.duration / 1000).toFixed(2)}s`);
  
  spinner.stop();
}

export { program };
