
import { MOD_DATA } from "../index";
import { addDynamicClass, autosetFontSize, DynamicClassStyles, onClickOutside, setFontFamily } from "../ui";
import { Shard, ShardContext } from "./base";
import { Check, ChevronDown, createElement } from "lucide";

export interface SelectShardContext extends Omit<ShardContext, "height"> {
    options: {
        name: string;
        text: string;
        icon?: SVGElement;
    }[];
    currentOption: string;
    onChange?: (name: string) => void;
    isDisabled?: () => boolean;
}

export class SelectShard extends Shard<SelectShardContext> {
    protected get dynamicClassContainer(): DynamicClassStyles {
        return {
            base: {
                position: "relative",
                width: "100%",
                zIndex: "10"
            }
        };
    }

    protected get dynamicClassSelect(): DynamicClassStyles {
        return {
            base: {
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                columnGap: "0.5em",
                width: "100%",
                background: "var(--tmd-element, white)",
                color: "var(--tmd-text, black)",
                border: "2px solid var(--tmd-accent, black)",
                borderRadius: "0.4em",
                padding: "0.25em",
                boxSizing: "border-box"
            },
            "[data-opened=true]": {
                borderColor: "var(--tmd-accent-hover, rgb(0, 96, 223))"
            },
            "[data-opened=false]:hover": {
                borderColor: "var(--tmd-accent-hover, rgb(0, 96, 223))"
            },
            ">p": {
                margin: "0",
                overflow: "hidden",
                textOverflow: "ellipsis"
            },
            ">svg": {
                width: "1.25em",
                height: "1.25em",
                color: "var(--tmd-accent, rgb(0, 96, 223))"
            }
        };
    }

    protected get dynamicClassOptions(): DynamicClassStyles {
        return {
            base: {
                position: "absolute",
                left: "0",
                width: "100%",
                maxHeight: "300px",
                overflowY: "auto",
                background: "var(--tmd-element, white)",
                border: "2px solid var(--tmd-accent, rgb(153, 153, 153))",
                borderRadius: "0.4em",
                boxSizing: "border-box",
                zIndex: "2147483647"
            },
            ">div": {
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                columnGap: "0.5em",
                color: "var(--tmd-text, black)",
                width: "100%",
                padding: "0.25em",
                boxSizing: "border-box",
                borderRadius: "0.4em"
            },
            ">div>svg": {
                width: "1.25em",
                height: "1.25em",
                color: "var(--tmd-accent, rgb(0, 96, 223))",
                flexShrink: "0"
            },
            ">div:hover": {
                background: "var(--tmd-element-hover, #ededed)"
            }
        };
    }

    protected render(): Record<keyof NonNullable<SelectShardContext["modules"]>, HTMLElement | SVGElement> {
        const { options } = this.context;
        let currentOption: string = this.context.currentOption;
        let isOpened: boolean = false;
        let optionsContainer: HTMLDivElement | undefined;

        const selectedOption = options.find((option) => option.name === currentOption);

        const label = (
            <p>
                {selectedOption?.text ?? ""}
            </p>
        ) as HTMLParagraphElement;

        label.style.flex = "1";
        label.style.minWidth = "0";

        const arrow = createElement(ChevronDown);
        arrow.style.flexShrink = "0";

        const close = (): void => {
            isOpened = false;
            container.style.zIndex = "10";
            select.dataset.opened = "false";

            optionsContainer?.remove();
            optionsContainer = undefined;
        };

        const open = (): void => {
            if (this.context.isDisabled?.()) {
                select.classList.add("zcDisabled");
                close();
                return;
            }

            isOpened = true;
            container.style.zIndex = "100";
            select.dataset.opened = "true";

            const optionElements: HTMLDivElement[] = options.map((option) => {
                const icon: SVGElement | null = option.icon
                    ? option.icon.cloneNode(true) as SVGElement
                    : null;

                if (icon) {
                    icon.style.cssText = "color: #bcbcbc; flex-shrink: 0;";
                }

                const optionLabel = (
                    <span>
                        {option.text}
                    </span>
                ) as HTMLSpanElement;

                optionLabel.style.overflow = "hidden";
                optionLabel.style.textOverflow = "ellipsis";
                optionLabel.style.width = "100%";

                const optionElement = (
                    <div onClick={(event: MouseEvent) => {
                        event.stopPropagation();
                        currentOption = option.name;
                        label.textContent = option.text;

                        close();
                        this.context.onChange?.(option.name);
                    }}>
                        {icon}
                        {optionLabel}
                        {option.name === currentOption ? createElement(Check) : null}
                    </div>
                ) as HTMLDivElement;

                return optionElement;
            });

            optionsContainer = (
                <div onClick={(event: MouseEvent) => {
                    event.stopPropagation();
                }}>
                    {optionElements}
                </div>
            ) as HTMLDivElement;

            addDynamicClass(optionsContainer, this.dynamicClassOptions);
            setFontFamily(optionsContainer, MOD_DATA.fontFamily);

            container.append(optionsContainer);

            const narrowViewport: boolean = window.matchMedia("(max-width: 768px)").matches;

            if (narrowViewport) {
                optionsContainer.style.position = "fixed";
                optionsContainer.style.left = "50%";
                optionsContainer.style.top = "50%";
                optionsContainer.style.bottom = "auto";
                optionsContainer.style.transform = "translate(-50%, -50%)";
                optionsContainer.style.width = "60%";
                optionsContainer.style.fontSize = "28px";
            } else {
                optionsContainer.style.position = "absolute";
                optionsContainer.style.left = "0";
                optionsContainer.style.width = "100%";
                optionsContainer.style.transform = "none";
                optionsContainer.style.fontSize = "";
                optionsContainer.style.top = "calc(100% + 0.45em)";
                optionsContainer.style.bottom = "auto";

                const rect: DOMRect = select.getBoundingClientRect();
                const availableBelow: number = window.innerHeight - rect.bottom;
                const availableAbove: number = rect.top;
                const openAbove: boolean = availableBelow < 300 && availableAbove > availableBelow;

                if (openAbove) {
                    optionsContainer.style.top = "auto";
                    optionsContainer.style.bottom = "calc(100% + 0.45em)";
                }
            }
        };

        const container = (
            <div>
                <div data-opened="false" onClick={() => {
                    if (this.context.isDisabled?.()) {
                        select.classList.add("zcDisabled");
                        close();
                        return;
                    }

                    if (isOpened) {
                        close();
                    } else {
                        open();
                    }
                }}>
                    {label}
                    {arrow}
                </div>
            </div>
        ) as HTMLDivElement;

        const select = container.firstElementChild as HTMLDivElement;

        onClickOutside(container, close);

        addDynamicClass(container, this.dynamicClassContainer);
        addDynamicClass(select, this.dynamicClassSelect);
        setFontFamily(select, MOD_DATA.fontFamily);

        if (this.context.isDisabled?.()) {
            select.classList.add("zcDisabled");
        }

        return {
            base: container
        };
    }

    protected setContextStyles(): void {
        super.setContextStyles();
        autosetFontSize(this.body!.base as HTMLElement);
    }
}
