# Mail Message Overflow

Always show full email message content in Odoo 19, including quoted/forwarded
blocks that are otherwise clipped or hidden.

## What it does

- Forces quoted/forwarded content to be visible by default.
- Removes clipping caused by overflow/height restrictions.
- Works for email bodies rendered in the message shadow DOM.

## Compatibility

- Odoo 19 (mail module).
- Tested in the web client (backend chatter) and web portal.

## Installation

1. Copy this module into your Odoo addons path.
2. Update the app list.
3. Install `Mail Message Overflow`.

## Notes

- This module intentionally disables the "read more" toggle and expands
  message content automatically.
- If you want a toggle instead, open an issue or adapt
  `static/src/core/web_portal/message_expand_patch.js`.
