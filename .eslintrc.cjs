module.exports = {
    root: true,
    env: {
        node: true,
        es2022: true,
    },
    extends: ['eslint:recommended'],
    parserOptions: {
        ecmaVersion: 'latest',
    },
    ignorePatterns: ['node_modules/', 'coverage/'],
    rules: {
        eqeqeq: ['error', 'always'],
        'no-console': 'error',
        'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
    overrides: [
        {
            files: ['src/utils/logger.js'],
            rules: {
                'no-console': 'off',
            },
        },
    ],
};
