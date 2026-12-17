import { expect, test } from '@playwright/test'
import dayjs from '../../services/dayjs'
import { prepareForScreenshot } from './helpers'
import { mockApi } from './helpers/mockApi'

// Match the date range used in tests/e2e/fixtures/search/ so CI does not depend
// on the app's rolling default (last 30 days through tomorrow).
const FIXTURE_SINCE = '2026-06-11'
const FIXTURE_UNTIL = '2026-07-12'
const searchPath = `/search?since=${FIXTURE_SINCE}&until=${FIXTURE_UNTIL}&failure=false`

test.describe('Search Page Tests', () => {
  test.afterEach(async ({ page }) => {
    await page.unrouteAll({ behavior: 'ignoreErrors' })
  })

  test.beforeEach(async ({ page }) => {
    await mockApi(page, '**/api.ooni.org/**', 'search')

    await page.goto(searchPath)
  })

  test('default filter shows 50 results', async ({ page }) => {
    // Check if search results appear upon page load
    const links = page.getByTestId('results-list').getByRole('link')

    await expect(links).toHaveCount(50)

    // Verify each link has href matching /m/
    const count = await links.count()
    for (let i = 0; i < count; i++) {
      const href = await links.nth(i).getAttribute('href')
      expect(href).toMatch(/\/m\//)
    }

    await page.waitForLoadState('networkidle')

    await prepareForScreenshot(page)

    await expect(page).toHaveScreenshot('search-desktop.png', {
      fullPage: true,
    })
  })

  test('shows relevant search results when filter changes', async ({
    page,
  }) => {
    const resultsList = page.getByTestId('results-list').getByRole('link')
    // Wait until router + react-hook-form have finished their initial reset
    // (FilterSidebar resets when router.isReady) before changing filters.
    await expect(resultsList).toHaveCount(50)

    const testNameFilter = page.getByTestId('testname-filter')
    await testNameFilter.selectOption('web_connectivity')
    await expect(testNameFilter).toHaveValue('web_connectivity')

    await page.getByRole('button', { name: 'Filter Results' }).click()

    await expect(page).toHaveURL(/test_name=web_connectivity/)
    await expect(resultsList).toHaveCount(50)

    for (let i = 0; i < 50; i++) {
      await expect(resultsList.nth(i)).toContainText('Web Connectivity')
    }
  })

  test('fetches more results when "Load More" button is clicked', async ({
    page,
  }) => {
    const resultsList = page.getByTestId('results-list').getByRole('link')
    await expect(resultsList).toHaveCount(50)

    await page.getByTestId('load-more-button').click()
    await expect(resultsList).toHaveCount(100)
  })

  test('all filters are usable', async ({ page }) => {
    await page.getByTestId('country-filter').selectOption('Italy')
    await page.getByTestId('asn-filter').fill('12345')

    // The picker opens on the month of the until date; select the whole month before it
    await page.locator('#since-filter').click()

    // Click previous month button (react-day-picker aria-label: "Go to the Previous Month")
    await page.getByRole('button', { name: /previous month/i }).click()

    // Click first and last day buttons
    const dayButtons = page.getByRole('gridcell').locator('button')

    await dayButtons.first().click()
    await dayButtons.last().click()

    await page.locator('#apply-range').click()

    const sinceFilter = page.locator('#since-filter')
    const firstOfPreviousMonth = dayjs(FIXTURE_UNTIL)
      .subtract(1, 'month')
      .startOf('month')
      .format('YYYY-MM-DD')
    await expect(sinceFilter).toHaveValue(firstOfPreviousMonth)

    const untilFilter = page.locator('#until-filter')
    const lastOfPreviousMonth = dayjs(FIXTURE_UNTIL)
      .subtract(1, 'month')
      .endOf('month')
      .format('YYYY-MM-DD')
    await expect(untilFilter).toHaveValue(lastOfPreviousMonth)

    await page.getByTestId('testname-filter').selectOption('Telegram Test')
    await page.getByRole('radio', { name: 'Anomalies' }).click()
    await page.getByRole('radio', { name: 'All Results' }).click()
  })

  test('conditional filters are hidden and shown depending on selections', async ({
    page,
  }) => {
    await expect(page.getByTestId('results-list').getByRole('link')).toHaveCount(
      50,
    )

    const testNameFilter = page.getByTestId('testname-filter')
    await testNameFilter.selectOption('signal')
    await expect(testNameFilter).toHaveValue('signal')
    await expect(page.getByTestId('domain-filter')).not.toBeVisible()

    await testNameFilter.selectOption('web_connectivity')
    await expect(testNameFilter).toHaveValue('web_connectivity')
    await expect(page.getByTestId('domain-filter')).toBeVisible()
  })
})

// The page asks /api/verify whether the visitor is a bot before it requests
// measurements. These tests stub that route to cover the outcomes that the
// local server never produces.
test.describe('Search Page Bot Verification', () => {
  test.afterEach(async ({ page }) => {
    await page.unrouteAll({ behavior: 'ignoreErrors' })
  })

  test('does not load results when the bot check refuses the visitor', async ({
    page,
  }) => {
    const measurementRequests: string[] = []
    page.on('request', (request) => {
      if (request.url().includes('/api/v1/measurements')) {
        measurementRequests.push(request.url())
      }
    })

    await mockApi(page, '**/api.ooni.org/**', 'search')
    await page.route('**/api/verify', (route) =>
      route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ verdict: 'bot' }),
      }),
    )

    await page.goto(searchPath)

    await expect(page.getByTestId('search-blocked')).toBeVisible()
    await expect(page.getByTestId('results-list')).toHaveCount(0)
    await page.waitForLoadState('networkidle')
    expect(measurementRequests).toEqual([])
  })

  test('loads results when the bot check itself fails', async ({ page }) => {
    await mockApi(page, '**/api.ooni.org/**', 'search')
    await page.route('**/api/verify', (route) =>
      route.fulfill({ status: 500, body: 'Internal Server Error' }),
    )

    await page.goto(searchPath)

    await expect(
      page.getByTestId('results-list').getByRole('link'),
    ).toHaveCount(50)
    await expect(page.getByTestId('search-blocked')).toHaveCount(0)
  })
})
