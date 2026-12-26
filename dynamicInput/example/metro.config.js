const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const source = path.resolve(__dirname, '../src');
const config = getDefaultConfig(__dirname);

// Uses the package's source, so an edit in ../src shows up at once.
config.watchFolders = [...config.watchFolders, source];
config.resolver.resolveRequest = (context, name, platform) => {
  if (name === 'ioon-rn-dynamicinput') {
    return { type: 'sourceFile', filePath: path.join(source, 'index.ts') };
  }
  // ../node_modules has its own React for the tests. The source must use this
  // app's copy, because two copies of React break hooks.
  const fromSource = context.originModulePath.startsWith(source + path.sep);
  if (fromSource && !name.startsWith('.')) {
    const originModulePath = path.join(__dirname, 'App.tsx');
    return context.resolveRequest(
      { ...context, originModulePath },
      name,
      platform
    );
  }
  return context.resolveRequest(context, name, platform);
};

module.exports = config;
