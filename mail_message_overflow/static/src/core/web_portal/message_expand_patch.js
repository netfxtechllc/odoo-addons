/* @odoo-module */

import { patch } from "@web/core/utils/patch";
import { Message } from "@mail/core/common/message";
import { onWillUnmount } from "@odoo/owl";

patch(Message.prototype, {
    setup() {
        super.setup(...arguments);
        this._overflowStyleCache = new WeakMap();
        onWillUnmount(() => {
            this._teardownOverflowToggle();
        });
    },

    /**
     * @override
     * @param {HTMLElement} bodyEl
     */
    prepareMessageBody(bodyEl) {
        super.prepareMessageBody(...arguments);
        this._teardownOverflowToggle();
        this._scheduleOverflowCheck(bodyEl);
    },

    /**
     * @param {HTMLElement} bodyEl
     */
    _scheduleOverflowCheck(bodyEl) {
        if (!bodyEl) {
            return;
        }
        const check = () => {
            if (!bodyEl.isConnected) {
                this._overflowRaf = requestAnimationFrame(check);
                return;
            }
            this._setupOverflowToggle(bodyEl);
        };
        check();
    },

    /**
     * @param {HTMLElement} bodyEl
     */
    _setupOverflowToggle(bodyEl) {
        this._overflowBodyEl = bodyEl;
        this._updateOverflowToggle();
        if (typeof ResizeObserver !== "undefined") {
            this._overflowObserver = new ResizeObserver(() => this._updateOverflowToggle());
            this._overflowObserver.observe(bodyEl);
        }
    },

    _updateOverflowToggle() {
        const bodyEl = this._overflowBodyEl;
        if (!bodyEl || !bodyEl.isConnected) {
            return;
        }
        const quoteRoot = this.shadowRoot || bodyEl;
        quoteRoot.querySelectorAll(".o-mail-ellipsis").forEach((el) => el.remove());
        const quoteNodes = this._collectQuoteNodes(quoteRoot);
        if (quoteNodes.length) {
            this._quoteNodes = quoteNodes;
            this._overflowElement = this._findClippingElement(bodyEl);
            this._toggleQuoteNodes(true);
            this._applyOverflowStyles(this._overflowElement);
            return;
        }
        this._quoteNodes = null;
        const { overflowEl, isOverflowing } = this._detectOverflow(bodyEl);
        if (!isOverflowing || !overflowEl) {
            return;
        }
        this._overflowElement = overflowEl;
        this._applyOverflowStyles(overflowEl);
    },

    /**
     * @param {HTMLElement} bodyEl
     */
    _detectOverflow(bodyEl) {
        const hasOverflow = (el) =>
            el && el.clientHeight > 0 && el.scrollHeight - el.clientHeight > 1;
        const hasClipping = (el) => {
            const style = getComputedStyle(el);
            return style.overflow !== "visible" || style.overflowY !== "visible";
        };
        const parentEl = bodyEl.parentElement;
        if (parentEl && hasOverflow(parentEl) && hasClipping(parentEl)) {
            return { overflowEl: parentEl, isOverflowing: true };
        }
        if (hasOverflow(bodyEl) && hasClipping(bodyEl)) {
            return { overflowEl: bodyEl, isOverflowing: true };
        }
        return { overflowEl: null, isOverflowing: false };
    },

    /**
     * @param {HTMLElement} bodyEl
     */
    _findClippingElement(bodyEl) {
        const candidates = [
            bodyEl,
            bodyEl?.parentElement,
            this.shadowRoot?.host,
            this.shadowRoot?.host?.parentElement,
        ].filter(Boolean);
        for (const el of candidates) {
            const style = getComputedStyle(el);
            const hasClip =
                style.overflow !== "visible" ||
                style.overflowY !== "visible" ||
                (style.maxHeight && style.maxHeight !== "none");
            if (hasClip) {
                return el;
            }
        }
        return null;
    },

    /**
     * @param {HTMLElement} overflowEl
     */
    _applyOverflowStyles(overflowEl) {
        if (!overflowEl) {
            return;
        }
        if (!this._overflowStyleCache.has(overflowEl)) {
            this._overflowStyleCache.set(overflowEl, {
                maxHeight: overflowEl.style.maxHeight,
                height: overflowEl.style.height,
                overflow: overflowEl.style.overflow,
                overflowY: overflowEl.style.overflowY,
            });
        }
        overflowEl.style.maxHeight = "none";
        overflowEl.style.height = "auto";
        overflowEl.style.overflow = "visible";
        overflowEl.style.overflowY = "visible";
    },

    /**
     * @param {HTMLElement} overflowEl
     */
    _restoreOverflowStyles(overflowEl) {
        if (!overflowEl) {
            return;
        }
        const cached = this._overflowStyleCache.get(overflowEl);
        if (!cached) {
            overflowEl.style.maxHeight = "";
            overflowEl.style.height = "";
            overflowEl.style.overflow = "";
            overflowEl.style.overflowY = "";
            return;
        }
        overflowEl.style.maxHeight = cached.maxHeight;
        overflowEl.style.height = cached.height;
        overflowEl.style.overflow = cached.overflow;
        overflowEl.style.overflowY = cached.overflowY;
    },

    _teardownOverflowToggle() {
        if (this._overflowObserver) {
            this._overflowObserver.disconnect();
            this._overflowObserver = null;
        }
        if (this._overflowRaf) {
            cancelAnimationFrame(this._overflowRaf);
            this._overflowRaf = null;
        }
        this._restoreOverflowStyles(this._overflowElement);
        this._overflowElement = null;
        this._overflowBodyEl = null;
        this._quoteNodes = null;
    },

    /**
     * @param {HTMLElement} bodyEl
     * @returns {HTMLElement[]}
     */
    _collectQuoteNodes(bodyEl) {
        const nodes = [];
        const candidates = bodyEl.querySelectorAll(
            "[data-o-mail-quote=\"1\"], .o_mail_reply_container .o_mail_reply_content"
        );
        for (const node of candidates) {
            if (!(node instanceof HTMLElement)) {
                continue;
            }
            nodes.push(node);
        }
        return nodes;
    },

    /**
     * @param {boolean} show
     */
    _toggleQuoteNodes(show) {
        if (!this._quoteNodes?.length) {
            return;
        }
        for (const node of this._quoteNodes) {
            if (show) {
                node.style.display = "";
                node.style.visibility = "";
            } else {
                node.style.display = "none";
                node.style.visibility = "hidden";
            }
        }
    },
});
