module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      // Отключаем встроенные декораторы Expo, чтобы не конфликтовали с ручной настройкой
      ['babel-preset-expo', { decorators: false }],
      // '@babel/preset-typescript' убран — TypeScript обрабатывается babel-preset-expo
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
      // Сначала убираем типы TypeScript, чтобы декораторы корректно применялись к полям класса
      ['@babel/plugin-transform-typescript', { isTSX: true, allExtensions: true }],
      // Legacy-декораторы должны идти ДО плагина свойств класса
      ['@babel/plugin-proposal-decorators', { legacy: true }],
      ['@babel/plugin-transform-class-properties', { loose: true }],
    ],
  };
};
