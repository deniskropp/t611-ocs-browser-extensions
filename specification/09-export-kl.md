# 09 · KickLang emission (`export:kl`)

**Status:** normative. The extension and preview ship a local KickLang download that follows these rules.

KickLang emission is a local transform of a `ParseResult`. It MUST NOT open a network connection (N-3).

## 1. Trigger

A producer MAY include:

```
⫻x-t611/export:kl
```

A renderer that sees this directive MAY offer a KickLang download. Until a surface implements the download, it MUST render the section as an ordinary known header (N-2).

## 2. Emission rules

- **K-1** Output is UTF-8 text. The first line is `kicklang 1`.
- **K-2** Every emitted section header uses U+2AFB, never a legacy sigil.
- **K-3** Section order is document order. Preamble, if present, is emitted as a `⫻context/preamble` section.
- **K-4** Each section becomes:

```
⫻<type>[/<scope>][:<value>]
<body>
```

- **K-5** Fence-internal marker lines stay in the body. They are not re-parsed as new KickLang sections.
- **K-6** The emitter MUST be a pure function of `ParseResult`. Round-trip through `parseOcsMessage` MUST recover the same section types, scopes, and values.

## 3. Example

Input parse of:

```
⫻plan/release:v1
Ship the reader.
⫻data/obj:note
Keep chat text on the page.
```

emits:

```
kicklang 1
⫻plan/release:v1
Ship the reader.
⫻data/obj:note
Keep chat text on the page.
```
