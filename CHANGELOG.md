# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Initial release
- Core package with seed tracking, run modes, and CLI
- Knex adapter for Knex/Objection.js support
- Run modes: `once`, `always`, `changed`, `manual`
- Environment filtering
- Tag-based filtering
- Dependency-based ordering
- Lock mechanism for concurrent protection
- History tracking with duration and status
- CLI commands: `init`, `create`, `run`, `status`, `reset`, `unlock`
- Programmatic API
- TypeScript support

### Planned
- Prisma adapter
- Sequelize adapter
- Drizzle adapter
- MySQL/SQLite support in tests
