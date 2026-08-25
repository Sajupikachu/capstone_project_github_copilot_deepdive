import * as fs from 'node:fs'
import * as path from 'node:path'
import type { Reporter, Suite, TestCase, TestResult } from '@playwright/test/reporter'

const outputDirectory = 'results'
const outputFile = path.join(outputDirectory, 'test-report.txt')
const unitReportFile = path.join(outputDirectory, 'unit-test-report.json')

const formatDuration = (milliseconds: number): string => `${(milliseconds / 1000).toFixed(1)}s`
const progressBar = (passed: number, total: number): string => {
  const width = 40
  const filled = total === 0 ? 0 : Math.round((passed / total) * width)
  return `[${'#'.repeat(filled)}${'-'.repeat(width - filled)}] ${passed}/${total}`
}

interface UnitAssertion {
  fullName?: string
  status?: string
  duration?: number
}

interface UnitFileResult {
  name?: string
  assertionResults?: UnitAssertion[]
}

interface UnitReport {
  testResults?: UnitFileResult[]
}

const readUnitReport = (): { lines: string[]; total: number; passed: number; failed: number; skipped: number } => {
  if (!fs.existsSync(unitReportFile)) return { lines: [], total: 0, passed: 0, failed: 0, skipped: 0 }
  const report = JSON.parse(fs.readFileSync(unitReportFile, 'utf8')) as UnitReport
  const lines = ['UNIT AND API TEST DETAILS', '']
  let total = 0
  let passed = 0
  let failed = 0
  let skipped = 0
  for (const file of report.testResults ?? []) {
    for (const assertion of file.assertionResults ?? []) {
      total += 1
      const status = assertion.status ?? 'unknown'
      if (status === 'passed') passed += 1
      else if (status === 'skipped' || status === 'pending') skipped += 1
      else failed += 1
      lines.push(`${status.toUpperCase().padEnd(9)} ${assertion.fullName ?? 'Unnamed test'} (${formatDuration(assertion.duration ?? 0)})`)
    }
  }
  return { lines: total > 0 ? lines.concat('') : [], total, passed, failed, skipped }
}

class PrettyTextReporter implements Reporter {
  private startedAt = 0
  private total = 0
  private passed = 0
  private failed = 0
  private skipped = 0
  private readonly lines: string[] = []

  onBegin(_config: unknown, suite: Suite): void {
    this.startedAt = Date.now()
    this.total = suite.allTests().length
    fs.mkdirSync(outputDirectory, { recursive: true })
    this.lines.push('DIGITAL TWIN - ASSEMBLY-LINE SIMULATION', 'Playwright End-to-End Test Report', '', `Suite total: ${this.total} tests`, '')
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    if (result.status === 'passed') this.passed += 1
    if (result.status === 'failed' || result.status === 'timedOut') this.failed += 1
    if (result.status === 'skipped') this.skipped += 1
    this.lines.push(`${result.status.toUpperCase().padEnd(9)} ${test.title} (${formatDuration(result.duration)})`)
    for (const attachment of result.attachments) {
      if (attachment.path) this.lines.push(`          ${attachment.name}: ${attachment.path}`)
    }
  }

  onEnd(): void {
    const elapsed = Date.now() - this.startedAt
    const unit = readUnitReport()
    const total = this.total + unit.total
    const passed = this.passed + unit.passed
    const failed = this.failed + unit.failed
    const skipped = this.skipped + unit.skipped
    this.lines.push(...unit.lines, '', `Pass rate: ${progressBar(passed, total)}`, `Total: ${total}`, `Passed: ${passed}`, `Failed: ${failed}`, `Skipped: ${skipped}`, `Duration: ${formatDuration(elapsed)}`, failed === 0 ? 'ALL TESTS PASSED' : 'TESTS FAILED', '')
    fs.writeFileSync(outputFile, this.lines.join('\n'), 'utf8')
  }
}

export default PrettyTextReporter
