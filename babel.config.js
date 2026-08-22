module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      'babel-preset-expo',
      '@babel/preset-typescript'
    ],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          alias: {
            '@': './',
          },
        },
      ],
      //['@babel/plugin-transform-class-properties', { loose: true }],
      //['@babel/plugin-transform-private-methods', { loose: true }],
      //['@babel/plugin-transform-private-property-in-object', { loose: true }],
      ['@babel/plugin-proposal-decorators', { legacy: true }],
    ],
  };
};
