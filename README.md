# Minimal Password Generator

A small, offline password generator for Microsoft Edge and Google Chrome.

Generate and copy strong random passwords without an account, network requests, page access, analytics, or synchronization. Customize password length, character groups, minimum digit and symbol counts, and one required character.

## Highlights

- Password length from 4 to 32 characters, default 14.
- Uppercase letters, lowercase letters, digits, and a compatibility-focused symbol set.
- Minimum digit and symbol counts.
- One required visible character, including Unicode letters, numbers, punctuation, and symbols.
- Cryptographically secure randomness from `crypto.getRandomValues()` with rejection sampling.
- Optional local-session history, off by default and retained for about 5 minutes after explicit consent.
- Ten interface languages, light and dark themes.
- No web-page reading, autofill, account storage, telemetry, or network requests.

## Browser support

- Microsoft Edge
- Google Chrome

The same source detects the current browser when opening its extension-management page. Separate store ZIP files are published as assets on the [latest GitHub release](../../releases/latest).

## Install from source

1. Download or clone this repository.
2. Open `edge://extensions/` in Edge or `chrome://extensions/` in Chrome.
3. Enable Developer mode.
4. Choose **Load unpacked** and select the `extension` directory.

## Repository layout

- `extension/` — Manifest V3 browser extension source.
- `privacy-site/` — multilingual privacy-policy site source.
- `design-assets/` — editable source artwork for the extension icon.

## Privacy and security

Passwords are generated locally. Temporary History is disabled by default and, when enabled with consent, uses browser session storage for about 5 minutes. The extension does not transmit passwords or usage data.

Read the [privacy policy](extension/PRIVACY.md) and [security policy](SECURITY.md). Security and privacy questions can be sent to [support@newcoo.org](mailto:support@newcoo.org).

## Development checks

The extension has no build step. Load `extension/` directly as an unpacked extension.

To validate the privacy site:

```bash
cd privacy-site
npm ci
npm run lint
npm run typecheck
npm test
```

## 简体中文

极简随机密码生成器，适用于 Microsoft Edge 与 Google Chrome。一键生成、复制强密码；不联网、不登录、不读取网页，支持自定义长度、字符规则、数字与符号最少数量，以及指定必含字符。

临时历史默认关闭，只有用户明确同意后才会在本地浏览器会话中暂存约 5 分钟。详细说明请查看[隐私政策](extension/PRIVACY.md)。

## License

Licensed under the [MIT License](LICENSE). Copyright (c) 2026 Newcoo.
