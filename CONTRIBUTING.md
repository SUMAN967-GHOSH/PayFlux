# Contributing to PayFlux

First off, thank you for considering contributing to PayFlux! It's people like you that make PayFlux such a great tool for Web3 developers and AI agents.

## Code of Conduct

By participating in this project, you agree to abide by our Code of Conduct.

## How Can I Contribute?

### Reporting Bugs
- Use the **Bug Report** issue template.
- Explain the problem clearly, including steps to reproduce, expected behavior, and actual behavior.
- Include logs, screenshots, or code snippets if applicable.

### Suggesting Enhancements
- Use the **Feature Request** issue template.
- Provide a clear description of the enhancement, the problem it solves, and how it aligns with the PayFlux vision.

### Pull Requests
1. Fork the repository and create your branch from `main`.
2. Make sure your code passes all CI/CD checks.
   - Run tests: `npm run test`
   - Run type checks: `npx tsc --noEmit`
   - Build contracts: `cargo build --manifest-path contracts/Cargo.toml --locked --release --target wasm32v1-none`
3. Issue that pull request!

## Development Setup

See the [README.md](README.md) for full instructions on setting up the repository locally, including the environment variables needed to test the Stellar integration.

### Styleguides
- Use standard TypeScript and Rust formatting.
- Write clear commit messages.
