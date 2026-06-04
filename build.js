#!/usr/bin/env node
/**
 * AI Code Tutor - Build Helper
 * Run: node build.js
 */

const { execSync } = require('child_process')
const os = require('os')
const fs = require('fs')
const path = require('path')

const platform = os.platform()
const platformName = platform === 'win32' ? 'Windows' : platform === 'darwin' ? 'Mac' : 'Linux'

console.log('\n✦ AI Code Tutor — Build Helper')
console.log('================================')
console.log(`Detected OS: ${platformName}\n`)

// Check Node version
const nodeVersion = parseInt(process.version.replace('v', '').split('.')[0])
if (nodeVersion < 18) {
  console.error('❌ Node.js 18 or higher is required.')
  console.error(`   You have: ${process.version}`)
  console.error('   Download: https://nodejs.org')
  process.exit(1)
}
console.log(`✅ Node.js ${process.version} — OK`)

// Check if node_modules exists
if (!fs.existsSync(path.join(__dirname, 'node_modules'))) {
  console.log('\n📦 Installing dependencies...')
  try {
    execSync('npm install', { stdio: 'inherit' })
    console.log('✅ Dependencies installed\n')
  } catch (e) {
    console.error('❌ Failed to install dependencies')
    process.exit(1)
  }
} else {
  console.log('✅ Dependencies already installed')
}

// Build
console.log(`\n🔨 Building for ${platformName}...`)
const buildCmd = platform === 'win32' ? 'npm run build:win'
  : platform === 'darwin' ? 'npm run build:mac'
  : 'npm run build:linux'

try {
  execSync(buildCmd, { stdio: 'inherit' })
  console.log('\n✅ Build complete!')
  console.log('📁 Find your app in the dist/ folder\n')
} catch (e) {
  console.error('\n❌ Build failed. See error above.')
  process.exit(1)
}
