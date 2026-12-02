import { MOD_DATA } from "../index";
import { autosetFontSize, setFontFamily, setFontSize } from "../ui";
import { Shard, ShardContext } from "./base";

export interface InputShardContext extends ShardContext {
    value?: string
    placeholder?: string
    textArea?: boolean
    fontSize?: number | "auto"
    onChange?: (event: Event) => void
    onInput?: (event: Event) => void
    isDisabled?: () => boolean
}

export class InputShard extends Shard<InputShardContext> {
    protected render(): Record<keyof NonNullable<InputShardContext["modules"]>, HTMLElement | SVGElement> {
        const { textArea, placeholder, value, isDisabled, onChange, onInput } = this.context;
        const input = document.createElement(textArea ? "textarea" : "input");
        input.classList.add("zcInput");
        if (placeholder) input.placeholder = placeholder;
        if (value) input.value = value;
        setFontFamily(input, MOD_DATA.fontFamily);

        if (typeof isDisabled === "function" && isDisabled()) input.classList.add("zcDisabled");
        input.addEventListener("change", (event) => {
            if (typeof isDisabled === "function" && isDisabled()) return input.classList.add("zcDisabled");
            if (typeof onChange === "function") onChange(event);
        });
        input.addEventListener("input", (event) => {
            if (typeof isDisabled === "function" && isDisabled()) return input.classList.add("zcDisabled");
            if (typeof onInput === "function") onInput(event);
        });
        return {
            base: input
        }
    }

    protected setContextStyles(): void {
        super.setContextStyles();
        if ((this.context.fontSize ?? "auto") === "auto") autosetFontSize(this.body!.base as HTMLElement);
        else if (typeof this.context.fontSize === "number") setFontSize(this.body!.base as HTMLElement, this.context.fontSize);
    }
}
