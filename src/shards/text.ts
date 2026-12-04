import { MOD_DATA } from "../index";
import { autosetFontSize, setFontFamily, setFontSize } from "../ui";
import { Shard, ShardContext } from "./base";

export interface TextShardContext extends ShardContext {
    text?: string
    fontSize?: number | "auto"
    color?: string
    withBackground?: boolean
    withBorder?: boolean
}

export class TextShard extends Shard<TextShardContext> {
    protected get defaultColor() {
        return "var(--tmd-text, black)";
    }

    protected render(): Record<keyof NonNullable<TextShardContext["modules"]>, HTMLElement | SVGElement> {
        const p = document.createElement("p");
        p.innerHTML = this.context.text ?? "";
        p.style.color = this.context.color ?? this.defaultColor;
        p.style.margin = "0";
        p.style.boxSizing = "border-box";
        if (this.context.height) p.style.overflow = "auto";
        if (this.context.withBackground) {
            p.style.background = "var(--tmd-element,rgb(239, 239, 239))";
            p.style.border = "1px solid var(--tmd-element-hover, #d2d2d2)"
        } else if (this.context.withBorder) {
            p.style.border = "2px solid var(--tmd-accent, rgb(236, 236, 236))";
        }
        setFontFamily(p, MOD_DATA.fontFamily);
        return {
            base: p
        }
    }

    protected setContextStyles(): void {
        super.setContextStyles();
        if ((this.context.fontSize ?? "auto") === "auto") autosetFontSize(this.body!.base as HTMLElement);
        else if (typeof this.context.fontSize === "number") setFontSize(this.body!.base as HTMLElement, this.context.fontSize);
    }
}
