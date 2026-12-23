const path = require('path');
const { readFileSync } = require('fs');
const webpack = require('webpack');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const { genCustomConsole } = require('mazey');

const wpCon = genCustomConsole('[webpack]')
const ENTRY = process.env.ENTRY || 'unknown';
wpCon.log(`ENTRY: ${ENTRY}`);

module.exports = {
  mode: 'production',
  entry: {
    [ENTRY]: `./src/z-temporary/${ENTRY}.js`
  },
  output: {
    filename: '[name].js',
    path: path.resolve(__dirname, 'lib'),
  },
  watchOptions: {
    ignored: /node_modules/,
    aggregateTimeout: 300,
  },
  module: {
    rules: [
      {
        test: /\.s[ac]ss$/i,
        use: [
          {
            loader: MiniCssExtractPlugin.loader,
          },
          {
            loader: 'css-loader',
          },
          {
            loader: "sass-loader",
            options: {
              api: "modern",
              // Prefer `dart-sass`
              implementation: require("sass"),
            },
          },
        ],
      },
    ],
  },
  plugins: [
    new MiniCssExtractPlugin({
      // Options similar to the same options in webpackOptions.output
      // both options are optional
      filename: '[name].css',
    }),
    new webpack.DefinePlugin({
      ENTRY: JSON.stringify(ENTRY),
    }),
    ...(ENTRY === 'index' ? [{
      apply(compiler) {
        compiler.hooks.thisCompilation.tap('PreserveNormalizeNotice', (compilation) => {
          compilation.hooks.processAssets.tap(
            {
              name: 'PreserveNormalizeNotice',
              stage: webpack.Compilation.PROCESS_ASSETS_STAGE_SUMMARIZE,
            },
            () => {
              const asset = compilation.getAsset('index.css');
              if (!asset) throw new Error('Missing generated index.css');
              const notice = readFileSync(
                path.resolve(__dirname, 'src/z-style/normalize.scss'),
                'utf8',
              ).split(/\r?\n/, 1)[0];
              if (!/^\/\*![^\r\n]*\*\/$/.test(notice)) {
                throw new Error('Missing normalize.css source notice');
              }
              // Some webpack versions extract this notice into an unpublished sidecar.
              if (!asset.source.source().toString().includes(notice)) {
                compilation.updateAsset(
                  'index.css',
                  new webpack.sources.ConcatSource(`${notice}\n`, asset.source),
                );
              }
            },
          );
        });
      },
    }] : []),
  ],
};
