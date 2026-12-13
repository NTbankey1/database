import chalk from 'chalk';
import Table from 'cli-table3';

/**
 * Utility to format and display EXPLAIN output in a readable table
 */
export class ExplainFormatter {
  /**
   * Format EXPLAIN output as a table
   */
  static formatTable(rows: any[]): void {
    if (!rows || rows.length === 0) {
      console.log(chalk.yellow('No EXPLAIN data to display'));
      return;
    }

    const table = new Table({
      head: [
        chalk.cyan('id'),
        chalk.cyan('select_type'),
        chalk.cyan('table'),
        chalk.cyan('type'),
        chalk.cyan('key'),
        chalk.cyan('rows'),
        chalk.cyan('Extra'),
      ],
      colWidths: [5, 15, 15, 10, 20, 10, 40],
    });

    rows.forEach((row) => {
      table.push([
        row.id || '',
        row.select_type || '',
        row.table || '',
        this.colorizeType(row.type),
        this.colorizeKey(row.key),
        this.colorizeRows(row.rows),
        row.Extra || '',
      ]);
    });

    console.log(table.toString());
    this.printAnalysis(rows[0]);
  }

  /**
   * Colorize type based on performance
   */
  private static colorizeType(type: string): string {
    if (!type) return '';

    const typeColors: { [key: string]: any } = {
      const: chalk.green,       // Best
      eq_ref: chalk.green,       // Very good
      ref: chalk.blue,           // Good
      range: chalk.yellow,       // OK
      index: chalk.red,          // Bad
      ALL: chalk.red.bold,       // Worst - Full table scan
    };

    return (typeColors[type] || chalk.white)(type);
  }

  /**
   * Colorize key (index usage)
   */
  private static colorizeKey(key: string | null): string {
    if (key === null || key === 'NULL') {
      return chalk.red('NULL (no index!)');
    }
    return chalk.green(key);
  }

  /**
   * Colorize rows examined
   */
  private static colorizeRows(rows: number): string {
    if (!rows) return '0';

    if (rows < 100) {
      return chalk.green(rows.toString());
    } else if (rows < 1000) {
      return chalk.yellow(rows.toString());
    } else {
      return chalk.red(rows.toString());
    }
  }

  /**
   * Print analysis and recommendations
   */
  private static printAnalysis(row: any): void {
    console.log('\n' + chalk.bold('📊 Analysis:'));

    // Check for full table scan
    if (row.type === 'ALL') {
      console.log(chalk.red('⚠️  FULL TABLE SCAN detected!'));
      console.log(chalk.yellow('   → Consider adding an index'));
    }

    // Check for index usage
    if (row.key === null || row.key === 'NULL') {
      console.log(chalk.red('⚠️  NO INDEX used!'));
      console.log(chalk.yellow('   → Add an index to improve performance'));
    } else {
      console.log(chalk.green('✅ Using index: ' + row.key));
    }

    // Check rows examined
    if (row.rows > 1000) {
      console.log(chalk.yellow(`⚠️  Examining ${row.rows} rows`));
      console.log(chalk.yellow('   → Consider optimizing the query or adding better indexes'));
    }

    // Check for Using filesort
    if (row.Extra && row.Extra.includes('Using filesort')) {
      console.log(chalk.yellow('⚠️  Using filesort (expensive operation)'));
      console.log(chalk.yellow('   → Consider adding an index on ORDER BY columns'));
    }

    // Check for Using temporary
    if (row.Extra && row.Extra.includes('Using temporary')) {
      console.log(chalk.yellow('⚠️  Using temporary table'));
      console.log(chalk.yellow('   → This can be expensive for large datasets'));
    }

    console.log('');
  }
}

/**
 * Performance measurement utility
 */
export class PerformanceTimer {
  private startTime: number;
  private label: string;

  constructor(label: string) {
    this.label = label;
    this.startTime = 0;
  }

  start(): void {
    this.startTime = performance.now();
  }

  end(): number {
    const endTime = performance.now();
    const duration = endTime - this.startTime;
    console.log(chalk.blue(`⏱️  ${this.label}: ${duration.toFixed(2)}ms`));
    return duration;
  }

  static async measure<T>(
    label: string,
    fn: () => Promise<T>
  ): Promise<{ result: T; duration: number }> {
    const timer = new PerformanceTimer(label);
    timer.start();
    const result = await fn();
    const duration = timer.end();
    return { result, duration };
  }
}

/**
 * Format query for display
 */
export function formatQuery(query: string): string {
  return chalk.gray(
    query
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 100) + (query.length > 100 ? '...' : '')
  );
}

/**
 * Display comparison of two query performances
 */
export function displayComparison(
  label1: string,
  time1: number,
  label2: string,
  time2: number
): void {
  console.log('\n' + chalk.bold('📈 Performance Comparison:'));
  console.log(chalk.yellow(`${label1}: ${time1.toFixed(2)}ms`));
  console.log(chalk.green(`${label2}: ${time2.toFixed(2)}ms`));

  const improvement = ((time1 - time2) / time1) * 100;
  if (improvement > 0) {
    console.log(
      chalk.green.bold(`✨ ${improvement.toFixed(1)}% faster with optimization!`)
    );
  } else {
    console.log(chalk.red(`${Math.abs(improvement).toFixed(1)}% slower`));
  }
  console.log('');
}
