import { createElement, ExternalLink } from "lucide";
import { MOD_DATA } from "../index";
import { addDynamicClass, autosetFontSize, createTooltip, DynamicClassStyles, setFontFamily, setFontSize } from "../ui";
import { Shard, ShardContext } from "./base";

export interface ButtonShardContext extends ShardContext<"icon" | "text"> {
    text?: string
    fontSize?: number | "auto"
    variant?: "outlined" | "filled" | "playful"
    icon?: string | SVGElement
    iconAbsolutePosition?: boolean
    tooltip?: {
        text: string
        icon?: SVGElement | HTMLImageElement
    }[]
    href?: string
    onClick?: () => void
    isDisabled?: () => boolean
}

export class ButtonShard extends Shard<ButtonShardContext> {
    protected get dynamicClassButton(): DynamicClassStyles {
        return {
            base: {
                cursor: "pointer",
                borderRadius: "min(1dvh, 0.5dvw)"
            },
            "[data-zc-variant=outlined]": {
                background: "var(--tmd-element, white)",
                color: "var(--tmd-text, black)",
                border: "min(0.3dvh, 0.15dvw) solid var(--tmd-accent, rgb(34, 34, 34))"
            },
            "[data-zc-variant=outlined]:hover": {
                background: "var(--tmd-element-hover, #ebf7fe)",
                borderColor: "var(--tmd-accent-hover, #7dd3fc)",
                color: "var(--tmd-accent-hover, #015a8c)"
            },
            "[data-zc-variant=filled]": {
                background: "var(--tmd-accent, #111)",
                border: "min(0.3dvh, 0.15dvw) solid var(--tmd-accent, #111)",
                color: "var(--tmd-text, white)"
            },
            "[data-zc-variant=filled]:hover": {
                background: "var(--tmd-accent-hover, none)",
                color: "var(--tmd-text, black)"
            },
            "[data-zc-variant=playful]": {
                background: "var(--tmd-element, white)",
                color: "var(--tmd-text, black)",
                boxShadow: "min(0.4dvh, 0.2dvw) min(0.4dvh, 0.2dvw) 0 var(--tmd-accent, rgb(34, 34, 34))",
                border: "min(0.3dvh, 0.15dvw) solid var(--tmd-accent, rgb(34, 34, 34))",
                fontWeight: "700",
                transition: "transform 0.1s, box-shadow 0.1s"
            },
            "[data-zc-variant=playful]:hover": {
                background: "var(--tmd-element-hover, #e4e4e4)",
                transform: "translate(-1px, -1px)",
                boxShadow: "min(0.6dvh, 0.3dvw) min(0.6dvh, 0.3dvw) 0 var(--tmd-accent, rgb(34, 34, 34))"
            },
            "> .external-link-icon": {
                display: "flex",
                columnGap: "0.25em",
                position: "absolute",
                right: "-0.25em",
                top: "-0.25em",
                width: "0.75em",
                height: "0.75em",
                background: "var(--tmd-accent, #5b5bff)",
                color: "var(--tmd-text, white)",
                padding: "0.1em",
                boxSizing: "border-box",
                borderRadius: "50%",
            }
        };
    }

    protected render(): Record<keyof NonNullable<ButtonShardContext["modules"]>, HTMLElement | SVGElement> {
        const { height, text, variant = "outlined", icon, iconAbsolutePosition = true, tooltip, href, onClick, isDisabled } = this.context;
        let iconElement: HTMLImageElement | SVGElement | undefined;
        let textElement: HTMLSpanElement | undefined;
        const btn = document.createElement("button");
        addDynamicClass(btn, this.dynamicClassButton);
        btn.setAttribute("data-zc-variant", variant);
        btn.style.display = "flex";
        btn.style.alignItems = "center";
        btn.style.justifyContent = "center";
        btn.style.columnGap = "1.25vw";
        setFontFamily(btn, MOD_DATA.fontFamily);

        if (icon) {
            if (typeof icon === "string") {
                iconElement = document.createElement("img");
                iconElement.src = icon;
            } else {
                iconElement = icon;
            }
            iconElement.style.height = "80%";
            iconElement.style.width = "auto";
            if (text && iconAbsolutePosition) {
                iconElement.style.position = "absolute";
                iconElement.style.left = "1vw";
                if (btn.style.position === "static" || btn.style.position === "") btn.style.position = "relative";
            }
            if (text && !iconAbsolutePosition) btn.style.justifyContent = "";
            btn.append(iconElement);
        }

        if (text) {
            textElement = document.createElement("span");
            textElement.textContent = text;
            if (height) {
                textElement.style.overflow = "hidden";
                textElement.style.textOverflow = "ellipsis";
                textElement.style.whiteSpace = "nowrap";
                textElement.style.maxHeight = "100%";
            }
            btn.append(textElement);
        }

        const tooltipsRows: { text: string, icon?: SVGElement | HTMLImageElement }[] = [];

        if (tooltip) {
            tooltipsRows.push(...tooltip);
        }

        if (href) {
            const externalLinkContainer = document.createElement("div");
            externalLinkContainer.classList.add("external-link-icon");

            const externalLinkIcon = createElement(ExternalLink);
            externalLinkIcon.style.width = "auto";
            externalLinkIcon.style.height = "100%";

            externalLinkContainer.append(externalLinkIcon);
            btn.append(externalLinkContainer);

            tooltipsRows.push({ icon: createElement(ExternalLink), text: href })
        }

        if (tooltipsRows.length !== 0) createTooltip(btn, tooltipsRows);

        if (typeof isDisabled === "function" && isDisabled()) btn.classList.add("zcDisabled");
        btn.addEventListener("click", () => {
            if (typeof isDisabled === "function" && isDisabled()) return btn.classList.add("zcDisabled");
            if (typeof onClick === "function") onClick();
            if (href) window.open(href, "_blank", "noopener,noreferrer");
        });

        return {
            text: textElement!,
            icon: iconElement!,
            base: btn
        }
    }

    protected setContextStyles(): void {
        super.setContextStyles();
        if ((this.context.fontSize ?? "auto") === "auto") autosetFontSize(this.body!.base as HTMLElement);
        else if (typeof this.context.fontSize === "number") setFontSize(this.body!.base as HTMLElement, this.context.fontSize);
    }
}