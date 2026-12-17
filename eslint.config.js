var stylistic = require('@stylistic/eslint-plugin');
var jsdoc = require('eslint-plugin-jsdoc');

module.exports = [
    {
        files: ['src/**/*.js', 'test/**/*.js'],
        plugins: {
            '@stylistic': stylistic,
            'jsdoc': jsdoc
        },
        languageOptions: {
            // the sources are plain ES5 that is loaded by the ExtJS loader
            ecmaVersion: 5,
            sourceType: 'script',
            globals: {
                BasiGX: 'readonly',
                Ext: 'readonly',
                GeoExt: 'readonly',
                MutationObserver: 'readonly',
                ol: 'readonly',
                proj4: 'readonly',
                window: 'readonly',
                document: 'readonly',
                DOMParser: 'readonly',
                btoa: 'readonly',
                atob: 'readonly',
                Blob: 'readonly',
                Jsonix: 'readonly',
                SLD_1_0_0: 'readonly',
                Filter_1_0_0: 'readonly',
                GML_2_1_2: 'readonly',
                XLink_1_0: 'readonly',
                opentype: 'readonly',
                shpwrite: 'readonly',
                Uint8Array: 'readonly',
                URL: 'readonly',
                FileReader: 'readonly',
                jsts: 'readonly'
            }
        },
        linterOptions: {
            // keep the behaviour of ESLint 8
            reportUnusedDisableDirectives: 'off'
        },
        settings: {
            jsdoc: {
                mode: 'jsdoc',
                // the API docs are generated with JSDuck
                tagNamePreference: {
                    returns: 'return',
                    function: 'method',
                    augments: 'extends'
                }
            }
        },
        rules: {
            // possible problems & best practices
            'consistent-this': ['warn', 'me'],
            'one-var': ['error', 'never'],
            'no-cond-assign': 'error',
            'no-console': 'error',
            'no-constant-condition': 'error',
            'no-control-regex': 'error',
            'no-debugger': 'error',
            'no-dupe-args': 'error',
            'no-dupe-keys': 'error',
            'no-duplicate-case': 'error',
            'no-empty-character-class': 'error',
            'no-empty': 'error',
            'no-ex-assign': 'error',
            'no-extra-boolean-cast': 'error',
            'no-func-assign': 'error',
            'no-inner-declarations': 'error',
            'no-invalid-regexp': 'error',
            'no-irregular-whitespace': 'error',
            // successor of the removed no-negated-in-lhs
            'no-unsafe-negation': 'error',
            'no-obj-calls': 'error',
            'no-regex-spaces': 'error',
            'no-sparse-arrays': 'error',
            'no-unreachable': 'error',
            'use-isnan': 'error',
            'valid-typeof': 'error',
            'no-unexpected-multiline': 'error',
            'curly': 'error',
            'eqeqeq': 'error',
            'no-alert': 'error',
            'no-caller': 'error',
            'no-eval': 'error',
            'no-extend-native': 'error',
            'no-implied-eval': 'error',
            'no-loop-func': 'error',
            'no-multi-str': 'error',
            'no-new-func': 'error',
            'no-redeclare': 'error',
            'no-self-compare': 'error',
            'no-unused-expressions': 'error',
            'no-with': 'error',
            'radix': 'error',
            'strict': ['error', 'never'],
            'no-delete-var': 'error',
            'no-shadow-restricted-names': 'error',
            // also covers the removed no-catch-shadow
            'no-shadow': 'error',
            'no-undef': 'error',
            // ES5 has no optional catch binding, keep the ESLint 8 default
            'no-unused-vars': ['error', {caughtErrors: 'none'}],
            'no-use-before-define': 'error',
            'no-nested-ternary': 'error',
            'no-useless-escape': 'warn',

            // formatting, moved from ESLint core to @stylistic
            '@stylistic/indent': ['warn', 4, {
                VariableDeclarator: 1,
                SwitchCase: 1
            }],
            '@stylistic/max-len': ['error', 100, 4],
            '@stylistic/quote-props': ['warn', 'consistent'],
            '@stylistic/comma-dangle': 'error',
            '@stylistic/no-extra-semi': 'error',
            '@stylistic/no-floating-decimal': 'error',
            '@stylistic/no-multi-spaces': 'warn',
            '@stylistic/wrap-iife': 'error',
            '@stylistic/brace-style': ['warn', '1tbs'],
            '@stylistic/eol-last': 'warn',
            '@stylistic/linebreak-style': ['error', 'unix'],
            '@stylistic/no-mixed-spaces-and-tabs': 'error',
            '@stylistic/no-trailing-spaces': 'error',
            '@stylistic/semi': ['error', 'always'],

            // replacement for the removed valid-jsdoc rule
            'jsdoc/check-param-names': 'error',
            'jsdoc/check-tag-names': ['error', {
                definedTags: ['cfg', 'optional']
            }],
            'jsdoc/require-param': 'error',
            'jsdoc/require-param-name': 'error',
            'jsdoc/require-param-type': 'error',
            'jsdoc/require-param-description': 'error',
            'jsdoc/require-returns': 'error',
            'jsdoc/require-returns-type': 'error',
            'jsdoc/require-returns-description': 'error'
        }
    },
    {
        files: ['test/**/*.js'],
        languageOptions: {
            globals: {
                afterEach: 'readonly',
                after: 'readonly',
                beforeEach: 'readonly',
                describe: 'readonly',
                expect: 'readonly',
                it: 'readonly',
                sinon: 'readonly',
                TestUtil: 'readonly'
            }
        }
    }
];
