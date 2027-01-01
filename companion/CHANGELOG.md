# Changelog

All notable changes to this module are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this module uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.0]

Requires Companion 5.1 or later. Existing buttons keep working.

### Added

- Network password, for firmware 1.30 and later.
- Hostnames can be used as the address.

### Changed

- Moved to the current Companion module API.

### Fixed

- "Show/Hide a layer" and "Specify the input channel assigned to a layer" use the right commands.
- Several actions on one button are sent one at a time, as the VP-42H expects.
- Commands that the VP-42H refuses are shown in the log.

## [1.0.2]

- Last release for Companion 2.
