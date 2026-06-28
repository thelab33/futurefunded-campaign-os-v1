#!/usr/bin/env node
import fs from "fs"
import path from "path"
import { chromium } from "@playwright/test"
import { PNG } from "pngjs"

const appDir = process.cwd()
const qaDir = process.env.FF_QA_DIR || path.join(appDir, "docs", "qa", "v1.6k4-pixel-truth-gate")
const screenshotsDir = path.join(qaDir, "screenshots")
const baseUrl = process.env.FF_BASE_URL || "http://127.0.0.1:3000"

fs.rmSync(screenshotsDir, { recursive: true, force: true })
fs.mkdirSync(screenshotsDir, { recursive: true })

const routes = [
  { name: "homepage", path: "/" },
  { name: "campaign", path: "/c/connect-atx-elite" },
]

const viewports = [
  { name: "desktop-1440", width: 1440, height: 1200, deviceScaleFactor: 1 },
  { name: "tablet-768", width: 768, height: 1100, deviceScaleFactor: 1 },
  { name: "mobile-430", width: 430, height: 932, deviceScaleFactor: 2 },
  { name: "mobile-390", width: 390, height: 844, deviceScaleFactor: 2 },
]

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitForApp() {
  const deadline = Date.now() + 120000

  while (Date.now() < deadline) {
    try {
      const response = await fetch(baseUrl, { cache: "no-store" })
      if (response.status >= 200 && response.status < 500) return
    } catch {}

    await sleep(1000)
  }

  throw new Error(`Timed out waiting for ${baseUrl}`)
}

function analyzePng(file) {
  const buffer = fs.readFileSync(file)
  const png = PNG.sync.read(buffer)

  let sampled = 0
  let bright = 0
  let colorVariance = 0
  let nonDark = 0
  let nonTransparent = 0

  const stepX = Math.max(1, Math.floor(png.width / 120))
  const stepY = Math.max(1, Math.floor(png.height / 160))

  let prevLum = null

  for (let y = 0; y < png.height; y += stepY) {
    for (let x = 0; x < png.width; x += stepX) {
      const idx = (png.width * y + x) << 2
      const r = png.data[idx]
      const g = png.data[idx + 1]
      const b = png.data[idx + 2]
      const a = png.data[idx + 3]

      if (a > 10) nonTransparent++

      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b

      bright += lum
      if (lum > 35) nonDark++

      if (prevLum !== null) colorVariance += Math.abs(lum - prevLum)
      prevLum = lum

      sampled++
    }
  }

  const avgLum = bright / Math.max(1, sampled)
  const nonDarkRatio = nonDark / Math.max(1, sampled)
  const varianceAvg = colorVariance / Math.max(1, sampled)

  return {
    width: png.width,
    height: png.height,
    bytes: buffer.length,
    sampled,
    avgLum,
    nonDarkRatio,
    varianceAvg,
    nonTransparent,
    ok:
      buffer.length > 25000 &&
      png.width >= 320 &&
      png.height >= 500 &&
      nonTransparent > sampled * 0.95 &&
      nonDarkRatio > 0.08 &&
      varianceAvg > 1.8,
  }
}

async function stabilize(page) {
  await page.waitForLoadState("domcontentloaded")
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => null)

  await page.evaluate(async () => {
    try {
      if ("serviceWorker" in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations()
        await Promise.all(registrations.map((registration) => registration.unregister()))
      }

      if ("caches" in window) {
        const keys = await caches.keys()
        await Promise.all(keys.map((key) => caches.delete(key)))
      }
    } catch {}

    await document.fonts?.ready?.catch?.(() => null)

    await Promise.all([...document.images].map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve()

      return new Promise((resolve) => {
        const done = () => resolve()
        img.addEventListener("load", done, { once: true })
        img.addEventListener("error", done, { once: true })
        setTimeout(done, 5000)
      })
    }))

    window.scrollTo(0, 0)
  })

  await sleep(1000)
}

async function domSanity(page) {
  return page.evaluate(() => {
    const body = document.body
    const html = document.documentElement
    const text = (body?.innerText || "").replace(/\s+/g, " ").trim()

    const height = Math.max(
      body?.scrollHeight || 0,
      html?.scrollHeight || 0,
      body?.offsetHeight || 0,
      html?.offsetHeight || 0
    )

    const width = Math.max(
      body?.scrollWidth || 0,
      html?.scrollWidth || 0,
      body?.offsetWidth || 0,
      html?.offsetWidth || 0
    )

    const samples = [
      [24, 24],
      [window.innerWidth / 2, 96],
      [window.innerWidth / 2, window.innerHeight / 2],
      [window.innerWidth - 24, window.innerHeight - 24],
    ].map(([x, y]) => {
      const el = document.elementFromPoint(
        Math.max(0, Math.min(window.innerWidth - 1, Math.floor(x))),
        Math.max(0, Math.min(window.innerHeight - 1, Math.floor(y)))
      )

      return el
        ? {
            tag: el.tagName,
            className: String(el.className || "").slice(0, 120),
            id: String(el.id || "").slice(0, 80),
          }
        : null
    })

    return {
      ok: height >= window.innerHeight && width >= Math.min(window.innerWidth, 320) && text.length >= 120 && samples.some(Boolean),
      height,
      width,
      textLength: text.length,
      samples,
    }
  })
}

await waitForApp()

const browser = await chromium.launch({ headless: true })

const report = {
  baseUrl,
  createdAt: new Date().toISOString(),
  routeChecks: [],
  screenshots: [],
  failures: [],
  pageErrors: [],
}

try {
  for (const viewport of viewports) {
    const context = await browser.newContext({
      viewport: {
        width: viewport.width,
        height: viewport.height,
      },
      deviceScaleFactor: viewport.deviceScaleFactor,
      isMobile: viewport.width <= 430,
      hasTouch: viewport.width <= 430,
      reducedMotion: "reduce",
      serviceWorkers: "block",
    })

    await context.setExtraHTTPHeaders({
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    })

    const page = await context.newPage()
    page.setDefaultTimeout(30000)

    page.on("pageerror", (error) => {
      report.pageErrors.push({
        viewport: viewport.name,
        message: error.message,
      })
    })

    for (const route of routes) {
      const url = new URL(route.path, baseUrl).toString()
      const cacheBustUrl = `${url}${url.includes("?") ? "&" : "?"}ff_qa=${Date.now()}`
      const filename = `${viewport.name}-${route.name}.png`
      const outputPath = path.join(screenshotsDir, filename)

      console.log(`Capturing ${route.name} ${viewport.name} -> ${url}`)

      const response = await page.goto(cacheBustUrl, {
        waitUntil: "domcontentloaded",
        timeout: 45000,
      })

      const status = response?.status() || 0

      report.routeChecks.push({
        name: route.name,
        path: route.path,
        status,
        viewport: viewport.name,
      })

      if (status < 200 || status >= 400) {
        report.failures.push(`${route.name} ${viewport.name} returned HTTP ${status}`)
      }

      await stabilize(page)

      const dom = await domSanity(page)

      if (!dom.ok) {
        report.failures.push(`${filename} failed DOM sanity: ${JSON.stringify(dom)}`)
      }

      await page.evaluate(() => window.scrollTo(0, 0))
      await sleep(300)

      await page.screenshot({
        path: outputPath,
        fullPage: true,
        animations: "disabled",
        caret: "hide",
      })

      const pixels = analyzePng(outputPath)

      if (!pixels.ok) {
        report.failures.push(`${filename} failed PIXEL sanity: ${JSON.stringify(pixels)}`)
      }

      report.screenshots.push({
        route: route.name,
        viewport: viewport.name,
        path: outputPath,
        dom,
        pixels,
      })
    }

    await context.close()
  }
} finally {
  await browser.close()
}

const reportPath = path.join(qaDir, "visual-report.json")
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2))

console.log("")
console.log(`QA report: ${reportPath}`)
console.log(`Screenshots: ${screenshotsDir}`)

if (report.pageErrors.length) {
  console.log("")
  console.log("Page errors observed:")
  for (const error of report.pageErrors) {
    console.log(`- ${error.viewport}: ${error.message}`)
  }
}

if (report.failures.length) {
  console.error("")
  console.error("Visual launch gate failed:")
  for (const failure of report.failures) {
    console.error(`- ${failure}`)
  }
  process.exit(1)
}

console.log("")
console.log("Visual launch gate passed.")
