const path = require('path')
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)

// The chore and note rules live in the website's src folder, so both apps behave the same.
config.watchFolders = [...(config.watchFolders ?? []), path.resolve(__dirname, '../src')]

module.exports = config
