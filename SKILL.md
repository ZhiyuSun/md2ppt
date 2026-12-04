---
name: md2ppt
description: Convert local Markdown notes into editable PowerPoint (.pptx) decks, with selectable themes. Use when a user asks to turn Markdown into PPT slides or a lecture deck, including Markdown 转 PPT and 笔记转课件.
---

# Markdown to PowerPoint

Use the converter bundled in this skill. Its entry point is `scripts/md-to-ppt`, relative to this `SKILL.md`. It needs Node.js 22.12 or newer. If the installation lacks dependencies, run `npm ci` in the skill directory once, subject to the environment's permissions.

1. Resolve the user's Markdown path, theme, and output path. Use the default theme when unspecified. For a conversion, use the original Markdown file so relative images resolve from its directory. If the user requests an edited or condensed deck, work from a separate Markdown copy.
2. Run the bundled command with the input and output paths as separate arguments. Use the requested output location, or put the PPTX in the task's working directory with the same base name as the Markdown. Pass `--overwrite` if the user requests replacing an existing deck.

   ```sh
   node "/path/to/installed/md2ppt/scripts/md-to-ppt" "/path/to/notes.md" \
     --theme pdf-match --output "/path/to/notes.pptx"
   ```

3. Parse the command's JSON result. On success, report the PPTX path and slide count, and report any warnings with their source line numbers. On failure, use the returned error message to address the blocker.

Use [the conversion workflow](workflows/md-to-ppt.md) for theme names, local backgrounds, and warnings. The converter reads Markdown and images locally.
