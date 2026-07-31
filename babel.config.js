module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          alias: {
            '@': './', // Указывает, что @/ — это корень вашего проекта
          },
        },
      ],
      'react-native-reanimated/plugin', // Строго в самом конце!
    ],
  };
};
