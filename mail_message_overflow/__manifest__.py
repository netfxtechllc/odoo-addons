# -*- coding: utf-8 -*-
{
    "name": "Mail Message Overflow",
    "version": "1.0.0",
    "author": "NetFX Tech, LLC",
    "license": "LGPL-3",
    "category": "Productivity/Discuss",
    "summary": "Always show full message content, including quoted/forwarded text",
    "depends": ["mail", "web"],
    "assets": {
        "web.assets_backend": [
            "mail_message_overflow/static/src/core/web_portal/message_expand_patch.js",
        ],
    },
    "installable": True,
    "application": False,
}
